// Exercise the real UI, simulated clock and Web Audio playback together.
// Also usable with URL=file:///.../dist/Drowned-Vespers.html after --dev --embed.
const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,page,tap,advance})=>{
  const effects=await at(async()=>{
    window.sound=u.audio
    sound.wake()
    const loaded=await sound.samplesReady
    const result={}
    for(const name of ['hit.china','step.stone','step.metal','land.metal','splash.dip','parry','threeKnocks']){
      const buf=sound.synth(name)
      const data=buf.getChannelData(0)
      result[name]=[buf.duration,data.findIndex(v=>Math.abs(v)>.043)/buf.sampleRate]
    }
    sound.play('knock')
    return {loaded,result}
  })
  console.table(effects.result)
  assert(effects.loaded)
  assert(effects.result['splash.dip'][0]>1&&effects.result['splash.dip'][0]<1.1)
  for(const [name,[,onset]] of Object.entries(effects.result))assert(onset>=0&&onset<.014,name)
  await at(async()=>{
    window.concert=await sound.decode('promise')
    begin('breakwater',190,222)
    advance(3,false)
  })
  const expect=async(m,v)=>{
    await page.waitForFunction(m=>sound.current?.movement===m&&sound.current?.id==='promise',m,{timeout:6000})
    const info=await at(()=>{
      const q=sound.current
      return {movement:q.movement,offset:q.offset,same:q.source.buffer===concert,view:u.top.view,
        position:sound.offset(q),a:q.source.loopStart,b:q.source.loopEnd}
    })
    console.log(info)
    assert(info.same)
    assert.equal(info.view,v)
    assert(Math.abs(info.offset-info.a)<.00005&&info.position<info.b+.01)
  }
  await expect('friendship','play')
  await at(()=>{
    begin('mirror',429,222,165,{level:11,health:6,flags:{parted:true,sawBoat:true,thread:true,drift:true,oath:true}})
    s.seen['boss.twin']=false;advance(46,true)
  })
  await expect('friendship','dialogue')
  await tap('Escape')
  await advance(16,false)
  await expect('rival','play')
  assert(await at(()=>g.fight&&g.boss?.kind==='twin'))
  await at(()=>{g.boss.hp=0;g.onBossFall(g.boss);advance(15,false)})
  await expect('window','play')
  await at(()=>{begin('quayside',292,222,184,{level:11,flags:{thread:true,twin:true,holdEast:true,holdWest:true}});advance(19,true)})
  await expect('friendship','play')
  await tap('e')
  await advance(11,false)
  assert(await at(()=>s.flags.safeHarbor))
  await expect('window','dialogue')
  const checkAir=async(id)=>{
    await page.waitForFunction(id=>sound.air.current?.id===id,id,{timeout:7200})
    const data=await at(()=>{
      const air=sound.air,v=air.current,q=v.src,b=q.buffer
      const a=Math.round(q.loopStart*b.sampleRate),z=Math.round(q.loopEnd*b.sampleRate)
      let diff=0
      for(let i=0;i<b.numberOfChannels;i++){
        const s=b.getChannelData(i)
        diff=Math.max(diff,Math.abs(s[z-1]-s[a-1]))
      }
      return {bed:v.id,duration:q.loopEnd-q.loopStart,level:air.level,sameSlope:diff,
        n:air.memory.size,inRange:q.loopStart>0&&q.loopEnd<b.duration}
    })
    console.log(data)
    assert(data.inRange&&data.n<=2&&data.sameSlope<.0003)
  }
  await checkAir('shore')
  assert(await at(()=>{
    const old=sound.air.current
    begin('breakwater',170,222);advance(3,false)
    return old===sound.air.current
  }))
  await at(()=>{begin('casting',77,222);advance(4,false)})
  await checkAir('clock')
  await at(()=>{begin('longcanal',245,149,140,{flags:{carp:true}});advance(6,false)})
  await checkAir('well')
  assert(await at(()=>sound.air.damp))
  await at(()=>{begin('skywalk',167,222);advance(3,false)})
  await checkAir('wind')
  await at(()=>{u.settings.ambience=0;advance(1,false)})
  assert(await at(()=>!sound.air.current&&!!sound.current&&sound.air.unavailable.size===0))
  assert.equal(await at(()=>sound.errors.size),0)
  console.log('PASS effects pack, overture to friendship, dialogue skip, duel, coda and rescue')
})
