// Record real presentation intervals, the cost seen inside RAF and when
// each decoder completes. Each leg replays exactly two physics ticks per
// presented frame, on the same seed. Identical room names are not collapsed.
const {chromium}=require('playwright')
const fs=require('node:fs')
const width=Number(process.env.WIDTH||1280),length=Number(process.env.LEN||248)
const name=process.argv[2]||'pace'
const ids=process.argv.slice(3)
const rooms=ids.length?ids:['heart','mirror','mirror','glassSteps','breakwater','heart','mirror']
const root='test-results/bench'
const quality=process.env.QUALITY||'smooth'
const audio=process.env.SOUND||'live'
const lists=process.env.VARIANTS?.split(',')||['full']
;(async()=>{
 fs.mkdirSync(root,{recursive:true})
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
   args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
  const page=await browser.newPage({viewport:{width,height:9*width/16}})
  page.setDefaultTimeout(120000)
  page.on('pageerror',e=>{throw e})
  await page.addInitScript(()=>{
    const pending=[],ready=[],tasks=[]
    window.metrics={pending,ready,tasks}
    if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(l=>{
      for(const e of l.getEntries())tasks.push([e.startTime,e.duration])
    }).observe({type:'longtask',buffered:true})
    const proto=AudioContext.prototype,old=proto.decodeAudioData
    proto.decodeAudioData=async function(data,...args){
      const size=data.byteLength,now=performance.now()
      pending.push(size)
      try{
        return await old.call(this,data,...args)
      }finally{
        pending.splice(pending.indexOf(size),1)
        ready.push([size,now,performance.now()])
      }
    }
  })
  if(process.env.MICRO)await page.addInitScript(()=>{
    const hist=window.micro=[]
    const track=(obj,name)=>{
      const fn=obj[name]
      obj[name]=function(...args){
        const start=performance.now()
        const value=fn.apply(this,args)
        const ms=performance.now()-start
        if(ms>.03||this.length>150000||args[1]>150000)hist.push([name,+(ms.toFixed(2)),this.length,value?.length,args[0]?.length])
        return value
      }
    }
    track(BaseAudioContext.prototype,'createBuffer')
    track(AudioBuffer.prototype,'getChannelData')
    track(Float32Array.prototype,'set')
    track(Float32Array.prototype,'subarray')
  })
  const url=process.env.URL||'http://127.0.0.1:3000/'
  if(process.env.FILE){
    const html=fs.readFileSync(process.env.FILE,'utf8')
    await page.route(url,route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}))
  }
  await page.goto(url)
  await page.waitForFunction(()=>!!window.__dv?.app)
  await page.evaluate(([sound,quality])=>{
    const {app:a,world}=__dv,u=a.ui
    a.manual=true
    if(u.audio.decoder){
      const decoder=u.audio.decoder,original=decoder.decode.bind(decoder)
      decoder.decode=async (ctx,bytes,...extra)=>{
        const size=bytes.byteLength,now=performance.now()
        metrics.pending.push(size)
        try{return await original(ctx,bytes,...extra)}
        finally{
          metrics.pending.splice(metrics.pending.indexOf(size),1)
          metrics.ready.push([size,now,performance.now()])
        }
      }
    }
    const s=__dv.fresh()
    Object.assign(s.flags,{opened:true,wing:true,drift:true,thread:true,chime:true,plunge:true,carp:true,trace:true,restored:true})
    s.seed=14519
    s.charms=['familiar','moon'];s.level=7
    u.settings.quality=quality
    if(sound==='dry')u.settings.ambience=u.settings.music=0
    if(sound==='music')u.settings.ambience=u.settings.fx=0
    u.start(s)
    window.setup=id=>{
      const g=u.g,p=g.p,b=world[id]
      u.clear('play')
      if(b.boss){delete s.flags[b.boss];s.seen['boss.'+b.boss]=true}
      g.s.seed=14519
      g.enter(id,b.boss?152:214,b.h-48)
      g.restore();p.inv=999
      u.pad.reset();a.lastId='';a.accumulator=0
      a.draw()
    }
  },[audio,quality])
  if(audio!=='silent')await page.keyboard.press('k')
  const report=[]
  let probe
  if(process.env.TIMELINE){
    probe=await page.context().newCDPSession(page)
    const traces=[]
    probe.on('Tracing.dataCollected',({value})=>traces.push(...value))
    const done=new Promise(resolve=>probe.once('Tracing.tracingComplete',()=>resolve(traces)))
    await probe.send('Tracing.start',{categories:process.env.TIMELINE==='1'?'devtools.timeline,blink.user_timing,renderer.scheduler,v8,blink,cc,gpu':process.env.TIMELINE})
    probe.flush=async()=>{
      await probe.send('Tracing.end')
      await done
      const data=traces.filter(e=>e.ph==='X'&&e.dur>100||e.name==='thread_name'||e.name.startsWith('entry-'))
      fs.writeFileSync(root+'/'+name+'.trace.json',JSON.stringify(data))
    }
  }
  for(const k of rooms){
    await page.evaluate(r=>__dv.app.prepare(__dv.world[r]),k)
    await page.waitForFunction(r=>!__dv.prepStats.supported||__dv.muralStatus().finished.includes(r),k,{timeout:17000})
    for(const variant of lists){
      const info=await page.evaluate(([r,len,variant])=>new Promise(resolve=>{
        const {app:a,Key}=__dv,u=a.ui,m=metrics
        performance.mark('entry-'+r)
        const since=performance.now(),budget=a.scenery
        const before=m.ready.length
        const startPoses=__dv.prepStats.poses
        setup(r)
        const g=u.g
        let n=0,last,trace=[],voices=[],prior
        const toMs=()=>Math.round((performance.now()-since)*100)/100
        const first=toMs()
        const one=now=>{
          const delta=last?now-last:16.667
          last=now
          u.pad.touch((n%100<50?Key.right:Key.left)|(n%60<17?Key.jump:0)|(n%85<14?Key.attack:0)|(n%80===0?Key.art:0))
          const t=performance.now()
          a.advance(1/60,false)
          const t2=performance.now()
          if(variant!=='off')a.draw()
          const t3=performance.now()
          const song=u.audio.current
          if(song?.source!==prior){prior=song?.source;voices.push([toMs(),song?.id,song?.opening,song?.offset])}
          if(u.settings.quality==='auto')budget.measure(delta/1000,t3-t,u.playing&&!g.travel&&g.time>.63,u.nativeSize)
          trace.push([+delta.toFixed(2),+(t2-t).toFixed(2),+(t3-t2).toFixed(2),toMs(),+(t-now).toFixed(2),m.pending.length,g.fx.length,g.shots.length,u.sz,__dv.prepStats.poses-startPoses])
          if(++n<len){requestAnimationFrame(one);return}
          const group=v=>{
            if(!v.length)return []
            v.sort((x,y)=>x-y)
            const p=a=>Math.round(v[Math.floor((v.length-1)*a)]*10)/10
            return [v.length,+((v.reduce((a,b)=>a+b,0))/v.length).toFixed(1),p(.5),p(.95),p(.99),p(1)]
          }
          const enough=v=>group(v.map(x=>x[0]))
          const byDec=m.ready.slice(before).map(x=>[x[0],Math.round(x[1]-since),Math.round(x[2]-since)])
          const long=m.tasks.filter(x=>x[0]>=since).map(x=>[Math.round(x[0]-since),x[1]])
          const end=toMs(),all=enough(trace)
          const ix=(i)=>group(trace.map(x=>x[i]))
          resolve({id:r,voices,decoded:u.audio.decoder?.count||0,failed:u.audio.decoder?.failed||0,variant,first,all,fps:+(1000*len/end).toFixed(1),
            missed:trace.filter(x=>x[0]>20.7).length,stalled:trace.filter(x=>x[0]>36).length,
            pending:enough(trace.filter(x=>x[5])),rest:enough(trace.filter(x=>!x[5])),
            update:ix(1),draw:ix(2),latency:ix(4),decodes:byDec,long,trace})
        }
        requestAnimationFrame(one)
      }),[k,length,variant])
      console.log(k,variant,info.fps,'late',info.missed,info.stalled,'p95 upd/draw/RAF',info.update[3],info.draw[3],info.latency[3],'decode',info.pending[0]||0,info.pending[1]||0,info.rest[1]||0,'max',info.all[5],'long',info.long.length,'worker',info.decoded,info.failed)
      report.push(info)
      fs.writeFileSync(root+'/'+name+'.json',JSON.stringify({length,width,quality,audio,report}))
    }
  }
  if(process.env.MICRO)fs.writeFileSync(root+'/'+name+'.micro.json',JSON.stringify(await page.evaluate(()=>window.micro)))
  await probe?.flush()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
