import {Game} from './game.ts'
import {fresh} from './save.ts'
import {Key,empty,tapped,type Frame} from './controls.ts'
import {platforms,standing} from './physics.ts'
import {settle} from './player.ts'
import {W,H,DT,FLOOR as F} from './math.ts'
import type {Ability,Room,Zone,Surface,ObjectDef,Settings} from './model.ts'

type Plan={zone:Zone;view:string;start:[number,number];mark:[number,number];hint:string;target:string}
const key='lesson.solved'
export const studies:Record<Ability,Plan>={
  drift:{zone:'quay',view:'stillport',start:[143,F],mark:[329,F],hint:'向右靠近红幕，按 {dash} 穿过',target:'穿过红潮幕'},
  wing:{zone:'garden',view:'bloom',start:[143,F],mark:[332,110],hint:'按住 {jump} 起跳，到最高处松开再按 {jump}',target:'跳上花台'},
  plunge:{zone:'foundry',view:'crucible',start:[214,156],mark:[235,F],hint:'按 {jump} 跳起，按住 {down} 并按 {attack}',target:'击碎金纹地板'},
  thread:{zone:'reef',view:'whalesong',start:[128,F],mark:[365,120],hint:'星环亮起时按 {hook}，脱钩后向右移动',target:'借星环跃上石台'},
  trace:{zone:'opera',view:'enpointe',start:[141,F],mark:[307,F],hint:'左边踏板按 {trace} 留影，走到另一只蝴蝶上',target:'同时踩住两只蝴蝶'},
  carp:{zone:'palace',view:'porcelain',start:[108,159],mark:[349,F],hint:'入水后向右游，靠近鱼纹闸按 {dash}',target:'以鲤身撞碎鱼纹闸'},
  wick:{zone:'lamplit',view:'lamplit',start:[122,F],mark:[324,98],hint:'向右跳起，靠近纸灯时挥剑 {attack}，借力踏上高台',target:'踏灯跃上高台'},
  chime:{zone:'library',view:'study',start:[139,F],mark:[345,F],hint:'面向右侧，按 {art} 用逐浪敲响白钟',target:'敲响白钟'}
}
// These isolated stages have neither exits nor cells on the world map.
// Their geometry and switches are drawn and simulated by the actual game.
export function studyRoom(k:Ability):Room{
  const plan=studies[k],id='lesson.'+k
  const r:Room={id,name:plan.target,zone:plan.zone,vista:plan.view,scheme:'lesson',
    gridX:0,gridY:0,w:W,h:H,surfaces:[],objects:[],exits:[],spawns:[],hazards:[]}
  const add=(kind:Surface['kind'],x:number,y:number,w:number,h:number,patch:Partial<Surface>={})=>{
    r.surfaces.push({id:id+'#'+r.surfaces.length,x,y,w,h,kind,oneWay:kind==='ledge',period:0,phase:0,dx:0,dy:0,...patch})
  }
  const prop=(kind:ObjectDef['kind'],x:number,y:number,style?:string)=>{
    r.objects.push({kind,x,y,id:id+'.'+r.objects.length,value:key,style})
  }
  add('floor',0,F,W,H-F)
  switch(k){
    case 'drift':add('veil',236,0,17,F);break
    case 'wing':add('ledge',268,110,128,12);break
    case 'plunge':
      add('glass',158,156,158,18,{key,breakable:'plunge'})
      add('stone',0,156,158,H-156);add('stone',316,156,164,H-156);break
    case 'thread':
      prop('star',281,102)
      add('ledge',314,120,132,12);break
    case 'trace':
      prop('plate',141,F,'pair');prop('plate',307,F,'pair')
      add('door',390,0,32,F,{key});break
    case 'carp':
      add('stone',0,159,165,H-159)
      r.pools=[{x:164,y:158,w:W-164,h:68,dx:0,dy:0,period:0,phase:0}]
      add('seal',274,143,22,F-143,{key,style:'koi',breakable:'ram'})
      prop('glaze',73,159,'font');break
    case 'wick':
      prop('votive',219,132)
      add('ledge',279,98,159,12)
      break
    case 'chime':
      prop('bell',290,F-25,'silver')
      add('door',372,0,29,F,{key});break
  }
  return r
}
const right=Key.right
// Short, deterministic 120 Hz input tapes. A successful demonstration
// must pass ordinary collisions and satisfy exactly the player's goal.
export function demonstration(k:Ability,tick:number):number{
  const n=tick-71
  if(n<0)return 0
  switch(k){
    case 'drift':return (n<96?right:0)|(n===50?Key.dash:0)
    case 'wing':return (n<131?right:0)|(n<44||n>=50&&n<69?Key.jump:0)
    case 'plunge':return n<30?Key.jump:n<45?Key.down|Key.attack:0
    case 'thread':return (n===0?Key.hook:0)|(n>15&&n<99?right:0)
    case 'trace':return n===0?Key.trace:n>=54&&n<=168?right:0
    case 'carp':return (n<120?right:0)|(n===77?Key.dash:0)
    case 'wick':return (n<137?right:0)|(n<51?Key.jump:0)|(n===45?Key.attack:0)
    case 'chime':return n===0?Key.art:0
  }
}
class LessonGame extends Game{
  override commit(){this.dirty=false;return true}
  override reveal(){}
}
const control=Key.left|Key.right|Key.up|Key.down|Key.jump|Key.attack|Key.art|Key.dash|Key.trace|Key.hook|Key.parry
export class Etude {
  ability:Ability
  room:Room
  settings:Settings
  g!:Game
  get slow(){return this.demo}
  demo=true
  tick=0
  used=false
  solved=false
  timeAfter=0
  held=0
  shown=0
  lastMask=0
  lastAt=0
  neutral=false
  constructor(k:Ability,settings:Settings){
    this.ability=k;this.settings=settings
    this.room=studyRoom(k)
    this.again(true)
  }
  again(auto=false){
    const s=fresh()
    s.flags={opened:true,drift:true,twin:true,[this.ability]:true}
    s.current='mirror'
    s.seed=327
    const g=this.g=new LessonGame(s,this.settings)
    g.room=this.room;g.list=platforms(this.room,s)
    g.partner=null;g.introTime=0;g.time=1;g.dirty=false
    const p=g.p
    settle(p,...studies[this.ability].start);p.face=1;p.inv=0
    standing(p,g.list);g.camera.snap(p,g.room)
    this.tick=this.held=this.shown=this.lastMask=this.lastAt=this.timeAfter=0
    this.neutral=false
    this.used=this.solved=false
    this.demo=auto
  }
  success(){
    const {g,ability:k}=this,p=g.p
    if(k==='drift')return p.x>262
    if(k==='wing'||k==='thread'||k==='wick')return !!(this.used&&p.grounded&&p.floor?.kind==='ledge')
    return !!g.s.flags[key]
  }
  step(f:Frame=empty){
    if(tapped(f,'heal')){this.again();return}
    if(tapped(f,'map')){this.again(true);return}
    if(!f.axis&&!(f.held&control))this.neutral=true
    if(this.demo&&(f.press&control||this.neutral&&Math.abs(f.axis)>.34))this.again()
    if(this.solved){
      this.timeAfter+=DT
      if(this.demo&&this.timeAfter>=.78){this.again();return}
    }
    if(this.demo){
      const held=demonstration(this.ability,this.tick)
      const axis=held&right?1:0
      f={held,press:held&~this.held,release:this.held&~held,axis}
    }else f={held:f.held&control,press:f.press&control,release:f.release&control,axis:f.axis,flick:f.flick}
    const g=this.g
    this.held=f.held
    this.shown=f.held
    if(f.press&control){this.lastMask=f.press&control;this.lastAt=this.tick}
    if(this.tick-this.lastAt<27)this.shown|=this.lastMask
    this.tick++
    const before=g.sounds.length
    g.step(DT,f)
    if(this.ability==='wick'&&g.lamps.hits>0||this.ability==='wing'&&g.p.wings>0||this.ability==='thread'&&g.p.hook)this.used=true
    if(this.ability==='chime'&&g.p.spellCD<=0)g.restore()
    if(!this.solved&&this.success()){
      this.solved=true
      if(!this.demo){
        g.sound('accept',g.p.x,.83,1.12)
        g.burst(g.p.x,g.p.y-21,'#ffe5a3',14,97,'glint',-1.57,4.3,22,2,.59)
        g.vibrate(.23,63)
      }
    }
    if(this.demo){
      // Keep the sound of the mechanism, but never rumble during playback.
      g.controller=null
      for(let i=before;i<g.sounds.length;i++)g.sounds[i].vol=(g.sounds[i].vol??1)*.54
      if(!this.solved&&this.tick>430)this.again()
    }
  }
}
