// Standard Gamepad API acceptance and replay tests. No direct commands to the
// character, rooms, saves or menus are used in the recorded traversal.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve('test-results/pad')
fs.mkdirSync(dir,{recursive:true})
const file=process.argv[2]||'test-results/all.json'
const url=process.env.URL||'http://127.0.0.1:3000/'
const width=Number(process.env.WIDTH||960)
function install(){
 const sensor={active:true,count:0,rumble:0,id:'Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)'}
 const pad={index:0,connected:true,mapping:'standard',id:sensor.id,axes:[0,0,0,0],
  buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0})),timestamp:0,
  vibrationActuator:{type:'dual-rumble',playEffect(mode,obj){
     sensor.rumble++;sensor.last=[mode,obj];return Promise.resolve('complete')
  }}
 }
 sensor.pad=pad
 sensor.set=mask=>{
   pad.timestamp=++sensor.count
   for(let i=0;i<pad.buttons.length;i++){
     let b=pad.buttons[i]
     b.pressed=b.touched=!!(mask&(1<<i));b.value=+b.pressed
   }
 }
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[sensor.active?pad:null,null,null,null]})
 window.sensor=sensor
}
function steps(){
 const {app,Key,kindOf,storeItems}=window.__dv
 const ui=app.ui
 app.manual=true
 const sensor=window.sensor
 const raw=(...ix)=>ix.reduce((n,i)=>n|(1<<i),0)
 const physical=[[Key.left,14],[Key.right,15],[Key.up,12],[Key.down,13],[Key.jump,0],[Key.attack,2],[Key.dash,7],[Key.art,3],[Key.parry,5],[Key.heal,4],[Key.hook,6],[Key.use,11],[Key.trace,10]]
 const read=bits=>physical.reduce((v,[flag,k])=>bits&flag?v|1<<k:v,0)
 const log=[],visits=[], screens={},events={},snaps=[]
 let cur=-1,held=0,frame=0,draws=0,taps=0
 const status=()=>{
   const g=ui.game,p=g?.p,s=g?.s
   return 'op='+cur+' tick='+frame+' '+ui.top.view+':'+ui.top.tab+'/'+ui.top.index+' '+g?.room.id+' '+Math.round(p?.x)+','+Math.round(p?.y)+' hp'+p?.hp+' mp'+Math.round(p?.mp)+' '+p?.pose+' '+s?.coins+'c '+s?.weapon+' '+s?.charms.join(',')+' '+ui.message
 }
 const ok=(cond,why)=>{if(!cond)throw Error(why+' @ '+status()+'\n'+log.slice(-14).join('\n'))}
 const record=()=>{
    visits.push(ui.g.room.id)
    log.push('room '+status())
 }
 const view=()=>ui.top.view
 const screen=name=>{app.draw();const c=document.createElement('canvas')
    c.width=960;c.height=540
    const ink=c.getContext('2d')
    ink.imageSmoothingEnabled=false
    ink.drawImage(ui.world.canvas,0,0,c.width,c.height)
    ink.imageSmoothingEnabled=true
    ink.drawImage(ui.canvas,0,0,c.width,c.height)
    screens[name]=c.toDataURL()
 }
 function update(buttons,dt=1/120,paint=false){
    sensor.set(buttons)
    const old=view(),prev=ui.game?.room.id
    app.advance(dt,false)
    if(ui.game&&prev!==ui.g.room.id)record()
    if(old!==view()){
      events[view()]=(events[view()]||0)+1
      log.push(old+' -> '+status())
    }
    if(paint||!ui.inField&&ui.changed||!ui.playing&&view()!==old){app.draw();draws++}
 }
 function release(mask=0){
    update(mask,ui.playing?0:1/60)
 }
 function tap(i){
    taps++
    const b=1<<i
    if((sensor.pad.buttons[i]?.pressed))release(held&~b)
    update(held|b,ui.playing?1/120:1/60)
    release(held)
 }
 function moveTo(index){
   ok(index>=0&&index<ui.listCount,'item outside list '+index+' / '+ui.listCount)
   for(let j=0;ui.top.index!==index&&j<25;j++){
     const d=index-ui.top.index
     tap((d>0&&d<=ui.listCount/2||d< -ui.listCount/2)?13:12)
   }
   ok(ui.top.index===index,'cannot move to '+index)
 }
 function tab(index){
   for(let i=0;ui.top.tab!==index&&i<10;i++)tap(5)
   ok(ui.top.tab===index,'cannot reach tab '+index)
 }
 function begin(seed,mode){
    ok(view()==='title','boot')
    sensor.pad.axes[0]=.137;update(0)
    ok(ui.pad.axis===0&&ui.pad.device!=='pad','joystick drift')
    sensor.pad.axes[0]=0
    tap(0);ok(view()==='new','controller starts journey')
    moveTo(['story','normal','abyss'].indexOf(mode))
    // Supply the recorded random seed via the browser's entropy source for
    // this single press. Restore normal visual randomness immediately.
    const entropy=Math.random
    Math.random=()=>(seed+.25)/0xffffff
    try{tap(0)}finally{Math.random=entropy}
    ok(view()==='story'&&ui.s.seed===seed,'opening seed')
    tap(9)
    ok(ui.playing&&ui.s.mode===mode,'opening skip')
    ok(ui.pad.device==='pad','input profile')
 }
 function op(k){
   const [cmd,id]=k.split('.'),s=ui.s
   log.push('menu '+k+' '+status())
   if(cmd==='choice'){
     ok(view()==='final','expected a choice')
     const i=ui.g.finales(ui.top.key==='duetChoice').indexOf(id)
     moveTo(i);tap(0)
     if(id!=='ferry'){
       ok(view()==='story'&&ui.top.key===id,'wrong ending '+id)
       tap(9);ok(view()==='credits','missing credits')
       screen(id)
       tap(1)
     }
     ok(ui.playing,'should resume after choice')
   }else if(cmd==='buy'||cmd==='forge'){
     ok(view()==='shop','expected shop')
     tab(cmd==='buy'?0:1)
     const items=cmd==='buy'?storeItems.filter(x=>!x.gate||s.flags[x.gate]).map(x=>x.id):s.inventory.filter(k=>kindOf(k)==='weapon')
     const coins=s.coins
     moveTo(items.indexOf(id));tap(0)
     ok(s.coins<coins,'failed '+k)
   }else if(cmd==='equip'){
     if(view()==='shop')tap(1)
     ok(ui.playing,'equip from game')
     tap(9);ok(view()==='pause','pause for inventory')
     tap(3);ok(view()==='inventory','inventory shortcut')
     const t=kindOf(id),list=s.inventory.filter(k=>kindOf(k)===t)
     tab(['weapon','art','charm'].indexOf(t))
     const remove=s.charms.includes(id)
     moveTo(list.indexOf(id));tap(0)
     ok(s.weapon===id||s.art===id||s.charms.includes(id)!==remove,'wrong equipment '+id)
     tap(9);ok(ui.playing,'return from equipment')
   }else if(cmd==='warp'){
     ok(view()==='travel','expected warp menu')
     moveTo(ui.g.unlocked().findIndex(r=>r.id===id));tap(0)
     ok(ui.playing&&ui.g.travel?.destination===id,'warp destination '+id)
   }else ok(false,'unrecognized '+k)
 }
 function auto(next){
    for(let j=0;!ui.playing&&j<10;j++){
      let v=view()
      if(v==='dialogue'||v==='get'){tap(9);continue}
      if(v==='shop'&&!/^buy\.|^forge\./.test(next)){tap(1);continue}
      if(v==='travel'&&!/^warp\./.test(next)){tap(1);continue}
      if(v==='death')ok(false,'character defeated')
      if(v==='final'&&typeof next!=='string')return
      break
    }
 }
 async function replay({seed,mode,ops,route,result},stride,shots){
   const start=performance.now()
   begin(seed,mode)
   const fps=[],drawsMs=[]
   const track=window.review?.frame
   let blocked=0,lastRoom,seen=new Set(),fights={},lastFight=0
   for(cur=0;cur<ops.length;cur++){
     const k=ops[cur].k,n=ops[cur].n
     if(typeof k==='string'){
       held=0;release()
       op(k)
       continue
     }
     auto(k)
     held=read(k)
     sensor.pad.axes[2]=k&Key.swap?.97:0
     sensor.pad.axes[3]=k&Key.skill?-.97:0
     for(let i=0;i<n;i++){
        const g=ui.g
        if(!ui.inField){
          auto(ops[cur+1]?.k)
          if(!ui.inField){
            blocked++
            ok(['shop','travel','final'].includes(view()),'unexpected screen')
            continue
          }
        }
        frame++
        const room=g.room.id
        if(!seen.has(room)){
           seen.add(room)
           ok(route[visits.length-1]===room,'wrong room #'+visits.length+' expected '+route[visits.length-1])
        }
        const paint=stride&&frame%stride===0
        let before=paint?performance.now():0
        update(held,1/120,paint)
        if(paint)drawsMs.push(performance.now()-before)
        if(track)await track({g,ui,app,frame,room,view,held,paint,ms:paint?drawsMs.at(-1):0})
        if(shots&&g.lesson){
          if(!screens.practice&&g.shots.some(q=>!q.fromHero&&q.x-g.p.x<72))screen('practice')
          if(!screens.response&&g.lesson.drill==='together'&&g.rhythmEnd>g.time&&g.time>=g.rhythmOpen)screen('response')
          if(!screens.cadence&&g.s.duets===1&&g.swapTimer>.81)screen('cadence')
        }
        if(g.fight&&g.boss){
           const key=g.boss.kind
           fights[key]=(fights[key]||0)+1
           if(shots&&((g.boss.state==='wind'&&g.boss.time>.36&&g.boss.phase===1&&!screens[key])||(g.boss.phase===2&&g.boss.state==='attack'&&g.boss.time>.19&&!screens[key+'2']))){
             screen(key+(g.boss.phase===2?'2':''))
           }
        }
        if(g.dead||g.respawnTimer)ok(false,'unexpected damage or fall')
        if(!ui.playing)auto(ops[cur+1]?.k)
        if(frame%1901===0)await new Promise(resolve=>setTimeout(resolve,3))
     }
   }
   const s=ui.s
   for(const field of ['level','xp','coins','ore','health','soul','vials','shards','scales','names','verses','sigils','deaths','kills','parries','duets','reserve','tracking','bestChain','current','weapon','art','charms','rank','inventory','map','records','known','endings']){
     ok(JSON.stringify(s[field])===JSON.stringify(result[field]),'mismatch '+field+' '+JSON.stringify(s[field])+' vs '+JSON.stringify(result[field]))
   }
   for(const field of ['reedMatch','reedPerfect','safeHarbor','returnedSword','brassBit','silverBit','frontDoor','halfHour','cipher','mercyBeat'])ok(!!s.flags[field]===!!result.flags[field],'mismatch '+field)
   ok(route.join(',')===visits.join(','),'route mismatch')
   ok(sensor.rumble>0,'no vibration commands')
   ok(ui.audio.errors.size===0,'audio error')
   let stored=ui.book.get(0)
   ok(stored?.endings.length===s.endings.length&&stored?.current===s.current,'unsaved progress')
   tap(8);ok(view()==='map','open map')
   screen('map')
   tap(8);ok(ui.playing,'close map')
   tap(9);ok(view()==='pause','open pause')
   screen('pause')
   drawsMs.sort((a,b)=>a-b)
   return {
      status:status(),seed,frames:frame,skipped:blocked,menuTaps:taps,polls:sensor.count,rumble:sensor.rumble,draws,events,
      visits:visits.length,rooms:seen.size,cells:Object.keys(s.map).length,level:s.level,kills:s.kills,parries:s.parries,fights,endings:s.endings,
      png:Object.keys(screens),seconds:(performance.now()-start)/1000,drawQuantiles:[.5,.95,.99].map(q=>drawsMs[Math.floor(q*drawsMs.length)])
   }
 }
 window.checks={replay,read,update,release,tap,sensor,moveTo,tab,held,log,status,screens,screen,begin,ok}
}
async function main(){
 const trace=JSON.parse(fs.readFileSync(file,'utf8'))
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 const errors=[]
 try{
   const page=await b.newPage({viewport:{width,height:9*width/16}})
   page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
   page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,130))})
   await page.addInitScript(install)
   await page.goto(url)
   await page.waitForFunction(()=>window.__dv&&window.__dv.app,null,{timeout:110000})
   await page.evaluate(steps)
   try{
    const result=await page.evaluate(args=>checks.replay(...args),[trace,Number(process.env.STRIDE||93),!!process.env.SHOTS])
    console.log(JSON.stringify(result,null,2))
    fs.writeFileSync(dir+'/report.json',JSON.stringify(result,null,2))
    for(let key of result.png){
      const data=await page.evaluate(k=>checks.screens[k],key)
      fs.writeFileSync(dir+'/'+key+'.png',Buffer.from(data.split(',')[1],'base64'))
    }
    await page.reload()
    await page.waitForFunction(()=>window.__dv&&window.__dv.app,null,{timeout:110000})
    await page.evaluate(steps)
    const memories=save=>save.events.filter(k=>/^(study|glass|foil1)\//.test(k))
    const loaded=await page.evaluate(()=>{
       checks.tap(0)
       const ui=__dv.app.ui
       return {room:ui.game?.room.id,endings:ui.game?.s.endings,recording:ui.game?.s.events.filter(k=>/^(study|glass|foil1)\//.test(k)),arts:ui.game?.s.inventory.filter(k=>__dv.kindOf(k)==='art'),cells:Object.keys(ui.game?.s.map||{}).length,view:ui.top.view}
    })
    console.log('Reload',loaded)
    assert.equal(loaded.room,trace.result.current);assert.equal(loaded.view,'play')
    assert.deepEqual(loaded.endings,trace.result.endings)
    assert.deepEqual(loaded.recording,memories(trace.result))
    const {arts}=await import('../src/catalog.ts')
    assert.deepEqual(loaded.arts,trace.result.inventory.filter(k=>Object.hasOwn(arts,k)))
    assert.equal(errors.length,0)
   }catch(e){
    console.log(await page.evaluate(()=>checks.status()))
    await page.evaluate(()=>__dv.app.draw())
    await page.screenshot({path:dir+'/failure.png'})
    throw e
   }
 }finally{await b.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={install,steps}

