// Shared by the painter worker and the direct HTML Canvas path. All room
// variation comes from its own stable seed, independent of paint order.
import type {Room,Settings} from './model.ts'
import type {RoomArt as Art} from './prepare.ts'
import {pal} from './terrain.ts'
import {W,H,rnd,seed,clamp,sat} from './math.ts'
import {plate,snap,R,rect,gradient,tile,polygon,glow,ellipse,type Ctx,type Plate,seal} from './draw.ts'

let vignette:Plate
function paintVignette(c:Ctx,alpha=1) {
  if(!vignette){
    const d=plate(W,H)
    d.save();d.translate(W*.5,H*.46);d.scale(W/H*1.1,1.05)
    const f=d.createRadialGradient(0,0,45,0,0,201)
    f.addColorStop(0,'#04051b00');f.addColorStop(.5,'#04051b08');f.addColorStop(.8,'#06071838');f.addColorStop(1,'#03041198')
    rect(d,-W,-H,W*2,H*2,f);d.restore()
    rect(d,0,0,W,43,gradient(d,0,0,0,43,'#02061c63','#02061c00'))
    rect(d,0,H-39,W,39,gradient(d,0,H-39,0,H,'#01041400','#01041678'))
    vignette=seal(d)
  }
  const old=c.globalAlpha;c.globalAlpha=old*sat(alpha);c.drawImage(vignette,0,0,W,H);c.globalAlpha=old
}
export function flame(c:Ctx,x:number,y:number,t:number,col:string,s=1){
  const a=Math.sin(t*8.17+x*.45)*s,b=Math.sin(t*12+y)*s
  glow(c,x,y,24*s,col,.35+.086*b)
  polygon(c,[x-2*s,y+1,x-3*s,y-3,x+a,y-5*s,x+b*1.94,y-11*s-a,x+3*s,y-2,x+2*s,y],col)
  ellipse(c,x,y-2*s,1.34*s,2.9*s,'#fff9c3',a*.31)
}
function wheel(c:Ctx,x:number,y:number,size:number,angle:number,alpha=.61) {
  c.save();c.translate(R(x),R(y));c.rotate(angle);c.globalAlpha*=alpha
  tile(c,'objects10',-size*.5,-size*.5,size,size)
  c.restore()
}
export function emitters(c:Ctx,r:Room,a:Art,t:number,cx:number,cy:number,all:boolean){
  for(const l of a.lights){
    const {kind,x,y,phase,size}=l
    if(!all&&(x+size<cx||x-size>cx+W||y+size<cy||y-size>cy+H))continue
    const f=.58+.065*Math.sin(t*8.6+phase)+.038*Math.cos(t*21.119+phase)
    if(kind==='gear'){
      wheel(c,x,y,size,t*(x%2===0?.17:-.19)+phase,.58)
      continue
    }
    const col=kind==='fire'?'#ff6521':'#ffad44'
    c.save();c.globalCompositeOperation='lighter'
    glow(c,x,y,size,col,f*.72)
    if(kind==='lantern'||kind==='fire')glow(c,x,y,size*.39,'#ffeab4',f*.81)
    else for(let i=-2;i<=2;i++)flame(c,x+i*4,y+Math.abs(i)*2,t+i*2,'#ffbb57',.49)
    c.restore()
  }
  if(r.scheme==='spire'||r.h>H){
    for(let yy=H;yy<r.h;yy+=H){
      rect(c,0,yy-15,r.w,38,gradient(c,0,yy-15,0,yy+23,'#0b0a1c00','#0c102742','#0b0b2200'))
    }
  }
}
export const gutter=8
export type Tone=Pick<Settings,'brightness'|'light'>
export function viewName(r:Room,saved=false){
  return saved&&r.id==='quayside'?'quietferry':r.vista||r.zone
}
export function projection(r:Room,cx:number,cy:number){
  if(r.id==='mirrorhall')return {px:-10,py:-4,width:500,height:281.25,flip:false}
  if(r.scheme==='duet')return {px:-8,py:-4.5,width:496,height:279,flip:r.id==='needleStreet'}
  const rng=rnd(seed(r.id))
  const long=r.w>W||r.h>H
  const boss=!!r.boss
  const factor=r.id==='oriole'?1.018:r.id==='rushes'?1.036:r.id==='breakwater'?1.092:boss?1.015:long?1.162+rng()*.057:1.075
  const scaleX=r.id==='oriole'||r.id==='rushes'?.5:r.id==='breakwater'?.975:r.id==='atrium'?.5:.28+rng()*.46
  const width=R(W*factor),height=R(H*factor)
  const px=snap((W-width)*(r.w>W?cx/(r.w-W)*.89+.05:scaleX))
  const py=snap((H-height)*(r.h>H?cy/(r.h-H):.225+rng()*.48))
  const flip=r.zone!=='lamplit'&&r.id!=='oriole'&&r.id!=='rushes'&&r.id!=='breakwater'&&r.id!=='atrium'&&!boss&&rng()<.405
  return {px,py,width,height,flip}
}
export function plan(r:Room,settings:Tone,density:number,vista:string){
  const fixed=r.w===W&&r.h===H
  const {width,height}=projection(r,0,0)
  const dim=settings.light
  const light=r.id==='breakwater'?.11:r.zone==='garden'?.26:r.zone==='tower'?.28:r.zone==='foundry'?.19:r.zone==='nave'?.19:.18
  const shade=clamp(light+(r.dark||0)+(1-settings.brightness)*.57,.01,.62)
  const w=fixed?W+gutter*2:width,h=fixed?H+gutter*2:height
  const key=r.id+'|'+vista+'|'+density+'|'+shade+'|'+Number(dim)
  return {key,vista,density,shade,brightness:settings.brightness,dim,w,h,fixed}
}
export type Mural=ReturnType<typeof plan>
// In a fixed room combine terrain, tint and lens into a single opaque
// surface with four-sided bleed for landings and recoil. In the larger
// galleries the architecture remains independent for parallax.
export function paintMural(r:Room,job:Mural,a:CanvasImageSource,still?:Art,proof=false):Plate{
  const {w,h,shade,dim}=job
  const density=proof?1:job.density
  const {width,height,px,py,flip}=projection(r,0,0)
  const d=plate(w,h,false,density)
  if(still){
    rect(d,0,0,w,h,pal[r.zone].void)
    d.translate(gutter,gutter)
  }
  d.save()
  d.imageSmoothingEnabled=true;d.imageSmoothingQuality=proof?'low':'medium'
  if(flip){d.translate(still?W:width,0);d.scale(-1,1)}
  d.drawImage(a,still?px:0,still?py:0,width,height)
  d.restore()
  const ww=still?W:width,hh=still?H:height
  rect(d,-gutter,-gutter,w+2*gutter,h+2*gutter,'rgba(5,8,28,'+shade+')')
  rect(d,0,0,ww,hh,gradient(d,0,hh*.22,0,hh,'#07102500','#09102706','#080a1c61','#040612a1'))
  if(still){
    d.imageSmoothingEnabled=density<3
    d.drawImage(still.middle,0,0,W,H)
    d.imageSmoothingEnabled=false
    if(dim)emitters(d,r,still,0,0,0,true)
  }
  d.save()
  d.scale(ww/W,hh/H)
  paintVignette(d,r.zone==='deep'?1:.86)
  d.restore()
  return seal(d)
}
