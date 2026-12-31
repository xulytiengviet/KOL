require('./runtime.cjs')
;(async()=>{
 const seed=Buffer.alloc(1000000)
 let s=42;for(let i=0;i<seed.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;seed[i]=s>>>24}
 const file=new Blob(Array(100).fill(new Blob([seed])))
 const start=performance.now()
 let r=await encode3(file,false,false,(a,b)=>console.log(a,b))
 await decode3(r.blob,file)
 let rejected=false
 try{await encode3(new Blob([file,'x']))}catch{rejected=true}
 check(rejected)
 console.log(JSON.stringify({original:file.size,archive:r.blob.size,blocks:r.modes.length,exact:true,overLimitRejected:rejected,seconds:(performance.now()-start)/1000}))
})()
