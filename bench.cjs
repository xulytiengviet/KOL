require('./runtime.cjs')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),seven=require('7z-wasm')
const inputs=process.argv.slice(2)
const paths=inputs.length?inputs:['text.txt','voice.wav','grace_hopper.jpg','photo.bmp','msft.csv','transcript.txt','second.wav','flower.jpg','flower.bmp','Stocks.csv'].map(f=>'samples/'+f)
;(async()=>{
 const rows=[]
 for(const filename of paths){
  const a=new Uint8Array(fs.readFileSync(filename)),file=new Blob([a]),text=/\.(csv|txt|md|json|tsv)$/i.test(filename)
  check(a.length<=MAX3)
  let v1=null,v2=null,q
  if(a.length<=limit){
   let p=trial(a,text).best;q=trial2(a,text).best
   check(eq(a,restore(p))&&eq(a,restore2(q)));v1=p.length;v2=q.length
  }
  const old=await encode3(file,text,false,()=>{},q,true)
  await decode3(old.blob,file)
  let r=await encode3(file,text,false,()=>{},q)
  await decode3(r.blob,file)
  check(r.blob.size<=old.blob.size)
  const pure=await encode3(file,text,true,()=>{},q)
  await decode3(pure.blob,file)
  check(r.blob.size<=pure.blob.size)
  const ref=async type=>(await reference(a,type,()=>seven({print:()=>{},printErr:()=>{}}))).length
  const row={file:path.basename(filename),bytes:a.length,v1,v2,v30:old.blob.size,v3:r.blob.size,noDeflate:pure.blob.size,zip:await ref('zip'),seven:await ref('7z'),mode:[...new Set(r.modes.map(m=>ops3[m]))].join(' / '),exact:true,sha256:crypto.createHash('sha256').update(a).digest('hex')}
  console.log(row);rows.push(row)
 }
 fs.writeFileSync('results.local.csv','\ufeff'+Object.keys(rows[0]).join(',')+'\n'+rows.map(r=>Object.values(r).map(v=>JSON.stringify(v)).join(',')).join('\n')+'\n')
 if(!inputs.length)fs.writeFileSync('results.json',JSON.stringify(rows,null,2)+'\n')
})()
