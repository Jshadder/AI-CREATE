import type {Game} from './game.ts'
import type {Mob,Save} from './model.ts'
import {FLOOR,W,clamp,ease,lerp,sat,sign} from './math.ts'

// Fei is disarmed, never slain. Put enough space between both figures to
// see her hands, even after a point-blank plunge or a hit next to a door.
export const metalOnStone=.48
export const porcelainOnStone=1.369
const held=.81
export const leaveSword=(s:Save)=>s.flags.twin&&!s.flags.returnedSword&&!s.flags.holdEast&&!s.flags.towerOpened&&!s.flags.safeHarbor
export function stance(hero:number,other:number){
  const face=sign(hero-other)
  let x=0,d=face,best=Infinity
  // The lift and the hilt both accept proximity interactions. Keep both
  // reachable before AND after returning the sword. Pick the nearest valid
  // landing in the original direction unless the wall forces a crossover.
  for(const side of [face,-face]){
    const lo=side>0?34:hero+48,hi=side>0?hero-48:W-34
    for(const [a,b] of [[lo,Math.min(hi,378-33-Math.max(0,20*side))],[Math.max(lo,378+33-Math.min(0,20*side)),hi]]){
      if(a>b)continue
      const place=clamp(other-side*10,a,b)
      const score=Math.abs(place-other+side*10)+(side===face?0:26)
      if(score<best){x=place;d=side;best=score}
    }
  }
  return {x,d}
}
export function disarm(m:Mob,hero:number){
  const place=stance(hero,m.x)
  m.tx=place.x;m.face=place.d
}
export function trucePose(t:number){
  if(t<.18)return 40
  if(t<.41)return 41
  if(t<.676)return 42
  if(t<held)return 43
  if(t<1.044)return 44
  if(t<1.285)return 45
  if(t<1.563)return 46
  return 47
}
// Two shorter skips after the hilt strikes the floor. Angle and contact
// times are evaluated on the simulation clock, not render frame count.
export function rapier(m:Mob){
  const t=m.dying,d=m.face
  const x=m.origin.x+d*10,dest=m.tx+20*d
  const start=m.origin.y-22
  const u=sat(t/metalOnStone)
  const v=sat((t-metalOnStone)/.173)
  const q=sat((t-metalOnStone-.173)/.083)
  const h=lerp(start,FLOOR-2.42,u*u)-Math.sin(u*Math.PI)*15.25-4*v*(1-v)*6.6-4*q*(1-q)*1.84
  return {x:lerp(x,dest-6*d,u)+(v*4+q*2)*d,y:h,angle:6.2831853*(1-u)-.092*(1-u)-.24*Math.sin(v*Math.PI)+.046}
}
export function lowerBlade(g:Game,m:Mob,old:number){
  const t=m.dying
  m.x=lerp(m.origin.x,m.tx,ease(t/.443))
  if(old<metalOnStone&&t>=metalOnStone){
    const at=m.tx+13*m.face
    g.sound('disarm',at,.79)
    g.shake(.81);g.vibrate(.18,68)
    g.burst(at,FLOOR-2,'#ffcc93',9,70,'streak',-Math.PI/2,2.79,169,1.31,.29)
    g.dust(m.tx,FLOOR,5,45)
  }
  if(old<held&&t>=held){
    g.sound('unmask',m.tx,.57)
    g.burst(m.x+m.face*12,m.y-22,'#ff7b7c',5,33,'petal',-Math.PI*.82,2.6,69,1.7,.72)
  }
  if(old<porcelainOnStone&&t>=porcelainOnStone){
    g.sound('plate',m.x+m.face*19,.44,1.27)
    g.vibrate(.09,31)
  }
}
