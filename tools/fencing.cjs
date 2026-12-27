// Exercise the real attack deck and render the two cues on either side.
const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,tap,advance,shot})=>{
  const start=(cycle,phase=1,dist=102)=>at(([cycle,phase,dist])=>{
    begin('mirror',216+dist,222,135,{level:17,flags:{drift:true,wing:true}})
    g.beginBoss();g.time=1;g.p.inv=23
    const m=window.rival=g.boss
    Object.assign(m,{x:216,phase,hp:m.hp*(phase===2?.321:.948),safe:0,cycle,time:1})
    advance(1)
    return m.act
  },[cycle,phase,dist])
  await at(()=>begin('mirror',302,222,133))
  await shot('masked',6)
  await shot('salute',9)
  assert.equal(await start(0),0)
  await shot('low',24)
  await shot('tip',10)
  assert.equal(await start(3,2,116),1)
  await shot('fan',26)
  await shot('shot',17)
  await shot('drawAgain',8)
  await shot('second',12)
  assert.equal(await start(1,2,88),3)
  await shot('echo',19)
  await shot('duet',12)
  await shot('echoLift',14)
  await shot('echoStrike',12)
  assert.equal(await start(1,2,62),3)
  await at(()=>{g.p.inv=0;advance(19)})
  await tap('f')
  await shot('guard',7)
  await shot('glimpse',21)
  assert(await at(()=>s.flags.answered&&!g.zones.some(z=>z.kind==='shade'&&z.life>0)&&g.p.hp>120))
  console.log('PASS mask, rapier, knife fan, returning strike and parry.')
}).catch(e=>{console.error(e);process.exitCode=1})

