import type { Room } from './model.ts'
import {scarfAnchors} from './cels.ts'
import {images,installPose,hasPose} from './draw.ts'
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
const waveBank=new Map<string,Float32Array>()
let artist:Worker|undefined
let live='',ready=false
export const prepStats={async:0,sync:0,sounds:0,poses:0,ready:false,supported:false,fxReady:false}
export const hasWorker=()=>!!artist
export function takeWave(name:string){
  const data=waveBank.get(name)
  if(data)waveBank.delete(name)
  return data
}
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
// Let rooms, the first attack, and the rest of the character frames
// interleave. At most one cel is outstanding so panning into a new room
// never waits behind a long sequence of animation jobs.
const castQueue=new Map<string,number>()
let painting=false
function paintNext(){
  if(!artist||!ready||painting||pending.size)return
  for(const [key,rim] of castQueue){
    castQueue.delete(key)
    if(hasPose(key,rim))continue
    painting=true
    try{artist.postMessage({kind:'pose',key,rim})}
    catch{stop()}
    return
  }
}
function firstPoses(){
  for(const n of [30,22,65,23,66,24,67,25,68,26,69,27,70,28,71,29,8,9,10,1,11,12,13,53,54,55,31,33,32,72,73,74,75,76,77,78,79,56,57,58,59])castQueue.set('hero'+n,.53)
}
function prepareCast(r:Room){
  if(!artist)return
  for(const {kind} of r.spawns){
    const boss=isBoss(kind)
    for(let i=0;i<(kind==='twin'?28:boss?12:kind==='blade'?4:8);i++){
      const key=kind+i,rim=boss?.39:.264
      if(!hasPose(key,rim))castQueue.set(key,rim)
    }
  }
  paintNext()
}
function stop(){
  artist?.terminate()
  artist=undefined
  ready=false
  pending.clear()
  castQueue.clear()
  painting=false
  for(const r of waiting.values())prefetch(r)
  waiting.clear()
}
export async function startStudio(){
  if(typeof __STUDIO__==='undefined'||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||
     typeof createImageBitmap==='undefined'||!OffscreenCanvas.prototype.transferToImageBitmap||!images.masonry||!images.craft)return
  let src=''
  try{
    src=URL.createObjectURL(new Blob([__STUDIO__],{type:'text/javascript'}))
    artist=new Worker(src)
    prepStats.supported=true
    artist.onerror=e=>{e.preventDefault();stop()}
    artist.onmessage=e=>{
      const {kind,art,id,name,samples}=e.data
      if(kind==='room'){
        pending.delete(id)
        store(id,art)
        prepStats.async++
        paintNext()
      }else if(kind==='pose'){
        const {pic,key,rim}=e.data
        if(pic){installPose(key,rim,pic);prepStats.poses++}
        painting=false
        paintNext()
      }else if(kind==='sound'){
        waveBank.set(name,samples)
        prepStats.sounds++
      }else if(kind==='allSounds'){
        prepStats.fxReady=true
      }else if(kind==='ready'){
        ready=prepStats.ready=true
        firstPoses()
        for(const r of waiting.values())prefetch(r)
        waiting.clear()
        for(let i=0;i<scarfAnchors.length;i++)castQueue.set('hero'+i,.53)
        for(let i=0;i<8;i++)castQueue.set('guidefish'+i,.32)
        paintNext()
      }
    }
    const [atlas,masonry,craft,gestures,bestiary,bossFrames,company,colonnade]=await Promise.all(
      ['atlas','masonry','craft','gestures','bestiary','bossFrames','company','colonnade'].map(n=>createImageBitmap(images[n])))
    const pages={gestures,bestiary,bossFrames,company,colonnade}
    artist?.postMessage({kind:'init',atlas,masonry,craft,pages},[atlas,masonry,craft,...Object.values(pages)])
  }catch{stop()}
  finally{if(src)URL.revokeObjectURL(src)}
}
export function prefetch(r:Room){
  const key=r.id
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
export function warmRoom(r:Room):RoomArt {
  const key=r.id,was=live
  if(was!==key)prepareCast(r)
  live=key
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

