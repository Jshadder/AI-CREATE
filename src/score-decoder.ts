import {rate} from './mpeg.ts'
declare const __SCORE__:string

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
      let out:AudioBuffer|undefined,have=0
      const stop=(ok:boolean)=>{
        clearTimeout(deadline)
        worker.terminate()
        if(ok&&out&&have===out.length)resolve(out)
        else reject(new Error('score'))
      }
      const deadline=setTimeout(()=>stop(false),20000)
      worker.onerror=e=>{e.preventDefault();stop(false)}
      worker.onmessageerror=()=>stop(false)
      worker.onmessage=e=>{
        try{
          if(stale?.()){
            clearTimeout(deadline);worker.terminate()
            reject(new DOMException('superseded','AbortError'))
            return
          }
          const {samples,left,right,start,length,ok}=e.data
          if(e.data.opening&&opening){
            const intro=ctx.createBuffer(2,length,rate)
            intro.copyToChannel(left,0)
            intro.copyToChannel(right,1)
            opening.ready(intro,start/rate)
          }else if(samples)out=ctx.createBuffer(2,samples,rate)
          else if(left&&right&&out&&start===have){
            out.copyToChannel(left.subarray(0,length),0,start)
            out.copyToChannel(right.subarray(0,length),1,start)
            have+=length
          }else stop(ok===true)
        }catch{stop(false)}
      }
      try{const copy=bytes.slice(0);worker.postMessage({bytes:copy,priority:opening?.position()??-1},[copy])}
      catch{stop(false)}
    })
  }
}
