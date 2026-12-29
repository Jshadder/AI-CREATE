import type {Mob,BossKind} from './model.ts'
import {repeatPose} from './casting.ts'
import {sat} from './math.ts'
import {kneel} from './coda.ts'

export interface Sequence {
  // Keys are spaced in simulation time. Repeated keys are intentional holds.
  rest:number[]
  stride:number[]
  change:number[]
  wind:number[][]
  release:number[][]
  tired:number[]
}
export const blocking:Record<BossKind,Sequence>={
  warden:{
    rest:[0,0,0,0,0,1,1,0],stride:[12,0,6,12,0,13],change:[5,10,0,7,4,4,7,1],
    wind:[
      [0,1,2,2,2,2,2,2],[1,2,7,7,4,4,4,4],
      [0,0,13,13,15,15,15,15],[0,1,14,7,7,7,7,7]
    ],
    release:[
      [3,3,3,3,8,8,14,14],[8,9,9,9,9,9,5,5],
      [16,16,16,16,16,16,17,17],[3,3,3,8,14,7,2,2,3,8]
    ],tired:[9,5,5,5,5,5,5,1]
  },
  orchid:{
    rest:[0,0,6,6,17,17,6,0],stride:[6,0,0,7,0,6],change:[6,17,17,2,14,14,9,9,16,0],
    wind:[
      [6,0,7,12,12,12,12],[6,17,2,2,14,14,14],[6,6,0,7,7,8,8],[0,7,1,9,9,9,9]
    ],release:[
      [13,13,13,3,0],[16,16,16,16,1,0],[8,15,15,15,15,4,8],[16,1,9,9,1,1,16,16,0]
    ],tired:[10,10,6,17,17,0]
  },
  anvil:{
    rest:[0,0,0,2,0,0,0,0],stride:[1,0,6,0],change:[8,4,2,15,16,16,10,5,0],
    // Keep the overhead fists high until impact. The furnace door opens
    // for the coal volley. The low crouch always leads to a running start.
    wind:[
      [2,2,7,7,3,3,3,3],[0,1,2,12,12,12,12],[0,0,2,15,15,15,15],[2,7,3,3,7,10,10]
    ],release:[
      [4,4,8,8,8,8,4,4],[9,13,13,14,13,13,14,13,9],[16,16,10,5,16,16,5,2],[4,4,8,8,10,5,5,2]
    ],tired:[4,8,17,17,17,17,4,2]
  },
  siren:{
    rest:[0,0,7,7,0,0],stride:[0,6,1,2,1,0],change:[7,0,6,14,15,15,9,3,6],
    wind:[
      [1,0,7,12,12,12],[6,0,1,6,14,14,14],[0,7,7,0,3,9,9],[1,2,7,16,16,16]
    ],release:[
      [17,17,8,13,13,13,13,4,1],[15,15,15,3,9,3,6],[17,17,17,8,0,2],[0,3,16,15,15,3,9,6]
    ],tired:[10,5,5,0]
  },
  scribe:{
    rest:[0,6,12,12,0,6,0],stride:[0,1,1,0,6,0],change:[5,17,12,13,2,9,3,3,9,6],
    wind:[
      [0,6,9,7,7,7],[1,0,12,13,13,13],[0,12,1,9,3,3,3],[6,17,17,2,14,14,14]
    ],release:[
      [15,15,8,14,14,14,2],[16,16,16,3,16,16,6],[9,15,15,14,2,2],[4,4,4,4,4,8]
    ],tired:[10,5,17,17,0]
  },
  twin:{
    // Let the wrist lead the point. The fan actually opens in the
    // preparation, and the second volley has its own draw in phase two.
    rest:[12,12,13,13,12,13,13,12],stride:[16,17,18,19],change:[23,21,20,14,14,14,15,15,12,13],
    wind:[
      [12,13,14,20,20,21,21],[12,24,24,24,25,25,25],[12,13,2,7,7,7,6],[23,20,20,2,2,2]
    ],release:[
      [20,22,22,22,8,23,23],[26,26,26,27,27,27,6,12],[4,4,4,4,1,23],[8,22,22,22,3,23]
    ],tired:[5,5,23,12]
  },
  keeper:{
    rest:[0,0,0,0,2,2,0,0],stride:[1,0,6,0],change:[5,10,15,15,14,14,9,9,2],
    wind:[
      [1,2,7,12,12,12,12],[0,6,2,2,4,4,4],[0,1,0,2,16,16,16],
      [0,2,9,9,14,14,14],[2,9,16,17,17,17,17]
    ],release:[
      [13,13,13,3,8,1],[17,17,9,9,4,2],[8,8,1,7,12,12,13,13,13,8],
      [15,15,15,15,15,15,15],[4,17,17,4,17,17,4,17,17,4,9,2]
    ],tired:[15,15,5,5,5,5,5,0]
  },
  eclipse:{
    rest:[0,6,0,1,2,1,0],stride:[0,6,0,1,2,1,0],change:[5,10,7,16,16,7,3,8,9,9,4],
    wind:[
      [0,1,2,3,7,7,7],[6,0,1,12,12,12,12],[1,2,3,14,14,14,14],
      [6,0,2,15,15,15,15],[0,6,0,1,2,10,5,7,16,16,16]
    ],release:[
      [13,13,8,8,0,6,1,2,3],[4,9,9,4,4,9,9,4,1],[4,9,9,4,4,9,9],
      [8,15,15,8,15,15,8,15,15,0],[17,17,17,17,8,10,5]
    ],tired:[10,5,5,5,1]
  },
  prima:{
    rest:[0,0,0,6,6,0,1,0],stride:[1,13,0,6],change:[5,17,17,9,6,0,4,4,1],
    wind:[
      [0,6,1,1,1,1],[6,0,2,7,12,12,12],[6,0,13,13,13,13],
      [0,6,1,7,2,2,2],[6,1,6,0,4,4,4]
    ],release:[
      [3,8,8,3,3,0],[13,1,14,14,14,14,3,2,15],[0,16,0,16,0,16,0],
      [8,3,3,3,8,3],[7,2,17,17,17,9]
    ],tired:[15,15,12,12,7,7,6,0]
  },
  alcyon:{
    rest:[0,3,1,6,2,1,3,0],stride:[0,3,1,6,2,1,3],change:[5,10,14,14,7,15,15,0],
    wind:[
      [3,0,7,7,12,12,12],[1,6,3,0,15,15,15],[2,6,3,0,3,9,9],
      [1,9,2,1,4,4,4],[7,0,1,9,1,14,14,14]
    ],release:[
      [13,13,13,13,8,8,4],[16,16,9,9,1,0,16,16],[16,6,1,3,16,6,2],
      [12,8,17,17,17,17,17,1],[15,15,0,7,0,9,9,3]
    ],tired:[10,5,5,6,2,1]
  },
  lampholder:{
    rest:[0,0,0,1,1,2,2,1,1,0],stride:[1,2,3,4,3,2,1,0],
    change:[11,12,12,13,14,14,13,13,13,3,1],
    wind:[
      [0,1,6,6,6,7,7],[2,3,5,9,9,9],[2,1,12,13,13,13,13],
      [0,6,12,13,14,14,14],[5,9,9,9,5,5,5,5]
    ],
    release:[
      [7,8,8,8,8,8,4,10],[9,3,10,10,6,10,2],
      [14,13,13,17,13,13,12],[10,10,11,11,11,6,0],
      [14,10,10,11,11,12,13,9,5,1]
    ],
    tired:[11,11,11,6,0,0]
  },
  chilong:{
    rest:[0,0,2,2,0,6,6,0],stride:[0,2,1,6,0,6,1,2],change:[10,6,12,12,15,15,16,16,9,0],
    wind:[
      [6,2,6,0,7,7,7],[1,6,2,0,14,14,14],[6,0,7,7,0,4,4],
      [6,0,7,7,2,1,1],[6,7,7,2,4,15,15,15]
    ],release:[
      [13,13,8,17,17,17,1],[9,9,14,9,9,14,9,9,2],[9,9,4,4,9,0,0],
      [8,17,1,8,17,17,3],[16,16,16,16,9,4,4]
    ],tired:[10,5,12,12,0,0]
  }
}
export function sample(keys:number[],progress:number){
  return keys[Math.min(keys.length-1,Math.floor(sat(progress)*keys.length))]
}
export function act(m:Mob){
  const name=m.kind as BossKind
  const seq=blocking[name]
  const t=sat(m.time/(m.next||1))
  if(name==='lampholder'){
    if(m.dead||m.dying)return m.dying<.117?15:m.dying<.25?16:m.dying<kneel?17:11
    if(m.stun>0)return m.stun>.417?16:15
  }
  if(m.dead||m.dying)return m.dying<.176?10:m.dying<kneel?5:11
  if(m.stun>0)return m.stun>.26?10:5
  if(m.state==='change')return sample(seq.change,t)
  if(m.state==='wind')return sample(seq.wind[m.act],t)
  if(m.state==='attack'){
    if(name==='twin'&&m.act===1&&m.phase>1){
      if(m.time<.178)return 26
      if(m.time<.266)return 24
      if(m.time<.332)return 25
      if(m.time<.537)return 26
      return 27
    }
    return repeatPose(m)??sample(seq.release[m.act],t)
  }
  if(m.state==='recover'){
    if(name==='warden'&&m.act===2)return t<.77?17:0
    if(m.anim==='hurt')return sample(seq.tired,t)
    if(t<.265&&seq.release[m.act])return sample(seq.release[m.act],.92+.08*t)
  }
  if(m.anim==='walk')return sample(seq.stride,m.stride*.25)
  if(m.anim==='fly')return sample(seq.stride,(m.age*.885)%1)
  return sample(seq.rest,(m.age*.532)%1)
}
