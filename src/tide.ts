// A pool is a physical volume, independent from the lethal open sea.
// The same equations feed the renderer, trigger and input replay simulator.
import {rushWait,KOI_SHOT} from './ready.ts'
import type {Pool,Hero,Save,Platform} from './model.ts'
import type {Game} from './game.ts'
import type {Frame} from './controls.ts'
import {holding} from './controls.ts'
import {sweep,move,HERO_HEIGHT,ceiling,hull} from './physics.ts'
import {approach,sign,clamp,hit,box,TAU} from './math.ts'
import {atk,mpMax,hpMax,has} from './catalog.ts'
import {hurtMob,fireShot} from './combat.ts'
import {owns} from './save.ts'
export const FIN_HEIGHT=15
export function water(o:Pool,s:Save,t:number){
  if(o.active&&!owns(s,o.active))return
  if(!o.period)return o
  const f=sweep(t,o.period,o.phase)
  return box(o.x+o.dx*f,o.y+o.dy*f,o.w,o.h)
}
export function poolAt(g:Game,x:number,y:number,pad=0){
  for(const a of g.room.pools||[]){
    const o=water(a,g.s,g.time)
    if(o&&x>=o.x-pad&&x<=o.x+o.w+pad&&y>=o.y-pad&&y<=o.y+o.h+pad)return o
  }
}
export function dry(p:Hero){
  p.swim=false
  p.swimAge=p.swimAngle=p.rush=p.rushCD=p.breach=0
  p.rammed.clear()
}
function spray(g:Game,breach=false) {
  const p=g.p
  g.ripple(p.x,p.y-9,breach?1.13:.8,p.vx*.09)
  g.sound(breach?'splash.rise':'splash.dip',p.x,.7,breach?1.11:.9)
  g.ring(p.x,p.y-9,'#99fffd',breach?32:25,.24)
  g.burst(p.x,p.y-9,'#abf6ff',13,124,'droplet',-1.57,3.94,299,2,.39)
  g.burst(p.x,p.y-9,'#ffad5c',5,71,'glint',0,TAU,48,2,.24)
}
function transform(g:Game){
  const p=g.p
  p.swim=true;p.swimAge=p.swimAngle=0
  p.jumpGrace=p.parry=p.chain=p.spell=p.dive=p.wings=p.dodge=p.air=0
  p.vx*=.75;p.vy=clamp(p.vy*.44,-126,157)
  p.h=FIN_HEIGHT;p.dashAir=false;p.hook=null;p.swing=null
  p.crouch=p.cutJump=p.grounded=false;p.floor=null
  if(p.dash){p.dash=0;p.dashBuffer=.098}
  p.inv=Math.max(.15,p.inv)
  p.jumpBuffer=0
  spray(g)
}
function launch(g:Game,up:boolean){
  const p=g.p,boost=p.rush>0
  p.h=HERO_HEIGHT;p.cutJump=false
  p.wings=p.dodge=p.jumpGrace=p.dashCooldown=0
  p.dashAir=false
  p.aimY=p.idleLook=0
  p.vx=clamp(p.vx,-(boost?337:214),boost?337:214)
  if(up&&!p.hurt)p.vy=Math.min(p.vy,boost?-506:-443)
  if(!up&&p.vy>0)p.vy=Math.min(p.vy,270)
  dry(p)
  p.breach=up?.26:.056
  p.inv=Math.max(.09,p.inv)
  p.pose=p.vy<0?'jump':'hang';p.age=0
  spray(g,true)
}
function wake(g:Game){
  const p=g.p,b=box(p.x-16,p.y-22,32,29)
  for(const f of g.list){
    if(f.active&&f.breakable==='ram'&&hit(f,b))g.openSurface(f)
  }
  for(const m of g.mobs){
    if(m.dead||p.rammed.has(m.id)||!hit(hull(m),b))continue
    p.rammed.add(m.id)
    if(hurtMob(g,m,atk(g.s)*1.67,p.face,'wake',true)){
      p.mp=Math.min(mpMax(g.s),p.mp+6)
      g.sound('hit',m.x,.84,1.2)
      g.freeze(.028)
    }
  }
  for(const q of g.shots){
    if(q.fromHero||q.delay>0||!q.parryable)continue
    if(Math.abs(q.x-p.x)<18+q.radius&&Math.abs(q.y-p.y+8)<17+q.radius){
      q.life=0;g.ring(q.x,q.y,'#a2fefa',12,.18)
    }
  }
}
export function swimStep(g:Game,f:Frame,dt:number){
  const p=g.p,s=g.s
  p.breach=Math.max(0,p.breach-dt)
  if(!g.room.pools||!s.flags.carp)return false
  p.rushCD=Math.max(0,p.rushCD-dt)
  const underwater=poolAt(g,p.x,p.y-9,p.swim?4:0)
  const axis=f.axis,y=+holding(f,'down')- +holding(f,'up')
  if(!p.swim){
    if(!underwater||p.breach>0||p.hook||p.drink)return false
    transform(g)
  }else if(!underwater&&!ceiling(p,g.list,HERO_HEIGHT)){
    launch(g,p.vy<-86||p.vy< -5&&y<0)
    return false
  }
  p.grounded=false;p.floor=null;p.h=FIN_HEIGHT
  p.swimAge+=dt
  p.rush=Math.max(0,p.rush-dt)
  p.jumpGrace=p.air=p.land=p.dodge=p.idleLook=0
  p.parry=p.dropThrough=p.hookBuffer=p.parryBuffer=p.formBuffer=0
  // A jump in the water is an upward kick. A dash follows the active
  // vector even when it points straight down. Both break the painted gates.
  const jump=p.jumpBuffer>0
  const yAim=jump?-1:y
  const norm=Math.max(1,Math.hypot(axis,yAim))
  const dx=axis/norm,dy=yAim/norm
  if(p.hurt){
    // A hit drops the old rush. Fresh input waits for recovery.
    p.rush=0
    p.vx=approach(p.vx,0,dt*845);p.vy=approach(p.vy,0,dt*910)
  }else if(!p.rush){
    if(axis)p.face=sign(axis)
    if((jump||p.dashBuffer>0)&&!p.rushCD){
      p.rush=.186;p.rushCD=rushWait(s)
      p.vx=(dx||(!yAim?p.face:0))*506
      p.vy=dy*506
      p.rammed.clear();p.inv=Math.max(.241,p.inv)
      p.dashBuffer=p.jumpBuffer=0
      g.sound('dash',p.x,.61,1.32);g.sound('splash.rush',p.x,.39,1.14)
      g.ring(p.x,p.y-8,'#ffc282',24,.22);g.vibrate(.22,45)
    }else{
      const speed=has(s,'kite')?223:197
      p.vx=approach(p.vx,speed*dx,(axis?2100:2730)*dt)
      p.vy=approach(p.vy,speed*dy,(y?2100:2730)*dt)
      if(p.drinkBuffer>0&&p.drinkCD<=0){
        p.drinkBuffer=0
        if(p.vials>0&&p.hp<hpMax(s)){
          p.drinkCD=.98;g.useFlask()
        }else{
          g.sound('empty',p.x,.45)
          g.pop(p.x,p.y-24,p.vials?'生命已满':'药瓶已空','#f2cea2',8)
        }
      }
      if((p.swingBuffer||p.spellBuffer||g.settings.auto&&holding(f,'attack'))&&!p.attackCD){
        const dir=dx||(!dy?p.face:0)
        p.attackCD=KOI_SHOT;p.spellBuffer=p.swingBuffer=0
        fireShot(g,p.x,p.y-8,p.x+dir*102,p.y-8+dy*102,312,Math.round(atk(s)*.94),'fish',true,'#ffe5a0',{pierce:2,radius:7,life:.78,homing:2.6})
        g.ring(p.x,p.y-8,'#ffceb1',13,.16)
        g.sound('fish',p.x,.69,1.13)
      }
    }
  }
  const speed=Math.hypot(p.vx,p.vy)
  const angle=speed>30?Math.atan2(p.vy,Math.abs(p.vx)):0
  p.swimAngle=approach(p.swimAngle,angle,dt*17)
  if(p.rush>0)wake(g)
  move(p,g.list,dt,{skipSoft:true,hero:true})
  p.grounded=false;p.floor=null
  p.pose=p.hurt?'hurt':'koi';p.age=p.swimAge
  if(p.foot<=0){
    p.foot=p.rush>0?.017:speed>72?.044:.21
    g.particle('glint',p.x-12*p.face,p.y-7,p.rush?'#ff9d58':'#a5eeff',p.rush?3:1.47,.36,-p.vx*.19,-p.vy*.26-20,-31,1)
    if(p.rush){
      g.particle('line',p.x,p.y-8,'#f9de98',17,.14,-p.vx*.39,-p.vy*.39,0,0,Math.atan2(p.vy,p.vx))
    }
  }
  return true
}

