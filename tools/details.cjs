// Sweep every room section, check pad/keyboard navigation and non-mutating previews.
const {chromium}=require('playwright'),{install,steps}=require('./pad.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
const data=JSON.parse(fs.readFileSync('test-results/all.json')).result
const dir='test-results/details/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  page.on('pageerror',v=>errors.push(v.message))
  await page.addInitScript(install)
  await page.goto(process.env.URL||'http://127.0.0.1:3000/')
  await page.waitForFunction(()=>window.__dv)
  await page.evaluate(steps)
  const result=await page.evaluate(s=>{
    const {app,rooms,world}=__dv,ui=app.ui,{ok,tap,update,screen,screens}=checks
    ui.start(s)
    update(0,0,true)
    tap(8)
    ok(ui.top.view==='map','map')
    const p=ui.top
    screen('chart')
    tap(2)
    ok(p.full,'map detailed with west face button')
    const old=JSON.stringify(s)
    const origin=ui.g.room.id,start=[p.x,p.y]
    screen('pier')
    tap(13);tap(0)
    ok(p.full&&origin===ui.g.room.id,'still in pier')
    tap(3)
    ok(p.x===start[0]&&p.y===start[1],'return to origin')
    tap(1);ok(!p.full&&ui.top.view==='map','exit')
    let n=0
    const chosen=['atrium','windlass','stacks','dragon','hangingpool','cisternKoi','pinrail','balance','masts','rail','market']
    for(const r of rooms){
       p.x=r.gridX;p.y=r.gridY;p.step=-1
       app.draw()
       tap(2);ok(p.full,'show '+r.name)
       if(chosen.includes(r.id))screen(r.id)
       n++
       tap(1);ok(!p.full,'close '+r.name)
    }
    ok(old===JSON.stringify(s),'no save change')
    ok(origin===ui.g.room.id,'no travel')
    p.x=world.stacks.gridX;p.y=world.stacks.gridY+2
    delete s.map[p.x+','+(p.y-1)]
    tap(2);screen('fog');tap(1)
    p.x=world.masts.gridX;p.y=world.masts.gridY
    tap(2);screen('first');tap(1)
    return {screens,n}
  },data)
  for(const [name,v] of Object.entries(result.screens))fs.writeFileSync(dir+name+'.png',Buffer.from(v.split(',')[1],'base64'))
  await page.keyboard.down('i')
  const open=await page.evaluate(()=>{checks.update(0);return __dv.app.ui.top.full})
  await page.keyboard.up('i')
  assert(open)
  assert(!errors.length,errors)
  console.log('PASS detailed room survey, pad, keyboard, return to origin, no travel or save mutation, rooms:',result.n)
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close()}
})()

