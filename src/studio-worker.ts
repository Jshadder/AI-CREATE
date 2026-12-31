// Keep the worker available for room art and animation at first input.
import {makeRoomArt} from './terrain.ts'
import {sheets,images,makePose,pageOf} from './draw.ts'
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
// ImageBitmap clones can force several hundred MB of pixel copies on the
// input thread. Open a shared compressed page here only on first use.
const pages:Record<string,Blob|ImageBitmap>={}
const architecture=['atlas','masonry','craft','colonnade']
let loaded=0
const awaited=new Map<string,(v:Blob|ImageBitmap)=>void>()
const opening=new Map<string,Promise<ImageBitmap>>()
function page(name:string){
  const job=opening.get(name)
  if(job)return job
  const p=pages[name]
  const src=p?Promise.resolve(p):new Promise<Blob|ImageBitmap>(done=>awaited.set(name,done))
  const next=src.then(v=>v instanceof Blob?createImageBitmap(v):v).then(bitmap=>{
    images[name]=bitmap
    delete pages[name]
    return bitmap
  })
  opening.set(name,next)
  return next
}
async function sheetsFor(keys:string[]){
  await Promise.all([...new Set(keys.map(pageOf))].map(page))
}
self.onmessage=async e=>{
  try{
    await handle(e.data)
  }catch{post({kind:'stop'})}
}
async function handle(data:any){
  const {kind,r}=data
  if(kind==='page'){
    const {name,sheet}=data
    pages[name]=sheet
    awaited.get(name)?.(sheet)
    awaited.delete(name)
    if(!architecture.includes(name))return
    await page(name)
    if(++loaded!==architecture.length)return
    const [atlas,masonry,craft]=await Promise.all(architecture.map(page))
    sheets(atlas,masonry,craft)
    post({kind:'ready'})
  }else if(kind==='poses'){
    const poses:{key:string;rim:number;pic:ImageBitmap}[]=[]
    await sheetsFor(data.batch.map(([k]:[string,number])=>k))
    for(const [key,rim] of data.batch){
      const pic=makePose(key,rim)
      if(pic&&'close' in pic)poses.push({key,rim,pic})
    }
    post({kind,poses},poses.map(p=>p.pic))
  }else if(kind==='mural'){
    if(r.zone==='lamplit')await page('beacons')
    const {job,encoded}=data
    let {src,still}=data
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
    if(r.zone==='lamplit')await page('beacons')
    const q=makeRoomArt(r)
    const a=q.middle as unknown as OffscreenCanvas,b=q.ground as unknown as OffscreenCanvas
    const middle=a.transferToImageBitmap(),ground=b?.transferToImageBitmap()
    if(r.w===480&&r.h===270){
      try{save(r.id,await createImageBitmap(middle),q.lights)}catch{/* build when needed */}
    }
    post({kind,id:r.id,art:{middle,ground,lights:q.lights}},ground?[middle,ground]:[middle])
  }
}

