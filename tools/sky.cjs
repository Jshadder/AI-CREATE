// The continue plate is selected by the same record as the first command.
const assert=require('node:assert/strict'),run=require('./study.cjs')
run(async({at,page,shot,tap,advance,width})=>{
  const pad=async(...buttons)=>at(list=>{
    sensor.set(list.reduce((n,k)=>n|1<<k,0))
    advance(2)
    sensor.set(0)
    advance(1)
  },buttons)
  const plate=async(index,name)=>{
    await page.waitForFunction(n=>{
      advance(1)
      return u.top.cache.showing===n
    },index)
    await at(()=>{for(let i=0;i<31;i++)advance(1)})
    assert.equal(await at(()=>u.top.cache.plate),index)
    assert.equal(await at(()=>u.top.index),0)
    if(name)await shot(name)
  }
  await shot('sea')
  await at(()=>{
    const young=__dv.fresh(),old=__dv.fresh(2)
    old.date=1100;young.date=1300
    old.flags={twin:true,safeHarbor:true,mercyBeat:true,cipher:true}
    old.events=['glass/102/20']
    u.slots=[young,null,old]
  })
  await advance(1)
  await tap('ArrowRight')
  await plate(0,'first')
  await at(()=>Object.assign(u.slots[0].flags,{parted:true,cipher:true,siren:true}))
  await advance(1)
  await plate(1,'other')
  await tap('ArrowRight')
  await plate(0)
  await at(require('./pad.cjs').install)
  await pad(14)
  await plate(1)
  await at(()=>{u.slots[0].date=1050})
  await advance(1)
  await plate(2,'dawn')
  await pad(15);await plate(0)
  await pad(5);await plate(1,'opposite')
  await pad(4);await plate(0)
  await at(()=>{u.settings.light=true;u.settings.particles=0})
  await pad(4);await plate(2,'lean')
  await page.mouse.click(width*219/480,width*254/480)
  await plate(1)
  await at(()=>{u.pad.mode('touch')})
  await shot('touch')
  await page.mouse.click(width*254/480,width*255/480)
  await plate(2)
  await at(()=>{for(let i=0;i<49;i++){
    sensor.set(1<<15);advance();sensor.set(0);advance()
  }})
  await plate(0)
  await at(()=>{u.slots=[null,null,null]})
  await advance(1)
  await pad(14);await plate(0)
  console.log('Three states, input, slot precedence, repeated turning and light mode OK')
}).catch(e=>{console.error(e);process.exitCode=1})
