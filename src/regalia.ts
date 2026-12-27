import type {Stage} from './ui.ts'
import type {Ctx} from './draw.ts'
import {ring,ln,star,glow,icon,images,diamond,radial} from './draw.ts'
import {C,text} from './letter.ts'
import {entry} from './catalog.ts'
import {rosette,glint} from './bookwork.ts'
import {goldwork} from './metal.ts'
import {TAU,ease,smooth,rnd,seed} from './math.ts'
import type {Measure} from './loadout.ts'

// The first few pages of a new file still have empty space on the rack.
// Fill that space with illustrations, never with inert list entries.
export function stamp(c:Ctx,i:number,cx:number,cy:number,w:number,a=.57){
  const page=images.keepsakes
  if(!page)return
  const b=page.width/3
  c.save()
  c.globalAlpha*=a;c.imageSmoothingEnabled=true
  const offset=i===4?-.035:i===3?-.038:0
  c.drawImage(page,(i%3+offset)*b,Math.floor(i/3)*b,b,b,cx-w*.5,cy-w*.5,w,w)
  c.restore()
}

export function rewardLight(ui:Stage,x:number,y:number,k:string,age:number,scale=1){
  const {view:c,settings}=ui
  const n=entry(k)
  if(!(age>=0&&age<.72))return
  const f=age/.72,a=1-smooth(f),power=settings.light?.2:settings.flash
  glow(c,x,y,scale*48,n.color,a*power*.94)
  if(settings.light)return
  c.save()
  c.globalAlpha*=a
  ring(c,x,y,(9+ease(f)*26)*scale,n.color+'af',1.16*(1-f)+.25)
  star(c,x,y,(4+13*Math.cos(f*2.23))*scale,'#fff4da',f*.65,.082)
  if(settings.particles>0){
    const r=rnd(seed(k))
    for(let j=0;j<17;j++){
      const u=r()*TAU,m=(9+r()*28)*ease(f)
      const xx=x+Math.cos(u)*m*scale,yy=y+(Math.sin(u)*m*.87+23*f*f-21*f)*scale
      star(c,xx,yy,(.82+r()*1.86)*scale*(1-f),j%3?n.color:C.white,f*3+u)
    }
  }
  c.restore()
}
export function relic(ui:Stage,x:number,y:number,k:string,w:number,time=-2){
  const {view:c,t,settings}=ui
  const col=entry(k).color
  const ratio=w/62
  glow(c,x,y,w*.64,col,.24)
  rosette(c,x,y,w*.428,settings.light?0:t,.47)
  goldwork(c,'rose',x,y,w*1.057,1,w*1.035)
  c.save()
  c.globalAlpha*=.59
  c.fillStyle=radial(c,x,y,w*.387,col+'57','#13152c73','#040614dd')
  c.beginPath();c.arc(x,y,w*.353,0,TAU);c.fill()
  c.restore()
  const v=settings.light?0:Math.sin(t*2.3)
  icon(c,k,x,y+v*.74,w*.541)
  if(time>=0)rewardLight(ui,x,y,k,time,ratio)
  if(!settings.light&&settings.particles)glint(c,x-w*.251,y+w*.306,w*.45,t+1)
}

export function measureStats(c:Ctx,columns:Measure[],x:number,y:number,width:number,step=15){
  const w=(width-16)*.5
  for(let i=0;i<columns.length;i++){
    const m=columns[i],x0=x+(i%2)*(w+16),x1=x0+w,cy=y+step*(i>>1)
    if(i%2)diamond(c,x0-8,cy,1.04,C.edge)
    text(c,m.title,x0,cy,7.93,C.sub)
    const value=String(m.value)+m.unit
    if(m.benefit!==0){
      const colour=m.benefit>0?C.mint:'#ff9394'
      const gap=m.unit.length>1?36:29
      text(c,m.before+(m.unit==='%'?'%':''),x1-gap-12,cy,7.6,C.silver,'right',24)
      ln(c,x1-gap-8.5,cy,x1-gap-2.8,cy,C.rim,.56)
      ln(c,x1-gap-2.8,cy,x1-gap-4.97,cy-1.87,C.rim,.74)
      ln(c,x1-gap-2.8,cy,x1-gap-4.97,cy+1.87,C.rim,.74)
      text(c,value,x1,cy,9.13,colour,'right',gap-1,.54)
    }else text(c,value,x1,cy,8.83,C.vellum,'right',w-36,.55)
  }
}
export function beat(ui:Stage,k:string,info:string,ok=true){
  const p=ui.top
  p.key=k;p.then=info;p.cache.stamp=ui.t;p.cache.success=+ok
}
export function notice(ui:Stage,k:string){
  const {top:p}=ui
  if(p.key!==k||!p.then)return null
  const time=ui.t-p.cache.stamp
  if(time>=1.41)return null
  return {time,line:p.then,ok:!!p.cache.success}
}
