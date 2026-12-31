import type { Room, Weapon } from './model.ts'
import {undertow} from './undertow.ts'
import {firstHand} from './bout.ts'
import {paintingFile,anticipatePicture,images,installPose,hasPose,pictureReady,whenPictureReady,streamArt,release,type Plate} from './draw.ts'
import {paintMural,plan,viewName,type Tone,type Mural} from './mural.ts'
import {isBoss} from './catalog.ts'
import {makeRoomArt} from './terrain.ts'
declare const __STUDIO__:string
export type RoomArt={middle:HTMLCanvasElement|ImageBitmap,ground?:HTMLCanvasElement|ImageBitmap,lights:ReturnType<typeof makeRoomArt>['lights']}
const stash=new Map<string,RoomArt>()
let totalArea=0
// About 82 MiB of RGBA, independently of how many multi-storey
// galleries and water layers remain in the neighbourhood.
const budget=21_500_000
const area=(a:RoomArt)=>a.middle.width*a.middle.height*(a.ground?2:1)
const pending=new Set<string>()
const waiting=new Map<string,Room>()
let artist:Worker|undefined
let live='',ready=false
export const prepStats={async:0,sync:0,poses:0,ready:false,supported:false,murals:0,direct:0,drafts:0,muralFallbacks:0}
function dispose(a:RoomArt){
  if('close' in a.middle)a.middle.close()
  if(a.ground&&'close' in a.ground)a.ground.close()
}
function store(id:string,a:RoomArt) {
  if(stash.has(id)){
    dispose(a)
    return
  }
  while(stash.size>1&&(stash.size>=12||totalArea+area(a)>budget)){
    for(const [k,v] of stash)if(k!==live){
      totalArea-=area(v);stash.delete(k);dispose(v);break
    }
  }
  totalArea+=area(a)
  stash.set(id,a)
}
// The mover and the current enemies take priority over rooms that might
// never be visited. A short batch amortises postMessage without blocking a
// portal behind an entire atlas. Static work stays in the worker.
const urgent=new Map<string,number>()
const castQueue=new Map<string,number>()
const sent=new Set<string>()
let painting=false
function paintNext(){
  if(!artist||!ready||painting||pending.size)return
  const batch:[string,number][]=[]
  for(const queue of [urgent,castQueue]){
    for(const [key,rim] of queue){
      queue.delete(key)
      if(hasPose(key,rim)||sent.has(key))continue
      sent.add(key)
      batch.push([key,rim])
      if(batch.length>=5)break
    }
    if(batch.length>=5)break
  }
  if(!batch.length)return
  painting=true
  try{artist.postMessage({kind:'poses',batch})}
  catch{stop()}
}
function firstPoses(){
  for(const n of [30,228,65,229,66,230,67,231,68,232,69,233,70,234,71,235,236,237,238,239,144,145,146,9,148,147,1,149,150,12,151,152,153,154,54,155,156,157,158,51,159,52,31,33,32,72,73,74,75,76,77,78,79,56,57,58,59,168,169,170,171,172,173])urgent.set('hero'+n,.53)
}
let equipped:Weapon|undefined
export function prepareBlade(weapon:Weapon){
  if(!artist||equipped===weapon)return
  equipped=weapon
  const n=weapon==='dirge'?240:firstHand[weapon]
  for(let i=n;i<n+(weapon==='dirge'?36:6);i++){
    const k='hero'+i
    if(!hasPose(k,.53)&&!sent.has(k))urgent.set(k,.53)
  }
  paintNext()
}
function prepareCast(r:Room){
  if(!artist)return
  const queue=r.id===live||r.boss?urgent:castQueue
  for(const {kind} of r.spawns){
    const boss=isBoss(kind)
    const n=kind==='twin'?40:kind==='lampholder'||undertow[kind+17]?18:boss||undertow[kind+11]?12:8
    for(let i=0;i<n;i++){
      const key=kind+i,rim=boss?.39:.264
      if(!hasPose(key,rim)&&!sent.has(key))queue.set(key,rim)
    }
  }
  if(r.id==='mirrorhall'||r.scheme==='duet'||r.id==='lockshop'||r.id==='inside'||['breakwater','masts','docks','lantern','customs','quayside','haven'].includes(r.id)){
    for(const i of [0,1,2,3,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,32,25,33,26,27,31,...(r.id==='mirrorhall'?Array.from({length:12},(_,i)=>i+56):[])]){
      const k='fei'+i
      if(!hasPose(k,.268)&&!sent.has(k))queue.set(k,.268)
    }
  }
  paintNext()
}
function stop(){
  artist?.terminate()
  artist=undefined
  ready=false
  active=''
  plots.clear()
  pending.clear()
  sent.clear();urgent.clear();castQueue.clear()
  painting=false
  for(const r of waiting.values())prefetch(r)
  waiting.clear()
}
export function startStudio(){
  if(typeof __STUDIO__==='undefined'||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||
     typeof createImageBitmap==='undefined'||!OffscreenCanvas.prototype.transferToImageBitmap)return
  let src=''
  try{
    src=URL.createObjectURL(new Blob([__STUDIO__],{type:'text/javascript'}))
    artist=new Worker(src)
    whenPictureReady(sendNext)
    prepStats.supported=true
    artist.onerror=e=>{e.preventDefault();stop()}
    artist.onmessage=e=>{
      const {kind,art,id}=e.data
      if(kind==='stop'){stop();return}
      if(kind==='room'){
        pending.delete(id)
        store(id,art)
        prepStats.async++
        sendNext()
        paintNext()
      }else if(kind==='mural'){
        const {job,pic}=e.data as {job:Mural;pic?:Plate}
        active=''
        if(pic){
          publish(id,job,pic)
          prepStats.murals++
        }else fallback(job)
        sendNext()
      }else if(kind==='poses'){
        sent.clear()
        for(const {pic,key,rim} of e.data.poses){
          if(pic){installPose(key,rim,pic);prepStats.poses++}
        }
        painting=false
        paintNext()
      }else if(kind==='ready'){
        ready=prepStats.ready=true
        firstPoses()
        for(const r of waiting.values())prefetch(r)
        waiting.clear()
        sendNext()
        for(let i=0;i<firstHand.fork;i++)castQueue.set(i>=160&&i<168?'offering'+(i-160):'hero'+i,.53)
        for(let i=0;i<8;i++)castQueue.set('guidefish'+i,.32)
        paintNext()
      }
    }
    // The file may still be arriving. Decode architecture as soon as
    // each compressed sheet reaches us. Transferring clones of all eleven
    // decoded sheets at once can stop input for hundreds of milliseconds.
    const names=new Set(['atlas','masonry','craft','gestures','bestiary','bossFrames','company','colonnade','beacons','undertow','bout','stride','parley'])
    return (name:string,sheet:Blob|ImageBitmap|HTMLImageElement|HTMLCanvasElement)=>{
      if(!artist||!names.delete(name))return
      if(sheet instanceof Blob){
        try{artist.postMessage({kind:'page',name,sheet})}catch{stop()}
      }else{
        // Canvas-only fallback for browsers that do not expose file: blobs.
        createImageBitmap(sheet).then(pic=>{
          if(artist)artist.postMessage({kind:'page',name,sheet:pic},[pic])
          else pic.close()
        }).catch(stop)
      }
    }
  }catch{stop()}
  finally{if(src)URL.revokeObjectURL(src)}
}
export function prefetch(r:Room,settings?:Tone,density=3,saved=false){
  const key=r.id
  const vista=viewName(r,saved)
  anticipatePicture(vista)
  if(settings&&artist&&streamArt())queueMural(r,plan(r,settings,density,vista))
  if(key==='quayside')anticipatePicture('quietferry')
  if(key==='mirrorhall'||key==='mirror')anticipatePicture('threeTaps')
  if(key==='inside')anticipatePicture('firstHome')
  if(key==='mirror')for(const pic of ['rivalry','lifeboat','twoHands','veilChoice'])anticipatePicture(pic)
  if(key==='lantern')for(const pic of ['handoff','foldedPost'])anticipatePicture(pic)
  if(key==='waylight'||key==='undersill'||key==='skypond')anticipatePicture('twoNames')
  if(key==='skypond'||key==='mirror')anticipatePicture('flyaway')
  if(key==='skypond')anticipatePicture('foldedPost')
  if(key==='lamproom')anticipatePicture('chrysalis')
  if(key==='iris'||key==='lamproom')anticipatePicture('trimmer')
  if(artist&&!ready){waiting.set(key,r);return}
  prepareCast(r)
  if(stash.has(key)||pending.has(key))return
  pending.add(key)
  if(artist){
    try{artist.postMessage({kind:'room',r});return}catch{stop()}
  }
  const build=()=>{
    pending.delete(key)
    if(!stash.has(key))store(key,makeRoomArt(r))
  }
  if('requestIdleCallback' in window)window.requestIdleCallback(build,{timeout:850})
  else setTimeout(build,38)
}
export function foyerReady(r:Room){
  return !artist||stash.has(r.id)&&(!streamArt()||!!murals.get(r.id))
}
export function warmRoom(r:Room):RoomArt {
  const key=r.id,was=live
  live=key
  if(was!==key)prepareCast(r)
  const prior=stash.get(key)
  if(prior){
    if(was!==key){stash.delete(key);stash.set(key,prior)}
    return prior
  }
  const art=makeRoomArt(r)
  prepStats.sync++
  store(key,art)
  return art
}


// Work from the same terrain that is used at runtime. The pair of transferred
// handles are copies; the original layer remains usable on the main thread.
const plots=new Map<string,{r:Room;job:Mural}>()
const murals=new Map<string,{job:Mural;pic:Plate;preview:boolean}>()
const direct=new Set<string>()
let active=''
function fallback(job:Mural){
  direct.add(job.key);prepStats.muralFallbacks++
  if(direct.size>24)direct.delete(direct.keys().next().value!)
}
function publish(id:string,job:Mural,pic:Plate,preview=false){
  const old=murals.get(id)
  if(old){
    release(old.pic);murals.delete(id)
  }
  while(murals.size>=6){
    for(const [key,entry] of murals)if(key!==live){
      release(entry.pic);murals.delete(key)
      break
    }
  }
  murals.set(id,{job,pic,preview})
}
function queueMural(r:Room,job:Mural){
  if(!artist||active===job.key||direct.has(job.key))return
  const base=murals.get(r.id)
  if(base?.job.key===job.key&&!base.preview)return
  if(plots.get(r.id)?.job.key===job.key)return
  plots.set(r.id,{r,job})
  if(plots.size>8){
    for(const key of plots.keys())if(key!==live){plots.delete(key);break}
  }
  sendNext()
}
function sendNext(){
  if(!ready||!artist||active||!plots.size)return
  let next
  for(const [key,entry] of plots){
    if(entry.job.fixed&&!stash.has(key))continue
    if(!pictureReady(entry.job.vista))continue
    if(!next||key===live)next=entry
    if(key===live)break
  }
  if(!next)return
  const {r,job}=next
  plots.delete(r.id)
  const src=pictureReady(job.vista)!
  const scenery=job.fixed?stash.get(r.id):undefined
  active=job.key
  const worker=artist
  // Do not serialise a pair of full-size RGBA bitmaps on the input thread.
  // A fixed room already has its masonry in the same worker, and a Blob
  // can be shared with that worker without moving the source pixels.
  const encoded=paintingFile(src)
  if(encoded){
    try{worker.postMessage({kind:'mural',r,job,encoded});return}catch{/* use the bitmap path */}
  }
  // A stale handle can be retired on a very fast sequence of warps.
  // Resolve any synchronous bitmap exception through the same fallback.
  const copy=(a:ImageBitmapSource)=>Promise.resolve().then(()=>createImageBitmap(a))
  const copies=[copy(src)]
  if(scenery)copies.push(copy(scenery.middle))
  Promise.all(copies).then(pics=>{
    if(worker!==artist){pics.forEach(release);return}
    const still=scenery?{middle:pics[1],lights:scenery.lights}:undefined
    try{worker.postMessage({kind:'mural',r,job,src:pics[0],still},pics)}
    catch(e){pics.forEach(release);throw e}
  }).catch(()=>{
    if(worker!==artist)return
    active='';fallback(job);sendNext()
  })
}
export function readyMural(r:Room,settings:Tone,density:number,vista:string,still?:RoomArt){
  const prior=murals.get(r.id)
  if(prior&&!prior.preview&&prior.job.vista===vista&&prior.job.density===density&&
     prior.job.dim===settings.light&&prior.job.brightness===settings.brightness)return prior
  const job=plan(r,settings,density,vista)
  const async=!!artist&&streamArt()&&!direct.has(job.key)
  if(async){
    if(!pictureReady(vista)&&active!==job.key)anticipatePicture(vista,true)
    queueMural(r,job)
    // A change of output density need not throw away a good frame.
    if(prior&&prior.job.vista===vista&&prior.job.shade===job.shade&&prior.job.dim===job.dim)return prior
  }
  const source=pictureReady(vista)
  if(!async&&prior?.preview&&prior.job.key===job.key&&!source)return prior
  const a=source||images[vista]||images[r.zone]
  if(!a)return
  const preview=async||!source
  if(preview)prepStats.drafts++
  else prepStats.direct++
  const pic=paintMural(r,job,a,still,preview)
  publish(r.id,job,pic,preview)
  return murals.get(r.id)
}
export function muralStatus(){
  return {active,queued:plots.size,finished:[...murals].filter(([,v])=>!v.preview).map(([k])=>k)}
}
