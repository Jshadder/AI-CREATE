import type {Game} from './game.ts'
import type {ObjectDef} from './model.ts'
import {paperWindow,paperReminder,candleBefore,paperTop,paperAfter} from './paper.ts'
import {keep} from './remembrance.ts'
import {sign} from './math.ts'

export type Sending={stand:ObjectDef;age:number;released:number;ready:boolean;returning:boolean}
export const penDown=.32,lastStroke=1.53,driftAway=2.36
export function atWindow(g:Game,o:ObjectDef){
  const a=g.lamps.sending
  if(o.style==='wings')return '听门后的声音'
  if(o.style==='window')return g.s.flags.wick?'看一眼窗下':'推开水窗'
  if(a)return a.released>=0?'':a.ready?'松手':'松手  ·  落笔中'
  return g.s.flags.sentLamp?'再放一盏灯':'装上灯芯'
}
export function lightPaper(g:Game,o:ObjectDef){
  const s=g.s,f=s.flags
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
  g.lamps.sending={stand,age:0,released:-1,ready:false,returning:!!g.s.flags.sentLamp}
  g.useBuffer=0;g.focusAt=g.time;g.tip.time=0
  g.p.face=sign(stand.x-g.p.x)
  g.sound('page',stand.x,.58,.82)
}
export function sendLantern(g:Game,dt:number){
  const a=g.lamps.sending
  if(!a)return
  const o=a.stand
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
    g.particle('glint',o.x+6,o.y-36,'#fff5c3',9,.4)
  }
}
