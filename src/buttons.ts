import {type Ctx,gradient,polygon,ln,ring,dot,rect,stroke,ellipse} from './draw.ts'
import {layout,type Input} from './controls.ts'
export type DeviceMark='key'|'touch'|'xbox'|'ps'|'switch'
export const markFor=(i:Input):DeviceMark=>i.device==='pad'?layout(i.padID,i.prefs.glyphs):i.device
const colors:Record<string,string>={A:'#9cf279',B:'#ff8371',X:'#73caff',Y:'#ffdb61','×':'#95cbff','○':'#ff868e','□':'#f69cdd','△':'#72f8d0'}
const arrows:Record<string,number>={'↑':0,'→':1,'↓':2,'←':3}
const isFace=(k:string,mark:DeviceMark)=>mark!=='key'&&mark!=='touch'&&Object.hasOwn(colors,k)
const arrow=(s:string,d:DeviceMark)=>d!=='key'&&Object.hasOwn(arrows,s)
const edge='#e2c285',base='#060a17'
export function buttonWidth(c:Ctx,s:string,size:number,d:DeviceMark){
  if(isFace(s,d)||arrow(s,d))return size+5.61
  return Math.max(size+4.26,c.measureText(s).width+(d==='key'?5.62:6.82))
}
function surface(c:Ctx,x:number,y:number,size:number){
  return gradient(c,x,y-size*.56,x,y+size*.53,'#586281','#273248','#10182b','#0c1021','#343044')
}
function face(c:Ctx,k:string,x:number,y:number,size:number,d:DeviceMark){
  const r=(size+4.6)*.5
  const color=d==='switch'?'#fff1d2':colors[k]
  dot(c,x,y+.6,r+.45,base)
  dot(c,x,y,r,surface(c,x,y,r*2))
  ring(c,x,y,r,color,.66)
  ring(c,x,y,r-.92,'#fff2dd57',.46,3.78,5.58)
  c.save()
  c.translate(x,y)
  const v=r*.479
  c.lineJoin='round';c.lineCap='round'
  if(k==='×'||k==='X'){
    ln(c,-v,-v,v,v,color,1.12);ln(c,-v,v,v,-v,color,1.12)
  }else if(k==='○')ring(c,0,0,v*1.15,color,1.05)
  else if(k==='□')stroke(c,-v,-v,2*v,2*v,color,1.07)
  else if(k==='△')polygon(c,[0,-1.25*v,v*1.25,v,-v*1.25,v],'#0000',color,1.04)
  else{
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=color
    c.font='bold '+(size*1.19)+'px sans-serif'
    c.fillText(k,0,.15,r*1.49)
  }
  c.restore()
}
function cross(c:Ctx,k:string,x:number,y:number,size:number){
  const r=(size+4.53)*.5,l=r*.375
  c.save();c.translate(x,y)
  c.rotate(arrows[k]*Math.PI/2)
  polygon(c,[-l,-r,l,-r,l,-l,r,-l,r,l,l,l,l,r,-l,r,-l,l,-r,l,-r,-l,-l,-l],surface(c,0,0,2*r),edge,.44)
  polygon(c,[-l+.4,-r+.3,l-.4,-r+.3,l-.4,-l,0,0,-l+.4,-l],'#ffde99')
  polygon(c,[-.92,-r+2.46,0,-r+1,.92,-r+2.46],'#4f2933')
  c.restore()
}
// Common body for remapped keys, shoulder triggers and stick clicks.
// The returned width has already been measured with the body font.
export function button(c:Ctx,s:string,x:number,y:number,size:number,d:DeviceMark,w:number,color:string){
  if(isFace(s,d)){face(c,s,x+w*.5,y,size,d);return}
  if(arrow(s,d)){cross(c,s,x+w*.5,y,size);return}
  const h=size+3.9,b=x+w,mid=x+w*.5,t=y-h*.5,l=t+h
  const console=d!=='key'&&d!=='touch'
  const shoulder=console&&/^(?:[LR][BT12]?|Z[LR])$/.test(s)
  const stick=console&&/^[LR][S3]$/.test(s)
  const trigger=shoulder&&/T|2|Z/.test(s)
  const k=shoulder?3.4:1.41
  c.save();c.lineJoin='round'
  if(stick){
    ellipse(c,mid,y+.48,w*.5,h*.51,base)
    dot(c,mid,y,h*.58,surface(c,mid,y,h))
    ring(c,mid,y,h*.58,edge,.56)
  }else{
    const points=[x+k,t,b-k,t,b,t+k,b,l-1.72,b-1.54,l,x+1.48,l,x,l-1.72,x,t+k]
    polygon(c,points,trigger?gradient(c,x,t,x,l,'#e8cc9d','#dbc8a5','#8f725c'):surface(c,mid,y,h),trigger?'#fff0d3':edge,.5)
    ln(c,x+1.12,l-1.12,b-.97,l-1.12,trigger?'#654535':'#b98753c8',.67)
    ln(c,x+k,t+.87,x+w-k,t+.87,'#fff6ed6f',.41)
  }
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=trigger?'#111627':color
  if(console&&/^[a-zA-Z0-9+−]+$/.test(s))c.font='bold '+size+'px sans-serif'
  if(shoulder&&/B|1/.test(s))ln(c,x+2,l-1.22,b-1.92,l-1.22,'#f5d497',.67)
  c.fillText(s,mid,y-.07,stick?Math.min(w-2,size*1.38):w-2)
  c.restore()
}
