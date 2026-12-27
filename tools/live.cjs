// Full-rate viewing of recorded time. Programmatic Gamepad readings every
// 1/120 s. RAF paints one frame per two reads. No sleeps between rooms.
const {install,steps}=require('./pad.cjs')
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const url=process.env.URL||'http://127.0.0.1:3000/'
const file=process.argv[2]||'test-results/start.json'
const data=JSON.parse(fs.readFileSync(file,'utf8'))
const name=process.argv[3]||'live'
const width=Number(process.env.WIDTH||1280)
const dir='test-results/bench'
fs.mkdirSync(dir,{recursive:true})
function viewer(){
 let renders=0, tracks={},stats={},elapsed=0,previous
 const samples=[],notes=[]
 const work=window.review={}
 work.frame=async ({g,ui,app,frame,room,view,held,paint,ms})=>{
   if(!paint)return
   const now=await new Promise(resolve=>requestAnimationFrame(resolve))
   const dt=previous?now-previous:16.667
   previous=now
   renders++
   const v=g.travel?'door':g.fight?'duel':g.victory?'victory':'world'
   samples.push({n:renders,room,dt,ms,v})
   elapsed+=dt
   const id=ui.audio.current?.id
   if(id!==undefined&&!tracks[id])tracks[id]=(elapsed*.001).toFixed(2)+'s'
   if(!stats[room])stats[room]={at:frame,prep:{...__dv.prepStats}}
 }
 work.summary=()=>{
   const to=s=>Math.round(s*100)/100
   const summary=s=>{
      let t=s.reduce((a,v)=>a+v.dt,0)
      const q=(seq,i)=>to(seq.slice().sort((a,b)=>a-b)[Math.floor(seq.length*i)])
      if(!s.length)return null
      return {n:s.length,fps:to(s.length*1000/t),interval:[.5,.95,.99].map(p=>q(s.map(v=>v.dt),p)),late:s.filter(v=>v.dt>21).length,
        stalled:s.filter(v=>v.dt>34).length,work:[.5,.95,.99].map(p=>q(s.map(v=>v.ms),p))}
   }
   const by=fn=>Object.fromEntries([...new Set(samples.map(fn))].map(k=>[k,summary(samples.filter(s=>fn(s)===k))]))
   return {total:summary(samples),kinds:by(s=>s.v),rooms:by(s=>s.room),tracks,stats,prep:__dv.prepStats,
    peaks:samples.filter(s=>s.dt>34).sort((a,b)=>b.dt-a.dt).slice(0,15)}
 }
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
   const p=await b.newPage({viewport:{width,height:9*width/16}})
   const errors=[]
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   await p.addInitScript(install)
   await p.goto(url)
   await p.waitForFunction(()=>window.__dv)
   await p.evaluate(steps)
   if(process.env.LIGHT)await p.evaluate(()=>{__dv.app.ui.settings.light=true})
   await p.evaluate(viewer)
   const out=await p.evaluate(async trace=>{
     const result=await window.checks.replay(trace,2,false)
     return {result,details:window.review.summary()}
   },data)
   assert.equal(errors.length,0)
   console.log(out.details.total,out.details.kinds,out.details.tracks,out.details.prep)
   fs.writeFileSync(dir+'/'+name+'.json',JSON.stringify(out,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
