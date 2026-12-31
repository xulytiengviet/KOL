if(typeof encode3==='undefined')importScripts('CVNSS.js','core.js','balanced.js','ternary.js','tri3.js','seven.js')
const status=text=>postMessage({text})
function row(label,blob,method,suffix){postMessage({label,blob,method,suffix})}
async function create7(){
 if(typeof SevenZip==='undefined')importScripts('node_modules/7z-wasm/7zz.umd.js')
 let options={print:()=>{},printErr:()=>{}}
 if(self.wasm64)options.wasmBinary=Uint8Array.from(atob(self.wasm64),v=>v.charCodeAt(0))
 return SevenZip(options)
}
onmessage=async({data:{file,text,strict,refs,decode}})=>{
 try{
  if(decode){
   check(file.size<=MAX3+1300)
   let h=await file.slice(0,4).text(),b
   if(h==='TLB3')b=await decode3(file)
   else{
    check(file.size<=limit+21&&['TRI1','TRI2'].includes(h))
    let x=new Uint8Array(await file.arrayBuffer())
    b=new Blob([h==='TRI1'?restore(x):restore2(x)])
   }
   row('Khôi phục',b,'CRC-32 hợp lệ','')
   return postMessage({done:'Đã khôi phục và kiểm tra CRC-32.'})
  }
  check(file.size<=MAX3)
  let a,q
  if(file.size<=limit){
   status('Đang chạy V1 và V2…')
   a=new Uint8Array(await file.arrayBuffer())
   let p=trial(a,text).best;check(eq(a,restore(p)))
   row('V1.0',new Blob([p]),methods[p[20]],'.v1.tri')
   q=trial2(a,text).best;check(eq(a,restore2(q)))
   row('V2.0',new Blob([q]),names2[q[20]],'.v2.tri')
  }
  status('Đang nén V3…')
  let r=await encode3(file,text,strict,(i,n)=>status('Đang nén V3 · '+Math.floor(i*100/n)+'%'),q)
  status('Đối chiếu V3 từng byte…');await decode3(r.blob,file)
  row('V3.1',r.blob,[...new Set(r.modes.map(m=>ops3[m]))].join(' / ')||'Rỗng','.tri3')
  if(refs){
   a??=new Uint8Array(await file.arrayBuffer())
   for(let fmt of ['zip','7z']){
    status('Đang chạy '+fmt+'…')
    let b=await reference(a,fmt,create7)
    row(fmt==='zip'?'ZIP':'7-Zip',new Blob([b]),fmt==='zip'?'Deflate · mức 5':'LZMA2 · mức 5','.'+fmt)
   }
  }
  postMessage({done:'Khớp từng byte ở tất cả các gói đã tạo.'+(file.size>limit?' V1 và V2 chỉ hỗ trợ tối đa 4 MiB.':'')})
 }catch(e){postMessage({error:e.message||String(e)})}
}
