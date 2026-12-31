// Exercise all four field arts with the same inputs available in a release.
// The private sample save has only four known teachers, no inventory reward.
const assert=require('node:assert/strict'),run=require('./study.cjs')
run(async({at,shot,advance,page,dir})=>{
  const pad=async(...buttons)=>at(list=>{
    sensor.set(list.reduce((n,k)=>n|1<<k,0))
    advance(2)
    sensor.set(0)
    advance(1)
  },buttons)
  const view=async s=>assert.equal(await at(()=>u.top.view),s)
  await at(require('./pad.cjs').install)
  await at(()=>{
    begin('docks',122,222)
    for(const r of __dv.rooms){
      for(let i=0;i<r.w/480;i++)for(let j=0;j<r.h/270;j++)s.map[(r.gridX+i)+','+(r.gridY+j)]=true
      for(const q of r.spawns)s.known[q.kind]=true
    }
    s.events.push('study/moth/masts','study/moth/docks','study/quill/!')
    s.inventory.push('margins')
  })
  const states=await at(()=>JSON.stringify(s))
  for(const [id,ix,frames] of [
    ['lampcord',1,[57,89,143,182]],['salvo',8,[50,81,89,96]],['stormglass',10,[51,68,101,137]],['margins',13,[51,89,124,176,221]]
  ]){
    await at(i=>go('codex',{index:i}),ix)
    await pad(13);await pad(12)
    await shot(id+'Info',23)
    await pad(3)
    assert.ok((await at(()=>u.top.key)).startsWith('study.'))
    await shot(id+'Trail',29)
    await pad(15)
    await pad(8)
    await view('map')
    assert.equal(await at(()=>!!s.map[u.top.x+','+u.top.y]),true)
    await pad(1)
    await view('codex')
    await pad(0)
    await view('brass')
    for(let i=0;i<frames.length;i++){
      const t=await at(n=>{
        let clip=u.top.brass
        for(let j=0;j<600&&clip.tick<n;j++)advance(1,false)
        return [clip.art,clip.tick,clip.g.works.map(q=>q.id),clip.hits]
      },frames[i])
      assert.equal(t[0],id)
      console.log(id,frames[i],t[2].join('.'),t[3])
      await shot(id+i,0)
    }
    await pad(4)
    await pad(3)
    assert.ok(await at(()=>u.top.brass.used))
    await pad(9)
    await view('codex')
    await pad(1)
    assert.equal(await at(()=>u.top.key),'')
  }
  assert.equal(await at(()=>JSON.stringify(s)),states)
  await at(()=>go('inventory',{tab:1,index:1}))
  await shot('reserve',17)
  await pad(2)
  await view('brass')
  await pad(9)
  await view('inventory')
  await pad(0)
  assert.equal(await at(()=>s.art),'margins')
  await shot('chosen',47)
  await at(()=>go('manual',{tab:2}))
  await shot('manual',11)
  console.log('Controller study, four new lessons, map, equipment, demo, takeover and isolated trial save all OK')
}).catch(e=>{console.error(e);process.exitCode=1})
