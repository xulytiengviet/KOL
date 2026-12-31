const fs=require('fs'),dir='node_modules/7z-wasm/',read=f=>fs.readFileSync(f,'utf8')
const worker=['CVNSS.js','core.js','balanced.js','ternary.js','tri3.js','seven.js',dir+'7zz.umd.js','worker.js'].map(read).join('\n;\n')+"\nself.wasm64='"+fs.readFileSync(dir+'7zz.wasm').toString('base64')+"'"
const licenses=['License.txt','unRarLicense.txt'].map(f=>read(dir+f)).join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;')
const html=read('page.html').replace('__WORKER__',()=>worker.replace(/<\/script/gi,'<\\/script')).replace('__UI__',()=>read('ui.js')).replace('__RESULTS__',()=>read('results.json')).replace('__LICENSE__',()=>licenses)
fs.writeFileSync('index.html',html)
