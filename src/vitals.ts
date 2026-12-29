// Presentation clocks. These are never read by combat, replays or the save
// writer. In particular a last-frame cure can take a lethal hit immediately.
import type {Game} from './game.ts'
import {dashStock,dashWait,feiStock,FEI_STEP,rushWait} from './ready.ts'
import type {Mob} from './model.ts'
import {hpMax,mpMax,flaskMax,needed,MAX_LEVEL} from './catalog.ts'
import {clamp, lerp, smooth, sat} from './math.ts'

export type Style='life'|'resonance'|'enemy'|'boss'|'experience'
export class Meter {
  style:Style
  value=0           // solid fill and the animated numeral
  target=0          // authoritative value, shown by a small glint
  crest=0           // high water mark before an injury
  limit=1
  from=0
  age=100
  length=0
  hold=0
  peak=0
  effect=0
  delta=0
  constructor(style:Style,start=0,limit=1) {
    this.style=style
    this.snap(start,limit)
  }
  snap(value:number,limit=this.limit) {
    this.limit=Math.max(1,limit)
    this.target=this.crest=this.from=this.value=clamp(value,0,this.limit)
    this.delta=this.hold=this.length=this.effect=this.peak=0
    this.age=100
    return this
  }
  get active(){return this.age<this.length||this.effect>0}
  get ratio(){return this.value/this.limit}
  get numeral(){
    // Do not display the top of the range before the fill arrives.
    return this.value===this.target?Math.round(this.target):Math.floor(this.value)
  }
  step(next:number,limit:number,dt:number) {
    if(!(limit>0))return
    if(limit!==this.limit){
      // Removing an item that raises max HP must not flash as an injury.
      if(limit<this.limit&&next===Math.min(limit,this.target)){this.snap(next,limit);return}
      this.limit=limit
      this.value=Math.min(this.value,limit);this.target=Math.min(this.target,limit)
      this.from=Math.min(this.from,limit);this.crest=Math.min(this.crest,limit)
    }
    next=clamp(next,0,limit)
    const diff=next-this.target
    const mp=this.style==='resonance'
    if(diff!==0){
      if(mp&&diff>0&&diff<1){
        // Passive regeneration advances by a fraction of a point on almost
        // every step. It should never restart an active sweep or flash.
        this.target=next
        this.crest=Math.max(this.crest,next)
        if(this.value+diff>=next-1e-7||this.delta<=0)this.value=next
      }else{
        const visibleEcho=this.echo
        this.delta=diff
        this.age=0
        this.from=this.value
        const fraction=Math.sqrt(Math.abs(diff)/limit)
        if(diff>0){
          this.crest=this.value
          this.hold=0
          this.length=mp?.14+fraction*.19:this.style==='experience'?.35:.20+fraction*.54
          this.peak=Math.min(1,.29+fraction*1.1)
        }else{
          this.crest=Math.max(visibleEcho,this.target)
          this.value=next
          this.hold=mp?.044:this.style==='boss'?.153:this.style==='enemy'?.07:.112
          this.length=this.hold+(mp?.17:this.style==='enemy'?.23:.28)+fraction*(mp?.1:.31)
          this.peak=Math.min(1,.32+fraction*1.42)
        }
        this.target=next
      }
    }
    this.age+=Math.max(0,dt)
    if(this.age>=this.length-1e-8){
      this.value=this.crest=this.target
      this.age=Math.max(this.age,this.length)
    }else if(this.delta>0){
      const t=sat(this.age/this.length)
      const u=t*(1.1+t*(.8-.9*t)) // moving immediately, zero derivative at the end
      this.crest=this.value=lerp(this.from,this.target,u)
    }else if(this.delta<0){
      this.crest=Math.max(this.target,this.crest)
    }
    this.effect=this.peak*(1-smooth((this.age-this.length*.47)/(this.length*.53+.16)))
  }
  get echo(){
    if(this.delta>=0||this.age>=this.length)return this.value
    return lerp(this.crest,this.value,smooth((this.age-this.hold)/(this.length-this.hold)))
  }
}

// Measure an interval when it begins. Shorter waits (a successful parry,
// an untargeted recall) should still traverse the whole arc. If the player
// switches kits we keep the old cooldown, just as combat does.
export class Recovery{
  left=0
  full=0
  readyAge=60
  spent=false
  get ratio(){return this.left>0&&this.full>0?1-sat(this.left/this.full):1}
  step(next:number,dt:number,spent=false,initial=false,nominal=0){
    if(initial)this.readyAge=60
    else if(!spent&&next<=0&&(this.left>0||this.spent))this.readyAge=0
    else this.readyAge+=dt
    if(initial||next>this.left+1e-6)this.full=Math.max(next,nominal)
    this.left=next
    this.spent=spent
  }
}

export class Vitals {
  life=new Meter('life')
  resonance=new Meter('resonance')
  experience=new Meter('experience')
  enemies=new WeakMap<Mob,Meter>()
  level=1
  levelAge=50
  bottleAge=50
  bottles=0
  before=0
  coinAge=50
  coins=0
  coinFrom=0
  gain=0
  game?:Game
  room=''
  actor=''
  evade=new Recovery()
  guard=new Recovery()
  window=new Recovery()
  needle=new Recovery()
  dial(g:Game,dt:number,initial=false){
    const {p,s,duo:d}=g
    const actor=d?.top?'fei':p.swim?'carp':'hero'
    const init=initial||this.room!==g.room.id||this.actor!==actor
    this.actor=actor;this.room=g.room.id
    if(d?.top)this.evade.step(d.fei.dashCooldown,dt,!feiStock(d.fei),init,FEI_STEP)
    else if(p.swim)this.evade.step(p.rushCD,dt,false,init,rushWait(s))
    else this.evade.step(p.dashCooldown,dt,!dashStock(s,p),init,dashWait(s))
    this.guard.step(p.parryCD,dt,false,init)
    this.window.step(p.parry,dt,false,init)
    this.needle.step(g.needleCool,dt,false,init)
  }
  init(g:Game){
    this.game=g
    this.dial(g,0,true)
    const {s,p}=g
    this.life.snap(p.hp,hpMax(s));this.resonance.snap(p.mp,mpMax(s))
    this.experience.snap(s.level===MAX_LEVEL?1:s.xp/needed(s.level),1)
    this.bottles=this.before=p.vials
    this.level=s.level;this.levelAge=this.bottleAge=this.coinAge=50
    this.coins=this.coinFrom=s.coins;this.gain=0
    this.enemies=new WeakMap()
    for(const m of g.mobs)this.enemies.set(m,new Meter(m.boss?'boss':'enemy',m.hp,m.maxHP))
  }
  updateHero(g:Game,dt:number){
    if(g!==this.game){this.init(g);return}
    const {s,p}=g
    this.dial(g,dt)
    this.life.step(p.hp,hpMax(s),dt)
    this.resonance.step(p.mp,mpMax(s),dt)
    if(s.level!==this.level){
      this.level=s.level;this.levelAge=0
      this.experience.snap(0)
    }
    this.levelAge+=dt
    this.experience.step(s.level===MAX_LEVEL?1:s.xp/needed(s.level),1,dt)
    if(this.bottles!==p.vials){
      this.before=clamp(this.bottles,0,flaskMax(s));this.bottles=p.vials;this.bottleAge=0
    }
    this.bottleAge+=dt
    if(s.coins!==this.coins){
      const diff=s.coins-this.coins
      this.coinFrom=this.shownCoins()
      this.gain=diff+(this.coinAge<.86&&diff*this.gain>0?this.gain:0)
      this.coins=s.coins;this.coinAge=0
    }
    this.coinAge+=dt
  }
  update(g:Game,dt:number){
    this.updateHero(g,dt)
    for(const m of g.mobs){
      let a=this.enemies.get(m)
      if(!a){
        a=new Meter(m.boss?'boss':'enemy',m.maxHP,m.maxHP)
        this.enemies.set(m,a)
      }
      if(a.target!==m.hp||a.limit!==m.maxHP||a.active)a.step(m.hp,m.maxHP,dt)
    }
  }
  shownCoins(){return Math.round(lerp(this.coinFrom,this.coins,smooth(this.coinAge/.32)))}
}
