// TRI2. Codes on disk 0,1,2 correspond to signed trits -1,0,+1.
const tiers=[81,6561,59049],widths=[4,8,10],names2=['Lưu nguyên byte','Ba vòng','Sai phân 1','Sai phân 2','Sai phân 3','CVNSS + ba vòng','Sai phân PCM16','Cấp số cộng']
const half=k=>(3**k-1)/2
function write2(cap){
 const buf=new Uint8Array(cap)
 let n=0
 function put(x,k){
  check(Number.isInteger(x)&&Math.abs(x)<=half(k))
  let z=x+half(k)
  for(let p=3**(k-1);p>=1;p/=3){
   let trit=Math.floor(z/p)%3-1,j=Math.floor(n++/5)
   buf[j]=buf[j]*3+(trit+1)
  }
 }
 return {put,end(){let count=n;while(n%5)put(0,1);check(n<=cap*5);return [buf.slice(0,n/5),count]}}
}
function read2(b,n){
 check(b.length===Math.ceil(n/5)&&b.every(v=>v<243))
 let i=0
 function get(k){let x=0;while(k--){check(i<n);x=3*x+Math.floor(b[Math.floor(i/5)]/3**(4-i%5))%3-1;i++}return x}
 return {get,done(){check(i===n&&(!n||b.at(-1)%3**((5-n%5)%5)===half((5-n%5)%5)))}}
}
const signed=v=>v>127?v-256:v
function compress2(a){
 const w=write2(3*a.length+16),put=w.put
 // Two previous positions per hash, verified byte for byte.
 const last=new Int32Array(131072).fill(-1)
 const hash=i=>2*((a[i]*1087+a[i+1]*257+a[i+2])&65535)
 let start=0
 function literals(end){
  while(start<end){
   let len=Math.min(end-start,27),max=0
   for(let j=start;j<start+len;j++)max=Math.max(max,Math.abs(signed(a[j])))
   let k=1;while(half(k)<max)k++
   put(0,1);put(len-14,3);put(k-4,2)
   for(let j=0;j<len;j++)put(signed(a[start++]),k)
  }
 }
 for(let i=0;i<a.length;){
  let h=hash(i),len=0,d=0,t=0,r=1
  while(r<6564&&i+r<a.length&&a[i+r]===a[i])r++
  for(let j=h;j<=h+1;j++){
   let p=last[j],gap=i-p
   if(p<0||gap>59049)continue
   let l=0;while(l<6564&&i+l<a.length&&a[p+l]===a[i+l])l++
   if(l>len){len=l;d=gap;t=gap<=81?0:gap<=6561?1:2}
  }
  let run=r>=4&&r>=len
  if(run)len=r
  if(len<4){last[h+1]=last[h];last[h]=i++;continue}
  literals(i)
  put(run?-1:1,1)
  if(run)put(signed(a[i]),6)
  else{put(t-1,1);put(d-1-half(widths[t]),widths[t])}
  let group=len<=12?0:len<=255?1:2,k=[2,5,8][group]
  put(group-1,1);put(len-[4,13,256][group]-half(k),k)
  for(let j=0;j<len;j++,i++){h=hash(i);last[h+1]=last[h];last[h]=i}
  start=i
 }
 literals(a.length);return w.end()
}
function expand2(rd,size,hits){
 let out=new Uint8Array(size),rings=tiers.map(n=>new Uint8Array(n)),i=0,get=rd.get
 function length(){let g=get(1)+1,k=[2,5,8][g];return get(k)+half(k)+[4,13,256][g]}
 function emit(x){check(i<size&&x>=-128&&x<=255);out[i]=x
  for(let j=0;j<3;j++)rings[j][i%tiers[j]]=x
  i++
 }
 while(i<size){
  let op=get(1)
  if(op===0){let l=get(3)+14,k=get(2)+4;check(k>=1&&k<=6)
   while(l--){let x=get(k);check(x<128);emit(x)}
  }else if(op<0){let x=get(6),l=length();check(x<128);while(l--)emit(x)}
  else{let t=get(1)+1,d=get(widths[t])+half(widths[t])+1,l=length()
   check(d<=i);hits[t]++
   while(l--)emit(rings[t][(i-d)%tiers[t]])
  }
 }
 return out
}
// Treat adjacent bytes as little-endian 16-bit words; transpose differences.
function pcm(a,inv=false){
 let n=a.length>>1,b=a.slice(),prev=0
 for(let i=0;i<n;i++){
  if(inv){prev=(prev+readWord(a,i,n))&65535;b[2*i]=prev;b[2*i+1]=prev>>8}
  else{let x=a[2*i]+256*a[2*i+1],d=x-prev;prev=x;b[i]=d;b[i+n]=d>>8}
 }
 return b
}
function readWord(a,i,n){return a[i]+256*a[i+n]}
function progression(a){
 let s=utf(a.subarray(0,Math.min(100,a.length))),m=/^(-?\d{1,12}), (-?\d{1,12})(?:, |$)/.exec(s)
 if(!m)return null
 let x=Number(m[1]),d=Number(m[2])-x,i=0,c=0
 if(Math.max(Math.abs(x),Math.abs(d))>half(25))return null
 while(i<a.length){
  let f=(c?', ':'')+String(x+c*d)
  for(let j=0;j<f.length;j++)if(a[i++]!==f.charCodeAt(j))return null
  c++
 }
 let w=write2(20);w.put(x,25);w.put(d,25);w.put(c,15);return w.end()
}
function restore2(b,hits=[0,0,0]){
 check(b.length>=21&&b.length<=limit*3&&eq(b.slice(0,4),enc.encode('TRI2')))
 let v=new DataView(b.buffer,b.byteOffset,b.length),[len,size,n,sum]=[4,8,12,16].map(x=>v.getUint32(x)),op=b[20],d=b.subarray(21)
 check(len<=limit&&size<=2*limit&&op<=7&&(op||!n))
 let x=d
 if(op){
  let rd=read2(d,n)
  if(op===7){
   let a=rd.get(25),step=rd.get(25),c=rd.get(15),i=0
   check(c>0&&3*c-2<=len);x=new Uint8Array(len)
   for(let j=0;j<c;j++){let s=(j?', ':'')+String(a+j*step);check(i+s.length<=len);for(let k=0;k<s.length;k++)x[i++]=s.charCodeAt(k)}
   check(i===len)
  }else x=expand2(rd,size,hits)
  rd.done()
 }
 check(x.length===size)
 if(op===5)x=enc.encode(CVNSS.decodeStrict(utf(x)))
 else if(op===6)x=pcm(x,true)
 else if(op>=2&&op<=4)x=delta(x,op-1,true)
 check(x.length===len&&crc(x)===sum);return x
}
function trial2(a,text){
 check(a.length<=limit)
 let best,rows=[],sum=crc(a),sample=''
 for(let op of [0,1,2,3,4,6,...(text?[5,7]:[])]){
  let x=a
  try{
   if(op===5){let s=CVNSS.encodeStrict(utf(a));sample=s.slice(0,150);x=enc.encode(s);if(x.length>limit*2)throw Error()}
   else if(op===6)x=pcm(a)
   else if(op>=2&&op<=4)x=delta(a,op-1)
   let r=op===7?progression(a):op?compress2(x):[a,0]
   if(!r)continue
   let [d,n]=r,b=new Uint8Array(21+d.length),v=new DataView(b.buffer)
   b.set(enc.encode('TRI2'));[a.length,x.length,n,sum].forEach((t,i)=>v.setUint32(4+i*4,t))
   b[20]=op;b.set(d,21)
   let hits=[0,0,0];check(eq(a,restore2(b,hits)))
   rows.push([op,b.length,n,hits])
   if(!best||b.length<best.length)best=b
  }catch(e){if(op!==5&&op!==7)throw e;rows.push([op,null,0,[]])}
 }
 return {best,rows,sample}
}
