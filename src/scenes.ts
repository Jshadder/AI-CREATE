import type { Stage } from './ui.ts'
import {cue,reveal,reader,leaf,pageTitle} from './pages.ts'
import {jewel,corners,fillet,glint,rosette} from './bookwork.ts'
import { C,text,brush,wrap,paragraph,rule,key,keyWidth,keyText,promptText,panel,portrait,header,screenBase,caps,corner,current,chip,embers,pointer } from './letter.ts'
import { R,rect,stroke,dot,ln,diamond,ring,star,glow,polygon,clipRect,gradient,backdrop,icon,images,darken,radial } from './draw.ts'
import { W,H,TAU,mod,clamp,sat,smooth,ease,timeText,pad } from './math.ts'
import { world } from './world.ts'
import { overview } from './game.ts'
import { gear,powers,entry,kindOf,monsters,weapons,arts,has,bosses } from './catalog.ts'
import {Rehearsal,moveTitles} from './rehearsal.ts'
import {counsel} from './coach.ts'
import {postscript} from './vows.ts'
import { prologue,endings,memories,direction,opening } from './story.ts'
import type { Gear,Line,Charm } from './model.ts'

function letterbox(ui:Stage,alpha=.61) {
  const {view:c}=ui
  rect(c,0,0,W,H,gradient(c,0,0,0,H,'#0107179e','#02061900','#060a1500','#0308145a'))
  rect(c,0,0,W,10,'#030611');rect(c,0,H-10,W,10,'#030611')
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
  const [n,done]=cue(ui,line,25,.31)
  if(last&&p.cache.knocked!==p.step+1){
    p.cache.knocked=p.step+1
    ui.audio.play(coda.knock,.68)
  }
  const bg=intro?(p.step===1?'sisters':'prologue'):last?coda.bg:p.key==='duet'&&!p.step?'sisters':details.bg
  backdrop(c,bg,0,0,W,H)
  if(ui.settings.particles)embers(c,t,false,.52)
  const f=smooth(p.age*3.42)
  if(last||p.step===0||intro||p.key==='duet'&&p.step===1)darken(c,0,0,W,H,(1-f)*.65)
  if(!p.cache.hide){
    rect(c,0,142,W,128,gradient(c,0,142,0,270,'#03081900','#01091b98','#020717f5','#03061af5'))
    c.save();c.globalAlpha=p.full?1:f
    brush(c,label,240,181.6,17.28,C.vellum,'center',223,1.93,1.56)
    jewel(c,'mercy',240,198,141,9.02)
    reveal(c,line,n,240,215,348,10.39,15.2,3,C.white,'center','body',.91)
    c.restore()
    for(let i=0;i<len;i++){
      const x=240+i*10-(len-1)*5
      diamond(c,x,257,p.step===i?2.26:1.47,i===p.step?C.gold:C.night,C.rim,.42,1.34)
      if(i===p.step)star(c,x,257,1.57,C.white)
    }
  }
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
  reader(ui,skip,true)
  if(!p.cache.hide)keyText(c,'{ok} 继续',ui.pad,461,253,7.37,C.silver,'right')
}
export function dialogue(ui:Stage) {
  const {view:c,top:p,t}=ui
  const line=p.lines[p.step]
  if(!line){ui.finish();return}
  const face=line.face||'',paper=face==='paper'||face==='sign'
  const [n,done]=cue(ui,line.text,paper?36:33,.047)
  const art=line.art||p.memory?.art
  const illustrated=!!art
  if(art&&images[art]){
    // The two faces straddle the waterline in this picture.
    const offset=p.cache.hide?0:art==='pledge'?-12:art==='twoHands'?-9:0
    backdrop(c,art,0,offset,W,H)
    if(ui.settings.particles&&!ui.settings.light&&!p.cache.hide)embers(c,t,false,.29)
    if(art!==(p.lines[p.step-1]?.art||(p.step?p.memory?.art:undefined))&&!p.full&&!p.cache.hide)darken(c,0,0,W,H,.37*(1-smooth(p.age*4.47)))
  }
  if(line.bell&&p.cache.knocked!==p.step+1){
    p.cache.knocked=p.step+1
    ui.audio.play(({one:'knock',two:'pairKnock',three:'threeKnocks',watch:'watch'} as const)[line.bell],.8)
  }
  const skip=()=>ui.finish()
  ui.onAccept=()=>advance(ui,done,p.lines.length)
  ui.onAlt=ui.onAccept
  ui.onMenu=ui.onMore=ui.onBack=skip
  if(p.cache.hide){reader(ui,skip,false,true);return}
  letterbox(ui)
  if(paper){
    darken(c,0,0,W,H,.56)
    const w=306,h=144,x=88,y=61
    leaf(c,x,y,w,h)
    pageTitle(c,line.who,x,y,w,pad(p.step+1)+' / '+pad(p.lines.length))
    if(face==='paper')jewel(c,'seal',x+w-9,y+h-15,26)
    else jewel(c,'bookmark',x+w-15,y+17,10)
    reveal(c,line.text,n,x+26,y+52,w-49,10.79,15.3,5,'#391f1d','left',face==='paper'?'diary':'body',0)
    keyText(c,'{ok} '+(p.step===p.lines.length-1?'合上':'翻页'),ui.pad,x+w-34,y+h-15,7.92,'#47241e','right')
    if(done&&p.step<p.lines.length-1)diamond(c,x+25,y+h-15,2.4,'#8c391f')
  }else{
    const hero=!!line.side||face==='hero',x=21
    const y=illustrated?195:ui.g.p.y-ui.g.camera.y>=165?33:177
    const h=illustrated?63:78
    const xx=hero?118:39
    const tone=face==='hero'?C.gold:line.who==='绯'?'#ff988d':C.vellum
    if(y>100)rect(c,0,y-31,W,H-y+31,gradient(c,0,y-31,0,270,'#04091800','#03091d8a','#010611e8'))
    else rect(c,0,0,W,138,gradient(c,0,0,0,138,'#010611a2','#03091d91','#04091800'))
    const width=438
    if(illustrated){
      rect(c,x,y,width,h,gradient(c,x,y,x+width,y,'#07091bdd','#091329f2','#0a142af2','#07091bde'))
      fillet(c,x,y,width,h,'#936b4c')
      corners(c,'quill',x,y,width,h,13.43)
    }else panel(c,x,y,width,h,C.rim,.961,4)
    const pw=illustrated?72:79
    const plateX=hero?28:452-pw
    const drawn=portrait(c,face,plateX,y-5,pw,h+2,hero,true)
    if(!drawn)jewel(c,'waxing',plateX+pw*.5,y+31,40)
    brush(c,line.who,xx,y+13.21,13.36,tone,'left',223,.59,1.27)
    const grad=gradient(c,xx-7,0,xx+320,0,'#b18d5e22','#bfa57fbb','#b18d5e66','#b18d5e0b')
    ln(c,xx-7,y+24,xx+324,y+24,grad,.54)
    diamond(c,xx-3,y+24,1.23,C.rim)
    reveal(c,line.text,n,xx,y+36.3,315,10.14,14.56,illustrated?2:3,C.white)
    for(let i=0;i<p.lines.length;i++){
      const active=i===p.step
      diamond(c,xx+315-(p.lines.length-1-i)*6.69,y+12.95,active?1.91:1.15,active?C.gold:i<p.step?C.rim:'#080e21',C.rim,.4,1.18)
    }
    if(done){
      const tx=hero?441:359,ty=y+h-11+(ui.settings.light?0:Math.sin(t*4.82)*1.32)
      polygon(c,[tx-3.15,ty-1.8,tx+3.15,ty-1.8,tx,ty+1.8],C.gold)
      diamond(c,tx,ty-4.52,.92,C.rim)
    }
  }
  reader(ui,skip,false,illustrated)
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
  const {g,view:c,s,top:p,t}=ui
  const fall=g.lastStrike
  const move=fall&&moveTitles(fall.kind)[fall.move]
  const title=fall&&monsters[fall.kind].name
  const hint=fall?counsel(fall):'已经找回的宝物和记忆都会保留。点亮过的灯依旧会为你指路。'
  const x=342
  const retry=()=>{ui.escape();g.rewind('retry')}
  const rest=()=>{ui.escape();g.rewind('rest')}
  const choices:[string,()=>void][]=[[g.boss?'再次挑战':'从本室入口重试',retry]]
  if(fall&&move)choices.push(['练习「'+move+'」',()=>{
    p.index=0
    ui.push('training',{rehearsal:new Rehearsal(s,ui.settings,{kind:fall.kind,move:fall.move,late:fall.phase>1,origin:fall})})
  }])
  choices.push(['回到 '+world[s.rest].name,rest],['返回标题',()=>ui.leave()])
  ui.list(choices.length,()=>choices[p.index][1]())
  ui.onBack=()=>ui.select(0)
  c.save()
  c.globalAlpha=sat(.14+p.age*2.6)
  backdrop(c,'sunken',0,0,W,H)
  rect(c,200,0,280,H,gradient(c,200,0,W,0,'#06122800','#03091e26','#05081949'))
  if(!ui.settings.light){
    for(let i=0;i<33;i++){
      const z=.41+(i%6)*.135
      const xx=mod(19+i*78.96,248)+Math.sin(t*.85+i*7)*5,y=H-mod(i*56.46+t*z*13,H)
      const u=sat((240-y)/60)*sat(y/33)
      ring(c,xx,y,z*1.45,'rgba(181,237,255,'+.37*u+')',.33)
      dot(c,xx+z*.5,y-z*.78,z*.46,'rgba(243,251,253,'+.74*u+')')
    }
    const a=.5+.5*Math.sin(t*3.24)
    glow(c,148,149,22,'#ffd461',.12+a*.12)
    star(c,148,148,1.48+a*2.8,'#fff6c7',t*.49)
  }
  brush(c,'潮声渐远',x,34,22.2,'#ffe5b3','center',212,3.2)
  jewel(c,'mercy',x,54,181,13,.89)
  const note=fall&&move?title+'   /   '+move:g.room.name
  text(c,note,x,73,9.5,fall&&!g.lastParryable?'#ffabaa':C.gold,'center',207,1)
  paragraph(c,hint,x,91,210,8.76,C.silver,12.36,3,'center','diary')
  const gap=24,y0=choices.length===3?151:138
  for(let i=0;i<choices.length;i++){
    const y=y0+i*gap,h=i===p.index
    if(h)current(c,x-94,y-10.2,188,20.4,t)
    text(c,choices[i][0],x,y,10.32,h?C.vellum:C.silver,'center',158,1.26)
    ui.row(i,x-94,y-11.91,188,23.82)
  }
  rule(c,x-91,228,182,C.rim,true)
  keyText(c,'{ok} 确认      {back} 选中重试',ui.pad,x,245,8.1,C.sub,'center',186)
  c.restore()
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

