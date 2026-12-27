// Run against the development bundle. All actions except a simulated loss of
// focus use the real controller, pointer or keyboard event paths.
const {chromium}=require('playwright')
const {install,steps}=require('./pad.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const out='test-results/input/'
fs.mkdirSync(out,{recursive:true})
const url=process.env.URL||'http://127.0.0.1:3000/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 const errors=[]
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},acceptDownloads:true})
  page.setDefaultTimeout(120000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(install)
  if(process.env.FALLBACK)await page.addInitScript(()=>{window.OffscreenCanvas=undefined})
  const load=async(first=false)=>{
   if(first)await page.goto(url);else await page.reload()
   await page.waitForFunction(()=>window.__dv&&window.__dv.app)
   await page.evaluate(steps)
  }
  await load(true)
  const remap=await page.evaluate(()=>{
    const {moveTo,tap,screen,ok,status,update,sensor}=checks
    const {ui}=__dv.app
    update(0)
    moveTo(3);tap(0)
    ok(ui.top.view==='settings','controller options')
    sensor.pad.id='Sony DualSense Wireless Controller (054c)'
    tap(0)
    ok(ui.top.view==='bind'&&ui.top.tab===1,'pad controls')
    ok(ui.pad.name('attack')==='□','PlayStation profile')
    screen('ps')
    moveTo(12)
    tap(0)
    ok(ui.pad.capture?.pad,'capture input')
    tap(0)
    ok(!ui.pad.capture&&ui.settings.buttons.jump==='9'&&ui.settings.buttons.menu==='0','swap start and jump')
    tap(1);tap(1)
    ok(ui.top.view==='title','pad back')
    sensor.pad.id='Nintendo Switch Pro Controller'
    moveTo(0);tap(0)
    ok(ui.top.view==='new'&&ui.pad.name('ok')==='B','South / A remains confirm on menu')
    tap(0);tap(9)
    ok(ui.playing,'start adventure')
    ok(ui.pad.name('jump')==='+'&&ui.pad.name('attack')==='Y','Nintendo profile')
    tap(9)
    ok(ui.playing&&ui.g.p.vy<0,'pause key now jumps')
    tap(0);ok(ui.top.view==='pause','South opens pause in gameplay')
    moveTo(1);tap(0);ok(ui.top.view==='inventory','South still selects in pause')
    tap(1);moveTo(0);tap(0);ok(ui.playing,'resume despite remapping')
    const startX=ui.g.p.x
    sensor.pad.axes[0]=.86
    for(let i=0;i<25;i++)update(0,1/60)
    ok(ui.g.p.x>startX+28,'analog move')
    sensor.pad.axes[0]=0
    sensor.active=false
    update(0)
    ok(ui.top.view==='pause'&&!ui.pad.pad,'unplug auto-pause')
    screen('unplug')
    sensor.active=true
    sensor.pad.id='Xbox Series Wireless'
    tap(1)
    ok(ui.playing&&ui.pad.name('jump')==='Menu','hot reconnect & mapping')
    window.dispatchEvent(new Event('blur'))
    ok(ui.top.view==='pause'&&ui.pad.held===0,'focus loss pause')
    update(1<<1)
    ok(ui.top.view==='pause','ignore input in background')
    window.dispatchEvent(new Event('focus'))
    update(0);tap(1)
    ok(ui.playing,'resume on focus')
    tap(0)
    moveTo(7);tap(0);moveTo(1)
    ok(ui.top.view==='system','archive')
    return {status:status(),slot:ui.s.slot,seed:ui.s.seed,profile:ui.settings.buttons,prep:__dv.prepStats}
  })
  console.log(remap)
  for(let key of ['ps','unplug']){
    const data=await page.evaluate(k=>checks.screens[k],key)
    fs.writeFileSync(out+key+'.png',Buffer.from(data.split(',')[1],'base64'))
  }
  const downloading=page.waitForEvent('download',{timeout:3500})
  await page.evaluate(()=>checks.tap(0))
  const download=await downloading
  const doc=fs.readFileSync(await download.path())
  const saved=JSON.parse(doc)
  assert.equal(saved.save.seed,remap.seed)
  assert.equal(saved.save.slot,0)
  await load()
  await page.evaluate(()=>{
   const {tap,ok,moveTo}=checks
   const ui=__dv.app.ui
   ok(ui.settings.buttons.menu==='0','custom mapping restored')
   tap(8);ok(ui.top.view==='slots','open slots')
   moveTo(1)
  })
  async function restore(buffer){
    await page.evaluate(()=>checks.tap(3))
    await page.locator('#import').setInputFiles({name:'vespers.json',mimeType:'application/json',buffer})
    await page.waitForFunction(()=>!__dv.app.ui.importing&&__dv.app.ui.messageTime>0)
    await page.evaluate(()=>__dv.app.draw())
  }
  await restore(doc)
  const report=await page.evaluate(()=>{
   const {tap,ok,status,moveTo}=checks
   const ui=__dv.app.ui
   ok(ui.top.view==='slots'&&ui.top.index===1&&ui.book.get(1)?.slot===1,'import into empty slot')
   const s=ui.book.get(1)
   ok(s.seed===ui.book.get(0).seed,'same seed')
   moveTo(2)
   ui.messageTime=0
   return {seed:s.seed,current:s.current,seconds:s.seconds,message:ui.message}
  })
  console.log('Round trip',report)
  await restore(Buffer.from('broken archive {'))
  console.log(await page.evaluate(()=>{
    const {tap,ok,status}=checks
    const ui=__dv.app.ui
    ok(!ui.book.get(2)&&ui.book.get(1)?.slot===1,'invalid import')
    ok(ui.message.includes('无法识别'),'report invalid file')
    return {status:status(),worker:__dv.prepStats}
  }))
  assert.deepEqual(errors,[])
  console.log('PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

