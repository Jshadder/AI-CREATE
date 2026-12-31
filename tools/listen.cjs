// Listen using the same WebAudio decoder, bus and music-room controls as a player.
// Checks on the decoded signal catch silent tracks and loops past the end.
const {chromium}=require('playwright')
const {install,steps}=require('./pad.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const dir='test-results/music'
fs.mkdirSync(dir,{recursive:true})
const url=process.env.URL||'http://127.0.0.1:3000/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
   const p=await b.newPage({viewport:{width:960,height:540}})
   p.setDefaultTimeout(120000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(install)
   await p.goto(url)
   await p.waitForFunction(()=>!!window.__dv)
   await p.evaluate(steps)
   const expected=Object.keys((await import('../src/audio.ts')).score)
   const report=await p.evaluate(async expected=>{
     const {ui}=__dv.app,a=ui.audio,{tap,moveTo,ok,screen,update}=checks
     const wait=t=>new Promise(r=>setTimeout(r,t))
     const next=async()=>{
       for(let j=0;j<8;j++)update(0,1/40)
       for(let i=0;i<2000;i++){
         if(a.current&&a.current.id===a.desired&&a.available&&!a.cue&&a.current.listening===(ui.top.view==='music'))return a.current
         await wait(20)
         update(0,1/60)
       }
       ok(false,'could not start '+a.desired+' '+[...a.errors]+' '+[a.available,a.pending,a.current?.id,a.current?.listening,a.cue?.id,a.started,a.ctx?.state])
     }
     update(0)
     moveTo(2);tap(0)
     ok(ui.top.view==='music','music room')
     const tracks=[],count=ui.listCount
     for(let j=0;j<count;j++){
       moveTo(j)
       let c=await next()
       let source=c.source,b=source.buffer
       const id=c.id
       ok(b.duration>60&&b.numberOfChannels===2&&source.loop&&source.loopEnd<b.duration&&source.loopEnd-source.loopStart>40,'loop '+id)
       ok(a.memory.size<=3,'too many retained songs')
       const x=b.getChannelData(0),y=b.getChannelData(1)
       let peak=0,s=0,stereo=0
       for(let i=0;i<b.length;i+=7){
         s+=x[i]*x[i]+y[i]*y[i]
         peak=Math.max(peak,Math.abs(x[i]),Math.abs(y[i]))
         stereo+=Math.abs(x[i]-y[i])
       }
       const rms=Math.sqrt(s*7/(b.length*2))
       const a0=Math.round(source.loopStart*b.sampleRate),b0=Math.round(source.loopEnd*b.sampleRate)
       const seam=Math.max(Math.abs(x[b0-1]-x[a0]),Math.abs(y[b0-1]-y[a0]))
       const slope=Math.max(Math.abs((x[b0-1]-x[a0])-(x[a0-1]-x[a0])),Math.abs((y[b0-1]-y[a0])-(y[a0-1]-y[a0])))
       ok(slope<.002,'differential discontinuity '+id+' '+slope)
       ok(rms>.009&&peak>.12&&peak<1.05&&stereo*7/b.length>.001,'signal '+id)
       tracks.push({id,duration:b.duration,a:source.loopStart,b:source.loopEnd,rms,peak,seam,slope,sampleRate:b.sampleRate})
       await wait(100)
       const then=a.elapsed()
       ok(then>0,'started '+id)
       if(j===3||j===count-1)screen(id)
       tap(0);ok(ui.top.full&&a.paused&&!a.current,'pause '+id)
       const offset=a.desk.get(id),gameAt=a.position.get(id)
       ok(Number.isFinite(offset)&&offset>0,'remember listening position '+id)
       await wait(32)
       ok(a.desk.get(id)===offset&&a.position.get(id)===gameAt,'held playhead')
       tap(0);c=await next()
       ok(c.offset===offset&&c.id===id,'resume '+id)
       tap(3)
       await wait(12)
       c=await next()
       ok(c.offset===0&&c.id===id,'restart '+id)
       ok(a.position.get(id)===gameAt,'independent campaign head '+id)
     }
     ok(count===expected.length&&new Set(tracks.map(t=>t.id)).size===count&&tracks.every(t=>expected.includes(t.id)),'every piece in the score should occur once')
     for(let j=0;j<count+4;j++)tap(13)
     const c=await next()
     ok(c.id===tracks[3].id,'rapid skips and wrapping')
     const vol=ui.settings.music
     tap(14)
     ok(ui.settings.music<vol,'volume')
     tap(1)
     ok(ui.top.view==='title','leave')
     ok((await next()).id==='overture','title theme')
     ok(!a.errors.size,'decode errors')
     return {tracks,cache:[...a.memory.keys()],screens:Object.keys(checks.screens)}
   },expected)
   for(const k of report.screens){
      const data=await p.evaluate(k=>checks.screens[k],k)
      fs.writeFileSync(dir+'/'+k+'.png',Buffer.from(data.split(',')[1],'base64'))
   }
   assert.deepEqual(errors,[])
   fs.writeFileSync(dir+'/webaudio.json',JSON.stringify(report,null,2))
   console.table(report.tracks.map(t=>({name:t.id,start:t.a,end:t.b,duration:t.duration.toFixed(3),peak:t.peak.toFixed(4),rms:t.rms.toFixed(4),seam:t.seam.toFixed(4)})))
   console.log('PASS',report.tracks.length,'WebAudio decodes, loop regions, pause, resume, restart and rapid navigation')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

