import type {Mob} from './model.ts'
import {sat} from './math.ts'

// Emptying the bar by breaking the guard gives a longer punish than
// turning a blow aside. Deflecting a projectile does not stop its owner.
const length={parry:.367,balance:.765}
export function stagger(m:Mob,why:keyof typeof length){
  m.stunnedBy=why
  m.stun=m.boss?length[why]:.78
}
export const advantage=(m:Mob)=>m.stun>0?sat(m.stun/length[m.stunnedBy??'balance']):0
export const againstArmour=(m:Mob)=>m.armor>0&&m.stagger>=1
export const breakableNow=(m:Mob)=>m.stagger>=1&&!m.armor
