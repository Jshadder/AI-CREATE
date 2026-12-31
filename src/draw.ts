import {arrived,atTitle,firstRooms} from './loading.ts'
import {Gallery} from './gallery.ts'
import {previews} from './folio.ts'
import {clamp, rgb, sat, TAU, tint} from './math.ts'
import {frames as mainFrames} from './frames.ts'
import {gestures} from './gestures.ts'
import {bestiary} from './bestiary.ts'
import {bossFrames} from './bossFrames.ts'
import {company} from './company.ts'
import {scholia} from './scholia.ts'
import {parley} from './parley.ts'
import {strides} from './stride.ts'
import {bout} from './bout.ts'
import {undertow} from './undertow.ts'
import {beacons} from './beacons.ts'
const frames={...mainFrames,...gestures,...bestiary,...bossFrames,...company,...beacons,...undertow,...bout,...strides,...parley,...scholia}
import {pieces,type Engraving} from './engraving.ts'
import {badges} from './aria.ts'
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
const stored=new Map<string,Blob>()
// A compressed backdrop is cheap to post to the scenery worker. Keep
// only the handles of the currently resident decoded images.
const compressed=new WeakMap<Picture,Blob>()
export function paintingFile(source:Picture){return compressed.get(source)}
function payload(name:string,reusable=false){
  const memory=stored.get(name)
  if(memory)return memory
  const bank=window.__res
  if(!bank?.[name])return
  const data=bank[name],split=data.indexOf(',')
  const body=new Blob([unpack(data.slice(split+1))],{type:data.slice(5,data.indexOf(';'))})
  delete bank[name]
  if(reusable)stored.set(name,body)
  return body
}
function imageResource(name:string,reusable=false){
  const blob=payload(name,reusable)
  return blob?URL.createObjectURL(blob):url(name)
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
    const d=small(96,96)
    const h=d.createRadialGradient(48,48,0,48,48,48)
    const base=col.slice(0,7)
    for(const [t,a] of [[0,'ea'],[.11,'a2'],[.27,'56'],[.48,'27'],[.76,'0c'],[1,'00']] as const)h.addColorStop(t,base+a)
    rect(d,0,0,96,96,h);g=seal(d)
    if(lamps.size<112)lamps.set(col,g)
  }
  const a=c.globalAlpha
  c.globalAlpha=a*sat(n);c.drawImage(g,R(x-r),R(y-r),R(r*2),R(r*2));c.globalAlpha=a
}
// Frequently sampled sources should be immutable. Passing a live canvas
// into another canvas can force a full raster flush between two glows.
const canStamp=typeof OffscreenCanvas!=='undefined'&&!!OffscreenCanvas.prototype.transferToImageBitmap
export function small(w:number,h:number):Ctx{
  w=Math.max(1,Math.ceil(w));h=Math.max(1,Math.ceil(h))
  if(!canStamp)return canvas(w,h)
  const c=new OffscreenCanvas(w,h).getContext('2d')
  if(!c)return canvas(w,h)
  c.imageSmoothingEnabled=false
  return c as unknown as Ctx
}
export type Plate=HTMLCanvasElement|ImageBitmap
export function seal(c:Ctx):Plate{
  const surface=c.canvas as unknown as OffscreenCanvas
  if(surface.transferToImageBitmap)try{return surface.transferToImageBitmap()}catch{}
  return c.canvas
}
export function release(img?:Plate){
  if(img&&'close' in img)img.close()
}
// Reuse drawing contexts while keeping the copy used by the compositor
// read-only. The HTML canvas fallback never has to read pixel data.
export class Inset {
  c:Ctx
  key=''
  image?:Plate
  constructor(w:number,h:number,sz:number,x=0,y=0){
    const d=this.c=small(w*sz,h*sz)
    d.setTransform(sz,0,0,sz,-x*sz,-y*sz)
    d.imageSmoothingEnabled=true
  }
  redraw(key:string,paint:(c:Ctx)=>void){
    const d=this.c
    if(key!==this.key||!this.image){
      d.save()
      d.resetTransform()
      d.clearRect(0,0,d.canvas.width,d.canvas.height)
      d.restore()
      d.save()
      paint(d)
      d.restore()
      release(this.image)
      this.image=seal(d)
      this.key=key
    }
    return this.image
  }
}
const lamps=new Map<string,Plate>()
type Picture=HTMLImageElement|ImageBitmap|HTMLCanvasElement
export const images:Record<string,Picture>={}
let atlas:CanvasImageSource
export const pageOf=(k:string)=>gestures[k]?'gestures':bestiary[k]?'bestiary':bossFrames[k]?'bossFrames':company[k]?'company':beacons[k]?'beacons':undertow[k]?'undertow':bout[k]?'bout':strides[k]?'stride':parley[k]?'parley':scholia[k]?'scholia':'atlas'
const sheetOf=(k:string):CanvasImageSource=>images[pageOf(k)]||atlas
type Cutout={picture:Plate;w:number;h:number}
const motifs=new Map<string,Cutout>()
let motifPixels=0
// Keep very large source textures off the per-frame drawing list. Sharing
// a 48 MB atlas across many tiny lights and badges can flush an entire
// canvas command buffer when switching source.
function cutout(key:string,f:number[],col?:string){
  const id=col?key+col:key
  let out=motifs.get(id)
  if(!out){
    const [sx,sy,w,h]=f
    const d=small(w,h)
    d.drawImage(sheetOf(key),sx,sy,w,h,0,0,w,h)
    if(col){d.globalCompositeOperation='source-in';rect(d,0,0,w,h,col)}
    while(motifPixels>2780000&&motifs.size){
      const head=motifs.keys().next().value!,b=motifs.get(head)!
      motifPixels-=b.w*b.h;motifs.delete(head)
      release(b.picture)
    }
    out={picture:seal(d),w,h}
    motifPixels+=w*h
    motifs.set(id,out)
  }
  return out.picture
}
export function sheets(a:ImageBitmap,masonry:ImageBitmap,craft:ImageBitmap) {
  atlas=images.atlas=a
  images.masonry=masonry
  images.craft=craft
}
type Progress=(i:number,n:number)=>void
// The tab icon already lives in <link rel=icon>. Awaiting it here would
// accidentally hold the first room behind every late painting in HTML.
const pictures=()=>(window.__list||[]).filter(f=>f!=='sprite/icon.png'&&/\.(png|webp|jpg)$/.test(f))
const stem=(f:string)=>f.substring(f.lastIndexOf('/')+1,f.lastIndexOf('.'))
const locations=new Map<string,string>()
const samples=new Map<string,Picture>()
// A still image remains available after its first full-resolution copy
// has been evicted. The compressed blob costs much less than a 6 MB surface.
// Chromium can release decoded HTML images before a HUD inset first
// samples them. A synchronous canvas flush would then decompress a whole
// portrait sheet on the first combat frame. Keep frequently cut sheets
// on the same immutable path as the sprites.
const sharedSheets=new Set(['insignia','characters','mirageFace','porcelainFaces','wickFace','villains','wings','colonnade','masonry','craft'])
type HandOff=(name:string,image:Blob|Picture)=>void
async function picture(f:string,reusable=false,send?:HandOff):Promise<Picture>{
  if(!stored.has(f))await arrived(f)
  const sheet=f.startsWith('sprite/')||sharedSheets.has(stem(f))
  if((reusable||f.startsWith('bg/')||sheet)&&typeof createImageBitmap!=='undefined'){
    try{
      // A decoded immutable image can be passed to the background painter.
      // Keep file: builds entirely in memory, including after LRU eviction.
      const body=payload(f,true)??(location.protocol!=='file:'?await (await fetch(url(f))).blob():null)
      if(body){
        if(sheet)send?.(stem(f),body)
        const img=await createImageBitmap(body)
        if(!reusable)stored.delete(f)
        if(reusable||f==='bg/quay.webp')compressed.set(img,body)
        return img
      }
    }catch{/* Older engines can use the HTMLImageElement path below. */}
  }
  const img=new Image()
  const src=imageResource(f,reusable)
  img.src=src
  try{await img.decode()}finally{if(src.startsWith('blob:'))URL.revokeObjectURL(src)}
  if(sheet){
    if(typeof createImageBitmap!=='undefined'){
      try{return await createImageBitmap(img)}catch{}
    }
    // With no transferable bitmaps, some engines drop decoded images
    // between two draws. Keep a single CPU canvas for the animation
    // sheets so a new footfall cannot decompress the entire 4K atlas.
    if(f.startsWith('sprite/')&&stem(f)!=='sight'){
      try{
        const safe=document.createElement('canvas')
        safe.width=img.naturalWidth;safe.height=img.naturalHeight
        const d=safe.getContext('2d',{willReadFrequently:true})
        if(d){
          d.drawImage(img,0,0)
          return safe
        }
      }catch{/* An old canvas size limit can still fall back to the image. */}
    }
  }
  return img
}
async function imageFile(f:string,send?:HandOff){
  const name=stem(f)
  const img=await picture(f,false,send)
  send?.(name,img)
  images[name]=img
  if(name==='atlas')atlas=img
}
const library=new Gallery<Picture>(
  name=>picture(locations.get(name)!,true),12_000_000,2,
  name=>console.warn('Full picture unavailable, using preview:',name))
export function pictureReady(name:string){return locations.has(name)?library.peek(name):images[name]}
export function streamArt(){return locations.size>0}
export function whenPictureReady(cb:()=>void){library.complete=cb}
export function libraryInfo(){return library.info}
export function anticipatePicture(name:string,now=false){
  if(locations.has(name))library.request(name,now)
}
function proof(name:string){
  let cached=samples.get(name)
  if(!cached){
    const [x,y,w,h]=previews[name]
    const q=small(w,h)
    q.drawImage(images.sight,x,y,w,h,0,0,w,h)
    cached=seal(q)
    while(samples.size>=12)samples.delete(samples.keys().next().value!)
    samples.set(name,cached)
  }
  return cached
}
function hang(f:string){
  const name=stem(f)
  locations.set(name,f)
  Object.defineProperty(images,name,{enumerable:true,configurable:true,
    get:()=>library.get(name)||proof(name)})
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
export async function worldArt(on:Progress,full=false,send?:HandOff,first?:()=>void){
  const later=pictures().filter(f=>!atTitle(f))
  const defer=!full?later.filter(f=>Object.hasOwn(previews,stem(f))):[]
  const all=firstRooms.filter(f=>later.includes(f)).concat(later.filter(f=>!firstRooms.includes(f)&&!defer.includes(f)))
  let i=0
  // Bound the number of concurrent WebP decodes on smaller devices. The
  // stream is in this same order, including terrain before the other rooms.
  const limit=window.__res?5:7
  let head=0,bound=false
  function publish(){
    if(bound)return
    bound=true
    for(const f of defer)hang(f)
    first?.()
  }
  async function decode(){
    while(head<all.length){
      await imageFile(all[head++],send)
      on(++i,all.length)
      // The proof sheet and the pier are enough to schedule a backdrop
      // while later character portraits are still arriving.
      if(!bound&&defer.length&&images.sight&&images.quay&&atlas&&images.masonry&&images.craft)publish()
    }
  }
  await Promise.all(Array.from({length:limit},decode))
  if(!atlas||defer.length&&!images.sight)throw Error('缺少画集。')
  publish()
}
export async function loadImages(on:Progress){
  await titleArt(on)
  await worldArt(on,true)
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
const cast=new Map<string,Plate>()
const actors=new Map<string,Plate>()
const margin=2
let castPixels=0
// Hero frames remain resident (about 5 MiB). The other bank is a
// bounded LRU for monsters plus a small reserve for alternative lighting.
export function hasPose(key:string,rim:number){
  return (key.startsWith('hero')?actors:cast).has(key+'/'+rim)
}
export function installPose(key:string,rim:number,pic:Plate){
  const id=key+'/'+rim,hero=key.startsWith('hero')
  const bank=hero?actors:cast
  if(bank.has(id)){release(pic);return}
  if(!hero){
    const n=pic.width*pic.height
    while(castPixels+n>3_700_000&&cast.size){
      const head=cast.keys().next().value!,old=cast.get(head)!
      castPixels-=old.width*old.height;cast.delete(head)
      release(old)
    }
    castPixels+=n
  }
  bank.set(id,pic)
}
export function makePose(k:string,rim:number){
  const f=frames[k]
  if(!f||!sheetOf(k))return
  const [sx,sy,w,h]=f
  const d=small(w+2*margin,h+2*margin),mask=small(w,h)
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
  return seal(d)
}
function outlined(k:string,rim:number){
  const id=k+'/'+rim,hero=k.startsWith('hero')
  const bank=hero?actors:cast
  const stamp=bank.get(id)
  if(stamp){
    if(!hero){bank.delete(id);bank.set(id,stamp)}
    return stamp
  }
  const pic=makePose(k,rim)!
  installPose(k,rim,pic)
  return pic
}
export function figure(c:Ctx,k:string,x:number,y:number,face=1,scale=1,rim=.53){
  const f=frames[k]
  if(!f||!atlas)return
  const a=outlined(k,rim)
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
  const direct=typeof document==='undefined'&&!color
  const a=direct?sheetOf(k):cutout(k,f,color),sx=direct?f[0]:0,sy=direct?f[1]:0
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
  if(typeof document==='undefined')c.drawImage(sheetOf(k),f[0],f[1],f[2],f[3],R(x),R(y),R(w),R(h))
  else c.drawImage(cutout(k,f),R(x),R(y),R(w),R(h))
  c.restore()
}
export function icon(c:Ctx,id:string|number,x:number,y:number,size:number,alpha=1){
  if(typeof id==='string'&&Object.hasOwn(badges,id)&&size>10){
    const key='sigil'+badges[id as keyof typeof badges]
    c.save();c.imageSmoothingEnabled=true
    iconSprite(c,key,x,y,size*1.084,1,alpha)
    c.restore();return
  }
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

