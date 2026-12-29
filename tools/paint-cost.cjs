// Instrument an in-memory development build. Keep counters out of the
// distribution, worker, game clock and actual input path.
const {chromium}=require('playwright')
const fs=require('node:fs')
const length=Number(process.env.LEN||155)
const root='test-results/bench/'
const file=process.argv[2]||'ink',rooms=process.argv.slice(3)
let code=fs.readFileSync('game/index.html','utf8')
const series=(process.env.TRACE||'hud heroBar gauges bossBar bloodMarks popups mini paintLevel backdropLayer weather structure doors pools objects particles castArea enemies avatar loopedShadow paintPartner nearLayer drawImage advanceOverlay prompts titles beamHints liveSurfaces hazards swordWind ribbons locket glow enamel figure mask sprite outlined polygon').split(' ')
for(const k of series){
  const re=new RegExp('  function '+k+'\\(([^\\n]*)\\) \\{')
  if(!re.test(code))continue
  code=code.replace(re,`  function ${k}(...args){
    if(!window.capture)return _start_${k}(...args)
    const st=performance.now()
    try{return _start_${k}(...args)}
    finally{(window.capture.${k}??=[]).push(performance.now()-st)}
  }
  function _start_${k}($1) {`)
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 const w=Number(process.env.WIDTH||1280)
 try{
  const page=await browser.newPage({viewport:{width:w,height:9*w/16}})
  page.on('pageerror',e=>{throw e})
  await page.route('http://127.0.0.1:3000/',r=>r.fulfill({status:200,body:code,contentType:'text/html; charset=utf-8'}))
  const methods=(process.env.API||'').split(',').filter(Boolean)
  await page.addInitScript(methods=>{
    const apis=CanvasRenderingContext2D.prototype
    for(const k of methods){
      const op=apis[k]
      apis[k]=function(...args){
        if(!window.capture)return op.apply(this,args)
        const st=performance.now()
        try{return op.apply(this,args)}
        finally{(capture['api.'+k]??=[]).push(performance.now()-st)}
      }
    }
  },methods)
  await page.goto('http://127.0.0.1:3000/')
  await page.waitForFunction(()=>window.__dv?.app,null,{timeout:120000})
  await page.evaluate(()=>{
    const {app:a,world}=__dv,u=a.ui
    a.manual=true
    const s=__dv.fresh()
    Object.assign(s.flags,{opened:true,wing:true,drift:true,thread:true,chime:true,plunge:true,carp:true,trace:true,restored:true,answered:true})
    s.charms=['familiar','moon'];s.level=7
    u.start(s)
    window.setup=id=>{
      const g=u.g,p=g.p,b=world[id]
      u.clear('play')
      if(b.boss){delete s.flags[b.boss];s.seen['boss.'+b.boss]=true}
      g.enter(id,b.boss?152:214,b.h-48);g.restore();p.inv=999
      u.pad.reset();a.lastId='';a.accumulator=0;a.draw()
      for(let i=0;i<35;i++)a.advance(1/60,i%3===0)
    }
  })
  const report={}
  for(const id of rooms){
    const info=await page.evaluate(([id,length,sz,density])=>new Promise(resolve=>{
      const {app:a,Key}=__dv,u=a.ui
      if(sz){u.nativeSize=u.sz=sz;u.canvas.width=480*sz;u.canvas.height=270*sz}
      if(density)a.scenery.density=()=>density
      setup(id)
      let i=-15,last=-1,frames=[]
      const tick=now=>{
        const n=i+15
        u.pad.touch((n%100<50?Key.right:Key.left)|(n%60<17?Key.jump:0)|(n%85<14?Key.attack:0)|(n%80===0?Key.art:0))
        const counters={}
        const start=performance.now()
        capture=counters
        a.advance(1/60,false)
        const mid=performance.now()
        a.draw()
        const end=performance.now()
        capture=null
        if(i>=0){
          const stat={update:[mid-start],draw:[end-mid],total:[end-start],frame:[now-last],...counters}
          const costs={}
          for(const k in stat)costs[k]=[+stat[k].reduce((x,y)=>x+y,0).toFixed(2),stat[k].length]
          frames.push(costs)
        }
        last=now
        if(++i<length){requestAnimationFrame(tick);return}
        const table=[]
        for(const k of new Set(frames.flatMap(f=>Object.keys(f)))){
          const ms=frames.map(f=>f[k]?.[0]||0).sort((x,y)=>x-y)
          const avg=+(ms.reduce((a,b)=>a+b,0)/length).toFixed(3)
          const count=+(frames.reduce((a,b)=>a+(b[k]?.[1]||0),0)/length).toFixed(2)
          table.push([k,avg,ms[Math.floor(length*.5)],ms[Math.floor(length*.95)],ms[length-1],count])
        }
        table.sort((a,b)=>b[1]-a[1])
        resolve({table,frames})
      }
      window.capture=null
      requestAnimationFrame(tick)
    }),[id,length,Number(process.env.INK||0),Number(process.env.BASE||0)])
    console.log(id,info.table.filter(x=>x[1]>.15).map(row=>row.slice(0,3).join(' ')).join(' / '))
    report[id]=info
    fs.mkdirSync(root,{recursive:true})
    fs.writeFileSync(root+file+'.json',JSON.stringify(report))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
