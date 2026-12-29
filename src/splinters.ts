import type {Game} from './game.ts'
import type {Shot} from './model.ts'
import {missiles,type Missile} from './shotFrames.ts'
import {sat} from './math.ts'

export const heated=new Set(['ember','coal','cannon','meteor'])
const long=new Set<Missile>(['knife','hand','feather','fish','leaf'])
export const breakable=(q:Shot)=>!q.fromHero&&(q.kind==='seed'||q.kind==='chord'||q.kind==='page')
export function glyph(q:Shot):Missile|undefined{
  const v=q.reflected||q.kind
  if(heated.has(v))return 'cannon'
  if(v==='chord'&&q.origin?.kind==='siren')return 'conch'
  if(Object.hasOwn(missiles,v))return v as Missile
}
export function span(f:Missile,r:number){
  if(f==='page')return 2.34*r
  if(f==='seed'||f==='chord'||f==='conch')return 2.43*r
  return (f==='anchor'?2.53:long.has(f)?3.03:f==='gem'||f==='tear'||f==='spool'?2.28:1.944)*r
}
export function heading(q:Shot){
  return q.kind==='anchor'&&q.vx===0?Math.atan2(0,q.x-(q.aim?.x??0)):Math.atan2(q.vy+q.wave*Math.cos(7*q.age),q.vx)
}
export function rotation(q:Shot,f:Missile,t:number,a=heading(q)){
  switch(f){
    case 'cannon':return a+q.spin*1.62
    case 'anchor':return a+.14*Math.cos(t*11)
    case 'page':return a+q.spin*.73
    case 'fish':return a+.21*Math.sin(q.age*24)
    case 'spool':return .35*Math.sin(q.age*18)
    case 'feather':return a+.16*Math.sin(q.age*13)
    case 'seed':return a+.22*Math.sin(q.age*9)
    case 'chord':case 'bell':case 'conch':return .22*Math.cos(t*8.8)+(f==='bell'?1.42:0)
    default:return a
  }
}
const pieces=Object.keys(missiles) as Missile[]
export function halfIndex(n:number){return pieces[n>>1]}
type Reason='blade'|'wall'|'gust'|'hymn'|'return'
// The two halves are cropped from the original projectile at its live
// angle. This is cosmetic and must consume none of the combat RNG stream.
export function scatter(g:Game,q:Shot,why:Reason){
  if(q.life<=0)return
  q.life=0
  const kind=q.reflected||q.kind,x=q.x,y=q.y,r=q.radius
  const field=why==='gust'||why==='hymn'
  const col=field?'#c6fff9':q.color
  const slash=why==='blade'
  if(slash)g.sound(kind==='page'?'break.page':kind==='seed'?'break.seed':'break.chord',x,.54)
  if(g.settings.particles<=0||q.delay>0)return
  const frame=glyph(q)
  // Cut silhouettes are reserved for deliberate breaks. In a curtain of
  // projectiles, dissipating every pellet at full intensity obscures the next.
  if(frame&&!g.settings.light&&g.settings.particles>=.4&&(slash||why==='return'||why==='gust'&&breakable(q))){
    const w=span(frame,r),a=rotation(q,frame,g.animTime)
    const soft=kind==='page'||kind==='seed'||kind==='leaf'||kind==='feather'
    for(let i=0;i<2;i++){
      const d=i*2-1
      const dx=d*Math.cos(a),dy=d*Math.sin(a)
      g.particle('half',x+dx*w*.25,y+dy*w*.25,col,w,soft?.45:.302,
        q.vx*.084+dx*37+d*15,q.vy*.066+dy*42-42,soft?122:345,soft?2.6:1.28,
        a,d*(soft?6.5:11.9),2*pieces.indexOf(frame)+i)
    }
  }
  const a=slash?(g.p.face>0?-.86:-2.28):Math.atan2(-q.vy,-q.vx)
  const k=sat(r/7)
  if(kind==='seed'||kind==='leaf'){
    g.burst(x,y,'#ffa5bd',slash?5:3,74,'petal',a,2.74,69,2+k,.48)
  }else if(kind==='page'){
    g.burst(x,y,'#ffe9b6',slash?5:3,68,'scrap',a,3.6,76,2.1+k,.54)
  }else if(kind==='chord'||kind==='bell'){
    g.burst(x,y,col,slash?3:1,54,'note',-1.52,2.56,-39,1.48,.36)
  }else if(kind==='bubble'||kind==='wave'||kind==='tear'||kind==='fish'){
    g.burst(x,y,'#bdf7ff',4,67,'bubble',a,3.17,-75,1.86,.34)
  }else if(heated.has(kind)||kind==='knife'||kind==='hand'||kind==='anchor'){
    g.burst(x,y,heated.has(kind)?'#ffc683':'#ffedbd',5,141,'streak',a,2.74,188,1.18,.236)
  }else g.burst(x,y,col,4,81,'chip',a,4,167,2.21,.34)
  if(slash||why==='return'){
    g.particle('line',x+g.p.face*12,y-5,'#fffbd0',26,.104,0,-24,0,0,g.p.face>0?-.39:Math.PI+.39)
    g.particle('flash',x,y,col,7,.147,0,0,0,0,.28)
  }else if(field)g.burst(x,y,col,2,67,'star')
}
