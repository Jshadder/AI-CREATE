// Simulated standard controller. Use a prior 100% save as a fixture and
// remove one collectible to check journal/map selection and persistence.
const {chromium}=require('playwright')
const {install,steps}=require('./pad.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const dir='test-results/advanced'
fs.mkdirSync(dir,{recursive:true})
const save=JSON.parse(fs.readFileSync('test-results/all.json')).result
const url=process.env.URL||'http://127.0.0.1:3000/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
  const p=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(install)
  await p.goto(url)
  const ready=async()=>{
    await p.waitForFunction(()=>window.__dv)
    await p.evaluate(steps)
  }
  await ready()
  const seed=await p.evaluate(s=>{
     const {world,app}=__dv
     const o=world.pawl.objects.find(o=>o.reward==='name')
     delete s.flags[o.id]
     s.names=5
     delete s.flags.restored
     s.charms=s.charms.slice(0,2)
     app.ui.book.save(s)
     return {id:o.id,art:s.art,weapon:s.weapon}
  },save)
  await p.reload()
  await ready()
  const result=await p.evaluate(seed=>{
     const {app,kindOf}=__dv,ui=app.ui
     const {tap,ok,update,moveTo,tab,screen,sensor,screens}=checks
     update(0,1/60,true);tap(0)
     ok(ui.playing,'resume')
     tap(9);moveTo(3);tap(0)
     ok(ui.top.view==='journal','journal')
     moveTo(1);screen('journey');tap(0)
     ok(ui.top.view==='map'&&ui.s.tracking==='light','select')
     const {x,y}=ui.top,r=__dv.world.pawl
     ok(x>=r.gridX&&x<r.gridX+r.w/480&&y>=r.gridY&&y<r.gridY+r.h/270,'target is last remaining name')
     screen('path');tap(0)
     ok(ui.s.pins[x+','+y]===1,'pin')
     tap(3);screen('return');tap(1);screen('tracked')
     tap(1)
     ok(ui.top.view==='pause','to pause')
     screen('objective');tap(3)
     ok(ui.top.view==='inventory','to gear')
     const s=ui.s
     const spareWeapon=s.weapon==='sabre'?'dirge':'sabre'
     const spareArt=s.art==='petal'?'mirror':'petal'
     const ready=(id,index)=>{
       tab(index)
       const list=s.inventory.filter(k=>kindOf(k)===kindOf(id))
       moveTo(list.indexOf(id));tap(3)
       ok(s.reserve.includes(id),'reserve '+id)
       for(let j=0;j<16;j++)update(0,1/12)
       screen('swap'+index)
     }
     ready(spareWeapon,0);ready(spareArt,1)
     tap(9)
     ok(ui.playing,'out of gear')
     const flick=v=>{sensor.pad.axes[2]=v;update(0)}
     flick(.67)
     ok(s.weapon===seed.weapon,'ignore partial')
     flick(.98)
     ok(s.weapon===spareWeapon&&s.art===spareArt,'switch')
     for(let j=0;j<31;j++)flick(.52)
     flick(.96)
     ok(s.weapon===spareWeapon&&s.art===spareArt,'no repeat')
     screen('field');flick(0)
     tap(9);tap(1)
     return {screens,spareWeapon,spareArt}
  },seed)
  for(const [n,v] of Object.entries(result.screens))fs.writeFileSync(dir+'/'+n+'.png',Buffer.from(v.split(',')[1],'base64'))
  delete result.screens
  await p.reload()
  await ready()
  await p.evaluate(data=>{
     const {tap,ok,sensor,update}=checks
     const ui=__dv.app.ui
     update(0,1/60,true);tap(0)
     ok(ui.s.weapon===data.spareWeapon&&ui.s.art===data.spareArt,'new main after reload')
     ok(ui.s.tracking==='light','quest after reload')
     sensor.pad.axes[2]=-.88;update(0)
     ok(ui.s.weapon===data.weapon&&ui.s.art===data.art,'reverse after reload')
     sensor.pad.axes[2]=0;update(0)
  },{...seed,...result})
  await p.keyboard.down('g')
  await p.evaluate(()=>{
    for(let j=0;j<24;j++)checks.update(0)
  })
  await p.keyboard.up('g')
  const after=await p.evaluate(()=>__dv.app.ui.s.weapon)
  assert.equal(after,result.spareWeapon)
  assert.deepEqual(errors,[])
  console.log('PASS: tracking, automatic cursor, marker, switch, hysteresis, save/reload, reverse and keyboard',seed,result)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

