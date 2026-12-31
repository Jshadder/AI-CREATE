import type {Game} from './game.ts'
import {fireShot} from './combat.ts'
import {has} from './catalog.ts'
import {clamp,lerp,sign,sq} from './math.ts'
import type {Mob} from './model.ts'

// The pilot has no collision body. Clamp its perch to the hero's side of
// masonry and test the whole line of fire, including the first 7px at its mouth.
export interface Pilot {
  x:number;y:number;d:number;age:number;wind:number;release:number;swim:number
  opacity:number;quiet:number;peck:number;second:boolean;knocked:string;bubble:number
}
function clear(g:Game,x:number,y:number,X:number,Y:number){
  for(const a of g.list){
    if(!a.active||a.oneWay||Math.max(x,X)<a.x||Math.min(x,X)>a.x+a.w||Math.max(y,Y)<a.y||Math.min(y,Y)>a.y+a.h)continue
    if(x===X||y===Y)return false
    const u=(a.x-x)/(X-x),v=(a.x+a.w-x)/(X-x),r=(a.y-y)/(Y-y),s=(a.y+a.h-y)/(Y-y)
    if(Math.max(Math.min(u,v),Math.min(r,s))<=Math.min(Math.max(u,v),Math.max(r,s)))return false
  }
  return true
}
function target(g:Game,f:Pilot){
  let aim:Mob|undefined
  const p=g.p
  let best=218**2
  for(const m of g.mobs){
    if(m.dead||m.boss&&m.state==='sleep'||g.fourth?.duel&&m.kind==='twin')continue
    const dist=sq(m.x-p.x)+sq(m.y-m.h*.55-(p.y-20))
    if(dist<best&&clear(g,f.x,f.y,m.x,m.y-m.h*.5)){
      aim=m
      best=dist
    }
  }
  return aim
}
function tap(g:Game,f:Pilot,x:number,y:number){
  g.sound('knock',x,.38,f.second?1.95:1.63)
  g.burst(x,y,'#ffde88',6,41,'glint',f.d>0?Math.PI:0,2.9,54,1.62,.32)
  f.x-=f.d*3.8
}
export function pilotStep(g:Game,dt:number){
  if(!has(g.s,'familiar')){g.pilot=null;return}
  const p=g.p
  const cx=p.x,cy=p.y-p.h*.61
  const f=g.pilot??={x:cx,y:cy,d:p.face,age:0,wind:0,release:0,swim:0,opacity:1,quiet:0,peck:0,second:false,knocked:'',bubble:.15}
  if(Math.abs(f.x-cx)>158||Math.abs(f.y-cy)>102){f.x=cx;f.y=cy;f.age=0}
  f.age+=dt
  f.release=Math.max(0,f.release-dt)
  f.bubble-=dt
  if(f.bubble<=0){
    f.bubble=p.swim?.16:.39
    if(g.settings.particles>.18)g.particle(p.swim?'bubble':'glint',f.x-12*f.d,f.y+1,'#8bdcff',1.21,.38,-11*f.d,-11,-18)
  }
  const aim=target(g,f)
  f.quiet=aim?0:f.quiet+dt
  const wall=f.quiet>.5?g.list.find(a=>a.active&&a.breakable==='blade'&&
    Math.abs(a.x+a.w*.5-cx)<a.w*.5+110&&p.y>a.y&&p.y-p.h<a.y+a.h):undefined
  let x=cx-p.face*(p.swim?30:23)+Math.cos(f.age*3.2)*3,y=cy-(p.swim?12:24)+Math.sin(f.age*4.31)*3.4
  let dir=p.face
  if(wall){
    dir=sign(wall.x+wall.w*.5-cx)
    const wx=dir>0?wall.x:wall.x+wall.w
    y=clamp(cy+Math.sin(f.age*5)*2.7,wall.y+12,wall.y+wall.h-12)
    x=wx-dir*10
    if(Math.abs(f.x-x)<3.1&&Math.abs(f.y-y)<4.2&&f.knocked!==wall.id){
      tap(g,f,wx,y)
      f.peck=.226;f.second=true;f.knocked=wall.id
      g.advice('灯鱼在啄墙……',1.77)
    }
    if(f.second&&(f.peck-=dt)<=0){tap(g,f,wx,y);f.second=false}
  }else{
    f.second=false;f.peck=0
    if(aim)dir=sign(aim.x-f.x)
  }
  x=clamp(x,15,g.room.w-15);y=clamp(y,10,g.room.h-10)
  if(!clear(g,cx,cy,x,y)){
    x=cx;y=cy-(p.swim?0:8)
  }
  const pull=1-Math.exp(-(wall?11:9.6)*dt)
  f.swim+=dt*(1+Math.min(1,Math.abs(f.x-x)*.044))
  f.x=lerp(f.x,x,pull);f.y=lerp(f.y,y,pull)
  if(!clear(g,cx,cy,f.x,f.y)){f.x=x;f.y=y}
  f.d=dir
  let opacity=1
  for(const m of g.mobs){
    if(m.dead)continue
    const dx=Math.max(0,Math.abs(f.x-4*dir-m.x)-m.w*.5),dy=Math.max(0,Math.abs(f.y-(m.y-m.h*.5))-m.h*.5)
    opacity=Math.min(opacity,clamp((dx*dx+dy*dy)/660,.26,1))
  }
  f.opacity=lerp(f.opacity,opacity,1-Math.exp(-(f.opacity>opacity?28:12)*dt))
  if(!aim||p.echoCD>.142||!clear(g,cx,cy,f.x,f.y)){
    f.wind=0;return
  }
  f.wind+=dt
  if(f.wind<.14||p.echoCD>0)return
  const tx=aim.x,ty=aim.y-aim.h*.5,a=Math.atan2(ty-f.y,tx-f.x)
  const mx=f.x+Math.cos(a)*7,my=f.y+Math.sin(a)*7
  if(!clear(g,f.x,f.y,mx,my)){f.wind=0;return}
  f.wind=0;f.release=.128;p.echoCD=1.42
  fireShot(g,mx,my,tx,ty,184,Math.round(14+g.s.level*.66),'fish',true,'#8de6ff',{owner:'pilot',homing:5.2,radius:4})
  g.sound('fish',f.x,.46)
  f.x-=dir*4.4;f.y-=Math.sin(a)*3.7
}
