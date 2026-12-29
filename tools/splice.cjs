// Render the real opening-to-master handoff and compare it with playing
// the master alone. Inspect both an active gain ramp and a settled voice.
const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at})=>{
  await at(async()=>{
    const bytes=await (await fetch('assets/snd/promise.mp3')).arrayBuffer()
    const ctx=new OfflineAudioContext(2,128,48000)
    window.pos=39.299
    window.master=await u.audio.decoder.decode(ctx,bytes,{position:()=>pos,ready:intro=>window.short=intro})
  })
  for(const hz of [48000,44100,96000,32000]){
    for(const t of [.107,.571]){
      const r=await at(async([hz,t])=>{
        const render=async first=>{
          const ctx=new OfflineAudioContext(2,hz,hz)
          const audio=Object.create(Object.getPrototypeOf(u.audio))
          Object.assign(audio,{ctx,master:ctx.destination,musicbus:ctx.destination,
            movement:'rival',listening:false,position:new Map(),desk:new Map()})
          audio.playScore('promise',first?short:master,first,pos)
          const node=audio.current
          if(first){
            const wait=ctx.suspend(t)
            const all=ctx.startRendering()
            await wait
            audio.playScore('promise',master,false)
            if(audio.current.opening||node.source.buffer!==master)throw Error('handoff')
            await ctx.resume()
            return all
          }
          return ctx.startRendering()
        }
        const one=await render(false),two=await render(true)
        const scan=(i)=>{
          const a=one.getChannelData(i),b=two.getChannelData(i)
          let worst=0,diff=0,sum=0,n=0
          for(let k=0;k<hz;k++){
            const d=Math.abs(a[k]-b[k])
            if(d>diff){diff=d;worst=k}
            if(d>.0001)n++
            sum+=d*d
          }
          return [diff.toFixed(8),Math.sqrt(sum/hz).toFixed(8),worst,n]
        }
        return [scan(0),scan(1)]
      },[hz,t])
      console.log(hz,t,JSON.stringify(r))
      if(!process.env.OBSERVE)for(const [peak,rms] of r)assert(peak<.0001&&rms<.00001)
    }
  }
}).catch(e=>{console.error(e);process.exitCode=1})
