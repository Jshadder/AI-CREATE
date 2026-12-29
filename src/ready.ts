// The stock is independent of the short lockout between steps. Finishing
// that lockout in mid-air must not manufacture a third dodge.
import type {Save,Hero} from './model.ts'
import {has} from './catalog.ts'

export const FEI_STEP=.361, FEI_STRIKE=.328, KOI_SHOT=.256
export function dashStock(s:Save,p:Hero){
  const onFoot=p.grounded||p.jumpGrace>0
  if(!s.flags.drift)return onFoot?1:0
  const double=has(s,'lark')
  if(onFoot||!p.dashAir)return double?2:1
  return double&&!p.dodge?1:0
}
export const dashWait=(s:Save)=>(s.flags.drift?.352:.448)*(has(s,'kite')?.78:1)
export const canDash=(s:Save,p:Hero)=>p.dashCooldown<=0&&dashStock(s,p)>0
export const rushWait=(s:Save)=>has(s,'kite')?.278:.354
export const feiStock=(a:Hero)=>a.grounded||!a.dashAir?1:0
export const canFeint=(a:Hero)=>a.dashCooldown<=0&&feiStock(a)>0
