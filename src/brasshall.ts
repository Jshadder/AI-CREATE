import {Game} from './game.ts'
import {spawnMob} from './foes.ts'
import type {Room,Weapon,MinionKind,Save,Settings} from './model.ts'
import {hpMax,mpMax} from './catalog.ts'
import {DT,FLOOR as F,W,H} from './math.ts'
import {empty,tapped,Key,type Frame} from './controls.ts'
import {standing,platforms} from './physics.ts'
import {settle} from './player.ts'
import {fireShot} from './combat.ts'

// A private stage. The original save is only ever a blueprint. Every
// hit, heal, poison tick and reflected shot goes through normal combat.
const hall:Room={id:'oriole',name:'试剑台',zone:'nave',vista:'oriole',scheme:'brass',dark:-.076,
  w:W,h:H,gridX:0,gridY:0,exits:[],objects:[],spawns:[],hazards:[],
  surfaces:[{id:'plank',kind:'floor',x:0,y:F,w:W,h:H-F,period:0,phase:0,dx:0,dy:0,oneWay:false}]}
class Trial extends Game{
  override reveal(){}
  override commit(){this.dirty=false;return true}
  override die(){this.p.hp=1;this.p.inv=1}
}
const control=Key.left|Key.right|Key.up|Key.down|Key.attack|Key.jump|Key.art|Key.dash|Key.parry|Key.skill
const pool=1000000
export const sampleAt:Record<Weapon,number>={fork:88,needle:55,sabre:49,dirge:50,coral:90,baton:53,bluefin:49,tutor:68,reed:46,snips:65,glass:51}
function pattern(k:Weapon,tick:number){
  const n=tick-sampleAt[k]
  let bits=n===0?Key.skill:0
  if(k==='coral'&&tick===39)bits|=Key.attack
  if(k==='reed'&&n>=11&&n<34)bits|=Key.right|(n===11?Key.dash:0)
  if(k==='glass'&&n>=38&&n<80)bits|=Key.jump
  if(k==='sabre'&&(n===62||n===96))bits|=Key.attack
  return bits
}
export class BrassHall{
  g!:Game
  source:Save
  settings:Settings
  weapon:Weapon
  demo=true
  get slow(){return this.demo}
  held=0
  tick=0
  time=0
  shots=0
  used=false
  actionAt=-999
  neutral=false
  total=0
  hits=0
  best=0
  damageAt=-10
  private previous=0
  private count=0
  constructor(s:Save,prefs:Settings,k:Weapon){
    this.weapon=k;this.settings=prefs
    this.source=JSON.parse(JSON.stringify(s))
    this.again(true)
  }
  again(auto=false){
    const k=this.weapon,s:Save=JSON.parse(JSON.stringify(this.source))
    s.current='mirror';s.start={x:209,y:F}
    s.weapon=k;s.reserve=[];s.seed=71497
    s.flags.opened=s.flags.twin=true;s.flags.safeHarbor=false
    s.charms=s.charms.filter(x=>x!=='familiar')
    s.savedMP=mpMax(s);s.savedHP=hpMax(s)-(k==='coral'?25:0)
    const g=this.g=new Trial(s,this.settings)
    g.room=hall;g.list=platforms(hall,s)
    g.mobs=[];g.boss=null;g.partner=null;g.fight=false;g.commands.length=0
    g.introTime=0;g.time=1;g.dirty=false
    const p=g.p
    settle(p,k==='glass'?133:k==='baton'?240:k==='fork'?187:200,F)
    p.inv=0;p.face=1;p.hp=s.savedHP;p.mp=s.savedMP
    standing(p,g.list);g.camera.snap(p,hall)
    const stand=(kind:MinionKind,x:number,y=F)=>{
      const m=spawnMob(g,{kind,id:'brass.'+g.mobs.length,x,y})
      m.effigy=true;m.face=x>p.x?-1:1
      m.seen=true;m.hp=pool;m.maxHP=pool;m.armor=kind==='shell'?3:0
      g.mobs.push(m);return m
    }
    switch(k){
      case 'baton':stand('pike',188);stand('pike',292);break
      case 'tutor':stand('quill',242);break
      case 'sabre':stand('shell',246);break
      case 'fork':stand('quill',337);break
      case 'bluefin':stand('harpy',207,F-61);stand('moth',265,F-81);stand('moth',158,F-67);break
      case 'needle':stand('pike',265);stand('pike',306);break
      case 'dirge':stand('crab',226);stand('pike',280);break
      case 'snips':stand('pike',262);stand('moth',293,F-35);break
      case 'glass':stand('pike',259);stand('moth',212,F-37);break
      case 'coral':stand('pike',236);break
      case 'reed':stand('pike',238);stand('pike',309);break
    }
    this.tick=this.held=this.total=this.hits=this.previous=this.count=this.shots=this.time=0
    this.actionAt=-999;this.damageAt=-10
    this.demo=auto;this.neutral=this.used=false
  }
  step(f:Frame=empty){
    if(tapped(f,'heal')){this.again();return}
    if(tapped(f,'map')){this.again(true);return}
    if(!f.axis&&!(f.held&control))this.neutral=true
    if(this.demo&&(f.press&control||this.neutral&&Math.abs(f.axis)>.38))this.again()
    if(this.demo){
      const held=pattern(this.weapon,this.tick)
      f={held,press:held&~this.held,release:this.held&~held,axis:held&Key.right?1:0}
    }else f={held:f.held&control,press:f.press&control,release:f.release&control,axis:f.axis,flick:f.flick}
    const {g,weapon:k}=this,p=g.p
    if(tapped(f,'skill'))this.actionAt=this.tick
    if(k==='fork'||k==='tutor'||k==='snips'){
      const m=g.mobs[0]
      if(this.time>=.24+this.shots*1.84){
        const x=k==='fork'?m.x-12:p.x+(k==='snips'?101:123),y=p.y-21
        for(const j of k==='fork'?[-1,0,1]:[0]){
          fireShot(g,x,y+18*j-6,p.x,y+7*j,172,1,k==='snips'?'knife':'page',false,'#ffd395',
            {owner:m.id,parryable:true,radius:5,life:2.12})
        }
        g.sound('shoot',x,.54,.964)
        this.shots++
      }
    }
    if(!g.timeStop)this.time+=DT
    const before=g.sounds.length
    this.held=f.held;this.tick++
    const cd=p.formCD
    g.step(DT,f)
    if(p.formCD>cd)this.used=true
    // The echo cannot be killed and recovers MP between casts.
    if(p.hp<1)p.hp=1
    if(!p.formCD&&!p.spellCD)p.mp=mpMax(g.s)
    let hits=0,damage=0
    for(const m of g.mobs){hits+=m.hitCount;damage+=pool-m.hp}
    if(damage>this.previous){
      if(this.time-this.damageAt>1.67)this.total=this.hits=0
      this.total+=damage-this.previous;this.hits+=hits-this.count
      this.damageAt=this.time
      this.previous=damage;this.count=hits
      if(!this.demo)this.best=Math.max(this.best,this.total)
    }
    if(this.demo){
      g.controller=null
      for(let i=before;i<g.sounds.length;i++)g.sounds[i].vol=(g.sounds[i].vol??1)*.56
      if(this.tick>sampleAt[k]+(k==='sabre'||k==='tutor'||k==='glass'?164:138))this.again()
    }
  }
}
