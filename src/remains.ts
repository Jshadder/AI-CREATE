import type {Game} from './game.ts'
import type {Mob,Species,Remains} from './model.ts'
import {clamp,seed,sat,lerp,ease} from './math.ts'
import {monsters} from './catalog.ts'
import {floorAt} from './physics.ts'

export type Material='bronze'|'iron'|'wing'|'spirit'|'petal'|'china'|'brine'|'silk'
export const surface:Record<Species,Material>={
  crab:'bronze',moth:'wing',pike:'iron',wisp:'spirit',shell:'china',harpy:'wing',
  pod:'petal',hound:'bronze',gunner:'bronze',blade:'iron',jelly:'brine',eel:'brine',
  mimic:'bronze',quill:'spirit',gargoyle:'china',sentry:'iron',shade:'spirit',chorus:'spirit',
  pierrot:'silk',reel:'silk',raptor:'wing',lancer:'iron',ceramic:'china',lionfish:'brine',coil:'brine',dart:'silk',lamplighter:'bronze',
  warden:'iron',orchid:'petal',anvil:'bronze',siren:'brine',scribe:'spirit',keeper:'iron',
  eclipse:'spirit',twin:'silk',prima:'silk',alcyon:'wing',chilong:'china',lampholder:'silk'
}
export const sparks:Record<Material,[string,string,string]>={
  bronze:['#a74428','#f1862d','#fff292'],iron:['#354468','#8eb6e6','#fff7d7'],
  wing:['#6361c7','#6ddde6','#fffce6'],spirit:['#41328d','#b187ff','#bbfffa'],
  petal:['#931653','#ff498b','#ffedc5'],china:['#132f83','#6ecbff','#fbfcf8'],
  brine:['#2c329e','#4cdde4','#d6fbfc'],silk:['#a52752','#f66da0','#ffedb0']
}

// Death is already final when we create this record. It never spawns a
// physics body, holds up a door, rolls loot, inflicts damage or writes a save.
export function leaveRemains(g:Game,m:Mob,dir:number,crushing:boolean){
  const {x,y,kind}=m
  const type=surface[kind],fly=!!monsters[kind].fly
  const dx=(crushing?14:8)*dir
  const floor=floorAt(g.list,x+dx,y,74,Math.max(2,m.w/5))
  const depth=floor?clamp(floor.y-y,0,74):48
  const landing=type==='spirit'?.189:depth>1?Math.min(.481,.115+Math.sqrt(depth/504)):.121
  const linger=type==='iron'||type==='china'||type==='bronze'?.214:.134
  const burn=landing+linger
  const q:Remains={x,y,kind,age:0,life:burn+.477,dropTime:landing,burnTime:burn,dx,
    floor:floor?floor.y:y+48,scale:m.spawn.veteran?1.14:1,direction:m.face,fly,seed:Math.abs(seed(m.id))%65536}
  if(g.remains.length>=14)g.remains.shift()
  g.remains.push(q)
}
export function restingPose(q:Remains){
  const type=surface[q.kind],t=q.age,progress=sat(t/q.dropTime)
  const ash=sat((t-q.burnTime)/(q.life-q.burnTime))
  const floating=type==='spirit'
  const fall=sat((progress-.19)*1.235)
  const bob=fall*(1-fall)*4
  const x=q.x+q.dx*ease(progress*.915)+Math.sin(progress*6.28)*bob*(type==='wing'?4:.34)
  let y=floating?q.y-(progress*6+ash*13):lerp(q.y,q.floor,fall*fall)-(q.fly?3:1.31)*bob
  if(!floating&&progress===1){
    const bounce=sat((t-q.dropTime)/.128)
    y-=(1-bounce)*bounce*(q.fly?4:6)
  }
  return {x,y,ash,progress,frame:t<.085||progress<.58?6:7}
}
