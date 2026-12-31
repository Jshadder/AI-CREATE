import {learn} from './apprentice.ts'
import {beginWork,playBack,ignite} from './fieldarts.ts'
import {touchGlass} from './fourth.ts'
import {stagger} from './balance.ts'
import {volleySound} from './casting.ts'
import {perform,flourish,answerForm,follow,formHit,returnEdge} from './bladecraft.ts'
import {forms} from './forms.ts'
import {meterLine} from './letterspace.ts'
import {chordHit,invocation} from './aria.ts'
import {breakable,scatter} from './splinters.ts'
import {answer,beat} from './companion.ts'
import {leaveRemains,surface} from './remains.ts'
import {strikeStart,strikeEnd} from './timing.ts'
import {noteHit,hitGong,lessonDeflect,practiceMiss} from './cadence.ts'
import type { Game } from './game.ts'
import type { Save, Hero, Mob, Attack, Shot, ZoneHit, BossKind, ObjectDef, Species, Technique } from './model.ts'
import type { Rect, Point } from './math.ts'
import { W, H, box, sat, sign, approach, sq, center, clamp, TAU, dist2, hit, lerp } from './math.ts'
import { hull, core, touchesHazard, HERO_HEIGHT, MAX_FALL, JUMP } from './physics.ts'
import {kindle} from './wick.ts'
import { has, hpMax, mpMax, weapons, arts, atk, cost, critRate, monsters, artPower, physicalMod, isBoss, zones } from './catalog.ts'

export function strikeBox(p:Hero,a:Attack,reach:number) {
  let x=-6, y=-38, w=reach+8, h=38
  switch(a.kind){
    case 'cut':y=-34;h=31;break
    case 'rise':y=-50;h=52;w+=1;break
    case 'finish':y=-46;h=46;w+=12;break
    case 'counter':y=-48;h=52;w+=21;x=-11;break
    case 'upper':x=-16;y=-reach-27;w=49;h=reach+13;break
    case 'low':y=-21;h=23;w+=5;break
    case 'fall':case 'dive':x=-17;y=-18;w=34;h=42;break
  }
  return box(p.x+(a.dir===1?x:-(x+w)),p.y+y,w,h)
}
export function meleePower(g:Game,a:Attack) {
  let base=atk(g.s,a.weapon)
  if(a.skill)base*=forms[a.skill].power
  else if(a.kind==='finish')base*=1.55
  if(a.kind==='counter')base*=(a.weapon??g.s.weapon)==='tutor'?3.57:2.45
  if(a.kind==='upper'&&!a.skill)base*=1.06
  if(a.kind==='dive')base*=1.35
  if(a.accent)base*=1.22
  if(!a.ground&&has(g.s,'lark'))base*=1.35
  if(g.p.hp<hpMax(g.s)/3&&has(g.s,'ash'))base*=1.45
  return base
}
function recohere(g:Game,dmg:number,m:Mob,x:number,y:number,crit:boolean){
  const p=g.p,s=g.s
  p.mp=clamp(p.mp+weapons[p.swing?.weapon??s.weapon].gain,0,mpMax(s))
  p.regen=0
  p.streak++;p.noteTime=1.75
  if(p.streak>s.bestChain)s.bestChain=p.streak
  if(crit&&has(s,'thorn'))g.mend(3)
  if(p.streak%5===0&&s.flags.chime){
    fireShot(g,x,y,x+p.face*52,y,309,Math.round(dmg*.75),'echo',true,'#f2dda2',{radius:14,pierce:6})
    g.sound('chord',x,.68)
  }
}
export function hurtMob(g:Game,m:Mob,raw:number,dir:number,kind='sword',strong=false,crit=false,atX?:number,atY?:number){
  if(m.dead||m.safe>0||m.hp<=0||m.state==='sleep'&&m.boss||m.boss&&!g.fight)return false
  if(g.fourth?.duel&&m.kind==='twin')g.fourth=undefined
  const p=g.p,s=g.s
  const x=atX??m.x,y=atY??m.y-m.h*.5
  const melee=kind==='sword'||kind==='counter'
  const block=m.kind==='shell'&&m.face===-dir&&m.stun<=0&&m.state!=='recover'&&m.state!=='charge'&&kind!=='counter'&&kind!=='poison'&&!strong
  const above=meterLine(m)
  if(block){
    g.sound('block',x,.77);g.burst(x,y,'#fceb96',6,119,'streak')
    if(melee)p.vx=-dir*90
    g.pop(m.x,above-13,'格挡','#fcda90',8,dir*6,.56)
    if(melee)g.freeze(.025)
    raw*=.13
  }
  // Winds signalled by an armoured opponent take reduced chip damage.
  // Once balance breaks the player has a short guaranteed punish window.
  const guardBonus=m.boss&&kind!=='reflect'&&kind!=='counter'?
    m.stun>0?1.28:m.armor&&m.state==='wind'?(m.kind==='anvil'?.45:.76):m.state==='attack'?.84:1:1
  const value=Math.max(1,Math.round(raw*guardBonus*(g.s.mode==='story'?1.14:1)*(crit?1.73:1)))
  if(m.kind==='jelly'&&m.state==='wind'&&!m.stun&&kind!=='poison')learn(g,m,true)
  m.hp=Math.max(0,m.hp-value)
  m.hitCount++
  const w=p.swing?.weapon??s.weapon,blade=weapons[w]
  const color=crit?'#fff090':kind==='poison'?'#99e780':melee?blade.color:'#91e6ff'
  // Preserve the campaign seed whether or not floating numbers are enabled.
  const numberX=m.x+g.random()*15-7,numberSpeed=dir*(7+g.random()*10)
  if(g.settings.damage)g.pop(numberX,above-(crit?13:10),(crit?'◆ ':'')+value,crit?'#ffdf76':kind==='poison'?'#c8ff91':strong?'#fff1bc':'#fff9f0',crit?13:strong?11:9,numberSpeed,.57)
  if(kind!=='poison'){
    m.flash=Math.max(m.flash,strong?.112:.069)
    g.impact(x,y,dir,color,strong||crit,surface[m.kind],
      block?'block':kind==='counter'?'counter':crit?'critical':melee?'hit':'magic')
    if(!block){
      const guard=m.boss?m.phase+1:m.spawn.veteran?1.5:1
      const stun=strong?.24:.14
      const halt=!m.boss&&(m.armor<=0||strong||kind==='counter')
      if(halt){
        m.stun=Math.max(m.stun,stun/guard)
        m.contact=m.glow=0
        m.push=dir*(strong?148:83)/guard
        m.armor=Math.max(0,m.armor-1)
        if(m.state!=='recover'&&m.state!=='sleep'){m.state='recover';m.time=0;m.anim='idle'}
        g.clearHit(m.id,false)
      }
      if(m.boss){
        const weight=kind==='reflect'?2.15:kind==='counter'?2:strong?1.58:melee?.76:.27
        const limit=m.kind==='warden'||m.kind==='orchid'?12:m.kind==='keeper'||m.kind==='eclipse'?19:15
        if(!m.stun&&m.state!=='change')m.stagger=Math.min(1,m.stagger+weight*(melee?1/blade.speed:1)/limit)

      }
      if(melee){
        g.freeze(crit?.065:strong?.054:.027)
        g.shake(crit?2.8:strong?2.2:.84);g.vibrate(strong||crit?.48:.28,strong?84:54,strong?'heavy':'blade')
        g.sound((crit?'critical.':strong?'crush.':'hit.')+surface[m.kind],x,.82,1+(g.random()-.5)*.18)
        recohere(g,value,m,x,y,crit)
        if(w==='coral'){m.poison=3.1;m.dot=.49}
        p.lastHit=.22
      } else if(kind==='reflect'){
        g.freeze(.042);g.shake(2);g.sound('critical',x,.76)
      } else g.sound('sparkHit',x,.61,.95+g.random()*.08)
    }
  }
  if(m.hp<=0){
    m.dead=true
    if(m.boss){
      g.onBossFall(m)
    }else {
      g.clearHit(m.id,false);g.kill(m)
      leaveRemains(g,m,dir,strong||crit)
      const c=monsters[m.kind].color
      g.burst(m.x,y,c,5,111,'chip',-Math.PI/2,5.5,274,2,.51)
      g.burst(m.x,y,'#fff6cd',5,114,'streak',-.8,TAU,124,1.55,.35)
      g.dust(m.x,m.y-12,7,84,0,c);g.sound('die.'+surface[m.kind],m.x,.7,.79+g.random()*.32)
      if(melee)g.freeze(.047)
    }
  }
  return !block
}

export function doSwing(g:Game,a:Attack){
  const p=g.p,s=g.s
  const u=a.t/a.duration
  const low=a.kind==='fall'||a.kind==='dive'
  const strong=a.skill==='sabre'||a.skill==='dirge'||a.kind==='finish'||a.kind==='counter'||a.kind==='dive'
  if(!low&&(u<strikeStart(a.kind)||u>strikeEnd))return
  const w=a.weapon??s.weapon,blade=weapons[w]
  const r=strikeBox(p,a,blade.reach)
  if(!a.fired){
    a.fired=true
    if(g.fourth)touchGlass(g,a)
    if(a.skill)perform(g,a,a.skill)
    if(!a.skill&&a.kind==='finish'&&w==='dirge'){
      fireShot(g,p.x+p.face*12,p.y-10,p.x+p.face*120,p.y-10,238,Math.round(atk(s,w)*.74),'flame',true,'#ff9b57',{radius:13,pierce:5,life:.61})
    }
    if(!a.skill&&a.kind==='finish'&&w==='baton'&&g.trace){
      const b=g.trace
      g.ring(b.x,b.y-21,'#ffafe6',61,.28,2)
      g.sound('unsew',b.x,.66,1.24)
      for(const m of g.mobs){
        if(m.dead||Math.hypot(m.x-b.x,m.y-m.h*.5-b.y+21)>57+m.w/2)continue
        hurtMob(g,m,atk(s,w)*.86,sign(m.x-b.x),'thread',true)
      }
    }
    if(!a.skill&&a.kind==='finish'&&w==='bluefin'){
      g.sound('fish',p.x,.61,.91)
      for(const i of [-1,1])fireShot(g,p.x+p.face*10,p.y-21,p.x+p.face*40,p.y-61+i*22,225,Math.round(atk(s,w)*.53),'fish',true,i>0?'#ff9865':'#a3f2ff',{homing:6.67,radius:6,life:1.25})
    }
    if((a.kind==='finish'||a.kind==='counter')&&w==='reed'){
      danger(g,a.dir>0?p.x-6:p.x-65,p.y-38,71,36,Math.round(atk(s,w)*.85),'reed','hero',beat,.19,blade.color,false,true,a.dir)
    }
    if(!a.skill&&a.kind==='finish'&&w==='glass'&&p.hp>hpMax(s)/2){
      fireShot(g,p.x+p.face*14,p.y-21,p.x+p.face*120,p.y-21,365,Math.round(atk(s,w)*.79),'echo',true,'#d8ffff',{radius:14,pierce:5,life:1.05})
    }
  }
  if(g.works.length)ignite(g,r)
  touchObjects(g,r,a.hits,false)
  for(const m of g.mobs){
    if(m.dead||m.hp<=0||a.hits.has(m.id)||!hit(r,hull(m)))continue
    a.hits.add(m.id)
    const crit=g.random()*100<critRate(s,w)
    const poisoned=m.poison>0
    const ok=hurtMob(g,m,meleePower(g,a),a.dir,a.kind==='counter'?'counter':'sword',strong,crit,
      clamp(p.x+a.dir*blade.reach*.7,m.x-m.w*.38,m.x+m.w*.38),
      clamp(p.y-(low?-6:a.kind==='upper'?39:18),m.y-m.h+4,m.y-3))
    if(ok&&g.works.length)playBack(g,a,r)
    if(ok&&a.skill)flourish(g,a,m,poisoned)
    if(ok){noteHit(g);answer(g,m,'sword')}
    if(ok&&low&&has(s,'cumulus'))p.mp=Math.min(mpMax(s),p.mp+10)
    if(ok&&low&&a.kind!=='dive'){
      p.vy=-JUMP*.89;p.wings=0;p.dashAir=false;p.dodge=0;p.cutJump=false;p.jumpGrace=.08
      p.dive=0;p.swing=null;g.ring(p.x,p.y,'#c6faff',23,.27,2)
      g.sound('bounce',p.x,.86)
    }
  }
  for(const q of g.shots){
    if(q.life<=0||q.fromHero||q.delay>0)continue
    const trim=w==='snips'&&q.parryable
    if(!trim&&!breakable(q))continue
    if(hit(r,box(q.x-q.radius,q.y-q.radius,2*q.radius,2*q.radius))){
      if(q.kind==='page'){
        const scribe=g.mobs.find(m=>m.id===q.owner&&m.kind==='quill')
        if(scribe)learn(g,scribe,true)
      }
      scatter(g,q,'blade')
      if(trim&&!a.hits.has('trim.2')){
        const second=a.hits.has('trim.1')
        a.hits.add(second?'trim.2':'trim.1')
        p.mp=Math.min(mpMax(s),p.mp+3)
        g.sound('snip',q.x,.58,second?1.51:1.22)
        g.ring(q.x,q.y,'#9affec',11,.202,.84)
        g.burst(q.x,q.y,'#ffcf75',5,52,'petal',-1.51,2.04,91,2,.324)
      }
    }
  }
}
export function touchObjects(g:Game,r:Rect,taken:Set<string>,magic:boolean){
  for(const o of g.room.objects){
    if(taken.has(o.id)||g.broken.has(o.id)||o.hidden&&!g.visible(o))continue
    if(o.kind==='gong'&&!magic&&o.style==='together'&&hit(r,box(o.x-14,o.y-40,28,32))){
      taken.add(o.id);hitGong(g);continue
    }
    if(o.kind!=='lamp'&&o.kind!=='bell'&&o.kind!=='lever')continue
    if(!hit(r,box(o.x-9,o.y-(o.kind==='lever'?28:13),18,27)))continue
    taken.add(o.id)
    if(o.kind==='lamp')g.smash(o)
    else if(o.kind==='bell')g.ringBell(o,magic)
    else if(!g.s.flags[o.value!])g.activateLever(o)
  }
  for(const s of g.list){
    if(!s.active||taken.has(s.id)||!hit(r,s))continue
    if(s.breakable==='blade'||s.breakable==='chime'&&magic&&g.s.flags.chime){
      taken.add(s.id);g.openSurface(s)
    } else if(s.breakable==='chime'&&s.tip)g.advice(s.tip,.8)
  }
}
export function onSlam(g:Game){
  const p=g.p
  g.shake(4.7);g.freeze(.052);g.vibrate(.68,119,'heavy')
  g.sound('slam',p.x)
  g.burst(p.x,p.y,'#ffe696',15,194,'streak',-Math.PI/2,3.03,279,2.1,.31)
  g.burst(p.x,p.y,'#ebbc73',16,126,'chip',-Math.PI/2,3,360,2.5,.55)
  g.ring(p.x,p.y-4,'#ffd580',64,.37,2)
  g.particle('wave',p.x,p.y,'#ffad69',80,.37)
  const r=box(p.x-73,p.y-41,146,50)
  for(const m of g.mobs)if(!m.dead&&hit(r,hull(m)))hurtMob(g,m,atk(g.s)*1.57,sign(m.x-p.x),'slam',true)
  touchObjects(g,r,new Set(),false)
  p.inv=Math.max(p.inv,.176)
}
export function cast(g:Game){
  const p=g.p,s=g.s,a=s.art,c=arts[a]
  g.swordbook?.mark(g.time,s.weapon,'cut',undefined,a)
  p.mp-=cost(s);p.regen=0;p.spell=.25;p.spellCD=c.cd;p.spellSource=a
  const power=artPower(s)
  const x=p.x+p.face*17,y=p.y-23
  invocation(g,a,x,y,c.color)
  g.sound('cast'+a,x);g.vibrate(.29,64,'chime')
  if(!p.grounded)p.vy=Math.min(47,p.vy)
  const nearest=g.nearest(x,y,265,p.face)
  if(a==='tide'){
    let dx=1,dy=p.aimY*.85
    if(nearest&&g.settings.aim&&p.aimY===0){
      const off=nearest.y-nearest.h*.49-y
      dy=clamp(off/Math.max(Math.abs(nearest.x-x),22),-.39,.39)
    }
    fireShot(g,x,y,x+p.face*dx,y+dy,345,power,'tide',true,c.color,{radius:13,pierce:6,life:1.26})
  } else if(a==='petal'){
    for(let i=0;i<6;i++){
      const off=(i-2.5)*.43
      fireShot(g,x,y,x+Math.cos(off)*p.face,y+Math.sin(off),224,power,'leaf',true,c.color,{radius:5,delay:i*.047,homing:6.3,life:1.7})
    }
  } else if(a==='ember'){
    for(let i=0;i<5;i++){
      const xx=p.x+p.face*(25+i*35)
      danger(g,xx-21,p.y-76,42,84,power,'fire','hero',.065*i,.19,c.color,false,true)
    }
  } else if(a==='squall'){
    g.windShield=1.16;g.windInterval=0
    g.ring(p.x,p.y-19,'#ddfbff',58,.23)
  } else if(a==='hymn'){
    for(let i=0;i<3;i++)danger(g,p.x-84,p.y-102,168,168,power,'hymn','hero',.134*i,.2,c.color,false,true)
    for(const q of g.shots)if(!q.fromHero&&dist2(p,q)<184**2)scatter(g,q,'hymn')
    g.shake(1.9)
  } else if(a==='mirror'){
    for(let i=0;i<6;i++){
      const xx=(nearest?.x??x+p.face*90)+(i-2.5)*10
      fireShot(g,xx-36,p.y-178,xx,p.y-13,456,power,'meteor',true,c.color,{radius:8,delay:.078*i,life:.56,homing:1.1})
    }
  }else beginWork(g,a,power)
  if(s.flags.chime){
    touchObjects(g,box(x-53,y-51,106,101),new Set(),true)
  }
}
// Stamp the wind-up at emission. A hook can return during the next move,
// when the same owner is already winding up a completely different attack.
function sourceMove(g:Game,owner:string):Technique|undefined{
  const m=g.boss?.id===owner?g.boss:g.mobs.find(n=>n.id===owner)
  if(!m)return
  return {kind:m.kind,move:m.boss?m.act:0,phase:m.phase,cycle:m.cycle}
}
export function fireShot(g:Game,x:number,y:number,tx:number,ty:number,speed:number,dmg:number,kind:string,fromHero:boolean,color:string,props:Partial<Shot>={}){
  const a=Math.atan2(ty-y,tx-x)
  const q:Shot={x,y,id:'q'+g.sequence++,owner:'',kind,fromHero,direct:false,vx:speed*Math.cos(a),vy:speed*Math.sin(a),gravity:0,
    radius:5,life:3.2,age:0,dmg,pierce:1,spin:0,t:0,homing:0,wave:0,color,trail:0,hit:new Set(),parryable:true,delay:0,...props}
  if(!fromHero)q.origin=sourceMove(g,q.owner)
  g.shots.push(q)
  return q
}
export function danger(g:Game,x:number,y:number,w:number,h:number,dmg:number,kind:string,owner:string,delay:number,life:number,color:string,parryable=false,player=false,dir=1) {
  const r:ZoneHit={x,y,w,h,dmg,kind,owner,delay,life,color,age:0,parryable,player,dir,triggered:false}
  if(!player)r.origin=sourceMove(g,owner)
  g.zones.push(r)
  return r
}
function deflect(g:Game,x:number,y:number,from:string,q?:Shot){
  const p=g.p
  p.inv=.36;p.parry=0;p.counter=.485;p.parryCD=.12;p.swingBuffer=.14;p.swingIntent=0
  p.mp=Math.min(mpMax(g.s),p.mp+23);p.dashCooldown=0
  g.s.parries++
  kindle(g)
  lessonDeflect(g,from)
  if(has(g.s,'pearl')){
    for(let i=-1;i<=1;i++)fireShot(g,p.x,p.y-24,p.x+i*39,p.y-60,219,Math.round(atk(g.s)*.57),'fish',true,'#c1fffc',{homing:7.1,radius:5.51,life:1.26,delay:(i+1)*.04})
  }
  if(has(g.s,'seal'))g.mend(6)
  g.sound('parry',p.x);g.vibrate(.72,108,'parry');g.freeze(.095)
  g.shake(2.8);g.flash('#ffedb8',.19,.138)
  g.slow=Math.max(g.slow,.184)
  const m=g.mobs.find(m=>m.id===from&&!m.dead)
  if(m&&(m.kind==='moth'&&m.contact===1&&!q||m.kind==='gunner'&&q?.kind==='cannon'))learn(g,m,true)
  answer(g,m,'parry')
  p.face=sign((m?.x??x)-p.x)
  const gx=p.x+11*p.face
  g.impact(gx,p.y-22,p.face,'#fff1b2',true,'bronze','parry')
  g.pop(p.x,p.y-48,'格返','#ffe5a5',11)
  g.ring(gx,p.y-22,'#fff4c8',40,.27)
  g.burst(gx,p.y-23,'#ffdd74',12,196,'streak',0,TAU,100,2,.28)
  if(q){
    const angle=m?Math.atan2(m.y-m.h*.5-q.y,m.x-q.x):Math.atan2(-q.vy,-q.vx)
    q.fromHero=true;q.reflected=q.kind;q.kind='reflect';q.vx=Math.cos(angle)*338;q.vy=Math.sin(angle)*338
    q.gravity=0;q.wave=0;q.homing=4.8;q.radius+=3;q.color='#ffecae';q.dmg=Math.max(atk(g.s)*1.67,q.dmg*2.65);q.life=1.45;q.age=0;q.pierce=1
    q.hit.clear()
  } else if(m){
    stagger(m,'parry');m.vx=m.vy=0;m.armor=m.contact=m.glow=0;m.state='recover';m.time=0;m.next=m.boss?.226:.32;m.anim='hurt'
    g.clearHit(m.id,false)
    hurtMob(g,m,atk(g.s)*1.1,p.face,'reflect',true)
  }
}
export function hurtHero(g:Game,dmg:number,x:number,y:number,source:string,parryable=false,q?:Shot,environment=false,technique?:Technique) {
  const p=g.p,s=g.s
  if(p.hp<=0||g.victory>0||g.dead>0)return false
  if(p.parry>0&&parryable){deflect(g,x,y,source,q);return true}
  if(practiceMiss(g,source,x,y))return true
  if(p.inv>0||p.hook){
    if(p.dash>0&&has(s,'moon')&&p.echo<=0){
      answer(g,g.mobs.find(m=>m.id===source),'dodge')
      g.slow=.49;p.echo=1.36;g.ring(p.x,p.y-22,'#ebcfff',52,.47);g.sound('time',p.x)
    }
    return false
  }
  const lost=Math.max(1,Math.round(dmg*physicalMod(s)*(has(s,'shellguard')?.8:1)*(1+Math.min(4,s.plus)*.22)))
  g.lastStrike=environment?undefined:technique??q?.origin??sourceMove(g,source)
  g.lastParryable=parryable
  g.onInjury?.(parryable)
  g.hitsTaken++
  p.hp=Math.max(0,p.hp-lost)
  p.hurt=environment?.137:.186
  if(!p.swim){p.pose='hurt';p.age=0}
  p.inv=s.mode==='story'?1.32:.865
  p.vx=sign(p.x-x)*(environment?72:147);p.vy=environment?-221:-142
  g.timely=false;g.rhythmEnd=0
  p.swing=null;p.dive=0;p.parry=0;p.spell=0;p.drink=0;p.hook=null;p.dash=0
  p.streak=p.noteTime=0;p.chain=0;p.cutJump=true;p.floor=null;p.grounded=false
  p.parryBuffer=p.hookBuffer=p.drinkBuffer=p.spellBuffer=p.formBuffer=0
  p.jumpBuffer=p.swingBuffer=0;p.dashBuffer=0;p.h=HERO_HEIGHT;p.crouch=false
  g.pop(p.x,p.y-43,'−'+lost,'#ff8682',11,sign(p.x-x)*14)
  g.red=.43;g.vibrate(.58,138,'hurt');g.freeze(.063);g.shake(3.4);g.sound('damage',p.x)
  g.burst(p.x,p.y-18,'#ff595d',12,135,'chip',p.vx>0?-.56:Math.PI+.56,3.4,235,2,.473)
  if(p.hp<=0)g.die()
  return true
}
function aimShot(g:Game,q:Shot,dt:number){
  const target=q.fromHero?(q.prey&&g.mobs.find(m=>m.id===q.prey&&!m.dead)||g.nearest(q.x,q.y,267)):g.p
  if(!target)return
  const v=Math.hypot(q.vx,q.vy)
  const theta=Math.atan2(q.vy,q.vx),t=Math.atan2(target.y-target.h*.5-q.y,target.x-q.x)
  const d=Math.atan2(Math.sin(t-theta),Math.cos(t-theta))
  const a=theta+clamp(d,-q.homing*dt,q.homing*dt)
  q.vx=v*Math.cos(a);q.vy=v*Math.sin(a)
}
export function simulateShots(g:Game,dt:number){
  const p=g.p
  for(let i=g.shots.length-1;i>=0;i--){
    const q=g.shots[i];if(!q)continue
    if(q.life<=0||q.age>=q.life||q.x< -64||q.x>g.room.w+64||q.y< -200||q.y>g.room.h+125){
      g.shots.splice(i,1);continue
    }
    if(q.delay>0){
      q.delay-=dt
      if(q.volley&&q.delay<=0){
        if(q.kind==='cannon')g.sound('gun.after',q.x,.68,1.13)
        else g.sound(volleySound(q),q.x,.54,1.08)
      }
      continue
    }
    q.age+=dt;q.spin+=dt*8;q.trail-=dt
    if(q.kind==='anchor'&&q.aim&&!q.fromHero&&q.age>q.t){
      // The Warden reels the grapnel back. It is safe once he catches it.
      if(q.age-dt<=q.t)g.sound('capstan',q.x,.79,.96)
      if(q.age<q.t+.155)q.vx=0
      else{
        const source=g.mobs.find(m=>m.id===q.owner)
        if(!source||source.dead||Math.abs(source.x-q.x)<10){q.life=0;continue}
        const t=Math.atan2(source.y-25-q.y,source.x-q.x)
        q.vx=Math.cos(t)*243;q.vy=Math.sin(t)*243
      }
    }
    if(q.catchBack){returnEdge(g,q);if(q.life<=0)continue}
    if(q.homing&&q.age>.028&&(q.fromHero||q.age<1.24))aimShot(g,q,dt)
    q.vy+=q.gravity*dt
    q.x+=q.vx*dt;q.y+=(q.vy+Math.cos(q.age*7)*q.wave)*dt
    if(q.trail<=0&&g.settings.particles>.18){
      q.trail=q.fromHero?.024:.056
      if(q.fromHero&&q.kind==='tide'){
        const d=Math.sin(q.age*29)
        g.particle('bubble',q.x-q.vx*.042,q.y+d*11-q.vy*.042,'#b0fffc',1.61+d*.44,.216,-q.vx*.052,d*16,-90)
      }else if(q.fromHero&&q.kind==='leaf'){
        g.particle('petal',q.x,q.y,q.color,1.86,.195,-q.vx*.11,-q.vy*.11,86,.94,q.spin,14)
        q.trail=.042
      }else g.particle('glint',q.x,q.y,q.color,q.radius*.43,.195,-q.vx*.17,-q.vy*.17,0,1.6,q.spin,6)
    }
    const rr=q.radius
    const b=box(q.x-rr,q.y-rr,rr*2,rr*2)
    if(q.fromHero){
      if(q.owner==='pilot'){
        if(g.list.some(a=>a.active&&!a.oneWay&&q.x>=a.x&&q.x<=a.x+a.w&&q.y>=a.y&&q.y<=a.y+a.h)){
          scatter(g,q,'wall');continue
        }
      }else if(q.owner!=='form')touchObjects(g,b,q.hit,true)
      for(const m of g.mobs){
        if(m.dead||q.hit.has(m.id)||!hit(hull(m),b))continue
        q.hit.add(m.id)
        if(hurtMob(g,m,q.dmg,sign(q.vx),q.kind==='reflect'?'reflect':'art',q.kind==='reflect',false,q.x,q.y))chordHit(g,q,q.x,q.y)
        if(--q.pierce<=0){
          if(q.reflected)scatter(g,q,'return')
          else q.life=0
          break
        }
      }
    } else {
      const reach=p.parry>0&&q.parryable?box(p.x-20,p.y-41,40,45):core(p)
      if(hit(reach,b)&&hurtHero(g,q.dmg,q.x,q.y,q.owner,q.parryable,q)&&!q.fromHero)q.life=0
    }
    if(q.kind!=='meteor'&&q.kind!=='echo'&&q.kind!=='reflect'&&q.kind!=='leaf'){
      for(const pl of g.list){
        if(!pl.active||pl.oneWay||pl.kind==='veil'||q.kind==='flame'&&pl.kind==='floor')continue
        if(q.x<pl.x||q.y<pl.y||q.x>pl.x+pl.w||q.y>pl.y+pl.h)continue
        scatter(g,q,'wall');break
      }
    }
  }
  for(let i=g.zones.length-1;i>=0;i--){
    const r=g.zones[i];if(!r)continue
    if(r.life<=0||r.age>r.life+r.delay){g.zones.splice(i,1);continue}
    const start=r.age
    r.age+=dt
    if(r.kind==='oath'&&!r.triggered)follow(g,r)
    if(r.kind==='shade'&&r.origin?.kind==='twin'&&r.line){
      const answerAt=r.delay-beat
      if(start<answerAt&&r.age>=answerAt){
        g.sound('knock',r.line.x2,.74,1.036)
        g.particle('glint',r.line.x2,r.line.y2-31,'#ffedb6',6,beat)
      }
      if(start<r.delay&&r.age>=r.delay)g.sound('slash',r.line.x2,.63,1.31)
    }
    if(r.age<r.delay)continue
    if(start<r.delay&&(r.kind==='wickCut'||r.kind==='shears')){
      g.sound('snip',r.x+r.w*.5,r.kind==='wickCut'?.91:.74,r.kind==='wickCut'?.87:1.19)
      const y=r.kind==='shears'?r.y+r.h:r.y<1?r.y+r.h:r.y
      g.burst(r.x+r.w*.5,y,r.color,12,183,'streak',r.y<1?1.57:-1.57,3.14,74,1.2,.351)
      g.vibrate(.26,72,'thunder');g.shake(1.32)
    }
    if(!r.triggered){
      if(['pillar','eruption','fire','light','smash','slashbeam','ice','black'].includes(r.kind)){
        g.burst(r.x+r.w*.5,r.y+r.h,r.color,8,152,'streak',-Math.PI/2,1.22,38,1,.4)
        g.sound('burst',r.x+r.w*.5,.49,1+r.w*.002)
        g.shake(1.04)
      }
      if(r.kind==='reed'&&r.player){
        const end=r.dir>0?r.x+r.w:r.x
        g.sound('slash',end,.44,1.52)
        g.burst(end,r.y+r.h*.5,r.color,5,58,'petal',r.dir>0?0:Math.PI,1.67,54,1.45,.32)
      }
      if(r.kind==='hymn')g.burst(r.x+r.w*.5,r.y+r.h*.5,r.color,4,124,'note',-1.57,TAU,-16,1.92,.38,true)
      if(r.player){
        const form=r.owner==='form'
        if(form)answerForm(g,r)
        for(const m of g.mobs)if(!m.dead&&formHit(m,r)){
          const ok=hurtMob(g,m,r.dmg,form?r.dir:sign(m.x-p.x),'art')
          if(ok&&r.kind==='hymn')g.mend(2)
        }
        if(!form)touchObjects(g,r,new Set(),true)
        r.triggered=true
      }
    }
    if(!r.player&&!r.triggered){
      const defense=p.parry>0&&r.parryable?box(p.x-18,p.y-42,36,46):core(p)
      if(hit(defense,r)){
        const m=g.mobs.find(m=>m.id===r.owner)
        if(hurtHero(g,r.dmg,m?.x??(r.x+r.w*.5),r.y,r.owner,r.parryable,undefined,false,r.origin))r.triggered=true
      }
      // Telegraph effects are emitted just once even if the hit window lingers.
      if(r.kind==='fire'||r.kind==='pillar'||r.kind==='eruption'||r.kind==='light'||r.kind==='smash'||r.kind==='slashbeam'||r.kind==='ice'||r.kind==='black'){
        r.kind+='!'
      }
    }
  }
}

