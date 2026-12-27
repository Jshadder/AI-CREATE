// Compare time to first usable menu, independently of DOMContentLoaded.
// This host sends only the self-contained file, as it would be downloaded.
const {chromium}=require('playwright')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const files=process.argv.slice(2)
if(!files.length)files.push('dist/Drowned-Vespers.html')
const blobs=files.map(f=>fs.readFileSync(f))
const server=http.createServer((q,r)=>{
 const n=Number(q.url.slice(1))
 if(!blobs[n]){r.writeHead(404);r.end();return}
 r.setHeader('Content-Type','text/html; charset=utf-8')
 r.setHeader('Cache-Control','no-store')
 r.end(blobs[n])
})
server.listen(0,'127.0.0.1',async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
  for(let i=0;i<Number(process.env.TRIES||1);i++)for(let j=0;j<files.length;j++){
   const page=await browser.newPage({viewport:{width:1280,height:720}})
   page.on('pageerror',e=>console.error(e.message?.slice(0,150)))
   await page.addInitScript(()=>{
     const at=()=>Math.round(performance.now())
     const marks=window.bootTimes={streaming:false}
     const observe=new MutationObserver(()=>{
       const t=document.getElementById('start')
       if(t&&!marks.splash)marks.splash=at()
       if(t?.hidden&&!marks.menu)marks.menu=at()
       if(document.documentElement.dataset.loaded){marks.world=at();observe.disconnect()}
     })
     observe.observe(document,{subtree:true,attributes:true,attributeFilter:['hidden','data-loaded'],childList:true})
     const decode=HTMLImageElement.prototype.decode
     HTMLImageElement.prototype.decode=function(...args){
       if(!marks.first)marks.first=at()
       return decode.apply(this,args).then(v=>{marks.images=at();return v})
     }
     addEventListener('DOMContentLoaded',()=>marks.dom=at())
     addEventListener('vespers:cue',()=>{if(document.currentScript?.previousElementSibling?.type==='image/webp'||window.__res?.['sprite/atlas.webp'])marks.streaming=true})
   })
   await page.goto('http://127.0.0.1:'+server.address().port+'/'+j,{timeout:65000,waitUntil:'commit'})
   await page.waitForFunction(()=>bootTimes.menu&&bootTimes.dom&&(!window.bootTimes.streaming||bootTimes.world),null,{timeout:60000})
   const m=await page.evaluate(()=>({...bootTimes,received:Math.round(performance.getEntriesByType('navigation')[0].responseEnd),paint:Math.round(performance.getEntriesByType('paint')[0]?.startTime||0),heap:Math.round(performance.memory?.usedJSHeapSize/1e6)}))
   console.log(path.basename(files[j]),JSON.stringify(m))
   await page.close()
  }
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close();server.close()}
})

