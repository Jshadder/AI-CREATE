// Separate time to decode MPEG audio from resampling, flushing and loop
// calibration on different device clocks. No headless capture is required.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
  const p=await browser.newPage()
  await p.route('http://127.0.0.1:3000/decoder',route=>route.fulfill({status:200,contentType:'text/html',body:'<title>Decoded audio</title>'}))
  await p.goto('http://127.0.0.1:3000/decoder')
  const rows=[]
  for(const id of process.argv.slice(2)){
    const result=await p.evaluate(async id=>{
      const bytes=await (await fetch('assets/snd/'+id+'.mp3')).arrayBuffer()
      const next=()=>new Promise(r=>requestAnimationFrame(r))
      const results=[]
      for(const hz of [0,48000,44100,48000]){
        const a=new AudioContext(hz?{sampleRate:hz}:{})
        let last=0,max=0,gap=0,since=performance.now(),active=true,n=0
        const loop=async()=>{
          while(active){
            const now=await next()
            if(last>0&&now-last>max){max=now-last;gap=performance.now()-since}
            last=now;n++
          }
        }
        const work=loop()
        const marks=[],record=how=>marks.push([how,+(performance.now()-since).toFixed(1)])
        const b=await a.decodeAudioData(bytes.slice(0))
        record('decoded')
        for(let k=0;k<2;k++){let ch=b.getChannelData(k);for(let i=0;i<490;i++)ch[ch.length-2000+i]=ch[200+i]}
        record('load')
        const src=a.createBufferSource();src.buffer=b;src.connect(a.destination)
        record('assign')
        src.start();record('start')
        await next();await next()
        active=false;await work
        results.push({id,hz:a.sampleRate,n,samples:b.length,total:b.duration,max:+max.toFixed(1),gap:+gap.toFixed(1),marks})
        src.stop()
        await a.close()
      }
      return results
    },id)
    for(const r of result)console.log(r.id,r.hz,r.n,r.samples,r.total.toFixed(4),r.max,r.gap,r.marks.map(x=>x[1]).join('/'))
    rows.push(...result)
  }
  assert.ok(rows.length)
  fs.writeFileSync('test-results/bench/mp3cost.json',JSON.stringify(rows))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
