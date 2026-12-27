// Run the same controller paths as a player exporting to another machine.
const run=require('./study.cjs'),{install,steps}=require('./pad.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
run(async({page,at,advance,shot})=>{
  await page.evaluate(install)
  await page.evaluate(steps)
  await at(()=>{
    const {tap,moveTo,update,ok}=checks
    update(0)
    const s=__dv.fresh()
    Object.assign(s,{current:'mirror',level:18,seconds:21334,start:{x:104,y:222},
      flags:{twin:true,safeHarbor:true},endings:['duet'],events:['nocturne/5/7','coda/duet/safe']})
    u.book.save(s)
    const b=__dv.fresh(1,'abyss')
    b.current='sagger';b.level=12;b.seconds=3812
    u.book.save(b)
    u.sync();a.draw()
    tap(8);moveTo(0);tap(0)
    ok(u.top.view==='file','file')
    moveTo(2)
  })
  const download=page.waitForEvent('download',{timeout:6000})
  await at(()=>checks.tap(0))
  const file=await download
  const buffer=fs.readFileSync(await file.path())
  const exported=JSON.parse(buffer)
  assert.equal(exported.save.level,18)
  assert.deepEqual(exported.save.events,['nocturne/5/7','coda/duet/safe'])
  await at(()=>{checks.tap(1);checks.moveTo(1)})
  async function read(){
    await at(()=>checks.tap(3))
    await page.locator('#import').setInputFiles({name:'old.json',mimeType:'application/json',buffer})
    await page.waitForFunction(()=>u.top.view==='confirm')
    await advance(8)
  }
  await read()
  await shot('exchange')
  await at(()=>{
    const {tap,ok}=checks
    ok(u.top.index===1,'neutral default')
    tap(0)
    ok(u.top.view==='slots'&&u.book.get(1).level===12&&!u.book.leaf(1),'cancel')
  })
  await read()
  await at(()=>{
    const {tap,moveTo,ok}=checks
    tap(14);tap(0)
    ok(u.top.view==='slots'&&u.top.index===1&&u.book.get(1).level===18,'import')
    ok(u.book.leaf(1).level===12,'preserve the old one')
    tap(0);moveTo(4)
  })
  await shot('leaf')
  await at(()=>checks.tap(0))
  await shot('restore')
  await at(()=>{
    const {ok,moveTo,tap}=checks
    ok(u.top.view==='confirm'&&u.top.key==='取回旧档','restore')
    tap(14);tap(0)
    ok(u.top.view==='slots'&&u.top.index===1&&u.book.get(1).level===12,'restored')
    ok(u.book.leaf(1).level===18,'swap')
    moveTo(0);tap(0);moveTo(1);tap(0)
    ok(u.top.view==='new'&&u.top.key==='plus','new cycle')
    moveTo(2);tap(0)
  })
  await shot('ngPlus')
  await at(()=>{
    const {tap,ok}=checks
    tap(14);tap(0)
    ok(u.top.view==='story'&&u.g.s.plus===1,'started new cycle')
    ok(u.book.leaf(0).current==='mirror','start preserved')
    ok(u.book.get(1).current==='sagger'&&u.book.leaf(1).current==='mirror','no crosstalk')
  })
  console.log('PASS controller export, cancel, replace, swap and begin NG+ after two copies of one file')
}).catch(e=>{console.error(e);process.exitCode=1})
