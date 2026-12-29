import type {Game} from './game.ts'
import type {Music} from './model.ts'
import {loops} from './loops.ts'

export const moments={
  friendship:[.004,39.26],
  rival:[39.299,137.41],
  window:[137.51,159.67]
} as const
export const nocturne={
  visitor:[.78,28.977],
  boarding:[28.99,68.114],
  still:[68.168,88.006],
  waltz:[88.02,119.748],
} as const
export type Nocturne=keyof typeof nocturne
export type Movement='full'|keyof typeof moments|Nocturne

export function concert(g:Game):Movement{
  if(g.boss?.kind==='twin'&&g.battleCue())return 'rival'
  if(g.room.id==='mirror'&&g.s.flags.twin||g.s.flags.safeHarbor&&g.room.id==='quayside')return 'window'
  return 'friendship'
}

export function region(id:Music,movement:Movement='full'):readonly [number,number]{
  if(id==='promise'&&Object.hasOwn(moments,movement))return moments[movement as keyof typeof moments]
  if(id==='solitude'&&Object.hasOwn(nocturne,movement))return nocturne[movement as Nocturne]
  return loops[id]
}
export function startAt(id:Music,movement:Movement){
  const window=region(id,movement)
  return window===loops[id]?0:window[0]
}
export function fadeTime(old?:Music,movement:Movement='full',next?:Music){
  if(next==='solitude'&&movement==='still')return .24
  if(next==='solitude'&&old==='solitude')return .58
  if(next==='promise'&&movement==='rival')return .153
  if(old==='promise'&&next==='promise')return .42
  if(isBattle(next))return .42
  if(isBattle(old))return 1.83
  return .95
}
export const isBattle=(name?:Music)=>name==='duel'||name==='final'||name==='masque'||name==='tempest'||name==='kiln'||name==='scissors'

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
