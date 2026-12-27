// Touchscreen acceptance test, including two simultaneous pointers in game.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const dir='test-results/touch'
const url=process.env.URL||'http://127.0.0.1:3000/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:1,viewport:{width:960,height:540}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url)
  await p.waitForFunction(()=>window.__dv?.app)
  await p.evaluate(()=>{const a=__dv.app;a.manual=true;a.draw()})
  const cd=await p.context().newCDPSession(p)
  const advance=async(n=1)=>await p.evaluate(n=>{
     const {app:a}=__dv
     for(let i=0;i<n;i++)a.advance(1/120,false)
     a.draw()
     const {g,ui}=a
     return {x:g?.p.x,y:g?.p.y,pose:g?.p.pose,mode:ui.pad.device,view:ui.top.view,index:ui.top.index,tab:ui.top.tab,mobile:ui.mobile,bits:ui.pad.touchBits,held:ui.pad.held}
  },n)
  const tap=async(x,y,n=4)=>{
     await p.touchscreen.tap(x*2,y*2)
     return advance(n)
  }
  const snap=async n=>await p.screenshot({path:dir+'/'+n+'.png'})
  const send=(type,...points)=>cd.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([x,y],i)=>({x:x*2,y:y*2,id:i+1,radiusX:4,radiusY:4,force:1}))})
  const initial=await advance(75)
  assert.ok(initial.mobile)
  assert.equal((await tap(115,144)).view,'new')
  for(const [index,x] of [[0,98],[2,382],[1,240]]){
    const first=await tap(x,132,12)
    assert.equal(first.view,'new')
    assert.equal(first.index,index)
    assert(!await p.evaluate(()=>__dv.app.ui.game!==undefined))
  }
  assert.equal((await tap(240,132,81)).view,'story')
  assert.equal(await p.evaluate(()=>__dv.app.ui.s.mode),'normal')
  const fresh=await tap(446,15,30)
  assert.equal(fresh.view,'play')
  await snap('shore')
  await send('Start',[51,212]);await advance(2)
  await send('Move',[80,212]);const walk=await advance(48)
  assert.ok(walk.x-fresh.x>44)
  await send('Start',[80,212],[450,216])
  const leap=await advance(31)
  assert.ok(leap.y<169&&leap.x>walk.x+30)
  await snap('leap')
  await send('End')
  assert.equal((await advance(2)).bits,0)
  await advance(100)
  const hit=await tap(405,237,8)
  assert.ok(['rise','cut','finish'].includes(hit.pose))
  const chart=await tap(422,58)
  assert.equal(chart.view,'map')
  assert.equal((await tap(453,255)).view,'play')
  const pause=await tap(454,58)
  assert.equal(pause.view,'pause')
  await snap('pause')
  assert.equal((await tap(94,80)).view,'inventory')
  assert.equal((await tap(328,52)).tab,3)
  await snap('gear')
  assert.equal((await tap(457,254)).view,'pause')
  assert.equal((await tap(465,253)).view,'play')
  await p.evaluate(()=>{
    const a=__dv.app,s=__dv.fresh(1)
    s.current='breakwater';s.flags={opened:true,safeHarbor:true,twin:true,drift:true}
    s.start={x:122,y:222}
    a.ui.start(s);a.draw()
  })
  await advance(60)
  assert.equal((await tap(451,127,33)).view,'dialogue')
  assert.equal((await tap(451,14,12)).view,'reeds')
  const steps=[[451,168],[361,234],[405,237]]
  for(let i=0;i<3;i++){
    await p.evaluate(n=>{
      const a=__dv.app
      let count=0
      while(a.ui.top.reeds&&(a.ui.top.reeds.round!==n||a.ui.top.reeds.wait>.15)&&++count<900)a.advance(1/60,false)
      if(count>=900||!a.ui.top.reeds)throw Error('Missing round '+n)
      a.draw()
    },i)
    await snap('reeds'+i)
    await send('Start',steps[i])
    await advance(11)
    await send('End')
    await advance(18)
    assert.equal(await p.evaluate(()=>__dv.app.ui.top.reeds.state),'met')
  }
  assert.equal((await advance(314)).view,'dialogue')
  assert.equal((await tap(449,14,66)).view,'get')
  assert.equal((await tap(268,226,12)).view,'play')
  assert.equal(await p.evaluate(()=>__dv.app.ui.s.weapon),'reed')
  assert.deepEqual(errors,[])
  console.log('PASS touchscreen',fresh,walk,leap,hit,chart,pause)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

