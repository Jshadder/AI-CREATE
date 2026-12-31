import { DT,W,H,clamp,sat,smooth,mod } from './math.ts'
import {reverseScreen,reverseActors} from './reversepaint.ts'
import {practiceSword} from './brasspaint.ts'
import {Stage} from './ui.ts'
import type {View} from './ui.ts'
import {Key,tapped} from './controls.ts'
import {type Movement,concert} from './movements.ts'
import {Game,battleTheme} from './game.ts'
import {rehearse,patterns} from './boss.ts'
import {act} from './acting.ts'
import {C,measure,text,panel,rule,keyText,wrap} from './letter.ts'
import type {Music} from './model.ts'
import {titleArt,worldArt,anticipatePicture,libraryInfo,backdrop,diamond,star,ln,darken,rect,stroke,gradient} from './draw.ts'
import {SceneQuality} from './quality.ts'
import {paintLevel} from './render.ts'
import {startStudio,prefetch,prepStats,muralStatus,foyerReady,prepareBlade} from './prepare.ts'
import {hud,lettering} from './hud.ts'
import {recital,recap,interval,counter} from './recital-paint.ts'
import {RecitalGame} from './recital.ts'
import {path,itinerary} from './westbank.ts'
import {watchScreen,paintFei,stubs} from './nightpaint.ts'
import {reedField,reedScreen} from './reedpaint.ts'
import {studyScreen} from './studypaint.ts'
import {training} from './mirrorpaint.ts'
import {Touchpad} from './touch.ts'
import {score} from './audio.ts'
import {advanceRecord} from './musicbox.ts'
import {world,rooms} from './world.ts'
import {titleScreen,slotsScreen,newScreen,fileScreen,confirmScreen,musicScreen} from './front.ts'
import {mapScreen,warpScreen} from './chart.ts'
import {cinema,dialogue,relic,finalChoice,death,credits} from './scenes.ts'
import {pause,system,inventory,replace,shop,journal,codex,manual} from './workshop.ts'
import {checkScreen} from './padpaint.ts'
import {options,controls} from './options.ts'
import {kindOf,storeItems} from './catalog.ts'
import {fresh,defaults} from './save.ts'

declare const __DEV__:boolean
const paint:Record<View,(ui:Stage)=>void>={
  reverse:reverseScreen,brass:practiceSword,reeds:reedScreen,training,tickets:stubs,watch:watchScreen,etude:studyScreen,title:titleScreen,slots:slotsScreen,new:newScreen,file:fileScreen,confirm:confirmScreen,music:musicScreen,play:()=>{},
  story:cinema,dialogue,get:relic,final:finalChoice,death,credits,
  padcheck:checkScreen,settings:options,bind:controls,controls,map:mapScreen,travel:warpScreen,
  pause,system,inventory,replace,shop,journal,codex,manual,recital,recap,interval
}
const scores=Object.keys(score) as Music[]
function chooseMusic(ui:Stage){
  const {top:p,game:g}=ui
  let theme=g?g.music():'overture'
  if(p.view==='recap')theme='overture'
  if(p.view==='credits'||p.view==='story'&&p.key!=='intro')theme=p.key==='toll'?'deep':'dawn'
  if(p.view==='story'&&p.key==='intro')theme='overture'
  let movement:Movement='full'
  if(theme==='promise'&&g)movement=concert(g)
  if(g&&p.view==='dialogue'&&(g.room.id==='haven'&&p.lines.some(l=>l.art==='lifeboat')||p.lines.some(l=>l.art==='handoff'))){
    theme='promise';movement='friendship'
  }
  if(g&&p.view==='story'&&p.key==='duet'&&p.step===3&&(p.screening?p.screening.extra?.bg==='breakfastWindow':g.s.flags.safeHarbor)){
    theme='promise';movement='window'
  }
  if(p.reeds||p.view==='dialogue'&&p.then==='reeds'){theme='promise';movement='friendship'}
  if(p.view==='dialogue'&&p.lines.some(l=>l.art==='letters')&&p.then!=='reeds'){theme='promise';movement='window'}
  if(p.memory){movement=p.memory.movement;theme=p.memory.id==='glass'?'fourth':p.memory.id==='showing'||p.memory.id==='insideOut'?'doorstep':movement==='full'?'lamplit':'promise'}
  if(p.view==='music'){advanceRecord(ui);theme=scores[p.index];movement='full'}
  if(p.view==='tickets'){theme='solitude';movement='visitor'}
  if(p.reverse){theme='promise';movement=p.reverse.result>=0?'window':p.reverse.story?'friendship':'rival'}
  if(p.watch){theme='solitude';movement=p.watch.movement}
  const dim=!g||p.reverse||p.watch||p.reeds||p.view==='play'||p.view==='credits'||p.view==='story'||p.view==='music'?1:p.view==='dialogue'||p.view==='get'?.74:p.view==='death'?.32:.57
  if(p.view==='music'&&p.index!==ui.musicCursor){
    ui.musicCursor=p.index
    ui.trackAt=ui.t+.115
  }
  if(p.view!=='music'||p.full||ui.t>=ui.trackAt)ui.audio.request(theme,dim,p.view==='music'&&p.full,movement,p.view==='music')
  const outdoor=!p.memory&&p.view!=='music'&&p.view!=='story'&&p.view!=='credits'&&p.view!=='recap'
  ui.audio.air?.request(ui.settings,outdoor?(p.watch?.g??g)?.room:undefined,!p.watch&&!!g?.p.swim,
    p.watch?p.watch.book?.25:.84:
    g?.fight?.32:g?.lockScore?.39:p.view==='play'?1:p.view==='dialogue'?.78:.55)
  if(!g)return
  if(g.boss&&!g.fight&&!g.victory&&!g.boss.dead){
    ui.audio.anticipate(battleTheme(g.boss.kind))
  }else if(g.travel&&!g.travel.done){
    const r=world[g.travel.destination]
    const music=['mirror','tideglass','quayside'].includes(r.id)?'promise':r.tune||r.zone
    const next=r.boss&&!g.s.flags[r.boss]?r.boss:undefined
    if(music!==theme&&(!next||!g.s.seen['boss.'+next]))ui.audio.anticipate(music)
    if(next)ui.audio.anticipate(battleTheme(next))
  }
}
const playBackdrop=new Set<View>(['padcheck','play','dialogue','pause','interval','get','death'])
const animated=new Set<View>(['play','reverse','training','brass','reeds','etude','watch','title','recap','music','bind','dialogue','story','credits','get','death'])
function performanceError(e:unknown){
  console.error(e)
  const el=document.getElementById('start')!
  el.hidden=false
  document.getElementById('title')!.textContent='沉钟夜曲'
  document.getElementById('load')!.textContent='未能启动游戏。请在新版浏览器中打开完整的游戏文件。'+(e instanceof Error?e.message:'')
}
export class App {
  ui=new Stage()
  touch=new Touchpad(this.ui)
  alive=true
  lastId=''
  accumulator=0
  last=0
  fps={frames:0,seconds:0,spent:0}
  frameNo=0
  steps=0
  manual=false
  displayed=0
  drawCount=0
  scenery=new SceneQuality()
  maxDt=.09
  unscaled=0
  pending:string[]=[]
  get g(){return this.ui.game}
  get waiting(){return !this.ui.loaded&&!!this.g&&this.ui.top.view!=='story'}
  booking(){
    if(this.g)return this.g.s
    const ui=this.ui
    if(ui.top.view==='new')return
    return ui.slots.filter(s=>s!=null).sort((a,b)=>b!.date-a!.date)[0]??undefined
  }
  reserve(){
    const u=this.ui,s=this.booking()
    const r=this.g?.room||s&&world[s.current]||world.breakwater
    if(s)prepareBlade(s.weapon)
    prefetch(r,u.settings,this.scenery.density(u.settings,u.nativeSize),s?.flags.safeHarbor)
  }
  prepare(r:typeof world[string]){
    const ui=this.ui
    prefetch(r,ui.settings,this.scenery.density(ui.settings,ui.nativeSize),this.g?.s.flags.safeHarbor)
  }
  warm() {
    const g=this.g
    if(!g||!this.ui.loaded)return
    const page=this.ui.top
    prepareBlade(page.brass?.g.s.weapon||page.etude?.g.s.weapon||g.s.weapon)
    if(page.view==='tickets'||page.watch){
      const index=page.watch?page.watch.leg+1:page.index
      if(index<itinerary.length&&this.frameNo%7===0)this.prepare(path[itinerary[index]].room)
      return
    }
    if(this.lastId!==g.room.id){
      anticipatePicture(g.room.vista||g.room.zone,true)
      this.pending=[]
      this.lastId=g.room.id
      for(const e of g.room.exits)if(e.to!==g.lastRoom)this.pending.push(e.to)
    }
    if(g.travel){
      if(g.travel.t<.04)this.prepare(world[g.travel.destination])
    }else if(this.pending.length&&this.frameNo%12===0&&g.time>.22){
      const id=this.pending.shift()!
      this.prepare(world[id])
    }
  }
  update(dt:number){
    const ui=this.ui,input=ui.pad
    ui.t+=dt;ui.dt=dt
    this.unscaled+=dt
    if(this.waiting){
      input.poll();input.flush()
      this.accumulator=0
      return
    }
    ui.pointerAge-=dt
    if(ui.pointerAge<0&&ui.playing)ui.frame.style.cursor='none'
    ui.messageTime=Math.max(0,ui.messageTime-dt)
    ui.top.age+=dt
    input.poll()
    if(!ui.inField)this.touch.clear()
    if(input.edges&Key.full){ui.fullScreen();input.edges&=~Key.full}
    const drill=ui.top.reverse||ui.top.brass||ui.top.rehearsal||ui.top.etude||ui.top.reeds||ui.top.watch
    if(drill){
      this.accumulator+=dt*ui.settings.slow*(drill.slow?.5:1)
      this.steps=0
      while(this.accumulator+1e-10>=DT&&this.steps<13){
        const frame=input.frame()
        if(tapped(frame,'menu')){ui.back();this.accumulator=0;break}
        drill.step(frame)
        if(ui.top.reverse?.finished){
          ui.pop();this.accumulator=0;break
        }
        if(ui.top.reeds?.finished){
          const perfect=ui.top.reeds.perfect
          ui.pop();this.accumulator=0
          ui.g.endReeds(perfect);ui.command();break
        }
        if(ui.top.watch?.finished){
          const special=ui.top.watch.bits===7
          ui.pop();this.accumulator=0
          if(ui.top.view==='tickets')ui.top.index=5
          ui.message=special?'三张船票已归还。渡船靠岸后，绯的追击可恢复 5 点共鸣。':'已开启「半寸之外」。其余船票可重走前夜时寻找。'
          ui.messageTime=3.75;break
        }
        this.accumulator-=DT;this.steps++
      }
      const g=drill.g,v=g.controller
      if(v){input.rumble(v.strength,v.ms,v.impact);g.controller=null}
      ui.audio.flush(g.sounds)
    }else if(ui.playing){
      this.accumulator+=dt*ui.settings.slow
      this.steps=0
      while(this.accumulator+1e-10>=DT&&ui.playing){
        const frame=input.frame()
        ui.g.step(DT,frame)
        this.steps++
        this.accumulator-=DT
        ui.command()
        if(this.steps>12)break
      }
      if(!ui.playing)this.accumulator=0
    }else{
      this.accumulator=0
      const frame=input.frame()
      if(frame.press||frame.release)ui.changed=true
      if(ui.top.deviceTest)ui.top.deviceTest.step(ui,frame,dt)
      else ui.menu(frame,dt)
    }
    if(ui.game){
      const g=ui.g
      if(ui.playing)ui.vitals.update(g,dt)
      else if(ui.top.view==='pause')ui.vitals.updateHero(g,dt)
      const vibrate=g.controller
      if(vibrate){input.rumble(vibrate.strength,vibrate.ms,vibrate.impact);g.controller=null}
      ui.audio.flush(g.sounds)
      this.warm()
    }
    chooseMusic(ui)
  }
  draw(){
    const ui=this.ui,c=ui.view,v=ui.top.view
    let offset={cx:0,cy:0}
    ui.clearActions()
    const density=this.scenery.density(ui.settings,ui.nativeSize)
    ui.setInk(this.scenery.foreground(ui.settings,ui.nativeSize,ui.inField&&!this.waiting))
    c.setTransform(ui.sz,0,0,ui.sz,0,0)
    c.clearRect(0,0,W,H)
    if(this.waiting){
      const q=ui.progress,y=226
      const name=this.g!.room.name
      backdrop(c,'prologue',0,0,W,H)
      rect(c,0,0,W,H,gradient(c,0,0,0,H,'#0105191f','#02071c2d','#020519f9'))
      text(c,name,240,202,12.5,C.vellum,'center',232,1.38)
      ln(c,161,y,319,y,'#525065',.63)
      ln(c,161,y,161+158*q,y,'#ffd493',.82)
      for(const x of [161,319])diamond(c,x,y,2.4,C.ink,C.rim,.54,1.45)
      star(c,161+158*q,y,3+Math.cos(ui.t*6)*.72,'#fff7cc',ui.t*.89)
      text(c,'点亮航灯    '+Math.floor(100*q)+'%',240,242,7.6,C.gold,'center')
      return
    }
    if(v==='reverse'&&ui.top.reverse){
      const r=ui.top.reverse
      if(!r.story)paintLevel(ui.world,r.g,density,c,(ctx,t)=>reverseActors(ctx,r,t))
    }else if(v==='watch'&&ui.top.watch){
      const w=ui.top.watch
      if(!w.book)paintLevel(ui.world,w.g,density,c,(ctx,t)=>paintFei(ctx,w,t))
    }else if(v==='reeds'&&ui.top.reeds){
      const r=ui.top.reeds
      paintLevel(ui.world,r.g,density,c,(ctx,t)=>reedField(ctx,r,t))
    }else if(v==='brass'&&ui.top.brass){
      paintLevel(ui.world,ui.top.brass.g,density,c)
    }else if(v==='etude'&&ui.top.etude){
      const stage=ui.top.etude
      paintLevel(ui.world,stage.g,density,c)
    }else if(ui.game&&playBackdrop.has(v)){
      offset=paintLevel(ui.world,ui.game,density,density<ui.sz||ui.g.room.w===W&&ui.g.room.h===H?c:undefined)
    }
    c.save()
    if(v==='play'){
      hud(ui,offset.cx,offset.cy)
      if(ui.game instanceof RecitalGame)counter(ui)
      this.touch.paint()
    }else {
      paint[v](ui)
      if(v==='reverse'||v==='brass'||v==='training'||v==='etude'||v==='reeds'||v==='watch')this.touch.paint()
    }
    c.restore()
    if(ui.messageTime>0&&ui.message){
      const w=clamp(measure(c,ui.message,8.6)+23,95,437)
      const y=v==='play'?210:v==='title'?231:222
      c.save();c.globalAlpha=sat(ui.messageTime*5.1)
      rect(c,240-w*.5-4,y-11,w+8,22,'#070f23ef')
      rule(c,240-w*.5-12,y-11,w+24,C.rim);rule(c,240-w*.5-12,y+11,w+24,C.rim)
      text(c,ui.message,240,y,8.52,C.vellum,'center',w-6)
      c.restore()
    }
    if(ui.settings.fps){
      text(c,ui.fps,5,264,6.32,'#baffe1','left',126,1.23)
    }
    if(ui.pad.device==='pad'&&ui.audio.started&&!ui.audio.available&&ui.audio.support&&ui.audio.focus&&ui.settings.vol>0&&ui.t>1) {
      text(c,'如无声音，请点一下画面',W/2,261,6.38,C.vellum,'center',154,1.12)
    }
    this.drawCount++
    ui.changed=false
    this.displayed=ui.t
  }
  advance(dt:number,render=true) {
    this.frameNo++
    this.update(clamp(dt,0,this.maxDt))
    const ui=this.ui
    if(render&&(ui.changed||animated.has(ui.top.view)||ui.t-this.displayed>=1/40||ui.top.age<.15))this.draw()
  }
  raf=(now:number)=>{
    if(!this.alive)return
    if(this.manual||document.hidden){this.last=0;requestAnimationFrame(this.raf);return}
    const dt=this.last>0?(now-this.last)/1000:1/60
    this.last=now
    try{
      const t0=performance.now()
      this.advance(dt)
      const f=this.fps
      const cost=performance.now()-t0
      const u=this.ui
      const scene=u.top.reverse?.g||u.top.brass?.g||u.top.reeds?.g||u.top.etude?.g||u.top.watch?.g||u.top.rehearsal?.g||u.game
      this.scenery.measure(dt,cost,u.inField&&!u.settings.light&&u.settings.quality==='auto'&&!!scene&&!scene.travel&&scene.time>.63&&!u.top.watch?.book,u.nativeSize)
      f.frames++;f.seconds+=dt;f.spent+=cost
      if(f.seconds>=.61){
        this.ui.fps=Math.round(f.frames/f.seconds)+' FPS   '+(f.spent/f.frames).toFixed(1)+' ms  '+(u.world.canvas.width/W)+'× / '+u.sz+'×'
        this.fps={frames:0,seconds:0,spent:0}
      }
      requestAnimationFrame(this.raf)
    }catch(e){this.alive=false;performanceError(e)}
  }
  mount(){
    this.ui.redraw=()=>this.draw()
    this.draw()
    this.ui.frame.focus({preventScroll:true})
    window.addEventListener('pagehide',()=>{if(this.g)this.g.commit()})
    document.getElementById('start')!.hidden=true
    requestAnimationFrame(this.raf)
  }
  async firstRoom(){
    // Players may have skipped the prologue while the stream was
    // arriving. Let the worker finish the actual first room once. Do
    // not hold a save behind a failed worker or a late vista in the file.
    const deadline=performance.now()+850
    const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    for(let i=0;i<3&&this.g;i++){
      const u=this.ui
      lettering(u,this.scenery.foreground(u.settings,u.nativeSize,true),i)
      u.progress=.93+.014*(i+1)
      await frame()
    }
    while(this.g&&!foyerReady(this.g.room)&&performance.now()<deadline){
      this.ui.progress=Math.min(.995,this.ui.progress+.001)
      await frame()
    }
    // One unadvanced drawing under the opaque loading panel populates
    // small sprite cut-outs and canvas caches without showing an input lag.
    if(this.g){
      const u=this.ui
      paintLevel(u.world,this.g,this.scenery.density(u.settings,u.nativeSize))
      await frame()
    }
    this.ui.progress=1
  }
  ready(){
    this.ui.loaded=true
    this.ui.changed=true
    this.last=0
    this.ui.pad.flush()
    document.documentElement.dataset.loaded='yes'
    if(__DEV__){
      const w=window as any
      w.__dv={app:this,rehearse,patterns,act,prepStats,libraryInfo,anticipatePicture,prefetch,muralStatus,Game,world,rooms,fresh,defaults,kindOf,storeItems,Key}
    }
  }
}
async function boot(){
  const bar=document.getElementById('meter')!
  await titleArt((i,n)=>{bar.style.width=Math.round(i/n*100)+'%'})
  const app=new App()
  app.mount()
  try{
    const send=startStudio()
    await worldArt((i,n)=>{app.ui.progress=i/n*.93},__DEV__&&new URLSearchParams(location.search).has('fullArt'),send,()=>{
      if(send)app.reserve()
    })
    app.reserve()
    await app.firstRoom()
    app.prepare(world.masts)
    app.ready()
  }catch(e){
    app.alive=false
    performanceError(e)
  }
}
boot().catch(performanceError)

