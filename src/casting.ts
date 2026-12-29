import type {Mob,Shot} from './model.ts'

// Measured from the heel pivot of the actual release drawings, in world
// units. A horizontal reach stops short at point blank: a fan may never
// start behind a player who was between the open book and its owner.
type Cast={front:number;up:number;voice:string;cel:number}
const fan:Record<string,Cast>={
  'orchid.seed':{front:28,up:73,voice:'shoot.rose',cel:13},
  'siren.chord':{front:27,up:78,voice:'shoot.voice',cel:15},
  'siren.bubble':{front:0,up:32,voice:'shoot.bubble',cel:0},
  'scribe.page':{front:34,up:64,voice:'shoot.paper',cel:16},
  'twin.knife':{front:21,up:34,voice:'shoot',cel:26},
  'keeper.hand':{front:26,up:65,voice:'shoot.dial',cel:17},
  'prima.ribbon':{front:0,up:46,voice:'shoot.silk',cel:0},
  'lampholder.crane':{front:0,up:59,voice:'shoot.fold',cel:14},
  'chilong.gem':{front:32,up:66,voice:'shoot.glaze',cel:14},
  'alcyon.feather':{front:12,up:33,voice:'shoot.plume',cel:16},
  'eclipse.gem':{front:0,up:58,voice:'shoot.pupil',cel:4},
  'eclipse.tear':{front:0,up:52,voice:'shoot.pupil',cel:8}
}
export function casting(m:Mob,shot:string){return fan[m.kind+'.'+shot]}
export function releasePoint(m:Mob,cast:Cast){
  const reach=Math.min(cast.front,Math.max(0,(m.aim.x-m.x)*m.face-37))
  return {x:m.x+m.face*reach,y:m.y-cast.up}
}
export function volleySound(q:Shot){
  return q.origin&&fan[q.origin.kind+'.'+q.kind]?.voice||'shoot'
}

// When an interval ends between two fixed steps, the volley countdown
// crosses zero on the step before the nominal release. Draw the new pose
// there as well. The remaining frames belong to the wind-up for that blow.
export function repeatPose(m:Mob){
  const i=m.act,t=m.time
  switch(m.kind){
    case 'anvil':if(i===2&&t<.57)return t<.21?16:t<.33?10:t<.48?16:10
      break
    case 'siren':if(i===3&&t<.58)return t<.15?0:t<.35?16:0
      break
    case 'scribe':if(i===1&&m.phase>1&&t<.59)return t<.204?16:t<.37?13:16
      break
    case 'keeper':if(i===4&&t<.943)return t<.199?17:t<.36?16:t<.561?17:t<.731?16:17
      break
    case 'prima':
      if(i===1&&t>=.531)return 15
      if(i===2&&t<.654)return (t+.01)%.224<.115?0:16
      break
    case 'lampholder':if(i===2&&m.phase>1&&t<.57)return t<.18?14:t<.365?13:14
      break
    case 'chilong':if(i===1&&t<(m.phase>1?.649:.423))return t<.128?14:t<.229?9:t<.39?14:t<.468?9:14
      break
    case 'alcyon':
      if(i===2&&m.phase>1&&t<.51)return t<.17?16:t<.337?15:16
      if(i===1&&m.phase>1&&t<.435)return t<.145?16:t<.29?3:16
      break
    case 'eclipse':
      if(i===1&&m.phase>1&&t<.552)return t<.192?4:t<.372?12:4
      if(i===3&&t<(m.phase>1?.817:.494))return t<.14?8:t<.305?15:t<.474?8:t<.621?15:8
      break
  }
  return undefined
}
