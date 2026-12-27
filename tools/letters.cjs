const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {install,steps}=require('./pad.cjs')
const path='test-results/letters/'
const save=JSON.parse(fs.readFileSync('test-results/all.json','utf8')).result
const url=process.env.URL||'http://127.0.0.1:3000/'
fs.mkdirSync(path,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
   const p=await b.newPage({viewport:{width:960,height:540}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(install)
   await p.goto(url)
   await p.waitForFunction(()=>!!window.__dv)
   await p.evaluate(s=>{__dv.app.ui.book.save(s)},save)
   await p.reload()
   await p.waitForFunction(()=>!!window.__dv)
   await p.evaluate(steps)
   const images=await p.evaluate(()=>{
     const app=__dv.app,ui=app.ui,{tap,tab,moveTo,screen,update,ok}=checks
     update(0,1/60,true);tap(0)
     ok(ui.playing,'continue')
     tap(9);moveTo(3);tap(0);tab(3)
     ok(ui.listCount===6,'six plaques')
     for(let i=0;i<6;i++){
       moveTo(i);screen('page'+i);tap(0)
       ok(ui.top.view==='map','open target')
       const room=Object.values(__dv.world).find(r=>r.gridX<=ui.top.x&&r.gridY<=ui.top.y&&r.gridX+r.w/480>ui.top.x&&r.gridY+r.h/270>ui.top.y)
       ok(room.id===['docks','orchard','sluice','ballast','pendula','pawl'][i],'exact object cell')
       tap(1)
     }
     tap(1);tap(1);tap(8)
     ok(ui.top.view==='map','chart')
     const target=__dv.world.undertow
     function click(x,y){
       const box=ui.frame.getBoundingClientRect()
       ui.frame.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse',clientX:box.left+x/480*box.width,clientY:box.top+y/270*box.height}))
       ui.frame.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'mouse'}))
     }
     click(19+15*target.gridX+7,49+145/12*(target.gridY+.5));screen('boat')
     ok(ui.top.x===0&&ui.top.y===9,'ferry')
     tap(1);tap(9);moveTo(3);tap(0)
     // Simulate a fast click without hover / render on another row.
     delete ui.s.flags.restored
     ui.s.names=5
     ui.s.tracking=''
     app.draw()
     ok(ui.top.index===0,'top')
     click(74,107)
     ok(ui.s.tracking==='light'&&ui.top.view==='map','row action is current in the same frame')
     return checks.screens
   })
   for(const [n,v] of Object.entries(images))fs.writeFileSync(path+n+'.png',Buffer.from(v.split(',')[1],'base64'))
   assert(!errors.length)
   console.log('PASS: 6 inscriptions, 6 map destinations, ferry link and immediate list selection')
 }catch(e){console.error(e);process.exitCode=1}
 finally{await b.close()}
})()

