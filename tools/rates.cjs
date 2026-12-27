// Exercise the actual App accumulator and Standard Gamepad sampler. The
// frame intervals here are artificial. This is not a throughput benchmark.
const fs=require('node:fs')
const {chromium}=require('playwright')
const {install,steps}=require('./pad.cjs')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
   const p=await b.newPage({viewport:{width:1280,height:720}})
   p.setDefaultTimeout(120000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(install)
   await p.goto(process.env.URL||'http://127.0.0.1:3000/')
   await p.waitForFunction(()=>window.__dv)
   await p.evaluate(steps)
   const results=await p.evaluate(()=>{
     const {app,fresh}=__dv
     const {ui}=app,{sensor,update,ok}=checks
     const out=[]
     for(const speed of [1,.75,.6]){
       for(const hz of [30,40,50,60,72,75,90,100,120,144,165,240]){
         const s=fresh();s.flags.opened=true;s.seed=58341
         ui.settings.slow=speed
         app.accumulator=0;ui.start(s)
         const g=app.g,dt=1/hz
         let top=g.p.y,seen=top,first=-1,sampled=0,swings=0,prior=null
         const tick=g.step.bind(g)
         g.step=(...args)=>{tick(...args);top=Math.min(top,g.p.y)}
         // Buttons arrive one video frame at a time, while simulation remains fixed-rate.
         for(let f=0;f<hz*3;f++){
           const input=f===1?1:f>1&&f<=hz?1:0
           const attack=f===hz*2?4:0
           sensor.set(input|attack)
           app.advance(dt,false)
           sampled+=app.steps
           if(g.p.vy<0&&first===-1)first=f
           seen=Math.min(seen,g.p.y)
           if(g.p.swing&&g.p.swing!==prior)swings++
           prior=g.p.swing
         }
         ok(swings===1,'lost a one-frame attack at '+hz+' Hz speed '+speed)
         ok(Math.abs(sampled-Math.round(360*speed))<=1,'clock at '+hz)
         ok(first>0&&(first-1)*1000/hz<=1000/(120*speed)+.1,'jump latency '+first+' '+hz)
         ok(g.p.grounded&&g.p.y===222&&top<147,'jump height '+top)
         // A tap shorter than a simulation step must survive to the next step.
         app.accumulator=0
         sensor.set(1);app.advance(1/1000,false)
         sensor.set(0);app.advance(1/1000,false)
         ok(!g.p.vy,'no early integration')
         app.advance(1/(120*speed),false)
         ok(g.p.vy<0,'substep jump preserved')
         out.push({hz,speed,top:+top.toFixed(3),seen:+seen.toFixed(3),steps:sampled,firstFrame:first,swings})
       }
     }
     return out
   })
   assert.equal(errors.length,0)
   assert.equal(results.length,36)
   console.log('Max distance from simulated apex in displayed frames',Math.max(...results.map(r=>r.seen-r.top)))
   assert.equal(new Set(results.map(r=>r.top)).size,1)
   assert(results.every(r=>r.seen-r.top<.26))
   fs.mkdirSync('test-results/bench',{recursive:true})
   fs.writeFileSync('test-results/bench/rates.json',JSON.stringify(results,null,2))
   console.log('PASS',results.length,'frame-sampling tests; apex',results[0].top,'steps',Array.from(new Set(results.map(r=>r.steps))))
 }catch(e){console.error(e);process.exitCode=1}
 finally{await b.close()}
})()

