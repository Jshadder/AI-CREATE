const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,tap,shot,page,advance})=>{
  await at(()=>{
    begin('mirror',258,222,161,{level:15,flags:{parted:true,drift:true,wing:true}})
    advance(34)
    p.face=-1
    const m=window.rival=g.boss
    Object.assign(m,{x:218,y:222,hp:1,safe:0,stun:2})
    advance(2)
  })
  await tap('j')
  const frame=async t=>at(t=>{
    let limit=270
    while(rival.dying<t&&u.top.view==='play'&&--limit)advance(1,false)
    if(!limit)throw Error('no final stroke')
    a.draw()
    return [rival.dying,rival.x,g.partner?.x,u.top.view]
  },t)
  for(const [t,id] of [[.091,'drop'],[.285,'stumble'],[.53,'knee'],[.692,'hand'],[.89,'lift'],[1.18,'mask'],[1.4,'bow'],[1.645,'alone'],[1.88,'after']]){
    console.log(id,await frame(t))
    await shot(id,0)
  }
  assert.equal(await at(()=>u.top.view),'dialogue')
  await tap('Escape')
  await advance(60)
  assert.equal(await at(()=>u.top.view),'get')
  await tap('Enter')
  await advance(26)
  assert.equal(await at(()=>g.prompt()),'把剑还给绯')
  await shot('fallen',0)
  await tap('e');await advance(50)
  await tap('Enter');await advance(90)
  assert(await at(()=>s.flags.returnedSword&&u.top.view==='dialogue'&&s.events.some(id=>id.startsWith('watch/reed/'))))
  await shot('reed',16)
  await tap('Escape')
  await shot('kneel',6)
  await shot('rise',13)
  await shot('salute',19)
  await shot('bowing',19)
  await shot('stand',34)
  assert(await at(()=>u.top.view==='play'&&g.partner.cel<2&&u.book.get(0).flags.returnedSword))
  console.log('PASS precise sword fall, mask, lines, gift and return')
}).catch(e=>{console.error(e);process.exitCode=1})
