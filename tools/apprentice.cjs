// One counter per student, from fixed positions on actual room surfaces.
// Only the standard controller is used after arriving in a room.
const assert=require('node:assert/strict'),run=require('./study.cjs')
run(async({page,at,advance,shot})=>{
  const cases=[
    ['moth','masts',189,165,130,[5],'lampcord'],
    ['gunner','rail',808,222,146,[5],'salvo'],
    ['jelly','sluiceway',720,176,63,[2,12],'stormglass'],
    ['quill','bindery',641,222,276,[2],'margins']
  ]
  await at(require('./pad.cjs').install)
  for(const entry of cases){
    const [kind,id,x,y,t,buttons,art]=entry
    await at(([k,room,x,y,n])=>{
      sensor.set(0)
      begin(room,x,y,100,{seed:93})
      a.accumulator=0
      for(let i=0;i<n;i++)a.advance(1/120,false)
    },entry)
    await shot(kind+'Attack',0)
    const report=await at(([buttons,art])=>{
      sensor.set(buttons.reduce((n,i)=>n|1<<i,0))
      a.advance(1/120,false)
      sensor.set(0)
      for(let i=0;i<252;i++){
        a.advance(1/120,false)
        if(s.inventory.includes(art))return {afterInput:i+1,art,parries:s.parries,flags:s.events.filter(k=>k.startsWith('study/')),device:u.pad.device}
      }
      return {hp:p.hp,creatures:g.mobs.map(m=>[m.kind,m.state,m.hp]),events:s.events}
    },[buttons,art])
    console.log(kind,report)
    await shot(kind+'Earn',18)
    assert.equal(report.device,'pad')
    assert.ok(report.flags.includes('study/'+kind+'/!'))
    await shot(kind+'Learn',17)
  }
}).catch(e=>{console.error(e);process.exitCode=1})
