// Thread and wind. The pinned shadow is a physical memory of a safe foothold,
// local to one room. It never rolls the world, spent MP, HP or items back.
import {dry} from './tide.ts'
import type {Game} from './game.ts'
import type {Frame} from './controls.ts'
import {holding,tapped} from './controls.ts'
import type {ObjectDef,Platform} from './model.ts'
import {sign,sq,sat,box,hit,clamp,TAU,lerp} from './math.ts'
import {HERO_HEIGHT,standing} from './physics.ts'
import {atk,artPower,mpMax,has} from './catalog.ts'
import {hurtMob} from './combat.ts'
import {scatter} from './splinters.ts'

export interface Stitch {x:number;y:number;face:number;created:number;floor:Platform}
export interface ThreadCut {x0:number;y0:number;x1:number;y1:number;age:number;direction:number}
const silk='#ffaff0'
export function onPlate(g:Game,o:ObjectDef){
  const p=g.p,a=g.trace
  return !!(p.grounded&&Math.abs(p.y-o.y)<3&&Math.abs(p.x-o.x)<=23||a&&Math.abs(a.y-o.y)<3&&Math.abs(a.x-o.x)<=23)
}
export function stableFooting(h:Game['p']){
  const s=h.floor
  return !!(h.grounded&&s&&!s.period&&s.kind!=='crumb'&&s.kind!=='bridge'&&!s.breakable&&s.kind!=='door'&&!h.crouch)
}
function sew(g:Game) {
  const h=g.p,s=h.floor
  if(!s||!stableFooting(h)){
    g.advice('在稳固的地面上留影。',1.2)
    g.sound('empty',h.x,.45)
    return
  }
  // Soft edge assistance also gives an unambiguous sound and visual snap.
  const plate=g.room.objects.find(o=>o.kind==='plate'&&Math.abs(o.y-h.y)<3&&Math.abs(o.x-h.x)<=24)
  const x=clamp(plate?.x??h.x,s.x+5,s.x+s.w-5)
  g.trace={x,y:h.y,face:h.face,created:g.time,floor:s}
  g.needleCool=.16
  g.ring(x,h.y-21,silk,29,.325)
  g.burst(x,h.y-21,silk,13,112,'star',-Math.PI/2,TAU,11,1.4,.55)
  g.sound('sew',x,.78);g.vibrate(.23,57)
}
function clearPath(g:Game,a:Stitch) {
  if(!a.floor.active)return false
  const r=box(a.x-7,a.y-HERO_HEIGHT,14,HERO_HEIGHT-1)
  return !g.list.some(s=>s.active&&!s.oneWay&&hit(r,s))
}
function unsew(g:Game) {
  const p=g.p,s=g.s,a=g.trace!
  g.trace=null
  if(!clearPath(g,a)){
    g.advice('原处已被挡住，影子散开了。',1.63)
    g.sound('empty',p.x,.65)
    return
  }
  if(p.swim)dry(p)
  const x=p.x,y=p.y,dx=a.x-x,dy=a.y-y,dist=dx*dx+dy*dy
  const cut=dist>32**2
  let victims=0
  if(cut){
    const thimble=has(s,'thimble')
    for(const m of g.mobs){
      if(m.dead)continue
      const u=m.x-x,v=m.y-m.h*.5-(y-20)
      const t=sat((u*dx+v*dy)/dist)
      if(sq(u-t*dx)+sq(v-t*dy)>sq(17+Math.min(m.w,m.h)*.52))continue
      if(hurtMob(g,m,atk(s)*(thimble?3.28:1.64),sign(dx),'thread',true))victims++
    }
    if(thimble&&victims)p.mp=Math.min(mpMax(s),p.mp+14)
    const count=Math.min(18,Math.floor(Math.sqrt(dist)/12))
    for(let i=0;i<count;i++){
      const t=i/count
      g.particle('line',lerp(x,a.x,t),lerp(y,a.y,t)-9-(i*23)%26,silk,25,.28,dx*.12,dy*.12,0,.55,Math.atan2(dy,dx))
    }
    g.cut={x0:x,y0:y,x1:a.x,y1:a.y,age:0,direction:p.face}
    g.vibrate(victims?.56:.25,victims?105:67)
    if(victims){g.shake(1.7);g.freeze(.064)}
  }
  // Recovery is kept short near a mechanism, longer in a fight.
  g.needleCool=cut?(g.fight||victims?1.29:.36):.14
  p.x=a.x;p.y=a.y;p.face=a.face
  p.swing=p.hook=null;p.h=HERO_HEIGHT;p.crouch=p.wasVeil=false
  p.vx=p.vy=p.dash=p.dive=p.dropThrough=p.spell=p.parry=0
  p.air=p.wings=p.dodge=p.hookCD=p.idleLook=p.chain=p.swingBuffer=0
  p.dashAir=p.cutJump=false;p.lastHook=''
  p.inv=Math.max(cut?.253:.04,p.inv)
  standing(p,g.list)
  p.groundSafe={x:p.x,y:p.y}
  g.sound(cut?'unsew':'sew',p.x,cut?.9:.52,cut?1:.74)
  g.burst(p.x,p.y-21,silk,17,137,'petal',-Math.PI/2,4,80,2,.48)
  g.ring(p.x,p.y-21,'#ffeaf7',44,.27,2)
  if(Math.abs(p.x-g.camera.x-240)>179||Math.abs(p.y-g.camera.y-144)>99)g.camera.snap(p,g.room)
}
export function threadStep(g:Game,f:Frame,dt:number){
  const p=g.p
  if(g.cut){g.cut.age+=dt;if(g.cut.age>.29)g.cut=null}
  if(!g.s.flags.trace&&g.room.zone!=='opera')return
  g.needleCool=Math.max(0,g.needleCool-dt)
  if(g.s.flags.trace&&tapped(f,'trace'))g.needleBuffer=.17
  if(g.needleBuffer>0){
    g.needleBuffer-=dt
    if(!p.hurt&&!p.drink&&g.needleCool<=0&&(g.trace||p.grounded||g.needleBuffer<dt)){
      g.needleBuffer=0
      if(g.trace)unsew(g)
      else sew(g)
    }else if(g.needleCool>.17){
      g.needleBuffer=0
      g.sound('empty',p.x,.38)
    }
  }
  for(const o of g.room.objects){
    if(o.kind!=='plate'||g.s.flags[o.value!])continue
    const id=o.value!,on=onPlate(g,o)
    if(on&&!g.calls[o.id]){
      g.sound('plate',o.x,.71,o.style==='pair'?1.23:1)
      g.ring(o.x,o.y-4,silk,25,.3)
      if(o.style==='pair') {
        const linked=g.room.objects.find(m=>m!==o&&m.kind==='plate'&&m.value===id)
        if(linked&&onPlate(g,linked)){
          g.turnOn(id)
          g.burst(o.x,o.y-14,silk,24,132,'glint',-Math.PI*.5,2.8,34)
          g.sound('bell',o.x,.87);g.vibrate(.36,88)
          if(id==='stageMoon'||id==='stageStar'){
            const name=id==='stageMoon'?'月幕':'星幕'
            const done=g.s.flags.stageMoon&&g.s.flags.stageStar
            g.toast(name+'已升起',done?'双幕已齐，前往剧院最高处的演出台。':'启动另一组双蝶纹，舞台便会开启。','trace',3.3)
          }else g.toast('双蝶合鸣','门闩已经永久松开。','trace',1.8)
        }
      }
    }
    g.calls[o.id]=on?1:0
    if(o.style!=='pair'&&on)g.pulses[id]=.186
  }
}
// A rising air current is deliberately opt-in. Holding Jump rides a plume;
// releasing it preserves momentum, and Down allows a controlled descent.
export function liftWind(g:Game,f:Frame,dt:number){
  const p=g.p
  g.windCool=Math.max(0,g.windCool-dt)
  g.jet=Math.max(0,g.jet-dt)
  if(g.shear>0){
    g.shear=Math.max(0,g.shear-dt)
    if(g.boss?.state==='change'||g.victory)g.shear=0
  }
  if(g.room.zone!=='zephyr'||p.dash||p.hook||p.hurt>0||p.dive||holding(f,'down')||!holding(f,'jump'))return
  for(const o of g.room.objects){
    if(o.kind!=='breeze'||Math.abs(p.x-o.x)>32||p.y<o.y-o.amount!||p.y>o.y+17)continue
    if(g.jet<=0){
      p.wings=0;p.dodge=0;p.dashAir=false;p.lastHook=''
      if(g.windCool<=0){
        if(has(g.s,'cumulus'))p.mp=Math.min(mpMax(g.s),p.mp+10)
        g.burst(p.x,p.y,'#bcfffe',10,98,'glint',-1.57,1.93,-79)
        g.sound('wind',p.x,.62);g.windCool=.6
      }
    }
    p.jumpBuffer=0
    // Limit lift so a tall column delivers the rider to its own landing.
    // Extra runway on the short vents is intentional for wide, low gaps.
    const limit=o.amount!>197?302:352
    p.vy=clamp(p.vy-1740*dt,-limit,-247)
    p.grounded=false;p.floor=null;p.jumpGrace=0;p.cutJump=false
    g.jet=.133
    return
  }
}
export function squallStep(g:Game,dt:number){
  if(g.windShield<=0)return
  const p=g.p
  g.windShield=Math.max(0,g.windShield-dt)
  for(const q of g.shots){
    if(q.fromHero||q.life<=0||q.delay>0||q.kind==='anchor')continue
    if(sq(q.x-p.x)+sq(q.y-p.y+18)<sq(47+q.radius)){
      scatter(g,q,'gust')
      g.sound('block',q.x,.44,1.25)
    }
  }
  g.windInterval-=dt
  if(g.windInterval<=0){
    g.windInterval=.236
    g.ring(p.x,p.y-18,'#aff8f9',53,.235)
    for(const m of g.mobs){
      if(!m.dead&&sq(m.x-p.x)+sq(m.y-m.h*.52-p.y+18)<sq(54+m.w*.42)){
        hurtMob(g,m,artPower(g.s,'squall'),sign(m.x-p.x),'art')
      }
    }
  }
}

