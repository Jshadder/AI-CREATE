import type {Game} from './game.ts'
import {leaveSword} from './truce.ts'
import type {Mob,ObjectDef} from './model.ts'
import {atk,has,mpMax} from './catalog.ts'
import {approach,clamp,sign,smooth,lerp,TAU} from './math.ts'
import {floorAt} from './physics.ts'
import {hurtMob} from './combat.ts'

// Her shadow follows actual footprints. It has no collider, doesn't set
// off panels, take loot, divert targets or rescue the hero from a fall.
interface Foot {x:number;y:number;face:number;ground:boolean;time:number;speed:number;vy:number}
export interface Answer {
  time:number;x:number;y:number;toX:number;toY:number;d:number
  target?:Mob;power:number;fromX:number;fromY:number
}
export interface Partner {
  mode:'shore'|'meal'|'ferry'|'oath'|'charm'|'camp'|'guest'|'door'
  x:number;y:number;d:number;cel:number
  pace:number;age:number;cool:number;land:number;ground:boolean
  hilt?:ObjectDef;returned?:number
  feet:Foot[];strike:Answer|null;echo:boolean
}

export const beat=.246
const early=['breakwater','masts','docks','customs']
export function companion(g:Game,disarmed?:Mob):Partner|null{
  const f=g.s.flags,r=g.room.id,p=g.p
  let x=p.x,y=p.y,d=p.face,cel=0
  let mode:Partner['mode']
  if(!f.twin&&!f.warden&&f.oath&&early.includes(r)){
    mode='shore'
    if(r==='breakwater'&&p.x<165){x=181;d=-1}
    else{x=clamp(p.x-p.face*45,14,g.room.w-14)}
  }else if(r==='lantern'&&f.oath&&!f.warden&&!f.twin){
    mode='meal';x=68;y=200;d=1;cel=7
  }else if(r==='haven'&&!f.twin&&!f.parted){
    mode='ferry';x=281;y=222;d=-1;cel=3
  }else if(r==='mirror'&&f.twin&&!f.safeHarbor){
    mode='oath'
    x=disarmed?.x??161;y=222;d=disarmed?.face??sign(p.x-x)
    cel=leaveSword(g.s)?47:2
  }else if(r==='quayside'&&f.safeHarbor){
    mode='camp';x=153;y=200;d=1;cel=7
  }else if(r==='lockshop'||r==='inside'&&f.frontDoor){
    mode=r==='lockshop'?'guest':'door'
    x=r==='lockshop'?216:281;y=222;cel=0;d=-1
  }else if(f.safeHarbor&&r!=='mirror'&&has(g.s,'moon')){
    mode='charm'
  }else return null
  // A unique interaction belongs to this visit. Do not move the shared
  // world definition when a duel happens to finish at the other end.
  const hilt=mode==='oath'?{...g.room.objects.find(o=>o.kind==='friend')!,x:x+(cel===47?20*d:0)}:undefined
  return {x,y,d,cel,mode,hilt,feet:[],strike:null,cool:0,pace:0,age:0,land:0,ground:true,echo:false}
}

export function answer(g:Game,m:Mob|undefined,cause:'sword'|'parry'|'dodge'){
  if(!m||m.dead||m.safe>0||g.victory)return
  if(m.kind==='twin'){
    if(cause==='parry'&&!g.s.flags.answered){
      m.lastParry=m.age
      g.turnOn('answered')
      g.callout={text:g.s.flags.helpFromFei?'绯　「灯还亮着。」':'绯　「还记得啊。」',time:1.55}
      g.sound('pairKnock',m.x,.71)
    }
    return
  }
  let a=g.partner
  if(!a&&g.s.flags.safeHarbor&&has(g.s,'moon'))a=g.partner=companion(g)
  if(!a||a.strike||a.cool>0||a.mode!=='shore'&&a.mode!=='charm')return
  const spirit=a.mode==='charm'
  if(spirit&&(!has(g.s,'moon')||cause==='sword'&&(!g.s.flags.frontDoor||g.p.swing?.kind!=='finish'||g.p.swing.skill)))return
  // No strike through the ceiling of another room, or after its target
  // is gone. The single riposte cannot trigger itself.
  const p=g.p
  if(Math.abs(p.x-m.x)>216||Math.abs(p.y-m.y)>137)return
  const x=m.x,y=Math.min(m.y,m.y-m.h*.48+20)
  let d=sign(p.x-m.x)
  if(x-d*35<13||x-d*35>g.room.w-13)d*=-1
  const power=spirit?1.08:cause==='parry'?.65:.39
  a.cool=spirit?2.2:1.64
  a.echo=spirit||Math.abs(a.x-x)>158||Math.abs(a.y-y)>95
  const toX=x-d*(m.boss?Math.max(31,m.w*.5+14):31)
  const ledge=floorAt(g.list,toX,y-10,24,5)
  const toY=ledge?ledge.y:y
  a.strike={x,y,fromX:a.echo?x-d*82:a.x,fromY:a.echo?y:a.y,toX,toY,d,
    target:m,power:Math.round(atk(g.s,p.swing?.weapon)*power),time:0}
  g.sound('knock',p.x,.64)
  g.particle('glint',p.x+p.face*9,p.y-24,'#ffcf9b',5,.162)
}
function reply(g:Game,a:Partner,dt:number){
  const h=a.strike!
  const before=h.time
  const t=h.time+=dt
  const u=smooth((t-.042)/.205)
  a.d=h.d
  a.x=lerp(h.fromX,h.toX,u)
  a.y=lerp(h.fromY,h.toY,u)-Math.sin(u*Math.PI)*Math.min(31,Math.abs(h.fromX-h.toX)*.119)
  a.cel=t<.068?32:t<.131?25:t<.193?17:t<.277?33:t<.385?26:t<.473?27:31
  a.ground=t<.05||t>.194
  if(t>=beat&&before<beat){
    g.sound('knock',h.toX,.86,1.036)
    g.sound('slash',a.x,.64,1.33)
    const m=h.target
    if(m&&!m.dead&&Math.abs(m.x-a.x)<60&&Math.abs(m.y-m.h*.48-(a.y-20))<26){
      const q=hurtMob(g,m,h.power,h.d,'partner',false,false,m.x,m.y-m.h*.48)
      if(q&&a.mode==='charm'&&g.s.events.includes('nocturne/5/7')){
        const gain=Math.min(5,mpMax(g.s)-g.p.mp)
        if(gain>0){g.p.mp+=gain;g.gainNumber(g.p.x,g.p.y-51,Math.ceil(gain),'mp')}
      }
      if(q&&!g.s.flags.paired){
        g.turnOn('paired')
        g.pop(clamp(m.x-h.d*46,g.camera.x+23,g.camera.x+457),Math.min(a.y-46,m.y-m.h-19),'合击','#ffcd97',9.1,-h.d*6)
      }
    }
    g.burst(h.x,h.y-21,'#ff8495',7,106,'petal',1.71,TAU,-67,1.71,.47)
  }
  if(t>=.589)a.strike=null
}

export const leapCel=(vy:number)=>vy< -348?16:vy< -239?17:vy< -103?18:vy<82?19:vy<202?20:vy<326?21:22
function walk(g:Game,a:Partner,dt:number){
  const p=g.p,feet=a.feet
  const snap={x:p.x,y:p.y,face:p.face,ground:p.grounded,time:g.time,speed:p.vx,vy:p.vy}
  feet.push(snap)
  while(feet.length>1&&feet[1].time<=g.time-.315)feet.shift()
  if(a.strike)return
  if(g.room.id==='breakwater'&&p.x<146&&a.age<8&&a.x>140){
    a.cel=a.age<.332?53:a.age<.716?54:a.age<1.6?2:Math.floor(a.age*2.4)%2
    return
  }
  const f=feet[0]
  let x=f.x,y=f.y
  // Once both stop, let her make room. Keep the original foothold
  // when the player waits on a tiny ledge above a pit.
  if(f.ground&&p.grounded&&Math.abs(f.x-p.x)<30&&Math.abs(f.speed)<62){
    for(const dir of [sign(a.x-p.x),-sign(a.x-p.x)]){
      const xx=p.x+dir*42
      const ground=floorAt(g.list,xx,p.y-3,7,5)
      if(ground&&xx>=16&&xx<g.room.w-16){x=xx;y=ground.y;break}
    }
  }
  const lastX=a.x
  if(Math.abs(x-a.x)>160||Math.abs(y-a.y)>93){
    g.burst(a.x,a.y-20,'#ffa696',5,40,'petal')
    a.x=x;a.y=y
  }
  a.x=approach(a.x,x,dt*(Math.abs(x-a.x)>28?286:183))
  a.y=approach(a.y,y,dt*470)
  const v=a.x-lastX
  a.pace=(a.pace+Math.abs(v)/42)%1
  if(f.ground&&!a.ground)a.land=.08
  a.ground=f.ground;a.land=Math.max(0,a.land-dt)
  if(!f.ground){
    a.cel=leapCel(f.vy);a.d=Math.abs(v)>.53?sign(v):f.face
  }else if(a.land>0){
    a.cel=23
  }else if(Math.abs(v)>dt*24){
    a.d=sign(v)
    a.cel=8+Math.floor(a.pace*8)
  }else{
    if(Math.abs(p.x-a.x)>6)a.d=sign(p.x-a.x)
    a.cel=g.fight?2:Math.floor(a.age*2.3)%2
  }
}
export function companionStep(g:Game,dt:number){
  const a=g.partner
  if(!a)return
  a.age+=dt;a.cool=Math.max(0,a.cool-dt)
  if(a.mode==='shore')walk(g,a,dt)
  if(a.strike)reply(g,a,dt)
  else if(a.mode==='oath'){
    if(a.returned!==undefined){
      a.returned+=dt
      const t=a.returned
      a.cel=t<.117?48:t<.229?49:t<.348?50:t<.444?51:t<.526?52:t<.806?53:t<1.126?54:55
      if(t>=.526&&t-dt<.526){
        g.sound('guard',a.x,.32,1.51)
        g.particle('glint',a.x+a.d*6,a.y-40,'#ffd596',4.35,.26)
      }
      if(t>=1.343){a.returned=undefined;a.cel=0}
    }else if(a.cel!==47){
      a.d=g.p.x>a.x?1:-1
      a.cel=Math.floor(a.age*1.89)%2
    }
  }else if(a.mode==='guest'||a.mode==='door'){
    a.d=g.p.x>a.x?1:-1
    a.cel=a.mode==='guest'&&a.age%7>5?3:Math.floor(a.age*1.95)%2
  }else if(a.mode==='ferry')a.d=g.p.x>a.x?1:-1
}
