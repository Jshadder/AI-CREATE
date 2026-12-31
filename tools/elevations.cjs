// Review the complete chart without moving the hero or advancing the world.
const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,page,shot,tap,advance,width})=>{
  await at(()=>{
    begin('lantern',126,222,76,{flags:{opened:true,keeper:true,twin:true,carp:true,trace:true,wick:true}})
    for(const r of __dv.rooms){
      s.seen[r.id]=true
      for(let y=0;y<r.h/270;y++)for(let x=0;x<r.w/480;x++)s.map[(r.gridX+x)+','+(r.gridY+y)]=true
    }
    s.flags['rest.lantern']=true
    g.version++
    go('map',{x:4,y:6,full:true,step:0})
  })
  const snapshot=()=>at(()=>JSON.stringify([s,p,g.time,g.mobs,__dv.prepStats.sync]))
  const old=await snapshot()
  await shot('lantern')
  const click=async(x,y)=>{
    await page.mouse.click(x*width/480,y*width/480)
    await advance(1)
  }
  const xy=()=>at(()=>[u.top.x,u.top.y])
  await click(254,160)
  assert.deepEqual(await xy(),[4,6])
  await click(254,160)
  assert.deepEqual(await xy(),[3,5])
  await shot('stairs')
  await tap('Enter')
  assert.deepEqual(await xy(),[4,6])
  await at(()=>{
    window.selectRoom=(id,i=-1)=>{
      const r=__dv.world[id]
      if(!r)throw new Error('No '+id)
      u.top.x=r.gridX;u.top.y=r.gridY;u.top.step=i
      a.draw()
    }
  })
  for(const [r,i] of [['breakwater',1],['masts',2],['market',1],['atrium',3],['casting',0],['stacks',1],['glassSteps',2],['lens',2],['landing',2],['lotus',1]]){
    await at(([r,i])=>selectRoom(r,i),[r,i])
    await shot(r,0)
  }
  if(!process.env.SKIP){
    const a=await at(()=>{
      const now=performance.now()
      for(const r of __dv.rooms)selectRoom(r.id)
      return [__dv.rooms.length,Math.round(performance.now()-now)]
    })
    console.log('static surveys',a)
  }
  assert.equal(await snapshot(),old)
  await at(()=>{
    s.map={}
    s.map['0,6']=true
    g.version++
    selectRoom('breakwater',0)
  })
  await shot('hidden')
  console.log('Chart navigation OK')
})
