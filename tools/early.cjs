// A player can skip the prologue with a real controller before the atlas
// has been read. Hold back the atlas, then deliver the rest of the HTML.
const {chromium}=require('playwright')
const {install}=require('./pad.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict'),http=require('node:http')
const source=fs.readFileSync(process.argv[2]||'dist/Drowned-Vespers.html')
const end=source.indexOf('<script type="image/webp" id="sprite/atlas.webp">')
assert(end>0)
let tail
const server=http.createServer((q,r)=>{
  if(q.url!=='/'){r.writeHead(404);r.end();return}
  r.setHeader('Content-Type','text/html;charset=utf-8')
  r.setHeader('Content-Length',source.length)
  r.write(source.subarray(0,end))
  tail=()=>r.end(source.subarray(end))
})
server.listen(0,'127.0.0.1',async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 const dest='test-results/loading'
 fs.mkdirSync(dest,{recursive:true})
 try{
   const p=await browser.newPage({viewport:{width:960,height:540}})
   const errors=[]
   const url='http://127.0.0.1:'+server.address().port+'/'
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(![url,'blob:'+url,'data:'].some(s=>r.url().startsWith(s)))errors.push(r.url().slice(0,87))})
   await p.addInitScript(install)
   await p.goto(url,{waitUntil:'commit'})
   const shot=name=>p.screenshot({path:dest+'/'+name+'.png',timeout:10000})
   const slot=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('vespers.cn.v1.slot0')||'null'))
   const tap=async key=>{
     await p.evaluate(key=>sensor.set(1<<key),key)
     await p.waitForTimeout(250)
     await p.evaluate(()=>sensor.set(0))
     await p.waitForTimeout(195)
   }
   await p.waitForFunction(()=>document.querySelector('#start')?.hidden)
   await p.waitForTimeout(405)
   await shot('menu')
   await tap(0)
   await shot('new')
   await tap(0)
   await shot('story')
   await tap(9)
   await shot('loading')
   const start=await slot()
   assert(start?.flags?.opened&&start.seconds===0)
   assert.equal(await p.evaluate(()=>document.readyState),'loading')
   tail()
   await p.waitForFunction(()=>document.documentElement.dataset.loaded,null,{timeout:120000})
   await p.waitForTimeout(830)
   await tap(15);await tap(9)
   const played=await slot()
   assert(played.seconds>0)
   await shot('pause')
   console.log('Successful early start with just',end,'of',source.length,'bytes. Input and saves:',start.seconds,played.seconds)
   assert.deepEqual(errors,[])
 }finally{await browser.close();server.close()}
})
