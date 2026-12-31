import {Game} from './game.ts'
import {fresh} from './save.ts'
import {type Frame,Key,empty,tapped} from './controls.ts'
import {names,impressions,standard,endingMark,type Stroke} from './swordbook.ts'
import {DT,clamp,hit,lerp,sat,sign,smooth,FLOOR as F} from './math.ts'
import {strikeStart,strikeEnd} from './timing.ts'
import {strikeBox,hurtHero} from './combat.ts'
import {weapons,arts,hpMax} from './catalog.ts'
import {core} from './physics.ts'
import {forms} from './forms.ts'
import type {Save,Settings,Attack} from './model.ts'

class Stage extends Game{
  override commit(){this.dirty=false;return true}
  override reveal(){}
  override objectStep(){}
  override visible(){return false}
  override checkExit(){this.p.x=clamp(this.p.x,21,459)}
  override die(){this.p.hp=1}
}
const allowed=Key.left|Key.right|Key.down|Key.up|Key.jump|Key.attack|Key.dash|Key.parry
export const keyStrokes=['还剑','错身','松手']
type Line={art:string;who:string;text:string}
const prologue:Line[]=[
  {art:'veilChoice',who:'绯',text:'面具的眼孔很小。我只看得见她的右手。'},
  {art:'pledge',who:'绯',text:'那只手，有一年冬天，给我捂过一整夜的耳朵。'},
  {art:'rivalry',who:'绯',text:'连她下一剑要往哪儿去，我都知道。'}
]
const voices:Line[][]=[
  [{art:'twoHands',who:'绯',text:'我把剑架在她手腕上。只要再往里一推。'},
   {art:'twoHands',who:'弥洛',text:'你还在用拇指，给我垫着剑刃啊。'}],
  [{art:'softBlade',who:'绯',text:'我们擦肩的时候，她说，把头低下。'},
   {art:'softBlade',who:'绯',text:'我照做了。面具落在脚边，头发一根也没断。'}],
  [{art:'twoHands',who:'绯',text:'我松开手。头一回，她的手指没有跟着我松开。'},
   {art:'twoHands',who:'弥洛',text:'绯，你看。我们能做两件不同的事了。'}]
]
const shared:Line[]=[
  {art:'reed',who:'绯',text:'后来她问我，那一剑到底偏了多少。'},
  {art:'pledge',who:'绯',text:'半寸。刚好容得下，两个人的掌纹。'}
]
function cast(settings:Settings,mode:Save['mode'],fei:boolean){
  const s=fresh(0,mode)
  s.current='mirror';s.flags={opened:true,twin:true,drift:true,wing:true}
  s.start={x:fei?142:355,y:F};s.seed=119
  s.weapon=fei?'needle':'fork';s.charms=fei?['seal','kite']:[]
  const g=new Stage(s,settings)
  g.partner=null;g.newArea=g.roomTitle=g.introTime=0
  g.p.inv=0
  return g
}
// The recorded attacks retain their weapon, order and tempo. Wind-ups,
// range and recovery are staged around the new player's movement.
export class OtherHand{
  g:Stage
  other:Stage
  parent:Save
  record:()=>void
  own:boolean
  moves:Stroke[]
  index=0
  time=0
  result=-1
  picked=-1
  row=0
  story:Line[]|undefined=prologue
  age=0
  finished=false
  slow=false
  errors=0
  turns=0
  start=355
  aim=355
  face=-1
  handled=false
  caught=false
  settled=0
  clear=0
  lost=false
  hint=''
  constructor(parent:Save,settings:Settings,record:()=>void=()=>{}){
    this.parent=parent;this.record=record
    this.g=cast(settings,parent.mode,true)
    this.other=cast(settings,parent.mode,false)
    const notes=impressions(parent)
    this.own=!!notes.length
    const score=notes.length?notes:standard
    // A complete phrase of six answers and a final unopposed gesture.
    // Keep the last stroke which won the real duel even on a long record.
    this.moves=Array.from({length:7},(_,i)=>score[(Math.max(0,score.length-7)+i)%score.length])
    if(score.length<7)this.moves[6]=score.at(-1)!
  }
  get move(){return this.moves[this.index]}
  get title(){const m=this.move;return m.art?arts[m.art].name:m.skill?forms[m.skill].name:names[m.kind]}
  get page(){return this.story?.[this.row]}
  get visible(){return this.g.settings.texts>=3?999:Math.floor(Math.max(0,this.age-.05)*31*this.g.settings.texts)}
  get last(){return this.index===6}
  get assisted(){return this.parent.mode==='story'||this.errors>=3}
  get high(){return !this.move.art&&(this.move.kind==='dive'||this.move.kind==='fall')}
  get duration(){return (this.last?2.65:1.05+clamp(this.move.delay,.14,.9)*.48+(this.index===0?.86:0))+(this.assisted?.37:0)}
  get wait(){return this.duration-this.time}
  get text(){
    if(this.hint)return this.hint
    if(this.last)return this.picked<0?'最后一剑　　{parry} 还剑　　{dash} 错身　　松开双手':'已选「'+keyStrokes[this.picked]+'」　　{parry} 还剑　{dash} 错身　{attack} 松手'
    if(this.assisted)return '按住 {parry} 接剑，或在她收招时挥剑'
    if(this.handled)return '在她收招时，靠近按 {attack} 接第二下'
    return this.move.art?'银弦落下时 {parry} 格返奏术，或 {dash} 穿过':'金环相合时 {parry} 格返，或 {dash} 穿过剑锋'
  }
  forward(skip=false){
    if(!this.story||!this.page||this.age<.14)return
    if(!skip&&this.visible<this.page.text.length){this.age=3;return}
    if(!skip&&++this.row<this.story.length){this.age=0;this.g.sound('cursor');return}
    if(this.result>=0){this.finished=true;return}
    this.story=undefined;this.time=this.age=this.row=0
    this.begin()
  }
  private begin(){
    const q=this.other.p,p=this.g.p
    this.time=0;this.picked=-1;this.handled=this.caught=this.lost=false;this.hint=''
    this.settled=this.clear=0
    this.start=q.x;this.aim=p.x
    this.face=Math.abs(q.x-p.x)>5?sign(p.x-q.x):p.x<240?-1:1
    q.pose='ready';q.swing=null;q.run=q.age=0;q.face=this.face
    this.other.s.weapon=this.move.weapon
    p.inv=p.hurt=0
    if(this.last){p.swing=null;p.parry=p.counter=p.swingBuffer=p.dash=p.dashBuffer=0;p.vx=p.vy=0;p.face=sign(q.x-p.x)}
    this.g.sound(this.last?'pairKnock':'knock',q.x,.82)
    this.turns++
  }
  private end(choice:number){
    if(this.result>=0)return
    this.result=choice
    const k=endingMark+choice
    if(!this.parent.events.includes(k)){
      this.parent.events.push(k);this.record()
    }
    this.g.sound('pairKnock');this.g.vibrate(.31,88,'chime')
    this.story=[...voices[choice],...shared];this.age=this.row=0
  }
  private answer(how:string){
    if(this.caught||this.settled>0)return
    this.caught=true;this.handled=true;this.hint=how
    const g=this.g,p=g.p,q=this.other.p
    const star=clamp((p.x+q.x)/2,27,453)
    g.sound('pairKnock',star,.68);g.vibrate(.39,75,'parry')
    g.freeze(.061);g.shake(1.44)
    g.ring(star,F-26,'#fff1bb',51,.31)
    g.impact(star,F-21,this.face,'#ffedbd',true,'bronze','duet')
    g.burst(star,F-20,'#ffdc88',12,156,'glint')
    g.p.hp=Math.min(hpMax(g.s),p.hp+10)
    this.settled=.735
  }
  private fail(){
    this.errors++;this.lost=true;this.settled=.99
    this.hint=this.errors>=3?'再来一次。按住 {parry}，我陪你数。':'这一剑，再来一次。等金环合上。'
    this.g.sound('knock',undefined,.56,.71)
  }
  private moveOther(){
    const {other:h,g}=this,q=h.p,p=g.p,m=this.move,w=this.wait
    const high=this.high
    if(w>.31){
      this.face=Math.abs(p.x-q.x)<17?(p.x<240?-1:1):sign(p.x-q.x)
      this.aim=clamp(p.x+(high&&!this.last?0:-this.face*(this.last?44:m.art?101:32)),21,459)
      if(!high&&(this.face===1&&p.x<54||this.face===-1&&p.x>426)){
        this.face*=-1
        this.aim=clamp(p.x-this.face*(m.art?101:32),21,459)
      }
    }
    q.face=this.face;q.age+=DT
    const start=smooth((this.time-.11)/(this.duration-.31))
    q.x=lerp(this.start,this.aim,start)
    q.y=F-(high&&!this.last?Math.sin(Math.PI*sat((.84-w)/.84))*89:0)
    if(w>0){
      q.pose=w<.43?'guard':start<.986?'run':'ready'
      if(high&&w<.84&&!this.last)q.pose=w>.42?'jump':'falling'
      q.run=(q.run+DT*2.54)%1
      if(w<=.31&&w+DT>.31)g.sound(m.art?'bell':'guard',q.x,.54,1.15)
      return
    }
    if(this.last)return
    if(m.art){
      q.pose='cast'
      if(!this.handled)g.sound('cast'+m.art,q.x,.63)
    }else{
      const duration=.396
      const a:Attack=q.swing??{kind:m.kind,weapon:m.weapon,skill:m.skill,dir:this.face,hits:new Set(),ground:!high,accent:false,fired:true,duration,t:0,serial:this.turns}
      a.t=-w+strikeStart(a.kind)*duration
      q.swing=a.t>=duration?null:a
      q.pose=q.swing?a.kind:'ready';q.age=sat(a.t/duration)
      if(!this.handled)g.sound('swing',q.x)
    }
  }
  private respond(){
    const {g,other}=this,p=g.p,q=other.p
    if(this.handled||this.last)return
    this.handled=true
    const a=q.swing
    const inReach=this.move.art?Math.abs(p.x-q.x)<=147&&p.y>F-55:
      a&&hit(strikeBox(q,a,weapons[this.move.weapon].reach),core(p))
    if(p.dash>0&&Math.abs(p.x-q.x)<121){this.answer('错身　·　她的剑慢了半寸');return}
    if(!inReach)return
    const parry=g.s.parries
    hurtHero(g,21,q.x,q.y-22,'mirror.left',true)
    if(g.s.parries>parry)this.answer('接住了　·　还记得啊')
    else if(p.hurt>0)this.fail()
  }
  private attack(){
    const p=this.g.p,a=p.swing,q=this.other.p
    if(!a||!a.fired||a.t/a.duration>strikeEnd||this.settled||!this.handled)return
    if(hit(strikeBox(p,a,weapons[a.weapon??this.g.s.weapon].reach),core(q)))this.answer('应剑　·　第二下')
  }
  step(f:Frame=empty){
    if(this.finished)return
    this.age+=DT
    if(this.story){if(f.press&(Key.jump|Key.attack|Key.use|Key.ok|Key.map))this.forward(tapped(f,'map'));return}
    if(tapped(f,'map')){
      this.index=this.errors=this.turns=0
      this.g=cast(this.g.settings,this.parent.mode,true)
      this.other=cast(this.g.settings,this.parent.mode,false)
      this.begin();return
    }
    const {g}=this,p=g.p,q=this.other.p
    if(g.timeStop>0){g.step(DT,empty);return}
    if(this.settled>0){
      this.settled-=DT;this.clear+=DT
      // Let the catch settle back onto stone. Never lock either body in
      // an airborne pose while the next measure is counting in.
      const drift=this.clear>.26&&this.caught?f.held&(Key.left|Key.right):0
      g.step(DT,{...empty,held:drift,axis:drift?f.axis:0})
      q.y=lerp(q.y,F,.18)
      if(this.caught){q.pose=this.clear<.23?'hurt':'ready';q.swing=null}
      else if(q.swing){
        q.swing.t+=DT
        q.age=sat(q.swing.t/q.swing.duration)
        if(q.age>=1){q.pose='ready';q.swing=null}
      }
      if(this.settled<=0){
        if(!this.lost)this.index++
        else{p.hp=hpMax(g.s);p.hurt=0}
        this.begin()
      }
      return
    }
    this.time+=DT
    if(this.last){
      const choice=tapped(f,'attack')?2:tapped(f,'dash')?1:tapped(f,'parry')?0:-1
      if(choice>=0&&this.picked!==choice){
        this.picked=choice
        g.sound('knock',p.x,.72,[1.1,.85,.66][choice])
        g.ring(p.x,p.y-22,['#ffdf9e','#8cf3fc','#ffecc0'][choice],24,.23)
      }
    }
    const keep=this.last?0:allowed
    let press=f.press&keep
    if(this.assisted&&!this.last&&this.wait<.125&&this.wait>=0&&f.held&Key.parry&&!p.parry&&!p.parryCD)press|=Key.parry
    g.step(DT,{held:f.held&keep,release:f.release&keep,press,axis:this.last?0:f.axis,flick:this.last?0:f.flick})
    this.other.animTime=g.animTime
    this.moveOther()
    if(this.wait<=0){
      if(this.last){
        const guard=p.parry>0||f.held&Key.parry
        const dodge=p.dash>0||f.held&Key.dash
        this.end(this.picked>=0?this.picked:guard?0:dodge?1:2)
        return
      }
      this.respond();this.attack()
      if(!this.caught&&!this.lost&&this.wait<-.84)this.fail()
    }
  }
}
