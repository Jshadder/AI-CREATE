// Play a cycle through the production menu logic with a completed file as
// fixture. Verify that the main save, backup and other slots remain intact.
const {chromium}=require('playwright')
const {install,steps}=require('./pad.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const dir='test-results/matches'
const url=process.env.URL||'http://127.0.0.1:3000/'
const kit=Number(process.env.KIT||0)
const cycle=JSON.parse(fs.readFileSync('test-results/recital-normal.json'))[kit]
const save=JSON.parse(fs.readFileSync('test-results/all.json')).result
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 const p=await b.newPage({viewport:{width:960,height:540}})
   p.setDefaultTimeout(120000)
 try{
   const errors=[]
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   await p.addInitScript(install)
   await p.goto(url)
   const refresh=async()=>{
     await p.waitForFunction(()=>window.__dv)
     await p.evaluate(steps)
   }
   await refresh()
   const seed=await p.evaluate(s=>{
     const ui=__dv.app.ui
     ui.book.save(s);ui.book.save(s)
     return ui.book.get(0)
   },save)
   await p.reload()
   await refresh()
   const out=await p.evaluate(async ({stages,run})=>{
     const {app}=__dv,ui=app.ui
     const {tap,ok,read,update,screen,moveTo,tab}=checks
     const local=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>k.includes('slot')||k.includes('backup')).sort(([a],[b])=>a.localeCompare(b)))
     const before=local()
     update(0,1)
     for(let i=0;i<30;i++)update(0,1/30)
     moveTo(3);screen('title');tap(0)
     ok(ui.top.view==='recital','title to trial')
     moveTo(6);screen('solo')
     tap(3);ok(ui.top.y===1,'cycle difficulty')
     tap(3);tap(3)
     tap(0);ok(ui.playing&&ui.g.target==='prima','practice single')
     for(let j=0;j<89;j++)update(0)
     tap(9);ok(ui.top.view==='interval','pause');screen('interval')
     moveTo(1);tap(0);moveTo(0);tap(0)
     ok(ui.playing&&ui.g.ticks===0,'restart')
     for(let i=0;i<50000&&ui.playing;i++)update(0,1/120,i%110===0)
     ok(ui.top.view==='recap'&&!ui.g.outcome.won,'practice death')
     screen('fail');tap(1)
     ok(!ui.game&&ui.top.view==='recital','back to selection')
     tab(1);moveTo(4)
     for(let i=0;i<run.kit;i++)tap(15)
     screen('cycle');tap(0)
     const played=[]
     for(const [j,stage] of stages.entries()){
       ok(ui.playing&&ui.g.target===stage.k,'begin '+stage.k)
       ok(ui.g.p.hp===stage.hp,'carried HP')
       let step=0
       for(const op of stage.ops){
         const mask=read(op.k)
         for(let i=0;i<op.n;i++){
           if(!ui.playing)break
           update(mask,1/120,step%63===0)
           if(j===2&&step===376)screen('fight')
           step++
         }
       }
       ok(ui.top.view==='recap','end '+stage.k)
       const final=ui.g.outcome
       ok(final.won&&JSON.stringify(final)===JSON.stringify(stage.marks),'result '+stage.k)
       played.push(final)
       if(j===0)screen('rest')
       if(j===stages.length-1)screen('victory')
       if(j!==stages.length-1)tap(0)
       await new Promise(r=>setTimeout(r,9))
     }
     const key=ui.g.run.key,total=ui.g.run.total
     tap(1);screen('record')
     tap(1)
     ok(ui.top.view==='title','return to title')
     ok(local()===before,'slot or backup modified')
     ok(ui.audio.errors.size===0,'audio errors')
     return {played,total,key,screens:Object.keys(checks.screens)}
   },cycle)
   for(const key of out.screens){
     const res=await p.evaluate(key=>checks.screens[key],key)
     fs.writeFileSync(dir+'/'+key+'.png',Buffer.from(res.split(',')[1],'base64'))
   }
   await p.reload()
   await refresh()
   const r=await p.evaluate(name=>({save:__dv.app.ui.book.get(0),mark:__dv.app.ui.book.read('recital.'+name)}),out.key)
   assert.equal(r.mark.wins,1)
   assert.equal(r.mark.time,out.total.ticks)
   assert.deepEqual(r.save,seed)
   assert.equal(errors.length,0)
   console.log('PASS',out.played.length,'matches',r.mark,'after reload. Slots and backup preserved')
   fs.writeFileSync(dir+'/report.json',JSON.stringify(out,null,2))
 }catch(e){
   console.error(e)
   await p.evaluate(()=>__dv.app.draw())
   await p.screenshot({path:dir+'/error.png'})
   process.exitCode=1
 }finally{await b.close()}
})()
