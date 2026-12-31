import {exchange} from './registry.ts'
import type {Stage} from './ui.ts'
import {jewel,corners,fillet,ribbon,glint} from './bookwork.ts'
import {C,brush,text,caps,paragraph,keyText,panel,header,screenBase,rule,embers,chip} from './letter.ts'
import {rect,stroke,star,diamond,gradient,radial,backdrop,clipRect,images} from './draw.ts'
import {W,H,ease,mod,lerp,pad,timeText} from './math.ts'
import {difficulties,difficultyInfo,physicalMod,enemyMod} from './catalog.ts'
import {fresh,ngPlus} from './save.ts'
import {world} from './world.ts'
import {titleLatin} from './story.ts'
import type {Difficulty} from './model.ts'
import {remembered} from './recital.ts'
import {titleSky} from './titlefolio.ts'
import {layout} from './controls.ts'

export function titleScreen(ui:Stage) {
  const {view:c,top:p,t,pad:input}=ui
  const latest=ui.slots.filter(Boolean).sort((a,b)=>b!.date-a!.date)[0]
  const editions=titleSky(ui,latest??undefined)
  rect(c,0,0,223,H,gradient(c,0,0,223,0,'#01071562','#020d1f43','#050c1900'))
  rect(c,0,99,232,160,radial(c,112,175,108,'#07122fd9','#01091a80','#040a1c00'))
  rect(c,0,211,W,59,gradient(c,0,211,0,270,'#03061000','#04051430','#03051680'))
  if(ui.settings.particles>0)embers(c,t,p.cache.showing!==2,.79*ui.settings.particles)
  const px=115
  c.save();c.globalAlpha=ease(p.age*3.6)
  const y=21+(1-ease(p.age*1.68))*5
  const logo=images.logotype
  c.imageSmoothingEnabled=true
  c.shadowColor='#040919';c.shadowBlur=6*ui.sz;c.shadowOffsetY=1.4*ui.sz
  c.drawImage(logo,14,y,205,205*logo.height/logo.width)
  c.shadowOffsetY=c.shadowBlur=0
  caps(c,titleLatin,px,y+86,8.94,'#ffe3ae','center',1.76,145,'roman',.82)
  rule(c,21,y+86,28,C.rim);rule(c,181,y+86,28,C.rim)
  for(const d of [-1,1])diamond(c,px+d*68,y+86,1.17,C.gold)
  jewel(c,'mercy',px,y+98,96,7.63,.89)
  const sparkle=mod(t,7)
  if(sparkle<2.1){
    const x=22+sparkle*89
    star(c,x,y+40-11*Math.sin(sparkle*4),Math.abs(Math.sin(sparkle*6))*2.42,'#fff5d3',.12)
  }
  c.restore()
  const route=()=>{ui.sync();ui.push('slots',{index:latest?.slot||0})}
  const opts:[string,()=>void][]=[
    [latest?'继续旅程':'开始旅程',()=>{
      if(latest)ui.start(ui.book.get(latest.slot)!)
      else ui.push('new',{slot:0,index:1})
    }],['旅程记录',route],
    ['音乐室',()=>ui.push('music')],['系统设置',()=>ui.push('settings')]
  ]
  if(latest)opts.splice(1,0,['新的旅程',()=>{
    const k=ui.slots.findIndex(s=>!s)
    if(k<0)ui.push('slots',{key:'new'})
    else ui.push('new',{slot:k,index:1})
  }])
  const trial=!!latest&&remembered(ui.slots).length>0
  if(trial)opts.splice(3,0,['回声试炼',()=>ui.push('recital')])
  ui.list(opts.length,()=>opts[p.index][1]())
  const step=trial?16.88:latest?18.72:20.56,y0=trial?137:latest?141:147.6
  const target=y0+p.index*step
  const from=p.cache.cursor??target
  // The highlight changes immediately. Only the two steel pointers have
  // travel, so rapid input never leaves the selected word ambiguous.
  const travel=ui.settings.light?target:lerp(from,target,1-Math.exp(-ui.dt*31))
  p.cache.cursor=travel
  ribbon(c,px-76,target-8.31,152,16.64,.95)
  glint(c,px-42,target-7.27,84,t*1.17)
  for(const d of [-1,1]){
    const wobble=Math.sin(4*t)*1.17
    jewel(c,'sword',px+d*(53+wobble),travel,19.23,10.64,1,-d)
  }
  for(let i=0;i<opts.length;i++){
    const y=y0+i*step,h=p.index===i
    const s=opts[i][0]
    caps(c,s,px,y+.44,h?11.13:10.39,h?'#fff4d1':'#e1e4ea','center',h?1.77:1.33,81,'body',1.15)
    ui.row(i,px-71,y-step*.5,142,step)
  }
  if(latest&&p.index===0){
    const r=world[latest.current]
    if(r)text(c,world[latest.current].name+'    Lv. '+latest.level+'    '+timeText(latest.seconds),px,trial?237:232,7.12,'#d6c9af','center',169,1.45)
  }
  // Keep the title free of web navigation. The controller glyphs match the last device.
  const joy=input.device==='pad',has=!!input.pad
  if(input.device!=='touch'){
    keyText(c,'{up} {down} 选择      {ok} 确认',input,17,255,7.39,'#e3dbc7')
    if(joy||has){
      const device={xbox:'Xbox',ps:'PlayStation',switch:'Switch'}[layout(input.padID,ui.settings.glyphs)]
      text(c,device+' 手柄已连接',463,255,7.4,C.mint,'right',150,1.18)
    }
    else text(c,'按手柄任意键连接',463,255,7.64,'#dad9ce','right',125,1.1)
  }
  if(editions){
    const selected=p.cache.plate
    rect(c,191,244,98,25,radial(c,240,255,48,'#030718ba','#03071800'))
    const hint=input.device==='touch'?'◀  换画  ▶':'{left} {right} 换画'
    keyText(c,hint,input,240,254,7.08,'#e3dbc7','center',68)
    for(let i=0;i<=editions;i++)diamond(c,240+6.3*(i-editions*.5),262,i===selected?1.63:1.16,i===selected?C.gold:'#16253c','#dcb673',.36)
  }
  ui.onMore=()=>ui.fullScreen()
  ui.onMap=route
  ui.onBack=()=>ui.select(0)
}
export {slotsScreen,fileScreen} from './registry.ts'
export function newScreen(ui:Stage){
  const {view:c,top:p}=ui,plus=p.key==='plus'
  const modes:Difficulty[]=['story','normal','abyss']
  const subs=['STORY','VIGIL','ABYSS']
  screenBase(c,plus?'sisters':'prologue',.78)
  rect(c,0,26,W,213,gradient(c,0,0,W,0,'#050c1b9c','#080f1e15','#060f2304'))
  header(c,plus?'新周目':'选择难度','A NEW VOYAGE','记录 '+pad(p.slot+1))
  ui.list(3,()=>{
    const s=p.save,mode=modes[p.index]
    const next=plus&&s?ngPlus(s,p.slot,mode):fresh(p.slot,mode)
    ui.substitute(next,plus?'开始新周目':'重新启程',true)
  })
  for(let i=0;i<3;i++){
    const h=p.index===i,m=modes[i],hot=[C.gold,'#ade6f9','#ff9a9e'][i]
    const X=98+i*142
    const k='f'+i,base=+(p.index===i)
    const u=p.cache[k]=ui.settings.light?base:lerp(p.cache[k]??base,base,1-Math.exp(-ui.dt*17))
    const w=122+9*u,b=193+3.61*u,x=X-w/2,y=53-7*u,height=b-y
    const art=images.triptych,one=art.width/3
    c.save()
    rect(c,x-2,y-1,w+4,height+4,'#050819')
    clipRect(c,x,y,w,height)
    c.imageSmoothingEnabled=true
    c.drawImage(art,i*one+2,0,one-4,one*height/w,x,y,w,height)
    rect(c,x,y,w,height,gradient(c,x,b-73,x,b,'#05061d00','#080c1abd','#03061afc'))
    c.globalAlpha=(1-u)*.41
    rect(c,x,y,w,height,'#060d20')
    c.restore()
    const titleY=b-28.3
    brush(c,difficulties[m],X,titleY,20+2*u,h?C.vellum:C.silver,'center',84,2,1.68)
    caps(c,subs[i],X,b-11.4,6.79,h?hot:C.silver,'center',1.67,88,'roman',.78)
    fillet(c,x,y,w,height,h?C.gold:'#876e56')
    if(h){
      stroke(c,x-1.38,y-1.37,w+2.76,height+2.74,'#ffc87a',.37)
      corners(c,'quill',x,y,w,height,19.31,1)
      jewel(c,'plume',X,b+.18,27.3,9.43)
      glint(c,x,y,w,ui.t)
    }else corners(c,'ruby',x,y,w,height,11,.69)
    ui.row(i,X-68,y-3,136,height+6)
  }
  const mode=modes[p.index]
  const tuning={mode}
  const damage=Math.round(physicalMod(tuning)*100),hp=Math.round(enemyMod(tuning)*100)
  const desc=plus?'继承等级、武器、佩饰与调律。周目加成另计。':difficultyInfo[mode]
  text(c,desc,240,212.7,9.46,C.vellum,'center',434,.85)
  const pace=['出招较慢','标准节奏','出招更快'][p.index]
  const stats='所受伤害  '+damage+' %      ·      敌人生命  '+hp+' %      ·      '+pace
  text(c,stats,240,230,8.27,C.silver,'center',391,.97)
  ui.onX=d=>ui.navY(d)
  ui.foot('{ok} 启程    {back} 返回','{left} {right} 选择')
}
export function confirmScreen(ui:Stage){
  const {view:c,top:p}=ui
  if(p.save){exchange(ui);return}
  screenBase(c,ui.game?.room.zone||'prologue',.83)
  panel(c,102,72,276,121,C.rim,.99)
  caps(c,p.key,240,96,12,C.vellum,'center',.55,240)
  rule(c,154,108,172,C.edge,true)
  paragraph(c,p.then,240,124,234,8.81,C.silver,13,2,'center')
  const answer=(ok:boolean)=>{ui.pop();if(ok)p.yes?.();else p.no?.()}
  ui.list(2,()=>answer(p.index===0))
  ui.onX=i=>ui.navY(i)
  ui.onBack=()=>answer(false)
  for(let i=0;i<2;i++){
    const x=187+i*106,h=p.index===i
    if(h)chip(c,x-50,154,100,21)
    text(c,i?'返回':'确定',x,164,10.3,h?C.vellum:C.silver,'center')
    ui.row(i,x-50,150,100,28)
  }
  ui.foot('{ok} 确定    {back} 返回')
}
export {musicScreen} from './musicbox.ts'
