import type {Game} from './game.ts'
import type {Ctx} from './draw.ts'
import {ellipse,glow,sprite,star,ln,gradient,rect,dot,ring,diamond} from './draw.ts'
import {beat} from './companion.ts'
import {ease,sat,lerp,smooth,TAU,clamp} from './math.ts'
import {porcelainOnStone} from './truce.ts'

// The silvering is 134 units across in glasslake. Coordinates in this
// routine are local to its oval, far above the hitboxes. The children
// follow the combatants, not the scrolling/impact displacement.
const middle=239.4,level=89.25
const summer='#ffdc99',winter='#b4e4ff'
export function glassMoment(g:Game){
  const m=g.boss
  if(!m||m.dead||g.s.flags.twin)return 'after'
  if(m.phase<2)return 'shared'
  return 'parted'
}
export function mirrorOfReeds(c:Ctx,g:Game){
  const m=g.boss,p=g.p,f=g.s.flags,t=g.animTime
  const state=glassMoment(g)
  const truce=state==='after'
  const end=m?.dead?smooth((m.dying-.35)/1.19):1
  const part=state==='parted'||truce
  const separated=part?m?.state==='change'?smooth(m.time/.89):1:0
  const low=g.settings.light
  const join=m?.lastParry&&m.age-m.lastParry<beat*4?1-sat((m.age-m.lastParry)/(beat*4)):0
  c.save()
  c.translate(middle,level)
  c.beginPath();c.ellipse(0,0,65.55,56.94,0,0,TAU)
  c.clip()
  const hue=truce?summer:part?'#fbadb8':winter
  const base=31.18
  const a=truce?.39+.39*end:.45+.24*join
  c.globalAlpha=a
  rect(c,-66,base,132,33,gradient(c,0,base,0,57,'#081a32b5','#070a21','#15122e'))
  if(!low){
    glow(c,0,base,45,hue,.56)
    for(let i=0;i<12;i++){
      const k=(i*1.352+t*.25)%1
      const x=47*Math.sin(t*.45+i*17),y=base+1.4+k*18
      ln(c,x-i%4-3,y,x+2+i%7,y,i%3?'#89dbf9a2':'#ffe8b692',.36)
    }
  }
  ln(c,-54,base,54,base,hue,.57)
  // At first the child in the water can only copy the one above it.
  // At the change of phase the second set of footprints breaks free.
  const side=p.x<240?-1:1
  const travel=clamp((p.x-240)*.158,-32,32)
  const other=clamp(((m?.x??165)-240)*.158,-31,31)
  const chosen=truce?lerp(travel,22.3,end):travel
  let peer=lerp(travel,other,separated)
  if(truce)peer=lerp(peer,-23.3,end)
  const facing=truce?-1:p.face
  const skip=Math.floor(p.run*4)%2
  const ply=truce&&end>.22?(f.returnedSword||f.safeHarbor?2:3):p.swing||p.parry?2:p.vy< -24||Math.abs(p.vx)>21&&skip?1:0
  const raised=truce?0:sat((222-p.y)/110)*14
  const fox=truce&&end>.22?(f.returnedSword||f.safeHarbor?7:4):m?.state==='attack'?6:m?.state==='wind'||Math.abs(m?.vx??0)>20&&Math.floor((m?.age??0)*7)%2?5:4
  const height=.93
  const child=(n:number,x:number,y:number,d:number,tint:string,bright:number)=>{
    const id='child'+n
    if(!low)glow(c,x,y-11,16,tint,.38*bright)
    sprite(c,id,x,y,d,height,undefined,.94*bright)
    sprite(c,id,x,y,d,height,tint,.59*bright)
  }
  c.globalAlpha=truce?.69+.31*end:.66+.23*join
  if(!low&&separated<1){
    c.save();c.translate(0,base+.8);c.scale(1,-.77)
    child(4+Math.min(2,ply),travel,raised,p.face,'#99e8ff',1-separated)
    c.restore()
  }
  if(separated>0){
    const v=separated-1
    child(fox,peer,base+8*v,truce?1:m?.face??-side,'#ffbb9e',separated)
    if(!low){
      c.save();c.translate(0,base+1);c.scale(1,-.52)
      child(fox,peer,0,truce?1:m?.face??-side,'#ff9157',separated*.36)
      child(ply,chosen,0,facing,'#badaff',separated*.4)
      c.restore()
    }
  }
  child(ply,chosen,base-raised,facing,summer,1)
  if(truce&&f.returnedSword&&!f.safeHarbor&&end>.9){
    const a=t%2.18
    if(a<.91){
      const q=a/.91
      ring(c,0,base-13,2.7+5*q,'#ffedbe90',.47)
      star(c,0,base-13,4.74*(1-q),'#fff2ae',q*.26)
    }
  }
  const moment=m?.state==='change'?m.time:truce&&m?.dead?m.dying-porcelainOnStone:0
  if(moment>0&&moment<.87&&!low){
    const s=moment/.87
    c.globalAlpha=(1-s)*.74
    for(let j=0;j<11;j++){
      const i=(j*.618)%1,r=11+ease(s)*41,a=i*TAU+2
      const x=Math.cos(a)*r,y=Math.sin(a)*.91*r
      ln(c,x*.67,y*.67,x,y,'#ffe6c3',.37)
      diamond(c,x,y,1+1.4*(1-s),j%2?summer:winter,undefined,1,1.98)
    }
  }
  if(join>0){
    const b=1-join
    c.globalAlpha=join*.96
    const x=chosen*.54,y=base-13
    ring(c,x,y,b*29,'#ffca75',.93)
    if(b>.25)ring(c,x,y,(b-.25)*29,'#dbfff3',.72)
    star(c,x,y,5.8*join,'#fff9d9',.5-b)
  }
  if(!low)for(let j=0;j<17;j++){
    const x=48*Math.sin(j*4.51+t*.07),u=(j*.617+.127*t)%1,y=base-u*44
    c.globalAlpha=Math.sin(u*Math.PI)*.66
    dot(c,x,y,.38+j%4*.104,j%3?hue:'#ffefca')
  }
  c.restore()
}
