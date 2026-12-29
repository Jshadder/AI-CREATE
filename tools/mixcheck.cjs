// Verify every stereo track before the loop join. Compare the rapid seek
// to a continuous decode, and compare that decode to the browser's own PCM.
// Run against npm run dev. No test hooks ship with the game.
const run=require('./study.cjs'),assert=require('node:assert/strict')
const tracks=require('node:fs').readdirSync('game/assets/snd').filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4))
run(async({at})=>{
  const selected=process.argv.slice(2)
  const check=selected.length?selected:tracks
  for(const id of check){
    const times=id==='promise'?[.004,39.299,137.51]:id==='solitude'?[.78,28.99,68.168,88.02]:[0]
    for(const pos of times){
      const q=await at(async([id,pos])=>{
        const start=performance.now()
        const original=await (await fetch('assets/snd/'+id+'.mp3')).arrayBuffer()
        const ctx=new OfflineAudioContext(2,441,48000)
        let short,got,ms
        const all=await u.audio.decoder.decode(ctx,original,{
          position:()=>pos,
          ready:(ex,at)=>{short=ex;got=at;ms=Math.round(performance.now()-start)}
        })
        const msAll=Math.round(performance.now()-start)
        const other=await ctx.decodeAudioData(original)
        const samples=all.length,expected=other.length
        let splice=0,diff=0,sum=0,worst=0
        for(let j=0;j<2;j++){
          const a=short?.getChannelData(j),b=all.getChannelData(j),c=other.getChannelData(j)
          if(a){
            const skip=Math.round(48000*pos)
            for(let i=0;i<a.length;i++)splice=Math.max(splice,Math.abs(a[i]-b[i+skip]))
          }
          for(let i=0,n=Math.min(b.length,c.length);i<n;i++){
            const d=Math.abs(b[i]-c[i])
            if(d>diff){diff=d;worst=i}
            sum+=d*d
          }
        }
        return {samples,expected,seconds:short?.duration,got,splice,diff,worst,rms:Math.sqrt(sum/(2*samples)),ms,msAll}
      },[id,pos])
      console.log(id,pos,q.samples,q.expected,'opening',q.ms,'full',q.msAll,'splice',q.splice,'peak',q.diff,'rms',q.rms,'worst',q.worst)
      assert.equal(q.samples,q.expected)
      assert.equal(q.got,pos)
      assert.equal(q.seconds,10)
      assert(q.splice<.000001)
      assert(q.diff<.0001&&q.rms<.00001)
    }
  }
  const fallback=await at(async()=>{
    const decoder=u.audio.decoder
    const ctx=new OfflineAudioContext(2,441,48000)
    const data=await (await fetch('assets/fx/field.wav')).arrayBuffer()
    const q=await decoder.decode(ctx,data)
    return [q.duration,decoder.failed,decoder.supported]
  })
  console.log('fallback',fallback)
  assert(fallback[0]>0&&fallback[1]===1&&!fallback[2])
}).catch(e=>{console.error(e);process.exitCode=1})
