const fs=require('node:fs'),vm=require('node:vm')
for(const f of ['CVNSS','core','balanced','ternary','tri3','seven'])vm.runInThisContext(fs.readFileSync(__dirname+'/'+f+'.js','utf8'),{filename:f+'.js'})
