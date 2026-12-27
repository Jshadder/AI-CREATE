import type { Room } from './model.ts'
import {images} from './draw.ts'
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
export const prepStats={async:0,sync:0,sounds:0,ready:false,supported:false,fxReady:false}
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
function stop(){
  artist?.terminate()
  artist=undefined
  ready=false
  pending.clear()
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
      }else if(kind==='sound'){
        waveBank.set(name,samples)
        prepStats.sounds++
      }else if(kind==='allSounds'){
        prepStats.fxReady=true
      }else if(kind==='ready'){
        ready=prepStats.ready=true
        for(const r of waiting.values())prefetch(r)
        waiting.clear()
      }
    }
    const [atlas,masonry,craft]=await Promise.all([createImageBitmap(images.atlas),createImageBitmap(images.masonry),createImageBitmap(images.craft)])
    artist?.postMessage({kind:'init',atlas,masonry,craft},[atlas,masonry,craft])
  }catch{stop()}
  finally{if(src)URL.revokeObjectURL(src)}
}
export function prefetch(r:Room){
  const key=r.id
  if(stash.has(key)||pending.has(key))return
  if(artist&&!ready){waiting.set(key,r);return}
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

