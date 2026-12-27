import type { Stage } from './ui.ts'
import { C,text,wrap,paragraph,rule,key,keyWidth,keyText,promptText,panel,portrait,header,screenBase,caps,corner,current,chip,embers,pointer } from './letter.ts'
import { R,rect,stroke,dot,ln,diamond,ring,star,glow,polygon,clipRect,gradient,backdrop,icon,images,darken,radial } from './draw.ts'
import { W,H,TAU,mod,clamp,sat,smooth,ease,timeText,pad } from './math.ts'
import { world } from './world.ts'
import { overview } from './game.ts'
import { gear,powers,entry,kindOf,monsters,weapons,arts,has,bosses } from './catalog.ts'
import {postscript} from './vows.ts'
import { prologue,endings,memories,direction,opening } from './story.ts'
import type { Gear,Line,Charm } from './model.ts'

function letterbox(ui:Stage,alpha=.61) {
  const {view:c}=ui
  rect(c,0,0,W,H,gradient(c,0,0,0,H,'#0107179e','#02061900','#060a1500','#0308145a'))
  rect(c,0,0,W,10,'#030611');rect(c,0,H-10,W,10,'#030611')
}
function crawl(ui:Stage,s:string,speed:number,delay=.05) {
  const p=ui.top
  const length=(p.full||ui.settings.texts>=2.98)?s.length:Math.max(0,Math.ceil((p.age-delay)*speed*ui.settings.texts))
  return [s.slice(0,length),length>=s.length] as const
}
function skipLabel(ui:Stage,s:string,action:()=>void) {
  const c=ui.view
  rect(c,374,6,106,18,gradient(c,374,6,480,6,'#03071a00','#02071ac4','#02071ae1'))
  keyText(c,s,ui.pad,468,15,7.02,C.silver,'right',83)
  ui.hit(382,0,98,29,action)
}
function advance(ui:Stage,done:boolean,length:number,last?:()=>void) {
  const p=ui.top
  if(!done){p.full=true;return}
  if(p.step<length-1){
    p.step++;p.age=0;p.full=false
    ui.audio.play('page',.67)
  }else if(last)last()
  else ui.finish()
}
export function cinema(ui:Stage) {
  const {view:c,top:p,t}=ui
  const intro=p.key==='intro'
  const details=endings[p.key]
  const coda=!intro&&ui.game?postscript(p.key,ui.s):undefined
  const last=coda&&p.step===details.lines.length
  const data=intro?prologue[p.step]:[details?.name,last?coda.line:details?.lines[p.step]]
  const [label,line]=data
  const len=intro?prologue.length:details.lines.length+Number(!!coda)
  const [s,done]=crawl(ui,line,25,.31)
  if(last&&p.cache.knocked!==p.step+1){
    p.cache.knocked=p.step+1
    ui.audio.play(coda.knock,.68)
  }
  const bg=intro?(p.step===1?'sisters':'prologue'):last?coda.bg:p.key==='duet'&&!p.step?'sisters':details.bg
  backdrop(c,bg,0,0,W,H)
  if(ui.settings.particles)embers(c,t,false,.52)
  const f=smooth(p.age*3.42)
  if(last||p.step===0||intro||p.key==='duet'&&p.step===1)darken(c,0,0,W,H,(1-f)*.65)
  rect(c,0,151,W,119,gradient(c,0,151,0,270,'#03081900','#030d2189','#030b1bee','#030815f2'))
  c.save();c.globalAlpha=p.full?1:f
  const x=240
  caps(c,label,x,188,12.2,C.gold,'center',1.17)
  rule(c,138,201,204,C.rim,true)
  paragraph(c,s,x,217,348,9.62,C.white,15.2,3,'center')
  c.restore()
  for(let i=0;i<len;i++)diamond(c,237+i*8-(len-1)*4,257,p.step===i?1.84:1.06,i===p.step?C.vellum:C.edge)
  const finish=()=>{
    if(intro){
      ui.s.flags.opened=true;ui.g.introTime=0;ui.g.commit()
      if(p.step===len-1)ui.swap('dialogue',{lines:opening})
      else ui.finish()
    }
    else ui.swap('credits',{key:p.key})
  }
  const skip=()=>{
    if(intro){ui.s.flags.opened=true;ui.g.introTime=0;ui.g.commit();ui.finish()}
    else ui.swap('credits',{key:p.key})
  }
  ui.onAccept=()=>advance(ui,done,len,finish)
  ui.onMenu=ui.onBack=skip
  ui.onMore=skip
  skipLabel(ui,'{menu} 跳过',skip)
  keyText(c,'{ok} 继续',ui.pad,461,253,7.37,C.silver,'right')
}
export function dialogue(ui:Stage) {
  const {view:c,top:p,t}=ui
  const line=p.lines[p.step]
  if(!line){ui.finish();return}
  const face=line.face||'', paper=face==='paper'||face==='sign'
  const [s,done]=crawl(ui,line.text,34,.047)
  if(line.art&&images[line.art]){
    // Give both faces room in the split-level childhood memory.
    backdrop(c,line.art,0,line.art==='pledge'?-12:0,W,H)
    if(ui.settings.particles)embers(c,t,false,.33)
    if(line.art!==p.lines[p.step-1]?.art)darken(c,0,0,W,H,.46*(1-smooth(p.age*3.52)))
  }
  if(line.bell&&p.cache.knocked!==p.step+1){
    p.cache.knocked=p.step+1
    ui.audio.play(({one:'knock',two:'pairKnock',three:'threeKnocks',watch:'watch'} as const)[line.bell],.8)
  }
  letterbox(ui)
  const skip=()=>ui.finish()
  if(paper){
    darken(c,0,0,W,H,.42)
    const w=304,h=126,x=88,y=70
    panel(c,x,y,w,h,'#caaa71',.98,1)
    icon(c,face==='paper'?'verse':'ore',x+24,y+23,19)
    text(c,line.who,x+42,y+23,12,C.gold)
    rule(c,x+13,y+39,w-26,C.edge,true)
    paragraph(c,s,x+23,y+57,w-46,9.48,C.vellum,15.23,4)
    keyText(c,'{ok} '+(p.step===p.lines.length-1?'合上':'翻页'),ui.pad,x+w-19,y+h-16,7.39,C.silver,'right')
  }else{
    const left=!!line.side||face==='hero',x=22
    const illustrated=!!line.art
    const y=illustrated?195:ui.g.p.y-ui.g.camera.y>=165?28:178
    const h=illustrated?64:78
    const speakerX=left?119:39,plateX=left?25:376
    if(y>100)rect(c,0,y-31,W,H-y+31,gradient(c,0,y-31,0,270,'#04091800','#03091dad','#010611ef'))
    else rect(c,0,0,W,132,gradient(c,0,0,0,132,'#010611bd','#03091d91','#04091800'))
    panel(c,x,y,436,h,C.rim,.924)
    portrait(c,face,plateX,y-5,79,h+2,left,true)
    const xx=left?119:39
    text(c,line.who,speakerX,y+14,10.77,C.gold,'left',219)
    rule(c,xx-8,y+24,332,C.edge)
    paragraph(c,s,xx,y+38,315,9.83,C.white,14.51,illustrated?2:3)
    for(let i=0;i<p.lines.length;i++)diamond(c,xx+315-i*6,y+14,i===p.lines.length-1-p.step?1.62:.93,i===p.lines.length-1-p.step?C.gold:C.dusk)
    if(done){
      const tx=left?438:358,ty=y+h-9+Math.sin(t*4.82)*1.13
      polygon(c,[tx-3.15,ty-1.8,tx+3.15,ty-1.8,tx,ty+1.8],C.gold)
    }
  }
  ui.onAccept=()=>advance(ui,done,p.lines.length)
  ui.onAlt=ui.onAccept
  ui.onMenu=ui.onMore=ui.onBack=skip
  skipLabel(ui,'{ok} 继续    {menu} 跳过',skip)
}
export function relic(ui:Stage){
  const {view:c,top:p}=ui,k=p.key,r=entry(k),power=k in powers,wear=k in gear
  const color=r.color
  const f=p.age
  const y=82+Math.sin(f*2.51)*1.46
  darken(c,0,0,W,H,.76)
  rect(c,0,13,W,205,radial(c,240,91,162,color+'28',color+'0c',color+'00'))
  for(let j=0;j<28;j++){
    const a=j*TAU/28+f*.075
    const len=j%2?65:83
    const x=240+Math.cos(a)*len,yy=y+Math.sin(a)*len
    const n=(.08+.05*Math.cos(f+j))
    c.save();c.globalAlpha=n
    polygon(c,[240+Math.cos(a-.068)*21,y+Math.sin(a-.068)*21,x,yy,240+Math.cos(a+.068)*21,y+Math.sin(a+.068)*21],color)
    c.restore()
  }
  for(let i=0;i<3;i++){
    const radius=(28+i*4)*ease(f*4.6)
    ring(c,240,y,radius,color+'bd',i?.26:.51)
    for(let j=0;j<4;j++){
      let a=j*TAU/4+f*(i?.39:-.56)+i*.41
      diamond(c,240+Math.cos(a)*radius,y+Math.sin(a)*radius,1.43,color)
    }
  }
  glow(c,240,y,51,color,.54)
  icon(c,k,240,y,42*ease(f*4.88))
  const name=power?'能力觉醒':wear?['获得武器','习得奏术','获得佩饰'][['weapon','art','charm'].indexOf(kindOf(k as Gear))]:'获得物品'
  caps(c,name,240,30,9.25,C.vellum,'center',1.64)
  text(c,r.name,240,138,15.8,color,'center',268,1.55)
  rule(c,133,152,214,C.gold,true)
  paragraph(c,r.detail,240,168,301,9.24,C.white,13.7,2,'center')
  if(r.effect)keyText(c,r.effect,ui.pad,240,195,8.32,C.vellum,'center',335)
  const finish=()=>ui.finish()
  ui.onAccept=ui.onBack=ui.onMenu=finish
  const act=()=>{
    finish()
    if(wear)ui.putOn(k as Gear)
  }
  if(wear)ui.onMore=act
  keyText(c,wear?'{more} 立即装备      {ok} 收下':'{ok} 继续',ui.pad,240,234,8.8,C.gold,'center')
  if(wear)ui.hit(146,217,104,35,act)
}
export function death(ui:Stage){
  const {g,view:c,s,top:p}=ui
  darken(c,0,0,W,H,.71)
  const name=g.boss&&monsters[g.boss.kind]
  caps(c,'潮声渐远',240,60,18.42,'#ffb7a1','center',2.68)
  rule(c,120,83,240,C.rim,true)
  const tip=name?name.tip:'已经找到的宝物、记录和地图都会保留。'
  paragraph(c,tip,240,103,316,9,C.silver,14,2,'center')
  const choices=[g.boss?'再次挑战':'从本室入口重试','回到 '+world[s.rest].name,'返回标题']
  ui.list(3,()=>{
    if(p.index===2){ui.leave();return}
    ui.escape();g.rewind(p.index===0?'retry':'rest')
  })
  ui.onBack=()=>ui.select(0)
  for(let i=0;i<choices.length;i++){
    const y=148+i*23,h=p.index===i
    if(h)chip(c,157,y-10,166,20)
    text(c,choices[i],240,y,10.5,h?C.vellum:C.silver,'center')
    ui.row(i,155,y-11,170,22)
  }
  keyText(c,'{ok} 确认',ui.pad,240,229,7.66,C.sub,'center')
}
export function finalChoice(ui:Stage){
  const {view:c,g,s,top:p}=ui,sea=p.key==='duetChoice'
  const trueEnd=g.finales(true).includes('duet')
  const choices:[string,string,()=>void][]=[]
  if(!sea){
    choices.push(['交出自己的名字','让洛笙回到岸上。',()=>g.ending('toll')],
    ['回到渡船','把两把音叉带回外港，去找钟底的海。',()=>g.ending('ferry')])
  }else{
    if(trueEnd)choices.push(['与洛笙合奏','翻到最后一页，等所有人都开口。',()=>g.ending('duet')])
    choices.push(['让海带走钟声','带妹妹回家，让潮水送未归的人远行。',()=>g.ending('tide')])
  }
  choices.push(['还没准备好','继续探索。',()=>{}])
  screenBase(c,sea?'sisters':'watch',.63)
  panel(c,81,46,318,169,C.rim,.9)
  text(c,sea?'最后一小节':'第十三钟',240,69,14.6,C.gold,'center')
  rule(c,132,86,216,C.edge,true)
  const n=choices.length
  for(let i=0;i<n;i++){
    const y=105+i*24,h=i===p.index
    if(h)chip(c,137,y-10,206,20)
    text(c,choices[i][0],240,y,10.6,h?C.vellum:C.silver,'center')
    ui.row(i,138,y-12,204,24)
  }
  ui.list(n,()=>{ui.pop();choices[p.index][2]();ui.command()})
  text(c,choices[p.index][1],240,181,8.83,C.silver,'center',284)
  if(sea&&!trueEnd)text(c,'乐谱 '+s.verses+'/4   ·   '+(s.flags.restored?'铭牌已归还':'还有名字没能回家'),240,199,7.72,C.rim,'center')
  else text(c,'结局后可读取这段旅程，继续探索。',240,199,7.81,C.sub,'center')
  ui.foot('{ok} 选择    {back} 返回')
}
export function credits(ui:Stage){
  const {view:c,s,top:p}=ui,detail=endings[p.key]
  const a=overview(s)
  screenBase(c,detail.bg,.66)
  embers(c,ui.t,false,.7)
  caps(c,'终曲',240,27,9.43,C.gold,'center',3.17)
  caps(c,detail.name,240,49,18.46,C.vellum,'center',1.83)
  caps(c,detail.latin,240,68,7.75,C.gold,'center',1.97)
  rule(c,113,82,254,C.rim,true)
  const stats=[['航行时间',timeText(s.seconds)],['地图探索',a.percent.toFixed(1)+' %'],['守门人',a.boss+' / '+a.bossTotal],['宝藏',a.loot+' / '+a.treasures],['格返',s.parries+' 次'],['最高连击',s.bestChain+' 段']]
  for(let i=0;i<stats.length;i++){
    const x=161+i%2*158,y=101+Math.floor(i/2)*17
    text(c,stats[i][0],x-54,y,8.23,C.silver);text(c,stats[i][1],x+52,y,8.78,C.gold,'right')
  }
  rule(c,113,154,254,C.rim,true)
  text(c,'沉钟夜曲   ·   DROWNED VESPERS',240,173,9.1,C.vellum,'center')
  text(c,'设计与实现  Codex     插画  OpenAI Image     音乐  Sound',240,190,7.86,C.silver,'center')
  text(c,'谢谢你，为他们把这一小节听完。',240,213,9.6,C.gold,'center')
  ui.onAccept=()=>ui.leave()
  ui.onBack=()=>{ui.finish();ui.say('可以继续探索，或在标题的「旅程记录」开启新周目。',3.6)}
  ui.foot('{ok} 返回标题    {back} 继续探索','已记录结局  '+s.endings.length+' / 3')
}

