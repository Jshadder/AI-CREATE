import {rate} from './mpeg.ts'
declare const __SCORE__:string

type Block={left:Float32Array;right:Float32Array;start:number;length:number;opening:boolean;read:number}
export type Opening={position:()=>number;ready:(out:AudioBuffer,at:number)=>void}
export class MasterDecoder{
  supported=typeof __SCORE__==='string'&&typeof Worker!=='undefined'&&typeof WebAssembly!=='undefined'
  count=0
  failed=0
  private chain:Promise<unknown>=Promise.resolve()
  decode(ctx:AudioContext,bytes:ArrayBuffer,opening?:Opening,stale?:()=>boolean):Promise<AudioBuffer>{
    if(!this.supported)return ctx.decodeAudioData(bytes)
    // One worker at a time. Avoid two large PCM allocations completing in
    // the same RAF when a battle is close to the entrance of a new district.
    const job=async()=>{
      if(stale?.())throw new DOMException('superseded','AbortError')
      if(this.supported){
        try{
          const out=await this.convert(ctx,bytes,opening,stale)
          this.count++
          return out
        }catch(error){
          if(error instanceof DOMException&&error.name==='AbortError')throw error
          this.failed++
          this.supported=false
        }
      }
      return ctx.decodeAudioData(bytes)
    }
    const result=this.chain.then(job,job)
    this.chain=result.then(()=>{},()=>{})
    return result
  }
  private convert(ctx:AudioContext,bytes:ArrayBuffer,opening?:Opening,stale?:()=>boolean):Promise<AudioBuffer>{
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(new Blob([__SCORE__],{type:'text/javascript'}))
      let worker:Worker
      try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
      let out:AudioBuffer|undefined,have=0,preview:AudioBuffer|undefined,at=0
      let ended=false,done=false,retry=0,since=0,limit=0
      const queue:Block[]=[]
      const stop=(ok:boolean,aborted=false)=>{
        if(ended)return
        ended=true
        clearTimeout(deadline);clearTimeout(retry)
        worker.terminate()
        queue.length=0
        if(ok&&out&&have===out.length)resolve(out)
        else if(aborted)reject(new DOMException('superseded','AbortError'))
        else reject(new Error('score'))
      }
      const deadline=setTimeout(()=>stop(false),30000)
      // Decoding can get ahead of the output buffer on a slow device.
      // Treat messages arriving together as one slice. Yield after a few
      // ms so that a whole mastered track never queues ahead of input.
      const copy=()=>{
        retry=0
        if(ended)return
        if(stale?.())return stop(false,true)
        try{
          const time=performance.now()
          if(time-since>6){since=time;limit=0}
          while(queue.length){
            if(limit>3.5){
              retry=window.setTimeout(copy,4)
              return
            }
            const q=queue[0],target=q.opening?preview:out
            if(!target||q.start+q.read!==have+(q.opening?at:0))return stop(false)
            const n=Math.min(q.length-q.read,24576)
            const start=performance.now()
            target.getChannelData(0).set(q.left.subarray(q.read,q.read+n),have)
            target.getChannelData(1).set(q.right.subarray(q.read,q.read+n),have)
            limit+=performance.now()-start
            have+=n
            q.read+=n
            if(q.read===q.length)queue.shift()
            if(q.opening&&have===target.length){
              opening?.ready(target,at/rate)
              preview=undefined;have=0
            }
          }
          if(done)stop(true)
        }catch{stop(false)}
      }
      worker.onerror=e=>{e.preventDefault();stop(false)}
      worker.onmessageerror=()=>stop(false)
      worker.onmessage=e=>{
        try{
          if(ended)return
          if(stale?.())return stop(false,true)
          const {samples,left,right,start,length,ok}=e.data
          if(e.data.intro){
            preview=ctx.createBuffer(2,e.data.intro,rate)
            at=e.data.pos
          }else if(samples)out=ctx.createBuffer(2,samples,rate)
          else if(left&&right){
            queue.push({left,right,length,start,opening:e.data.opening,read:0})
          }else if(ok)done=true
          else return stop(false)
          if(!retry)copy()
        }catch{stop(false)}
      }
      try{const copy=bytes.slice(0);worker.postMessage({bytes:copy,priority:opening?.position()??-1},[copy])}
      catch{stop(false)}
    })
  }
}
