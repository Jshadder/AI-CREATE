// Bounded decoder for our own stereo masters. The worker has no external
// requests. Both its code and an import-free, 27 KB build of CC0 minimp3
// are part of the game. See tools/score for the source and build command.
import {rate,frameSize,scoreIndex} from './mpeg.ts'
declare const __MP3__:string
const post=(message:unknown,transfer:Transferable[]=[])=>{
  ;(self as unknown as {postMessage:(data:unknown,t:Transferable[])=>void}).postMessage(message,transfer)
}
type Instance={begin():number;frame(size:number):number;memory:WebAssembly.Memory}
async function run(data:ArrayBuffer,priority:number){
  const bytes=new Uint8Array(data)
  const index=scoreIndex(bytes)
  if(!index)return false
  const {samples,trim,edge,count}=index
  const payload=Uint8Array.from(atob(__MP3__),x=>x.charCodeAt(0))
  const binary=await WebAssembly.instantiate(payload)
  const mp3=binary.instance.exports as unknown as Instance
  const pcm=new Float32Array(mp3.memory.buffer)
  const input=new Uint8Array(mp3.memory.buffer,mp3.begin(),1024)
  function decode(from:number,length:number,opening:boolean){
    // Transfer several frames at once. The reader can use a smaller
    // budget when it is sharing a display frame with combat.
    const step=frameSize*108
    let left=new Float32Array(step),right=new Float32Array(step)
    let have=0,start=0
    const push=()=>{
      post({start:from+start,left,right,length:have,opening},[left.buffer,right.buffer])
      start+=have;have=0
      if(start<length){
        left=new Float32Array(step);right=new Float32Array(step)
      }
    }
    mp3.begin()
    const offset=from+trim
    const first=Math.max(0,Math.floor(offset/frameSize)-24)
    // Preroll restores the Layer III bit reservoir and overlap state.
    for(let i=first;i<count&&start+have<length;i++){
      const prev=i*frameSize-offset
      const a=edge[i],size=edge[i+1]-a
      input.set(bytes.subarray(a,a+size))
      const p=mp3.frame(size)/4
      if(prev+frameSize<=0)continue
      if(!p)return false
      const begin=Math.max(0,-prev)
      const end=Math.min(frameSize,length-prev)
      if(have+end-begin>step)push()
      for(let j=begin;j<end;j++){
        left[have]=pcm[p+2*j]
        right[have++]=pcm[p+2*j+1]
      }
    }
    if(have)push()
    return start===length
  }
  const pos=Math.round(priority*rate)
  if(pos>=0&&samples-pos>=rate*10){
    post({intro:rate*10,pos})
    if(!decode(pos,rate*10,true))return false
  }
  post({samples})
  return decode(0,samples,false)
}
self.onmessage=async e=>{
  let ok=false
  try{ok=await run(e.data.bytes,e.data.priority)}
  catch{/* Let the browser decode unsupported recordings. */}
  post({ok})
}
