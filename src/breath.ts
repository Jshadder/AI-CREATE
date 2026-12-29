import type {Mob,Species} from './model.ts'
import {sat} from './math.ts'

// Motion keys are selected from simulation time. A held warning may use
// several drawings but never moves the beginning of a damage window.
type Phrase={
  rest:number[];walk?:number[];wind:number[];strike:number[];recover:number[]
  restHz?:number
}
const phrasing:Partial<Record<Species,Phrase>>={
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
  gunner:{rest:[0],walk:[8,1,0,4,9,0],wind:[4,0,10,10,2,2,2,2],
    strike:[11,11,3,2,2,11,11,5],recover:[5,3,10,0,0]}
}
function sample(seq:number[],age:number){
  return seq[Math.min(seq.length-1,Math.floor(sat(age)*seq.length))]
}
export function phrased(m:Mob){
  const seq=phrasing[m.kind]
  if(!seq)return
  if(m.anim==='hurt'||m.stun>0)return 6
  const t=m.time/Math.max(m.next,.001)
  if(m.state==='wind')return sample(seq.wind,t)
  if(m.state==='attack'){
    if(m.kind==='moth')return m.vy>53?5:m.vy< -44?11:3
    // The delayed pellet leaves at .24, even on the second difficulty.
    if(m.kind==='gunner')return m.time<.082?11:m.time<.151?3:m.time<.24?2:m.time<.324?11:5
    return sample(seq.strike,t)
  }
  if(m.state==='recover'&&m.anim==='recover')return sample(seq.recover,t)
  if(m.anim==='walk'&&seq.walk)return sample(seq.walk,m.stride*.25)
  return seq.rest[Math.floor(m.age*(seq.restHz||3))%seq.rest.length]
}
