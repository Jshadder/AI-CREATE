// Cold-start pacing with simulated Gamepad API edges, on the live RAF.
// Never assign a Game, tap an internal action or advance the clock by hand.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {install}=require('./pad.cjs')
const uri=process.env.URL||'http://127.0.0.1:3000/'
const width=Number(process.env.WIDTH||1280),root='test-results/bench/'
const loops=Number(process.env.TRIES||3),len=Number(process.env.LEN||169)
const delay=Number(process.env.DELAY||0)
const id=process.argv[2]||'launch'
const envs=process.env.ENV?.split(',')||['quick','read']
let code=fs.readFileSync('game/index.html','utf8')
if(!code.includes('.__dv = {'))throw Error('A development build is required')
const trace=(process.env.TRACE||'').split(' ').filter(Boolean)
for(const k of trace){
 const re=new RegExp('  function '+k+'\\(([^\\n]*)\\) \\{')
 if(!re.test(code))continue
 code=code.replace(re,'  function '+k+'(...args){ const now=performance.now();try{return _start_'+k+'(...args)}finally{if(window.spent)spent["'+k+'"]=(spent["'+k+'"]||0)+performance.now()-now}}\n  function _start_'+k+'($1) {')
}
code=code.replace('this.advance(dt);','window.probe(this,now);this.advance(dt);window.stopwatch(this,now);')
function instrument([env,len,delay]){
 if(env==='fallback'){
   window.Worker=undefined
   window.OffscreenCanvas=undefined
   window.createImageBitmap=undefined
 }
 const ms=n=>Math.round(n*10)/10
 const samples=window.samples=[]
 const transfers=window.transfers=[]
 if(env.includes('trace')){
   const send=Worker.prototype.postMessage
   const copy=window.createImageBitmap
   Worker.prototype.postMessage=function(o,...args){
     const t=performance.now()
     try{return send.call(this,o,...args)}
     finally{transfers.push([o.kind,ms(t),ms(performance.now()-t)])}
   }
   window.createImageBitmap=function(o,...args){
     const t=performance.now()
     const p=copy.call(this,o,...args)
     const start=ms(performance.now()-t)
     p.then(v=>transfers.push([o.constructor.name,v.width,v.height,ms(t),start,ms(performance.now()-t)]))
     return p
   }
 }
 let count=0,last=-1,frames=0
 let age=0,previous='',start=0,pres=0,view='',entered=-1
 window.probe=(a,now)=>{
   start=performance.now()
   window.spent={}
   const u=a.ui
   view=u.top.view
   if(u.loaded&&!pres)pres=start
   if(previous!==view){age=0;previous=view}
   let press=0
   if(view==='play'&&!a.waiting){
     if(entered<0)entered=start
     if(u.pad.device==='pad'&&frames>6&&frames<85){
       press=1<<15
       if(frames>=14&&frames<29)press|=1
       if(frames>=38&&frames<42)press|=4
     }
     frames++
    }else if(env==='late'&&(!pres||start-pres<500)){
     age=0
   }else if(view==='story'&&env==='read'){
     if(pres&&start-pres>1500&&age%9===6)press=1<<9
   }else if(age%11===5&&start>=delay){
     if(view==='title'||view==='new')press=1
     if(view==='story')press=1<<9
   }
   age++
   sensor.set(press)
 }
 window.stopwatch=(a,now)=>{
   const end=performance.now(),u=a.ui
   if(frames>=len){window.done=true;return}
   const x={f:frames,v:view,t:ms(start),dt:last<0?0:ms(now-last),cpu:ms(end-start),lag:ms(start-now),
     wait:a.waiting,p:u.game?Math.floor(u.g.p.x):-1,poses:window.__dv?.prepStats.poses,sz:u.sz,
     spent:Object.fromEntries(Object.entries(spent).map(([k,v])=>[k,ms(v)]).filter(([k,v])=>v>.15))}
   samples.push(x)
   last=now
   if(++count>1650)window.done=true
 }
}
;(async()=>{
 fs.mkdirSync(root,{recursive:true})
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
  const data=[]
  for(let i=1;i<=loops;i++)for(const env of envs){
    const page=await browser.newPage({viewport:{width,height:width*9/16}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    if(env==='resume'||env==='late'){
      const {fresh}=require('../src/save.ts')
      const s=fresh()
      s.current='waylight'
      s.inventory.push('needle')
      s.weapon='needle'
      s.flags={opened:true,wing:true,thread:true,drift:true,wick:true}
      await page.addInitScript(s=>localStorage.setItem('vespers.cn.v1.slot0',JSON.stringify(s)),s)
    }
    await page.addInitScript(install)
    await page.addInitScript(instrument,[env,len,delay])
    await page.route(uri,r=>r.fulfill({status:200,contentType:'text/html;charset=utf-8',body:code}))
    await page.goto(uri)
    await page.waitForFunction(()=>!!window.done,null,{timeout:45000})
    const {samples,stats,pad,transfers,slot}=await page.evaluate(()=>({samples,transfers,slot:__dv.app.g.s.current,stats:__dv.prepStats,pad:__dv.app.ui.pad.device}))
    await page.close()
    const play=samples.filter(x=>x.f>0)
    const all=samples.filter(x=>x.v==='play'&&!x.wait)
    const group=arr=>{const l=arr.slice().sort((a,b)=>a-b);return [l[Math.floor(l.length*.95)],l[l.length-1]]}
    const worst=play.slice().sort((a,b)=>b.dt-a.dt)[0]
    const report={env,i,ready:samples.find(x=>x.poses!=null)?.t,start:all[0]?.t,
      spike:play.filter(x=>x.dt>=36).length,late:play.filter(x=>x.dt>=22).length,
      first:all[0]?.cpu,dt:group(play.map(x=>x.dt)),cpu:group(play.map(x=>x.cpu)),maxAt:worst?.f,
      moved:Math.max(...play.map(x=>x.p)),pad,slot}
    data.push({report,stats,errors,samples,transfers})
    console.log(JSON.stringify(report))
    fs.writeFileSync(root+id+'.json',JSON.stringify(data))
    assert.deepEqual(errors,[])
    assert.equal(pad,'pad')
    assert.ok(play.length>=len-1&&report.moved>154)
    if(env==='resume'||env==='late')assert.equal(slot,'waylight')
    if(env==='fallback')assert.equal(stats.supported,false)
    else assert.ok(stats.ready&&stats.async>0&&stats.poses>0)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
