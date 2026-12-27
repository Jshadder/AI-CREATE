import type {Mob,BossKind} from './model.ts'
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
    rest:[0,0,0,0,0,1,1,0],stride:[1,0,6,0],change:[5,10,0,7,4,4,7,1],
    wind:[
      [0,1,2,2,2,2,2,2],[1,2,7,7,4,4,4,4],
      [0,0,6,1,1,1,1,2],[0,1,1,7,7,7,7,2]
    ],
    release:[
      [3,3,3,3,8,8,1,1],[8,9,9,9,9,9,5,5],
      [3,3,3,8,8,1,0,0],[3,3,3,8,8,7,2,3,3,8]
    ],tired:[9,5,5,5,5,5,5,1]
  },
  orchid:{
    rest:[0,0,6,6,0,0,0,6],stride:[6,0,0,1,0,6],change:[6,2,2,7,7,9,9,1],
    wind:[
      [6,0,7,7,1,1,1],[6,0,0,2,2,2,7],[6,6,0,7,7,7,8],[0,7,1,9,9,9,9]
    ],
    release:[
      [8,8,3,3,1],[1,3,3,8,0],[8,4,4,4,4,8],[1,9,9,9,1,1,9,3]
    ],tired:[10,10,6,6,6,0]
  },
  anvil:{
    rest:[0,0,0,2,0,0,0,0],stride:[1,0,6,0],change:[8,4,2,10,10,5,5,0],
    // The overhead pose (3) is held until impact. The lowered fists (4,8)
    // appear only in the release and the visible punish window.
    wind:[
      [2,2,7,7,3,3,3,3],[0,1,6,1,2,2,2,2],[0,0,5,5,5,10,10],[2,7,10,10,7,3,3]
    ],
    release:[
      [4,4,8,8,8,8,4,4],[9,9,9,1,9,9,9,1],[10,5,5,5,10,10,5,5],[4,4,8,8,5,10,5,5]
    ],tired:[4,8,8,8,4,4,2,2]
  },
  siren:{
    rest:[0,0,7,7,0,0],stride:[0,6,1,2,1,0],change:[7,0,6,3,9,9,3,6],
    wind:[
      [1,0,7,7,7,2],[6,0,1,6,6,9],[0,7,7,0,6,6,9],[1,2,7,7,7,7]
    ],release:[
      [8,8,4,4,4,4,1],[9,3,3,9,3,6,6],[3,9,9,3,8,2],[0,3,9,3,7,3,9,6]
    ],tired:[10,5,5,0]
  },
  scribe:{
    rest:[0,6,6,0,6,0],stride:[0,1,1,0,6,0],change:[5,0,7,9,3,3,9,6],
    wind:[
      [0,6,9,7,7,7],[1,0,6,6,6,2],[0,1,7,9,3,3,3],[6,2,2,7,7,7]
    ],release:[
      [8,8,4,4,4,2,2],[3,9,3,3,9,3,6],[9,8,3,3,2,2],[8,4,4,4,4,8]
    ],tired:[10,5,5,0]
  },
  twin:{
    rest:[0,0,0,0,0,7,7,0],stride:[6,1,1,1],change:[5,5,7,2,9,9,8,7],
    wind:[
      [0,7,7,2,2,2,1],[0,1,2,2,9,9,9],[0,0,2,7,7,7,7],[1,6,0,0,1,1]
    ],release:[
      [8,3,4,4,4,8],[9,9,3,3,7,2],[7,9,9,8,3,0],[3,8,8,8,3,3]
    ],tired:[5,5,5,5,0]
  },
  keeper:{
    rest:[0,0,0,0,2,2,0,0],stride:[1,0,6,0],change:[5,10,2,4,4,9,9,2],
    wind:[
      [1,2,2,7,7,7,7],[0,6,2,2,4,4,4],[0,1,7,7,2,2,2],[0,2,9,9,9,9,9],[2,9,9,4,4,4,4]
    ],release:[
      [3,3,3,3,8,1],[4,4,9,9,4,2],[8,8,1,7,7,2,3,3,3,1],[8,8,8,2,9,9,9],[9,4,4,4,9,4,4,2]
    ],tired:[5,5,5,5,5,0]
  },
  eclipse:{
    rest:[0,6,0,1,2,1,0],stride:[0,6,0,1,2,1,0],change:[5,10,7,7,3,8,9,9,4],
    wind:[
      [0,1,2,7,7,3,3],[6,0,1,0,4,4,4],[1,2,7,7,7,7],[6,0,3,2,3,3,7],[0,6,0,1,2,10,10,5,3,7,7]
    ],release:[
      [8,8,8,0,6,1,2,3],[9,9,9,4,4,4,1],[4,9,9,4,4,9,9],[8,8,1,0,1,8,8,0],[9,9,9,9,8,10,5]
    ],tired:[10,5,5,5,1]
  },
  prima:{
    rest:[0,0,0,6,6,0,1,0],stride:[1,6,0,6],change:[5,9,9,6,0,4,4,1],
    wind:[
      [0,6,1,1,1,1],[6,0,2,2,7,7,7],[6,0,0,4,4,4],[0,6,1,1,7,1,1],[6,1,6,0,4,4,4]
    ],release:[
      [3,8,8,3,3,0],[6,1,8,8,8,8,3,2,7],[0,4,6,4,1,4,6],[8,3,3,3,8,3],[7,2,9,9,9,9]
    ],tired:[5,5,9,9,9,0]
  },
  alcyon:{
    rest:[0,3,1,6,2,1,3,0],stride:[0,3,1,6,2,1,3],change:[5,10,7,7,0,9,9,0],
    wind:[
      [3,0,7,7,7,4],[1,6,3,0,0,7,7],[2,6,3,0,3,7],[1,9,2,1,3,0,7],[7,0,1,9,1,0,7,7]
    ],release:[
      [8,8,8,4,4,4,4],[9,6,9,9,1,0,9,9],[9,6,1,3,0,6,2],[8,8,8,4,4,4,4,1],[9,9,0,7,0,9,9,3]
    ],tired:[10,5,5,6,2,1]
  },
  chilong:{
    rest:[0,0,2,2,0,6,6,0],stride:[0,2,1,6,0,6,1,2],change:[10,10,7,7,9,4,9,0],
    wind:[
      [6,2,6,0,7,7,7],[1,6,2,0,4,4,4],[6,0,7,7,0,4,4],[6,0,7,7,2,1,1],[6,7,7,2,4,9,9,9]
    ],release:[
      [8,8,3,3,3,8,1],[9,4,9,4,0,3,2],[9,9,4,4,9,0,0],[8,1,8,3,1,8,3],[4,9,9,4,9,9,4]
    ],tired:[10,5,5,0,0]
  }
}
export function sample(keys:number[],progress:number){
  return keys[Math.min(keys.length-1,Math.floor(sat(progress)*keys.length))]
}
export function act(m:Mob){
  const name=m.kind as BossKind
  const seq=blocking[name]
  const t=sat(m.time/(m.next||1))
  if(m.dead||m.dying)return m.dying<.176?10:m.dying<kneel?5:11
  if(m.stun>0)return m.stun>.26?10:5
  if(m.state==='change')return sample(seq.change,t)
  if(m.state==='wind')return sample(seq.wind[m.act],t)
  if(m.state==='attack')return sample(seq.release[m.act],t)
  if(m.state==='recover'){
    if(m.anim==='hurt')return sample(seq.tired,t)
    if(t<.265&&seq.release[m.act])return sample(seq.release[m.act],.92+.08*t)
  }
  if(m.anim==='walk')return sample(seq.stride,m.stride*.25)
  if(m.anim==='fly')return sample(seq.stride,(m.age*.885)%1)
  return sample(seq.rest,(m.age*.532)%1)
}
