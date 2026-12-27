import type {Game} from './game.ts'
import type {Music} from './model.ts'
import {loops} from './loops.ts'

export const moments={
  friendship:[.004,39.26],
  rival:[39.299,137.41],
  window:[137.51,159.67]
} as const
export type Movement='full'|keyof typeof moments

export function concert(g:Game):Movement{
  if(g.fight&&g.boss?.kind==='twin')return 'rival'
  if(g.room.id==='mirror'&&g.s.flags.twin||g.s.flags.safeHarbor&&g.room.id==='quayside')return 'window'
  return 'friendship'
}

export function region(id:Music,movement:Movement='full'):readonly [number,number]{
  return id==='promise'&&movement!=='full'?moments[movement]:loops[id]
}
export function startAt(id:Music,movement:Movement){
  return id==='promise'&&movement!=='full'?moments[movement][0]:0
}
export function fadeTime(old?:Music,movement:Movement='full',next?:Music){
  if(next==='promise'&&movement==='rival')return .153
  if(old==='promise'&&next==='promise')return .42
  if(isBattle(next))return .42
  if(isBattle(old))return 1.83
  return .95
}
export const isBattle=(name?:Music)=>name==='duel'||name==='final'||name==='masque'||name==='tempest'||name==='kiln'

// MP3 decoders prime filters and resample to the output device. Match
// the already crossfaded master at the actual output sample rate so the
// last passage reaches the same slope as the next sample at the seam.
export function joinLoop(samples:Float32Array,hz:number,a:number,b:number){
  const A=Math.round(hz*a),B=Math.round(hz*b)
  const n=Math.min(A,Math.floor(hz*.017),Math.floor((B-A)*.5))
  if(n<5||B>samples.length||A<1)return
  for(let i=0;i<n;i++){
    const x=i/(n-1),k=x*x*(3-2*x)
    const q=B-n+i
    samples[q]+=k*(samples[A-n+i]-samples[q])
  }
}
