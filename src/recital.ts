// The recital is a closed ruleset. A journey can open the door, but its
// progress, XP, consumables, playtime and even its RNG are never borrowed.
import {Game} from './game.ts'
import {fresh} from './save.ts'
import type {Book} from './save.ts'
import type {Save,Settings,BossKind,Weapon,Art,Charm,Difficulty,Mob} from './model.ts'
import type {Frame} from './controls.ts'
import {rooms} from './world.ts'
import {hpMax,mpMax,flaskMax,enemyMod} from './catalog.ts'
import {DT,clamp,seed} from './math.ts'

export const order:BossKind[]=['warden','orchid','anvil','siren','scribe','twin','prima','alcyon','chilong','lampholder','keeper','eclipse']
export const rounds=[
  {key:'lights',name:'开场 · 三盏灯',title:'拦住归路的人',list:order.slice(0,3),detail:'从海堤到玻璃温室，最后去迎接锻炉里的重锤。'},
  {key:'names',name:'第二幕 · 回声',title:'失落的名字',list:order.slice(3,6),detail:'海妖、抄写官和镜中客。对付倒影时，留心背后的空当。'},
  {key:'wings4',name:'幕间 · 四支舞',title:'针、羽、瓷与火',list:order.slice(6,10),detail:'留意提线，逆风与釉水。最后用长明灯绊住剪烛人。'},
  {key:'struck',name:'终曲 · 第十三响',title:'钟与海',list:order.slice(10),detail:'先接住司钟长的剑，再在无名海里追寻白钟。'},
  {key:'cycle12',name:'全曲 · 十二重奏',title:'整座城的回声',list:order,detail:'全十二场。依次挑战全部守门人，用有限的药瓶走完这一夜。'}
]
export const conditions:Difficulty[]=['normal','abyss','story']
export const stageOf=(id:BossKind)=>rooms.find(r=>r.boss===id)!
export const remembered=(slots:(Save|null)[])=>order.filter(k=>slots.some(s=>s&&(s.flags[k]||s.bestiary[k])))
export const available=(set:BossKind[],ids:BossKind[])=>set.every(k=>ids.includes(k))
type Kit={name:string;weapon:Weapon;art:Art;charms:Charm[];description:string}
export const kits:Kit[]=[
 {name:'守夜',weapon:'fork',art:'tide',charms:['seal','shellguard','kite'],description:'灵活格返，受击减伤'},
 {name:'炉火',weapon:'dirge',art:'ember',charms:['brine','ash','clapper'],description:'重剑破势，逆境强攻'},
 {name:'花雨',weapon:'coral',art:'petal',charms:['eye','thorn','brine'],description:'飞花追敌，暴击回血'},
 {name:'牵丝',weapon:'baton',art:'squall',charms:['thimble','lark','moon'],description:'留影折返，空中连闪'}
]
export interface Marks {
  ticks:number
  injuries:number
  guards:number
  chain:number
  health:number
  vials:number
  won:boolean
}
export interface Best {wins:number;time:number;hits:number;grade:number;kit:number}
export function readMark(book:Book,key:string):Best|null{
  const r=book.read('recital.'+key)
  if(!r||!Number.isInteger(r.time)||r.time<=0||!Number.isInteger(r.wins)||r.wins<1||!Number.isInteger(r.hits)||r.hits<0)return null
  return {time:r.time,hits:r.hits,wins:r.wins,grade:clamp(r.grade|0,0,3),kit:clamp(r.kit|0,0,kits.length-1)}
}
export function rating(row:Marks,size=1){
  if(!row.won)return 0
  if(!row.injuries)return 3
  if(row.injuries<=size*2)return 2
  return 1
}
export const stars=['未竟','落幕','华彩','无伤']
export function record(book:Book,run:Recital){
  if(!run.complete||run.awarded)return
  const val=run.total
  const old=readMark(book,run.key)
  const grade=rating(val,run.stages.length)
  run.fastest=!old||old.time>val.ticks
  run.bestGrade=!old||old.grade<grade
  const best:Best={wins:(old?.wins||0)+1,time:Math.min(old?.time??Infinity,val.ticks),hits:Math.min(old?.hits??Infinity,val.injuries),grade:Math.max(old?.grade||0,grade),kit:run.fastest?run.kit:old!.kit}
  run.awarded=true
  return book.write('recital.'+run.key,best)
}
export const scoreKey=(tab:number,first:number,mode:Difficulty)=>[tab?rounds[first].key:order[first],mode].join('.')
export function stopwatch(ticks:number){
  const cs=Math.round(ticks*DT*100)
  const two=(n:number)=>String(n).padStart(2,'0')
  return two(Math.floor(cs/6000))+':'+two(Math.floor(cs/100)%60)+'.'+two(cs%100)
}

export class Recital {
  stages:BossKind[]
  results:Marks[]=[]
  tab:number
  index:number
  kit:number
  mode:Difficulty
  awarded=false
  fastest=false
  bestGrade=false
  constructor(tab:number,index:number,kit:number,mode:Difficulty){
    this.tab=tab;this.index=index;this.kit=kit;this.mode=mode
    this.stages=tab?[...rounds[index].list]:[order[index]]
  }
  get key(){return scoreKey(this.tab,this.index,this.mode)}
  get current(){return this.stages[Math.min(this.results.length,this.stages.length-1)]}
  get done(){return this.results.length>0&&!this.results.at(-1)?.won||this.complete}
  get complete(){return this.results.length===this.stages.length&&!!this.results.at(-1)?.won}
  get total(){
    const sum:Marks={ticks:0,injuries:0,guards:0,chain:0,health:0,vials:0,won:false}
    for(const a of this.results){
      sum.ticks+=a.ticks
      sum.injuries+=a.injuries
      sum.guards+=a.guards
      sum.chain=Math.max(sum.chain,a.chain)
      sum.health=a.health;sum.vials=a.vials
      sum.won=a.won
    }
    return sum
  }
  restart(){return new Recital(this.tab,this.index,this.kit,this.mode)}
  prepare(){
    if(this.done)throw Error('Recital already ended')
    const z=this.current,room=stageOf(z),kit=kits[this.kit]
    const s=fresh(0,this.mode)
    s.seed=seed('duet.'+z)
    const fromLeft=(room.spawns.find(m=>m.kind===z)?.x||300)>217
    s.current=room.id;s.start={x:fromLeft?78:402,y:222}
    s.seen['boss.'+z]=true;s.seen['zone.'+room.zone]=true
    Object.assign(s.flags,{opened:true,drift:true,wing:true,thread:true,plunge:true,chime:true,trace:true,carp:true,wick:true,slot3:true})
    s.level=12;s.health=[4,0,3,4][this.kit];s.soul=[1,2,3,2][this.kit];s.shards=9;s.vials=0
    s.weapon=kit.weapon;s.art=kit.art;s.charms=[...kit.charms]
    s.inventory=[...new Set([s.weapon,s.art,...s.charms])]
    s.rank[s.weapon]=2
    const a=this.results.at(-1)
    s.savedHP=a?Math.min(hpMax(s),a.health+Math.round(hpMax(s)*.3)):hpMax(s)
    s.savedMP=mpMax(s)
    s.savedVials=a?Math.min(flaskMax(s),a.vials+(this.results.length%3===0?1:0)):flaskMax(s)
    return s
  }
}
// Late-game kits would otherwise skip the patterns of the opening encounters.
// All participants using a given difficulty face identical arrangements.
const hp:Record<BossKind,number>={warden:1840,orchid:2130,anvil:2420,siren:2650,scribe:2880,twin:2750,prima:3160,alcyon:3530,chilong:3620,lampholder:3440,keeper:4000,eclipse:4900}
export class RecitalGame extends Game {
  run:Recital
  target:BossKind
  ticks=0
  settled=false
  outcome?:Marks
  constructor(run:Recital,settings:Settings){
    super(run.prepare(),settings)
    this.run=run
    this.partner=null
    this.target=run.current
    this.newArea=this.roomTitle=0
    const b=this.boss!
    b.maxHP=b.hp=Math.round(hp[this.target]*enemyMod(this.s))
    b.pow=Math.max(23,b.pow)
    this.bossArrival=.29
  }
  override step(dt:number,f?:Frame){
    if(this.settled)return
    if(this.fight&&!this.outcome)this.ticks++
    super.step(dt,f)
  }
  // Saves, backup files, XP and story endings are outside the trial.
  override commit(){this.dirty=false;this.writeIn=0;return true}
  settleRound(won:boolean){
    if(!this.outcome){
      this.outcome={won,ticks:this.ticks,injuries:this.hitsTaken,guards:this.s.parries,chain:this.s.bestChain,health:this.p.hp,vials:this.p.vials}
      this.run.results.push(this.outcome)
    }
  }
  override grantVictory(){/* The result carries the HP and vials at the final hit. */}
  override die(){this.settleRound(false);super.die()}
  override onBossFall(m:Mob){
    this.settleRound(true)
    super.onBossFall(m)
  }
  override finishVictory(){
    super.finishVictory()
    this.commands.length=0
    this.settled=true
  }
}

