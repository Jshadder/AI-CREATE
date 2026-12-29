// Measure first-hit allocation separately from WebAudio scheduling, with the
// title already usable. Never expose the probes in the production game.
const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at})=>{
  const result=await at(async()=>{
    const sound=u.audio
    sound.wake()
    const loaded=await sound.samplesReady
    const names=['cursor','accept','knock','bell','swing','swing2','critical.china','hit.china','jump','land.metal','lever','parry','casttide','pairKnock','threeKnocks','wing','heal','bossSlash','death','phase2','victory']
    const timings=[]
    sound.dry.clear();sound.bank.clear()
    for(const name of names){
      const start=performance.now()
      const buf=sound.synth(name)
      const elapsed=performance.now()-start
      const cached=sound.synth(name)===buf
      const b=buf.getChannelData(0)
      let peak=0,energy=0
      for(let i=0;i<b.length;i++){peak=Math.max(peak,Math.abs(b[i]));energy+=b[i]*b[i]}
      timings.push({name,ms:+elapsed.toFixed(2),cached,frames:b.length,peak:+peak.toFixed(4),rms:+Math.sqrt(energy/b.length).toFixed(4)})
    }
    return {loaded,timings}
  })
  console.table(result.timings)
  console.log('total',result.timings.reduce((a,v)=>a+v.ms,0).toFixed(2),'ms for',result.timings.length,'first hits')
  assert(result.loaded)
  for(const q of result.timings)assert(q.cached&&q.frames>100&&q.rms>0&&q.peak<=1,q.name)
})
