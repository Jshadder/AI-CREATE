import {R, rect, clipRect, line, ln, stroke, dot, ring, ellipse, star, diamond, polygon, gradient, radial, glow, images, backdrop, canvas} from './draw.ts'
import type { Ctx,Paint } from './draw.ts'
import { TAU, W,H,clamp,sat,smooth,lerp,mod,rnd } from './math.ts'
import type { Input,Action } from './controls.ts'
import {keys} from './controls.ts'

export const C={night:'#060a1a',panel:'#0a142a',edge:'#806443',rim:'#d2b076',gold:'#f2d39a',vellum:'#fff2cf',white:'#fff9e9',
  silver:'#cbd8e4',sub:'#a6b4c9',dusk:'#78869a',amber:'#f6b673',ruby:'#fa717c',mint:'#9de1d8',aqua:'#82cdec',ink:'#02081a',slate:'#2d3c52'}
const baseFont='px Vesper,"Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun","Microsoft YaHei",serif'
export function font(c:Ctx,size:number){c.font=size+baseFont}
export function measure(c:Ctx,str:string,size=9){
  font(c,size)
  return c.measureText(str).width
}
export function wrap(c:Ctx,str:string,size:number,max:number) {
  let text=''
  const lines:string[]=[]
  font(c,size)
  const bad=/^[，。、；！？：」』）”’》…\)\],.!?:]/u
  const glyphs=Array.from(str)
  for(let i=0;i<glyphs.length;i++){
    let char=glyphs[i]
    if(char==='\n'){lines.push(text);text='';continue}
    if(/[a-z0-9]/i.test(char)){
      while(i<glyphs.length-1&&/[a-z0-9.\-%]/i.test(glyphs[i+1]))char+=glyphs[++i]
    }
    if(text&&c.measureText(text+char).width>max&&!bad.test(char)){
      const tail=/[「『（“‘《]$/.test(text)
      lines.push(tail?text.slice(0,-1):text)
      text=(tail?text.at(-1)!:'')+char.trimStart()
    }else text+=char
  }
  if(text!=='')lines.push(text)
  return lines
}
type Align='left'|'center'|'right'
export function text(c:Ctx,s:string|number,x:number,y:number,size=9,col:Paint=C.white,align:Align='left',max=1000,border=0) {
  font(c,size)
  c.textBaseline='middle';c.textAlign=align
  c.fillStyle=col
  const str=String(s)
  if(border>0){
    c.lineWidth=border;c.strokeStyle='#010411d9';c.lineJoin='round'
    c.strokeText(str,x,y,max)
  }
  c.fillText(str,x,y,max)
}
export function caps(c:Ctx,s:string,x:number,y:number,size=6,col:Paint=C.gold,align:Align='left',space=.9,max=1000) {
  font(c,size)
  const spacing='letterSpacing' in c
  if(spacing){
    c.letterSpacing=space+'px'
    text(c,s,x,y,size,col,align,max)
    c.letterSpacing='0px'
  }else text(c,s,x,y,size,col,align,max)
}
export function paragraph(c:Ctx,s:string,x:number,y:number,width:number,size=9,col:Paint=C.silver,gap=14,limit=9,align:Align='left') {
  const lines=wrap(c,s,size,width)
  for(const a of lines.slice(0,limit)) {
    text(c,a,x,y,size,col,align,width+size*.6)
    y+=gap
  }
  return y
}
export function promptText(s:string,input:Input) {
  return s.replace(/{(\w+)}/g,(_,n)=>Object.hasOwn(keys,n)?'〔'+input.name(n as Action)+'〕':'')
}
export function keyWidth(c:Ctx,s:string,size=7.3){return Math.max(11,measure(c,s,size)+6)}
export function key(c:Ctx,s:string,x:number,y:number,size=7.3,keyColor:string=C.vellum) {
  const w=keyWidth(c,s,size),h=size+4
  const a=x,b=x+w,t=y-h*.5,l=y+h*.5,k=1.8
  const d=[a+k,t,b-k,t,b,t+k,b,l-k,b-k,l,a+k,l,a,l-k,a,t+k]
  polygon(c,d,gradient(c,x,t,x,l,'#394657','#151f36','#172137'),C.rim,.47)
  ln(c,x+1,y+h*.5-.8,x+w-1,y+h*.5-.8,'#76644d',.4)
  text(c,s,x+w*.5,y+.1,size,keyColor,'center',w-2)
  return w
}
export function keyText(c:Ctx,s:string,input:Input,x:number,y:number,size=8,color:string=C.white,align:Align='left',max=400,display=true){
  const bits=s.split(/({\w+})/).filter(Boolean)
  const parts=bits.map(piece=>{
    const k=piece.slice(1,-1)
    const keyed=piece.startsWith('{')&&Object.hasOwn(keys,k)
    const str=keyed?input.name(k as Action):piece
    return {keyed,str,w:keyed?keyWidth(c,str,size*.86)+2.3:measure(c,str,size)}
  })
  const width=parts.reduce((a,b)=>a+b.w,0)
  if(display){
    const scale=Math.min(1,max/Math.max(width,1))
    c.save();c.translate(x,y);c.scale(scale,scale)
    let pos=align==='left'?0:align==='center'?-.5*width:-width
    for(const part of parts){
      if(part.keyed)key(c,part.str,pos+1.07,0,size*.86)
      else text(c,part.str,pos,0,size,color)
      pos+=part.w
    }
    c.restore()
  }
  return Math.min(max,width)
}
export function rule(c:Ctx,x:number,y:number,w:number,col:string=C.rim,ornament=false){
  const grad=gradient(c,x,y,x+w,y,col+'00',col+'bf',col,col+'bf',col+'00')
  ln(c,x,y,x+w,y,grad,.48)
  if(ornament){
    diamond(c,x+w*.5,y,2,C.night,col,.45,1.22)
    dot(c,x+w*.5,y,.63,col)
    for(const d of [-1,1])diamond(c,x+w*.5+d*6,y,.75,col,undefined,.4,1.2)
  }
}
export function pointer(c:Ctx,x:number,y:number,d:number,color:string=C.gold,s=1) {
  c.save();c.translate(x,y);c.scale(d*s,s)
  polygon(c,[-7,-3,.25,0,-7,3,-4.5,0],color)
  diamond(c,-7.5,0,1.15,color)
  ln(c,-10,0,-13,0,color,.48)
  c.restore()
}
export function corner(c:Ctx,x:number,y:number,d:number,e:number,col:string=C.rim){
  c.save();c.translate(x,y);c.scale(d,e)
  c.beginPath();c.moveTo(1,16);c.quadraticCurveTo(1,8,4,5)
  c.quadraticCurveTo(5,3,10,2);c.lineTo(19,1);c.strokeStyle=col;c.lineWidth=.55;c.stroke()
  c.beginPath();c.moveTo(4,14);c.bezierCurveTo(3,3,12,4,14,4)
  c.strokeStyle=col+'99';c.lineWidth=.38;c.stroke()
  diamond(c,.3,.3,1.38,col)
  diamond(c,5,5,1.4,col,undefined,.5,1.32)
  star(c,1,13,1.41,col);star(c,13,1,1.41,col)
  c.restore()
}
export function panel(c:Ctx,x:number,y:number,w:number,h:number,accent:string=C.rim,alpha=.91,style=1){
  c.save()
  c.globalAlpha*=alpha
  rect(c,x,y,w,h,gradient(c,x,y,x+w*.24,y+h,'#16233c','#0b142a','#090e20','#0c192d'))
  c.restore()
  stroke(c,x,y,w,h,accent,.53)
  if(style>0){
    stroke(c,x+1.7,y+1.7,w-3.4,h-3.4,accent+'5c',.33)
    for(const d of [-1,1])for(const e of [-1,1])corner(c,x+(d<0?w:0),y+(e<0?h:0),d,e,accent)
  }
}
export function chip(c:Ctx,x:number,y:number,w:number,h:number,col:string=C.gold){
  const g=gradient(c,x,y,x+w,y,col+'0b',col+'36',col+'50',col+'32',col+'06')
  rect(c,x,y,w,h,g)
  rule(c,x,y,w,col);rule(c,x,y+h,w,col)
}
export function current(c:Ctx,x:number,y:number,w:number,h:number,t:number,col:string=C.rim){
  const edge=gradient(c,x,y,x+w,y,col,col+'9a',col+'2d',col+'05')
  rect(c,x,y,w,h,gradient(c,x,y,x+w,y,col+'51',col+'20',col+'00'))
  ln(c,x,y,x+w,y,edge,.48);ln(c,x,y+h,x+w,y+h,edge,.48)
  ln(c,x,y,x,y+h,col,.65)
  diamond(c,x,y+h*.5,2.3,C.night,col,.6,1.38)
  diamond(c,x,y+h*.5,.95,C.vellum)
  star(c,x+mod(t*35,w),y,1.68,C.vellum,.28)
}
const portraitSets=[['hero','echo','light','diver','ink','child','smith','cat','queen'],['warden','orchid','anvil','siren','scribe','keeper','twin','eclipse','sea'],['stitch','post','prima','alcyon'],['painter','chilong'],['fei','watch','mask','broken']]
export function portrait(c:Ctx,name:string,x:number,y:number,w:number,h=w,flip=false,frame=true,trim=.016){
  const b=portraitSets[4].includes(name)?4:portraitSets[3].includes(name)?3:portraitSets[2].includes(name)?2:portraitSets[1].includes(name)?1:0,i=portraitSets[b].indexOf(name)
  if(i<0)return false
  const a=images[b===4?'mirageFace':b===3?'porcelainFaces':b===2?'wings':b?'villains':'characters']
  if(!a)return false
  const n=b>=2?2:3,q=a.width/n,z=b===3?a.height:a.height/n
  if(name==='prima'||name==='painter')flip=!flip
  let dw=q*(1-2*trim),dh=z*(1-2*trim)
  const sc=Math.max(w/dw,h/dh)
  dw=w/sc;dh=h/sc
  c.save();c.imageSmoothingEnabled=true
  if(flip){c.translate(x+w,y);c.scale(-1,1)}
  c.drawImage(a,(i%n)*q+(q-dw)*.5,Math.floor(i/n)*z+(z-dh)*.38,dw,dh,flip?0:x,flip?0:y,w,h)
  c.restore()
  if(frame){
    stroke(c,x,y,w,h,C.edge,.7)
    stroke(c,x+1,y+1,w-2,h-2,C.rim,.32)
    for(const d of [-1,1])for(const e of [-1,1])corner(c,x+(d<0?w:0),y+(e<0?h:0),d,e)
  }
  return true
}
export function screenBase(c:Ctx,name:string,alpha=.81,x=.5) {
  backdrop(c,name,0,0,W,H,true,x)
  c.save();c.globalAlpha*=alpha
  rect(c,0,0,W,H,gradient(c,0,0,W,H,'#0c1225','#070e1e','#0a1023','#040813'))
  c.restore()
  rect(c,0,0,W,H,gradient(c,0,0,0,270,'#03081660','#03081600','#03081600','#03081691'))
}
export function header(c:Ctx,name:string,sub:string,right='',color=C.gold){
  text(c,name,20,20,15,C.vellum)
  caps(c,sub,26+measure(c,name,15),22,6.3,color,'left',1.01,200)
  if(right)text(c,right,460,21,8.1,C.silver,'right',162)
  const grad=gradient(c,11,0,478,0,C.rim+'00',C.rim,C.rim+'77',C.rim,C.rim+'00')
  ln(c,6,34,W-6,34,grad,.51)
  diamond(c,19,34,1.75,C.rim)
  diamond(c,461,34,1.75,C.rim)
}
export function footer(c:Ctx,input:Input,s:string,left=''){
  rect(c,0,244,W,26,gradient(c,0,244,0,H,'#03081630','#030816d4'))
  rule(c,12,244,W-24,C.edge)
  const n=keyText(c,s,input,463,256.7,7.7,C.silver,'right',left?281:425)
  if(left)keyText(c,left,input,17,256.7,7.7,C.gold,'left',W-n-46)
}
export function fillMeter(c:Ctx,x:number,y:number,w:number,h:number,u:number,base:string,light:string,shade:string,delay=0) {
  rect(c,x,y,w,h,'#050a18')
  stroke(c,x-.47,y-.47,w+.94,h+.94,'#b18d57',.45)
  const width=w*sat(u)
  if(delay>u)rect(c,x,y,w*sat(delay),h,'#ffe7b2')
  if(width>0){
    c.fillStyle=gradient(c,x,y,x,y+h,light,base,shade)
    c.fillRect(x,y,width,h)
    ln(c,x,y+.5,x+width,y+.5,'#fff3d98c',.44)
    ln(c,x+width-.55,y+.5,x+width-.55,y+h-.5,light,.77)
  }
}
const random=rnd(376281)
const stars=Array.from({length:83},()=>[random()*W,random()*H,random(),random(),random()*TAU])
export function embers(c:Ctx,t:number,scarlet=false,opacity=.78){
  c.save()
  for(let i=0;i<stars.length;i++){
    const [p,q,depth,k,a]=stars[i]
    const x=mod(p+t*(.5+depth*9)+5*Math.cos(t*.67+a),W+18)-9
    const y=mod(q-t*(4+k*8)+4*Math.sin(t*.92+a),H+20)-10
    c.globalAlpha=opacity*sat(.55+.4*Math.sin(t*1.74+a))*(.47+.53*depth)
    if(scarlet&&i%9===0){
      const d=2+depth*4
      ellipse(c,x,y,d,d*(.19+.12*Math.sin(t+a)),i%3?'#901829':'#db3d3f',t*1.25+a)
      ln(c,x,y,x+.78*d*Math.cos(t*1.25+a),y+.78*d*Math.sin(t*1.25+a),'#ff816285',.3)
    }else{
      const size=depth*.63+.16
      dot(c,x,y,size,'#ffdf9f')
      if(depth>.8&&i%2===1)star(c,x,y,size*2.31,'#ffefcb',.13*Math.sin(t))
    }
  }
  c.restore()
}

