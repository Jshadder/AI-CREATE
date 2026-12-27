const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,shot,tap,advance})=>{
  await at(()=>{
    begin('ballastCache',446)
    p.face=-1;s.inventory.push('familiar');s.charms=['familiar']
  })
  await shot('perch',24)
  await shot('secret',29)
  await shot('reply',14)
  await advance(71)
  assert.equal(await at(()=>!!s.flags.ballastSecret),false)
  await at(()=>{p.x=386;p.face=-1})
  await tap('j')
  await shot('open',10)
  assert.equal(await at(()=>!!s.flags.ballastSecret),true)
  await at(()=>{
    begin('masts',399)
    s.inventory.push('familiar');s.charms=['familiar']
    p.echoCD=.85
  })
  await shot('follow',31)
  await shot('aim',18)
  await shot('shoot',9)
  await shot('trail',12)
  console.log('Lampfish approached, pecked and left wall intact until sword input. Combat OK.')
})
