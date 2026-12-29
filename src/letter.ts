import {R, rect, clipRect, line, ln, stroke, dot, ring, ellipse, star, diamond, polygon, gradient, radial, glow, images, backdrop, canvas} from './draw.ts'
import type { Ctx,Paint } from './draw.ts'
import { TAU, W,H,clamp,sat,smooth,lerp,mod,rnd } from './math.ts'
import type { Input,Action } from './controls.ts'
import {keys} from './controls.ts'
import {button,buttonWidth,markFor,type DeviceMark} from './buttons.ts'
import {clasp,corners,fillet,jewel,ribbon,glint} from './bookwork.ts'

export const C={night:'#060a1a',panel:'#0a142a',edge:'#806443',rim:'#d2b076',gold:'#f2d39a',vellum:'#fff2cf',white:'#fff9e9',
  silver:'#d0dbe6',sub:'#afbfd4',dusk:'#8997ae',amber:'#f6b673',ruby:'#fa717c',mint:'#9de1d8',aqua:'#82cdec',ink:'#02081a',slate:'#2d3c52'}
const baseFont='Vesper,"Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun","Microsoft YaHei",serif'
const families={body:baseFont,brush:'Tide,'+baseFont,roman:'Roman,'+baseFont,diary:'Diary,'+baseFont}
type Face=keyof typeof families
export function font(c:Ctx,size:number,face:Face='body'){c.font=size+'px '+families[face]}
export function measure(c:Ctx,str:string,size=9,face:Face='body'){
  font(c,size,face)
  return c.measureText(str).width
}
export function wrap(c:Ctx,str:string,size:number,max:number,face:Face='body') {
  let text=''
  const lines:string[]=[]
  font(c,size,face)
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
export function text(c:Ctx,s:string|number,x:number,y:number,size=9,col:Paint=C.white,align:Align='left',max=1000,border=0,face:Face='body') {
  font(c,size,face)
  c.textBaseline='middle';c.textAlign=align
  c.fillStyle=col
  const str=String(s)
  if(border>0){
    c.lineWidth=border;c.strokeStyle='#010411d9';c.lineJoin='round'
    c.strokeText(str,x,y,max)
  }
  c.fillText(str,x,y,max)
}
export function caps(c:Ctx,s:string,x:number,y:number,size=6,col:Paint=C.gold,align:Align='left',space=.9,max=1000,face?:Face,border=0) {
  const family=face||(/^[A-Z0-9 .,:!’#·/&+\-]+$/.test(s)?'roman':'body')
  if('letterSpacing' in c){
    c.letterSpacing=space+'px'
    text(c,s,x+(align==='center'?space*.5:align==='right'?space:0),y,size,col,align,max,border,family)
    c.letterSpacing='0px'
  }else text(c,s,x,y,size,col,align,max,border,family)
}
export function brush(c:Ctx,s:string,x:number,y:number,size=16,col:Paint=C.vellum,align:Align='left',max=1000,space=.64,border=.87){
  caps(c,s,x,y,size,col,align,space,max,'brush',border)
}
export function paragraph(c:Ctx,s:string,x:number,y:number,width:number,size=9,col:Paint=C.silver,gap=14,limit=9,align:Align='left',face:Face='body') {
  const lines=wrap(c,s,size,width,face)
  for(const a of lines.slice(0,limit)) {
    text(c,a,x,y,size,col,align,width+size*.6,0,face)
    y+=gap
  }
  return y
}
export function promptText(s:string,input:Input) {
  return s.replace(/{(\w+)}/g,(_,n)=>Object.hasOwn(keys,n)?'〔'+input.name(n as Action)+'〕':'')
}
export function keyWidth(c:Ctx,s:string,size=7.3,device:DeviceMark='key'){
  font(c,size)
  return buttonWidth(c,s,size,device)
}
export function key(c:Ctx,s:string,x:number,y:number,size=7.3,keyColor:string=C.vellum,device:DeviceMark='key') {
  const w=keyWidth(c,s,size,device)
  button(c,s,x,y,size,device,w,keyColor)
  return w
}
export function keyText(c:Ctx,s:string,input:Input,x:number,y:number,size=8,color:string=C.white,align:Align='left',max=400,display=true,context:'auto'|'menu'|'field'='auto'){
  const mark=markFor(input)
  const bits=s.split(/({\w+})/).filter(Boolean)
  const parts=bits.map(piece=>{
    const k=piece.slice(1,-1)
    const keyed=piece.startsWith('{')&&Object.hasOwn(keys,k)
    const str=keyed?input.name(k as Action,context):piece
    return {keyed,str,w:keyed?keyWidth(c,str,size*.86,mark)+2.3:measure(c,str,size)}
  })
  const width=parts.reduce((a,b)=>a+b.w,0)
  if(display){
    const scale=Math.min(1,max/Math.max(width,1))
    c.save();c.translate(x,y);c.scale(scale,scale)
    let pos=align==='left'?0:align==='center'?-.5*width:-width
    for(const part of parts){
      if(part.keyed)key(c,part.str,pos+1.07,0,size*.86,C.vellum,mark)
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
  rect(c,x,y,w,h,gradient(c,x,y,x+w*.29,y+h,'#19293f','#0c192c','#091125','#0f1931'))
  rect(c,x,y,w,h*.53,gradient(c,x,y,x,y+h*.53,'#d5b2750c','#262d4500'))
  rect(c,x,y+h-6,w,6,gradient(c,x,y+h-6,x,y+h,'#04081800','#02071b84'))
  c.restore()
  if(!style){stroke(c,x,y,w,h,accent,.51);return}
  fillet(c,x,y,w,h,accent)
  stroke(c,x+2.1,y+2.1,w-4.2,h-4.2,accent+'53',.32)
  const k=style===2?'sea':style===3?'tower':style===4?'quill':'ruby'
  corners(c,k,x,y,w,h,style===1?13.1:17.3,style===1?.88:1)
}
export function chip(c:Ctx,x:number,y:number,w:number,h:number,col:string=C.gold){
  const g=gradient(c,x,y,x+w,y,col+'0c',col+'33',col+'3a',col+'33',col+'0c')
  rect(c,x,y,w,h,g)
  rule(c,x,y,w,col);rule(c,x,y+h,w,col)
}
export function current(c:Ctx,x:number,y:number,w:number,h:number,t:number,col:string=C.rim){
  const danger=col===C.ruby
  const edge=gradient(c,x,y,x+w,y,col,col+'cf',col+'60',col+'08')
  rect(c,x,y,w,h,gradient(c,x,y,x+w,y,danger?'#bb2942a1':'#973448b5',danger?'#bd364c5f':'#803c4e73','#461a390f'))
  rect(c,x,y,w,h,gradient(c,x,y,x,y+h,'#f3bd8751','#ba61780c','#22081b2b'))
  ln(c,x,y,x+w,y,edge,.58);ln(c,x,y+h,x+w,y+h,edge,.47)
  ln(c,x,y,x,y+h,col,.64)
  const yy=y+h*.5
  const z=Math.sin(t*4.1)*.55
  diamond(c,x,yy,2.92,C.night,col,.55,1.6)
  diamond(c,x,yy,1.77,'#b61639','#ffab85',.51,1.51)
  star(c,x+z,yy-.62,1.23,'#fff8d0')
  glint(c,x,y,w,t)
}
const portraitSets=[['hero','echo','light','diver','ink','child','smith','cat','queen'],['warden','orchid','anvil','siren','scribe','keeper','twin','eclipse','sea'],['stitch','post','prima','alcyon'],['painter','chilong'],['fei','watch','mask','broken'],['lampholder']]
export function portrait(c:Ctx,name:string,x:number,y:number,w:number,h=w,flip=false,frame=true,trim=.016){
  const b=name==='lampholder'?5:portraitSets[4].includes(name)?4:portraitSets[3].includes(name)?3:portraitSets[2].includes(name)?2:portraitSets[1].includes(name)?1:0,i=portraitSets[b].indexOf(name)
  if(i<0)return false
  const a=images[b===5?'wickFace':b===4?'mirageFace':b===3?'porcelainFaces':b===2?'wings':b?'villains':'characters']
  if(!a)return false
  const n=b===5?1:b>=2?2:3,q=a.width/n,z=b===3?a.height:a.height/n
  if(name==='prima'||name==='painter')flip=!flip
  let dw=q*(1-2*trim),dh=z*(1-2*trim)
  const sc=Math.max(w/dw,h/dh)
  dw=w/sc;dh=h/sc
  c.save();c.imageSmoothingEnabled=true
  if(flip){c.translate(x+w,y);c.scale(-1,1)}
  c.drawImage(a,(i%n)*q+(q-dw)*.5,Math.floor(i/n)*z+(z-dh)*.38,dw,dh,flip?0:x,flip?0:y,w,h)
  c.restore()
  if(frame){
    fillet(c,x,y,w,h,C.rim)
    stroke(c,x+1.38,y+1.38,w-2.76,h-2.76,'#f1d1a97e',.37)
    corners(c,'quill',x,y,w,h,Math.min(h*.23,14.5))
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
  const size=17.3,x=34,y=18.37
  const titleWidth=Math.min(204,measure(c,name,size,'brush')+name.length*.45)
  const rightWidth=Math.min(164,measure(c,right,8.23))
  rect(c,0,0,W,34,gradient(c,0,0,0,34,'#010515a6','#0b0f21a8','#02071a40'))
  jewel(c,'waxing',18.81,y,18.68)
  brush(c,name,x,y+.19,size,C.vellum,'left',204,.47,1.07)
  const left=x+titleWidth+7.1
  const space=438-left-rightWidth
  if(space>37&&sub){
    diamond(c,left-1,y+.92,1.11,color)
    caps(c,sub,left+5,y+1.28,6.47,color,'left',1.14,space)
  }
  if(right)text(c,right,461,19.31,8.23,C.silver,'right',163,.67)
  const grad=gradient(c,5,0,475,0,C.rim+'00',C.rim,C.rim+'4e',C.rim,C.rim+'00')
  ln(c,5,34,W-5,34,grad,.55)
  ln(c,14,35.15,W-14,35.15,'#9d6c4b55',.33)
  for(const d of [-1,1])diamond(c,240+d*219,34,1.42,C.rim)
  jewel(c,'arch',240,32.29,154,9.35)
}
export function footer(c:Ctx,input:Input,s:string,left=''){
  rect(c,0,244,W,26,gradient(c,0,244,0,H,'#03081674','#030816f1'))
  rule(c,11,244,W-22,C.edge)
  const n=keyText(c,s,input,463,256.52,8.04,C.silver,'right',left?284:432)
  if(left)keyText(c,left,input,17,256.52,8.04,C.gold,'left',W-n-43)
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

