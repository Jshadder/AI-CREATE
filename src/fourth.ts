import type {Attack,Mob,Save} from './model.ts'
import type {Game} from './game.ts'
import {holding} from './controls.ts'
import {keep} from './remembrance.ts'
import {oldWindow} from './vows.ts'
import {TAU,sign} from './math.ts'

// Three registers and two *relative* intervals. Keeping a slow player's
// rests out of the recording matters when it comes back during the duel.
export interface Cipher {notes:number[];gaps:number[]}
export interface Fourth extends Cipher {
  duel:boolean;last:number;next:number;count:number;misses:number
  done:number;late:boolean
}
const stem='glass/'
export const pause=[.36,.492,.637]
export const lastGap=.492
export const ink=['#9fefff','#ffe598','#ffa2ad','#f5ffda']
export const pane=240
export function hand(s:Save):Cipher|undefined{
  if(!s.flags.cipher)return
  const old=s.events.find(k=>/^glass\/[012]{3}\/[012]{2}$/.test(k))
  if(!old)return
  const [,p,q]=old.split('/')
  return {notes:[...p].map(Number),gaps:[...q].map(Number)}
}
function remember(s:Save,a:Cipher){
  s.events=s.events.filter(k=>!k.startsWith(stem))
  s.events.push(stem+a.notes.join('')+'/'+a.gaps.join(''))
}
export function rub(g:Game){
  if(g.fourth||g.room.id!=='mirrorhall')return
  if(!g.s.seen.glassLesson){
    g.s.seen.glassLesson=true
    keep(g.s,'glass')
    g.queue({type:'dialogue',lines:oldWindow(g.s),then:'glassLesson'})
    g.requestSave()
  }else startKnocks(g)
}
export function startKnocks(g:Game,enemy?:Mob){
  if(g.fourth||!enemy&&g.room.id!=='mirrorhall')return
  if(enemy&&(enemy.kind!=='twin'||g.room.id!=='mirror'||g.s.flags.twin))return
  const old=enemy?hand(g.s):{notes:[],gaps:[]}
  if(!old)return
  g.fourth={...old,duel:!!enemy,last:-20,next:enemy?g.time+.29:Infinity,count:0,misses:0,done:0,late:false}
  g.info.time=g.tip.time=g.newArea=g.roomTitle=g.callout.time=g.useBuffer=0
  g.focus=null
  if(!enemy){
    g.p.face=g.p.x>pane?-1:1
    g.p.swingBuffer=0
    g.sound('knock',pane,.54,.75)
  }
}
const chime=(g:Game,n:number,x:number,y:number,us:boolean)=>{
  const c=ink[n]
  g.sound('glassTip',x,us?.93:.89,[.667,1,1.333,1.5][n])
  g.vibrate(us?.18:.14,29+n*7,'chime')
  g.ring(x,y,c,n===3?29:14,.28,1.2)
  g.burst(x,y,c,6,63,'glint',-1.52,TAU,57,1.28,.18)
  g.particle('glint',x,y,'#ffffe0',8,.21,0,0)
}
// Coordinates of the tip of the foil, in stage units. The masked
// fencer takes a wider stance, the child in the glass a deeper lunge.
export const foilX=(n:number,masked=false)=>(masked?[29.7,32.3,29.3]:[36,41.33,38])[n]
export const noteY=(n:number,masked=false)=>(masked?[215.8,192.1,170.7]:[220.3,193.1,184.4])[n]
export function touchGlass(g:Game,b:Attack){
  const a=g.fourth
  if(!a||a.duel||a.notes.length===3||!b.ground||b.skill)return
  const n=b.kind==='low'?0:b.kind==='upper'?2:1
  if(a.notes.length){
    const d=g.time-a.last
    a.gaps.push(d<.407?0:d<.568?1:2)
  }
  a.notes.push(n)
  a.last=g.time
  chime(g,n,pane,noteY(n),true)
  if(a.notes.length===3)a.next=g.time+.777
}
export function assistance(g:Game,a:Fourth){
  return g.s.mode==='story'||!a.duel&&a.misses>=2
}
export function fourthStep(g:Game){
  const a=g.fourth
  if(!a)return
  const p=g.p,t=g.time,m=g.boss
  if(a.done){
    if(t>=a.done)g.fourth=undefined
    return
  }
  if(!a.duel&&Math.abs(p.x-pane)>108){
    g.fourth=undefined
    g.sound('knock',pane,.31,.65)
    return
  }
  if(t>=a.next&&a.count<3){
    const n=a.notes[a.count]
    const x=a.duel&&m?m.x+m.face*foilX(n,true):pane,y=noteY(n,a.duel)
    a.last=a.next
    a.next+=a.count===2?lastGap:pause[a.gaps[a.count]]
    a.count++
    a.late=false
    chime(g,n,x,y,false)
  }
  if(a.count<3)return
  const age=t-a.next
  const assist=assistance(g,a)
  if(age<=(a.duel?.18:.24)&&age>=-.091&&(p.parry>0||assist&&holding(g.fLast,'parry'))){
    chime(g,3,p.x+p.face*14,p.y-25,true)
    g.sound('pairKnock',pane,.63)
    g.vibrate(.56,91,'parry')
    g.impact(p.x+p.face*15,p.y-23,p.face,'#fff5bf',true,'bronze','parry')
    g.ring(p.x,p.y-22,'#ffe9a7',48,.41)
    if(a.duel&&m){
      // She lets her point drop for the length of two childhood beats.
      // No free hit, knockback, or spent-parry rewards on this truce.
      g.pulses.mercyBeat=.91
      m.state='recover';m.time=0;m.next=lastGap*2
      m.anim='hurt';m.stun=m.armor=m.contact=m.glow=m.safe=0
      m.vx=m.vy=0
      p.counter=.91;p.dashCooldown=0;p.parryCD=.1
      g.freeze(.065)
      g.turnOn('mercyBeat')
      g.callout={text:'绯　「这回也算我输。」',time:1.24}
      g.fourth=undefined
    }else{
      const short=g.s.flags.thread,again=g.s.flags.cipher
      a.done=t+1.18
      remember(g.s,a)
      g.turnOn('cipher')
      g.commit(true)
      const saved=again?'新暗号已记下':short?'东门的金栓开了':'东门还需牵星索'
      g.callout={text:'绯　「这回算我输。」',time:.95}
      g.info={text:saved,time:2.72}
    }
    return
  }
  if(age>(a.duel?.18:.24)){
    if(a.duel){g.fourth=undefined;return}
    a.misses++
    a.count=0;a.next=t+1.25;a.late=true
    g.sound('knock',pane,.48,.72)
  }
}
// The duel is live as soon as the dialogue closes. A premature attack
// simply breaks the exchange. No extra invulnerability on either side.
export function waitForGuard(g:Game,m:Mob){
  if(!g.fourth?.duel||m.kind!=='twin')return false
  if(m.hp<m.maxHP||m.state!=='idle'){g.fourth=undefined;return false}
  m.time=0;m.vx=m.contact=m.glow=0
  if(Math.abs(m.x-g.p.x)>5)m.face=sign(g.p.x-m.x)
  return true
}
