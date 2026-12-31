require('./runtime.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 let tests=0
 for(let bytes of [new Uint8Array(),enc.encode('Đất nước Việt Nam.\r\n'.repeat(50)),enc.encode('1, 2, 3, 4, 5'),enc.encode('A\u0301\ufeff😀'),Uint8Array.from({length:59051},(_,i)=>i&255),new Uint8Array(6561).fill(255),Uint8Array.of(255,0,1),new Uint8Array(BLOCK3+17).fill(65)]){
  const file=new Blob([bytes])
  for(let strict of [true,false]){
   let r=await encode3(file,bytes.length<2000,strict)
   if(strict)check(r.modes.every(i=>i<=7||i>=15))
   let decoded=await decode3(r.blob)
   check(eq(new Uint8Array(await decoded.arrayBuffer()),bytes))
   await assert.rejects(()=>decode3(r.blob.slice(0,-1)))
   await assert.rejects(()=>decode3(new Blob([r.blob,'x'])))
   let b=new Uint8Array(await r.blob.arrayBuffer());b[9]^=1
   await assert.rejects(()=>decode3(new Blob([b])))
   tests++
  }
 }
 const old=enc.encode(Array.from({length:12},(_,i)=>'Dòng '+(i+1)+' — Tiếng Việt có sáu thanh. Dữ liệu được nén rồi khôi phục chính xác từng byte.').join('\n'))
 let p=trial(old,true).best,q=trial2(old,true).best
 check(p.length===199&&q.length===184&&eq(restore(p),old)&&eq(restore2(q),old))
 let r=await encode3(new Blob([old]),true,true);check([5,15,19].includes(r.modes[0]))
 const v=Uint8Array.from({length:65433},(_,i)=>i%193)
 check(eq(v,second3(second3(v),true))&&eq(v,rgb3(rgb3(v),true)))
 for(let fmt of ['zip','7z'])await reference(old,fmt,()=>require('7z-wasm')({print:()=>{},printErr:()=>{}}))
 console.log('OK:',tests,'round trips, corruption tests, TRI1/2, CVNSS, RGB, PCM, ZIP and 7z')
})()

// Validate signed residuals at the extrema and across model rescaling.
{
 let samples=0
 const w=new Uint8Array(65536*2+1),dv=new DataView(w.buffer)
 let l=0,p=0
 for(let i=0;i<65536;i++){
  let y=(2*l-p+i-32768)&65535;dv.setUint16(i*2,y,true);p=l;l=y
  let x=i-32768,q=Math.floor((x+4)/9),r=x-9*q
  check(x===9*q+r&&Math.abs(r)<=4)
 }
 let state=987
 for(let n of [1,2,15,16,27,81,729,65537]){
  for(let a of [new Uint8Array(n),Uint8Array.from({length:n},(_,i)=>i%256),Uint8Array.from({length:n},()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state>>>24}),w]){
   for(let op of [15,16,17]){
    let f=b=>op===15?text31(b?null:a,a.length,b,4*a.length+64):signal31(b?null:a,a.length,op,b,4*a.length+64,128)
    let payload=f(null);check(eq(f(payload),a));samples++
   }
  }
 }
 for(let v of ['a,b\nc,d\n','1,2,3\r\n4,5,6\r\n','a,b\nc,d','a,b,\nc,d,\n']){
  let a=enc.encode(v);check(eq(a,transpose31(transpose31(a))))
 }
 console.log(samples,'adaptive round trips, 65536 signed residuals, 4 CSV layouts OK')
}
