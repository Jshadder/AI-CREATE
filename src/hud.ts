import {frames as spritePage} from './frames.ts'
import {bestiary} from './bestiary.ts'
import {combatNumber} from './figures.ts'
import type { Stage } from './ui.ts'
import type { Ctx } from './draw.ts'
import { R,canvas,rect,ln,stroke,star,dot,polygon,diamond,gradient,ring,glow,ellipse,icon,clipRect,backdrop } from './draw.ts'
import { W,H,clamp,sat,TAU,lerp,mod,smooth,ease,rnd } from './math.ts'
import { zones,monsters,weapons,arts,has,entry,hpMax,mpMax,needed,MAX_LEVEL,cost,flaskMax } from './catalog.ts'
import { bossName, phaseCuts } from './boss.ts'
import { C,text,measure,wrap,rule,key,keyText,keyWidth,panel,chip,fillMeter,corner,portrait,paragraph,caps } from './letter.ts'
import { practiceHelp } from './schoolpaint.ts'
import { mini } from './chart.ts'

import {heroBar} from './masthead.ts'
import {goldwork,enamel,chasedRail,setting} from './metal.ts'

function popups(ui:Stage,cx:number,cy:number){
  const {view:c,g,s}=ui
  c.save()
  for(const n of g.pops){
    const u=n.age/n.life
    c.globalAlpha=sat(4.5*(1-u))
    const x=clamp(n.x-cx,22,W-22)
    const floor=x<167||x>389?48:12
    const y=clamp(n.y-cy-ease(u*2)*9,floor,241)
    if(combatNumber(c,n.text,x,y,n.size,n.color,u,ui.settings.light))continue
    const size=n.size*(1+Math.max(0,1-u*5)*.18)
    text(c,n.text,x,y,size,n.color,'center',118,1.48)
  }
  c.restore()
  if(g.p.streak>=4&&g.p.noteTime>0){
    const x=21,y=59
    c.save();c.globalAlpha=sat(g.p.noteTime*3)
    text(c,g.p.streak,x,y,13.4,C.vellum,'center',26,1.66)
    text(c,'连击',x+15,y+1,7.6,C.gold,'left',31,1.2)
    c.restore()
  }
  const t=g.animTime
  let y=ui.settings.minimap&&!g.fight?44:12
  for(const m of g.toasts.slice(-2).reverse()){
    const x=W-11+(1-ease(m.age*6))*54
    const col=m.tone||C.gold
    const desc=m.desc||'',w=clamp(Math.max(measure(c,m.title,8.9),measure(c,desc,7.16))+29,78,181)
    const h=desc?30:18
    const left=x-w
    c.save()
    c.globalAlpha=sat((m.life-m.age)*3.2)*sat(m.age*11)
    rect(c,left-9,y,w+9,h,gradient(c,left-9,y,x,y,'#03081900','#070e23ce','#081324f2','#0b142aeb'))
    rule(c,left-16,y,w+28,C.rim);rule(c,left-16,y+h,w+28,C.edge)
    text(c,m.title,x-9,y+(desc?9.4:9.5),8.8,col,'right',w-27,1)
    if(desc)text(c,desc,x-9,y+21.3,7.18,C.silver,'right',w-25)
    if(m.icon){
      glow(c,left+5,y+h*.5,18,col,.32)
      icon(c,m.icon,left+5,y+h*.5,16)
    }
    c.restore();y+=h+4
  }
  if(g.saveFlash>0&&!g.fight) {
    c.save();c.globalAlpha=sat(g.saveFlash*2.74)
    ring(c,457,251,5,C.gold,.65,t*5,t*5+4.9)
    star(c,457,251,3,C.gold,t*2.45)
    text(c,'已记录',448,251,7.2,C.vellum,'right',48,1.2)
    c.restore()
  }
}
function titles(ui:Stage) {
  const {view:c,g}=ui,p=g.p,r=g.room,z=zones[r.zone]
  c.save()
  if(g.newArea>0&&!g.fight){
    const u=1-g.newArea/3.18
    c.globalAlpha=smooth(u*5.2)*smooth(g.newArea*1.42)
    const x=W/2,y=59-ease(u*4)*3
    rect(c,x-101,y-20,202,45,gradient(c,x-101,y,x+101,y,'#040a1a00','#0712288f','#060d20a8','#07122889','#07091e00'))
    rule(c,x-88,y-14,176,z.light,true)
    rule(c,x-88,y+21,176,z.light,true)
    caps(c,z.name,x,y-.1,15,C.vellum,'center',2.58,162)
    caps(c,z.english,x,y+12,5.6,z.light,'center',1.25,149)
  }else if(g.roomTitle>0&&!g.fight){
    c.globalAlpha=smooth((2.1-g.roomTitle)*7)*smooth(g.roomTitle*1.96)
    const x=W/2
    rect(c,x-71,7,142,24,gradient(c,x-71,0,x+71,0,'#070f2200','#070b1aa6','#070f2200'))
    text(c,r.name,x,18,9,C.white,'center',121,1.08)
    rule(c,x-49,26,98,C.gold,true)
  }
  c.restore()
}
function prompts(ui:Stage,cx:number,cy:number){
  const {view:c,g,pad}=ui,p=g.p
  if(g.focus&&!g.fight&&!g.dead&&!g.victory){
    const str='{use} '+g.prompt()
    const w=keyText(c,str,pad,0,0,8.03,C.vellum,'center',145,false)+17
    const x=clamp(g.focus.x-cx,w*.5+6,W-w*.5-6)
    const y=clamp(g.focus.y-cy-64,51,H-45)
    rect(c,x-w*.5,y-10,w,18,'#060c20ed')
    stroke(c,x-w*.5,y-10,w,18,'#d6b175cb',.49)
    keyText(c,str,pad,x,y-.65,8.03,C.white,'center',145)
    const b=y+10.38+Math.sin(ui.t*4)*.89
    polygon(c,[x-2.71,b,x+2.71,b,x,b+2.82],C.gold)
    ui.hit(x-w*.5,y-12,w,26,()=>{if(g.focus&&!g.p.swing)g.use(g.focus)})
  }
  const a=g.lockScore
  const message=a?.response?'两柄剑在同一拍落下':a?.high&&p.y>174?'{jump} 跃上短台    ·    {parry} 在金环内格返':a&&(g.s.mode==='story'||a.misses>=3)?'可按住 {parry}  等绯的剑光到来':'剑光靠近金环时按 {parry} 格返'
  const notice=a?{text:message,time:1}:g.info.time>0?g.info:g.tip
  if(notice.time>0&&!g.fight&&notice.text){
    const w=keyText(c,notice.text,pad,0,0,8.65,C.white,'center',338,false)+39
    const y=248
    c.save();c.globalAlpha=sat(notice.time*3.25)
    rect(c,W*.5-w*.5-12,y-12,w+24,24,gradient(c,W*.5-w*.5-11,y,W*.5+w*.5+11,y,'#03071500','#030717ed','#050e21f0','#030717eb','#03071500'))
    rule(c,W*.5-w*.5,y-11,w,C.rim);rule(c,W*.5-w*.5,y+11,w,C.edge)
    keyText(c,notice.text,pad,W*.5,y,8.65,C.vellum,'center',338)
    c.restore()
  }
}
type BattlePlaque={key:string,c:Ctx}
let bossPlaque:BattlePlaque|undefined
function bossBar(ui:Stage){
  const {view:c,g}=ui,b=g.boss
  if(!b)return
  const fade=g.victory?sat(g.victory):ease(g.fightTime*3)
  const life=ui.vitals.enemies.get(b)
  if(!life||fade<=0)return
  c.save();c.globalAlpha=fade
  const name=monsters[b.kind].name
  const x=110,y=249.75,w=260,mid=y+2.8
  const h=5.57
  const sz=ui.sz
  if(!bossPlaque||bossPlaque.c.canvas.width!==360*sz){
    const brush=canvas(360*sz,44*sz)
    brush.setTransform(sz,0,0,sz,-60*sz,-226*sz)
    brush.imageSmoothingEnabled=true
    bossPlaque={c:brush,key:''}
  }
  const key=b.kind+'|'+life.limit+'|'+life.target
  const steady=!life.active&&fade>=1
  const plaque=(c:Ctx)=>{
    const tx=240-6*smooth(1-fade)
    rect(c,57,227,366,42,gradient(c,57,229,423,229,'#06091c00','#080e1d9e','#060717ec','#0a101fb6','#06091c00'))
    caps(c,name,tx,238.49,10.26,C.vellum,'center',1.02,148)
    const span=Math.min(103,w*.5-measure(c,name,10.3)*.5-name.length*.5-7)
    for(const d of [-1,1]){
      const xx=d<0?x:x+w
      rule(c,d<0?xx+2:xx-span-2,238.9,span,'#daa565',true)
    }
    chasedRail(c,x,y,w,h,true)
    enamel(c,x,y,w,h,life,ui.settings.light||ui.settings.flash<=.15,fade)
    for(const d of [-1,1]){
      const xx=d<0?x:x+w
      goldwork(c,'skull',xx+d*9.77,mid,21)
      if(life.effect>0)glow(c,xx+d*9.77,mid,14,'#ff5e1d',life.effect*.54)
    }
    const yy=y+9.17
    ln(c,x+1,yy,x+w-1,yy,'#040511',2.55)
    ln(c,x+1,yy,x+w-1,yy,'#51313a',1.26)
    for(const cut of phaseCuts(b!.kind)){
      const xx=x+w*cut
      ln(c,xx,y-.5,xx,y+h,C.ink,1.2)
      ln(c,xx+.55,y,xx+.55,y+h,'#ffeebd92',.36)
      setting(c,xx,y+h+1,1.78,life.ratio>cut?'#ffd878':'#76132f',1.31)
    }
  }
  if(steady){
    const q=bossPlaque
    if(q.key!==key){
      q.c.clearRect(60,226,360,44)
      plaque(q.c)
      q.key=key
    }
    c.drawImage(q.c.canvas,60,226,360,44)
  }else plaque(c)
  const yy=y+9.17,u=sat(b.stagger)
  if(u>0){
    const xx=x+1+(w-2)*u
    const col=u>.83?'#fff0b3':'#ffbf65'
    ln(c,x,yy,xx,yy,gradient(c,x,yy,xx,yy,'#b55f35','#f5ad60',col),1.27)
    diamond(c,xx,yy,1.59,col)
    if(u>.83)glow(c,xx,yy,9,'#ffd458',.54+Math.sin(ui.t*8)*.19)
  }
  if(b.stun>.08){
    const w=59
    rect(c,240-w*.5,219,w,12,gradient(c,211,219,269,219,'#39202900','#6f3030ef','#39202900'))
    caps(c,'失衡',240,225,7.8,C.gold,'center',1.2)
  }
  c.save()
  if(g.callout.time>0){
    c.globalAlpha*=sat(g.callout.time*3)
    rect(c,168,39,144,23,gradient(c,168,0,312,0,'#100b1f00','#180f21dd','#100b1f00'))
    text(c,g.callout.text,240,50,11.26,C.gold,'center',143,1.27)
    rule(c,194,59,92,C.rim)
  }
  c.restore()
  if(b.state==='wind'&&ui.settings.hint){
    const danger=b.glow===2
    const str=bossName(b)+(danger?'  ·  闪避':'  ·  可格返')
    const w=measure(c,str,8.06)+17
    rect(c,465-w,12,w,18,'#060619b7')
    text(c,str,457,21,8.19,danger?'#ff9696':C.gold,'right',119,1.11)
  }
  c.restore()
}
// Use the maximum of the active poses. A long spear or a rising wing must
// not cross the gauge or make it bob as the cel changes.
const gaugeHeights=new Map<string,number>()
function clearance(kind:string){
  const previous=gaugeHeights.get(kind)
  if(previous)return previous
  let top=0
  for(let i=0;i<6;i++){
    const f=spritePage[kind+i]||bestiary[kind+i]
    if(f)top=Math.max(top,f[5]/f[6])
  }
  gaugeHeights.set(kind,top)
  return top
}
function bloodMarks(ui:Stage,cx:number,cy:number){
  const g=ui.g,c=ui.view
  if(!ui.settings.bar||g.travel)return
  for(const m of g.mobs){
    if(m.boss||m.hp>=m.maxHP||m.dead||m.hp<=0)continue
    const meter=ui.vitals.enemies.get(m)
    const vet=m.spawn.veteran
    const head=clearance(m.kind)*(vet?1.14:1)
    const x=R(m.x-cx),y=R(m.y-cy-Math.max(head+6.54,m.h+(vet?24:9)))
    if(!meter||x<0||x>W||y<3||y>H-3)continue
    const w=clamp(m.w*.899+4,21,39),l=x-w/2,r=l+w
    const amount=Math.max(.74,w*meter.ratio)
    const gold=vet?'#ffdb75':'#d5ad72'
    const gap=sat(meter.echo/meter.limit)
    c.save();c.globalAlpha*=m.state==='wind'?.74:.94
    polygon(c,[l-3.5,y+1,l-.63,y-.98,r+.63,y-.98,r+3.5,y+1,r+.63,y+3,l-.63,y+3],
      '#140f21','#06061ab9',.65)
    c.fillStyle='#3a182e';c.fillRect(l,y,w,1.99)
    if(gap>meter.ratio){
      c.fillStyle='#ffe39e';c.fillRect(l,y,w*gap,1.98)
    }
    c.fillStyle=gradient(c,x,y,x,y+2.12,'#ffbe7b','#ef534a','#8c1236')
    c.fillRect(l,y,amount,2.12)
    ln(c,l-.2,y-.55,r+.2,y-.55,vet?'#dfab47':'#b8986f',.41)
    ln(c,l-.2,y+2.52,r+.2,y+2.52,'#c091568f',.43)
    ln(c,l+amount-.26,y,l+amount-.26,y+1.96,'#ffe6a9',.42)
    for(const xx of [l-1.31,r+1.31]){
      diamond(c,xx,y+1.02,1.27,'#6c3726',gold,.38,1.37)
      diamond(c,xx,y+.94,.63,vet?'#ff494a':'#ffe9bd')
    }
    if(m.poison>0)diamond(c,l-1.36,y+1,1.75,'#b1e458',C.ink,.48,1.37)
    c.restore()
  }
}
export function hud(ui:Stage,cx:number,cy:number){
  const c=ui.view,g=ui.g
  if(g.dead)return
  bloodMarks(ui,cx,cy)
  c.save()
  if(g.travel)c.globalAlpha=g.travel.full?Math.abs(1-2*g.travel.t/g.travel.duration):.88
  if(!g.fight&&g.p.x-cx<168&&g.p.y-cy<75)c.globalAlpha*=.53
  heroBar(ui)
  c.restore()
  if(g.travel)return
  if(ui.settings.minimap&&!g.fight&&!g.victory){
    c.save()
    if(g.p.x-cx>379&&g.p.y-cy<72)c.globalAlpha=.38
    mini(ui)
    c.restore()
  }
  if(g.fight||g.victory)bossBar(ui)
  else titles(ui)
  if(g.lesson)practiceHelp(ui)
  else prompts(ui,cx,cy)
  popups(ui,cx,cy)
}

