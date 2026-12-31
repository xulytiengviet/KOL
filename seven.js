// Only process files and archives created here. Never extract user-supplied ZIP/7z.
async function reference(a,fmt,create){
 const z=await create(),fs=z.FS,key='data',name='out.'+fmt
 fs.writeFile(key,a)
 const method=fmt==='zip'?'-mm=Deflate':'-m0=LZMA2'
 check(z.callMain(['a','-t'+fmt,'-mx=5','-mmt=1','-mtm=off',method,name,key])===0)
 fs.unlink(key)
 const b=fs.readFile(name)
 check(z.callMain(['x','-y',name])===0)
 check(eq(a,fs.readFile(key)))
 fs.unlink(key);fs.unlink(name)
 return b
}
