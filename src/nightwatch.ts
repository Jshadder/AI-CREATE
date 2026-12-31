// A night in Fei's hands. Checkpoints store only a chapter number and a
// ticket punch. No live bodies, room ids or mutable combat data cross over.
import {Game} from './game.ts'
import {fresh} from './save.ts'
import {Key,empty,tapped,type Frame} from './controls.ts'
import {platforms,standing} from './physics.ts'
import {settle} from './player.ts'
import {spawnMob} from './foes.ts'
import {hurtMob} from './combat.ts'
import {atk} from './catalog.ts'
import {DT,TAU,sat,lerp,smooth} from './math.ts'
import {beat} from './companion.ts'
import {breakable,scatter} from './splinters.ts'
import {Vitals} from './vitals.ts'
import {feast,itinerary,path,type Mark} from './westbank.ts'
import {handAt,heightOf} from './sluices.ts'
import type {Nocturne} from './movements.ts'
import type {Save,Settings,Mob,ObjectDef} from './model.ts'

export const tickets=[
  {room:'quay',bit:1,name:'阿沅',text:'到站要叫醒我。上回我坐到了终点。'},
  {room:'crowns',bit:2,name:'小野',text:'我带了一只猫。它不占座。'},
  {room:'under',bit:4,name:'豆子',text:'娘说，听见我敲三下就来开门。'}
]
const token='nocturne/'
export function readWatch(s:Pick<Save,'events'>){
  const key=s.events.find(k=>/^nocturne\/[0-5]\/[0-7]$/.test(k))?.split('/')
  const page=key?Number(key[1]):0,bits=key?Number(key[2]):0
  const complete=page===itinerary.length
  return {page,bits,complete,start:complete?0:page,count:tickets.filter(x=>x.bit&bits).length}
}
interface Say {art:string;who:string;text:string;sound?:string}
const letters={
  ticket:[
    {art:'fareTicket',who:'洛笙',text:'绯，帮我把表带给弥洛。告诉她，明天日出前来塔门口接我。',sound:'watch'},
    {art:'fareTicket',who:'绯',text:'你舍得借给我了？上次我按了一下，那滴雨在半空中挂到天亮。'},
    {art:'fareTicket',who:'洛笙',text:'表只能留住一刻。若把时间留给别处，那滴雨就会落地。'},
    {art:'fareTicket',who:'绯',text:'嘘……你听。一下，两下……三下。是渡船那边。',sound:'threeKnocks'}
  ],
  breath:[
    {art:'lifeboat',who:'绯',text:'小声点儿，能站起来的都到窗边来。数到几了？',sound:'knock'},
    {art:'lifeboat',who:'豆子',text:'十一。'},
    {art:'lifeboat',who:'绯',text:'你数自己了吗？'},
    {art:'lifeboat',who:'豆子',text:'……十二。姐姐，水太冷了，我吸不上气。'}
  ],
  promise:[
    {art:'lifeboat',who:'绯',text:'就这一口气。你先替我留着。',sound:'watch'},
    {art:'lifeboat',who:'绯',text:'我去开闸。在船靠岸以前，我不会再碰一下表冠。'}
  ],
  mask:[
    {art:'veilChoice',who:'绯',text:'一个人跑不赢自己的剑光。要是弥洛在……'},
    {art:'veilChoice',who:'绯',text:'十岁那年，我们说好要吓一吓洛笙。我在水下，她在岸上，同时敲了窗。',sound:'knock'},
    {art:'veilChoice',who:'绯',text:'洛笙只听见了一声。'},
    {art:'veilChoice',who:'绯',text:'弥洛，你一定会来拿表。我也一定会站在你面前。'},
    {art:'veilChoice',who:'绯',text:'明天，能不能别叫我的名字。'}
  ]
} satisfies Record<string,Say[]>
type Page=keyof typeof letters
const control=Key.left|Key.right|Key.up|Key.down|Key.jump|Key.attack|Key.dash|Key.parry|Key.heal
const next=Key.ok|Key.jump|Key.attack|Key.use
const windowTime=5.4
class FeiGame extends Game {
  stroke=''
  override commit(){this.dirty=false;return true}
  override reveal(){}
  override objectStep(){}
  override kill(m:Mob){this.s.kills++;if(m.kind==='chorus')this.mend(8)}
  override ringBell(o:ObjectDef){if(o.style==='single')this.stroke=o.value||''}
}
interface Answer {high:boolean;age:number;x:number;y:number;end:number;start:number;delay:number}
export class NightWatch {
  slow=false
  finished=false
  g!:FeiGame
  vitals=new Vitals()
  parent:Save
  settings:Settings
  record:()=>void
  leg=0
  bits=0
  book?:Page
  row=0
  age=0
  caption=''
  captionFor=0
  ready=false
  wave=0
  failed=0
  cast=0
  soaked=0
  fromX=0
  failures=0
  letter?:typeof tickets[number]
  reading=0
  shot?:Answer
  struck=new Set<string>()
  silks=new Map<string,number>()
  drift=0
  constructor(parent:Save,settings:Settings,record:()=>void=()=>{},from=readWatch(parent).start){
    this.parent=parent;this.settings=settings;this.record=record
    const progress=readWatch(parent)
    this.bits=progress.bits
    this.enter(itinerary[from]&&from<=progress.page?from:progress.start,true)
  }
  get place(){return itinerary[this.leg]}
  get data(){return path[this.place]}
  get line():Say|undefined{return this.book?letters[this.book][this.row]:undefined}
  get glyphs(){return this.settings.texts>=3?999:this.line?Math.max(0,Math.floor((this.age-.06)*31*this.settings.texts)):0}
  get valid(){return this.place==='quay'||this.place==='crowns'}
  get stopped(){return (this.g.pulses[feast]||0)/windowTime}
  get frozen(){return this.place==='under'||this.place==='reply'||this.book==='promise'}
  get movement():Nocturne{
    if(this.book==='promise'||this.book==='mask'||this.place==='reply'&&(this.g.s.flags.crossedWest||this.shot))return 'still'
    if(this.place==='quay')return 'visitor'
    if(this.place==='crowns'||this.place==='ship')return 'boarding'
    return 'waltz'
  }
  get canKeep(){return this.ready&&Math.abs(this.g.p.x-240)<63&&this.g.p.y>=174}
  get text(){
    const {g,place:k}=this,p=g.p
    if(g.dead||g.respawnTimer)return ''
    if(this.letter&&this.reading>0)return this.letter.name+'　「'+this.letter.text+'」'
    if(this.shot)return this.shot.age<this.shot.delay?'……':this.shot.high?'那边没有人。':'传回来的，还是我自己的声音。'
    if(this.captionFor>0)return this.caption
    if(k==='reply'){
      if(!g.s.flags.crossedWest)return p.y>160?'跳上左边的短台，按 {attack} 敲西闸':'靠近悬钟，按 {attack} 送出剑光'
      if(p.x<377)return '从台上向右 {dash} 穿过绸结，去敲东闸'
      return '落到地面，按 {attack} 敲东闸'
    }
    if(k==='ship'){
      if(this.ready)return this.canKeep?'{art} 留住最后一口气':'走到船舱正中，举起怀表'
      return g.time>5&&this.wave===0||Math.floor(g.time/6)%2?'{jump} 起跳斩击，或用 {art} 把音符化为生命':'{attack} 斩断残声　　{dash} 掠影　　{parry} 格返'
    }
    if(k==='under')return p.x>821?'迎着红幕按 {dash}，穿过去':'从岸边起跳，向右 {dash} 刺穿红绸结，连续借力'
    if(k==='quay'&&p.x<463)return p.x<102?'向西，赶往双闸':'按 {dash} 使出掠影，穿过敌人和红幕'
    if(k==='crowns'&&p.x<201)return '向西，登上渡船'
    if(this.stopped)return '{jump} 踩住凝结的水珠　　{art} 再次停表'
    return '{art} 停住水珠，让它们凝成阶梯'
  }
  private save(page:number){
    const before=readWatch(this.parent)
    const line=token+Math.max(before.page,page)+'/'+this.bits
    if(this.parent.events.includes(line))return
    this.parent.events=this.parent.events.filter(k=>!k.startsWith(token))
    this.parent.events.push(line)
    this.record()
  }
  private say(line:string,seconds=2.06){this.caption=line;this.captionFor=seconds}
  private enter(leg:number,first=false,repeat=false){
    this.leg=leg
    const q=this.data
    const s=fresh(0,this.parent.mode)
    s.flags={opened:true,drift:true,twin:true}
    s.level=9;s.weapon='needle';s.rank.needle=2;s.inventory.push('needle','kite')
    s.charms=['kite'];s.current='mirror';s.seed=1989+leg
    const g=this.g=new FeiGame(s,this.settings)
    g.room=q.room;g.list=platforms(q.room,s)
    g.roomStart={x:q.at,y:q.y}
    g.partner=null;g.boss=null;g.introTime=g.time=g.newArea=g.roomTitle=g.bossArrival=0
    g.restore();g.p.vials=1;settle(g.p,q.at,q.y);g.p.face=q.toward
    standing(g.p,g.list);g.camera.snap(g.p,q.room)
    g.mobs=q.room.spawns.map(o=>spawnMob(g,o))
    this.vitals.init(g)
    this.age=this.soaked=this.failed=this.wave=this.cast=this.reading=this.drift=0
    this.ready=false;this.shot=this.book=this.letter=undefined
    this.struck.clear();this.silks.clear()
    this.say(q.line,repeat?0:1.97)
    if(!repeat)this.failures=0
    if(!repeat&&!first)this.save(leg)
    if(first&&!leg)this.scene('ticket')
    else if(!repeat)g.sound(leg===2?'threeKnocks':'open',undefined,.7)
  }
  private scene(k:Page){
    this.book=k;this.row=0;this.age=0
    const sound=this.line?.sound
    if(sound)this.g.sound(sound)
  }
  forward(skip=false){
    const key=this.book
    if(!key||this.age<.116)return
    if(!skip&&this.glyphs<this.line!.text.length){this.age=3.85;return}
    if(!skip&&++this.row<letters[key].length){
      this.age=0;this.g.sound(this.line?.sound||'cursor',undefined,this.line?.sound?.82:.49);return
    }
    this.book=undefined;this.age=0
    if(key==='ticket'){this.g.sound('threeKnocks',63,.82);return}
    if(key==='breath'){this.ready=true;this.captionFor=0;this.g.sound('watch');return}
    if(key==='promise'){this.enter(3);return}
    this.save(itinerary.length)
    this.finished=true;this.g.sound(this.bits===7?'pairKnock':'knock')
  }
  private hold(){
    const {g}=this,p=g.p
    this.cast=.347
    g.pulses[feast]=windowTime;g.sound('watch',p.x)
    g.burst(p.x,p.y-37,'#92e9ff',16,123,'droplet',-Math.PI/2,TAU,145)
    g.ring(p.x,p.y-28,'#beefff',41,.37);g.vibrate(.17,43)
    for(const pl of g.list)if(pl.key===feast&&Math.abs(pl.x-p.x)<350){
      g.ring(pl.x+pl.w*.5,pl.y,'#f5fabe',22,.26)
      g.burst(pl.x+pl.w*.5,pl.y,'#d3f9ff',8,79,'glint')
    }
    this.captionFor=0
  }
  private thrust(){
    const {g}=this,p=g.p
    if(p.dash<=0){this.struck.clear();return}
    const d=p.dashFace
    for(const m of g.mobs){
      if(m.dead||this.struck.has(m.id)||Math.abs(p.x+d*16-m.x)>23+m.w/2||Math.abs(p.y-20-m.y+m.h*.5)>m.h*.5+8)continue
      this.struck.add(m.id)
      if(hurtMob(g,m,atk(g.s)*.96,d,'partner',true)){
        g.sound('slash',m.x,.71,1.22);g.freeze(.025);g.vibrate(.19,53)
      }
    }
    for(const a of this.data.marks){
      if(a.kind!=='silk'||this.struck.has(a.id)||Math.abs(p.x+20*d-a.x)>27||Math.abs(p.y-22-a.y)>55)continue
      this.struck.add(a.id)
      this.silks.set(a.id,g.time)
      p.dash=Math.max(p.dash,.27);p.inv=Math.max(p.inv,.31)
      p.dashAir=false;p.dashCooldown=0
      this.drift=.274
      g.sound('release',a.x,.69,1.05+.057*this.struck.size);g.vibrate(.28,53)
      g.ring(a.x,a.y,'#ffb198',29,.286)
      g.burst(a.x,a.y,'#ff7a91',11,131,'petal',-1.14,TAU,123,2.26,.63)
    }
  }
  private punch(a:Mark){
    const slip=tickets.find(b=>b.room===this.place)
    if(!slip||this.bits&slip.bit)return
    this.bits|=slip.bit;this.letter=slip;this.reading=3.34
    const g=this.g
    this.save(this.leg)
    g.mend(16)
    g.sound('accept',a.x,.83,1.26);g.ring(a.x,a.y,'#fff4cb',29,.413)
    g.burst(a.x,a.y,'#ffdc77',16,79,'star',-1.57,TAU,39)
  }
  private deck(f:Frame){
    const g=this.g,p=g.p
    if(this.ready){
      if(tapped(f,'art')||tapped(f,'use')){
        if(this.canKeep){
          g.vibrate(.36,155);this.scene('promise')
        }else this.say('靠近中间的灯，再按 {art} 停住怀表。',1.42)
      }
      return
    }
    if(tapped(f,'art')&&this.soaked<=0){
      this.soaked=2.62;this.cast=.264
      g.sound('watch',p.x);g.ring(p.x,p.y-25,'#caffff',81,.39)
      g.burst(p.x,p.y-28,'#97e7ff',13,102,'star');g.vibrate(.16,68)
      let count=0
      for(const q of g.shots)if(q.life>0&&breakable(q)){
        scatter(g,q,'hymn');count++
      }
      if(count){g.mend(Math.min(count*3,12));this.say('音符凝成水，落在你的手心。',1.19)}
      else this.say('等白色音符飞进舱里，再按 {art}。',1.42)
    }
    if(g.s.kills===this.wave||g.timeStop>0)return
    this.wave=g.s.kills
    const a=this.data.marks[this.wave-1]
    g.ring(a.x,a.y,'#ffecae',29,.37)
    g.sound('bell',a.x,.64,.76+.16*this.wave)
    if(this.wave===1){
      for(const [i,x] of [93,389].entries()){
        const m=spawnMob(g,{id:'adrift.'+i,kind:'chorus',dir:i?-1:1,x,y:i?172:168,leash:121})
        m.cooldown=.86+i*.72
        g.mobs.push(m)
        g.burst(x,m.y-13,'#bff6ff',12,81,'bubble')
      }
    }
    if(this.wave===3){
      g.shots=[];g.zones=[]
      this.scene('breath')
    }else this.say('窗边亮了 '+this.wave*4+' 盏灯。',1.12)
  }
  private call(f:Frame){
    const g=this.g,p=g.p,high=!g.s.flags.crossedWest
    const x=handAt(high),y=heightOf(high)
    const close=Math.abs(p.x-x)<41&&Math.abs(p.y-22-y)<26
    const sword=g.stroke===(high?'west':'east')
    g.stroke=''
    if(!sword&&!(close&&(tapped(f,'use')||p.swing?.fired&&Math.abs(p.x-x)<25)))return
    if(Math.abs(p.y-22-y)>31)return
    const bell=g.room.objects.find(o=>o.style==='sleep'&&(o.x<500)===high)!
    this.fromX=g.camera.x
    g.castLights[g.room.objects.find(o=>o.style==='single'&&o.x===x)!.id]=.86
    this.shot={age:0,x,y,high,start:x,end:bell.x,delay:beat+(bell.x-x)/302}
    g.sound('knock',x);g.sound('bell',x,.74,high?1.13:.93)
    g.ring(x,y,'#ffceb1',29,.36);g.vibrate(.31,69)
    this.captionFor=0
  }
  private silence(){
    const g=this.g,b=this.shot!
    const a=b.age+=DT
    const f=sat((a-beat)/(b.delay-beat))
    b.x=lerp(b.start,b.end,f);b.y=lerp(heightOf(b.high),201,f)-Math.sin(f*Math.PI)*24
    if(!b.high)g.camera.x=lerp(this.fromX,398,smooth((a-.09)/.91))
    if(a>=b.delay&&a-DT<b.delay){
      g.ring(b.x,b.y,'#cfefff',35,.77)
      g.burst(b.x,b.y,'#adceff',7,42,'star')
    }
    if(a<b.delay+1.39)return
    this.shot=undefined
    if(!b.high){this.scene('mask');return}
    g.turnOn('crossedWest');g.sound('lever',b.start,.58,.78)
    this.say('去试试东闸。',1.29)
  }
  step(f:Frame=empty){
    if(this.finished)return
    this.age+=DT
    const g=this.g,p=g.p,k=this.place
    if(this.book){
      if(f.press&next||tapped(f,'map'))this.forward(tapped(f,'map'))
      return
    }
    if(tapped(f,'map')){this.enter(this.leg,false,true);this.g.sound('open');return}
    if(g.dead>0||g.commands.length){
      if((this.failed+=DT)>=.83||tapped(f,'jump')){this.failures++;this.enter(this.leg,false,true);return}
      g.step(DT);return
    }
    this.soaked=Math.max(0,this.soaked-DT)
    this.reading-=DT;this.captionFor-=DT
    this.cast=Math.max(0,this.cast-DT);this.drift=Math.max(0,this.drift-DT)
    if(this.shot){
      g.step(DT)
      this.silence();return
    }
    if(this.valid&&tapped(f,'art')&&!this.cast&&!g.respawnTimer)this.hold()
    if(this.frozen&&tapped(f,'art')){g.sound('knock',p.x,.57,.78);this.say('表针不能再走了。',1.6)}
    const last=g.respawnTimer
    g.step(DT,{held:f.held&control,press:f.press&control,release:f.release&control,axis:f.axis,flick:f.flick})
    this.vitals.update(g,DT)
    if(g.respawnTimer&&!last){this.failures++;this.reading=this.captionFor=0}
    if(g.dead||g.respawnTimer||g.commands.length||g.timeStop>0)return
    this.thrust()
    for(const m of this.data.marks){
      if(m.kind==='ticket'&&Math.hypot(p.x-m.x,p.y-23-m.y)<25)this.punch(m)
    }
    if(k==='reply')this.call(f)
    else if(k==='ship')this.deck(f)
    else if(this.valid&&p.x<19&&f.axis<-.16||k==='under'&&p.x>g.room.w-19&&f.axis>.16)this.enter(this.leg+1)
  }
}
