/* TRI3 container: fixed 2 MiB blocks. A record is a TRI2-compatible
   header (version 3) and payload. Modes 8+ use raw DEFLATE. */
const MAX3=100000000, BLOCK3=2097152
const ops3=[...names2,'DEFLATE','CVNSS + DEFLATE','PCM16 + DEFLATE','TRI2 + DEFLATE','PCM16 bậc 2 + DEFLATE','RGB + DEFLATE','RGB + sai phân 3 + DEFLATE']
async function stream3(a,unpack=false,max=BLOCK3*3){
 const stream=unpack?new DecompressionStream('deflate-raw'):new CompressionStream('deflate-raw')
 const reader=new Blob([a]).stream().pipeThrough(stream).getReader()
 const chunks=[];let n=0
 for(;;){let {value,done}=await reader.read();if(done)break
  n+=value.length;if(n>max){await reader.cancel();throw Error('Dữ liệu vượt chiều dài đã khai báo')}
  chunks.push(value)}
 return join3(chunks,n)
}
function join3(parts,n=parts.reduce((s,p)=>s+p.length,0)){
 let b=new Uint8Array(n),at=0
 for(let p of parts){b.set(p,at);at+=p.length}check(at===n);return b
}
function second3(a,inv=false){
 let b=a.slice(),v=new DataView(b.buffer)
 if(inv){for(let i=2;i+1<b.length;i+=2)v.setUint16(i,v.getUint16(i,true)+v.getUint16(i-2,true),true)}
 else for(let i=(b.length&~1)-2;i>=2;i-=2)v.setUint16(i,v.getUint16(i,true)-v.getUint16(i-2,true),true)
 return b
}
function rgb3(a,inv=false){
 let b=a.slice()
 for(let i=0;i+2<a.length;i+=3){
  b[i]=a[i]+(inv?1:-1)*a[i+1]
  b[i+2]=a[i+2]+(inv?1:-1)*a[i+1]
 }
 return b
}
async function readRecord(b){
 check(b.length>=21&&eq(b.subarray(0,4),enc.encode('TRI3')))
 let v=new DataView(b.buffer,b.byteOffset,b.byteLength),len=v.getUint32(4),m=v.getUint32(8),op=b[20]
 check(len<=BLOCK3&&op<ops3.length)
 if(op<=7){let q=b.slice();q[3]=50;return restore2(q)}
 check(m<=2*BLOCK3+21&&v.getUint32(12)===0)
 let x=await stream3(b.subarray(21),true,m);check(x.length===m)
 if(op===9)x=enc.encode(CVNSS.decodeStrict(utf(x)))
 if(op===10||op===12)x=pcm(x,true)
 if(op===12)x=second3(x,true)
 if(op===11)x=restore2(x)
 if(op===14)x=delta(x,3,true)
 if(op===13||op===14)x=rgb3(x,true)
 check(x.length===len&&crc(x)===v.getUint32(16));return x
}
async function record3(a,text,strict,baseline){
 const old=baseline||trial2(a,text).best
 let best=old.slice();best[3]=51
 const sum=crc(a)
 async function offer(op,x){
  let y=await stream3(x)
  if(y.length+21>=best.length)return
  let b=new Uint8Array(21+y.length),v=new DataView(b.buffer)
  b.set(enc.encode('TRI3'));v.setUint32(4,a.length);v.setUint32(8,x.length);v.setUint32(16,sum)
  b[20]=op;b.set(y,21)
  check(eq(await readRecord(b),a));best=b
 }
 if(!strict&&typeof CompressionStream!=='undefined'){
  await offer(8,a)
  if(old[20])await offer(11,old)
  if(text){
   let x
   try{let s=CVNSS.encodeStrict(utf(a));if(enc.encode(s).length<=2*BLOCK3&&eq(enc.encode(CVNSS.decodeStrict(s)),a))x=enc.encode(s)}catch{}
   if(x)await offer(9,x)
  }else{
   if(a[0]===66&&a[1]===77){let rgb=rgb3(a);await offer(13,rgb);await offer(14,delta(rgb,3))}
   await offer(10,pcm(a));await offer(12,pcm(second3(a)))
  }
 }
 check(eq(await readRecord(best),a));return best
}
// File/Blob interface lets a Worker process one block at a time.
async function encode3(file,text=false,strict=false,progress=()=>{},baseline){
 check(file.size<=MAX3)
 let header=new Uint8Array(12),view=new DataView(header.buffer)
 header.set(enc.encode('TLB3'));view.setUint32(4,file.size)
 let parts=[header],modes=[],hash=-1
 for(let i=0;i<file.size;i+=BLOCK3){
  let a=new Uint8Array(await file.slice(i,i+BLOCK3).arrayBuffer())
  for(let v of a)hash=lut[(hash^v)&255]^(hash>>>8)
  let b=await record3(a,text,strict,file.size<=BLOCK3?baseline:null)
  let size=new Uint8Array(4);new DataView(size.buffer).setUint32(0,b.length)
  parts.push(size,new Blob([b]));modes.push(b[20]);progress(i+a.length,file.size)
 }
 view.setUint32(8,~hash)
 return {blob:new Blob(parts),modes}
}
async function decode3(file,original){
 check(file.size>=12&&file.size<=MAX3+1300)
 let h=new DataView(await file.slice(0,12).arrayBuffer()),n=h.getUint32(4)
 check(h.getUint32(0)===0x544c4233&&n<=MAX3&&(!original||original.size===n))
 let parts=[],p=12,hash=-1
 for(let i=0;i<n;i+=BLOCK3){
  check(p+4<=file.size)
  let len=new DataView(await file.slice(p,p+4).arrayBuffer()).getUint32(0);p+=4
  let size=Math.min(BLOCK3,n-i)
  check(len>=21&&len<=size+21&&p+len<=file.size)
  let x=await readRecord(new Uint8Array(await file.slice(p,p+len).arrayBuffer()));p+=len
  check(x.length===size)
  if(original)check(eq(x,new Uint8Array(await original.slice(i,i+size).arrayBuffer())))
  for(let v of x)hash=lut[(hash^v)&255]^(hash>>>8)
  if(!original)parts.push(new Blob([x]))
 }
 check(p===file.size&&(~hash>>>0)===h.getUint32(8))
 return original?true:new Blob(parts)
}
