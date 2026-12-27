import {arrived,atTitle,firstRooms} from './loading.ts'
import {clamp, rgb, sat, TAU, tint} from './math.ts'
import {frames as mainFrames} from './frames.ts'
import {gestures} from './gestures.ts'
import {bestiary} from './bestiary.ts'
import {bossFrames} from './bossFrames.ts'
import {company} from './company.ts'
const frames={...mainFrames,...gestures,...bestiary,...bossFrames,...company}
import {pieces,type Engraving} from './engraving.ts'
import {entry} from './catalog.ts'
export type Ctx = CanvasRenderingContext2D
export type Paint = string|CanvasPattern|CanvasGradient
export const R=Math.round
export function canvas(w:number,h:number,alpha=true){
  const c=typeof document==='undefined'
    ?new OffscreenCanvas(1,1) as unknown as HTMLCanvasElement
    :document.createElement('canvas')
  c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h))
  const ctx=c.getContext('2d',{alpha})!;ctx.imageSmoothingEnabled=false
  return ctx
}
// World units stay constant at every resolution. Static artwork is normally
// sampled three times per unit. This keeps diagonal armour, lattice and
// hair edges legible while preserving a common pixel grid for moving sprites.
export const TEXELS=3
export function plate(w:number,h:number,alpha=true,density=TEXELS){
  const c=canvas(w*density,h*density,alpha)
  c.scale(density,density)
  return c
}
export function snap(a:number){return R(a*TEXELS)/TEXELS}

export function url(name:string){return 'assets/'+name}
export function unpack(data:string):ArrayBuffer{
  const native=(Uint8Array as unknown as {fromBase64?:(src:string)=>Uint8Array<ArrayBuffer>}).fromBase64
  if(native)return native.call(Uint8Array,data).buffer
  const raw=atob(data),dst=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)dst[i]=raw.charCodeAt(i)
  return dst.buffer
}
function imageResource(name:string){
  const bank=window.__res
  if(!bank?.[name])return url(name)
  const data=bank[name],split=data.indexOf(',')
  const body=new Blob([unpack(data.slice(split+1))],{type:data.slice(5,data.indexOf(';'))})
  delete bank[name]
  return URL.createObjectURL(body)
}
export function rect(c:Ctx,x:number,y:number,w:number,h:number,color:Paint){
  c.fillStyle=color;c.fillRect(R(x),R(y),R(w),R(h))
}
export function clipRect(c:Ctx,x:number,y:number,w:number,h:number) {
  c.beginPath();c.rect(x,y,w,h);c.clip()
}
export function stroke(c:Ctx,x:number,y:number,w:number,h:number,color:Paint,n=1) {
  c.strokeStyle=color;c.lineWidth=n;c.strokeRect(x,y,w,h)
}
export function ln(c:Ctx,x:number,y:number,X:number,Y:number,color:Paint,n=1){
  c.strokeStyle=color;c.lineWidth=n;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
export function line(c:Ctx,x:number,y:number,X:number,Y:number,color:Paint){
  x=R(x);y=R(y);X=R(X);Y=R(Y)
  c.fillStyle=color
  if (x===X||y===Y){
    c.fillRect(Math.min(x,X),Math.min(y,Y),Math.abs(x-X)+1,Math.abs(y-Y)+1)
    return
  }
  const dx=Math.abs(X-x),dy=Math.abs(Y-y),sx=x<X?1:-1,sy=y<Y?1:-1
  let err=dx-dy, max=dx+dy+1
  while(max-->0){
    c.fillRect(x,y,1,1)
    if(x===X&&y===Y)break
    const e=err*2
    if(e>-dy){err-=dy;x+=sx}
    if(e<dx){err+=dx;y+=sy}
  }
}
export function dot(c:Ctx,x:number,y:number,r:number,col:Paint){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
export function ellipse(c:Ctx,x:number,y:number,w:number,h:number,col:Paint,angle=0){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.max(.001,w),Math.max(.001,h),angle,0,TAU);c.fill()
}
export function ring(c:Ctx,x:number,y:number,r:number,color:Paint,n=1,st=0,end=TAU){
  c.strokeStyle=color;c.lineWidth=n;c.beginPath();c.arc(x,y,Math.max(.001,r),st,end);c.stroke()
}
export function polygon(c:Ctx,a:number[],color:Paint,edge?:Paint,b=1){
  c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
  c.closePath();c.fillStyle=color;c.fill()
  if(edge){c.lineWidth=b;c.strokeStyle=edge;c.stroke()}
}
export function diamond(c:Ctx,x:number,y:number,r:number,color:Paint,edge?:Paint,b=1,ratio=1){
  polygon(c,[x-r,y,x,y-r*ratio,x+r,y,x,y+r*ratio],color,edge,b)
}
export function star(c:Ctx,x:number,y:number,r:number,color:Paint,ang=0,thin=.21){
  if(r<=.03)return
  c.save();c.translate(x,y);c.rotate(ang)
  const p=r*thin
  polygon(c,[0,-r,p,-p,r*.82,0,p,p,0,r,-p,p,-r*.82,0,-p,-p],color);c.restore()
}
export function gradient(c:Ctx,x:number,y:number,X:number,Y:number,...colors:string[]){
  const f=c.createLinearGradient(x,y,X,Y)
  for(let i=0;i<colors.length;i++)f.addColorStop(i/(colors.length-1),colors[i])
  return f
}
export function radial(c:Ctx,x:number,y:number,r:number,...colors:string[]){
  const f=c.createRadialGradient(x,y,0,x,y,r)
  for(let i=0;i<colors.length;i++)f.addColorStop(i/(colors.length-1),colors[i])
  return f
}
export function glow(c:Ctx,x:number,y:number,r:number,col:string,n=1){
  if(!(n>.002)||r<1)return
  let g=lamps.get(col)
  if(!g){
    const d=canvas(96,96)
    const h=d.createRadialGradient(48,48,0,48,48,48)
    const base=col.slice(0,7)
    for(const [t,a] of [[0,'ea'],[.11,'a2'],[.27,'56'],[.48,'27'],[.76,'0c'],[1,'00']] as const)h.addColorStop(t,base+a)
    rect(d,0,0,96,96,h);g=d.canvas
    if(lamps.size<112)lamps.set(col,g)
  }
  const a=c.globalAlpha
  c.globalAlpha=a*sat(n);c.drawImage(g,R(x-r),R(y-r),R(r*2),R(r*2));c.globalAlpha=a
}
const lamps=new Map<string,HTMLCanvasElement>()
export const images:Record<string,HTMLImageElement>={}
let atlas:CanvasImageSource
const sheetOf=(k:string):CanvasImageSource=>gestures[k]?images.gestures:bestiary[k]?images.bestiary:bossFrames[k]?images.bossFrames:company[k]?images.company:atlas
const masks:Record<string,HTMLCanvasElement>={}
export function sheets(a:ImageBitmap,masonry:ImageBitmap,craft:ImageBitmap) {
  atlas=a
  images.masonry=masonry as unknown as HTMLImageElement
  images.craft=craft as unknown as HTMLImageElement
}
type Progress=(i:number,n:number)=>void
const pictures=()=>(window.__list||[]).filter(f=>/\.(png|webp|jpg)$/.test(f))
async function imageFile(f:string){
  await arrived(f)
  const img=new Image()
  const src=imageResource(f)
  img.src=src
  try{await img.decode()}finally{if(src.startsWith('blob:'))URL.revokeObjectURL(src)}
  const name=f.substring(f.lastIndexOf('/')+1,f.lastIndexOf('.'))
  images[name]=img
  if(name==='atlas')atlas=img
}
const fonts=[['Vesper','vesper'],['Tide','tide'],['Diary','diary'],['Roman','roman']]
async function addFace([name,file]:string[]){
  const key='font/'+file+'.woff'
  await arrived(key)
  const src=imageResource(key)
  try{
    const face=await new FontFace(name,'url("'+src+'")').load()
    document.fonts.add(face)
  }catch{/* A missing font should fall through to the system CJK family. */}
  finally{if(src.startsWith('blob:'))URL.revokeObjectURL(src)}
}
export async function titleArt(on:Progress){
  const all=pictures().filter(atTitle)
  let i=0
  const tick=()=>on(++i,all.length+fonts.length)
  await Promise.all([...all.map(f=>imageFile(f).then(tick)),...fonts.map(pair=>addFace(pair).then(tick))])
  if(!images.logotype||!images.cover)throw Error('缺少封面。')
}
export async function worldArt(on:Progress){
  const later=pictures().filter(f=>!atTitle(f))
  const all=firstRooms.filter(f=>later.includes(f)).concat(later.filter(f=>!firstRooms.includes(f)))
  let i=0
  // Bound the number of concurrent WebP decodes on smaller devices. The
  // stream is in this same order, including terrain before the other rooms.
  const limit=window.__res?5:7
  let head=0
  async function decode(){
    while(head<all.length){
      await imageFile(all[head++])
      on(++i,all.length)
    }
  }
  await Promise.all(Array.from({length:limit},decode))
  if(!atlas)throw Error('缺少画集。')
}
export async function loadImages(on:Progress){
  await titleArt(on)
  await worldArt(on)
}
// One sheet of fixture and ledge art shared by live scenery and the
// offline room painter. Keep the top of every platform on its collider.
export function detail(c:Ctx,k:Engraving,x:number,y:number,w:number,h:number,alpha=1,flip=1) {
  if(!images.craft||w<.01||h<.01||alpha<=0)return
  const [sx,sy,sw,sh]=pieces[k]
  c.save()
  c.imageSmoothingEnabled=true
  c.globalAlpha*=sat(alpha)
  if(flip<0){c.translate(x+w,y);c.scale(-1,1);x=0;y=0}
  c.drawImage(images.craft,sx,sy,sw,sh,snap(x),snap(y),snap(w),snap(h))
  c.restore()
}
// A silhouette and its key light travel as one bitmap, preventing a
// half-pixel flicker during flips and sub-pixel movement. Only the poses
// which actually enter the viewport need a backing surface.
const cast=new Map<string,HTMLCanvasElement>()
const margin=2
let castPixels=0
function outlined(k:string,f:number[],rim:number){
  const stamp=cast.get(k)
  if(stamp)return stamp
  const [sx,sy,w,h]=f
  const d=canvas(w+2*margin,h+2*margin),mask=canvas(w,h)
  const source=sheetOf(k)
  mask.drawImage(source,sx,sy,w,h,0,0,w,h)
  mask.globalCompositeOperation='source-in'
  rect(mask,0,0,w,h,'#090818')
  const edge=Math.max(1,Math.floor(f[6]*.6))
  d.globalAlpha=.91;d.drawImage(mask.canvas,margin-edge,margin+edge)
  d.globalAlpha=.79;d.drawImage(mask.canvas,margin+edge,margin)
  rect(mask,0,0,w,h,'#f8eacc')
  d.globalAlpha=rim;d.drawImage(mask.canvas,margin,margin-edge)
  d.globalAlpha=1;d.drawImage(source,sx,sy,w,h,margin,margin,w,h)
  while(castPixels>3_200_000&&cast.size){
    const key=cast.keys().next().value!,old=cast.get(key)!
    castPixels-=old.width*old.height;cast.delete(key)
  }
  castPixels+=d.canvas.width*d.canvas.height
  cast.set(k,d.canvas)
  return d.canvas
}
export function figure(c:Ctx,k:string,x:number,y:number,face=1,scale=1,rim=.53){
  const f=frames[k]
  if(!f||!atlas)return
  const a=outlined(k,f,rim)
  const s=scale/f[6]
  const ox=snap((f[4]+margin)*s),oy=snap((f[5]+margin)*s)
  const w=snap(a.width*s),h=snap(a.height*s)
  if(face<0){
    c.save();c.translate(x,y);c.scale(-1,1)
    c.drawImage(a,-ox,-oy,w,h)
    c.restore()
  }else c.drawImage(a,x-ox,y-oy,w,h)
}
// Anchors are authored per pose rather than guessed from the sword tip.
export function sprite(c:Ctx,k:string,x:number,y:number,face=1,scale=1,color?:string,alpha=1){
  const f=frames[k]
  if(!f||!atlas||alpha<=0)return
  let a=sheetOf(k),sx=f[0],sy=f[1]
  if(color){
    const id=k+color
    if(!masks[id]){
      const d=canvas(f[2],f[3])
      d.drawImage(a,sx,sy,f[2],f[3],0,0,f[2],f[3]);d.globalCompositeOperation='source-in'
      rect(d,0,0,f[2],f[3],color)
      masks[id]=d.canvas
    }
    a=masks[id];sx=sy=0
  }
  const s=scale/f[6],ox=snap(f[4]*s),oy=snap(f[5]*s),w=snap(f[2]*s),h=snap(f[3]*s)
  const old=c.globalAlpha
  if(alpha!==1)c.globalAlpha=old*sat(alpha)
  x=snap(x);y=snap(y)
  if(face<0){
    c.save();c.translate(x,y);c.scale(-1,1)
    c.drawImage(a,sx,sy,f[2],f[3],-ox,-oy,w,h)
    c.restore()
  }else c.drawImage(a,sx,sy,f[2],f[3],x-ox,y-oy,w,h)
  if(alpha!==1)c.globalAlpha=old
}
export function tile(c:Ctx,k:string,x:number,y:number,w:number,h:number,face=1,alpha=1){
  const f=frames[k]
  if(!f||!atlas)return
  c.save();c.globalAlpha*=sat(alpha)
  if(face<0){c.translate(x+w,y);c.scale(-1,1);x=0;y=0}
  c.drawImage(sheetOf(k),f[0],f[1],f[2],f[3],R(x),R(y),R(w),R(h))
  c.restore()
}
export function icon(c:Ctx,id:string|number,x:number,y:number,size:number,alpha=1){
  const n=typeof id==='number'?id:entry(id).icon
  const f=frames['icon'+n]
  if(!f)return
  const factor=size/Math.max(f[2],f[3])
  tile(c,'icon'+n,x-f[2]*factor*.5,y-f[3]*factor*.5,f[2]*factor,f[3]*factor,1,alpha)
}
// Fit an entire set of poses with a single world scale. The stance stays
// planted in the bestiary even when a weapon extends past the shoulders.
const runs=new Map<string,{w:number;h:number;x:number;y:number}>()
export function specimen(c:Ctx,k:string,cel:number,x:number,y:number,w:number,h:number,face=1){
  let run=runs.get(k)
  if(!run){
    let l=0,t=0,r=0,b=0
    for(let n=0;n<=9;n++){
      const f=frames[k+n];if(!f)continue
      l=Math.min(l,-f[4]/f[6]);t=Math.min(t,-f[5]/f[6])
      r=Math.max(r,(f[2]-f[4])/f[6]);b=Math.max(b,(f[3]-f[5])/f[6])
    }
    run={w:r-l,h:b-t,x:(r+l)/2,y:(b+t)/2}
    runs.set(k,run)
  }
  const scale=Math.min(w/run.w,h/run.h,3)
  figure(c,k+cel,x-face*scale*run.x,y-scale*run.y,face,scale)
}
export function iconSprite(c:Ctx,name:string,x:number,y:number,size:number,face=1,alpha=1){
  const f=frames[name];if(!f)return
  const sc=size/Math.max(f[2],f[3])
  tile(c,name,x-f[2]*sc*.5,y-f[3]*sc*.5,f[2]*sc,f[3]*sc,face,alpha)
}
export function darken(c:Ctx,x:number,y:number,w:number,h:number,alpha=.6){
  c.save();c.globalAlpha*=alpha;rect(c,x,y,w,h,'#020514');c.restore()
}
export function backdrop(c:Ctx,name:string,x:number,y:number,w:number,h:number,cover=true,align=.5,fraction=1){
  const img=images[name];if(!img)return
  const scale=(cover?Math.max:Math.min)(w/img.width,h/img.height)*fraction
  const ww=img.width*scale,hh=img.height*scale
  c.save();clipRect(c,x,y,w,h);c.imageSmoothingEnabled=true
  c.drawImage(img,x+(w-ww)*align,y+(h-hh)*.5,ww,hh);c.restore()
}

