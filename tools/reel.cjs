// Record frames from the standard controller route. Each output frame is a
// draw of the actual game after two physics steps. No hidden character input.
const {install,steps}=require('./pad.cjs')
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const url=process.env.URL||'http://127.0.0.1:3000/'
const data=JSON.parse(fs.readFileSync('test-results/all.json','utf8'))
const dir=process.env.FILM||'test-results/cinema'
const shotFile=process.env.LIST||'tools/clips.json'
const record=process.argv[2]==='record'
const list=record?JSON.parse(fs.readFileSync(shotFile,'utf8')):[]
const test=process.env.TEST_REEL==='1'
const step=Number(process.env.STEP||2)
const width=Number(process.env.WIDTH||1440)
if(record&&!test&&process.env.RESUME==='1'){
  for(const [i,item] of list.entries()){
    item.skip=0
    while(item.skip<item.count&&fs.existsSync(dir+'/'+i+'/'+String(item.skip).padStart(5,'0')+'.jpg'))item.skip++
  }
}
fs.mkdirSync(dir,{recursive:true})
function viewer({list,step,width,record,test}){
 let audio=[],beats=[],frames=[],cur=0,start=0,room0='',sounds=[],lastView='',l=0,lastFight=0,lastHp=0
 let cuts=list.map((a,i)=>({...a,i}))
 const {app}=__dv,ui=app.ui
 const work=window.review={audio,beats,frames}
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=width*9/16
 const ink=canvas.getContext('2d',{alpha:false})
 work.output=async(i,n)=>{
   if((test&&n!==Math.floor(cuts[i].count*.53))||n<(cuts[i].skip||0))return
   const w=canvas.width,h=canvas.height
   ink.imageSmoothingEnabled=false
   ink.drawImage(ui.world.canvas,0,0,w,h)
   ink.imageSmoothingEnabled=true
   ink.drawImage(ui.canvas,0,0,w,h)
   await window.receive(i,n,canvas.toDataURL('image/jpeg',.952))
 }
 // The audio pass later renders these sound events onto a constant-rate clock.
 ui.audio.suppress=true
 ui.audio.flush=events=>{if(events.length){sounds.push(...events);events.length=0}}
 if(record){
   ui.audio.support=false
   ui.settings.fps=false
   ui.settings.quality='high'
   ui.audio.play=(name,vol=1,pitch=1)=>{sounds.push({name,vol,pitch})}
 }
 work.title=async()=>{
   const id=cuts.find(c=>c.name==='title')
   if(!id)return
   for(let n=0;n<id.count;n++){
     app.advance(step/120,true)
     await work.output(id.i,n)
   }
 }
 // The normal replay holds no conversation open. Let the dialogue clock
 // advance with gamepad taps while physics remains suspended.
 work.dialogue=async clip=>{
   const m=ui.top
   const target=m.lines.findIndex(q=>q.text.includes(clip.dialogue))
   if(target<0)throw Error(clip.name+' line unavailable '+JSON.stringify(m.lines))
   const act=mask=>{window.sensor.set(mask);app.advance(1/60,true)}
   sounds.length=0
   act(0)
   for(let t=0;m.step<target&&t<36;t++){
     sounds.length=0
     act(1);act(0)
   }
   if(m.step!==target)throw Error('unreachable dialogue '+clip.name)
   for(let j=0;j<clip.count;j++){
     act(0)
     for(const snd of sounds)audio.push([clip.i,j*step,snd])
     sounds.length=0
     await work.output(clip.i,j)
   }
 }
 work.frame=async ({g,ui,app,frame,room,view})=>{
   const state=view(),p=g.p
   if(!record){
     if(frame===1||g.room.id!==room0||lastView!==state){
       beats.push([frame,g.room.id,state])
       lastView=state
     }
     if(!g.travel&&frame%30===0)frames.push([frame,g.room.id,Math.round(p.x),Math.round(p.y),p.pose,g.fight?g.boss?.act:-1,p.hp])
     for(const snd of sounds)audio.push([frame,g.room.id,snd.name])
   }else{
     for(const clip of cuts){
       if(clip.name==='title'||frame<clip.tick||frame>=clip.tick+step*clip.count)continue
       if(clip.dialogue){
         if(frame!==clip.tick)continue
         if(state!=='dialogue'||clip.room!==g.room.id)throw Error('wrong scene '+clip.name)
         await work.dialogue(clip)
         continue
       }
       const d=frame-clip.tick
       if(sounds.length)for(const snd of sounds)audio.push([clip.i,d,snd])
       if(d%step===0){
         if((!ui.playing||g.travel)&&!clip.menus)throw new Error(clip.name+' miss at '+frame+' '+state+' '+g.travel?.reason)
         if(clip.room&&g.room.id!==clip.room)throw new Error(clip.name+' wrong room at '+frame+' '+g.room.id)
         ui.dt=step/120
         app.draw()
         await work.output(clip.i,d/step)
       }
     }
   }
   sounds.length=0
   room0=g.room.id
 }
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
 try{
    const p=await browser.newPage({viewport:{width,height:width*9/16}})
    const errors=[]
    p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
    await p.addInitScript(install)
    const pageURL=new URL(url)
    pageURL.searchParams.set('fullArt','1')
    await p.goto(pageURL.href,{timeout:120000})
    await p.waitForFunction(()=>window.__dv,null,{timeout:95000})
    await p.evaluate(steps)
    const n=list.map(c=>c.skip||0)
    if(record){
      for(let i=0;i<list.length;i++)fs.mkdirSync(dir+'/'+i,{recursive:true})
      await p.exposeFunction('receive',(i,f,img)=>{
        if(f===0)console.log('starting',i,list[i].name,new Date().toISOString())
        fs.writeFileSync(dir+'/'+i+'/'+('00000'+f).slice(-5)+'.jpg',Buffer.from(img.split(',')[1],'base64'))
        n[i]++
      })
    }
    await p.evaluate(viewer,{list,step,width,record,test})
    const result=await p.evaluate(async data=>{
      await review.title()
      const res=await checks.replay(data,0,false)
      const {audio,beats,frames}=review
      return {res,audio,beats,frames}
    },data)
    assert.deepEqual(errors,[])
    if(record)assert.deepEqual(n,list.map(x=>test?1:x.count))
    fs.writeFileSync(dir+(record?'/record.json':'/markers.json'),JSON.stringify(result))
    console.log(result.res.frames,'steps',result.audio.length,'audio samples',n)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

