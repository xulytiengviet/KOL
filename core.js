const enc=new TextEncoder(),utf=b=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b),limit=4194304
function check(x){if(!x)throw Error('Gói sai định dạng, hỏng hoặc vượt giới hạn.')}
const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
const lut=Uint32Array.from({length:256},(_,x)=>{for(let i=0;i<8;i++)x=(x>>>1)^((x&1)?0xedb88320:0);return x})
function crc(a){let x=-1;for(let v of a)x=lut[(x^v)&255]^(x>>>8);return (~x)>>>0}
function delta(a,step,undo=false){
 let b=a.slice()
 if(step)for(let i=step;i<a.length;i++)b[i]=undo?a[i]+b[i-step]:a[i]-a[i-step]
 return b
}
// Five high-order-first trits per byte. Three instruction types.
function pack(a){
 let b=new Uint8Array(Math.ceil(a.length*7/5)),n=0,last=new Int32Array(65536).fill(-1)
 function put(x,k){for(let m=3**(k-1);m>=1;m/=3){let j=Math.floor(n++/5);b[j]=b[j]*3+Math.floor(x/m)%3}}
 const key=i=>((a[i]*257+a[i+1])*257+a[i+2])&65535
 for(let i=0;i<a.length;){
  let p=last[key(i)],k=0,r=1
  if(p>=0&&i-p<=6561)while(k<245&&i+k<a.length&&a[i+k]===a[p+k])k++
  while(r<245&&i+r<a.length&&a[i+r]===a[i])r++
  let len=1
  if(r>=3&&r>=k){put(2,1);put(a[i],6);put(r-3,5);len=r}
  else if(k>=3){put(1,1);put(i-p-1,8);put(k-3,5);len=k}
  else{put(0,1);put(a[i],6)}
  for(let j=0;j<len;j++,i++)last[key(i)]=i
 }
 let count=n;while(n%5)put(0,1)
 return [b.slice(0,n/5),count]
}
function unpack(b,size,count){
 check(b.length===Math.ceil(count/5)&&b.every(x=>x<243))
 let a=new Uint8Array(size),ring=new Uint8Array(6561),i=0,n=0
 function get(k){let v=0;while(k--){check(n<count);v=v*3+Math.floor(b[Math.floor(n/5)]/3**(4-n%5))%3;n++}return v}
 function emit(v){check(v<256&&i<size);ring[i%6561]=a[i]=v;i++}
 while(i<size){
  let op=get(1)
  if(!op)emit(get(6))
  else{let x=get(op===1?8:6),k=get(5)+3
   if(op===1)check(x<i)
   while(k--)emit(op===1?ring[(i-x-1)%6561]:x)}
 }
 check(n===count&&(!n||b.at(-1)%3**((5-n%5)%5)===0));return a
}
const methods=['Lưu nguyên byte','Trit vòng','Sai phân 1 + trit','Sai phân 2 + trit','Sai phân 3 + trit','CVNSS + trit'],steps=[0,0,1,2,3,0]
function archive(a,x,op,sum){
 let [d,n]=op?pack(delta(x,steps[op])):[x,0]
 let b=new Uint8Array(21+d.length),v=new DataView(b.buffer)
 b.set([84,82,73,49]);[a.length,x.length,n,sum].forEach((t,i)=>v.setUint32(4+i*4,t))
 b[20]=op;b.set(d,21);return b
}
function restore(b){
 check(b.length>=21&&b.length<=limit*3&&eq(b.slice(0,4),enc.encode('TRI1')))
 let v=new DataView(b.buffer,b.byteOffset,b.length),[len,size,n,sum]=[4,8,12,16].map(x=>v.getUint32(x)),op=b[20]
 check(len<=limit&&size<=limit*2&&op<methods.length&&(op||!n))
 let d=b.subarray(21),x=op?delta(unpack(d,size,n),steps[op],true):d
 check(x.length===size)
 if(op===5)x=enc.encode(CVNSS.decodeStrict(utf(x)))
 check(x.length===len&&crc(x)===sum);return x
}
function trial(a,text){
 check(a.length<=limit)
 let best,rows=[],sum=crc(a),sample=''
 for(let op of [0,1,2,3,4,...(text?[5]:[])]){
  try{
   let x=a
   if(op===5){let s=CVNSS.encodeStrict(utf(a));sample=s.slice(0,150);x=enc.encode(s)}
   let b=archive(a,x,op,sum)
   check(eq(a,restore(b)))
   rows.push([op,b.length,new DataView(b.buffer).getUint32(12)])
   if(!best||b.length<best.length)best=b
  }catch(e){if(!op)throw e;rows.push([op,null,0])}
 }
 return {best,rows,sample}
}
