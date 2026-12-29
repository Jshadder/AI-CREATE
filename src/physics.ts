import { H, W, box, clamp, hit, lerp, TAU, sat, smooth, sign, DT } from './math.ts'
import type { Body, Platform, Surface, Hazard, Room, Hero, Save, Exit, Settings } from './model.ts'
import { owns } from './save.ts'

export const RUN = 173, JUMP = 397, G_UP = 965, G_DOWN = 1270, G_SHORT = 2250, G_APEX = 720, MAX_FALL=430
export const COYOTE=.094, BUFFER=.135, HERO_WIDTH=14, HERO_HEIGHT=36, LOW=21
export const STEP=4, SNAP=3
export const hull=(b:Body) => box(b.x-b.w*.5,b.y-b.h,b.w,b.h)
export const core=(b:Body) => box(b.x-b.w*.5+1,b.y-b.h+2,b.w-2,b.h-4)
export const cycle=(t:number,p:number,offset=0)=>p===0?0:(t/p+offset)%1
export const sweep=(t:number,p:number,offset=0)=>p===0?0:.5-.5*Math.cos(TAU*cycle(t,p,offset))
export function isOpen(s:Surface,save:Save,pulses:Record<string,number>){
  if(!s.key) return false
  return owns(save,s.key) || (pulses[s.key]||0)>0
}
export function active(s:Surface,save:Save,pulses:Record<string,number>){
  switch(s.kind){
    case 'door':case 'seal':case 'glass':case 'wall':return !isOpen(s,save,pulses)
    case 'bridge':return isOpen(s,save,pulses)
    default:return true
  }
}
export function platforms(r:Room,s:Save,pulses:Record<string,number>={},time=0):Platform[] {
  return r.surfaces.map(d=>{
    const k=sweep(time,d.period,d.phase)
    return {...d,startX:d.x,startY:d.y,x:d.x+k*d.dx,y:d.y+k*d.dy,active:active(d,s,pulses),carryX:0,carryY:0,pressed:0}
  })
}
// Record a mechanism transition once, including activations between
// platform ticks. The renderer can follow the same clock as collision.
export function syncLock(p:Platform,s:Save,pulses:Record<string,number>,time:number){
  const open=active(p,s,pulses)
  if(open===p.active)return
  p.active=open;p.switchedAt=time
}
export function updatePlatforms(list:Platform[],time:number,s:Save,pulses:Record<string,number>,b:Body,dt=DT) {
  for(const p of list){
    if(p.key)syncLock(p,s,pulses,time)
    if(p.period){
      const k=sweep(time,p.period,p.phase)
      const x=p.startX+k*p.dx,y=p.startY+k*p.dy
      p.carryX=x-p.x;p.carryY=y-p.y;p.x=x;p.y=y
    }
    if(p.kind==='crumb'){
      if(b.floor===p&&p.pressed===0)p.pressed=.001
      if(p.pressed>0){
        p.pressed+=dt;p.active=p.pressed<.42
        if(p.pressed>=2.35){p.pressed=0;p.active=true}
      }
    }
  }
}
export function hazardAt(h:Hazard,t:number) {
  const phase=cycle(t,h.period,h.phase)
  const n=sweep(t,h.period,h.phase)
  const r={x:h.x+h.dx*n,y:h.y+h.dy*n,w:h.w,h:h.h,phase,on:true,warn:false}
  if(h.kind==='steam'||h.kind==='ray'){
    r.on=phase>.52&&phase<.84
    r.warn=phase>.28&&phase<=.52
  }
  if(h.kind==='pendulum'){
    const angle=(.5-n)*2*.99, h0=h.y+h.h/2, len=h0+12
    r.x=h.x+Math.sin(angle)*h.dx;r.y=h.y+(Math.cos(angle)-1)*len
  }
  return r
}
export function touchesHazard(b:Body,h:Hazard,t:number){
  const r=hazardAt(h,t)
  if (!r.on)return false
  const a=core(b)
  if(!hit(a,r))return false
  if(h.kind==='saw'||h.kind==='gear'||h.kind==='pendulum'){
    const x=r.x+r.w*.5,y=r.y+r.h*.5
    return (clamp(x,a.x,a.x+a.w)-x)**2+(clamp(y,a.y,a.y+a.h)-y)**2<(.435*r.w)**2
  }
  return true
}
export function makeBody(x:number,y:number,w:number,h:number):Body{
  return {x,y,w,h,vx:0,vy:0,face:1,grounded:false,floor:null}
}
export function floorAt(list:Platform[],x:number,y:number,dist=4,half=1,skip?:Platform|null){
  let best:Platform|null=null
  let height=y+dist
  for (const p of list) {
    if (!p.active||p===skip||p.kind==='veil'||x+half<=p.x||x-half>=p.x+p.w||p.y<y-2||p.y>height) continue
    best=p;height=p.y
  }
  return best
}
export function standing(b:Body,list:Platform[]){
  let p=floorAt(list,b.x,b.y,4,b.w*.45)
  b.floor=p;b.grounded=!!p
  if(p){b.y=p.y;b.vy=0}
}
export function ceiling(b:Body,list:Platform[],height:number) {
  for(const p of list){
    if(!p.active||p.oneWay||p.kind==='veil')continue
    if(p.y+p.h>b.y-height && p.y<b.y-1 && p.x<b.x+b.w/2 && p.x+p.w>b.x-b.w/2)return p
  }
  return null
}
export interface MoveResult { wall:Platform|null; roof:Platform|null; impact:Platform|null; landed:boolean; vy:number }
export interface Options { swim?:boolean; skipSoft?:boolean; throughVeil?:boolean; kick?:boolean; dive?:boolean; hero?:boolean; breakGlass?:(s:Platform)=>void }
export function move(b:Body,list:Platform[],dt:number,options:Options={}):MoveResult{
  const r:MoveResult={wall:null,roof:null,impact:null,landed:false,vy:b.vy}
  const was=b.grounded, support=b.floor, hw=b.w/2
  if(support&&support.active&&was){b.x+=support.carryX;b.y+=support.carryY}
  const ox=b.x, oy=b.y
  let nx=ox+b.vx*dt
  const ny=oy+b.vy*dt
  const eps=.015
  for(const p of list){
    if(!p.active||p.oneWay||options.throughVeil&&p.kind==='veil')continue
    if(oy<=p.y+eps||oy-b.h>=p.y+p.h-eps)continue
    if(nx+hw<=p.x||nx-hw>=p.x+p.w)continue
    if(p.y>=b.y-STEP&&b.grounded&&p.kind!=='veil'&&p.kind!=='door'){b.y=p.y;continue}
    if(ox+hw<=p.x+eps&&nx+hw>p.x){nx=p.x-hw;b.vx=0;r.wall=p}
    else if(ox-hw>=p.x+p.w-eps&&nx-hw<p.x+p.w){nx=p.x+p.w+hw;b.vx=0;r.wall=p}
    else if(ox+hw>p.x&&ox-hw<p.x+p.w&&p.kind!=='veil'){
      // A moving support has brought us into a wall.
      nx=ox<p.x+p.w/2?p.x-hw:p.x+p.w+hw
      b.vx=0;r.wall=p
    }
  }
  b.x=nx
  let y=ny
  b.grounded=false;b.floor=null
  const foot=b.w/2-.6
  let floor=Infinity
  for(const p of list){
    if(!p.active||options.throughVeil&&p.kind==='veil'||p.oneWay&&options.skipSoft)continue
    if(b.x+foot<=p.x||b.x-foot>=p.x+p.w)continue
    const top=p.y, base=top+p.h
    if(ny>=top-eps && oy<=top+eps+(p===support?0:Math.max(0,-p.carryY)) && b.vy>=-eps && top<floor) {
      if(options.dive&&p.breakable==='plunge'&&options.breakGlass){
        options.breakGlass(p)
        if(!p.active)continue
      }
      y=top;floor=top;b.grounded=true;b.floor=p;r.impact=p
    } else if(!p.oneWay&&b.vy<0&&oy-b.h>=base-eps&&y-b.h<=base) {
      if(options.kick){
        // Slide past the last few pixels of a corner when the head just grazes it.
        const toLeft=b.x+hw-p.x,toRight=p.x+p.w-(b.x-hw)
        if (toLeft>0&&toLeft<=4){b.x-=toLeft;continue}
        if (toRight>0&&toRight<=4){b.x+=toRight;continue}
      }
      y=base+b.h;b.vy=0;r.roof=p
    }
  }
  if(b.grounded)b.vy=0
  b.y=y;r.landed=!was&&b.grounded
  return r
}
export function stopAtVeil(b:Hero,list:Platform[]){
  let inside=false
  for(const p of list)if(p.active&&p.kind==='veil'&&hit(p,hull(b))){
    if(b.dash>0){inside=true;continue}
    const side=b.wasVeil ? b.dashFace : sign(b.x-p.x-p.w*.5)
    b.x=side<0?p.x-b.w*.5:p.x+p.w+b.w*.5
  }
  b.wasVeil=inside
}
export function nearExit(r:Room,side:'left'|'right',y:number){
  let best:Exit|undefined
  for(const e of r.exits)if(e.side===side && y<=e.y+10&&y>=e.y-98 && (!best||Math.abs(y-e.y)<Math.abs(y-best.y))) best=e
  return best
}
export function checkEdge(b:Body,p:Platform,dir:number,reach=5){
  const edge=b.x+dir*(b.w/2+reach)
  return edge<p.x||edge>p.x+p.w
}
export function applyGravity(b:Hero,dt:number,held:boolean) {
  let g=G_DOWN
  if(b.vy<0)g=held&&!b.cutJump?G_UP:G_SHORT
  if(held&&!b.cutJump && Math.abs(b.vy)<68)g=G_APEX
  if(b.dive>0)g=2110
  b.vy=Math.min(b.dive>0?610:MAX_FALL,b.vy+g*dt)
}
export function forgivingFloor(p:Hero,platforms:Platform[],dist=10){
  return p.vy>=0&&!!floorAt(platforms,p.x,p.y,dist,p.w*.5)
}
export function wallAhead(b:Body,a:Platform[],dir:number,dist:number){
  const min=Math.min(b.x,b.x+dir*dist),max=Math.max(b.x,b.x+dir*dist)
  return a.some(p=>p.active&&!p.oneWay&&p.y<b.y-2&&p.y+p.h>b.y-b.h+2&&p.x<max&&p.x+p.w>min)
}
export function gravityGround(b:Body,list:Platform[],dt:number){
  b.vy=Math.min(MAX_FALL,b.vy+G_DOWN*dt)
  return move(b,list,dt)
}
// Walk up to the two bells from the east. Keep the fencer and the
// player on screen together during the return stroke and landing.
// Leaving west restores the normal composition without a camera cut.
function stageX(x:number,r:Room,offset:number){
  const follow=x-W*.5+offset
  if(r.id!=='tideglass')return follow
  const atWest=76+Math.max(0,x-487)*1.78
  return Math.min(follow,atWest)
}
export class Camera {
  x=0;y=0;lead=0;targetY=0;look=0;float=0;shock=0;landing=0
  oldX=0;oldY=0
  private launch=0
  private followDrop=0
  private glide=99
  private pan=0
  snap(b:Hero,r:Room){
    this.x=clamp(stageX(b.x,r,W*.03),0,r.w-W);this.y=clamp(b.y-190,0,r.h-H)
    this.oldX=this.x;this.oldY=this.targetY=this.y;this.look=this.lead=this.float=this.landing=this.shock=0
    this.launch=b.y;this.followDrop=this.pan=0;this.glide=99
  }
  update(b:Hero,r:Room,dt:number,look:number,list?:Platform[]){
    this.oldX=this.x;this.oldY=this.y
    // Follow momentum instead of the last facing while attacking or
    // turning. Small reversals do not swing the whole room around.
    const v=b.vx,fast=smooth((Math.abs(v)-195)/185)
    const forward=lerp(b.face*7,clamp(v*.213,-46,46),smooth(Math.abs(v)/36))
    this.lead=lerp(this.lead,forward,1-Math.exp(-dt*(4.3+fast*3.9)))
    const ox=clamp(stageX(b.x,r,this.lead),0,r.w-W)
    this.pan=lerp(this.pan,clamp((ox-this.x)*(11.7+2.1*fast),-592,592),1-Math.exp(-dt*44))
    this.x+=this.pan*dt
    if(Math.abs(this.x-ox)<.04&&Math.abs(this.pan)<2){this.x=ox;this.pan=0}
    // Short hops on a single shelf stay inside the stationary band.
    // Once the player drops below take-off, expose the next landing.
    // Closing the band again is deliberately slower than opening it.
    if(b.grounded)this.launch=b.y
    const down=b.vy>60&&!b.grounded
    let across=down?smooth((b.y-this.launch)/28):0
    if(list&&down&&across<1&&b.y>this.launch-84&&!b.swim&&!b.dive){
      // A short jump may land back on the very same shelf. Scout just
      // ahead of the boots before opening up space underneath.
      const fall=clamp((this.launch-b.y+9)/Math.max(231,b.vy),.024,.139)
      const support=floorAt(list,b.x+b.vx*fall,b.y,Math.min(this.launch+14-b.y,88),b.w*.5)
      if(!support||b.dropThrough&&support.oneWay)across=smooth((b.y-this.launch+74)/76)
    }
    let drop=b.swim?sat(.5+b.vy/350):b.dive?1:across*smooth((b.vy-60)/235)
    // Ease back into the ground framing before contact. Following a
    // full-speed dive past the landing point makes the view bounce.
    let settle=Infinity
    if(list&&down&&!b.swim&&this.followDrop>.09){
      const landing=floorAt(list,b.x+b.vx*.072,b.y,96,b.w*.42)
      if(landing&&!(b.dropThrough&&landing.oneWay)){
        drop*=smooth((landing.y-b.y-7)/87)
        settle=landing.y-190
      }
    }
    this.followDrop=lerp(this.followDrop,drop,1-Math.exp(-dt*(drop>this.followDrop?16.8:10.8)))
    const rise=b.hook?136:b.wings||b.vy< -409?106:99
    const up=b.vy< -30&&!b.grounded
    this.glide=lerp(this.glide,up?rise:99,1-Math.exp(-dt*18))
    const high=this.glide,low=195-this.followDrop*85
    if(b.grounded)this.targetY=b.y-190
    else if(b.swim)this.targetY=b.y-154+clamp(.205*b.vy,-33,44)
    else {
      this.targetY=clamp(this.targetY,b.y-low,b.y-high)
      // Crest a staircase with the player. The next shelf is often
      // only 6px below the apex, with another jump already buffered.
      if(list&&b.y<this.launch-22&&b.vy> -131&&!b.dropThrough&&!b.dive&&!b.hook){
        const time=clamp((138-b.vy)*.00056,.008,.139)
        const shelf=floorAt(list,b.x+b.vx*time,b.y,39,b.w*.39)
        if(shelf&&shelf.y<this.launch-22){
          const lift=smooth((b.vy+131)/185)*smooth((40+b.y-shelf.y)/31)
          this.targetY=Math.min(this.targetY,lerp(b.y-high,shelf.y-188,lift))
        }
      }
    }
    this.targetY=clamp(this.targetY,0,Math.min(r.h-H,settle))
    this.look=lerp(this.look,look*65,1-Math.exp(-dt*6.5))
    const aim=clamp(this.targetY+this.look,0,r.h-H)
    const pace=b.grounded?10.2:down?14+this.followDrop*6:14
    const desired=clamp((aim-this.y)*pace,-545,b.dive?653:515)
    this.float=lerp(this.float,desired,1-Math.exp(-dt*37))
    this.y=clamp(this.y+this.float*dt,b.y-H+56,b.y-60)
    this.x=clamp(this.x,0,r.w-W);this.y=clamp(this.y,0,r.h-H)
    this.shock=Math.max(0,this.shock-dt*35);this.landing=lerp(this.landing,0,dt*19)
  }
  bump(magnitude:number,setting:number){this.shock=Math.max(this.shock,magnitude*setting)}
}
