import type {Game} from './game.ts'
import type {ObjectDef} from './model.ts'
import {beat} from './companion.ts'
import {holding} from './controls.ts'
import {TAU,sat,smooth,lerp} from './math.ts'

export type Sluice='holdEast'|'holdWest'
export interface LockScore {
  key:Sluice;bell:ObjectDef;high:boolean;age:number;x:number;y:number
  turn:number;start:number;end:number;speed:number;response:number;misses:number
}
export const handAt=(high:boolean)=>high?142:568
export const heightOf=(high:boolean)=>high?128:201
export function challenge(g:Game,bell:ObjectDef){
  const key=bell.value as Sluice
  if(g.s.flags[key]||g.lockScore||g.castLights[bell.id]>.1)return
  const high=key==='holdWest'
  if(high&&!g.s.flags.holdEast)return
  const start=handAt(high)+26
  const forgiving=g.s.mode==='story'||g.lockMisses>=3
  const speed=(high?202:175)*(forgiving?.78:1)
  const turn=beat*2+(high?.095:0)
  const end=turn+(bell.x+79-start)/speed
  g.lockScore={key,bell,high,age:0,x:bell.x,y:bell.y,turn,start,end,speed,response:0,misses:g.lockMisses}
  g.tip.time=0;g.info.time=0;g.useBuffer=0
  g.sound('knock',bell.x)
  g.sound('bell',bell.x,.62,high?1.145:.94)
  g.ring(bell.x,bell.y,'#ffced2',32,.31)
  g.castLights[bell.id]=.72
}
function answered(g:Game,a:LockScore){
  const p=g.p
  a.response=g.time
  a.x=p.x-13
  g.sound('parry',a.x,.92)
  g.sound('knock',p.x)
  g.freeze(.064);g.vibrate(.42,95,'parry')
  p.parry=0;p.parryCD=.12
  g.s.parries++
  g.burst(a.x,a.y,'#fff4a8',14,132,'streak',0,TAU,98,1.18,.28)
  g.ring(a.x,a.y,'#fffceb',37,.29)
  g.pop(p.x,p.y-45,'应剑','#fff7d5',10.36)
  g.info.time=0
}
function finish(g:Game,a:LockScore){
  g.turnOn(a.key)
  const q=a.high?'西闸':'东闸'
  g.shake(2.11);g.vibrate(.4,105)
  g.sound('lever',a.x,.66)
  g.sound('pairKnock',a.x,.78)
  g.burst(a.x,a.y,'#ffacb0',14,117,'petal',0,TAU,103,2.3,.73)
  g.ring(a.x,a.y,'#a5ffe4',41,.42)
  g.toast(q+'退潮',a.high?'渡船已进港。向西，合力拉下最后的缆绳。':'跟着绯往西，下一道剑光会更高。','moon',2.36,'#ffdfbd')
  g.lockScore=null;g.lockMisses=0;g.commit()
}
export function sluiceStep(g:Game,dt:number){
  const a=g.lockScore
  if(!a)return
  const p=g.p
  const t=a.age+=dt
  const y=heightOf(a.high)
  if(a.response){
    a.x-=dt*531
    if(a.x<=a.start)finish(g,a)
    return
  }
  // The outward spark is an invitation. Only her answer can be
  // deflected. Missing it is harmless and leaves both bells reusable.
  if(t<a.turn){
    const k=smooth(t/(a.turn-.142))
    a.x=lerp(a.bell.x,a.start,k);a.y=lerp(a.bell.y,y,k)-Math.sin(k*Math.PI)*31
    return
  }
  if(t-dt<a.turn){
    g.sound('knock',a.start,.97,1.035)
    g.sound('slash',a.start,.64,1.23)
    g.ring(a.start,y,'#ffeea3',19,.24)
  }
  a.x=a.start+(t-a.turn)*a.speed;a.y=y
  const assist=g.s.mode==='story'||a.misses>=3
  const dx=p.x-a.x
  const atHeight=p.y>=a.y-3&&p.y<=a.y+46
  if(atHeight&&dx> -11&&dx<24&&(p.parry>0||assist&&holding(g.fLast,'parry'))){
    answered(g,a)
    return
  }
  if(t<a.end)return
  g.lockScore=null
  g.lockMisses++
  const help=g.lockMisses>=3?'放慢了剑光。这次也可以提前按住格返。':
    a.high&&!atHeight?'敲钟后跳到短台上，在高处格返。':p.parryCD>0?'早了一点，等剑光靠近金环。':'再敲一下钟。剑光靠近金环时格返。'
  g.advice(help,2.56)
  g.burst(a.x,a.y,'#ff9790',8,49,'petal')
  g.sound('empty',p.x,.5)
}
