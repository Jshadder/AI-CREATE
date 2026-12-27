import {clamp} from './math.ts'

// The smaller motor starts quickly. Keep a clean tap for an edge contact
// and let the heavier weight lead for a floor strike or for taking a hit.
export const balances={
  general:[1,.65],blade:[1,.26],parry:[1,.53],heavy:[.57,1],
  hurt:[.46,1],step:[.82,.17],chime:[.92,.41],thunder:[.81,1]
} as const
export type Impact=keyof typeof balances
export interface Pulse{strength:number;ms:number;impact:Impact}
type Legacy={pulse?:(level:number,ms:number)=>Promise<boolean>|boolean}
type Compat=Gamepad&{hapticActuators?:ArrayLike<Legacy>}
const motor=(pad:Gamepad)=>(pad as Compat).hapticActuators?.[0]||pad.vibrationActuator as Legacy|undefined
export function support(pad:Gamepad|undefined|null){
  try{
    if(typeof pad?.vibrationActuator?.playEffect==='function')return 'dual'
    if(pad&&typeof motor(pad)?.pulse==='function')return 'pulse'
  }catch{}
  return 'none'
}
export function weights(p:Pulse,soft=false){
  const [weak,strong]=balances[p.impact]
  const force=clamp(p.strength,0,1)*(soft?.49:1)
  return {duration:Math.round(clamp(p.ms,0,255)),startDelay:0,weakMagnitude:weak*force,strongMagnitude:strong*force}
}
// No timers or per-frame actuator requests. A gesture produces at most
// one pulse, even if the browser takes a while to resolve its promise.
export async function sendPulse(pad:Gamepad|null,p:Pulse,soft=false){
  if(!pad||!pad.connected)return 'missing'
  const data=weights(p,soft)
  try{
    const kind=support(pad)
    if(kind==='dual'){
      const r=await pad.vibrationActuator.playEffect('dual-rumble',data)
      return r==='preempted'?'interrupted':'complete'
    }
    if(kind==='pulse'){
      const ok=await motor(pad)!.pulse!(Math.max(data.weakMagnitude,data.strongMagnitude),data.duration)
      return ok===false?'interrupted':'complete'
    }
    return 'missing'
  }catch{return 'error'}
}
export function stopPulse(pad:Gamepad|null){
  try{
    if(!pad)return
    const m=pad.vibrationActuator
    if(typeof m?.reset==='function')void Promise.resolve(m.reset()).catch(()=>{})
    else if(support(pad)==='pulse')void Promise.resolve(motor(pad)?.pulse?.(0,0)).catch(()=>{})
  }catch{}
}
