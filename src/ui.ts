import type {Memory} from './remembrance.ts'
import {currentCell} from './pilotage.ts'
import {Vitals} from './vitals.ts'
import {Input,Key,tapped,holding,empty,labels,binds} from './controls.ts'
import type { Frame,Action,Device } from './controls.ts'
import {Book,defaults,fresh,ngPlus,exportSave,importSave} from './save.ts'
import {RecitalGame,record,conditions} from './recital.ts'
import type {Recital} from './recital.ts'
import {Game,overview} from './game.ts'
import {world,rooms,coords,worldCell,widthInCells,heightInCells} from './world.ts'
import {AudioEngine} from './audio.ts'
import type { Save,Music,Settings,Difficulty,Line,BossKind,Command,Room,Gear } from './model.ts'
import type { Ctx } from './draw.ts'
import {W,H,clamp,sat,mod,inside,box} from './math.ts'
import type { Rect } from './math.ts'
import {warmRoom} from './scenery.ts'
import {C,current,header,footer,keyText,keyWidth,panel,text,measure} from './letter.ts'
import {wearing} from './loadout.ts'
import {equip,hpMax} from './catalog.ts'

import type {Print} from './finals.ts'
import type {OtherHand} from './otherhand.ts'
import type {NightWatch} from './nightwatch.ts'
import {Reeds} from './reeds.ts'
import type {BrassHall} from './brasshall.ts'
import type {Etude} from './etude.ts'
import type {PadCheck} from './padcheck.ts'
import type {Rehearsal} from './rehearsal.ts'
export type View='reverse'|'brass'|'reeds'|'padcheck'|'tickets'|'watch'|'etude'|'training'|'title'|'play'|'slots'|'file'|'new'|'settings'|'controls'|'bind'|'pause'|'map'|'journal'|'codex'|'manual'|'inventory'|'shop'|'travel'|'story'|'dialogue'|'get'|'death'|'final'|'confirm'|'credits'|'music'|'system'|'replace'|'recital'|'recap'|'interval'
export class Page {
  view:View
  age=0
  index=0
  tab=0
  step=0
  x=0
  y=0
  key=''
  lines:Line[]=[]
  memory?:Memory
  guardian?:BossKind
  deviceTest?:PadCheck
  rehearsal?:Rehearsal
  brass?:BrassHall
  etude?:Etude
  reeds?:Reeds
  watch?:NightWatch
  reverse?:OtherHand
  screening?:Print
  full=false
  then=''
  slot=0
  save?:Save
  cache:Record<string,number>={}
  yes?:()=>void
  no?:()=>void
  constructor(view:View,props?:Partial<Page>){
    this.view=view
    if(props)Object.assign(this,props)
  }
}
type Fn=()=>void
type Nav=(d:number)=>void
type Cell = {rect:Rect;index:number;hit:Fn;hot?:Fn}
export class Stage {
  stack:Page[]=[new Page('title')]
  game?:Game
  book=new Book()
  settings=this.book.prefs()
  pad=new Input(this.settings)
  audio=new AudioEngine(this.settings)
  slots=this.book.all()
  leaves=this.slots.map((_,i)=>this.book.leaf(i))
  canvas:HTMLCanvasElement
  view:Ctx
  world:Ctx
  frame:HTMLElement
  sz=3
  nativeSize=3
  scaleType=''
  t=0
  dt=0
  flash=0
  message=''
  messageTime=0
  vitals=new Vitals()
  saveError=false
  fps='60'
  lag=0
  x=-11
  y=-11
  pointerAge=0
  chosen=0
  cells:Cell[]=[]
  blockKeys=0
  joy=false
  mobile=false
  cool=[0,0,0,0]
  listCount=0
  redraw?:Fn
  onAccept?:Fn
  onBack?:Fn
  onAlt?:Fn
  onMenu?:Fn
  onMap?:Fn
  onX?:Nav
  onY?:Nav
  onTab?:Nav
  onMore?:Fn
  onPage?:Fn
  onCourse?:Fn
  idleCombat=false
  awake=false
  loaded=false
  progress=0
  changed=true
  rotate=false
  autoBind=false
  startIn=0
  mouseHeld=false
  musicCursor=-1
  trackAt=0
  importing=false
  onTouch?: (id:number,x:number,y:number,down:boolean,start:boolean)=>boolean
  constructor(){
    this.canvas=document.getElementById('ink') as HTMLCanvasElement
    this.view=this.canvas.getContext('2d')!
    this.world=(document.getElementById('level') as HTMLCanvasElement).getContext('2d',{alpha:false})!
    this.world.imageSmoothingEnabled=false
    this.frame=document.getElementById('frame')!
    this.onResize()
    this.pad.onWake=()=>{
      this.audio.wake()
      if(!this.awake){this.awake=true;this.audio.preload()}
    }
    this.pad.onBlur=()=>{
      if(!this.importing&&this.settings.pauseBlur)this.protect()
      this.audio.visible(false)
    }
    this.pad.onDisconnect=()=>{
      this.protect()
      this.say('手柄已断开，按任意手柄键重新连接。',3.25)
    }
    this.pad.onDevice=()=>{this.changed=true}
    const focus=()=>{if(!document.hidden){this.audio.visible(true);this.changed=true}}
    window.addEventListener('focus',focus)
    window.addEventListener('resize',()=>this.onResize())
    document.addEventListener('visibilitychange',focus)
    document.addEventListener('fullscreenchange',()=>this.onResize())
    window.addEventListener('contextmenu',e=>e.preventDefault())
    window.addEventListener('pointerdown',e=>this.pointer(e,'down'),{passive:false})
    window.addEventListener('pointermove',e=>this.pointer(e,'move'),{passive:false})
    window.addEventListener('pointerup',e=>this.pointer(e,'up'),{passive:false})
    window.addEventListener('pointercancel',e=>this.pointer(e,'cancel'),{passive:false})
    window.addEventListener('wheel',e=>{
      if(this.playing||!e.deltaY)return
      e.preventDefault()
      if(this.stack.length&&!this.pad.capture)this.navY(Math.sign(e.deltaY))
    },{passive:false})
  }
  get g(){return this.game!}
  get top(){return this.stack[this.stack.length-1]}
  get s(){return this.g.s}
  get playing(){return this.top.view==='play'}
  get inField(){return this.playing||this.top.view==='reverse'||this.top.view==='brass'||this.top.view==='training'||this.top.view==='reeds'||this.top.view==='etude'||this.top.view==='watch'}
  get instantInput(){return this.pad.device==='touch'}
  setInk(target:number){
    if(this.sz===target&&this.canvas.width===target*W&&this.canvas.height===target*H)return
    this.sz=target;this.canvas.width=W*target;this.canvas.height=H*target
    this.view.setTransform(target,0,0,target,0,0)
    this.view.imageSmoothingEnabled=true
  }
  onResize(){
    const w=window.innerWidth,h=window.innerHeight,p=this.settings
    const m=Math.min(w/W,h/H)
    const s=p.scale==='pixel'&&m>1?Math.floor(m):m
    const fit=p.scale!=='fill'||w/h<1.39||w/h>2.35
    const ww=Math.round(fit?W*s:w),hh=Math.round(fit?H*s:h)
    this.frame.style.width=ww+'px';this.frame.style.height=hh+'px'
    this.frame.style.left=Math.floor((w-ww)*.5)+'px';this.frame.style.top=Math.floor((h-hh)*.5)+'px'
    this.nativeSize=clamp(Math.ceil(ww/W*(window.devicePixelRatio||1)),2,4)
    this.setInk(this.nativeSize)
    this.view.setTransform(this.sz,0,0,this.sz,0,0)
    this.view.imageSmoothingEnabled=true
    this.mobile=p.touch==='on'||p.touch==='auto'&&(window.matchMedia?.('(pointer:coarse)').matches||this.pad.device==='touch')
    this.rotate=w<h
    this.scaleType=p.scale
    this.changed=true
  }
  fullScreen(){
    try{
      const op=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'})
      op.catch(()=>{this.say('浏览器限制了全屏，请使用浏览器的全屏菜单。',3)})
    }catch{this.say('当前浏览器不支持全屏。',2)}
  }
  pointer(e:PointerEvent,mode:string){
    if(!this.loaded&&this.game&&this.top.view!=='story')return
    const isTouch=e.pointerType==='touch'
    if(mode==='down'&&isTouch&&!this.mobile&&this.settings.touch==='auto'){this.pad.mode('touch');this.onResize()}
    const r=this.frame.getBoundingClientRect()
    const x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H
    if(mode==='down')this.mouseHeld=true
    if(mode==='up'||mode==='cancel')this.mouseHeld=false
    if(isTouch&&this.mobile&&(this.inField||mode==='up'||mode==='cancel')){
      if(this.onTouch?.(e.pointerId,x,y,mode==='down'||mode==='move',mode==='down')){
        e.preventDefault();return
      }
    }
    if(e.button===2&&mode==='down'&&!this.playing){this.back();return}
    if(e.button>0&&mode==='down')return
    if(mode==='up'||mode==='cancel')return
    if(Math.abs(x-this.x)+Math.abs(y-this.y)<.12&&mode==='move')return
    this.x=x;this.y=y;this.pointerAge=1.8
    let hit:Cell|undefined
    for(let i=this.cells.length-1;i>=0;i--)if(inside({x,y},this.cells[i].rect)){hit=this.cells[i];break}
    this.frame.style.cursor=hit?'pointer':this.playing?'none':'default'
    if(this.pad.capture)return
    if((mode==='move'||mode==='down')&&hit){
      // Touch has no hover. On a list with details the first tap should
      // inspect the row, never spend money or equip an unseen item.
      const inspect=isTouch&&mode==='down'&&hit.index>=0&&hit.index!==this.top.index&&
        ['new','inventory','shop','journal','codex','recital','replace','travel','final'].includes(this.top.view)
      if(hit.index>=0)this.select(hit.index,mode==='move'&&!isTouch)
      if(inspect){
        this.pad.mode('touch');e.preventDefault()
        return
      }
      // A click can arrive between the selection event and the next RAF.
      // Recreate closures for the row under the pointer before accepting.
      if(mode==='down'&&hit.index>=0&&this.changed&&!this.playing)this.redraw?.()
      hit.hot?.()
    }
    if(mode==='down'){
      if(isTouch)this.pad.mode('touch')
      else if(this.pad.device==='pad')this.pad.mode('key')
      this.changed=true
      if(hit){e.preventDefault();hit.hit()}
      else if(['dialogue','story','get'].includes(this.top.view))this.accept()
    }
  }
  sync(){
    this.slots=this.book.all()
    this.leaves=this.slots.map((_,i)=>this.book.leaf(i))
  }
  setPage(){
    this.changed=true
    this.messageTime=0
    this.clearActions()
    this.pad.context(this.inField)
    this.pad.flush()
    this.cool.fill(0)
    this.blockKeys=0
    if(this.inField){
      this.frame.style.cursor='none'
      this.pad.touch(0)
    }
  }
  push(v:View,props?:Partial<Page>){
    const p=new Page(v,props)
    this.stack.push(p)
    this.setPage()
    return p
  }
  clear(v:View,props?:Partial<Page>){
    this.stack=[]
    return this.push(v,props)
  }
  swap(v:View,props?:Partial<Page>){
    this.stack.pop();return this.push(v,props)
  }
  pop(){
    if(this.stack.length<=1)return
    this.stack.pop()
    this.setPage()
  }
  escape(){
    if(this.game)this.clear('play')
    else this.clear('title')
  }
  clearActions(){
    this.onAccept=this.onBack=this.onMore=this.onAlt=this.onMenu=this.onMap=this.onPage=this.onCourse=undefined
    this.onX=this.onY=this.onTab=undefined
    this.cells.length=0;this.listCount=0
  }
  hit(x:number,y:number,w:number,h:number,call:Fn,index=-1,hot?:Fn) {
    this.cells.push({rect:box(x,y,w,h),index,hit:call,hot})
  }
  row(index:number,x:number,y:number,w:number,h:number,call?:Fn) {
    this.hit(x,y,w,h,call||(()=>this.accept()),index)
  }
  select(n:number,sound=true){
    if(n!==this.top.index){
      this.top.index=n
      if(sound)this.audio.play('cursor')
      this.changed=true
    }
  }
  click(sound='accept'){this.audio.play(sound,.83)}
  accept(){
    if(this.onAccept){this.click();this.onAccept()}
  }
  back(){
    if(this.pad.capture){this.pad.bound(null);return}
    if(this.onBack)this.onBack()
    else if(this.stack.length>1)this.pop()
    else return
    this.click('cancel')
  }
  navY(d:number){
    if(this.onY){this.onY(d);this.changed=true;return}
    if(this.listCount)this.select(mod(this.top.index+d,this.listCount))
  }
  tabs(total:number,init=0,reset=true){
    const p=this.top
    this.onTab=d=>{
      if(reset)p.cache[p.tab]=p.index
      p.tab=mod(p.tab+d,total)
      if(reset)p.index=p.cache[p.tab]??init
      p.age=0;this.click('cursor');this.changed=true
    }
    this.onX=this.onTab
  }
  list(n:number,accept?:Fn){
    this.listCount=n
    this.top.index=clamp(this.top.index,0,Math.max(0,n-1))
    if(accept)this.onAccept=accept
  }
  foot(info:string,left=''){
    footer(this.view,this.pad,info,left)
    this.hit(W-49,243,49,27,()=>this.back())
    if(this.mobile&&info.includes('{ok}')&&info.includes('{back}'))this.hit(W-100,243,51,27,()=>this.accept())
  }
  repeat(f:Frame,k:Action,i:number,sec:number){
    if(tapped(f,k)){this.cool[i]=.322;return true}
    if(!holding(f,k)){this.cool[i]=0;return false}
    if(this.cool[i]<=0)return false
    this.cool[i]-=sec
    if(this.cool[i]<0){this.cool[i]=this.top.view==='map'?.084:.091;return true}
    return false
  }
  menu(f:Frame,dt:number){
    if(this.pad.capture){
      if(!this.pad.capture.pad&&tapped(f,'back'))this.pad.bound(null)
      return
    }
    const p=this.top
    if(tapped(f,'menu')&&this.onMenu){this.onMenu();return}
    if(tapped(f,'map')&&this.onMap){this.onMap();return}
    if(tapped(f,'back')){this.back();return}
    if(tapped(f,'ok')||tapped(f,'menu')&&p.view==='title'){this.accept();return}
    if(tapped(f,'more')&&this.onMore){this.onMore();return}
    if(this.onCourse&&tapped(f,'hook')){this.onCourse();return}
    if(this.onPage&&tapped(f,this.pad.device==='pad'?'attack':'parry')){this.onPage();return}
    if(tapped(f,'attack')&&this.onAlt){this.onAlt();return}
    if(tapped(f,'prev')&&this.onTab){this.onTab(-1);return}
    if(tapped(f,'next')&&this.onTab){this.onTab(1);return}
    const y=+this.repeat(f,'down',1,dt)- +this.repeat(f,'up',0,dt)
    const x=+this.repeat(f,'right',3,dt)- +this.repeat(f,'left',2,dt)
    if(y){this.navY(y);return}
    if(x&&this.onX){this.onX(x);this.changed=true}
  }
  say(s:string,seconds=2){
    this.message=s;this.messageTime=seconds;this.changed=true
  }
  confirm(heading:string,s:string,yes:Fn,no?:Fn){
    this.push('confirm',{key:heading,then:s,yes,no,index:1})
  }
  changePrefs(){
    this.book.settings(this.settings)
    this.audio.mix()
    this.changed=true
  }
  startRound(run:Recital){
    const g=this.game=new RecitalGame(run,this.settings)
    this.vitals.init(g)
    this.clear('play')
    if(this.loaded)warmRoom(g.room)
    this.audio.anticipate(g.music())
    this.click('open')
  }
  returnToRecital(run:Recital){
    this.game=undefined;this.vitals.game=undefined
    this.sync()
    this.clear('title')
    this.push('recital',{tab:run.tab,index:run.index,x:run.kit,y:conditions.indexOf(run.mode)})
  }
  start(save:Save,first=false){
    const g=this.game=new Game(save,this.settings)
    g.onSave=s=>{
      const ok=this.book.save(s)
      if(!ok&&!this.saveError)this.say('进度仅在本次游玩中有效。关闭前请导出存档。',4.3)
      this.saveError=!ok
      return ok
    }
    this.vitals.init(g)
    this.messageTime=0
    g.commit()
    this.clear('play')
    if(first)this.push('story',{key:'intro'})
    if(this.loaded)warmRoom(g.room)
    this.audio.position.clear()
    if(!this.book.writable)this.say('只能在本次游玩中记录。暂停后可导出存档。',4.3)
  }
  leave(){
    if(this.game){this.g.commit();this.game=undefined;this.vitals.game=undefined}
    this.sync()
    this.clear('title')
  }
  protect(){
    if(this.top.view==='reverse'||this.top.view==='brass'||this.top.view==='training'||this.top.view==='reeds'||this.top.view==='etude'||this.top.view==='watch'){this.pop();return}
    if(this.playing&&this.game&&!this.g.dead&&this.g.victory<=0&&!this.g.commands.length)this.pause()
  }
  pause(){
    if(this.g instanceof RecitalGame){this.push('interval');this.click('open');return}
    this.push('pause')
    this.g.commit()
    this.click('open')
  }
  bringMap() {
    if(this.g instanceof RecitalGame){this.pause();return}
    const c=currentCell(this.g).split(',').map(Number)
    this.push('map',{x:c[0],y:c[1]})
    this.click('page')
  }
  command(){
    if(!this.game||!this.playing)return
    const g=this.g,cmd=g.commands.shift()
    if(g instanceof RecitalGame&&(g.settled||cmd?.type==='death')){
      const ok=record(this.book,g.run)
      this.clear('recap')
      this.click(g.outcome?.won?'relic':'cancel')
      if(ok===false)this.say('当前浏览器只能在本次游玩中保留成绩。',3.2)
      return
    }
    if(!cmd)return
    switch(cmd.type){
      case 'dialogue':this.push('dialogue',{lines:cmd.lines,then:cmd.then||''});break
      case 'map':this.bringMap();break
      case 'pause':this.pause();break
      case 'reeds':this.push('reeds',{reeds:new Reeds(this.settings,this.s.mode==='story')});break
      case 'travel':this.push('travel',{index:Math.max(g.unlocked().findIndex(r=>r.id===g.room.id),0)});break
      case 'shop':this.push('shop');break
      case 'get':this.push('get',{key:cmd.key,then:cmd.then||''});break
      case 'death':this.push('death');break
      case 'final':this.push('final',{key:cmd.key});break
      case 'scene':this.push('story',{key:cmd.key});break
      case 'codex':this.push('codex');break
    }
  }
  finish(){
    const p=this.top
    this.pop()
    if(p.memory||p.guardian)return
    if(p.then)this.g.after(p.then)
    this.command()
  }
  putOn(k:Gear,announce=true){
    const s=this.s
    if(!equip(s,k)){
      this.push('replace',{key:k})
      return
    }
    this.g.p.hp=Math.min(this.g.p.hp,hpMax(s))
    this.g.commit()
    if(announce)this.say(wearing(s,k)?'已装备':'已取下',.78)
    this.click('forge')
  }
  export(slot:number) {
    if(this.game?.s.slot===slot)this.g.commit()
    const s=this.book.get(slot)
    if(!s){this.say('这个栏位还没有记录。');return}
    const blob=URL.createObjectURL(new Blob([exportSave(s)],{type:'application/json'}))
    const a=document.createElement('a');a.href=blob
    const date=new Date(s.date||Date.now()).toISOString().slice(0,19).replace(/[:T]/g,'-')
    a.download='沉钟夜曲-'+(s.slot+1)+'-Lv'+s.level+'-'+date+'.json'
    document.body.appendChild(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(blob),30000)
    this.say('已请求下载存档文件。')
  }
  substitute(next:Save,action:'导入存档'|'取回旧档'|'重新启程'|'开始新周目',begin=false){
    const slot=next.slot
    const apply=()=>{
      if(!this.book.preserve(slot)){
        this.say('空间不足，无法备份。原有记录未更改。',3.6)
        return
      }
      if(begin){this.start(next,true);return}
      const written=this.book.save(next)
      this.sync();this.clear('title');this.push('slots',{index:slot})
      this.say(written?'已'+action+'，请查看第 '+(slot+1)+' 栏。':'只在本次游玩中有效，请导出存档。',2.5)
    }
    if(!this.book.get(slot)){apply();return}
    this.sync()
    this.push('confirm',{slot,save:next,key:action,index:1,yes:apply})
  }
  import(slot:number) {
    const input=document.getElementById('import') as HTMLInputElement
    const origin=this.top
    input.value='';this.importing=true
    input.oncancel=()=>{this.importing=false}
    const end=()=>setTimeout(()=>this.importing=false,300)
    window.addEventListener('focus',end,{once:true})
    input.onchange=async()=>{
      this.importing=false
      const file=input.files?.[0]
      if(!file)return
      try{
        const s=file.size<2000000?importSave(await file.text(),slot):null
        if(this.top!==origin||this.game)return
        if(!s){this.say('无法识别这份存档。原有记录未更改。');return}
        this.substitute(s,'导入存档')
      }catch{this.say('读取失败。请检查文件是否完整。')}
    }
    input.click()
  }
}

