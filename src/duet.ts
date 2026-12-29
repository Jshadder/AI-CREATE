import {canFeint,FEI_STEP,FEI_STRIKE} from './ready.ts'
import type {Game} from './game.ts'
import type {Hero,Platform,Room} from './model.ts'
import {Key,empty,holding,tapped,type Frame} from './controls.ts'
import {approach,clamp,sign,box,hit} from './math.ts'
import {RUN,COYOTE,BUFFER,applyGravity,standing,move} from './physics.ts'
import {hero} from './player.ts'
import {strikeBox} from './combat.ts'
import {weapons} from './catalog.ts'
import {strikeEnd,strikeStart} from './timing.ts'
import {deck,locks,type Lock,type Latch} from './alley.ts'
import {leapCel} from './companion.ts'

type Bar=Latch&{id:string;plate:boolean;pinned:boolean;raise:number;wall:Platform}
export type Duet={
  plan:Lock;path:Platform[];bars:Bar[];fei:Hero
  top:boolean;change:number;cel:number;step:number;strike:number;serial:number
  upper:number;lower:number;misses:number;done:number;elapsed:number;slash:number
}
const wall=(x:number,y:number,w:number,h:number,id:string):Platform=>({
  kind:'stone',id,x,y,w,h,startX:x,startY:y,carryX:0,carryY:0,
  oneWay:false,active:true,pressed:0,period:0,phase:0,dx:0,dy:0,style:'duet'
})
// Only the latches go into the save. On retry each woman comes back
// to her own side of the street, including when entering in reverse.
export function join(g:Game,r:Room):Duet|undefined{
  const plan=locks[r.id]
  if(!plan)return
  const fei=hero(clamp(g.p.x,35,445),deck,g.s)
  fei.face=g.p.face
  const path=[wall(0,deck,480,19,'deck'),wall(0,-70,480,70,'roof')]
  for(const [x,h] of plan.hurdles||[])path.push(wall(x-13,deck-h,26,h,'hurdle'))
  const done=!!g.s.flags[plan.latch]
  const bars=plan.treadles.map(t=>{
    const id=plan.latch+'|'+plan.latch+'.'+t.at
    const w=t.onTop?g.list.find(a=>a.key===id)!:wall(t.gate-8,0,16,deck,id)
    if(!t.onTop)path.push(w)
    w.active=!done
    return {...t,id,wall:w,plate:false,pinned:done,raise:+done}
  })
  g.list.push(wall(0,96,480,34,'waterline'))
  standing(fei,path)
  return {plan,fei,path,bars,top:false,change:0,cel:0,step:0,strike:0,serial:0,
    upper:done?1:0,lower:done?1:0,misses:0,done:done?3:0,elapsed:0,slash:0}
}
export const duration=(g:Game,d:Duet)=>!d.plan.seconds||g.s.mode==='story'||d.misses>=3?Infinity:
  d.plan.seconds+d.misses*1.5
export const seated=(d:Duet,above:boolean)=>above?d.upper:d.lower
export function nextStep(g:Game,d:Duet){
  const {plan:l,top:f,bars}=d
  const swap=f?'{art} 换弥洛':'{art} 换绯'
  if(d.done)return f?'{art} 换弥洛过门':d.done<2.1?'锁开了。两个人都能过去。':''
  if(!g.settings.hint)return swap
  const bar=bars.find(b=>!b.pinned)
  if(bar){
    const name=bar.onTop?'绯':'弥洛'
    if(!bar.plate)return swap+'    ·    让'+name+'站上星形踏板'
    return swap+'    ·    '+(bar.onTop?'弥洛':'绯')+'过闸'+(bar.onTop?'':'，{jump} 越过矮墙')
  }
  if(l.top&&l.bottom&&!d.upper&&!d.lower){
    if(l.seconds&&isFinite(duration(g,d)))return swap+'    ·    击响两轮，第一击后开始计时'
    return swap+'    ·    日轮和月轮各击一次'
  }
  if(l.top&&!d.upper)return swap+(f?'    ·    '+(l.seconds?'{jump} 跳起，':'')+'{attack} 刺中日轮':'    ·    让绯击响日轮')
  return swap+(f?'    ·    让弥洛击响月轮':'    ·    {attack} 击响月轮')
}
function latch(g:Game,d:Duet,b:Bar,dt:number){
  const who=b.onTop?d.fei:g.p,other=b.onTop?g.p:d.fei
  const previous=b.plate
  b.plate=who.grounded&&Math.abs(who.y-(b.onTop?deck:222))<3&&Math.abs(who.x-b.at)<=23
  if(!b.pinned&&b.plate!==previous){
    g.sound('lever',b.at,.48,b.plate?1.35:.96)
    if(b.plate){
      g.vibrate(.23,53,'step')
      g.burst(b.at,who.y,'#ffe5a0',9,48,'glint',-1.57,1.7,146)
    }
  }
  // Ratchet past the plane of the teeth. Even if control changes on
  // the very frame of contact, they never shut around either body.
  if(!b.pinned&&!b.wall.active&&(other.x-b.gate)*d.plan.way>=0){
    b.pinned=true
    g.sound('knock',b.gate,.56,1.47)
    g.ring(b.gate,other.y-39,'#78ffe4',20,.35,1.4)
  }
  const open=b.pinned||b.plate||Math.abs(other.x-b.gate)<15
  b.raise=approach(b.raise,open?1:0,dt*6.5)
  b.wall.active=b.raise<.86
  if(b.onTop&&!b.wall.active)g.pulses[b.id]=.04
}
function fencing(g:Game,d:Duet,f:Frame,dt:number){
  const a=d.fei,axis=f.axis
  a.jumpGrace=a.grounded?COYOTE:Math.max(0,a.jumpGrace-dt)
  a.jumpBuffer=tapped(f,'jump')?BUFFER:Math.max(0,a.jumpBuffer-dt)
  a.dashBuffer=tapped(f,'dash')?.117:Math.max(0,a.dashBuffer-dt)
  a.swingBuffer=tapped(f,'attack')||g.settings.auto&&holding(f,'attack')?.156:Math.max(0,a.swingBuffer-dt)
  a.dashCooldown=Math.max(0,a.dashCooldown-dt)
  const prev=a.dash
  a.dash=Math.max(0,a.dash-dt);a.land=Math.max(0,a.land-dt)
  d.strike=Math.max(0,d.strike-dt)
  if(a.grounded)a.dashAir=false
  if(!a.dash&&axis&&d.strike<.1)a.face=sign(axis)
  if(a.dashBuffer&&canFeint(a)){
    a.dash=.153;a.dashAir=!a.grounded;a.dashBuffer=0;a.dashCooldown=FEI_STEP
    d.strike=0;a.face=axis?sign(axis):a.face
    g.sound('phase',a.x,.72,1.16)
  }
  if(a.jumpBuffer&&a.jumpGrace&&a.dash<.1){
    a.dash=a.jumpBuffer=a.jumpGrace=0;a.vy=-338;a.cutJump=false
    a.grounded=false;a.floor=null;a.land=0
    g.sound('jump',a.x,.74,1.28)
    g.dust(a.x,a.y,5,44,-a.face)
  }
  if(a.dash){
    a.vx=a.face*551;a.vy=a.grounded?12:0
    if(Math.floor(a.dash*38)!==Math.floor((a.dash+dt)*38))
      g.particle('line',a.x,a.y-18,'#ff8a66',24,.17,-a.face*127,0,0,0,a.face<0?0:Math.PI)
  }else{
    if(prev)a.vx=axis*RUN
    if(a.swingBuffer&&d.strike<=0){
      a.swingBuffer=0;d.strike=FEI_STRIKE;d.serial++
      if(axis)a.face=sign(axis)
      g.sound('slash',a.x,.91,1.24)
    }
    const target=d.strike>.186&&a.grounded?a.face*42:axis*RUN
    const acc=a.grounded?(target*a.vx<0?3910:target?2620:3270):(a.vx*target<0?2160:target?1540:1180)
    a.vx=approach(a.vx,target,acc*dt)
    if(!holding(f,'jump')&&a.vy<0)a.cutJump=true
    applyGravity(a,dt,holding(f,'jump'))
  }
  const ox=a.x
  const res=move(a,d.path,dt,{kick:true})
  a.x=clamp(a.x,12,468)
  if(res.landed){
    a.land=.083;g.sound('land.metal',a.x,.42,1.23)
    g.dust(a.x,a.y,6,44)
  }
  const run=Math.abs(a.x-ox)>.05
  if(run&&a.grounded&&!a.dash&&!d.strike){
    const old=d.step;d.step=(d.step+Math.abs(a.x-ox)/59)%1
    if(Math.floor(old*2)!==Math.floor(d.step*2))g.sound('step.metal',a.x,.31,1.39)
  }else d.step=0
  d.cel=a.dash?6:d.strike>.287?24:d.strike>.239?25:d.strike>.168?26:d.strike>.095?27:d.strike?31:
    !a.grounded?leapCel(a.vy):a.land?23:run?8+Math.floor(d.step*8):Math.floor(g.time*2.15)%2
}
export function relay(g:Game,d:Duet,f:Frame,dt:number){
  d.change=Math.max(0,d.change-dt)
  if(tapped(f,'art')){
    d.top=!d.top
    d.change=.34
    const moved=d.top?g.p:d.fei,active=d.top?d.fei:g.p
    // Brake immediately on a switch made while standing on a treadle.
    // A normal stop can carry the trailing foot five pixels beyond it.
    if(moved.grounded&&!moved.dash)moved.vx=0
    moved.jumpBuffer=moved.dashBuffer=moved.swingBuffer=0
    g.sound('watch',active.x,.52,d.top?1.51:.99)
    g.sound('sew',active.x,.53,d.top?1.34:1.17)
    g.ring(active.x,active.y-20,d.top?'#ffc97a':'#81eeff',31,.24,1.46)
    g.vibrate(.16,38,'step')
  }
  fencing(g,d,d.top?f:empty,dt)
  for(const b of d.bars)latch(g,d,b,dt)
  return d.top?empty:{...f,press:f.press&~Key.art,held:f.held&~Key.art}
}
function chime(g:Game,d:Duet,top:boolean){
  const point=top?d.plan.top:d.plan.bottom
  if(!point||seated(d,top))return
  const [x,y]=point
  if(top)d.upper=1
  else d.lower=1
  const col=top?'#ffae59':'#6ddfff'
  g.burst(x,y,col,19,127,'glint');g.ring(x,y,col,33,.36,2)
  g.vibrate(.28,74,'chime');g.sound('bell',x,.79,top?1.36:.93)
  g.freeze(.039)
  if((!d.plan.top||d.upper)&&(!d.plan.bottom||d.lower)){
    d.done=.001
    g.turnOn(d.plan.latch)
    for(const b of d.bars)b.pinned=true
    const X=d.plan.way<0?12:468
    g.sound('pairKnock',X,.73)
    g.burst(X,181,'#baffe0',23,127,'glint')
    g.ring(X,181,'#eeffda',64,.64,1.62)
    g.shake(1.39)
  }
}
export function resolveDuet(g:Game,d:Duet,dt:number){
  if(d.done){d.done+=dt;return}
  const {fei:a,plan:l}=d
  if(d.upper||d.lower){
    d.elapsed+=dt
    if(d.elapsed>=duration(g,d)){
      d.misses++
      d.elapsed=d.upper=d.lower=0
      g.sound('unsew',240,.56,.93)
      g.advice(d.misses>=3?'绯卡住了表针。慢慢来。':'先各自站好，再换人接下一剑。',2.4)
    }
  }
  if(l.top&&d.strike<=.28&&d.strike>.155&&d.slash!==d.serial){
    const [x,y]=l.top
    if((x-a.x)*a.face>=-12&&(x-a.x)*a.face<=58&&Math.abs(y-a.y+22)<=17){
      d.slash=d.serial;chime(g,d,true)
    }
  }
  const p=g.p,h=p.swing
  if(l.bottom&&h&&h.t>=h.duration*strikeStart(h.kind)&&h.t<=h.duration*strikeEnd&&!h.hits.has('doorstep')){
    const [x,y]=l.bottom
    if(hit(strikeBox(p,h,weapons[g.s.weapon].reach),box(x-14,y-14,28,28))){
      h.hits.add('doorstep');chime(g,d,false)
    }
  }
}
