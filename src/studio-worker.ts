// This bundle runs entirely in a local Worker. Both rooms and transients
// use exactly the same source as the main-thread compatibility path.
import {makeRoomArt} from './terrain.ts'
import {sheets,images,makePose} from './draw.ts'
import {paintMural} from './mural.ts'
import {makeWave} from './foley.ts'
declare const __EFFECT_IDS__:string[]
const post=(message:any,items:Transferable[]=[])=>{
  ;(self as unknown as {postMessage:(data:unknown,t:Transferable[])=>void}).postMessage(message,items)
}
const names=__EFFECT_IDS__.slice().reverse()
function nextSound(){
  const name=names.pop()
  if(!name){post({kind:'allSounds'});return}
  const samples=makeWave(name)
  post({kind:'sound',name,samples},[samples.buffer as ArrayBuffer])
  // Let requests for adjacent scenery through between sounds.
  setTimeout(nextSound,2)
}
self.onmessage=e=>{
  const {kind,r,atlas,masonry,craft}=e.data
  if(kind==='init'){
    sheets(atlas,masonry,craft)
    Object.assign(images,e.data.pages)
    post({kind:'ready'})
    nextSound()
  }else if(kind==='poses'){
    const poses:{key:string;rim:number;pic:ImageBitmap}[]=[]
    for(const [key,rim] of e.data.batch){
      const pic=makePose(key,rim)
      if(pic&&'close' in pic)poses.push({key,rim,pic})
    }
    post({kind,poses},poses.map(p=>p.pic))
  }else if(kind==='mural'){
    const {job,src,still}=e.data
    try{
      const pic=paintMural(r,job,src,still)
      post({kind,id:r.id,job,pic},[pic as ImageBitmap])
    }catch{post({kind,id:r.id,job})}
    finally{src.close();still?.middle.close()}
  }else if(kind==='room'){
    const q=makeRoomArt(r)
    const a=q.middle as unknown as OffscreenCanvas,b=q.ground as unknown as OffscreenCanvas
    const middle=a.transferToImageBitmap(),ground=b?.transferToImageBitmap()
    post({kind,id:r.id,art:{middle,ground,lights:q.lights}},ground?[middle,ground]:[middle])
  }
}

