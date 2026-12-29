// In a dev bundle compare the same input over one live frame per RAF. The
// simulation advances an identical two ticks on every frame in every case.
// No profiler options or game mutation helpers are in the released HTML.
const {chromium}=require('playwright'),fs=require('node:fs')
const len=Number(process.env.LEN||90)
const width=Number(process.env.WIDTH||1280)
const variant=(process.env.PASSES||'all,noHUD,noEnemies,noWorld,noFX,noTiles,renderOnly,all').split(',')
const out='test-results/bench'
let code=fs.readFileSync('game/index.html','utf8')
if(!code.includes('function paintLevel('))throw Error('Run development build')
const each={
  hud:['noHUD'],heroBar:['noHero','noGauges'],bossBar:['noBoss','noGauges'],
  enemies:['noEnemies','noActors'],avatar:['noHero','noActors'],
  renewal:['noFX'],particles:['noFX'],castArea:['noFX'],weather:['noFX'],
  backdropLayer:['noTiles'],structure:['noTiles'],glow:['noGlow'],sprite:['noSprites']
}
for(const [k,list] of Object.entries(each)){
  const re=new RegExp('  function '+k+'\\([^)]*\\) \\{')
  if(re.test(code))code=code.replace(re,v=>v+'if('+JSON.stringify(list)+'.includes(window.skipDraw))return;')
}
code=code.replace(/  function paintLevel\([^\n]*\{/,v=>v+'if(window.skipDraw==="noWorld")return {cx:g.camera.x,cy:g.camera.y};if(window.testScale)density=window.testScale;')
if(process.env.SINGLE){
  code=code.replace(/offset = paintLevel\(ui.world, ui.game, density, [^\n]+;/,'offset=paintLevel(c,ui.game,ui.sz);')
    .replace('if(window.testScale)density=window.testScale;', '')
  if(process.env.OPAQUE)code=code.replace('this.view = this.canvas.getContext("2d");','this.view = this.canvas.getContext("2d",{alpha:false});')
}
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required',...(process.env.ARGS||'').split(' ').filter(Boolean)]})
 try{
  const page=await browser.newPage({viewport:{width,height:9*width/16}})
  page.on('pageerror',e=>{throw e})
  await page.route('http://127.0.0.1:3000/',r=>r.fulfill({status:200,body:code,contentType:'text/html; charset=utf-8'}))
  if(process.env.CPU||process.env.ASYNC)await page.addInitScript(([cpu,as])=>{
    const orig=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(t,opts){
      if(t==='2d'&&(this.id==='level'||this.id==='ink'))opts={...opts,willReadFrequently:cpu,desynchronized:as}
      return orig.call(this,t,opts)
    }
  },[!!process.env.CPU,!!process.env.ASYNC])
  await page.goto('http://127.0.0.1:3000/')
  await page.waitForFunction(()=>window.__dv?.app,null,{timeout:120000})
  await page.evaluate(id=>{
    const {app:a,world}=__dv,u=a.ui
    a.manual=true
    const s=__dv.fresh()
    Object.assign(s.flags,{opened:true,wing:true,drift:true,thread:true,chime:true,plunge:true,carp:true,trace:true,restored:true})
    s.charms=['familiar','moon'];s.level=7
    u.start(s)
    window.setup=()=>{
      const g=u.g,p=g.p,b=world[id]
      u.clear('play')
      if(b.boss){delete s.flags[b.boss];s.seen['boss.'+b.boss]=true}
      g.enter(id,b.boss?152:214,b.h-48);g.restore();p.inv=999
      u.pad.reset();a.lastId=''
      a.accumulator=0
      a.draw()
      for(let i=0;i<30;i++)a.advance(1/60,i%3===0)
    }
    setup()
  },process.argv[3]||'heart')
  if(process.env.INK)await page.evaluate(n=>{
    const ui=__dv.app.ui
    ui.nativeSize=ui.sz=n
    ui.canvas.width=480*n;ui.canvas.height=270*n
    ui.view.setTransform(n,0,0,n,0,0)
  },Number(process.env.INK))
  if(process.env.SINGLE)await page.addStyleTag({content:'#level{display:none}'})
  if(process.env.LAYER)await page.addStyleTag({content:'#level,#ink{will-change:transform;transform:translateZ(0)}'})
  await page.waitForTimeout(500)
  let result=[]
  for(const key of variant){
    const info=await page.evaluate(([key,len])=>new Promise(resolve=>{
      const {app,Key}=__dv
      setup()
      const phases=key.split(':')
      window.skipDraw=phases[0]
      window.testScale=+phases[1]||3
      if(+phases[2]&&+phases[2]!==app.ui.sz){
        const u=app.ui,n=+phases[2]
        u.nativeSize=u.sz=n;u.canvas.width=480*n;u.canvas.height=270*n;u.view.setTransform(n,0,0,n,0,0)
      }
      if(app.scenery)app.scenery.density=()=>window.testScale
      let n=-12,last=0,frames=[],u=app.ui
      const one=now=>{
        const delta=now-last
        last=now
        const i=n+12
        const bits=(i%100<50?Key.right:Key.left)|(i%60<17?Key.jump:0)|(i%85<14?Key.attack:0)|(i%80===0?Key.art:0)
        u.pad.touch(bits)
        const t=performance.now()
        if(skipDraw!=='renderOnly')app.advance(1/60,false)
        const t2=performance.now()
        if(skipDraw!=='noRender')app.draw()
        const t3=performance.now()
        if(n>=0)frames.push([delta,t2-t,t3-t2,u.g.fx.length])
        if(++n<len){requestAnimationFrame(one);return}
        const stats=list=>{
          list.sort((a,b)=>a-b)
          const q=p=>+list[Math.floor((len-1)*p)].toFixed(1)
          return [+(list.reduce((a,b)=>a+b,0)/len).toFixed(2),q(.5),q(.95),q(1)]
        }
        const table=[0,1,2,3].map(k=>stats(frames.map(x=>x[k])))
        resolve({key,stage:u.top.view,w:u.world.canvas.width,fps:+(1000/table[0][0]).toFixed(1),miss:frames.filter(x=>x[0]>20).length,table})
      }
      requestAnimationFrame(one)
    }),[key,len])
    result.push(info)
    console.log(key,info.w,info.fps,info.miss,info.table.map(a=>a.join('/')).join(' '))
  }
  fs.writeFileSync(out+'/'+(process.argv[2]||'split')+'.json',JSON.stringify(result,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
