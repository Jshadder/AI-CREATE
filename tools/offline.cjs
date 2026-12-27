const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),http=require('node:http')
const file=path.resolve(process.argv[2]||'dist/Drowned-Vespers.html')
const html=fs.readFileSync(file)
const fromDisk=process.env.FILE==='1'
const out=fromDisk?'test-results/local-file':'test-results/offline'
fs.mkdirSync(out,{recursive:true})
const server=http.createServer((req,res)=>{
 if(req.url!=='/'){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type','text/html;charset=utf-8');res.end(html)
})
server.listen(0,'127.0.0.1',async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  let extra=[],errors=[],localBlobs=0
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  page.on('pageerror',m=>errors.push(m.message.slice(0,200)))
  const url=fromDisk?require('node:url').pathToFileURL(file).href:'http://127.0.0.1:'+server.address().port+'/'
  page.on('request',q=>{if(q.url().startsWith('blob:'))localBlobs++
    else if(q.url()!==url&&!q.url().startsWith('data:'))extra.push(q.url().slice(0,100))})
  await page.addInitScript(()=>{
   const prototype=window.AudioBufferSourceNode?.prototype
   if(prototype){
    const go=prototype.start
    window.soundLengths=[]
    prototype.start=function(...args){window.soundLengths.push(this.buffer?.duration);return go.apply(this,args)}
   }
  })
  const t=Date.now()
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000})
  await page.waitForSelector('#start[hidden]',{state:'attached',timeout:120000})
  console.log('Ready in',Date.now()-t,'ms | extra requests',extra)
  await page.context().setOffline(true)
  await page.waitForFunction(()=>document.documentElement.dataset.loaded,null,{timeout:120000})
  await page.waitForTimeout(390)
  const snap=name=>page.screenshot({path:out+'/'+name+'.png'})
  await snap('title')
  async function tap(key){
    await page.keyboard.down(key);await page.waitForTimeout(75);await page.keyboard.up(key);await page.waitForTimeout(165)
  }
  await tap('Enter');await tap('Enter');await tap('Escape')
  await page.waitForTimeout(580);await snap('quay')
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(628)
  await page.keyboard.down('Space');await page.waitForTimeout(350);await page.keyboard.up('Space')
  await page.waitForTimeout(451)
  await page.keyboard.up('ArrowRight');await tap('j')
  await page.waitForTimeout(250)
  await snap('move')
  await tap('Tab');await snap('map')
  await tap('Escape');await tap('Escape');await snap('pause')
  const state=await page.evaluate(()=>{
   const save=JSON.parse(localStorage.getItem('vespers.cn.v1.slot0')||'null')
   return {dev:!!window.__dv,opened:save?.flags?.opened,room:save?.current,sec:save?.seconds,font:document.fonts.check('16px Vesper'),songs:window.soundLengths.filter(a=>a>15),clips:window.soundLengths.length}
  })
  console.log(state,'errors',errors,'embedded resources opened as blob URLs',localBlobs,'network outside artifact',extra)
  assert.equal(state.dev,false)
  assert(state.sec>.1&&state.opened)
  assert(state.font)
  assert(state.songs.length>=1&&state.clips>6)
  assert(!errors.length&&!extra.length)
  console.log('OK',file,crypto.createHash('sha256').update(html).digest('hex'))
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close();server.close()}
})

