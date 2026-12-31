import {Game} from './game.ts'
import {Key,empty,tapped,type Frame} from './controls.ts'
import {fresh} from './save.ts'
import {platforms,standing} from './physics.ts'
import {settle} from './player.ts'
import {strikeBox} from './combat.ts'
import {strikeEnd,strikeStart} from './timing.ts'
import {beat} from './companion.ts'
import {weapons} from './catalog.ts'
import {DT,FLOOR as F,W,H,sat,lerp,ease,smooth,hit,clamp} from './math.ts'
import type {Room,Settings} from './model.ts'

// A short, nonlethal answer to the mirror duel. Never let a rehearsal
// change the current save, charge an item, advance play time or reveal a cell.
class Bank extends Game {
  override commit(){this.dirty=false;return true}
  override reveal(){}
}
const room:Room={id:'rushes',name:'芦花渡',zone:'quay',vista:'rushes',scheme:'rushes',dark:-.102,
  gridX:0,gridY:0,w:W,h:H,objects:[],exits:[],spawns:[],hazards:[],
  surfaces:[{id:'bank',kind:'floor',x:0,y:F,w:W,h:H-F,period:0,phase:0,dx:0,dy:0,oneWay:false}]}
const buttons=[Key.parry,Key.dash,Key.attack]
const free=Key.left|Key.right|Key.up|Key.down|Key.attack|Key.jump|Key.dash|Key.parry
export const forms=['接花','错身','交枝']
export const signs=['{parry} 格返','{dash} 闪避','{attack} 出剑']
export const colours=['#ffe398','#ff9b90','#a2ffd7']
export class Reeds{
  g:Game
  story:boolean
  slow=false
  round=0
  time=0
  all=0
  misses=0
  resets=0
  clock=0
  state:'ready'|'met'|'late'='ready'
  finished=false
  turned=false
  meetX=0
  meetY=0
  memo=''
  constructor(settings:Settings,story=false){
    const s=fresh()
    s.current='mirror'
    s.flags={opened:true,drift:true,twin:true}
    s.inventory.push('reed')
    s.weapon='reed'
    s.seed=286
    const g=this.g=new Bank(s,settings)
    this.story=story
    g.room=room;g.list=platforms(room,s)
    g.partner=null;g.introTime=0;g.time=1;g.dirty=false
    this.set()
  }
  get assisted(){return this.story||this.misses>=3}
  get perfect(){return !this.resets}
  get deadline(){return [2.66,2.35,2.54][this.round]}
  get wait(){return this.deadline-this.time}
  get fei(){
    const r=this.round,t=this.time,u=this.clock
    const good=this.state==='met'
    if(r===0){
      const k=t-1.06,h=good&&u>.55&&u<.98
      return {d:-1,x:327+(k<0?0:-Math.sin(sat(k/.36)*Math.PI)*12),cel:h?u<.73?25:34:k<-.41?1:k<-.14?24:k<0?25:k<.13?26:k<.28?27:0}
    }
    if(r===1){
      const k=-this.wait
      const x=lerp(327,148,smooth((k+.275)/.50))
      return {x,d:k>.44?1:-1,cel:k<-.73?1:k<-.46?32:k<-.27?25:k<-.17?33:k<.16?26:k<.37?27:k<.61?36:1}
    }
    const k=t-.87
    const lunge=good?smooth(u/beat):0
    return {d:1,x:148+(this.meetX-189)*lunge,cel:good?u<.117?33:u<beat?25:u<beat+.14?26:u<beat+.39?27:u<beat+.85?54:3:k<-.39?1:k<0?32:k<.18?31:k<.42?28:24}
  }
  get flower(){
    const r=this.round
    if(this.state==='met'){
      const k=this.clock
      if(!r){
        const u=sat(k/.68)
        return {x:lerp(this.meetX,304,u),y:lerp(this.meetY,193,u)-Math.sin(u*Math.PI)*33}
      }
      if(r===2)return {x:this.meetX,y:this.meetY-Math.sin(Math.PI*sat(k/beat))*5}
    }
    if(!r){
      const t=sat((this.time-1.06)/1.6)
      return {x:lerp(288,178,t)-Math.max(0,-this.wait)*91,y:196-Math.sin(Math.PI*t)*31}
    }
    if(r===1)return {x:this.fei.x-21,y:195}
    const u=Math.max(0,(this.time-.87)/1.67)
    return {x:183+58*ease(u)+Math.sin(u*6.283)*5,y:192-95*4*u*(1-u)+u*6}
  }
  set(){
    const p=this.g.p
    this.state='ready';this.clock=this.time=0;this.turned=false
    this.meetX=this.meetY=0;this.memo=''
    settle(p,this.round===2?278:166,F)
    p.face=this.round===2?-1:1;p.inv=0
    standing(p,this.g.list);this.g.camera.snap(p,room)
    this.g.zones.length=this.g.shots.length=0
    this.g.sound('knock',this.fei.x,.62,this.round===1?1.136:1)
  }
  resolve(ok:boolean,reason=''){
    const g=this.g,p=g.p
    this.clock=0
    this.meetX=this.flower.x;this.meetY=this.flower.y
    this.state=ok?'met':'late';this.memo=reason
    if(!ok){
      this.misses++;this.resets++
      g.sound('empty',p.x,.43,.88)
      g.burst(this.meetX,this.meetY,'#e8bd97',7,48,'petal',1.57,4,42,2,.62)
      return
    }
    const col=colours[this.round]
    const x=this.meetX,y=this.meetY
    g.burst(x,y,col,16,127,'glint',-1.57,5,66,2,.5)
    g.ring(x,y,col,32,.32)
    g.vibrate(.24,63)
    g.sound(this.round===0?'parry':this.round===1?'beat':'knock',x,.89,1.124)
    if(!this.round){p.counter=.37;p.parry=0;p.parryCD=0}
  }
  step(f:Frame=empty){
    if(this.finished)return
    this.all+=DT
    if(tapped(f,'map')){
      this.resets++
      this.set();return
    }
    const g=this.g,p=g.p,k=buttons[this.round],w=this.wait
    const helper=this.assisted&&(f.held&k)!==0
    let frame:Frame={held:f.held&free,press:f.press&free,release:f.release&free,axis:f.axis,flick:f.flick}
    if(this.state!=='ready')frame=empty
    else if(helper){
      // Wait for the right instant, then use a real action. Holding early
      // still shows the complete approach, parry, dash or sword animation.
      const cue=this.round===1?.108:this.round===2?.107:.093
      const launch=w<=cue&&!this.turned
      if(launch)this.turned=true
      frame=launch?{held:k,press:k,release:0,axis:0}:empty
      if(!this.turned&&p.grounded){
        p.x=lerp(p.x,this.round===2?278:166,.12)
        p.face=this.round===2?-1:1
      }
    }
    const last=p.x-this.fei.x
    g.step(DT,frame)
    p.x=clamp(p.x,28,W-28)
    this.time+=DT
    if(this.state!=='ready'){
      this.clock+=DT
      if(this.state==='late'){
        if(this.clock>=1.32)this.set()
        return
      }
      const t=this.clock,when=this.round===2?beat:this.round===0?.672:.31
      if(t>=when&&t-DT<when){
        const {x,y}=this.flower
        g.sound(this.round===2?'chord':'pairKnock',x,.69,this.round===1?1.16:1)
        if(this.round!==1)g.ring(x,y,'#ffc683',24,.27)
        if(this.round===2){
          g.burst(x,y,'#fff2bc',33,137,'petal',-1.57,4.3,60,2.29,1.25)
          g.ring(x,y,'#baffe4',69,.53);g.vibrate(.36,88)
        }
      }
      if(t>(this.round===2?2.43:this.round===1?1.27:1.68)){
        if(this.round===2){this.finished=true;return}
        this.round++;this.misses=0;this.set()
      }
      return
    }
    const {x,y}=this.flower
    const at=(s:number)=>this.time>=s&&this.time-DT<s
    if(at([1.06,this.deadline-.32,.87][this.round])){
      g.sound('swing',this.fei.x,.65,this.round===2?1.55:1.24)
      g.ring(x,y,'#fff6be',19,.22)
    }
    if(at(this.deadline-2*beat))g.sound('knock',this.fei.x,.64,1.055)
    if(at(this.deadline-beat))g.sound('knock',this.fei.x,.82,1.2)
    if(!this.round){
      if(this.time>1.06&&x-p.x>=-9&&x-p.x<25&&p.y>y-5&&p.y<y+47&&p.parry>0){
        this.resolve(true);return
      }
      if(x<p.x-13||this.wait<-.39)this.resolve(false,'等芦花飞到身前，金圈重合时再格返。')
    }else if(this.round===1){
      const delta=p.x-this.fei.x
      if(last<0&&delta>=0){
        if(p.dash>0&&p.dashFace>0&&p.y>F-44)this.resolve(true)
        else this.resolve(false,'向右迎上来。等她动身，再穿过去。')
        return
      }
      if(this.wait<-.36)this.resolve(false,'向右迎上来。等她动身，再穿过去。')
    }else{
      const a=p.swing
      if(a&&a.dir<0&&this.wait<.33&&a.t/a.duration>=strikeStart(a.kind)&&a.t/a.duration<=strikeEnd
        &&hit(strikeBox(p,a,weapons.reed.reach),{x:x-9,y:y-9,w:18,h:18})){
        this.resolve(true);return
      }
      if(y>F+6&&this.time>.9)this.resolve(false,'站在花的右侧。等它落到剑尖，向左出剑。')
    }
  }
}
