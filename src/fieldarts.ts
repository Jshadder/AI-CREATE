import type {Game} from './game.ts'
import type {Attack,Body,Mob} from './model.ts'
import type {Copy} from './apprentice.ts'
import {heroFrame} from './cels.ts'
import {arts} from './catalog.ts'
import {makeBody,move,hull} from './physics.ts'
import {type Point,type Rect,box,hit,clamp,dist2,sign,TAU} from './math.ts'
import {hurtMob} from './combat.ts'

type Base=Point & {power:number;age:number;life:number;dir:number}
export type Cord=Base & {id:'lampcord';cool:Map<Mob,number>;end:Point}
export type Pot=Base & {id:'salvo';ball:Body;landings:number;burst:number;size:number}
export type Jelly=Base & {id:'stormglass';path:Point[];pulses:number;last:number}
export type CopyCut=Rect & {age:number;face:number;cel:number;at:Point}
export type Book=Base & {id:'margins';left:number;last:number;cuts:CopyCut[]}
export type Working=Cord|Pot|Jelly|Book
const color=(q:Working)=>arts[q.id].color
export const tip=(g:Game)=>({x:g.p.x,y:g.p.y-(g.p.swim?7:19)})
const centre=(m:Mob)=>({x:m.x,y:m.y-m.h*.5})
const target=(m:Mob)=>!m.dead&&m.hp>0&&m.safe<=0&&(!m.boss||m.state!=='sleep')
// First contact on the finite segment. A vertical wire doesn't divide by
// zero and a target touched at its corner will register as a hit.
export function through(a:Point,b:Point,r:Rect,pad=0){
  const dx=b.x-a.x,dy=b.y-a.y
  const x=r.x-pad-a.x,X=x+r.w+pad*2,y=r.y-pad-a.y,Y=y+r.h+pad*2
  let lo=0,hi=1
  if(!dx){
    if(x>0||X<0)return Infinity
  }else{
    lo=Math.max(lo,(dx>0?x:X)/dx)
    hi=Math.min(hi,(dx>0?X:x)/dx)
  }
  if(!dy){
    if(y>0||Y<0)return Infinity
  }else{
    lo=Math.max(lo,(dy>0?y:Y)/dy)
    hi=Math.min(hi,(dy>0?Y:y)/dy)
  }
  return hi<lo?Infinity:lo
}
function allowance(g:Game,a:Point,b:Point,pad=0){
  let t=1
  for(const r of g.list)if(r.active&&!r.oneWay)t=Math.min(t,through(a,b,r,pad))
  return t
}
function trim(g:Game,a:Point,b:Point,pad=0){
  const t=allowance(g,a,b,pad)
  if(t<1){
    b.x=a.x+(b.x-a.x)*t
    b.y=a.y+(b.y-a.y)*t
  }
  b.x=clamp(b.x,6,g.room.w-6)
  b.y=clamp(b.y,5,g.room.h-5)
}
export function beginWork(g:Game,id:Copy,power:number){
  const p=g.p,dir=p.face,age=0,start=tip(g)
  const q={x:p.x+dir*32,y:start.y-2,dir,power,age}
  if(id==='lampcord'){
    q.x=p.x-dir*26;q.y=start.y-12
    trim(g,start,q,4)
    g.works=g.works.filter(w=>w.id!==id)
    g.works.push({...q,id,life:2.4,end:start,cool:new Map()})
  }else if(id==='salvo'){
    q.x=p.x+dir*13;q.y=start.y-5
    trim(g,start,q,6)
    const ball=makeBody(q.x,q.y+6,12,12)
    ball.vx=dir*(p.aimY>0?53:p.aimY<0?88:137)
    ball.vy=p.aimY>0?91:p.aimY<0?-301:-108
    g.works.push({...q,id,life:1.35,ball,landings:0,burst:-1,size:46})
  }else if(id==='stormglass'){
    q.x=p.x+dir*(p.aimY?25:51)
    q.y=start.y+(p.aimY<0?-63:p.aimY>0?10:-9)
    trim(g,start,q,6)
    g.works.push({...q,id,life:2.84,path:[],pulses:0,last:-2})
  }else{
    q.x=p.x-dir*18;q.y=start.y-16
    for(const w of g.works)if(w.id===id)w.left=0
    g.works.push({...q,id,life:6,left:3,cuts:[],last:-1})
  }
}
function filament(g:Game,w:Cord){
  const a=tip(g),dist=Math.sqrt(dist2(w,a))
  // Drag the lantern behind us. Crossing a veil or moving floor gathers
  // the thread safely back up on this side instead of hitting through it.
  if(dist>188){
    w.x=a.x+(w.x-a.x)*188/dist
    w.y=a.y+(w.y-a.y)*188/dist
  }
  trim(g,a,w)
  w.end=a
  if(w.age<.09)return
  for(const m of g.mobs){
    if(g.victory||!target(m)||w.age<(w.cool.get(m)??0)||through(a,w,hull(m),2)>1)continue
    if(hurtMob(g,m,w.power,sign(m.x-a.x),'silk')){
      w.cool.set(m,w.age+.418)
      const b=centre(m)
      g.burst(b.x,b.y,color(w),4,50,'glint',-1.48,TAU,32,1.75,.34)
    }
  }
}
function blow(g:Game,w:Pot,early:boolean){
  if(w.burst>=0)return
  w.burst=w.age;w.size=early?71:46;w.life=w.age+.33
  const {x,y,size}=w
  g.sound('powder',x,early?.95:.74,early?.88:1.09)
  g.vibrate(early?.58:.29,early?96:58,'heavy')
  g.shake(early?2.86:1.37)
  if(early){g.freeze(.044);g.ring(x,y,'#fff5c5',76,.294)}
  g.burst(x,y,'#ffa941',early?15:9,174,'ember',-1.57,TAU,289,2.23,.46)
  g.burst(x,y,'#fffcc6',11,237,'streak',-1.57,TAU,93,1.57,.35)
  for(const m of g.mobs){
    if(!target(m)||g.victory)continue
    const r=hull(m)
    const contact={x:clamp(x,r.x,r.x+r.w),y:clamp(y,r.y,r.y+r.h)}
    if(dist2(w,contact)>size*size||allowance(g,w,contact)<1)continue
    hurtMob(g,m,w.power*(early?1.75:1),sign(m.x-x),'powder',early)
  }
}
export function ignite(g:Game,r:Rect){
  for(const w of g.works)if(w.id==='salvo'&&w.burst<0&&hit(r,box(w.x-8,w.y-8,16,16)))blow(g,w,true)
}
function bounce(g:Game,w:Pot,dt:number){
  if(w.burst>=0)return
  const b=w.ball,dx=b.vx
  b.vy=Math.min(320,b.vy+dt*647)
  const res=move(b,g.list,dt)
  if(res.roof)b.vy=32
  if(res.wall||b.x<6||b.x>g.room.w-6){
    b.vx=-dx*.57;b.x=clamp(b.x,6,g.room.w-6)
    g.sound('clink',b.x,.44,1.19)
  }
  if(res.landed&&res.vy>29){
    w.landings++
    g.sound('clink',b.x,.53/w.landings,1.14+.07*w.landings)
    if(w.landings===1){b.vy=-res.vy*.45;b.vx*=.42;b.grounded=false;b.floor=null}
    else b.vx=0
  }
  w.x=b.x;w.y=b.y-6
  if(w.age>=w.life)blow(g,w,false)
}
function lightning(g:Game,w:Jelly){
  if(w.age<.17||w.age-w.last<.278||w.pulses===3)return
  const route:Mob[]=[]
  let prev:Point=w
  for(let i=0;i<4;i++){
    let dist=i?116**2:65**2,next:Mob|undefined
    for(const m of g.mobs){
      if(!target(m)||route.includes(m))continue
      const b=centre(m),d=dist2(b,prev)
      if(d>=dist||allowance(g,prev,b)<1)continue
      next=m;dist=d
    }
    if(!next)break
    route.push(next)
    prev=centre(next)
  }
  if(!route.length)return
  w.last=w.age;w.pulses++;w.life=w.age+(w.pulses===3?.34:.81)
  w.path=route.map(centre)
  g.sound('relay',w.x,.61,.92+w.pulses*.11)
  g.ring(w.x,w.y,color(w),34,.21)
  for(let i=0;i<route.length&&!g.victory;i++){
    const m=route[i],b=w.path[i]
    if(hurtMob(g,m,w.power,sign(m.x-w.x),'lightning')){
      g.burst(b.x,b.y,'#b0faff',6,100,'streak',.36,TAU,0,1.5,.219)
    }
  }
}
// One page per connected swing, even if the point crosses several
// bodies. The echo keeps its original pose and box when the hero moves.
export function playBack(g:Game,a:Attack,r:Rect){
  for(const w of g.works){
    if(w.id!=='margins'||w.last===a.serial||!w.left||w.age>=6)continue
    w.left--;w.last=a.serial
    w.cuts.push({...r,age:0,face:a.dir,at:{x:g.p.x,y:g.p.y},
      cel:heroFrame(a.kind,a.t/a.duration,g.p.run,a.weapon??g.s.weapon,!a.ground,a.skill)})
    g.sound('rubprint',g.p.x,.4,1.08)
  }
}
function inscribe(g:Game,w:Book,dt:number){
  const p=g.p
  w.x+=(p.x-p.face*21-w.x)*(1-Math.exp(-dt*16))
  w.y+=(p.y-39-w.y)*(1-Math.exp(-dt*16))
  if(w.age>=6)w.left=0
  for(let i=w.cuts.length-1;i>=0;i--){
    const a=w.cuts[i],old=a.age
    a.age+=dt
    if(old<.36&&a.age>=.36){
      g.sound('reprise',a.at.x,.64,.9+Math.min(3,i)*.075)
      g.burst(a.x+a.w*.5,a.y+a.h*.5,'#c6ffc3',7,116,'streak',a.face>0?0:Math.PI,1.81,154,1.16,.31)
      for(const m of g.mobs)if(target(m)&&hit(a,hull(m))&&!g.victory)hurtMob(g,m,w.power,a.face,'quill')
    }
    if(a.age>.57)w.cuts.splice(i,1)
  }
  if(w.cuts.length)w.life=Math.max(w.life,w.age+.04)
  else if(!w.left)w.life=0
}
export function updateArts(g:Game,dt:number){
  for(let i=g.notices.length-1;i>=0;i--)if((g.notices[i].age+=dt)>.91)g.notices.splice(i,1)
  for(let i=g.works.length-1;i>=0;i--){
    const w=g.works[i]
    w.age+=dt
    switch(w.id){
      case 'lampcord':filament(g,w);break
      case 'salvo':bounce(g,w,dt);break
      case 'stormglass':lightning(g,w);break
      case 'margins':inscribe(g,w,dt);break
    }
    if(w.age>=w.life)g.works.splice(i,1)
    if(g.victory)break
  }
}
