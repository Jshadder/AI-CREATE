import {casting,releasePoint} from './casting.ts'
import {altitude,velocity} from './flight.ts'
import type { Game } from './game.ts'
import type { Mob, MobDef, MinionKind, Shot, Species, Body } from './model.ts'
import { W, H, sign, box, hit, clamp, approach, lerp, TAU, sq, sat, rnd, seed } from './math.ts'
import { monsters, isBoss, enemyMod, zones } from './catalog.ts'
import { makeBody, standing, move, gravityGround, core, hull, wallAhead, floorAt } from './physics.ts'
import { danger, fireShot, hurtHero, hurtMob } from './combat.ts'
import { bossAI } from './boss.ts'

// Keep gait separate from combat time and the campaign RNG. Multiplying
// absolute age by current speed causes frame jumps during acceleration.
function rngStride(id:string){return (Math.abs(seed(id))%233)*4/233}
export function spawnMob(g:Game,a:MobDef):Mob {
  const def=monsters[a.kind],boss=isBoss(a.kind)
  const tier=zones[g.room.zone].tier
  const base=makeBody(a.x,a.y,def.width,def.height)
  const ng=Math.min(g.s.plus,5)
  const hp=Math.round(def.hp*(a.veteran?1.95:1)*enemyMod(g.s)*(1+ng*.35)*(boss?1:1+.072*tier))
  const dm=Math.round(def.dmg*(a.veteran?1.23:1)*(boss?1:1+.024*tier))
  const rng=rnd(seed(a.id))
  const m:Mob={...base,id:a.id,spawn:a,kind:a.kind,boss,hp,maxHP:hp,pow:dm,resist:0,
    state:boss?'sleep':'idle',time:0,cycle:0,age:rng()*4,act:0,phase:1,next:0,anim:'idle',stride:rngStride(a.id),flash:0,stun:0,freeze:0,push:0,
    cooldown:.25+rng()*.42,contact:0,blink:0,home:{x:a.x,y:a.y},aim:{x:a.x,y:a.y},origin:{x:a.x,y:a.y},
    tx:0,ty:0,num:0,fired:0,seen:false,dead:false,dying:0,armor:0,glow:0,safe:0,
    lastParry:0,hitCount:0,stagger:0,curse:0,poison:0,dot:0
  }
  m.face=a.dir||sign(g.p.x-a.x)
  if(!def.fly)standing(m,g.list)
  return m
}
export function state(m:Mob,to:string,animation:string,duration=0){
  m.state=to;m.anim=animation;m.time=0;m.next=duration;m.fired=0;m.origin.x=m.x;m.origin.y=m.y
}
export function recover(m:Mob,length=.45,anim='idle'){
  state(m,'recover',anim,length);m.armor=0;m.glow=0;m.vx=m.vy=0;m.contact=0
}
export function signal(g:Game,m:Mob,seconds:number,anim='wind',armor=0,unblockable=false) {
  state(m,'wind',anim,seconds)
  m.vx=m.vy=0;m.aim.x=g.p.x;m.aim.y=g.p.y-17;m.armor=armor;m.contact=0;m.glow=unblockable?2:1
  g.sound(unblockable?'warnRed':'warn',m.x,m.boss?.71:.37,m.boss?.79:1.23)
}
export function enemyShot(g:Game,m:Mob,tx:number,ty:number,speed:number,kind='orb',props:Partial<Shot>={},mx=m.x+m.face*m.w*.29,my=m.y-m.h*.55) {
  const c=monsters[m.kind].color
  return fireShot(g,mx,my,tx,ty,speed,m.pow,kind,false,c,{owner:m.id,...props})
}
export function arc(g:Game,m:Mob,n:number,a:number,span:number,speed:number,kind:string,props:Partial<Shot>={},x=m.x,y=m.y-m.h*.55){
  const cast=m.boss?casting(m,kind):undefined
  if(cast){
    // Radial fans retain their absolute rotation. Aimed salvos keep
    // their original angular offset from the locked target.
    const aimed=span<Math.PI
    const offset=a-Math.atan2(m.aim.y-(m.y-m.h*.5),m.aim.x-m.x)
    const p=releasePoint(m,cast)
    x=p.x;y=p.y
    if(aimed)a=Math.atan2(m.aim.y-y,m.aim.x-x)+offset
  }
  for(let i=0;i<n;i++){
    const t=n===1?a:a+span*(i/(n-1)-.5)
    const q=enemyShot(g,m,x+Math.cos(t)*100,y+Math.sin(t)*100,speed,kind,props,x,y)
    // One cue per release. Delayed waves should neither stack on the
    // initial shot nor be audible after a phase change clears the volley.
    if(q.delay>0)q.volley=i===0
  }
  if((props.delay??0)<=0)g.sound(cast?.voice||(m.kind==='quill'||m.kind==='chorus'||m.kind==='lionfish'?'shoot.'+m.kind:'shoot'),x,.54)
}
export function closeHit(g:Game,m:Mob,reach:number,h:number,yOffset=0,delay=0,duration=.122,parryable=true,name='slash',scale=1){
  const left=m.face>0?m.x-7:m.x-reach
  const color=parryable?monsters[m.kind].color:'#ff5b60'
  const r=danger(g,left,m.y-h-yOffset,reach+7,h,m.pow*scale,name,m.id,delay,duration,color,parryable,false,m.face)
  g.sound(m.boss?'bossSlash':m.kind==='pike'||m.kind==='shell'||m.kind==='sentry'||m.kind==='shade'||m.kind==='lamplighter'?'slash.'+m.kind:'slash',m.x,m.boss?.94:.64)
  return r
}
const strikeRange:Record<MinionKind,number>={
  crab:45,moth:144,pike:84,wisp:229,shell:73,harpy:182,pod:216,hound:123,gunner:232,blade:157,jelly:109,eel:196,
  mimic:86,quill:244,gargoyle:167,sentry:99,shade:138,chorus:261,pierrot:139,reel:187,raptor:199,lancer:152,ceramic:101,lionfish:163,coil:235,dart:161,lamplighter:75
}
const warning:Record<MinionKind,number>={
  crab:.48,moth:.44,pike:.465,wisp:.55,shell:.56,harpy:.396,pod:.66,hound:.46,gunner:.66,blade:.42,jelly:.65,eel:.435,
  mimic:.5,quill:.52,gargoyle:.57,sentry:.48,shade:.37,chorus:.66,pierrot:.472,reel:.71,raptor:.486,lancer:.574,ceramic:.584,lionfish:.553,coil:.645,dart:.497,lamplighter:.591
}
const ranged=new Set<Species>(['quill','chorus','pod','gunner','wisp','jelly','reel','coil','lionfish'])
function stalk(g:Game,m:Mob,dt:number,kind:MinionKind) {
  const player=g.p
  const def=monsters[kind]
  const dx=player.x-m.x,dy=player.y-player.h*.46-(m.y-m.h*.48)
  const hx=Math.abs(dx)
  const leash=m.spawn.leash??104
  const inArea=Math.abs(player.x-m.home.x)<leash+126&&Math.abs(player.y-m.home.y)<(def.fly?171:119)
  const aggro=inArea&&hx<261&&Math.abs(dy)<159
  if(kind==='mimic'&&!m.hitCount&&hx>68){
    m.anim='idle';m.vx=0;return
  }
  const canHit=kind==='pierrot'&&Math.abs(player.y-m.y)<87||def.fly||kind==='pod'||kind==='gunner'||Math.abs(player.y-m.y)<49
  const around=def.fly?Math.hypot(dx,dy*.68):hx
  if(aggro&&m.cooldown<=0&&canHit&&around<strikeRange[kind]&&!wallAhead(m,g.list,sign(dx),hx)&&g.time>.25) {
    m.face=sign(dx)
    const armored=kind==='shell'||kind==='gargoyle'||kind==='sentry'||kind==='mimic'||kind==='shade'||kind==='lancer'||kind==='ceramic'
    signal(g,m,warning[kind]*(g.s.mode==='abyss'?.83:g.s.mode==='story'?1.14:1),'wind',armored?1:0,kind==='blade'||kind==='reel'||kind==='coil'||kind==='jelly'||kind==='sentry'&&m.cycle%2===1)
    if(kind==='reel'){
      const floor=floorAt(g.list,m.x,m.y,215,5)
      const y=floor?floor.y:g.room.h-42
      m.ty=y
      danger(g,m.x-9,m.y,18,Math.max(6,y-m.y+3),m.pow,'thread',m.id,m.next,.21,'#ff82dc',false)
    }
    if(kind==='jelly')g.ring(m.x,m.y-18,'#ff87b4',63,.61,4)
    return
  }
  if(def.fly){
    const sx=m.home.x,sy=m.home.y
    const breathe=Math.sin(m.age*2.71)
    if(aggro)m.face=sign(dx)
    const offset=kind==='reel'?0:ranged.has(kind)&&kind!=='jelly'?Math.max(90,strikeRange[kind]*.6):kind==='jelly'?15:77
    let tx=aggro?clamp(player.x-m.face*offset,sx-leash,sx+leash):sx+Math.sin(m.age*1.4)*leash*.4
    let ty=aggro?clamp(player.y-(kind==='jelly'?51:89),sy-54,sy+47):sy
    if(!aggro&&Math.abs(tx-m.x)>4)m.face=sign(tx-m.x)
    if(kind==='blade'){ty=sy;tx=aggro?clamp(player.x,sx-leash,sx+leash):tx}
    if(kind==='gargoyle'&&!aggro)ty=sy+9
    const speed=def.speed*(aggro?1:.56)
    m.vx=approach(m.vx,clamp((tx-m.x)*2,-speed,speed),dt*249)
    m.vy=clamp((ty+breathe*9-m.y)*3.8,-88,88)
    m.anim='fly'
  }else if(def.speed){
    let dir=sign(dx)
    if(aggro)m.face=dir
    else dir=m.face
    if(kind==='gunner'&&aggro){
      if(hx<85)dir*=-1
      else if(hx<168){m.vx=0;m.anim='idle';return}
    }
    const edge=m.floor&&!floorAt(g.list,m.x+dir*(m.w*.5+6),m.y,5,1)
    if(aggro&&(edge||m.x>=m.home.x+leash&&dir===1||m.x<=m.home.x-leash&&dir===-1)){
      m.vx=0;m.anim='idle';return
    }
    if(!aggro&&(edge||m.x<m.home.x-leash&&dir<0||m.x>m.home.x+leash&&dir>0||wallAhead(m,g.list,dir,m.w/2+4))){
      m.face=-dir;dir=m.face
    }
    m.vx=approach(m.vx,dir*def.speed*(aggro?1.05:.62),dt*269)
    if(aggro&&hx<19)m.vx=0
    m.anim=Math.abs(m.vx)>2?'walk':'idle'
  } else m.anim='idle'
}
function startAttack(g:Game,m:Mob,k:MinionKind){
  const x=m.x+m.face*m.w*.38,y=m.y-m.h*.57
  const a=Math.atan2(m.aim.y-y,m.aim.x-x)
  const startled=m.cycle++%2
  state(m,'attack','attack',.247);m.glow=0;m.armor=Math.max(m.armor,1)
  switch(k){
    case 'crab':case 'hound':case 'mimic': {
      const speed=k==='crab'?121:k==='hound'?223:163
      m.vy=k==='hound'?-173:-131;m.vx=m.face*speed
      m.contact=1;m.next=k==='hound'?.358:.286
      g.sound(k==='crab'?'lunge.scuttle':k==='hound'?'lunge.hound':'lunge.chest',m.x,.65,k==='crab'?1.21:.91)
      break
    }
    case 'pierrot':{
      // The deep bow winds up one hopping stab. The dagger is parryable.
      const length=.431
      m.vy=-271;m.vx=clamp((m.aim.x-m.x)/length,-317,317)
      m.contact=1;m.next=.49
      g.sound('jump.pierrot',m.x,.53,1.29);break
    }
    case 'reel':
      m.next=.32
      g.sound('sew.reel',m.x,.74,.79)
      for(const d of [-1,1])enemyShot(g,m,m.x+d*99,m.ty-8,134,'spool',{delay:.086,radius:7,life:1.19},m.x,m.ty-8)
      break
    case 'ceramic':
      m.next=.61;m.vx=m.face*153
      closeHit(g,m,107,29,8,.034,.128,true,'duel')
      g.sound('lunge.ceramic',m.x,.67,.83)
      break
    case 'lionfish':
      m.next=.41;m.vx=-m.face*78;m.vy=-14
      arc(g,m,5,a,1.31,176,'feather',{radius:5.6})
      break
    case 'coil':
      m.next=.656
      for(let i=-1;i<=1;i++){
        const x=clamp(m.aim.x+i*56,23,g.room.w-23),y=clamp(m.aim.y,23,g.room.h-26)
        danger(g,x-19,y-22,38,42,m.pow,'inkdrop',m.id,.33+Math.abs(i)*.195,.21,'#db8aff')
        g.particle('glyph',x,y,'#df9bff',16,.36+Math.abs(i)*.19,0,0,0,0,0,0,3)
      }
      g.sound('bell.coil',m.x,.69,.69)
      break
    case 'lancer':
      m.next=.462;m.vx=m.face*338;m.contact=1
      closeHit(g,m,82,27,9,.091,.15,true,'duel')
      g.sound('lunge.lancer',m.x,.82,.76);break
    case 'lamplighter':
      m.next=.83
      closeHit(g,m,69,22,8,0,.137,true,'duel')
      // Store the impact point of the crook. Only a missed or unguarded
      // thrust can spill the wax. The second cue is its own floor outline.
      m.tx=clamp(m.aim.x,m.x-65,m.x+65)
      m.ty=m.y
      break
    case 'pike':
      m.vx=m.face*135;closeHit(g,m,77,22,10);m.next=.19;break
    case 'sentry':
      if(startled){closeHit(g,m,84,48,0,.01,.18,false,'arc',1.21);m.vx=m.face*122}
      else{closeHit(g,m,73,46);m.vx=m.face*65;m.next=.36}
      break
    case 'shade':
      m.vx=m.face*350;m.contact=1;m.next=.26
      closeHit(g,m,83,39,0,.085,.109)
      g.sound('phase',m.x,.69);break
    case 'shell':m.vx=m.face*201;m.contact=1;closeHit(g,m,45,35,0,.055,.192);m.next=.325;break
    case 'quill':arc(g,m,3,a,.6,134,'page',{radius:5});break
    case 'chorus':arc(g,m,5,a,1.15,126,'chord',{wave:27});break
    case 'pod':{
      const duration=.91
      const q=enemyShot(g,m,m.aim.x,m.aim.y,1,'seed',{radius:6,gravity:430},x,y)
      q.vx=(m.aim.x-x)/duration;q.vy=(m.aim.y-y)/duration-430*duration/2
      g.sound('shoot.pod',m.x,.61,.91);break
    }
    case 'gunner':
      enemyShot(g,m,m.aim.x,m.aim.y,198,'cannon',{radius:6})
      enemyShot(g,m,m.aim.x,m.aim.y-21,183,'cannon',{radius:6,delay:.24,volley:true})
      g.sound('gun',m.x);g.burst(x,y,'#ffd680',8,124,'streak',m.face>0?0:Math.PI,.95);m.next=.396;break
    case 'jelly':
      danger(g,m.x-52,m.y-66,104,105,m.pow,'shock',m.id,0,.22,'#ffa9ef')
      g.ring(m.x,m.y-14,'#ffd4ff',59,.3)
      g.sound('electric.jelly',m.x,.9);break
    case 'wisp':enemyShot(g,m,m.aim.x,m.aim.y,127,'ember',{homing:.75,radius:6});g.sound('shoot.vigil',x,.62);break
    case 'dart':case 'moth':case 'harpy':case 'gargoyle':case 'eel':case 'raptor':case 'blade':{
      const v=velocity(m)
      m.vx=v.vx;m.vy=v.vy;m.next=v.time
      m.contact=k==='blade'?2:1
      const cue=k==='gargoyle'?'heavy.gargoyle':k==='blade'?'slash.wheel':
        k==='moth'||k==='harpy'||k==='eel'||k==='raptor'||k==='dart'?'flap.'+k:'flap'
      g.sound(cue,m.x,.57,k==='eel'&&m.cycle%2===0?1.178:1)
      break
    }
  }
}
function enemyAI(g:Game,m:Mob,dt:number){
  const k=m.kind as MinionKind
  const def=monsters[k]
  if(m.state==='idle')stalk(g,m,dt,k)
  else if(m.state==='wind'){
    if(k==='hound'&&m.time>=m.next-.223&&m.time<m.next-.063){
      const beat=Math.floor((m.time-m.next+.223)*20)
      if(beat>=m.fired){
        m.fired=beat+1
        const dx=m.face
        g.particle('streak',m.x+dx*(beat%2?9:-8),m.y-2,'#ffbf5d',2.4,.142,
          -dx*(60+beat*18),-41-beat*6,477,.71,0,0,0,true)
        if(beat===0)g.sound('step.hound',m.x,.39,.74)
      }
    }
    if(m.time>=m.next)startAttack(g,m,k)
  }else if(m.state==='attack'){
    if(k==='lamplighter'&&m.time>=.162&&!m.fired){
      m.fired=1
      danger(g,m.tx-17,m.ty-72,34,73,m.pow*.93,'fire',m.id,.524,.175,'#ff7435')
      g.sound('relight',m.tx,.54,.75)
      g.burst(m.tx,m.ty-3,'#ffbf61',6,65,'ember',-1.57,1.44,227,1.44,.41)
    }
    if(k==='ceramic'&&m.time>.23&&!m.fired){
      m.fired=1;m.vx=0
      closeHit(g,m,69,48,0,.124,.139,true,'arc')
    }
    if(k==='lancer'&&m.time>.318&&!m.fired){
      m.fired=1;m.vx=26*m.face;m.contact=0
      enemyShot(g,m,m.x+200*m.face,m.y-27,176,'feather',{radius:6},m.x,m.y-27)
      g.sound('wind',m.x,.63,1.26)
    }
    if(k==='pierrot'&&m.time>.34&&!m.fired){
      m.fired=1;closeHit(g,m,38,51,0,0,.124,true,'arc')
    }
    if(m.time>=m.next){
      if(k==='dart'&&m.contact){
        const x=m.origin.x,y=m.origin.y-m.h/2
        // A clean miss leaves a folded message at takeoff. A body hit
        // consumes contact. A parry bypasses the release state entirely.
        enemyShot(g,m,m.aim.x,m.aim.y,158,'page',{radius:6,delay:.156,life:1.39,volley:true},x,y)
        g.burst(x,y,'#ffd897',6,45,'petal',-.9,3.2,98,1.6,.38)
      }
      if(k==='raptor'&&m.cycle%2===1){
        m.contact=0
        m.face=sign(m.home.x-m.x)
        signal(g,m,.388,'wind')
        m.aim.x=m.home.x;m.aim.y=m.home.y-m.h*.5
      }else if(k==='sentry'&&m.cycle%2===1){
        m.face=sign(g.p.x-m.x);signal(g,m,.342,'wind',1,true)
      }else if(k==='eel'&&m.cycle%2===1){
        m.face=sign(g.p.x-m.x);signal(g,m,.305,'wind',0)
      }else {
        recover(m,k==='mimic'?.865:k==='gunner'?.79:k==='gargoyle'?.676:.436,'recover')
        m.cooldown=(def.fly?1.44:1.129)+g.random()*.22
      }
    }else if(!def.fly&&(k==='pike'||k==='sentry'||k==='shell')){
      m.vx=approach(m.vx,0,340*dt)
    }
  }else if(m.state==='recover'){
    if(def.fly){
      const y=m.home.y
      m.vx=clamp((m.home.x-m.x)*.81,-71,71);m.vy=clamp((y-m.y)*2,-119,119)
    } else m.vx=0
    if(m.time>=m.next){m.armor=0;state(m,'idle',def.fly?'fly':'idle')}
  }
}
export function moveMob(g:Game,m:Mob,dt:number){
  const d=monsters[m.kind]
  const old=m.vx
  m.vx+=m.push
  if(d.fly){
    m.x+=m.vx*dt;m.y+=m.vy*dt
    m.y=altitude(g,m,m.x,m.y)
  }else {
    if(!m.boss&&m.grounded&&m.vx&&!floorAt(g.list,m.x+sign(m.vx)*(m.w*.45+3),m.y,5,2)&&m.vy>=0){
      m.vx=0;m.push=0
    }
    const r=gravityGround(m,g.list,dt)
    if(r.wall){m.vx=0;m.push=0}
    if(m.y>g.room.h+20){
      m.x=m.home.x;m.y=m.home.y;m.vx=m.vy=0;standing(m,g.list)
      recover(m)
    }
  }
  m.vx=old;m.push=approach(m.push,0,dt*693)
  const gap=m.boss?24:10
  m.x=clamp(m.x,m.w*.5+gap,g.room.w-m.w*.5-gap)
}
export function simulateMobs(g:Game,dt:number){
  const p=g.p
  for (const m of g.mobs){
    if(m.dead||m.boss&&!g.fight)continue
    const near=Math.abs(p.x-m.x)<W*.72&&Math.abs(p.y-m.y)<H*.87
    if(!near&&!m.boss&&!m.poison&&!m.seen)continue
    if(near&&!m.seen){m.seen=true;g.s.known[m.kind]=true}
    if(!near&&!m.boss&&!m.poison&&m.state==='idle'&&Math.abs(p.x-m.x)>W*1.22)continue
    m.age+=dt
    m.flash=Math.max(0,m.flash-dt);m.stun=Math.max(0,m.stun-dt)
    m.safe=Math.max(0,m.safe-dt);m.cooldown=Math.max(0,m.cooldown-dt)
    if(m.stagger<1)m.stagger=Math.max(0,m.stagger-dt*.019)
    if(m.poison>0){
      m.poison-=dt;m.dot-=dt
      if(m.dot<=0){
        m.dot=.5
        hurtMob(g,m,Math.round(4+g.s.level*.42),p.face,'poison')
        g.burst(m.x,m.y-m.h*.7,'#bff965',4,37,'bubble',-Math.PI/2,2,-59,2,.35)
        if(m.dead)continue
      }
    }
    if(m.effigy){
      m.anim=m.stun>0?'hurt':'idle'
      if(!m.stun){m.state='idle';m.face=sign(p.x-m.x)}
      m.contact=m.push=m.vx=m.vy=0
      continue
    }
    if(m.stun<=0){
      // Wind-up circles and world-space warnings must arrive on the same tick.
      m.time+=dt*(g.s.mode==='abyss'&&m.boss&&m.state==='idle'?1.095:1)
      if (m.boss)bossAI(g,m,dt)
      else enemyAI(g,m,dt)
    }else{
      m.anim='hurt';m.vx=0;m.contact=0;m.glow=0
      if(monsters[m.kind].fly)m.vy=0
    }
    const oldX=m.x
    moveMob(g,m,dt)
    if(m.anim==='walk'||m.anim==='step'){
      const stride=m.kind==='hound'?27:m.boss?34:21
      const before=m.stride
      m.stride=(m.stride+4*Math.abs(m.x-oldX)/stride)%4
      if(near&&m.grounded&&m.anim==='walk'&&Math.floor(m.stride/2)!==Math.floor(before/2)){
        const volume=sat(1-Math.abs(m.x-p.x)/282)
        const pitch=m.stride>=2?.96:1.06
        if(m.kind==='warden')g.sound('step.warden',m.x,.42*volume,pitch*.81)
        else if(m.kind==='hound')g.sound('step.hound',m.x,.25*volume,pitch)
        else if(m.kind==='pike'||m.kind==='gunner'||m.kind==='shell'||m.kind==='sentry')g.sound('step.iron',m.x,.245*volume,pitch)
      }
    }
    if(m.dead||m.stun>0||m.state==='sleep'||m.state==='change'||m.safe>0||m.state==='warp')continue
    if(m.contact>0&&hit(hull(m),p.parry>0?box(p.x-17,p.y-41,34,42):core(p))){
      if(hurtHero(g,m.pow,m.x,m.y,m.id,m.contact===1))m.contact=0
    } else if(!m.boss&&!m.contact&&m.state!=='wind'&&m.state!=='recover'&&m.state!=='attack'&&
       m.kind!=='wisp'&&m.kind!=='mimic'&&Math.abs(m.x-p.x)<(m.w+p.w)*.36&&hit(core(m),core(p))){
      if(!p.swing)hurtHero(g,m.pow*.68,m.x,m.y,m.id,true)
    }
  }
}

