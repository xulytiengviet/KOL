const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('vi-VN'),bytes=n=>fmt(n)+' B'
function orbit(){
 let c=document.querySelector('canvas').getContext('2d')
 c.translate(540,338);c.rotate(-.37)
 for(let j=0;j<144;j++){
  let u=j*Math.PI/72
  c.beginPath()
  for(let i=0;i<=96;i++){
   let t=i*Math.PI/48,v=t+u*2,r=322+115*Math.cos(v)
   let x=r*Math.cos(u),y=r*.55*Math.sin(u)+117*Math.sin(v)
   c.lineTo(x,y)
  }
  c.strokeStyle='hsla('+(171+32*Math.cos(u))+',92%,68%,'+(.43+.29*Math.sin(u))+')';c.lineWidth=1.7;c.stroke()
 }
 for(let i=0;i<3;i++){
  let a=[-2.53,-.25,1.86][i],x=410*Math.cos(a),y=240*Math.sin(a)
  c.save();c.translate(x,y);c.rotate(.37);c.beginPath();c.arc(0,0,42,0,7);c.fillStyle='#0e2b42';c.fill();c.strokeStyle='#6cf8d5';c.lineWidth=3;c.stroke();c.fillStyle='#9fffe6';c.font='bold 39px monospace';c.textAlign='center';c.fillText(['−1','0','+1'][i],0,16);c.restore()
 }
}
orbit()
let mode=0,src,restored,url,ticket=0
const titles=['Văn bản','Giọng nói','Hình ảnh','Dãy số'],icons=['M3 7V4H21V7M12 4V20M8 20H16','M3 10V14M7 6V18M12 2V22M17 6V18M21 10V14','M3 3H21V21H3ZM3 17L9 11L13 15L17 10L21 14M8 7H9','M10 3L6 21M18 3L14 21M4 9H21M3 15H20']
titles.forEach((t,i)=>{let b=document.createElement('button');b.innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="'+icons[i]+'"/></svg>'+t;b.onclick=()=>select(i);$('tabs').append(b)})
let active,rows=[]
function download(blob,name){
 const el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),60000)
}
function csv(data,name){
 const lines=[Object.keys(data[0]),...data.map(r=>Object.values(r))]
 download(new Blob(['\ufeff'+lines.map(line=>line.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}),name+'.csv')
}
const titles2=['Văn bản Việt','Giọng nói Việt','Ảnh JPEG','Ảnh BMP','Giá cổ phiếu CSV','Bản chép lời','Giọng nói thứ hai','Hoa · JPEG','Hoa · BMP','Stocks.csv']
function compare31(strict){
 $('measured').textContent=''
 $('only').setAttribute('aria-pressed',strict);$('auto').setAttribute('aria-pressed',!strict)
 let wins=0,loss=0
 results.forEach((r,i)=>{
  if(i%5===0){
   let group=document.createElement('tr');group.className='group'
   group.innerHTML='<td colspan="8">'+(i?'Bộ kiểm tra bổ sung':'Bộ dùng để phát triển')+'</td>';$('measured').append(group)
  }
  let current=strict?r.noDeflate:r.v3
  let tr=document.createElement('tr'),nums=[r.v1,r.v2,r.v30,current,r.zip,r.seven]
  if(current===Math.min(...nums))wins++
  if(current>r.v30)loss++
  tr.innerHTML='<td>'+titles2[i]+'<div class="sub">'+(strict&&r.mode.includes('DEFLATE')?'Vòng hoặc lưu nguyên':r.mode)+'</div></td><td>'+fmt(r.bytes)+'</td>'+nums.map(n=>'<td class="'+(n===Math.min(...nums)?'best':'')+'">'+fmt(n)+'</td>').join('')
  $('measured').append(tr)
 })
 $('tally').textContent='V3.1 có gói nhỏ nhất trên '+wins+'/'+results.length+' tệp, kể cả đồng hạng. '+(loss?'Có '+loss+' gói lớn hơn V3.0.':'Không có gói nào lớn hơn V3.0 trong bộ mẫu này.')
}
$('auto').onclick=()=>compare31(false);$('only').onclick=()=>compare31(true);compare31(false)
$('report').onclick=()=>csv(results,'Trit-Lab-3.1')
function illustrate(){
 let x=Number($('value').value),q=Math.floor((x+4)/9),r=x-9*q,v=x
 $('current').textContent=fmt(x)
 let digits=[]
 for(let i=0;i<11;i++){
  let hi=Math.floor((v+1)/3),t=v-3*hi
  digits.unshift('<b>'+['−1','0','+1'][1+t]+'</b>');v=hi
 }
 $('trits').innerHTML=digits.join('')
 $('math').textContent='9 × ('+fmt(q)+') + ('+r+') = '+fmt(9*q+r)
 $('explain').textContent='Nếu bỏ phần dư, kết quả là '+fmt(q*9)+'. Giữ đủ hai trit cuối, sai số khôi phục bằng 0.'
}
$('value').oninput=illustrate;illustrate()
function end(s,bad=false){
 active?.terminate();active=null
 if(url)URL.revokeObjectURL(url);url=null
 $('stop').hidden=$('progress').hidden=true
 $('run').disabled=$('unzip').disabled=false
 $('status').textContent=s;$('status').className=bad?'bad':''
}
function clearAll(){
 ticket++;restored=null;$('verify').hidden=true;$('match').textContent='';end('Sẵn sàng kiểm tra.')
 $('tip').textContent='Chọn dung lượng để tải gói.';rows=[];$('bars').textContent='';$('csv').hidden=true
 $('size').textContent=bytes(src?src.size:new Blob([$('input').value]).size)
}
function select(i){
 mode=i;src=null;$('file').accept=['text/*,.txt,.md','audio/*','image/*','.csv,.bin,.txt,.tsv'][i]
 Array.from($('tabs').children).forEach((el,j)=>{el.className=i===j?'active':'';el.setAttribute('aria-pressed',i===j)})
 $('input').hidden=i===1||i===2;$('filelabel').hidden=!$('input').hidden
 $('filelabel').textContent=i===1?'Chọn bản ghi giọng nói':'Chọn tệp ảnh'
 $('input').value=i===0?Array.from({length:12},(_,j)=>'Dòng '+(j+1)+' — Tiếng Việt có sáu thanh. Dữ liệu được nén rồi khôi phục chính xác từng byte.').join('\n'):i===3?Array.from({length:1024},(_,i)=>i*3+10).join(', '):''
 clearAll()
}
function start(file,decode=false){
 clearAll()
 if(!file)return end('Hãy chọn tệp để bắt đầu.',true)
 if(file.size>100000000+(decode?1300:0))return end('Tệp vượt giới hạn 100 MB.',true)
 let name=file.name||(mode===0?'van-ban.txt':'day-so.txt')
 $('run').disabled=$('unzip').disabled=true;$('stop').hidden=$('progress').hidden=false
 $('status').textContent='Đang khởi động…'
 let code=$('worker').textContent
 url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
 let w=active=new Worker(url)
 w.onerror=e=>end(e.message||'Lỗi bộ xử lý',true)
 w.onmessage=({data:d})=>{
  if(w!==active)return
  if(d.text){$('status').textContent=d.text;return}
  if(d.error)return end(d.error,true)
  if(d.done){
   if(!decode&&rows.length){
    let min=Math.min(...rows.map(r=>r.output))
    Array.from($('bars').children).forEach((el,i)=>el.classList.toggle('low',rows[i].output===min))
    let winners=rows.filter(r=>r.output===min).map(r=>r.version).join(', ')
    $('tip').textContent='Nhỏ nhất trong lượt này · '+winners+' ('+bytes(min)+'). Chọn dung lượng để tải gói.'
   }
   return end(d.done)
  }
  if(decode){restored=d.blob;$('verify').hidden=false}
  let n=d.blob.size,line=document.createElement('div');line.className='score'
  line.innerHTML='<strong></strong><div class="meter"><div></div></div><button></button><small></small>'
  line.querySelector('strong').textContent=d.label
  let btn=line.querySelector('button');btn.textContent=bytes(n)+' ↓'
  btn.onclick=()=>download(d.blob,decode?name.replace(/(\.v[12])?\.tri3?$/i,'')||'du-lieu.bin':name+d.suffix)
  let rel=file.size?100*(1-n/file.size):0
  line.querySelector('small').textContent=d.method+(!decode&&file.size?' · '+(rel>=0?'giảm ':'tăng ')+fmt(+Math.abs(rel).toFixed(2))+'%':'')
  $('bars').append(line)
  rows.push({version:d.label,input:file.size,output:n,method:d.method,check:decode?'CRC32':'byte'})
  let scale=Math.max(1,file.size,...rows.map(r=>r.output))
  Array.from($('bars').children).forEach((el,i)=>{let m=el.querySelector('.meter div');m.style.width=(rows[i].output*100/scale)+'%';m.style.background=rows[i].version==='V3.1'?'#07977e':'#617ca6'})
  $('csv').hidden=false
 }
 w.postMessage({file,text:mode===0||mode===3,strict:$('strict').checked,refs:$('refs').checked,decode})
}
$('input').oninput=clearAll
$('strict').onchange=$('refs').onchange=clearAll
$('run').onclick=()=>start(src||($('input').hidden?null:new Blob([$('input').value])))
$('stop').onclick=()=>end('Đã dừng.')
$('reset').onclick=()=>select(mode)
$('csv').onclick=()=>csv(rows,'trit-lab')
$('pick').onclick=()=>$('file').click()
$('unzip').onclick=()=>$('arc').click()
function loadFile(e){
 const f=e.target.files[0];if(!f)return
 e.target.value='';src=f;$('input').hidden=true;$('filelabel').hidden=false;$('filelabel').textContent=f.name;clearAll()
 if(e.target.id==='arc'){src=null;start(f,true);$('size').textContent=bytes(f.size)}
}
$('file').onchange=$('arc').onchange=loadFile
select(0);$('run').click()

$('verify').onclick=()=>$('original').click()
$('original').onchange=async e=>{
 const a=e.target.files[0],b=restored
 e.target.value=''
 if(!a||!b)return
 const id=++ticket,msg=$('match')
 if(a.size!==b.size){msg.textContent='Khác kích thước · gốc '+bytes(a.size)+', khôi phục '+bytes(b.size);return}
 try{
  for(let i=0;i<a.size;i+=2097152){
   let [x,y]=await Promise.all([a,b].map(f=>f.slice(i,i+2097152).arrayBuffer().then(v=>new Uint8Array(v))))
   if(id!==ticket)return
   for(let j=0;j<x.length;j++)if(x[j]!==y[j]){msg.textContent='Sai khác đầu tiên tại byte thứ '+fmt(i+j+1)+'.';return}
   msg.textContent='Đã đối chiếu '+bytes(i+x.length)
  }
  msg.textContent='Đã đối chiếu đủ '+bytes(a.size)+' · Khớp từng byte với tệp gốc.'
 }catch{if(id===ticket)msg.textContent='Không thể đọc tệp gốc. Hãy chọn lại tệp.'}
}
