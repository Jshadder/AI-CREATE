import {type Impression,learn} from './apprentice.ts'
import {type Working,updateArts} from './fieldarts.ts'
import {type Fourth,startKnocks,rub,fourthStep} from './fourth.ts'
import {type Duet,join,relay,resolveDuet} from './duet.ts'
import {showing,insideOut,atDoor,atCounter} from './doorstep.ts'
import {lightPaper,raisePaper,sendLantern,atWindow} from './sending.ts'
import {Lamplights,lampsStep} from './wick.ts'
import {Swordbook} from './swordbook.ts'
import {tuning,stock} from './loadout.ts'
import {challenge,sluiceStep,type LockScore} from './sluices.ts'
import {arrive,currentCell} from './pilotage.ts'
import {pilotStep,type Pilot} from './lanternfish.ts'
import {companion,companionStep,type Partner} from './companion.ts'
import {descend,curtainCall,curtain,defeat} from './coda.ts'
import {nameByRoom} from './names.ts'
import type {Lesson} from './cadence.ts'
import {talkLesson,startLesson,lessonStep} from './cadence.ts'
import type {Stitch,ThreadCut} from './weave.ts'
import {threadStep,squallStep} from './weave.ts'
import type { Frame } from './controls.ts'
import { Key, holding, tapped, empty, recoveryGroup, rememberAim } from './controls.ts'
import { DT, W, H, FLOOR, clamp, sat, sign, seed, rnd, sq, hit, box, dist2, lerp, TAU } from './math.ts'
import type { Point } from './math.ts'
import type { Save, Settings, Technique, Room, Hero, Platform, Mob, MobDef, Shot, ZoneHit, ItemDrop, ObjectDef, Command, Reward, Species, BossKind, NPC, Exit, Music, Line, Gear, Ability } from './model.ts'
import { world, rooms, coords, mapAt, ground, worldCell, isTreasure, memories as tokens, regionCells, treasures, warpRooms } from './world.ts'
import { zones, monsters, bosses, isBoss, bossReward, rewards, gear, weapons, entry, has, hpMax, mpMax, flaskHeal, flaskMax, slots, needed, MAX_LEVEL, equip, npcNames, powers } from './catalog.ts'
import { owns, gainReward, defaults, fresh } from './save.ts'
import { Effects } from './effects.ts'
import {advanceStep} from './gait.ts'
import { hero, simulateHero, settle, bindInput } from './player.ts'
import { syncLock, updatePlatforms, platforms, standing, ceiling, floorAt, touchesHazard, nearExit, hull, HERO_HEIGHT, core, RUN } from './physics.ts'
import { spawnMob, simulateMobs, state } from './foes.ts'
import { hurtHero, simulateShots } from './combat.ts'
import {recordCoda} from './finals.ts'
import {keep} from './remembrance.ts'
import {leaveSword} from './truce.ts'
import {homeward,meal,waterline,byThePier,reed,inviteReeds,afterReeds} from './vows.ts'
import { hints, talk, line, beforeFight, afterFight, memories, endings, opening } from './story.ts'

export interface Crossing {
  origin:string;destination:string; x:number;y:number; duration:number;t:number; dir:number
  phase:number; speed:number; stepTime:number; walk:boolean
  full:boolean; reason:'door'|'lift'|'warp'|'respawn'|'ferry'; done:boolean
}
export interface Notice {text:string;time:number}
export class Game extends Effects {
  s:Save
  room:Room
  p:Hero
  list:Platform[]=[]
  mobs:Mob[]=[]
  shots:Shot[]=[]
  zones:ZoneHit[]=[]
  drops:ItemDrop[]=[]
  pulses:Record<string,number>={}
  broken=new Set<string>()
  random:()=>number
  time=0
  animTime=0
  relitAt=-50
  remedyAt=-50
  remedy:'flask'|'lamp'|'level'|'touch'='touch'
  sequence=0
  fight=false
  boss:Mob|null=null
  victory=0
  dead=0
  fightTime=0
  hitsTaken=0
  bossArrival=0
  commands:Command[]=[]
  dirty=false
  writeIn=0
  savedAt=-1
  version=0
  newArea=0
  roomTitle=0
  calls:Record<string,number>={}
  callout:Notice={text:'',time:0}
  tip:Notice={text:'',time:0}
  info:Notice={text:'',time:0}
  useBuffer=0
  swapBuffer=0
  swapTimer=0
  rhythmOpen=0
  rhythmEnd=0
  rhythmNext=0
  timely=false
  fourth?:Fourth
  lockScore:LockScore|null=null
  lockMisses=0
  lamps=new Lamplights()
  swordbook?:Swordbook
  duo?:Duet
  partner:Partner|null=null
  pilot:Pilot|null=null
  lesson:Lesson|null=null
  activeHint=''
  tipFor=''
  hintComplete(k?:string){
    const f=this.s.flags
    switch(k){
      case 'skill':return this.s.seen.form||f.drift||f.twin||f.safeHarbor
      case 'move':case 'leap':case 'swing':return f.drift||f.twin||f.safeHarbor
      case 'reply':return f.holdEast
      case 'highReply':return f.holdWest
      case 'windowLamp':return f.wick
      case 'lightFlame':return this.room.id==='vellum'?f.paperFlame:f.waterFlame
      case 'wick':return this.s.seen.firstWick
      case 'chainWick':return this.s.seen.linkWick
      case 'plunge':return f.castFloor
      case 'plungeGate':return f.plunge||f.windlassFloor
      case 'bell':return f.binding
      case 'silver':return this.room.id==='east'?f.eastBell:f.westBell
      case 'chime':return f.belfrySeal
      case 'rush':return this.room.id==='cascade'?f.westPlug:f.chan1
      case 'kiln':return f.hotValve&&f.coldValve
      case 'height':return f.wing||f.thread||f.sentLamp
      case 'rest':return f['rest.lantern']||f.sentLamp
      case 'drop':return f.sentLamp
      case 'doubleGate':return f.wing
      case 'ringGate':return f.thread||f.sentLamp
      case 'smith':return f.bought
      case 'sewing':case 'backstage':return f.trace
      case 'pin':case 'pair':return !f.trace
    }
    return false
  }
  focus:ObjectDef|null=null
  focusAt=0
  travel:Crossing|null=null
  castLights:Record<string,number>={}
  introTime=0
  exitCool=0
  hurtWait=0
  respawnTimer=0
  rewindPoint={x:0,y:0}
  lastDrop=0
  onSave:(s:Save)=>boolean=()=>true
  recentKills=new Map<string,number>()
  roomStart:Point
  lastRoom=''
  fLast:Frame=empty
  pendingPress=0
  pendingRelease=0
  pendingAim=0
  runeTimer=0
  trace:Stitch|null=null
  cut:ThreadCut|null=null
  needleBuffer=0
  needleCool=0
  jet=0
  windCool=0
  notices:Impression[]=[]
  works:Working[]=[]
  windShield=0
  windInterval=0
  shear=0
  shearSign=1
  onStep?: (g:Game)=>void
  lastStrike?:Technique
  lastParryable=false
  onInjury?:(parryable:boolean)=>void
  constructor(save:Save=fresh(),settings:Settings=defaults()){
    super(settings)
    this.s=save;this.room=world[save.current]||world.breakwater
    this.random=rnd(save.seed^seed(this.room.id))
    let start=save.start
    if(!this.validPoint(this.room,start)){start=this.fallback(this.room);this.s.start=start}
    if(!world[save.rest]||!this.validPoint(world[save.rest],save.restPoint)){save.rest='breakwater';save.restPoint={x:93,y:FLOOR}}
    this.p=hero(start.x,start.y,save)
    this.roomStart=start
    this.enter(this.room.id,start.x,start.y,start.x>this.room.w*.63?-1:1,true)
  }
  validPoint(r:Room,v:Point){return !!v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>0&&v.x<r.w&&v.y>0&&v.y<r.h}
  fallback(r:Room){
    const lamp=r.objects.find(o=>o.kind==='rest'||o.kind==='save')
    if(lamp)return {x:lamp.x,y:lamp.y}
    const safe=r.surfaces.find(p=>p.kind==='floor')||r.surfaces[0]
    return {x:safe.x+Math.min(75,safe.w/2),y:safe.y}
  }
  enter(id:string,x:number,y:number,face=1,initial=false){
    const orig=this.room
    this.lastRoom=orig.id
    this.room=world[id]
    const r=this.room,s=this.s,p=this.p
    this.time=0;this.lastStrike=undefined;this.remedyAt=-50;this.clearEffects()
    this.rhythmOpen=this.rhythmEnd=this.rhythmNext=0
    this.timely=false;this.lesson=null
    this.trace=this.cut=null;this.needleCool=this.needleBuffer=this.windShield=this.windInterval=this.windCool=this.jet=this.shear=0
    this.sequence=0;this.fight=false;this.victory=this.dead=0;this.fightTime=0;this.bossArrival=0
    this.works.length=this.notices.length=0
    this.shots.length=this.zones.length=this.drops.length=0;this.broken.clear()
    this.pulses={};this.castLights={};this.respawnTimer=0
    this.calls={};this.info.time=this.tip.time=this.callout.time=0
    this.focus=null;this.activeHint='';this.useBuffer=this.swapBuffer=this.swapTimer=0
    this.list=platforms(r,s)
    x=clamp(x,12,r.w-12)
    settle(p,x,y);p.face=face||1
    if (p.hp<=0)this.restore()
    standing(p,this.list)
    this.roomStart={x,y}
    this.exitCool=.174
    this.camera.snap(p,r)
    this.mobs=r.spawns.filter(m=>{
      if(isBoss(m.kind))return !s.flags[m.kind]
      if(s.flags['elite.'+m.id])return false
      return !this.recentKills.has(m.id)||s.seconds-this.recentKills.get(m.id)!>15
    }).map(a=>spawnMob(this,a))
    this.boss=this.mobs.find(m=>m.boss)||null
    this.roomTitle=r.boss&&this.boss?0:2.1
    if(initial||orig.zone!==r.zone||!s.seen['zone.'+r.zone]){
      this.newArea=3.18;this.roomTitle=0;s.seen['zone.'+r.zone]=true
    }else this.newArea=0
    s.seen[id]=true;s.current=id;s.start={x,y}
    if(id==='breakwater'&&!s.flags.drift&&!s.flags.twin){s.flags.oath=true;keep(s,'first')}
    this.pilot=null
    this.swordbook=undefined
    this.lamps=new Lamplights()
    this.duo=join(this,r)
    this.partner=companion(this)
    this.fourth=undefined
    this.lockScore=null;this.lockMisses=0
    this.reveal()
    this.version++;this.requestSave(.21)
    if(this.boss) {
      this.bossArrival=.34
      s.known[this.boss.kind]=true
    }
    if(!s.flags.opened&&id==='breakwater')this.introTime=.12
    this.onStep?.(this)
  }
  queue(c:Command){this.commands.push(c)}
  advice(text:string,life=1.3){
    if(text&&this.settings.hint){
      if(this.info.text!==text && this.info.time>.74)return
      this.info={text,time:life}
    }
  }
  reveal(){
    const s=this.s,cell=currentCell(this)
    if(!s.map[cell]){s.map[cell]=true;this.dirty=true;this.version++}
    if(s.bearing)arrive(this,cell)
  }
  requestSave(delay=.3){this.dirty=true;this.writeIn=this.writeIn>0?Math.min(this.writeIn,delay):delay}
  commit(show=false){
    const p=this.p,s=this.s
    s.savedHP=clamp(p.hp,1,hpMax(s));s.savedMP=clamp(p.mp,0,mpMax(s));s.savedVials=clamp(p.vials,0,flaskMax(s))
    if(this.dead>0||p.hp<=0){s.current=s.rest;s.start={...s.restPoint};s.savedHP=hpMax(s);s.savedMP=mpMax(s);s.savedVials=flaskMax(s)}
    this.dirty=false;this.writeIn=0;this.savedAt=s.seconds
    const ok=this.onSave(s)
    if(ok&&show)this.saveFlash=1.17
    if(!ok&&show)this.toast('浏览器未允许存档','可在暂停页导出进度。','',3.5)
    return ok
  }
  visible(o:ObjectDef){
    if(o.hidden&&!owns(this.s,o.hidden))return false
    if(o.kind==='lanternpost'&&o.style==='wings')return !this.s.flags.lampholder
    if(o.kind==='lift'&&o.style==='mirror'&&this.boss)return false
    if(o.kind==='friend'&&o.style==='glass')return !this.fourth
    if(o.kind==='friend'&&o.style==='door')return true
    if(o.kind==='friend'&&o.style==='reed')return !!this.s.flags.safeHarbor
    if(o.kind==='friend')return this.partner?.mode===o.style
    if(o.kind==='envelope')return !this.s.flags[o.style==='reply'?'replyLetter':'inviteLetter']
    if(o.kind==='portal'||o.kind==='end')return owns(this.s,o.require)
    if(o.kind==='relic'&&this.s.flags[o.id])return false
    return !this.broken.has(o.id)
  }
  nearest(x:number,y:number,range:number,dir=0) {
    let m:Mob|undefined
    let d=range*range
    for(const b of this.mobs){
      const dx=b.x-x
      if(b.dead||dir&&dx*dir< -5||b.state==='sleep'&&b.boss)continue
      const dd=dx*dx+sq(b.y-b.h*.55-y)
      if(dd<d){d=dd;m=b}
    }
    return m
  }
  battleCue(){
    const b=this.boss
    // A rematch goes straight into combat. Starting the area theme for the
    // few frames before the barrier closes can interrupt the very first beat.
    return !!b&&(this.fight||this.bossArrival>0&&!!this.s.seen['boss.'+b.kind])
  }
  music():Music {
    if(this.battleCue())return battleTheme(this.boss!.kind)
    if(this.room.id==='mirror'||this.room.id==='tideglass'||this.room.id==='quayside')return 'promise'
    if(this.partner?.mode==='meal'||this.room.id==='breakwater'&&this.partner?.mode==='shore')return 'promise'
    if(this.s.flags.eclipse&&this.room.zone==='deep')return 'dawn'
    return this.room.tune||this.room.zone
  }
  mend(amount:number,kind:Game['remedy']='touch',announce=true){
    const p=this.p, value=clamp(amount,0,Math.max(0,hpMax(this.s)-p.hp))
    if(!value)return 0
    p.hp+=value
    if(this.animTime-this.remedyAt>.56||kind!=='touch'||this.remedy==='touch'){
      this.remedyAt=this.animTime
      this.remedy=kind
    }
    if(announce)this.gainNumber(p.x,p.y-(p.swim?26:56),value,'hp',kind!=='touch')
    return value
  }
  useFlask(){
    const p=this.p
    if(p.vials<1)return false
    const healed=this.mend(flaskHeal(this.s),'flask')
    if(!healed)return false
    p.vials--
    this.sound('heal',p.x,.89)
    this.burst(p.x,p.y-(p.swim?7:17),'#b6ffeb',11,61,p.swim?'bubble':'glint',-Math.PI/2,3.4,-41,2.14,.58)
    this.vibrate(.22,59)
    this.requestSave(.41)
    return true
  }
  restore(){this.p.hp=hpMax(this.s);this.p.mp=mpMax(this.s);this.p.vials=flaskMax(this.s)}
  healAt(o:ObjectDef,force=false){
    const s=this.s
    const known=s.flags[o.id]
    if(!force)this.mend(hpMax(s),'lamp')
    this.restore()
    if(!known)this.version++
    s.flags[o.id]=true;s.rest=this.room.id;s.restPoint={x:o.x,y:o.y};s.current=s.rest;s.start={...s.restPoint}
    this.p.inv=Math.max(.36,this.p.inv)
    if(!force) {
      this.castLights[o.id]=1.26
      this.sound('save',o.x);this.flash('#b0fff4',.215,.72);this.vibrate(.34,86,'chime')
      this.burst(o.x,o.y-39,'#c7fff1',20,93,'glint',-Math.PI/2,TAU,-55,2,.72)
      this.ring(o.x,o.y-32,'#c5fff5',80,.812)
      if(known&&o.kind==='rest'&&this.unlocked().length>1){this.queue({type:'travel'})}
      else this.toast('灯火已记住你',o.kind==='rest'&&!known&&this.unlocked().length===1?'已补满。点亮第二座灯台后可以传送。':'生命、共鸣与药瓶已补满。','beacon',2.52,'#b2efdc')
    }
    this.commit(!force)
  }
  unlocked(){return warpRooms.filter(r=>this.s.flags['rest.'+r.id])}
  warp(id:string){
    const o=world[id]?.objects.find(o=>o.kind==='rest')
    if(!o||!this.s.flags[o.id])return false
    this.restore();this.cross(id,o.x,o.y,1,'warp')
    return true
  }
  rewind(which:'rest'|'retry'='rest'){
    const retry=which==='retry'
    const id=retry?this.room.id:this.s.rest
    const point=retry?this.roomStart:this.s.restPoint
    this.restore();this.dead=0;this.timeStop=0;this.fight=false
    this.cross(id,point.x,point.y,point.x>world[id].w/2?-1:1,'respawn')
  }
  cross(destination:string,x:number,y:number,dir:number,reason:Crossing['reason']='door'){
    if(this.travel||!world[destination])return
    const full=reason!=='door'
    const doorTicks=this.room.zone===world[destination].zone?17:19
    const duration=full?(reason==='lift'?.53:.81):doorTicks*DT
    const p=this.p
    this.travel={origin:this.room.id,destination,x,y,t:0,dir,duration,full,reason,done:false,
      phase:p.run,speed:0,stepTime:p.age,walk:p.pose==='walk'}
    // A jump or dash started on the exact tick that touches the door
    // would be cleared by settle() before its first visible frame.
    if(!full&&!this.timeStop){
      if(p.pose==='jump'&&tapped(this.fLast,'jump'))this.pendingPress|=Key.jump
      if(p.pose==='dash'&&tapped(this.fLast,'dash')){
        this.pendingPress|=Key.dash
        this.pendingAim=rememberAim(this.pendingAim,Key.dash,p.dashFace<0?Key.left:Key.right)
      }
    }
    this.focus=null
    if(full)this.sound(reason==='lift'?'elevator':'warp')
  }
  crossStep(dt:number,f:Frame){
    const t=this.travel!
    t.t+=dt
    if(!t.full){
      const axis=Math.max(0,t.dir*f.axis)
      t.speed=axis*RUN*(has(this.s,'kite')?1.14:1)
      const walk=axis<(t.walk?.69:.61)
      if(t.speed){
        t.phase=advanceStep(t.phase,walk,t.speed*dt)
        t.stepTime+=dt;t.walk=walk
      }
    }
    if(!t.done&&t.t>=t.duration*.5){
      t.done=true;const s=this.s,p=this.p
      this.enter(t.destination,t.x,t.y,t.dir)
      if(t.reason==='warp'){
        const o=this.room.objects.find(o=>o.kind==='rest')!
        this.healAt(o,true)
        this.ring(p.x,p.y-21,'#fffad3',81,.85);this.burst(p.x,p.y-22,'#ceffee',27,113,'glint')
      }
      if(t.reason==='respawn')p.inv=1.1
    }
    if(!t.full){
      const p=this.p
      if(t.done)p.vx=sign(t.dir)*(t.speed||103)
      if((t.done||p.pose==='run'||p.pose==='walk')&&t.speed&&p.grounded){
        p.pose=t.walk?'walk':'run'
        p.run=t.phase;p.age=t.stepTime
      }
    }
    if(t.t+1e-8>=t.duration)this.travel=null
  }
  exitRoom(e:Exit){
    if(!owns(this.s,e.key)){this.advice(e.hint||'门从另一侧锁住了。',.85);return}
    this.cross(e.to,e.targetX,e.targetY,e.side==='left'?-1:1,e.side==='left'||e.side==='right'?'door':'lift')
  }
  checkExit(){
    const p=this.p,r=this.room
    // Keep the same upper bound in an arena. A lit lantern can restore
    // wings before the previous jump has reached its apex.
    if(p.y<p.h-2){p.y=p.h-2;p.vy=Math.max(0,p.vy)}
    if(this.boss||this.fight){
      p.x=clamp(p.x,16,r.w-16);return
    }
    if(p.x<8||p.x>r.w-8){
      const dir=p.x<8?-1:1
      const e=nearExit(r,dir===1?'right':'left',p.y)
      if(e&&this.exitCool<=0&&(p.vx*dir>8||this.fLast.axis*dir>.24)&&!p.hurt)this.exitRoom(e)
      p.x=clamp(p.x,8,r.w-8)
      if(!this.travel)p.vx=0
    }
  }
  turnOn(k:string) {
    if(k){this.s.flags[k]=true;this.version++}
    if(this.tip.time>0&&this.hintComplete(this.tipFor))this.tip.time=0
    for(const p of this.list)if(p.key)syncLock(p,this.s,this.pulses,this.time)
    this.requestSave()
  }
  openSurface(s:Platform){
    if(!s.active||!s.breakable||!s.key)return false
    if(s.breakable==='plunge'&&!this.s.flags.plunge||s.breakable==='chime'&&!this.s.flags.chime)return false
    this.turnOn(s.key)
    this.s.hidden[s.key]=true
    const x=clamp(this.p.x,s.x,s.x+s.w),y=clamp(this.p.y-18,s.y,s.y+s.h)
    const ceramic=s.breakable==='ram'
    s.rupture={x,y,away:this.p.x<s.x+s.w*.5?1:-1}
    this.shake(4);this.freeze(.057);this.sound('break.'+(ceramic?'ceramic':s.kind),x);this.vibrate(.45,97)
    const tone=ceramic?'#6eb4ff':s.kind==='seal'?'#bebafa':'#ffc77b'
    this.burst(x,y,tone,21,158,ceramic?'ceramic':'splinter',-Math.PI*.5,4,281,3,.61)
    this.burst(x,y,'#fffde8',13,129,'glint',0,TAU,130,2,.45)
    this.ring(x,y,'#ffa37a',39,.39)
    if(s.kind==='wall')this.toast('暗墙后有风','一条隐秘通路露了出来。','',1.96)
    return true
  }
  activateLever(o:ObjectDef){
    const k=o.value!
    if(this.s.flags[k]){this.advice('这条路已通。');return}
    if(k==='safeHarbor'&&(!this.s.flags.holdEast||!this.s.flags.holdWest))return
    this.turnOn(k);this.castLights[o.id]=.6
    this.sound('lever',o.x);this.shake(1.42);this.vibrate(.35,80)
    this.burst(o.x,o.y-16,'#ffebaf',11,124,'streak')
    if(k==='safeHarbor'){
      this.partner=companion(this)
      keep(this.s,'twelve')
      this.queue({type:'dialogue',lines:homeward(this.s),then:'together'})
      this.commit(true)
      return
    }
    if(k==='brassBit'||k==='silverBit'){
      this.toast(k==='brassBit'?'日纹铜匙':'月纹银匙',this.s.flags.brassBit&&this.s.flags.silverBit?'两把钥匙都在手里了。该去敲门了。':'钥匙铺的吊梯落下了。','key',3.1)
      this.sound('relic',o.x,.61,k==='brassBit'?1.24:.98)
      this.commit(true)
      return
    }
    this.toast('机关已开启',o.note||'另一端的锁扣松开了。','key',2)
  }
  ringBell(o:ObjectDef,magic:boolean) {
    const k=o.value!
    if(o.style==='answer'){challenge(this,o);return}
    if(o.style==='silver'&&(!magic||!this.s.flags.chime)){
      this.advice('用复音奏术敲响白钟。');this.sound('block',o.x,.62);return
    }
    if(this.castLights[o.id]>.4)return
    this.castLights[o.id]=.7
    if(o.amount)this.pulses[k]=o.amount
    else if(!this.s.flags[k]){
      this.turnOn(k)
      if(o.style==='silver'){
        const both=owns(this.s,'eastBell+westBell')
        this.toast(o.value==='westBell'?'暮钟已鸣':'晓钟已鸣',both?'两仪悬井上方的钟门开启了。':'去另一端，让两座副钟一同鸣响。','chime',3.16)
      }else this.toast('锁印消散','通往西侧的门打开了。')
    }
    this.sound('bell',o.x,.94,o.value==='westBell'?.85:1.052)
    this.ring(o.x,o.y,'#fff1ac',64,.56);this.burst(o.x,o.y,'#ffe6ab',17,87,'star')
    this.vibrate(.28,112);this.requestSave()
  }
  smash(o:ObjectDef){
    this.broken.add(o.id)
    this.burst(o.x,o.y,'#ffc66d',9,109,'splinter',-Math.PI/2,4.4,285,2,.465)
    this.burst(o.x,o.y,'#fff5bc',5,78,'glint')
    this.sound('glass',o.x,.67,1.04+this.random()*.19)
    const thirsty=this.p.mp<mpMax(this.s)*.68
    const red=this.p.hp<hpMax(this.s)*.65
    const n=this.random()
    const t=red&&n<.42?'hp':thirsty&&n<.72?'mp':'coin'
    this.drop(t,o.x,o.y,t==='coin'?2+Math.floor(this.random()*5):t==='hp'?10:18)
  }
  drop(kind:ItemDrop['kind'],x:number,y:number,value:number){
    const floor=floorAt(this.list,x,y,320)
    this.drops.push({kind,x,y,value,age:0,vx:(this.random()-.5)*121,vy:-97-this.random()*54,floor:(floor?.y??y+22)-6})
  }
  updateDrops(dt:number){
    const p=this.p,s=this.s
    for(let i=this.drops.length-1;i>=0;i--){
      const d=this.drops[i];d.age+=dt
      const dx=p.x-d.x,dy=p.y-19-d.y,k=Math.hypot(dx,dy)
      if(d.age>.135&&(k<(has(s,'net')?263:95)||d.age>1.65)){
        const v=Math.min(468,129+k*3.1)
        d.vx=lerp(d.vx,dx/(k||1)*v,dt*23)
        d.vy=lerp(d.vy,dy/(k||1)*v,dt*23)
      }else{
        d.vy+=521*dt
        if(d.y>=d.floor&&d.vy>0){d.y=d.floor;d.vy=d.vy>56?-d.vy*.32:0;d.vx*=.53}
      }
      d.x+=d.vx*dt;d.y+=d.vy*dt
      if(k<17&&d.age>.1||d.age>4.2){
        if(d.kind==='coin')s.coins+=d.value
        else if(d.kind==='hp')this.mend(d.value)
        else{
          const old=p.mp
          p.mp=Math.min(mpMax(s),p.mp+d.value)
          const delta=Math.round(p.mp)-Math.round(old)
          if(delta>0)this.gainNumber(p.x+11,p.y-(p.swim?21:48),delta,'mp')
        }
        const c=d.kind==='coin'?'#ffdb85':d.kind==='hp'?'#99ffc3':'#9edfff'
        if(this.time-this.lastDrop>.13){
          this.sound(d.kind==='coin'?'coin':'pickup',p.x,.53,1+this.random()*.14)
        }
        this.lastDrop=this.time
        this.burst(p.x,p.y-25,c,4,56,'glint')
        this.drops.splice(i,1);this.requestSave(1.3)
      }
    }
  }
  addXP(xp:number){
    const s=this.s
    if(s.level===MAX_LEVEL)return
    s.xp+=xp
    while(s.xp>=needed(s.level)&&s.level<MAX_LEVEL){
      s.xp-=needed(s.level);s.level++
      this.mend(Math.round(hpMax(s)*.32),'level')
      this.p.mp=mpMax(s)
      this.toast('升至 '+s.level+' 级','剑击、生命与共鸣提升。','level',2.5)
      this.burst(this.p.x,this.p.y,'#ffda8d',23,132,'streak',-Math.PI*.5,1.8,-81,2,.675)
      this.sound('level');this.ring(this.p.x,this.p.y-16,'#ffedac',52,.41)
    }
  }
  kill(m:Mob){
    const s=this.s,d=monsters[m.kind]
    s.kills++;s.bestiary[m.kind]=(s.bestiary[m.kind]||0)+1
    this.recentKills.set(m.id,s.seconds)
    this.addXP(d.xp*(m.spawn.veteran?2:1))
    const value=Math.round((.29*d.xp+3+this.random()*3)*(has(s,'net')?1.5:1))
    this.drop('coin',m.x,m.y-14,value)
    if(this.random()<.26)this.drop(this.p.hp<hpMax(s)*.76?'hp':'mp',m.x,m.y-21,10)
    if(m.spawn.drops){
      const flag='elite.'+m.id
      if(!s.flags[flag]){this.turnOn(flag);this.claim(m.spawn.drops,1,false)}
    }
    learn(this,m,false)
    this.requestSave(.9)
  }
  claim(k:Reward,n=1,announce=true){
    const s=this.s,e=entry(k),p=this.p
    gainReward(s,k,n)
    if(k==='health')this.mend(hpMax(s),'level')
    if(k==='soul')p.mp=mpMax(s)
    if(k==='vial')p.vials=flaskMax(s)
    let count=''
    if(k==='name')count=s.names+' / 6'
    else if(k==='verse')count=s.verses+' / 4'
    else if(k==='sigil')count=s.sigils+' / 3'
    else if(k==='shard')count=s.shards+' 枚'
    else if(k==='scale')count=s.scales+' 枚'
    else if(k==='ore')count=s.ore+' 块'
    const name=k==='name'?nameByRoom[this.room.id]:null
    const t=(name?'黄铜铭牌 · '+name.who:e.name)+(n>1?' × '+n:'')
    if(k in gear&&announce)this.queue({type:'get',key:k})
    else this.toast(t+(count?'   '+count:''),name?(s.names===6?'六枚都在这里。回引灯亭找柯文。':'翻开旅途手记的「黄铜铭牌」，读读背面的刻字。'):k==='coin'?'':e.detail,k,2.74,name?.color||e.color)
    this.sound(k==='coin'?'coin':k in gear?'relic':'gain',p.x)
    this.burst(p.x,p.y-29,e.color,18,95,'glint',-Math.PI/2,5,-60,2,.64)
    this.ring(p.x,p.y-27,e.color,34,.375)
    this.requestSave(.05)
  }
  canTake(o:ObjectDef){
    if(!this.visible(o))return false
    if(o.kind==='relic'||o.kind==='cache')return !this.s.flags[o.id]
    return true
  }
  take(o:ObjectDef){
    if(!o.reward||!this.canTake(o))return
    this.turnOn(o.id);this.castLights[o.id]=.84
    this.claim(o.reward,o.amount||1)
    if(o.kind==='cache'){this.sound('open',o.x);this.vibrate(.26,75)}
  }
  buy(index:number){
    const s=this.s,rec=stock(s,index)
    if(!rec||rec.short||rec.sold)return false
    s.coins-=rec.price;s.flags['buy.'+rec.id]=true
    this.claim(rec.id,1,false);this.commit(true);return true
  }
  forge(w:Save['weapon']){
    const s=this.s
    if(!s.inventory.includes(w)||!(w in weapons))return false
    const {rank,price,ore,ready}=tuning(s,w)
    if(!ready)return false
    s.coins-=price;s.ore-=ore;s.rank[w]=rank+1
    this.sound('forge');this.vibrate(.46,143);this.commit(true);return true
  }
  clearHit(owner:string,missiles:boolean){
    for(const z of this.zones)if(z.owner===owner)z.life=0
    for(const q of this.shots){
      if(q.owner!==owner||q.fromHero)continue
      // An unfired second round is still in the barrel. A loose
      // spool or a discarded paper dart is already in the room.
      if(missiles||q.delay>0&&q.kind==='cannon'&&q.origin?.kind==='gunner')q.life=0
    }
  }


  beginBoss(){
    if(!this.boss||this.fight||this.boss.dead)return
    this.fight=true;this.fightTime=0;this.bossArrival=0;this.newArea=this.roomTitle=0
    this.toasts.length=0
    const m=this.boss
    if(m.kind==='twin'){this.swordbook=new Swordbook();startKnocks(this,m)}
    state(m,'idle','idle');m.safe=.21;m.seen=true
    this.sound('seal',m.x);this.shake(1.37);this.vibrate(.31,112)
  }
  onBossFall(m:Mob){
    const s=this.s,k=m.kind as BossKind
    if(this.victory>0||s.flags[k])return
    this.victory=curtain;this.fight=false;this.slow=.25
    this.lamps.thread=undefined
    curtainCall(this,m)
    this.works.length=this.notices.length=0
    this.shots.length=this.zones.length=0
    this.p.inv=3;this.p.swing=null;this.p.hurt=0;this.p.dive=0
    this.freeze(.173);this.flash('#fff7d2',.42,.56);this.shake(5.6);this.vibrate(.86,221,'thunder')
    if(k==='twin')this.sound('guard',m.x,.73,.79)
    else this.sound('victory',m.x)
    this.grantVictory(k)
  }
  grantVictory(k:BossKind){
    const s=this.s
    this.s.bestiary[k]=(s.bestiary[k]||0)+1
    this.s.defeatTimes[k]=this.fightTime
    this.s.kills++
    this.s.flags[k]=true
    if(k==='siren'&&!s.flags.twin){s.flags.parted=true;keep(s,'shore')}
    if(k==='warden'&&!s.flags.twin)keep(s,'watch')
    if(k==='twin'){keep(s,'palm');this.swordbook?.commit(s)}
    this.s.coins+=Math.round(42+monsters[k].xp*.21)
    this.addXP(monsters[k].xp)
    const reward=bossReward[k]
    if(reward){
      if(reward in powers)s.flags[reward]=true
      else gainReward(s,reward as Reward)
    }
    this.restore()
    this.s.start={x:240,y:FLOOR}
    this.commit(true)
  }
  finishVictory(){
    const m=this.boss!
    const k=m.kind as BossKind
    const reward=bossReward[k]
    this.p.inv=.63;this.victory=0;this.boss=null
    this.mobs=this.mobs.filter(q=>q!==m)
    this.partner=companion(this,k==='twin'?m:undefined)
    if(k!=='twin'){
      this.burst(m.x,m.y-m.h*.53,'#fff1b0',44,148,'glint',0,TAU,-96,2.4,.91)
      this.ring(m.x,m.y-m.h*.53,'#ffdfb3',102,.61)
    }
    this.queue({type:'dialogue',lines:afterFight(k,this.s),then:reward?'award.'+reward:k==='eclipse'?'duetChoice':''})
    this.requestSave(.22)
  }
  die(){
    if(this.dead>0)return
    this.s.deaths++;this.dead=1.31;this.freeze(.144);this.shake(4.1)
    const p=this.p
    p.pose=p.swim?'koi':floorAt(this.list,p.x,p.y,3,p.w*.37)?'dead':'struck'
    p.age=0;p.swing=null;p.dash=p.counter=p.echo=p.drink=p.spell=p.parry=0;p.hook=null
    p.inv=p.streak=0;p.vx=0;p.vy=Math.max(p.vy,-68)
    this.sound('death');this.flash('#8e1d39',.39,.38);this.vibrate(.69,236,'hurt')
    this.burst(this.p.x,this.p.y-25,'#ff6c83',37,111,'petal',-1.5,5,-16,3,.99)
    this.commit()
  }
  fall(){
    const p=this.p
    if(this.respawnTimer>0||this.dead>0)return
    p.inv=0;p.parry=0;p.hook=null
    hurtHero(this,12,p.x-p.face*5,p.y,'pit',false,undefined,true)
    if(this.dead)return
    this.lockScore=null
    this.respawnTimer=.317
    this.rewindPoint={...p.groundSafe}
    if(this.room.id==='sunsetRail'||this.room.zone==='zephyr'){
      this.burst(p.x,p.y-12,'#ffc18b',21,164,'feather',-1.57,2.35,169,1.8,.62)
      this.burst(p.x,p.y-14,'#f8f4ff',9,126,'streak',-1.57,2.74,180,1.3,.27)
      this.sound('wind',p.x,.86,.73);return
    }
    this.ripple(p.x,p.y-15,1.43,p.vx*.067)
    this.burst(p.x,p.y-11,zones[this.room.zone].light,17,128,'droplet',-1.5,2.58,242)
    this.sound('fall',p.x)
  }
  onReturn(){
    const p=this.p
    let x=this.rewindPoint.x,y=this.rewindPoint.y
    const f=floorAt(this.list,x,y,3,p.w*.34)
    if(!f||!f.active||f.kind==='crumb'||f.kind==='bridge'||f.period||f.kind==='door'||f.kind==='veil'){x=this.roomStart.x;y=this.roomStart.y}
    const face=p.face
    settle(p,x,y);p.face=face;standing(p,this.list)
    p.inv=1.066;this.camera.snap(p,this.room);this.burst(x,y-21,'#e1ffff',12,95,'star')
    this.ring(x,y-19,'#e3faff',22,.36);this.respawnTimer=0
  }
  hazardCheck(){
    const p=this.p
    if(p.y>=this.room.h+3){this.fall();return}
    for(const h of this.room.hazards){
      if(!touchesHazard(p,h,this.time))continue
      if(h.kind==='tide'||h.kind==='magma'||h.kind==='thorn'&&h.y>ground(this.room)){
        this.fall();return
      }
      const spikes=h.kind==='thorn'||h.kind==='spike'
      const n=spikes?10:h.kind==='steam'?13:16
      if(hurtHero(this,n,h.x+h.w*.5,h.y,'hazard',false,undefined,true)){
        if(spikes){p.vy=-263;p.cutJump=false;p.wings=0}
        return
      }
    }
  }
  endReeds(perfect:boolean){
    if(!this.s.flags.safeHarbor)return
    const first=!this.s.flags.reedMatch
    this.turnOn('reedMatch')
    if(perfect)this.turnOn('reedPerfect')
    this.sound('pairKnock',this.p.x)
    if(first){
      keep(this.s,'letters')
      this.queue({type:'dialogue',lines:afterReeds})
      if(!this.s.inventory.includes('reed'))this.claim('reed')
    }else this.toast(perfect?'三剑 · 一气呵成':'芦花渡 · 再会',perfect?'绯把买来的两份早饭都递给了你。':'绯已经在约明天的事了。','reed',3.5,'#a7ffcf')
    this.commit()
  }
  after(then?:string){
    if(!then)return
    const s=this.s
    if(then==='glassLesson'){startKnocks(this);return}
    if(then==='reeds'){this.queue({type:'reeds'});return}
    if(then.startsWith('practice.')){startLesson(this,then.slice(9));return}
    if(then==='together'){
      this.toast('合击 · 回声','佩戴月蚀怀表。格返或贴身闪避后，绯会跟上一剑。','moon',5,'#ffd7b2')
      this.sound('pairKnock',this.p.x)
      this.requestSave()
      return
    }
    if(then==='fight'){this.beginBoss();return}
    if(then.startsWith('award.')){this.sound('relic');this.queue({type:'get',key:then.slice(6)});return}
    if(then==='bellChoice'||then==='duetChoice'){this.queue({type:'final',key:then});return}
    if(then==='names'){
      this.turnOn('restored');this.turnOn('slot3');this.sound('relic')
      this.relitAt=this.animTime
      this.toast('第三枚扣针','现在可以同时佩戴三件饰物。','name',3.5)
    }
    if(then==='snips'){
      if(this.s.flags.gotSnips)return
      this.turnOn('gotSnips')
      this.claim(this.s.inventory.includes('snips')?'ore':'snips');this.commit();return
    }
    if(then==='wick'){
      this.turnOn('wick');this.sound('relic');this.queue({type:'get',key:'wick'});this.commit();return
    }
    if(then==='raiseLamp'){raisePaper(this);return}
    if(then==='carp'){
      this.turnOn('carp');this.sound('relic');this.queue({type:'get',key:'carp'});return
    }
    if(then==='bowl'){
      this.turnOn('bowl');this.claim('pearl');return
    }
    if(then==='trace'){
      this.turnOn('trace');this.sound('relic')
      this.queue({type:'get',key:'trace'})
    }
    if(then==='invitation'){
      this.turnOn('invitation')
      this.toast('带去剧院的观众席','将回信交给剧院缝衣间的罗衣。','letter',3.23)
    }
    if(then==='encore'){
      this.turnOn('encore')
      this.claim('thimble')
    }
    if(then==='scales'){this.turnOn('whaleSong');this.claim('hymn')}
    if(then==='meetLight'||then==='meetDiver'||then==='meetChild'||then==='cat')this.turnOn(then==='meetLight'?'metLight':then)
    this.commit()
  }
  finales(sea:boolean):string[] {
    if(!sea)return this.s.flags.keeper?['toll','ferry']:[]
    if(!this.s.flags.eclipse)return []
    return this.s.verses>=4&&this.s.flags.restored?['duet','tide']:['tide']
  }
  ending(key:string){
    if(!this.finales(this.room.id==='heart').includes(key))return
    if(key==='ferry'){this.cross('breakwater',155,FLOOR,1,'ferry');return}
    if(!Object.hasOwn(endings,key))return
    recordCoda(this.s,key)
    this.turnOn('ending.'+key);this.commit(true);this.queue({type:'scene',key})
  }
  chooseFerry(){
    const dest=this.room.id==='breakwater'?'undertow':'breakwater'
    this.cross(dest,dest==='breakwater'?159:113,FLOOR,1,'ferry')
  }
  use(o:ObjectDef){
    const p=this.p,s=this.s
    switch(o.kind){
      case 'lanternpost':lightPaper(this,o);return
      case 'friend':{
        if(o.style==='glass'){rub(this);return}
        if(o.style==='guest'){
          if(s.flags.spareRoom)this.queue({type:'dialogue',lines:atCounter(s)})
          else{
            this.turnOn('spareRoom');keep(s,'showing');this.commit(true)
            this.queue({type:'dialogue',lines:showing})
          }
          return
        }
        if(o.style==='door'){
          if(s.flags.brassBit&&s.flags.silverBit&&!s.flags.frontDoor){
            this.turnOn('frontDoor');keep(s,'insideOut')
            this.partner=companion(this)
            this.queue({type:'dialogue',lines:insideOut})
            this.sound('pairKnock',o.x)
            this.castLights.door=1.15
            this.toast('合击 · 应门','佩戴月蚀怀表，连斩第三剑命中时，绯也会接剑。','moon',5,'#ffd7b2')
            this.commit(true)
          }else this.queue({type:'dialogue',lines:atDoor(s)})
          return
        }
        if(o.style==='reed')this.queue({type:'dialogue',lines:inviteReeds(s),then:'reeds'})
        else if(o.style==='meal'){this.turnOn('meal');keep(s,'lunch');this.queue({type:'dialogue',lines:meal})}
        else if(o.style==='oath'&&this.partner?.mode==='oath'&&leaveSword(s)){
          const a=this.partner
          this.turnOn('returnedSword')
          keep(s,'reed')
          a.returned=0
          if(a.hilt)a.hilt.x=a.x
          p.face=sign(a.x-p.x)
          this.sound('guard',o.x,.44,1.18)
          this.commit()
          this.queue({type:'dialogue',lines:reed(s)})
        }
        else if(o.style==='oath')this.queue({type:'dialogue',lines:[{who:'绯',face:'broken',text:'从遗物室向西走。月蚀怀表在你手里，能把隔着半条街的两下剑声，合成同一拍。'}]})
        else if(o.style==='camp'){keep(s,'question');this.requestSave();this.queue({type:'dialogue',lines:byThePier})}
        return
      }
      case 'drill':talkLesson(this,o);break
      case 'rest':case 'save':this.healAt(o);break
      case 'memory':{
        if(!s.records.includes(o.value!))s.records.push(o.value!)
        const v=memories[o.value!]
        this.queue({type:'dialogue',lines:v.slice(1).map(t=>({who:v[0],text:t!,face:'paper'}))});this.sound('page')
        this.turnOn(o.id);break
      }
      case 'envelope':{
        const reply=o.style==='reply',id=reply?'replyLetter':'inviteLetter'
        this.turnOn(id);this.sound('page',o.x)
        const who=reply?'一封迟到的回信':'一张寄给白隼的请柬'
        const text=reply?'我其实从没飞远。你每一次谢幕，我都在天窗上看着。':'首演那天你飞走了。现在我终于能自己转身了。请你坐在第一排，来看看吧。'
        const both=s.flags.inviteLetter&&s.flags.replyLetter
        this.queue({type:'dialogue',lines:[{who,text,face:'paper'},line('hero',both?'两封信刚好凑齐。送到天风船坞的飞鸟驿亭去吧。':reply?'信纸上有两根细细的金丝，来自西边的提线剧院。':'信封上画着一只鸟。天风船坞的邮差也许能认出来。')]})
        break
      }
      case 'sign':this.queue({type:'dialogue',lines:[{who:this.room.name,text:o.note!,face:'sign'}]});this.sound('page');break
      case 'lever':this.activateLever(o);break
      case 'bell':this.ringBell(o,false);break
      case 'lift':{
        if(!owns(s,o.require)){this.advice(o.note||'还无法通行。',2.23);this.sound('locked',o.x);return}
        const exit=this.room.exits.find(e=>e.to===o.to&&e.side!=='left'&&e.side!=='right')
        if(exit)this.exitRoom(exit)
        return
      }
      case 'cache':case 'relic':this.take(o);break
      case 'npc':{
        if(o.value==='smith'){this.queue({type:'shop'});this.sound('open');return}
        const r=talk(s,o)
        s.messages[o.id]=(s.messages[o.id]||0)+1
        this.queue({type:'dialogue',lines:r.lines,then:r.then});this.sound(o.value==='cat'?'cat':'talk')
        this.requestSave();break
      }
      case 'end':this.queue({type:'final',key:'duetChoice'});break
      case 'portal':
        if(o.style==='boat')this.chooseFerry()
        else this.queue({type:'final',key:'bellChoice'})
        break
    }
  }
  prompt(o:ObjectDef|undefined|null=this.focus){
    if(!o)return ''
    switch(o.kind){
      case 'lanternpost':return atWindow(this,o)
      case 'friend':return o.style==='glass'?this.s.flags.cipher?'换个暗号':'敲敲玻璃':o.style==='door'?'敲门':o.style==='guest'?'问绯在找什么':o.style==='reed'?this.s.flags.reedMatch?'再和绯过招':'赴芦花渡之约':o.style==='oath'?leaveSword(this.s)?'把剑还给绯':'问绯去向':o.style==='camp'?'和绯说话':'和绯吃饭'
      case 'drill':return this.lesson?'停止练习':o.style==='return'?'练习格返':'练习合鸣'
      case 'rest':return !this.s.flags[o.id]?'点亮灯台':this.unlocked().length>1?'休息与传送':'休息与记录'
      case 'save':return '歇息'
      case 'cache':return '打开宝箱'
      case 'npc':return o.value==='smith'?'交易与调律':o.value==='cat'?'摸摸它':'交谈'
      case 'envelope':return o.style==='reply'?'拾起回信':'拾起请柬'
      case 'sign':return '读路牌'
      case 'memory':return memories[o.value!]?.[0]||'阅读'
      case 'lift':return !owns(this.s,o.require)?'查看机关':'去往'+world[o.to!].name
      case 'lever':return o.value==='brassBit'?'取下铜钥匙':o.value==='silverBit'?'取下银钥匙':o.value==='safeHarbor'?'合力牵缆':'拉动把手'
      case 'bell':return o.style==='answer'?'唤绯应剑':'敲钟'
      case 'portal':return o.style==='boat'?(this.room.id==='breakwater'?'驶向无名海':'返回外港'):'触碰第十三钟'
      case 'end':return '奏响终曲'
      default:return '调查'
    }
  }
  objectStep(f:Frame){
    const p=this.p,s=this.s
    let min=Infinity,focus:ObjectDef|null=null,hint: ObjectDef|null=null,hd=99999
    for(const object of this.room.objects){
      if(!this.visible(object))continue
      const o=object.style==='oath'&&this.partner?.hilt||object
      const dx=Math.abs(o.x-p.x),dy=Math.abs(o.y-p.y)
      if(o.kind==='hint'){
        if(!this.settings.hint||this.fight||this.time<.18||dy>73||dx>=(o.amount||92)||dx>hd)continue
        if(this.hintComplete(o.value))continue
        if(s.seen['hint.'+o.id]&&this.activeHint!==o.id)continue
        hd=dx;hint=o;continue
      }
      if(o.kind==='lanternpost'&&this.lamps.sending&&this.lamps.sending.released>=0)continue
      if(o.kind==='gong'||o.kind==='votive'||o.kind==='breeze'||o.kind==='plate'||o.kind==='glaze')continue
      if(o.kind==='spring'&&dx<18&&dy<4&&p.vy>=0){p.vy=-565;p.grounded=false;p.floor=null;this.sound('bounce',p.x);continue}
      if(o.kind==='relic'){
        if(dx<17&&Math.abs(o.y-14-(p.y-17))<26)this.take(o)
        continue
      }
      if(dx>36||dy>37||this.lockScore&&o.style==='answer')continue
      if(o.kind==='cache'&&s.flags[o.id]||o.kind==='lever'&&s.flags[o.value!]||o.kind==='bell'&&(s.flags[o.value!]||o.style==='silver'))continue
      if(o.kind==='lamp'||o.kind==='star'||o.kind==='spring')continue
      const d=o.style==='answer'?dx+.26*dy:dx+dy
      if(d<min&&d<=37&&p.grounded&&!p.dash&&!p.hurt){
        min=d;focus=o
      }
    }
    if(this.focus!==focus)this.focusAt=this.time
    this.focus=focus
    if(hint&&hint.id!==this.activeHint){
      s.seen['hint.'+hint.id]=true;this.activeHint=hint.id
      this.tipFor=hint.value!
      this.tip={text:hints[this.tipFor]||'',time:this.room.zone==='lamplit'?4.65:3.15}
    }
    if(!hint)this.activeHint=''
    const up=tapped(f,'up')&&Math.abs(f.axis)<.41&&!tapped(f,'jump')&&!((f.held|f.press)&(Key.attack|Key.art|Key.hook|Key.skill))
    if(tapped(f,'use')||up)this.useBuffer=.115
    if(p.hurt||this.fight||p.dash)this.useBuffer=0
    if(focus&&this.useBuffer>0&&!p.swing&&this.time>.106&&!p.drink&&!p.spell){
      this.useBuffer=0
      this.use(focus);this.tip.time=0
    }
    if(!focus&&tapped(f,'use')&&this.fight===false&&this.info.time<=0&&this.tip.time<=0)this.advice('靠近灯台、居民或宝箱时可互动。',1.12)
  }
  private remember(f:Frame){
    // A later defensive decision supersedes the earlier one even if
    // both presses occurred during a single freeze. Keep jump + sword.
    const group=this.p.hurt?recoveryGroup(!!this.s.flags.thread,this.p.swim,!!this.duo):Key.parry|Key.dash|(this.s.flags.thread?Key.hook:0)
    if(f.press&group)this.pendingPress&=~group
    this.pendingAim=rememberAim(this.pendingAim,f.press,f.held|f.press,f.flick)
    this.pendingPress|=f.press
    this.pendingRelease|=f.release
  }
  step(dt:number,f:Frame=empty){
    this.animTime+=dt
    if(this.commands.length)return
    if(this.travel){
      // A whole door fits the normal action buffer. Long journeys
      // still consume menu confirmation and only accept late presses.
      if(!this.travel.full||this.travel.t>=this.travel.duration-.116)this.remember(f)
      this.crossStep(dt,f);return
    }
    if(this.timeStop>0){
      this.remember(f)
      this.timeStop=Math.max(0,this.timeStop-dt);return
    }
    if(this.pendingPress||this.pendingRelease){
      this.remember(f)
      f={held:f.held,axis:f.axis,press:this.pendingPress,release:this.pendingRelease,flick:this.pendingAim}
      this.pendingPress=this.pendingRelease=this.pendingAim=0
    }
    this.fLast=f
    const p=this.p,s=this.s
    if(this.dead>0){
      this.dead-=dt;defeat(this,dt);this.updateFx(dt)
      if(this.dead<=0){this.dead=.001;this.queue({type:'death'})}
      return
    }
    if(this.respawnTimer>0){
      this.respawnTimer-=dt
      this.updateFx(dt)
      if(this.respawnTimer<=0)this.onReturn()
      return
    }
    if(this.victory>0){
      this.victory-=dt
      this.updateFx(dt)
      const m=this.boss!
      descend(this,m,dt)
      if(this.victory<=0)this.finishVictory()
      return
    }
    if(tapped(f,'map')){this.queue({type:'map'});return}
    if(tapped(f,'menu')){this.queue({type:'pause'});return}
    s.seconds+=dt
    if(this.slow>0){this.slow=Math.max(0,this.slow-dt);dt*=.42}
    this.time+=dt
    if(p.echo>0)p.echo-=dt
    if(this.fight)this.fightTime+=dt
    if(this.introTime>0){
      this.introTime-=dt
      if(this.introTime<=0&&!s.flags.opened){
        s.flags.opened=true;this.queue({type:'dialogue',lines:opening});return
      }
    }
    if(this.boss&&this.bossArrival>0){
      this.bossArrival-=dt
      if(this.bossArrival<=0){
        const k=this.boss.kind as BossKind
        if(!s.seen['boss.'+k]){
          s.seen['boss.'+k]=true
          if(k==='keeper'&&s.flags.twin){this.turnOn('towerOpened');keep(s,'crown')}
          if(k==='twin')keep(s,'duel')
          this.queue({type:'dialogue',lines:beforeFight(k,s),then:'fight'})
        }else this.beginBoss()
        return
      }
    }
    if(this.room.id==='haven'&&this.time>.34&&p.grounded&&!s.flags.sawBoat&&!s.flags.twin&&!s.flags.parted){
      this.turnOn('sawBoat');keep(s,'boat')
      this.queue({type:'dialogue',lines:waterline})
      return
    }
    this.exitCool=Math.max(0,this.exitCool-dt)
    this.newArea=Math.max(0,this.newArea-dt)
    this.roomTitle=Math.max(0,this.roomTitle-dt)
    this.tip.time=Math.max(0,this.tip.time-dt);this.info.time=Math.max(0,this.info.time-dt)
    this.callout.time=Math.max(0,this.callout.time-dt)
    for(const k in this.pulses)if((this.pulses[k]-=dt)<=0)delete this.pulses[k]
    for(const k in this.castLights)if((this.castLights[k]-=dt)<=0)delete this.castLights[k]
    this.updateFx(dt)
    if(this.duo)f=relay(this,this.duo,f,dt)
    bindInput(this,f)
    if(!this.duo)threadStep(this,f,dt)
    if(this.victory)return
    updatePlatforms(this.list,this.time,s,this.pulses,p,dt)
    if(this.lesson)lessonStep(this,dt)
    if(s.flags.wick)lampsStep(this,f,dt)
    simulateHero(this,f,dt)
    if(this.duo)resolveDuet(this,this.duo,dt)
    if(this.duo?.top){
      p.x=clamp(p.x,8,this.room.w-8)
    }else this.checkExit()
    if(this.travel||this.victory)return
    this.hazardCheck()
    if(this.dead||this.respawnTimer)return
    if(this.fourth)fourthStep(this)
    sluiceStep(this,dt)
    companionStep(this,dt)
    if(!this.duo)pilotStep(this,dt)
    if(this.victory)return
    simulateMobs(this,dt)
    squallStep(this,dt)
    if(!this.victory&&(this.works.length||this.notices.length))updateArts(this,dt)
    if(this.victory)return
    simulateShots(this,dt)
    if(this.dead||this.victory)return
    this.useBuffer=Math.max(0,this.useBuffer-dt)
    if(this.lamps.sending)sendLantern(this,dt)
    this.objectStep(f);this.updateDrops(dt)
    this.camera.update(p,this.room,dt,Math.abs(p.idleLook)>.36?sign(p.idleLook):0,this.list)
    this.reveal()
    if(this.dirty&&(this.writeIn-=dt)<=0)this.commit()
    this.onStep?.(this)
  }
}
export function overview(s:Save){
  const cells=Object.keys(s.map).filter(k=>mapAt[k]&&s.map[k]).length
  const boss=Object.keys(bosses).filter(k=>s.flags[k]).length
  const loot=treasures.filter(o=>s.flags[o.id]).length
  return {cells,total:regionCells,percent:Math.floor(1000*cells/regionCells)/10,boss,bossTotal:Object.keys(bosses).length,loot,treasures:treasures.length,records:s.records.length,memories:tokens.length}
}


export function battleTheme(id:Species):Music {
  if(id==='lampholder')return 'scissors'
  if(id==='chilong')return 'kiln'
  if(id==='twin')return 'promise'
  if(id==='prima')return 'masque'
  if(id==='alcyon'||id==='anvil')return 'tempest'
  if(id==='keeper'||id==='eclipse')return 'final'
  return 'duel'
}
