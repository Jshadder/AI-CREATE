// Generate the embedded development build with
// node tools/build.mjs --dev --embed. Hold back all full late paintings,
// enter a room with a print, then scroll every illustration past the LRU.
const {chromium}=require('playwright')
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict')
const source=fs.readFileSync(process.argv[2]||'dist/Drowned-Vespers.html')
const offset=source.indexOf('<script type="image/webp" id="bg/abyss.webp">')
assert(offset>0)
let release
const server=http.createServer((q,r)=>{
  if(q.url!=='/'){r.writeHead(404);r.end();return}
  r.setHeader('Content-Type','text/html;charset=utf-8')
  r.setHeader('Content-Length',source.length)
  r.write(source.subarray(0,offset))
  release=()=>r.end(source.subarray(offset))
})
async function main(){
 const dir='test-results/folio-check'+(process.env.FALLBACK?'-html':'')
 fs.mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
   args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
   const p=await browser.newPage({viewport:{width:1152,height:648}})
   p.setDefaultTimeout(90000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',m=>{if(m.type()==='warning'&&m.text().includes('unavailable'))errors.push(m.text())})
   const url='http://127.0.0.1:'+server.address().port+'/'
   p.on('request',r=>{if(![url,'blob:'+url,'data:'].some(s=>r.url().startsWith(s)))errors.push(r.url().slice(0,87))})
   if(process.env.FALLBACK)await p.addInitScript(()=>{window.OffscreenCanvas=undefined;window.createImageBitmap=undefined;window.Worker=undefined})
   await p.goto(url,{waitUntil:'commit'})
   await p.waitForFunction(()=>window.__dv?.app)
   await p.evaluate(()=>{
     const {app:a,fresh}=__dv
     a.manual=true
     const s=fresh()
     s.flags.opened=true;s.seen['boss.eclipse']=true;s.flags.eclipse=true
     s.current='heart';s.start={x:140,y:222}
     a.ui.start(s)
     a.ui.clear('play')
     a.g.enter('heart',140,222)
     a.g.newArea=a.g.roomTitle=0
     for(let i=0;i<70;i++)a.advance(1/60,false)
     a.draw()
   })
   const snap=name=>p.screenshot({path:dir+'/'+name+'.png'})
   await snap('proof')
   assert.ok(await p.evaluate(()=>document.readyState==='loading'&&__dv.libraryInfo().loading>0))
   release()
   await p.waitForLoadState('domcontentloaded')
   const ready=async()=>p.waitForFunction(()=>!__dv.libraryInfo().loading&&!__dv.libraryInfo().queue)
   const render=async r=>{
     await p.evaluate(r=>{
       const {app:a,world}=__dv
       a.prepare(world[r]);a.draw()
     },r)
     await ready()
     await p.waitForFunction(r=>!__dv.prepStats.supported||__dv.muralStatus().finished.includes(r),r)
     await p.evaluate(()=>__dv.app.draw())
   }
   await render('heart')
   await snap('full')
   const names=await p.evaluate(()=>window.__list.filter(f=>/^(bg|art)\//.test(f)).map(f=>f.split('/')[1].split('.')[0]))
   for(let i=0;i<names.length;i+=6){
     await p.evaluate(names=>{for(const n of names)__dv.anticipatePicture(n,true)},names.slice(i,i+6))
     await ready()
   }
   const before=await p.evaluate(()=>__dv.libraryInfo())
   for(const r of ['breakwater','mirror','parterre','atrium','heart','chamber','masts','quayside','customs','haven','heart']){
     await p.evaluate(id=>{
       const {app:a,world}=__dv
       if(world[id].boss)a.g.s.flags[world[id].boss]=true
       a.g.enter(id,140,222)
       a.g.newArea=a.g.roomTitle=0
       a.draw()
     },r)
     await render(r)
   }
   await snap('return')
   const result=await p.evaluate(()=>({library:__dv.libraryInfo(),worker:__dv.prepStats,history:__dv.muralStatus()}))
   console.log(JSON.stringify({before,...result},null,1))
   assert.ok(before.decoded>=60&&before.live<before.decoded/2)
   assert.ok(result.library.decoded>before.decoded)
   assert.ok(result.library.pixels<=12000000)
   assert.equal(result.library.misses,0)
   if(!process.env.FALLBACK)assert.ok(result.worker.murals>=9)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close()))
