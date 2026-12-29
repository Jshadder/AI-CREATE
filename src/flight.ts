import type {Mob, Species} from './model.ts'
import type {Game} from './game.ts'
import type {Point} from './math.ts'
import {clamp,lerp,smooth,W,FLOOR as F} from './math.ts'

// Intent and collision use the same motion model. A committed dive never
// consults the player or their decoy again after the start of the tell.
const speed:Partial<Record<Species,number>>={dart:291,raptor:362,eel:328,gargoyle:236,moth:219,harpy:268,blade:268}
export const isFlier=(m:Mob)=>speed[m.kind]!==undefined
export function velocity(m:Mob){
  const dx=m.aim.x-m.x,dy=m.aim.y+m.h*.5+3-m.y
  const v=speed[m.kind]!,len=Math.hypot(dx,dy)
  return {vx:dx*v/(len||1),vy:dy*v/(len||1),time:clamp((len+29)/v,.19,.81)}
}
export const swooping=(m:Mob)=>(m.kind==='chilong'||m.kind==='lampholder')&&m.act===0||
  m.kind==='alcyon'&&(m.act===0||m.act===3)||m.kind==='orchid'&&m.act===2||
  m.kind==='siren'&&m.act===0||m.kind==='scribe'&&m.act===3

export function lockFlight(m:Mob){
  const d=m.face
  if(m.kind==='orchid'){m.tx=clamp(m.aim.x+d*84,53,W-53);m.ty=F-3}
  else if(m.kind==='siren'){m.tx=clamp(m.x+d*(m.phase>1?315:253),63,417);m.ty=F-12}
  else if(m.kind==='scribe'){m.tx=clamp(m.aim.x+d*48,56,W-56);m.ty=F-4}
  else if(m.kind==='lampholder'){m.tx=clamp(m.aim.x+d*82,48,W-48);m.ty=clamp(m.aim.y+36,111,F)}
  else if(m.kind==='chilong'){m.tx=clamp(m.aim.x+d*96,59,W-59);m.ty=clamp(m.aim.y+42,92,F)}
  else if(m.kind==='alcyon'&&m.act===0){m.tx=clamp(m.aim.x+d*89,59,W-59);m.ty=F}
  else if(m.kind==='alcyon'){
    m.tx=m.x>W*.5?57:W-57;m.ty=F;m.face=m.tx>=m.x?1:-1;m.aim={x:m.tx,y:F-26}
  }
}

export const endOfDive=.88
export const diveX=(start:Point,m:Mob,u:number)=>lerp(start.x,m.tx,smooth(u))
export const diveY=(start:Point,m:Mob,u:number)=>lerp(start.y,m.ty,smooth(u*1.63))
export function altitude(g:Game,m:Mob,x:number,y:number){
  const minY=Math.max(m.h+5,m.home.y-152)
  let maxY=m.boss?g.room.h-48:Math.min(g.room.h-48,m.home.y+114)
  for(const pl of g.list){
    if(pl.active&&!pl.oneWay&&pl.y>=m.home.y-6&&x>pl.x-m.w*.39&&x<pl.x+pl.w+m.w*.39)maxY=Math.min(maxY,pl.y)
  }
  return clamp(y,minY,maxY)
}
export function flightPoint(g:Game,m:Mob,u:number){
  let x:number,y:number
  if(m.boss){
    x=diveX(m,m,u*endOfDive)
    y=diveY(m,m,u*endOfDive)
  }else{
    const v=velocity(m)
    x=m.x+u*v.vx*v.time
    y=m.y+u*v.vy*v.time
  }
  const edge=m.w*.5+(m.boss?24:10)
  return {x:clamp(x,edge,g.room.w-edge),y:altitude(g,m,x,y)-m.h*.5}
}
