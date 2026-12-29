// Raster microbench. No frame pacing claims. It intentionally paints into a
// software canvas with one-pixel readback, isolating layers from window
// composition, transport, simulation, background workers and vsync.
const {chromium}=require('playwright')
const fs=require('node:fs')
const cfg={count:Number(process.env.COUNT||16),rounds:Number(process.env.ROUNDS||3)}
const densities=(process.env.DENSITY||'3,2,1').split(',').map(Number)
const rooms=process.argv.slice(3)
let code=fs.readFileSync('game/index.html','utf8')
for(const k of ['backdropLayer','paintVignette','drawShade','structure','weather','doors','objects','nearLayer','enemies','avatar','liveSurfaces']){
  let re=new RegExp('  function '+k+'\\([^)]*\\) \\{')
  if(re.test(code))code=code.replace(re,v=>v+'if(window.skipPaint?.has("'+k+'"))return;')
}
if(!code.includes('function paintLevel('))throw Error('Run a development build first')
code=code.replace('c.drawImage(a.ground,','if(!window.skipPaint?.has("ground")) c.drawImage(a.ground,').replace('function paintLevel(', 'window._brush=paintLevel;window._hud=hud;function paintLevel(')
const targets=process.env.PASSES?.split(',')||['world','no-ground','no-structure','no-backdropLayer','no-paintVignette','no-enemies-objects-avatar','no-weather','notiles','overlay','clear']
const out='test-results/bench'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
  const result={}
  try{
    const page=await browser.newPage({viewport:{width:1440,height:810}})
    page.on('pageerror',e=>{throw e})
    await page.route('http://127.0.0.1:3000/',r=>r.fulfill({status:200,body:code,contentType:'text/html; charset=utf-8'}))
    await page.goto('http://127.0.0.1:3000/')
    await page.waitForFunction(()=>window.__dv,null,{timeout:120000})
    await page.evaluate(()=>{
      const a=__dv.app
      a.manual=true
      const s=__dv.fresh()
      for(const r of __dv.rooms)if(r.boss)s.seen['boss.'+r.boss]=true
      Object.assign(s.flags,{drift:true,chime:true,wing:true,thread:true,opened:true,trace:true})
      a.ui.start(s)
      window.live=a
    })
    for(const id of rooms.length?rooms:['breakwater','heart']){
      result[id]={}
      for(const density of densities){
        const d=await page.evaluate(({targets,id,cfg,density})=>{
          const ui=live.ui,g=ui.g
          ui.clear('play')
          const info=__dv.world[id]
          g.enter(id,info.boss?142:200,info.h-48)
          g.restore();g.p.inv=999
          for(let i=0;i<40;i++)live.advance(.016666,false)
          const c=document.createElement('canvas').getContext('2d',{alpha:false,willReadFrequently:true})
          const d=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
          d.canvas.width=480*ui.sz;d.canvas.height=270*ui.sz
          ui.view=d
          const rec=Object.fromEntries(targets.map(k=>[k,[]]))
          function measure(key,frames){
            window.skipPaint=new Set(key==='notiles'?['backdropLayer','structure','ground','paintVignette']:key.split('-').slice(1))
            const world=key!=='overlay'&&key!=='clear'
            const start=performance.now()
            for(let i=0;i<frames;i++){
              g.animTime=1+i/60;ui.t=1+i/60
              if(world)_brush(c,g,density)
              else{
                d.setTransform(ui.sz,0,0,ui.sz,0,0)
                d.clearRect(0,0,480,270)
                if(key==='overlay'){
                  ui.clearActions();d.save();_hud(ui,0,0);d.restore()
                }
              }
              ;(world?c:d).getImageData(2,2,1,1)
            }
            return (performance.now()-start)/frames
          }
          measure('world',8)
          if(targets.includes('overlay'))measure('overlay',3)
          for(let i=0;i<cfg.rounds;i++){
            const keys=i%2?targets.slice().reverse():targets
            for(const key of keys)rec[key].push(measure(key,cfg.count))
          }
          window.skipPaint=undefined
          return rec
        },{targets,id,cfg,density})
        result[id][density]=d
        console.log(id,density,targets.map(k=>k+' '+Math.min(...d[k]).toFixed(2)).join(' | '))
      }
    }
    fs.writeFileSync(out+'/'+(process.argv[2]||'raster')+'.json',JSON.stringify(result,null,2))
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
