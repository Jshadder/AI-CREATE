// Start the ready-to-play build inside the extracted package. No debug hooks.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const {install}=require('./pad.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const cwd=path.resolve(process.argv[2]||'.')
const portable=fs.existsSync(path.join(cwd,'Drowned-Vespers.html'))&&!fs.existsSync(path.join(cwd,'game/index.html'))
const proc=spawn(process.env.PYTHON||'python3',['Play.py','--port','0','--no-browser'],{cwd,stdio:['ignore','pipe','inherit']})
const ready=new Promise((yes,no)=>{
  let line=''
  proc.stdout.on('data',chunk=>{
    line+=chunk.toString()
    const m=line.match(/http:\/\/127\.0\.0\.1:\d+\//)
    if(m)yes(m[0])
  })
  proc.on('error',no)
  proc.on('exit',code=>no(Error('Play.py exited '+code)))
})
;(async()=>{
 let b
 try{
   const url=await ready
   const own=url.slice(0,-1)
   for(const route of ['Play.py','index.html/../README.md','docs/ROUTES.md','./save.json','assets/missing.webp']){
     const r=await fetch(url+route)
     assert.equal(r.status,404,'launcher exposed '+route)
   }
   b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
   const p=await b.newPage({viewport:{width:1280,height:720}})
   p.setDefaultTimeout(120000)
   const errors=[],songs=[],outside=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('response',r=>{
     if(!r.ok()&&r.status()!==304)errors.push([r.status(),r.url().slice(0,90)])
     if(r.url().endsWith('.mp3'))songs.push(r.url().split('/').pop())
   })
   p.on('request',r=>{
     if(![own,'blob:'+own,'data:'].some(z=>r.url().startsWith(z)))outside.push(r.url().slice(0,90))
   })
   await p.addInitScript(install)
   await p.addInitScript(()=>{
     const play=AudioBufferSourceNode.prototype.start
     window.auditions=[]
     AudioBufferSourceNode.prototype.start=function(...args){
       if(this.buffer?.duration>15)window.auditions.push(this.buffer.duration)
       return play.apply(this,args)
     }
   })
   await p.goto(url,{waitUntil:'domcontentloaded'})
   const start=async()=>{await p.waitForSelector('#start[hidden]',{state:'attached',timeout:120000});await p.waitForFunction(()=>document.documentElement.dataset.loaded,null,{timeout:120000});await p.waitForTimeout(250)}
   await start()
   const tap=async (i,n=178)=>{
     await p.evaluate(i=>sensor.set(1<<i),i)
     await p.waitForTimeout(n)
     await p.evaluate(()=>sensor.set(0))
     await p.waitForTimeout(250)
   }
   await tap(0);await tap(0);await tap(9);await p.waitForTimeout(500)
   await tap(15,600);await tap(0,333);await tap(2)
   await tap(8);await tap(2)
   fs.mkdirSync('test-results/package',{recursive:true})
   await p.screenshot({path:'test-results/package/'+(portable?'portable':'section')+'.png'})
   await tap(1);await tap(1);await tap(9)
   const check=await p.evaluate(()=>{
     const slot=JSON.parse(localStorage.getItem('vespers.cn.v1.slot0'))
     return {secure:isSecureContext,dev:!!window.__dv,room:slot?.current,opened:slot?.flags?.opened,seconds:slot?.seconds,rumble:sensor.rumble,tracks:window.auditions}
   })
   console.log('Production game with a standard controller',check,songs)
   assert.equal(check.dev,false)
   assert(check.secure&&check.opened&&check.seconds>0)
   assert(check.tracks.length>0)
   if(portable)assert.deepEqual(songs,[])
   else assert(songs.includes('promise.mp3'))
   await p.reload();await start();await tap(0)
   await p.waitForTimeout(680);await tap(9)
   const later=await p.evaluate(()=>JSON.parse(localStorage.getItem('vespers.cn.v1.slot0'))?.seconds)
   assert(later>check.seconds)
   assert.deepEqual(outside,[]);assert.deepEqual(errors,[])
   console.log('PASS production launcher and controller; resumed seconds',later)
 }catch(e){console.error(e);process.exitCode=1}
 finally{if(b)await b.close();proc.kill()}
})()

