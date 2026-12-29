// Select snapshots of the real doorway movement under continuous input.
const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({page,at,shot,advance})=>{
  for(const way of [-1,1]){
    const name=way>0?'east':'west',key=way>0?'d':'a'
    await at(d=>{
      if(d>0)begin('breakwater',891,222)
      else begin('masts',69,222)
      g.mobs=[];g.exitCool=0
    },way)
    await advance(16)
    await page.keyboard.down(key)
    await at(()=>{
      for(let i=0;i<70&&!g.travel;i++)advance(1,false)
      if(!g.travel)throw new Error('Door did not trigger')
    })
    for(let i=0;i<11;i++)await shot(name+'-'+String(i).padStart(2,'0'),i>0?1:0)
    const p=await at(()=>[g.room.id,g.p.pose,g.p.vx])
    assert.deepEqual(p,[way>0?'masts':'breakwater','run',173*way])
    await page.keyboard.up(key)
    await advance(3)
  }
  await at(require('./pad.cjs').install)
  const inputs=await at(()=>{
    const result=[]
    for(const axis of [.34,1,-1,-.34])for(const action of [0,1,2,5,7]){
      const right=axis>0
      sensor.set(0);sensor.pad.axes[0]=axis
      begin(right?'breakwater':'masts',right?891:69,222)
      g.mobs=[];g.exitCool=0
      for(let i=0;i<117&&!g.travel;i++)advance(1,false)
      if(!g.travel)throw new Error('Door did not trigger with axis '+axis)
      const gait=p.pose
      sensor.set(1<<action)
      advance(1,false)
      sensor.set(0)
      for(let i=0;i<14&&g.travel;i++){
        if(p.pose!==gait)throw new Error('Lost gait '+p.pose)
        advance(1,false)
      }
      advance(1,false)
      result.push([axis,action,gait,p.pose])
    }
    return result
  })
  for(const [axis,action,gait,pose] of inputs){
    assert.equal(gait,Math.abs(axis)<1?'walk':'run')
    assert.equal(pose,({0:'jump',1:'dash',2:'cut',5:'guard',7:'dash'})[action],axis+' button '+action)
  }
  console.log('PASS live crossings and 20 analog + face/shoulder button taps through the Gamepad API')
}).catch(e=>{console.error(e);process.exitCode=1})

