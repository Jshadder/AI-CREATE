const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dest=path.resolve('test-results/front')
fs.mkdirSync(dest,{recursive:true})
const width=Number(process.env.WIDTH||1152)
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
const errors=[]
try {
 const page=await b.newPage({viewport:{width,height:9*width/16}})
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.type(),m.text().slice(0,250))})
 page.on('pageerror',m=>{errors.push(m.message);console.error(m.stack)})
 await page.goto(process.env.URL||'http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'})
 const ready=await page.waitForFunction(()=>window.__dv&&window.__dv.app,{timeout:10000}).catch(()=>false)
 if(!ready){
   console.log(await page.locator('#load').textContent())
   await page.screenshot({path:dest+'/load.png'});throw Error('Game unavailable')
 }
 await page.evaluate(()=>{let a=__dv.app;a.manual=true;window.a=a;window.u=a.ui;window.step=(n=1)=>{for(let i=0;i<n;i++)a.advance(1/60,i===n-1)};step(78)})
 async function snap(name,n=1){
   await page.evaluate(n=>step(n),n)
   const info=await page.evaluate(()=>[u.top.view,u.top.index,u.top.tab,u.game?.room.id,Math.round(u.game?.p.x),u.audio.current?.id,u.audio.ctx?.state])
   console.log(name,JSON.stringify(info))
   await page.screenshot({path:dest+'/'+name+'.png'})
 }
 async function tap(code,n=2){
  await page.keyboard.down(code);await page.evaluate(n=>step(n),n);await page.keyboard.up(code);await page.evaluate(()=>step(1))
 }
 await snap('title')
 await tap('Enter');await snap('mode',20)
 await tap('Enter');await snap('intro',109)
 await tap('Enter');await snap('intro2',100)
 for(let j=0;j<6&&await page.evaluate(()=>u.top.view==='story');j++)await tap('Enter')
 await snap('dialogue',51)
 await tap('Enter');await tap('Escape');await snap('play',44)
 assert.equal(await page.evaluate(()=>u.top.view),'play')
 await tap('ArrowRight',64);await snap('first',3)
 await tap('Tab');await snap('map',11)
 await tap('Escape');await tap('Escape');await snap('pause')
 await tap('ArrowDown');await tap('Enter');await snap('inventory')
 await tap('Escape');await tap('Escape')
 await page.evaluate(()=>{
    let s=u.s
    Object.assign(s.flags,{opened:true,drift:true,wing:true,plunge:true,chime:true,thread:true})
    for(const r of __dv.rooms){
      if(r.boss)s.known[r.boss]=true
      for(let y=0;y<r.h/270;y++)for(let x=0;x<r.w/480;x++)s.map[(r.gridX+x)+','+(r.gridY+y)]=true
      s.seen[r.id]=true
      for(const o of r.objects)if(o.kind==='rest')s.flags[o.id]=true
    }
    s.coins=777;s.level=8;s.ore=11;s.charms=['chart','thorn'];s.inventory.push('chart','thorn','sabre','glass','dirge','coral','hymn','petal')
    s.records=['arrival','levy','mirror','salt','garden','book','score','west','names'];s.names=2;s.scales=2;s.verses=2;s.sigils=2;s.kills=77
    u.g.enter('atrium',198,762)
    u.g.restore()
    window.show=(v,props)=>{u.clear('play');u.push(v,props);a.draw()}
  })
 const jobs={
  mapfull:['map',{x:10,y:6}],warp:['travel'],quest:['journal'],note:['journal',{tab:1,index:2}],report:['journal',{tab:2}],codex:['codex',{tab:1,index:2}],manual:['manual',{tab:1}],equip:['inventory',{tab:2,index:1}],power:['inventory',{tab:3,index:3}],shop:['shop'],forge:['shop',{tab:1}],get:['get',{key:'drift'}],credit:['credits',{key:'duet'}],end:['final',{key:'bellChoice'}],death:['death'],options:['settings'],bind:['bind',{tab:1}],confirm:['confirm',{key:'还是回去？',then:'稍后仍然可以从灯台再次启程。'}],music:['music',{index:3}],system:['system']
 }
 if(process.env.QUICK!=='1'){
 for(let [name,q] of Object.entries(jobs)){
   await page.evaluate(q=>show(...q),q);await snap(name,37)
 }
 }
 await page.evaluate(()=>{
    u.clear('play');u.g.enter('customs',143,222);u.s.seen['boss.warden']=false
 });await snap('bossdialogue',85);await tap('Escape');await snap('boss',68)
 await page.evaluate(()=>{u.g.enter('heart',113,222);u.s.seen['boss.eclipse']=true;u.g.restore()})
 await snap('eclipse',151)
 await page.evaluate(()=>u.leave());await snap('title2',35)
 await tap('ArrowDown');await tap('ArrowDown');await tap('Enter');await snap('slots')
 await tap('Enter');await snap('file')
 assert.equal(errors.length,0)
 console.log(await page.evaluate(()=>[u.audio.memory.size,u.audio.errors.size,document.fonts.check('10px Vesper'),__dv.prepStats]))
}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

