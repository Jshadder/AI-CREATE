// Chromium frame budget diagnostics. Rendering is live on requestAnimationFrame.
// The hero is invulnerable only in these stress scenes, outside route tests.
const {chromium}=require('playwright')
const fs=require('node:fs')
const width=Number(process.env.WIDTH||1280)
const id=process.argv[2]||'baseline',len=Number(process.env.LEN||240)
const ids=process.argv.slice(3)
const rooms=ids.length?ids:['breakwater','parterre','heart','atrium','balance','chamber']
const args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args})
 try{
  const page=await browser.newPage({viewport:{width,height:9*width/16}})
  page.setDefaultTimeout(120000)
  if(process.env.FALLBACK)await page.addInitScript(()=>{window.OffscreenCanvas=undefined})
  page.on('pageerror',e=>{throw e})
  await page.goto(process.env.URL||'http://127.0.0.1:3000/')
  await page.waitForFunction(()=>window.__dv)
  await page.evaluate(()=>{
    const {app,fresh}=__dv
    app.manual=true
    const s=fresh()
    Object.assign(s.flags,{opened:true,wing:true,drift:true,thread:true,chime:true,plunge:true,carp:true,trace:true,restored:true})
    s.charms=['familiar','moon'];s.level=7
    app.ui.start(s)
    window.live=app
    window.begin=(r)=>{
      const g=app.g,ui=app.ui,p=g.p
      const info=__dv.world[r]
      const x=info.boss?152:Math.min(info.w/2,214)
      ui.clear('play')
      if(info.boss){delete g.s.flags[info.boss];g.s.seen['boss.'+info.boss]=true}
      g.enter(r,x,info.h-48)
      g.restore()
      p.inv=999
      ui.pad.reset()
      app.draw()
      app.lastId=''
    }
  })
  if(process.env.LIGHT)await page.evaluate(()=>{__dv.app.ui.settings.light=true})
  if(process.env.FORCE)await page.evaluate(n=>{
    const ui=__dv.app.ui
    ui.nativeSize=ui.sz=n
    ui.canvas.width=480*n;ui.canvas.height=270*n
    ui.view.setTransform(n,0,0,n,0,0)
  },Number(process.env.FORCE))
  await page.keyboard.press('k')
  if(process.env.WARM)await page.waitForTimeout(Number(process.env.WARM))
  const report={}
  for(const id of rooms){
   if(process.env.PREPARE){
     await page.evaluate(k=>__dv.app.prepare(__dv.world[k]),id)
     await page.waitForFunction(k=>!__dv.prepStats.supported||__dv.muralStatus().finished.includes(k),id,{timeout:12000})
   }
   if(process.env.WARM)await page.evaluate(r=>{begin(r);for(let i=0;i<24;i++)__dv.app.advance(1/60)},id)
   const info=await page.evaluate(([r,len,auto])=>new Promise(resolve=>{
    const {app,Key}=__dv,ui=app.ui,g=app.g,p=g.p
    let t=0,last=0,frames=[]
    begin(r)
    const start=performance.now()
    const one=now=>{
      const delta=last?now-last:16.667
      last=now
      const move=t%100>49?Key.left:Key.right
      const bits=(r==='breakwater'&&t%25===0?Key.attack:0)|(t%60<17?Key.jump:0)|(t%85<14?Key.attack:0)|(r==='heart'&&t%80===0?Key.art:0)
      ui.pad.touch(move|bits)
      let a=performance.now()
      app.advance(delta/1000,false)
      let b=performance.now()
      app.draw()
      let c=performance.now()
      if(auto)app.scenery.measure(delta/1000,c-a,ui.playing&&!g.travel&&g.time>.75,ui.nativeSize)
      frames.push([delta,b-a,c-b,app.steps,g.fx.length,g.shots.length,ui.world.canvas.width/480,ui.sz])
      if(++t<len){requestAnimationFrame(one);return}
      const stats=a=>{
        a.sort((x,y)=>x-y)
        const q=n=>Math.round(100*a[Math.floor((a.length-1)*n)])/100
        return {n:a.length,avg:+(a.reduce((s,v)=>s+v)/a.length).toFixed(2),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)}
      }
      resolve({
        layers:frames.filter((x,i)=>!i||x[6]!==frames[i-1][6]||x[7]!==frames[i-1][7]).map(x=>[frames.indexOf(x),x[6],x[7]]),
        frames:frames.length,wall:performance.now()-start,ms:stats(frames.map(x=>x[0])),miss:frames.filter(x=>x[0]>20).length,
        stalled:frames.filter(x=>x[0]>34).length,steps:stats(frames.map(x=>x[3])),update:stats(frames.map(x=>x[1])),
        draw:stats(frames.map(x=>x[2])),total:stats(frames.map(x=>x[1]+x[2])),
        top:frames.map((x,i)=>[i,...x]).sort((a,b)=>b[2]+b[3]-a[2]-a[3]).slice(0,5)
      })
    }
    requestAnimationFrame(one)
   }),[id,len,!!process.env.AUTO])
   console.log(id+'  '+(1000*len/info.wall).toFixed(1)+'fps  late '+info.miss+'  stalled '+info.stalled+'  update '+info.update.p95+'   draw '+info.draw.p95+'   total p50 p95 p99 max',info.total.p50,info.total.p95,info.total.p99,info.total.max,JSON.stringify(info.layers))
   report[id]=info
  }
  console.log(await page.evaluate(()=>({...__dv.prepStats,library:__dv.libraryInfo?.(),canvases:__dv.muralStatus?.()})))
  fs.mkdirSync('test-results/bench',{recursive:true})
  fs.writeFileSync('test-results/bench/'+id+'.json',JSON.stringify(report,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

