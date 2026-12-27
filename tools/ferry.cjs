const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,tap,advance,shot,page})=>{
  const keys=process.argv.slice(2)
  const wants=s=>!keys.length||keys.includes(s)
  await at(()=>{
    window.coast=(room,x,y=222,flags={})=>begin(room,x,y,134,{health:4,soul:2,level:9,inventory:['moon'],flags:{twin:true,opened:true,thread:true,wing:true,oath:true,sawBoat:true,drift:true,...flags}})
  })
  if(wants('locks')){
    for(const high of [false,true]){
      const name=high?'west':'east'
      await at(high=>coast('tideglass',high?455:836,222,{holdEast:high}),high)
      await shot(name+'Invite',26)
      await tap('e')
      if(high)await tap('Space',30)
      else await shot('fly',13)
      await shot(name+'Reply',high?23:44)
      const needed=await at(()=>{
        const a=g.lockScore
        return Math.floor((a.turn-a.age+(p.x-32-a.start)/a.speed)*60)
      })
      assert(needed>2)
      await shot(name+'Touch',needed)
      await tap('i')
      await shot(name+'Answer',8)
      await shot(name+'Lift',57)
      assert(await at(h=>s.flags[h?'holdWest':'holdEast'],high))
    }
  }
  if(wants('pier')){
    await at(()=>coast('quayside',322,222,{holdEast:true,holdWest:true}))
    await shot('suspended',13)
    await page.keyboard.down('a');await advance(12);await page.keyboard.up('a')
    await advance(11)
    await tap('e')
    await shot('lifeline',69)
    console.log(await at(()=>[u.top.view,s.flags.safeHarbor,p.x]))
    await tap('Escape')
    await shot('after',204)
    await at(()=>{p.x=172;p.vx=0;advance(32)})
    await shot('seated')
    await at(()=>coast('oldstairs',350,222,{holdEast:true,holdWest:true,safeHarbor:true}))
    await shot('ocean',26)
    await at(()=>coast('oldstairs',221,62,{holdEast:true,holdWest:true,safeHarbor:true,ebbLift:true}))
    await shot('sky',24)
  }
  if(wants('lift')){
    await at(()=>coast('mirror',223,222))
    await shot('sword',32)
    await at(()=>coast('mirror',381,222,{westBell:true,eastBell:true}))
    await shot('mirror',33)
    await at(()=>coast('meridian',374,222,{twin:false,westBell:true,eastBell:true}))
    await shot('meridian',32)
    await at(()=>coast('breakwater',266,222,{safeHarbor:true,ebbLift:true}))
    await shot('return',32)
  }
  if(wants('meeting')){
    await at(()=>{begin('mirror',429,222,160,{level:11,health:6,flags:{parted:true,sawBoat:true,thread:true,drift:true}})
      s.seen['boss.twin']=false;advance(36);u.top.step=4;u.top.full=true})
    await shot('duel',46)
  }
})
