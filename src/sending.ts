import type {Game} from './game.ts'
import type {ObjectDef} from './model.ts'
import {paperWindow,paperReminder,candleBefore,paperTop,paperAfter} from './paper.ts'
import {unmoored,readParcel,unfinished} from './correspondence.ts'
import {keep} from './remembrance.ts'
import {sign,smooth,lerp} from './math.ts'

export type Sending={stand:ObjectDef;age:number;released:number;ready:boolean;returning:boolean;side:number;steady:number}
export const penDown=.32,lastStroke=1.53,driftAway=2.36
export function atWindow(g:Game,o:ObjectDef){
  const a=g.lamps.sending
  if(o.style==='dock')return g.s.flags.gotSnips?'重读洛笙的信':unmoored(g.s).length?'看泊着的纸船':'拆开三只纸船'
  if(o.style==='wings')return '听门后的声音'
  if(o.style==='window')return g.s.flags.wick?'看一眼窗下':'推开水窗'
  if(a)return a.released>=0?'':a.ready?'松手':'松手  ·  落笔中'
  return g.s.flags.sentLamp?'再放一盏灯':'装上灯芯'
}
export function lightPaper(g:Game,o:ObjectDef){
  const s=g.s,f=s.flags
  if(o.style==='dock'){
    g.sound('page',o.x)
    if(unmoored(s).length){g.queue({type:'dialogue',lines:unfinished(s)});return}
    keep(s,'foldedPost')
    g.queue({type:'dialogue',lines:readParcel(s),then:f.gotSnips?undefined:'snips'})
    return
  }
  if(o.style==='window'){
    if(f.wick)g.queue({type:'dialogue',lines:paperReminder(s)})
    else{
      keep(s,'waterWindow')
      g.queue({type:'dialogue',lines:paperWindow(s),then:'wick'})
    }
    g.sound('page',o.x);return
  }
  if(o.style==='wings'){
    g.queue({type:'dialogue',lines:candleBefore(s)});g.sound('guard',o.x,.33,.72);return
  }
  const a=g.lamps.sending
  if(a){
    if(a.released>=0||a.age<.22)return
    a.released=0
    const x=o.x,y=o.y-36
    g.sound('relight',x,.8);g.vibrate(.19,78,'step')
    g.ring(x,y,'#fff1aa',34,.5)
    g.burst(x,y,'#ffc275',13,72,'petal',-1.54,2.91,53,1.5,1.03)
    if(!a.returning){
      g.turnOn('sentLamp')
      if(a.ready)g.turnOn('lastStroke')
      keep(s,'flyaway')
      g.commit()
    }
    return
  }
  if(f.sentLamp){raisePaper(g);return}
  keep(s,'twoNames')
  g.queue({type:'dialogue',lines:paperTop(s),then:'raiseLamp'})
}
export function raisePaper(g:Game){
  const stand=g.room.objects.find(o=>o.kind==='lanternpost'&&o.style==='release')
  if(!stand||g.lamps.sending)return
  const side=sign(stand.x-g.p.x)
  g.lamps.sending={stand,age:0,released:-1,ready:false,returning:!!g.s.flags.sentLamp,side,steady:0}
  g.useBuffer=0;g.focusAt=g.time;g.tip.time=0
  g.p.face=sign(stand.x-g.p.x)
  g.sound('page',stand.x,.58,.82)
}
export function sendLantern(g:Game,dt:number){
  const a=g.lamps.sending
  if(!a)return
  const o=a.stand,p=g.p
  const still=p.grounded&&Math.abs(p.x-o.x)<38&&Math.abs(p.vx)<48&&
    !p.swing&&!p.hurt&&!p.spell&&!p.drink&&!p.crouch&&!p.parry&&!p.dash&&!p.dive
  a.steady=still?Math.min(.46,a.steady+dt):Math.max(0,a.steady-2*dt)
  if(a.released>=0){
    a.released+=dt
    if(a.released>driftAway){
      g.lamps.sending=undefined;g.useBuffer=0;g.focusAt=g.time
      if(!a.returning)g.queue({type:'dialogue',lines:paperAfter(g.s)})
    }
    return
  }
  if(Math.abs(o.x-g.p.x)>44||Math.abs(o.y-g.p.y)>37){
    g.lamps.sending=undefined
    return
  }
  const was=a.age
  a.age+=dt
  if(was<penDown&&a.age>=penDown){
    g.sound('pairKnock',o.x,.41,.89);g.vibrate(.09,26,'step')
  }
  if(!a.ready&&a.age>=lastStroke){
    a.ready=true;g.focusAt=g.time
    g.sound('pairKnock',o.x,.74,1.12);g.vibrate(.23,62,'step')
    g.ring(o.x,o.y-36,'#ffd189',21,.31)
    g.particle('glint',o.x+9,o.y-43,'#fff5c3',2.89,.31)
  }
}

// Only the camera and presentation use these anchors. Movement, rolls,
// the action prompt and all physical coordinates stay under player control.
export function staging(g:Game){
  const a=g.lamps.sending,p=g.p
  if(!a)return
  const s=a.side,near=Math.abs(p.x-a.stand.x)<38
  const holding=near&&p.grounded&&!p.dash&&!p.swing&&!p.hurt&&!p.parry&&!p.spell&&!p.drink&&!p.crouch&&Math.abs(p.vx)<48
  const time=a.released,writing=time<0
  const t=a.age
  const pose=writing?t<.08?0:t<.209?1:t<.352?2:3:time<.129?4:time<.34?5:time<.76?6:7
  const friend=writing?t<.09?0:t<.192?1:t<.312?2:t<.438?3:
    t<.78?4:t<.9?3:t<1.14?4:t<lastStroke?5:t<lastStroke+.32?3:1:
    time<.21?3:time<1.1?6:7
  const weight=smooth(a.steady/.34)*smooth((driftAway-Math.max(0,time))/.62)
  const x=lerp(p.x,a.stand.x-s*19.5,Math.max(weight,holding?smooth(a.age/.161):0)*smooth((driftAway-Math.max(0,time))/.245))
  const y=lerp(29,39,smooth((t-.077)/.317))+smooth(time/.287)*14
  const zoom=g.settings.light?0:weight
  // Reading from the far shore is possible even while Fei is away.
  const absent=(g.s.flags.parted||g.s.flags.twin)&&!g.s.flags.safeHarbor
  return {pose,friend,side:s,x,y,weight,zoom,absent,holding}
}
export function lanternLens(g:Game,cx:number){
  const z=staging(g)
  if(!z||!z.zoom)return
  const dx=(g.lamps.sending!.stand.x-cx)
  const scale=1+.92*z.zoom
  const follow=smooth((g.lamps.sending!.released-.68)/1.13)
  const x=(1-scale)*dx+z.zoom*(240-dx),y=(1-scale)*(198-follow*19)
  return {x,y,scale,amount:z.zoom}
}
