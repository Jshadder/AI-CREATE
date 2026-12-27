import {disarm,lowerBlade} from './truce.ts'
import type {Game} from './game.ts'
import type {Mob} from './model.ts'
import {gravityGround,HERO_HEIGHT} from './physics.ts'
import {FLOOR,TAU,lerp,sign,sat} from './math.ts'
import {footing} from './acoustics.ts'
import {monsters} from './catalog.ts'

// The outcome and loot are saved on the killing stroke. Only the unarmed
// follow-through is staged here. The same timing runs in the concert mode.
export const curtain=1.86
export const kneel=.49
export function curtainCall(g:Game,m:Mob){
  m.origin.x=m.x;m.origin.y=m.y
  m.state='fallen';m.dying=m.contact=m.glow=m.stun=m.poison=m.push=m.flash=0
  m.vx=m.vy=0
  const p=g.p
  if(m.kind==='twin')disarm(m,p.x)
  p.vx=0;p.vy=Math.min(0,Math.max(-114,p.vy))
  p.dash=p.drink=p.parry=p.spell=p.counter=p.wings=0;p.hook=null
  p.swingBuffer=p.jumpBuffer=p.spellBuffer=p.hookBuffer=p.drinkBuffer=p.dashBuffer=p.parryBuffer=0
  if(!p.swim){p.crouch=false;p.h=HERO_HEIGHT}
}
export function descend(g:Game,m:Mob,dt:number){
  const old=m.dying,t=old+dt
  m.dying=t
  const col=monsters[m.kind].color
  const a=sat(t/kneel)
  m.y=lerp(m.origin.y,FLOOR,a*a)
  const p=g.p
  if(p.swim){
    p.swimAge+=dt
  }else if(t>.065){
    // No input is consumed behind the curtain. Bring an aerial finish
    // to ground before the dialogue, including plunge or grapple kills.
    if(!p.grounded){
      const b=gravityGround(p,g.list,dt*.87)
      if(b.landed){
        p.land=.12;g.dust(p.x,p.y,5,58);p.air=0;p.dashAir=false
        g.sound('land',p.x,.41)
      }
    }
    p.land=Math.max(0,p.land-dt)
    if(t>.225&&Math.abs(m.x-p.x)>2)p.face=sign(m.x-p.x)
    const pose=!p.grounded?p.vy<5?'hang':'falling':p.land?'land':t<.84?'ready':'stand'
    p.age=pose===p.pose?p.age+dt:0;p.pose=pose
  }
  if(m.kind==='twin'){lowerBlade(g,m,old);return}
  if(old<kneel&&t>=kneel){
    const weight=m.w>42?1:.55
    g.shake(weight*1.48)
    g.burst(m.x,FLOOR-2,col,12,114,'streak',-Math.PI/2,3.04,114,1.2,.295)
    g.dust(m.x,FLOOR,10,104)
    g.ring(m.x,FLOOR-2,col,m.w*.66+31,.329,2)
    g.sound('heavy',m.x,.45,weight===1?.68:.78)
  }
  if(old<1.21&&t>=1.21){
    g.ring(m.x,FLOOR-8,col,74,.53,2)
    g.burst(m.x,FLOOR-m.h*.25,col,20,85,'glint',-Math.PI/2,2.91,-112,1.51,.6)
  }
}

// Enemy simulation and saves have already stopped. Complete the hero's
// reaction under gravity using only the platforms present on the last tick.
export function defeat(g:Game,dt:number){
  const p=g.p,was=p.age
  p.age+=dt
  p.hurt=Math.max(0,p.hurt-dt*1.85)
  if(p.swim){
    p.swimAge+=dt*.33
    p.swimAngle=lerp(p.swimAngle,-.86,Math.min(1,dt*3))
    if(was<.32&&p.age>=.32)g.burst(p.x,p.y-12,'#bdefff',7,34,'bubble',-1.57,1.83,-16,2,.65)
    return
  }
  if(p.pose==='struck'){
    const h=gravityGround(p,g.list,dt)
    if(!h.landed)return
    p.age=.163;p.pose='dead'
    g.dust(p.x,p.y,5,46)
    if(h.vy>173)g.sound('land.'+footing(g.room.zone,p.floor),p.x,.41,.74)
    return
  }
  if(was<.392&&p.age>=.392){
    g.sound('land.'+footing(g.room.zone,p.floor),p.x,.27,.74)
    g.dust(p.x,p.y,4,37)
    g.burst(p.x+p.face*9,p.y-2,'#ffdf8e',5,58,'glint',-1.55,2.3,196,1.73,.31)
  }
}
