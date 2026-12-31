import type {Mob,Save,Settings,Species,MinionKind,Technique} from './model.ts'
import type {Frame} from './controls.ts'
import {Key,empty,tapped,rememberAim} from './controls.ts'
import {DT,FLOOR as F} from './math.ts'
import {Game} from './game.ts'
import {rooms} from './world.ts'
import {isBoss,monsters,hpMax,mpMax,flaskMax} from './catalog.ts'
import {patterns,rehearse} from './boss.ts'
import {simulateMobs,spawnMob} from './foes.ts'

// Distances are in the same 480 x 270 play space as the castle. Short
// lunges must already be in range. Leave room for arrows to be read.
const cues:Record<MinionKind,[string,number]>={
  crab:['断钳',37],moth:['扑火',93],pike:['拦路',62],wisp:['追灯',128],shell:['架盾',40],
  harpy:['攫取',116],pod:['投种',125],hound:['扑咬',64],gunner:['叠炮',125],blade:['旋刃',88],
  jelly:['放电',35],eel:['折返',92],mimic:['吞金',40],quill:['散页',127],gargoyle:['俯冲',99],
  sentry:['斩与破',53],shade:['穿身',76],chorus:['和声',121],pierrot:['跃刺',75],reel:['放线',83],
  raptor:['回翼',94],lancer:['突枪',79],ceramic:['横斩挑锋',68],lionfish:['散鳍',105],coil:['落印',108],
  dart:['留书',125],lamplighter:['滴蜡',59]
}
export const moveTitles=(k:Species)=>isBoss(k)?patterns[k].map(q=>q.title):[cues[k][0]]
function distance(k:Species,index:number){
  if(!isBoss(k))return cues[k][1]
  if(k==='lampholder')return [162,132,134,148,149][index]
  if(k==='chilong'&&index===1)return 86
  if(k==='anvil')return [48,133,139,100][index]
  if(k==='twin')return [94,129,122,70][index]
  if(k==='warden')return [74,51,128,72][index]
  if(k==='prima')return [74,128,113,79,96][index]
  if(k==='keeper')return [81,101,77,98,122][index]
  return k==='siren'&&index===0?183:155
}

function copyForPractice(source:Save,k:Species,index:number){
  // A complete copy includes nested flags, inventory and both loadouts.
  // Neither the save callback nor a pointer to a living hero is inherited.
  const s:Save=JSON.parse(JSON.stringify(source))
  s.parries=s.seconds=0
  s.current=k==='chilong'?'dragon':k==='lampholder'?'iris':'mirror'
  if(k==='lampholder')s.flags.lampholder=s.flags.wick=true
  s.flags.twin=s.flags.chilong=s.flags.opened=true
  s.flags.safeHarbor=false
  s.start={x:k==='keeper'&&index===1?155:k==='scribe'&&index===2?204:k==='orchid'&&index===3?171:189,y:F}
  s.savedHP=hpMax(s);s.savedMP=mpMax(s);s.savedVials=flaskMax(s)
  return s
}

class Mirage extends Game{
  override commit(){this.dirty=false;return true}
  override kill(_m:Mob){}
  override onBossFall(m:Mob){this.clearHit(m.id,true);this.fight=false}
  override die(){this.p.hp=1;this.p.inv=1}
}

type Verdict='hit'|'parry'|'interrupt'|'avoid'|'safe'
export interface Result {kind:Verdict;line:string}
export interface Choice {kind:Species;move:number;late:boolean;origin?:Technique}
export class Rehearsal {
  g!:Game
  enemy!:Mob
  save:Save
  settings:Settings
  choice:Choice
  slow=false
  round=0
  streak=0
  peak=0
  ready=0
  finish=0
  elapsed=0
  hitAt=-1
  guardEnd=-1
  guardAfter=-1
  red=false
  launched=false
  armed=false
  result?:Result
  cue:Game['sounds']=[]
  holdPress=0
  holdRelease=0
  holdAim=0
  constructor(source:Save,settings:Settings,choice:Choice){
    this.save=copyForPractice(source,choice.kind,choice.move)
    this.settings=settings
    this.choice=choice
    this.again()
  }
  again(){
    const {kind:k,move:i,late}=this.choice
    const s:Save=JSON.parse(JSON.stringify(this.save))
    const g=this.g=new Mirage(s,this.settings)
    const r=rooms.find(r=>r.spawns.some(m=>m.kind===k))!
    g.room={...g.room,zone:r.zone,objects:k==='lampholder'?r.objects.filter(o=>o.kind==='votive'):[],hazards:[],exits:[],spawns:[],boss:isBoss(k)?k:undefined}
    g.partner=null;g.p.inv=0;g.time=1;g.dirty=false;g.introTime=0
    g.onInjury=parryable=>{
      if(this.hitAt<0){this.hitAt=this.elapsed;this.red=!parryable}
    }
    if(k==='scribe'&&i===2&&late)g.p.x=158
    const x=g.p.x+distance(k,i),y=!monsters[k].fly?F:k==='jelly'?206:isBoss(k)?151:172
    const m=this.enemy=spawnMob(g,{kind:k,id:'echo.'+k,x,y})
    g.mobs=[m];m.cooldown=0
    if(isBoss(k)){
      g.boss=m;g.fight=true;m.seen=true
      rehearse(g,m,k,i,late,this.choice.origin)
    }else simulateMobs(g,DT)
    // Hold the audible cue until the actual wind-up starts.
    this.cue=g.sounds.splice(0)
    this.round++
    this.ready=this.round>1?.395:.68
    this.elapsed=this.finish=this.holdPress=this.holdRelease=this.holdAim=0
    this.hitAt=this.guardEnd=this.guardAfter=-1
    this.result=undefined
    this.red=this.launched=this.armed=false
  }
  get danger(){
    const g=this.g,m=this.enemy
    return !m.dead&&m.state!=='recover'||g.zones.some(q=>!q.player&&!q.triggered&&q.age<q.delay+q.life)||
      g.shots.some(q=>!q.fromHero&&q.life>q.age)
  }
  judge():Result{
    const g=this.g
    if(g.hitsTaken){
      if(this.red)return {kind:'hit',line:'红招不能格返，试试跳跃或闪避'}
      if(this.guardEnd>=0&&this.hitAt-this.guardEnd>=0&&this.hitAt-this.guardEnd<.56)
        return {kind:'hit',line:'格返收早了 '+(this.hitAt-this.guardEnd).toFixed(2)+' 秒'}
      if(this.guardAfter>=0&&this.guardAfter-this.hitAt<=.32)
        return {kind:'hit',line:'格返按晚了 '+(this.guardAfter-this.hitAt).toFixed(2)+' 秒'}
      return {kind:'hit',line:g.s.parries?'挡住了第一下，留心追击':'等招式贴身再格返'}
    }
    if(g.s.parries)return {kind:'parry',line:'格返成功'+(g.s.parries>1?' × '+g.s.parries:'')}
    if(!this.launched)return {kind:'interrupt',line:this.enemy.kind==='lampholder'&&this.enemy.act===3&&g.s.seen.catchWings?'借力踏灯，绊住了双翼':'抢先打断了起手'}
    return this.armed?{kind:'avoid',line:'无伤避过'}:{kind:'safe',line:'站在了空隙里'}
  }
  step(f:Frame=empty){
    if(tapped(f,'map'))this.slow=!this.slow
    if(tapped(f,'heal')){this.again();return}
    const g=this.g,m=this.enemy
    if(this.result){
      this.finish+=DT
      if(this.finish>=1.12)this.again()
      return
    }
    if(this.ready>0){
      if(this.ready<=.11){
        this.holdPress|=f.press;this.holdRelease|=f.release
        this.holdAim=rememberAim(this.holdAim,f.press,f.held|f.press,f.flick)
      }
      this.ready=Math.max(0,this.ready-DT)
      if(!this.ready)g.sounds.push(...this.cue)
      return
    }
    const mask=~(Key.menu|Key.map|Key.heal)
    const flick=rememberAim(this.holdAim,f.press,f.held|f.press,f.flick)
    const input={flick,held:f.held&mask,press:(f.press|this.holdPress)&mask,release:(f.release|this.holdRelease)&mask,axis:f.axis}
    this.holdPress=this.holdRelease=this.holdAim=0
    this.elapsed+=DT
    if(input.press||input.axis)this.armed=true
    if(this.hitAt>=0&&this.guardAfter<0&&tapped(input,'parry'))this.guardAfter=this.elapsed
    const parry=g.p.parry>0,deflected=g.s.parries
    if(m.state==='recover'&&m.time+DT>=m.next){m.next=99;m.time=60;m.anim='idle'}
    g.step(DT,input)
    if(parry&&g.p.parry<=0&&deflected===g.s.parries&&this.hitAt<0)this.guardEnd=this.elapsed
    if(m.state==='attack')this.launched=true
    // Recovery cannot restart the AI while a delayed follow-up is live.
    // Allow the counter and a short punish even after a clean parry.
    if(!this.danger){
      this.finish+=DT
      if(this.finish>.38){
        this.result=this.judge()
        if(this.result.kind==='hit')this.streak=0
        else if(this.result.kind!=='safe'){this.streak++;this.peak=Math.max(this.peak,this.streak)}
        this.finish=0
      }
    }else this.finish=0
  }
}
