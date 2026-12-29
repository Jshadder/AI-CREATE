import type {Mob,MinionKind} from './model.ts'
import {sat} from './math.ts'

// Motion keys are selected from simulation time. A held warning may use
// several drawings but never moves the beginning of a damage window.
type Phrase={
  rest:number[];walk?:number[];wind:number[];strike:number[];recover:number[]
  restHz?:number
}
const phrasing:Record<MinionKind,Phrase>={
  crab:{rest:[0,8,0,0,1,9,1,0,0,0],walk:[8,0,4,1,9,0,4,1],wind:[1,9,0,2,2,10,10,10],
    strike:[3,3,3,3,5,5,5,11],recover:[11,11,2,0,8,0],restHz:3.6},
  moth:{rest:[0,8,1,2,9,2,1,4],wind:[8,0,4,1,10,10,10,10],
    strike:[3,3,5,5],recover:[10,1,8,4,0,8],restHz:27},
  pike:{rest:[0],walk:[9,1,9,0,8,4,8,0],wind:[1,1,10,10,2,2,2,2],
    strike:[3,3,3,3,5,5],recover:[11,11,10,2,1,0]},
  wisp:{rest:[0,0,8,1,1,8,0,4,4,0],wind:[8,9,9,9,1,2,10,10],
    strike:[3,3,3,5,5,5],recover:[11,11,4,0,8,0],restHz:6.38},
  shell:{rest:[0],walk:[9,1,0,8,4,0],wind:[1,2,2,10,10,10,10],
    strike:[3,3,3,3,3,5,5],recover:[11,11,10,1,0]},
  harpy:{rest:[0,4,1,9,2,9,1,4],wind:[1,4,0,8,8,10,10,10],
    strike:[3,3,3,5,5,5],recover:[5,11,11,1,4,0],restHz:21.4},
  pod:{rest:[0,4,1,8,8,1,0,0],wind:[8,1,9,9,2,2,10,10],
    strike:[3,3,3,5,11,11],recover:[11,5,2,9,1,0],restHz:3.44},
  hound:{rest:[0,0,4,0],walk:[1,8,0,4,9,0,1,8],wind:[0,4,2,10,10,10,10],
    strike:[3,3,3,5,5,11],recover:[11,11,2,0,0]},
  blade:{rest:[0,8,1,9,2,3,4],wind:[4,1,2,9,8,10,10,10],strike:[11],recover:[11,11,3,2,1,0],restHz:21},
  jelly:{rest:[0,8,2,8,0,4,1,9,1,4],wind:[9,1,4,8,2,2,10,10],
    strike:[11,11,11,5,5],recover:[3,9,9,1,4,0],restHz:10.5},
  eel:{rest:[1,9,0,8,2,4,0,9],wind:[9,8,2,2,10,10,10],
    strike:[3,11,11,11,5,5],recover:[5,9,4,8,0],restHz:14.1},
  lancer:{rest:[0],walk:[9,1,8,0,4,0,8,1],wind:[0,9,1,2,10,10,10],
    strike:[2,3,3,5,5,11],recover:[11,11,4,8,0]},
  ceramic:{rest:[0],walk:[9,1,8,0,4,0,8,1],wind:[9,1,2,2,10,10,10],
    strike:[3,3,11,2,10,5,5,11,11],recover:[11,11,11,2,4,0]},
  lionfish:{rest:[0,9,1,9,8,4,2,8],wind:[0,1,9,2,4,10,10,10],
    strike:[11,11,3,3,5,5],recover:[3,3,1,9,8,0],restHz:11.1},
  coil:{rest:[8,0,4,1,9,2,9,1,4],wind:[9,0,8,8,2,10,10],
    strike:[11,3,3,5,11,11,5,5],recover:[3,2,9,4,8,0],restHz:8.6},
  pierrot:{rest:[0,0,8,0],walk:[9,1,8,4,0,8],wind:[1,8,4,2,2,10,10,10],
    strike:[3,3,3,5,5,5,11,11],recover:[11,11,2,2,8,0],restHz:3.31},
  reel:{rest:[0,4,9,1,8,1,9,4],wind:[1,9,4,0,2,2,10,10],
    strike:[11,11,11,3,5,5],recover:[5,3,1,8,9,4],restHz:6.4},
  raptor:{rest:[0,8,2,1,9,1,8,4],wind:[9,8,4,0,10,10,2,2],
    strike:[3,3,11,11,11],recover:[5,5,9,1,8,0],restHz:23.7},
  sentry:{rest:[0],walk:[9,1,8,0,4,0,8,1],wind:[1,4,10,10,2,2,2],
    strike:[3,3,5,5,11,11],recover:[11,11,4,1,0]},
  shade:{rest:[0],walk:[8,1,9,4,8,0],wind:[0,8,10,10,10,2,2],
    strike:[2,3,3,3,5,5,11,11],recover:[11,11,4,4,0,0]},
  chorus:{rest:[0,4,8,1,3,9,2,9,0],wind:[1,4,0,10,10,8,11,11],
    strike:[11,11,3,3],recover:[5,10,9,2,1,0],restHz:14.7},
  mimic:{rest:[0,0,0,8,0,0,0,0,0,0,0,0,9,0],walk:[8,0,4,9],wind:[9,1,11,1,1,2,10,10],
    strike:[3,3,3,5,5,11],recover:[11,11,1,9,9,8,0,0],restHz:4.2},
  quill:{rest:[4,0,8,8,0,9,1,1,9,0],wind:[8,8,9,1,2,10,10],
    strike:[3,3,11,11,5],recover:[11,11,5,9,9,0],restHz:5.6},
  gargoyle:{rest:[0,4,1,9,2,9,4,8],wind:[8,0,9,9,10,10,10],
    strike:[3,3,3,3,5,5],recover:[5,5,11,11,1,4,8],restHz:11.4},
  dart:{rest:[0,1,2,8,3,8,1,9],wind:[9,4,4,4,10,10],strike:[5,5,6,11],recover:[6,5,10,1,9,0],restHz:22.3},
  lamplighter:{rest:[0],walk:[0,1,8,2,3,8],wind:[0,6,9,9,4,4,4],
    strike:[5,10,4,6,0],recover:[11,11,2,0]},
  gunner:{rest:[0],walk:[8,1,0,4,9,0],wind:[4,0,10,10,2,2,2,2],
    strike:[11,11,3,2,2,11,11,5],recover:[5,3,10,0,0]}
}
function sample(seq:number[],age:number){
  return seq[Math.min(seq.length-1,Math.floor(sat(age)*seq.length))]
}
export function phrased(m:Mob){
  const seq=phrasing[m.kind as MinionKind]
  if(!seq)return
  if(m.stun>0)return m.kind==='dart'||m.kind==='lamplighter'?7:6
  if(m.state==='recover'&&m.anim==='hurt')return sample(seq.recover,m.time/Math.max(.23,m.next))
  const t=m.time/Math.max(m.next,.001)
  if(m.state==='wind')return sample(seq.wind,t)
  if(m.state==='attack'){
    if(m.kind==='lamplighter')return m.time<.103?5:m.time<.21?10:m.time<.343?11:m.time<.751?6:0
    if(m.kind==='dart')return m.time<.07?5:m.time<m.next-.059?11:6
    if(m.kind==='pierrot')return m.time<.242?3:m.time<.343?5:11
    if(m.kind==='blade')return [11,11,4,11,11,5][Math.floor(m.time*32)%6]
    if(m.kind==='harpy')return m.vy>67?5:3
    if(m.kind==='mimic'||m.kind==='hound')return m.grounded?11:m.vy<0?3:5
    if(m.kind==='moth')return m.vy>53?5:m.vy< -44?11:3
    // The delayed pellet leaves at .24, even on the second difficulty.
    if(m.kind==='gunner')return m.time<.082?11:m.time<.151?3:m.time<.24?2:m.time<.324?11:5
    return sample(seq.strike,t)
  }
  if(m.state==='recover'&&m.anim==='recover')return sample(seq.recover,t)
  if(m.anim==='walk'&&seq.walk)return sample(seq.walk,m.stride*.25)
  return seq.rest[Math.floor(m.age*(seq.restHz||3))%seq.rest.length]
}
