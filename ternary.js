// Adaptive arithmetic coding over a balanced ternary alphabet.
// All interval products are exact integers below 2^53.
function ternaryCoder(input,cap){
 const Q=268435456,H=2*Q,F=4*Q
 let lo=0,hi=F-1,code=0,pos=0,pending=0
 const out=input?null:new Uint8Array(cap)
 function bit(){check(pos<input.length*8+30);return (input[pos>>3]>>(7-(pos++&7)))&1}
 function write(v){
  if(pos>=out.length*8)throw tooBig31
  out[pos>>3]|=v<<(7-(pos++&7))
 }
 function send(v){write(v);while(pending){write(1-v);pending--}}
 if(input)for(let i=0;i<30;i++)code=code*2+bit()
 function symbol(t,a,b,c){
  let total=a+b+c,range=hi-lo+1
  let left=lo+Math.floor(range*a/total),right=lo+Math.floor(range*(a+b)/total)
  if(input)t=code<left?-1:code<right?0:1
  if(t<0)hi=left-1
  else if(!t){lo=left;hi=right-1}
  else lo=right
  for(;;){
   let off
   if(hi<H){off=0;if(!input)send(0)}
   else if(lo>=H){off=H;if(!input)send(1)}
   else if(lo>=Q&&hi<3*Q){off=Q;if(!input)pending++}
   else break
   lo=2*(lo-off);hi=2*(hi-off)+1
   if(input)code=2*(code-off)+bit()
  }
  return t
 }
 return {symbol,finish(){pending++;send(lo<Q?0:1);return out.slice(0,Math.ceil(pos/8))}}
}
const tooBig31=Symbol('candidate exceeds best')
function learn31(counts,j,trit){
 if(++counts[j+trit+1]>=2048){counts[j]>>=1;counts[j+1]>>=1;counts[j+2]>>=1}
}
// Quantization by powers of three, with all remainder trits retained.
// The last two digits form a remainder in [-4,4], i.e. x = 9q + r.
function signal31(src,n,op,input,cap,stride=0){
 const audio=op===16,k=audio?11:6
 const ac=ternaryCoder(input,cap),stats=new Uint16Array(3*32*12*6*3)
 const result=new Uint8Array(n),energy=[1,1,1]
 const view=new DataView(result.buffer),raw=src&&new DataView(src.buffer,src.byteOffset,n)
 let x1=0,x2=0
 for(let i=0;i<n;){
  let wide=audio&&i+1<n,channel=audio?0:i%3
  let pred,ctx
  if(audio){
   pred=2*x1-x2
   ctx=31-Math.clz32(energy[0]+1)
  }else{
   let l=i>=3?result[i-3]:0,u=i>=stride?result[i-stride]:0,d=i>=stride+3?result[i-stride-3]:0
   pred=Math.max(Math.min(l,u),Math.min(Math.max(l,u),l+u-d))
   let gradient=Math.abs(l-d)+Math.abs(u-d)
   ctx=31-Math.clz32(1+gradient+(energy[channel]>>3))
  }
  let value=input?0:wide?raw.getUint16(i,true):src[i]
  let diff=wide?(value-pred)<<16>>16:(value-pred)<<24>>24
  let z=0,power=wide?59049:243,tail=0
  for(let j=0;j<(wide?k:6);j++,power/=3){
   let index=(((channel*32+ctx)*12+j)*6+tail)*3
   let t=input?0:Math.floor((diff+(power-1)/2)/power)
   t=ac.symbol(t,2*stats[index]+1,2*stats[index+1]+1,2*stats[index+2]+1)
   learn31(stats,index,t)
   diff-=t*power;z=z*3+t
   tail=z===0?0:z===1?1:z===-1?2:z>1?3:4
  }
  check(wide?z>=-32768&&z<=32767:z>=-128&&z<=127)
  energy[channel]+=Math.abs(z)-(energy[channel]>>3)
  if(wide){view.setUint16(i,z+pred,true);x2=x1;x1=view.getUint16(i,true);i+=2}
  else result[i++]=z+pred
 }
 return input?result:ac.finish()
}
// Context mixing. Probability at each prefix backs off to shorter histories.
// The hash table stores counts only. Collisions affect length, never reconstruction.
function text31(src,n,input,cap){
 const ac=ternaryCoder(input,cap),out=new Uint8Array(n)
 const counts=new Uint16Array(3*524288),keys=new Int32Array(5)
 let h=0
 for(let i=0;i<n;i++){
  let node=1,x=input?0:(src[i]<<24>>24),value=0
  for(let power=243;power;power=Math.floor(power/3)){
   let a=1,b=1,c=1
   for(let j=0;j<=4;j++){
    let mask=j===4?-1:(1<<(8*j))-1
    let hash=Math.imul((h&mask)^Math.imul(node+512*j,0x9e3779b1),0x85ebca6b)
    let ix=keys[j]=((hash^(hash>>>16))&524287)*3
    let l=counts[ix],m=counts[ix+1],r=counts[ix+2]
    if(!l&&!m&&!r)continue
    let weight=j?10:3,total=a+b+c
    a=Math.max(1,Math.round(a*32/total))+weight*l
    b=Math.max(1,Math.round(b*32/total))+weight*m
    c=Math.max(1,Math.round(c*32/total))+weight*r
   }
   let t=input?0:Math.floor((x+(power-1)/2)/power)
   t=ac.symbol(t,a,b,c)
   for(let j=0;j<=4;j++)learn31(counts,keys[j],t)
   x-=t*power;value=value*3+t;node=node*3+t+1
  }
  check(value>=-128&&value<=127)
  out[i]=value;h=(h<<8)|out[i]
 }
 return input?out:ac.finish()
}
function stride31(a){
 if(a.length<54||a[0]!==66||a[1]!==77)return 0
 const v=new DataView(a.buffer,a.byteOffset,a.length),width=v.getUint32(18,true)
 return width>0&&width<=600000&&v.getUint16(28,true)===24&&v.getUint32(30,true)===0?Math.ceil(width*3/4)*4:0
}
// Rectangular unquoted CSV. Transpose the delimiter-separated grid twice.
// Treat CR as part of a field so LF and CRLF survive unchanged.
function transpose31(a){
 let s=utf(a),trailing=s.endsWith('\n')
 if(trailing)s=s.slice(0,-1)
 let fields=0
 for(let i=0;i<s.length;i++)if((s[i]===','||s[i]==='\n')&&++fields>300000)return null
 let rows=s.split('\n').map(row=>row.split(',')),width=rows[0].length
 if(width<2||rows.length<2||rows.some(r=>r.length!==width))return null
 let t=Array.from({length:width},(_,i)=>rows.map(r=>r[i]).join(',')).join('\n')
 return enc.encode(t+(trailing?'\n':''))
}
