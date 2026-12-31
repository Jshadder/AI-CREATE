import {canDash,dashWait} from './ready.ts'
import {useWick} from './wick.ts'
import {forms} from './forms.ts'
import {groundPose,stride} from './gait.ts'
import {footing} from './acoustics.ts'
import {sip,beatStart} from './timing.ts'
import {onTime,harmonise} from './cadence.ts'
import {swimStep,dry} from './tide.ts'
import {liftWind} from './weave.ts'
import type { Game } from './game.ts'
import type { Hero, ObjectDef, Save, Attack, Platform, Weapon } from './model.ts'
import { RUN, floorAt, makeBody, JUMP, move, COYOTE, BUFFER, HERO_HEIGHT, HERO_WIDTH, LOW, ceiling, stopAtVeil, forgivingFloor, applyGravity, hull, touchesHazard, MAX_FALL } from './physics.ts'
import { W, H, DT, box, sat, sign, approach, clamp, TAU, dist2, hit, lerp } from './math.ts'
import type { Frame } from './controls.ts'
import { holding, tapped, Key, recoveryGroup, aimOf, turnTo } from './controls.ts'
import { exchangeItems, has, hpMax, mpMax, weapons, arts, cost, artPower } from './catalog.ts'
import {bladePoints,heroCel,heroFrame} from './cels.ts'
import { cast, doSwing, hurtHero, onSlam, touchObjects } from './combat.ts'

export function hero(x:number,y:number,s:Save):Hero{
  return {...makeBody(x,y,HERO_WIDTH,HERO_HEIGHT),
    hp:s.savedHP,mp:s.savedMP,vials:s.savedVials,pose:'stand',age:0,run:0,air:0,land:0,tilt:0,
    jumpGrace:0,jumpBuffer:0,cutJump:false,wings:0,dashBuffer:0,dashCooldown:0,dash:0,dashAir:false,dashFace:1,wasVeil:false,
    parryBuffer:0,hookBuffer:0,drinkBuffer:0,
    parry:0,parryCD:0,counter:0,dodge:0,spell:0,spellCD:0,spellBuffer:0,formCD:0,formBuffer:0,drink:0,drinkCD:0,healed:false,
    spellIntent:0,swingIntent:0,swingGround:false,guardIntent:0,formIntent:0,
    hurt:0,inv:.28,knock:0,swing:null,swingCount:0,chain:0,chainTime:0,swingBuffer:0,onBeat:false,lastHit:0,
    dropThrough:0,crouch:false,foot:0,dive:0,hook:null,lastHook:'',hookCD:0,attackCD:0,regen:0,idle:0,respawn:0,turning:0,
    groundSafe:{x,y},streak:0,noteTime:0,echo:0,echoCD:0,aimY:0,idleLook:0,swim:false,rush:0,rushCD:0,breach:0,swimAngle:0,swimAge:0,rammed:new Set()}
}
export function settle(p:Hero,x:number,y:number){
  dry(p)
  p.x=x;p.y=y;p.vx=p.vy=p.hurt=p.knock=0
  p.floor=null;p.grounded=false;p.dash=0;p.dive=0;p.crouch=false;p.h=HERO_HEIGHT;p.wasVeil=false
  p.spellIntent=p.swingIntent=p.guardIntent=p.formIntent=0
  p.swing=null;p.spell=0;p.hook=null;p.lastHook='';p.parry=p.chain=p.drink=0;p.wings=0;p.dashAir=false
  p.jumpGrace=p.jumpBuffer=p.dashBuffer=p.swingBuffer=p.dropThrough=p.spellBuffer=p.attackCD=p.dashCooldown=0
  p.parryBuffer=p.hookBuffer=p.drinkBuffer=p.formCD=p.formBuffer=0
  p.dodge=p.idle=p.idleLook=p.streak=p.noteTime=p.echo=p.hookCD=p.counter=p.chainTime=p.lastHit=0
  p.formSource=p.spellSource=undefined
  p.parryCD=p.spellCD=p.drinkCD=p.respawn=p.foot=0;p.cutJump=p.onBeat=p.healed=false
  p.air=p.land=p.age=p.run=0;p.groundSafe={x,y};p.inv=Math.max(p.inv,.24)
  p.pose='stand'
}
export function hookTarget(g:Game,axis=0,down=false){
  if(!g.s.flags.thread)return
  const p=g.p
  let best:ObjectDef|undefined,metric=Infinity
  for(const o of g.room.objects){
    if(o.kind!=='star'||p.lastHook===o.id)continue
    const dx=o.x-p.x,dy=o.y-(p.y-20)
    const dd=dx*dx+dy*dy
    if (dd>237**2||dd<24**2||dy>(down?174:p.lastHook?129:103))continue
    if(Math.abs(dx)>35&&axis&&dx*axis<0)continue
    const cost=Math.sqrt(dd)+(axis?0:dx*p.face<0?43:0)+Math.max(0,dy)*(down?-.45:.64)
    if(cost<metric){metric=cost;best=o}
  }
  return best
}
export function bindInput(g:Game,f:Frame){
  const p=g.p
  if(p.hurt>0&&f.press){
    // Only decisions made AFTER this hit are kept. A last-moment
    // dodge cancels a costly spell queued earlier in the same recoil.
    const group=recoveryGroup(!!g.s.flags.thread,p.swim,!!g.duo)
    if(f.press&group){
      p.parryBuffer=p.dashBuffer=p.hookBuffer=p.drinkBuffer=0
      p.swingBuffer=p.formBuffer=p.spellBuffer=0
      if(p.swim)p.jumpBuffer=0
    }
  }
  if (tapped(f,'jump'))p.jumpBuffer=BUFFER
  if (tapped(f,'attack')){
    p.swingBuffer=.156;p.swingIntent=aimOf(f,'cut');p.swingGround=p.grounded
    p.onBeat=!!p.swing&&p.swing.t>=p.swing.duration*beatStart&&p.swing.t<=p.swing.duration+.01
  }
  if(f.press&(Key.dash|Key.parry|(g.s.flags.thread?Key.hook:0)))p.guardIntent=aimOf(f,'guard')
  if (tapped(f,'dash')){p.dashBuffer=.117;p.parryBuffer=p.hookBuffer=0}
  if (tapped(f,'parry')){p.parryBuffer=.093;p.dashBuffer=p.hookBuffer=0}
  if (tapped(f,'heal'))p.drinkBuffer=.148
  if (tapped(f,'hook')&&g.s.flags.thread){
    // Let the next pull queue just before the current ring releases.
    p.hookBuffer=p.hook ? .223 : .143
    p.dashBuffer=p.parryBuffer=0
  }
  if (tapped(f,'skill')&&!p.swim){p.formBuffer=.172;p.formIntent=aimOf(f,'form')}
  if (tapped(f,'art')){p.spellBuffer=.131;p.spellIntent=aimOf(f,'spell')}
  if((f.release&Key.jump)&&p.vy<0)p.cutJump=true
  if(p.hurt>0&&f.press){
    // Buffer until the first free step, without extending cooldowns or
    // queuing a second action after the first one has already resolved.
    const rescue=p.hurt+DT*2
    if(p.jumpBuffer)p.jumpBuffer=Math.max(p.jumpBuffer,rescue)
    if(p.dashBuffer)p.dashBuffer=Math.max(p.dashBuffer,rescue)
    if(p.parryBuffer)p.parryBuffer=Math.max(p.parryBuffer,rescue)
    if(p.hookBuffer)p.hookBuffer=Math.max(p.hookBuffer,rescue)
    if(p.drinkBuffer)p.drinkBuffer=Math.max(p.drinkBuffer,rescue)
    if(p.swingBuffer)p.swingBuffer=Math.max(p.swingBuffer,rescue)
    if(p.formBuffer)p.formBuffer=Math.max(p.formBuffer,rescue)
    if(p.spellBuffer)p.spellBuffer=Math.max(p.spellBuffer,rescue)
  }
}
function jump(g:Game,double:boolean){
  g.lamps.lift=0
  const p=g.p
  p.vy=double?-JUMP*.977:-JUMP
  p.jumpGrace=0;p.jumpBuffer=0;p.cutJump=false;p.grounded=false;p.floor=null
  p.parry=0;p.crouch=false;p.h=HERO_HEIGHT;p.air=0;p.land=0
  if(double){
    p.wings=1
    g.particle('feather',p.x,p.y-15,'#ffdee2',32,.394,p.vx*.76,-254,835,1.63,0,0,5,true)
    g.burst(p.x,p.y-8,'#ffedd9',13,117,'petal',Math.PI/2,4.3,162,2.7,.62)
    g.ring(p.x,p.y-5,'#ffd5cd',26,.27,2)
    g.sound('wing',p.x)
  }else{
    g.dust(p.x,p.y,6,49,-sign(p.vx||p.face));g.sound('jump',p.x,.8,.98+Math.random()*.07)
  }
}
function dash(g:Game,x:number){
  const p=g.p, unlocked=g.s.flags.drift
  const dir=x?sign(x):p.face
  p.face=dir;p.dashFace=dir;p.dash=unlocked?.169:.151
  p.dashBuffer=0;p.dashCooldown=dashWait(g.s)
  if(!p.grounded){
    if(p.dashAir)p.dodge=1
    p.dashAir=true
  }
  p.crouch=false;p.h=HERO_HEIGHT;p.parry=0;p.swing=null;p.spell=0
  p.vy=0;p.vx=dir*(unlocked?559:363)
  p.wasVeil=false
  p.inv=Math.max(p.inv,p.dash+.038)
  p.chainTime=Math.max(p.chainTime,.26)
  g.dust(p.x,p.y,8,110,-dir)
  g.burst(p.x,p.y-17,unlocked?'#ff6873':'#ffd495',7,125,'streak',dir>0?Math.PI:0,1.4,0,1,.26)
  g.sound(unlocked?'phase':'dodge',p.x,1)
  g.vibrate(.22,53,'step')
}
function parry(g:Game){
  const p=g.p
  p.parry=has(g.s,'seal')?.255:.18
  p.parryCD=.438
  p.swing=null;p.spell=0;p.knock=0;p.jumpBuffer=0
  p.vx*=.37
  g.sound('guard',p.x)
  g.particle('glint',p.x+14*p.face,p.y-32,'#ffe4a8',11,.21,0,1,0,0,0,3)
}
function beginSwing(g:Game,f:Frame,skill?:Weapon){
  const p=g.p
  const weapon=weapons[g.s.weapon]
  const air=!p.grounded
  const remembered=skill?p.formIntent:p.swingBuffer?p.swingIntent:0
  // Live aim has the last word. Never turn a released ground crouch
  // into a committed aerial plunge when a jump wins the same frame.
  const vertical=(f.held&(Key.down|Key.up))||(remembered&(Key.down|Key.up))
  const low=!!(vertical&Key.down)&&(!air||!p.swingGround||holding(f,'down'))
  let kind:Attack['kind']=p.chainTime>0?(['cut','rise','finish'] as const)[p.chain%3]:'cut'
  if(skill)kind=forms[skill].cut
  else if(low&&air&&p.dropThrough<=0)kind=g.s.flags.plunge?'dive':'fall'
  else if(low&&p.grounded)kind='low'
  else if(vertical&Key.up)kind='upper'
  else if(p.counter>0)kind='counter'
  const dir=f.axis||turnTo(remembered)
  if(dir)p.face=sign(dir)
  if(kind==='low'){p.crouch=true;p.h=LOW}
  if(p.counter>0&&kind==='counter')p.counter=0
  let length=kind==='finish'?.384:kind==='upper'?.315:kind==='counter'?.29:kind==='fall'?.308:.249
  if(kind==='rise')length=.261
  if(kind==='dive')length=.59
  const duration=skill?forms[skill].duration:kind==='dive'||kind==='counter'?length:length/weapon.speed
  p.swing={kind,skill,weapon:g.s.weapon,t:0,duration,serial:++p.swingCount,accent:p.onBeat,hits:new Set(),fired:false,dir:p.face,ground:p.grounded}
  g.swordbook?.mark(g.time,g.s.weapon,kind,skill)
  p.chainTime=duration+.24
  p.chain=skill?0:kind==='cut'?1:kind==='rise'?2:0
  p.swingBuffer=0;p.onBeat=false
  p.lastHit=0
  if(kind==='dive'){p.vy=Math.max(230,p.vy);p.dive=1.2;p.vx*=.45}
  if(kind==='fall'){p.vy=Math.max(195,p.vy);p.vx*=.8}
  if(kind==='upper')p.vy=Math.min(p.vy,0)
  const heavy=(kind==='finish'||kind==='counter'||g.s.weapon==='dirge')
  g.sound(heavy?'heavy':kind==='rise'||kind==='upper'?'swing2':'swing',p.x,.85,Math.sqrt(weapon.speed))
  if(p.swing.accent)g.sound('beat',p.x,.56,1+(p.chain%3)*.14)
}
function hookStep(g:Game,dt:number){
  const p=g.p,a=p.hook!
  const dx=a.x-p.x,dy=a.y+14-p.y
  const d=Math.hypot(dx,dy)
  a.t+=dt
  if(a.t<.038){p.vy=0;p.vx=0;return}
  if(a.t-dt<.038){
    g.ring(a.x,a.y,'#ffebad',20,.2)
    g.burst(a.x,a.y,'#fff5ce',5,53,'streak',Math.atan2(-dy,-dx),1.4,96,1.21,.185)
    g.sound('watch',a.x,.31,1.42)
  }
  if(d<=7||a.t>.46){
    p.vx=p.face*118;p.vy=-231
    p.wings=0;p.dashAir=false;p.dodge=0;p.jumpGrace=.08;p.cutJump=false;p.hookCD=.09
    p.lastHook=a.id;p.hook=null
    g.burst(a.x,a.y,'#fff2b8',10,142,'streak');g.ring(a.x,a.y,'#ffe599',23,.26)
    g.sound('release',a.x,.7)
    if(Math.abs(dx)<17&&Math.abs(dy)<17)g.particle('glint',a.x,a.y,'#faffd1',3.4,.24,-p.vx*.31,32,-72)
    return
  }
  p.vx=dx/d*Math.min(730,d/dt);p.vy=dy/d*Math.min(730,d/dt)
  if(Math.abs(dx)>6)p.face=sign(dx)
  if(Math.floor(a.t*37)!==Math.floor((a.t-dt)*37))g.ghost(p,heroCel(p,g.s.weapon),'#65e5ff')
  const r=move(p,g.list,dt,{skipSoft:true})
  if(r.wall||r.roof||r.impact){p.hook=null;p.vx=0;p.vy=0;p.hookCD=.15}
}
function updatePose(g:Game,axis:number,dt:number) {
  const p=g.p,old=p.pose
  let name='stand'
  if(p.hp<=0)name='dead'
  else if(p.hurt>0)name='hurt'
  else if(p.hook)name='hook'
  else if(p.drink>0)name='drink'
  else if(p.dash>0)name='dash'
  else if(p.parry>0)name='guard'
  else if(p.spell>0)name='cast'
  else if(p.swing)name=p.swing.kind
  else if(!p.grounded&&p.wings&&p.air<.318&&(p.air<=dt||old==='vault'))name='vault'
  else if(!p.grounded)name=p.vy<-70?'jump':p.vy>90?'falling':'hang'
  else if((old==='dive'||old==='slam')&&p.attackCD>0&&p.land>0)name='slam'
  else if(p.crouch)name='crouch'
  else name=groundPose(g,axis,dt)
  p.pose=name;p.age=old===name?p.age+dt:0
  if(p.swing&&name===p.swing.kind)p.age=p.swing.t/p.swing.duration
  stride(g,p,old,dt)
  p.idle=name==='stand'?p.idle+dt:0
}
export function simulateHero(g:Game,f:Frame,dt:number) {
  const p=g.p,s=g.s
  const axis=f.axis
  const up=holding(f,'up'),down=holding(f,'down'),heldJump=holding(f,'jump')
  const prevDash=p.dash>0
  p.jumpGrace=Math.max(0,p.jumpGrace-dt)
  p.jumpBuffer=Math.max(0,p.jumpBuffer-dt)
  p.dashBuffer=Math.max(0,p.dashBuffer-dt)
  p.dashCooldown=Math.max(0,p.dashCooldown-dt)
  p.dash=Math.max(0,p.dash-dt)
  p.parryBuffer=Math.max(0,p.parryBuffer-dt)
  p.hookBuffer=Math.max(0,p.hookBuffer-dt)
  p.drinkBuffer=Math.max(0,p.drinkBuffer-dt)
  p.parry=Math.max(0,p.parry-dt);p.parryCD=Math.max(0,p.parryCD-dt)
  p.counter=Math.max(0,p.counter-dt)
  p.inv=Math.max(0,p.inv-dt);p.hurt=Math.max(0,p.hurt-dt)
  p.drink=Math.max(0,p.drink-dt);p.drinkCD=Math.max(0,p.drinkCD-dt)
  p.spell=Math.max(0,p.spell-dt);p.spellCD=Math.max(0,p.spellCD-dt)
  p.spellBuffer=Math.max(0,p.spellBuffer-dt)
  p.formBuffer=Math.max(0,p.formBuffer-dt)
  p.formCD=Math.max(0,p.formCD-dt)
  p.swingBuffer=Math.max(0,p.swingBuffer-dt);p.chainTime=Math.max(0,p.chainTime-dt)
  p.dropThrough=Math.max(0,p.dropThrough-dt)
  p.hookCD=Math.max(0,p.hookCD-dt)
  p.land=Math.max(0,p.land-dt)
  p.dive=Math.max(0,p.dive-dt)
  p.foot=Math.max(0,p.foot-dt)
  p.noteTime=Math.max(0,p.noteTime-dt);p.echoCD=Math.max(0,p.echoCD-dt)
  p.respawn=Math.max(0,p.respawn-dt)
  p.attackCD=Math.max(0,p.attackCD-dt)
  if(!p.noteTime)p.streak=0
  if(p.chainTime===0)p.chain=0
  if(!p.swingBuffer)p.onBeat=false
  p.aimY=+down- +up
  p.regen+=dt
  if(p.regen>.86)p.mp=Math.min(mpMax(s),p.mp+dt*(has(s,'brine')?9.8:4.9))
  if(p.grounded){p.jumpGrace=COYOTE;p.wings=0;p.dashAir=false;p.dodge=0;p.lastHook='';p.air=0}
  else p.air+=dt
  if(p.drink>0&&!p.healed&&p.drink<=sip.end-sip.swallow){
    p.healed=true
    g.useFlask()
  }
  if(p.swing){
    const a=p.swing
    p.swing.t+=dt
    // Only a descending greatsword that reaches the floor kicks up sparks.
    if((a.weapon??s.weapon)==='dirge'&&a.ground&&p.grounded&&(a.kind==='finish'||a.kind==='cut'||a.kind==='counter')&&
      heroFrame(a.kind,a.t/a.duration,0,'dirge')===139&&heroFrame(a.kind,(a.t-dt)/a.duration,0,'dirge')!==139){
      const tip=bladePoints[139],x=p.x+tip[2]*a.dir,y=p.y+tip[3]
      const floor=floorAt(g.list,x,y-2,5)
      if(floor){
        g.burst(x,floor.y-1,'#ffba36',a.kind==='finish'?8:5,126,'streak',a.dir>0?-1.04:Math.PI+1.04,1.83,476,1.02,.24)
        g.particle('glint',x,floor.y-1,'#fff9bc',3.95,.137)
        g.sound('hit.iron',x,.29,1.19)
      }
    }
    if(p.swing.t>=p.swing.duration){
      p.swing=null;p.dive=0
    }
  }
  // The next strike can use the other weapon, even while holding attack.
  // A swap never re-arms the current hitbox or clears a spell cooldown.
  g.swapTimer=Math.max(0,g.swapTimer-dt)
  g.swapBuffer=Math.max(0,g.swapBuffer-dt)
  if(tapped(f,'swap')){
    if(s.reserve.length){g.swapBuffer=.76;g.timely=onTime(g)&&!p.hurt&&!p.swim&&!p.dash}
    else g.advice('可在装备页选一件武器或奏术设为备用。',1.7)
  }
  if(g.swapBuffer>0&&g.swapTimer<.94&&p.hurt<=0&&p.spell<=0&&!p.rush&&!p.dive&&
     (!p.swing||p.swing.kind!=='fall'&&p.swing.t>.7*p.swing.duration)){
    g.swapBuffer=0
    if(exchangeItems(s)){
      g.swapTimer=1.08
      if(g.timely&&!p.hurt&&!p.swim&&g.time<g.rhythmEnd+.055)harmonise(g)
      g.timely=false;g.rhythmEnd=0
      g.requestSave()
      const col=weapons[s.weapon].color
      g.burst(p.x,p.y-18,col,7,66,'glint',-Math.PI*.6,3.4,110,1,.32)
      g.sound('sew',p.x,.55,1.37)
      g.vibrate(.13,38,'step')
    }
  }
  if(swimStep(g,f,dt))return
  if(prevDash&&!p.dash){
    stopAtVeil(p,g.list);p.vx=axis*RUN;p.vy=0
  }
  const unblocked=p.hurt<=0&&p.drink<=0&&!p.hook&&p.dive<=0
  const canCancel=!p.swing||p.swing.t>.065||p.swing.hits.size>0
  const fullHead=!p.crouch||!ceiling(p,g.list,HERO_HEIGHT)
  if(unblocked&&fullHead&&canCancel&&p.dash<=0){
    const guard=axis||turnTo(p.guardIntent)
    if(p.parryBuffer>0&&p.parryCD<=0){
      p.parryBuffer=0
      if(guard)p.face=sign(guard)
      parry(g)
    } else if (p.dashBuffer>0&&canDash(s,p)){
      dash(g,guard)
    } else if (p.hookBuffer>0&&p.hookCD<=0&&s.flags.thread){
      const target=hookTarget(g,guard,down||!up&&!!(p.guardIntent&Key.down))
      if(target){
        p.hookBuffer=0
        p.hook={x:target.x,y:target.y,id:target.id,t:0}
        p.swing=null;p.dive=0;p.spell=0;p.parry=0;p.grounded=false;p.floor=null;p.inv=Math.max(p.inv,.185)
        p.face=sign(target.x-p.x);p.crouch=false;p.h=HERO_HEIGHT
        g.sound('hook',p.x)
      }else if(p.hookBuffer<=dt)g.sound('empty',p.x,.32)
    }
  }
  if(p.hook){
    hookStep(g,dt);updatePose(g,axis,dt);return
  }
  if(p.dash>0) {
    if(p.jumpBuffer>0&&p.grounded&&p.dash<.1&&!p.wasVeil){
      p.dash=0;p.vx=axis*RUN;jump(g,false)
    }else{
      p.vx=p.dashFace*(s.flags.drift?559:363);p.vy=p.grounded?12:0
      if(Math.floor(p.dash*43)!==Math.floor((p.dash+dt)*43)){
        g.ghost(p,heroCel(p,g.s.weapon),s.flags.drift?'#ff4969':'#6caff7',.19)
        g.particle('line',p.x,p.y-8-Math.random()*24,'#ffe1ac',17,.14,-p.face*98,0,0,0,p.face<0?0:Math.PI)
      }
    }
  }
  if(!p.dash&&p.hurt<=0){
    const free=!p.drink&&!p.dive
    if(free&&p.jumpBuffer>0&&canCancel&&fullHead){
      if(down&&p.grounded&&p.floor?.oneWay) {
        p.dropThrough=.145;p.jumpGrace=0;p.jumpBuffer=0;p.floor=null;p.grounded=false
        p.y+=2;p.vy=64;p.swing=null;p.dive=0
      }else if(p.jumpGrace>0){
        jump(g,false)
      }else if(s.flags.wing&&!p.wings&&!forgivingFloor(p,g.list,15)){
        jump(g,true)
      }
    }
    if(!p.swing&&!p.spell&&free&&p.parry<=0&&axis)p.face=sign(axis)
    p.crouch=!fullHead||!!(p.grounded&&!p.drink&&!p.spell&&!p.parry&&(p.swing?p.swing.kind==='low':down))
    p.h=p.crouch?LOW:HERO_HEIGHT
    if(free&&p.parry<=0&&!p.swing&&!p.spell){
      if(p.drinkBuffer>0&&p.drinkCD<=0){
        p.drinkBuffer=0
        if(p.hp<hpMax(s)&&p.vials>0){
          p.drink=sip.end;p.drinkCD=.84;p.healed=false;p.swingBuffer=0
          g.sound('drink',p.x)
        } else{g.sound('empty',p.x,.45);g.pop(p.x,p.y-41,p.vials?'生命已满':'药瓶已空','#f2cea2',8)}
      } else if(p.formBuffer>0&&p.formCD<=0&&p.attackCD<=0&&fullHead){
        p.formBuffer=0
        const skill=s.weapon,form=forms[skill]
        if(p.mp<form.mp){
          g.sound('empty',p.x,.49);g.pop(p.x,p.y-46,'共鸣不足  '+form.mp,'#96d9ff',8)
        }else{
          p.crouch=false;p.h=HERO_HEIGHT
          if(skill==='tutor'){
            const dir=axis||turnTo(p.formIntent)
            if(dir)p.face=sign(dir)
            parry(g)
            p.parry=.5;p.parryCD=.74;p.swingBuffer=0
            s.seen.form=true
            p.mp-=form.mp;p.formCD=form.cd;p.formSource=skill;p.regen=0
            g.ring(p.x,p.y-19,'#fff2a3',30,.5)
            g.sound('knock',p.x,.56,1.4)
          }else beginSwing(g,f,skill)
        }
      } else if(p.spellBuffer>0&&p.spellCD<=0){
        p.spellBuffer=0
        if(p.mp>=cost(s)){
          const heading=axis||turnTo(p.spellIntent)
          if(heading)p.face=sign(heading)
          if(!up&&!down)p.aimY=+(!!(p.spellIntent&Key.down))- +(!!(p.spellIntent&Key.up))
          cast(g)
        }
        else{g.sound('empty',p.x,.5);g.pop(p.x,p.y-44,'共鸣不足','#96d9ff',8)}
      } else if(p.attackCD<=0&&(p.swingBuffer>0||g.settings.auto&&holding(f,'attack')))beginSwing(g,f)
    }
    if(!p.grounded&&p.dive<=0&&p.vy<0&&!heldJump&&p.jumpGrace<=0&&p.breach<=0&&g.lamps.lift<=0)p.cutJump=true
    let speed=RUN*(has(s,'kite')?1.14:1)
    let ratio=1
    if(p.grounded){
      if(p.crouch||p.drink>0)ratio=0
      else if(p.parry>0||p.spell>0)ratio=.13
      else if(p.swing)ratio=.34
    } else if (p.dive)ratio=.18
    if(p.swing&&p.swing.kind==='counter')ratio=.17
    let target=speed*axis*ratio
    if(p.grounded&&p.swing&&p.swing.t>.045&&p.swing.t<.108&&p.swing.kind!=='low'){
      const dash=p.swing.kind==='counter'?245:p.swing.kind==='finish'?117:58
      if (axis*p.face>=0)target=p.face*Math.max(Math.abs(target),dash)
    }
    const reversing=p.vx*target<0
    const a=p.grounded?(reversing?3910:axis?2620:3270):(reversing?2160:axis?1540:1180)
    p.vx=approach(p.vx,target,dt*a)
    p.idleLook=!axis&&p.grounded&&!p.swing&&!p.parry&&p.aimY?p.idleLook*p.aimY<0?0:p.idleLook+p.aimY*dt:0
    if(p.swing&&p.swing.kind==='dive'&&p.dive<=0)p.swing=null
    applyGravity(p,dt,heldJump||p.hookCD>0||p.breach>0||g.lamps.lift>0)
  }else if(p.hurt>0){
    p.vx=approach(p.vx,0,dt*448);p.vy=Math.min(MAX_FALL,p.vy+dt*1190)
  }
  liftWind(g,f,dt)
  const drift=g.shear>0&&!p.dash&&!p.hook&&p.hurt<=0?g.shearSign*(p.crouch?12:p.grounded?91:139)*sat(g.shear*6):0
  p.vx+=drift
  const result=move(p,g.list,dt,{
    skipSoft:p.dropThrough>0,throughVeil:p.dash>0&&s.flags.drift,kick:true,hero:true,
    dive:p.dive>0,breakGlass:(pl)=>g.openSurface(pl)
  })
  if(!result.wall)p.vx-=drift
  if(result.wall?.tip&&axis&&result.wall.kind!=='wall')g.advice(result.wall.tip,.28)
  if(result.roof?.tip&&p.vy<=0)g.advice(result.roof.tip,.8)
  stopAtVeil(p,g.list)
  if(result.landed){
    p.land=result.vy>335?.083:.044
    p.wings=0;p.dashAir=false;p.dodge=0;p.lastHook=''
    g.dust(p.x,p.y,Math.floor(result.vy/54),result.vy*.16)
    if(result.vy>110)g.sound('land.'+footing(g.room.zone,p.floor),p.x,clamp(result.vy/520,.23,.8),clamp(1.23-result.vy/1440,.84,1.13))
    if(result.vy>370)g.camera.landing=1.15*g.settings.shake
    if(p.dive>0){p.dive=0;onSlam(g);p.swing=null;p.attackCD=.123;p.land=.106}
    if(p.swing?.kind==='fall')p.swing=null
  }
  if(p.grounded&&p.floor){
    if(p.floor.kind==='glass'&&holding(f,'down'))g.advice(p.floor.tip||'',.38)
    const pl=p.floor
    if(pl.kind!=='crumb'&&!pl.period&&pl.kind!=='bridge'&&p.x>=pl.x+10&&p.x<=pl.x+pl.w-10&&
      !g.room.hazards.some(h=>p.x>=h.x-10&&p.x<=h.x+h.w+10&&p.y>=h.y-3&&p.y<=h.y+h.h+14)){
      p.groundSafe={x:clamp(p.x,20,g.room.w-20),y:p.y}
    }
  }
  if(s.flags.wick)useWick(g,f)
  if(p.swing)doSwing(g,p.swing)
  updatePose(g,axis,dt)
}

