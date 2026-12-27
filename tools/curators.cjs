const run=require('./study.cjs'),assert=require('node:assert/strict')
const {bosses}=require('../src/catalog.ts')
run(async({at,shot,tap,advance,page})=>{
  for(const [index,k] of Object.keys(bosses).entries()){
    if(k==='twin')continue
    const open=await at(k=>{
      const r=__dv.rooms.find(r=>r.boss===k)
      begin(r.id,190,218,135,{level:18,health:4})
      delete s.seen['boss.'+k]
      advance(48)
      return [u.top.view,u.top.then,u.top.step,g.fight]
    },k)
    assert.deepEqual(open,['dialogue','fight',0,false],k)
    await shot(k,97)
    await tap('Tab');assert.ok(await at(()=>u.top.cache.hide))
    if(k==='eclipse')await shot('sea')
    await tap('Escape')
    assert.equal(await at(()=>u.top.cache.hide),0)
    await tap('Escape')
    assert.equal(await at(()=>g.fight),true)
    await at(index=>{go('codex',{tab:1,index});advance(7)},index)
    const snap=()=>at(()=>JSON.stringify([p,s,g.fight,g.time,u.stack.length]))
    const before=await snap()
    if(index===0)await shot('entry')
    await tap('f')
    assert.equal(await at(()=>u.top.guardian),k)
    await tap('Enter');await tap('Enter');await advance(131)
    if(index===0)await shot('memory')
    await tap('Escape')
    assert.equal(await at(()=>u.top.view),'codex')
    assert.equal(await snap(),before)
  }
  console.log('Checked all ten new encounters, hidden captions and read-only replays.')
})
