// Keep the worker available for room art and animation at first input.
import {makeRoomArt} from './terrain.ts'
import {sheets,images,makePose} from './draw.ts'
import {paintMural} from './mural.ts'
const post=(message:any,items:Transferable[]=[])=>{
  ;(self as unknown as {postMessage:(data:unknown,t:Transferable[])=>void}).postMessage(message,items)
}
// Retain just the last three pieces of fixed masonry on this side.
const stills=new Map<string,{middle:ImageBitmap;lights:ReturnType<typeof makeRoomArt>['lights']}>()
function save(id:string,middle:ImageBitmap,lights:ReturnType<typeof makeRoomArt>['lights']){
  stills.get(id)?.middle.close()
  stills.delete(id)
  if(stills.size>=3){
    const key=stills.keys().next().value!
    stills.get(key)?.middle.close()
    stills.delete(key)
  }
  const art={middle,lights}
  stills.set(id,art)
  return art
}
self.onmessage=async e=>{
  const {kind,r,atlas,masonry,craft}=e.data
  if(kind==='init'){
    sheets(atlas,masonry,craft)
    Object.assign(images,e.data.pages)
    post({kind:'ready'})
  }else if(kind==='poses'){
    const poses:{key:string;rim:number;pic:ImageBitmap}[]=[]
    for(const [key,rim] of e.data.batch){
      const pic=makePose(key,rim)
      if(pic&&'close' in pic)poses.push({key,rim,pic})
    }
    post({kind,poses},poses.map(p=>p.pic))
  }else if(kind==='mural'){
    const {job,encoded}=e.data
    let {src,still}=e.data
    try{
      if(encoded){
        src=await createImageBitmap(encoded)
        if(job.fixed){
          still=stills.get(r.id)
          if(!still){
            const art=makeRoomArt(r)
            const middle=(art.middle as unknown as OffscreenCanvas).transferToImageBitmap()
            still=save(r.id,middle,art.lights)
          }
        }
      }
      const pic=paintMural(r,job,src,still)
      post({kind,id:r.id,job,pic},[pic as ImageBitmap])
    }catch{post({kind,id:r.id,job})}
    finally{src?.close();if(!encoded)still?.middle.close()}
  }else if(kind==='room'){
    const q=makeRoomArt(r)
    const a=q.middle as unknown as OffscreenCanvas,b=q.ground as unknown as OffscreenCanvas
    const middle=a.transferToImageBitmap(),ground=b?.transferToImageBitmap()
    if(r.w===480&&r.h===270){
      try{save(r.id,await createImageBitmap(middle),q.lights)}catch{/* build when needed */}
    }
    post({kind,id:r.id,art:{middle,ground,lights:q.lights}},ground?[middle,ground]:[middle])
  }
}

