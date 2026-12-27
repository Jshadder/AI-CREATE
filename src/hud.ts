import type { Stage } from './ui.ts'
import type { Ctx } from './draw.ts'
import { R,canvas,rect,ln,stroke,star,dot,polygon,diamond,gradient,ring,glow,ellipse,icon,clipRect,backdrop } from './draw.ts'
import { W,H,clamp,sat,TAU,lerp,mod,smooth,ease,rnd } from './math.ts'
import { zones,monsters,weapons,arts,has,entry,hpMax,mpMax,needed,MAX_LEVEL,cost,flaskMax } from './catalog.ts'
import { bossName, phaseCuts } from './boss.ts'
import { C,text,measure,wrap,rule,key,keyText,keyWidth,panel,chip,fillMeter,corner,portrait,paragraph,caps } from './letter.ts'
import { practiceHelp } from './schoolpaint.ts'
import { mini } from './chart.ts'

const badges=new Map<number,HTMLCanvasElement>()
function locket(c:Ctx,m:number,x:number,y:number){
  let img=badges.get(m)
  if(!img){
    const v=canvas(m*36,m*36)
    v.setTransform(m,0,0,m,18*m,18*m)
    v.imageSmoothingEnabled=true
    for(let i=0;i<8;i++){
      const angle=i*TAU/8
      diamond(v,Math.cos(angle)*14,Math.sin(angle)*14,i%2?2.49:2.94,'#0e1528',C.rim,.56,1.44)
    }
    ring(v,0,0,14.3,'#100f21',3.84)
    v.save()
    v.beginPath();v.arc(0,0,13.45,0,TAU);v.clip()
    portrait(v,'hero',-14.8,-14,30,30,true,false,.06)
    v.restore()
    ring(v,0,0,13.46,'#8d644b',.6)
    img=v.canvas;badges.set(m,img)
  }
  c.drawImage(img,x-18,y-18,36,36)
}
// Only the values which can change visible pixels belong to this key.
// Draw directly during recovery, flashing and cooldowns. During exploration
// the portrait, text, gauges and trinkets then cost a single native blit.
const panels=new WeakMap<Stage,{key:string,c:Ctx}>()
function heroBar(ui:Stage) {
  const {view:c,g,dt,s,sz}=ui,p=g.p,a=hpMax(s),b=mpMax(s)
  // Tiny anticipatory falloff on the delayed bar keeps actual HP unambiguous.
  ui.meter=Math.max(p.hp,lerp(ui.meter,p.hp,1-Math.exp(-dt*4.5)))
  ui.mana=Math.max(p.mp,lerp(ui.mana,p.mp,1-Math.exp(-dt*6.2)))
  if(p.hp<a*.25||p.spellCD>0||g.needleCool>0||g.swapTimer>0||g.trace||ui.meter-p.hp>.2||ui.mana-p.mp>.2){
    gauges(ui,c,a,b)
    return
  }
  const count=flaskMax(s),f=s.flags
  const key=[p.hp,a,p.mp,b,s.level,s.xp,count,p.vials,s.art,cost(s),s.weapon,s.reserve.length,
    f.drift,p.dashCooldown>0||p.dashAir&&!p.grounded&&!has(s,'lark'),f.wing,p.wings,f.thread,p.hookCD>0,
    f.trace,f.carp&&!!g.room.pools,p.swim&&p.rushCD>0].join(',')
  let entry=panels.get(ui)
  if(!entry||entry.c.canvas.width!==202*sz){
    const d=canvas(202*sz,48*sz)
    d.setTransform(sz,0,0,sz,0,0)
    d.imageSmoothingEnabled=true
    entry={key:'',c:d}
    panels.set(ui,entry)
  }
  if(key!==entry.key){
    entry.c.clearRect(0,0,202,48)
    entry.key=key
    gauges(ui,entry.c,a,b)
  }
  c.drawImage(entry.c.canvas,0,0,202,48)
}
function gauges(ui:Stage,c:Ctx,a:number,b:number){
  const {s,g}=ui,p=g.p
  const t=g.animTime
  const len=88+Math.min(29,(a-100)*.153),mpLen=63+Math.min(27,(b-68)*.295)
  const x=39,y=13,low=p.hp/a<.25
  c.save()
  const col=low?'#ff9873':'#e8c386'
  const base=gradient(c,6,8,137,8,'#040915dc','#080d1fe6','#0c172771','#0c172700')
  rect(c,5,8,len+68,27,base)
  for(let i=0;i<2;i++){
    const yy=i?22:y,xx=x+(i?mpLen:len),h=i?3.7:5.55
    polygon(c,[x-6,yy-2,xx+4,yy-2,xx+9,yy+h*.5,xx+4,yy+h+2,x-9,yy+h+2],'#0c1120','#6b4a35',.6)
    ln(c,x-7,yy-2,xx+4,yy-2,'#c9975d',.51)
    diamond(c,xx+4.65,yy+h*.5,1.85,C.rim,'#533826',.5,1.26)
    diamond(c,xx+4.73,yy+h*.5,.94,i?'#8ce5ff':'#ff8176')
    if(!i)fillMeter(c,x,y,len,h,p.hp/a,'#d12848','#ff9377','#8f1838',ui.meter/a)
    else fillMeter(c,x,yy,mpLen,h,p.mp/b,'#2a9cd6','#ace6fc','#225c9a',ui.mana/b)
  }
  const mx=23,my=21
  locket(c,ui.sz,mx,my)
  ring(c,mx,my,15.4,col,.71)
  ring(c,mx,my,14.34,'#e5b66c',.76,-Math.PI/2,-Math.PI/2+TAU*(s.level===MAX_LEVEL?1:s.xp/needed(s.level)))
  if(low)glow(c,mx,my,25,'#ff4356',.3+.2*Math.sin(t*5))
  text(c,p.hp,x+len+13,y+2.6,9.22,low?'#ffab95':C.white,'left',26,1.42)
  text(c,'Lv. '+s.level,x+mpLen+14,23.65,6.82,C.gold,'left',31,1.18)
  // The bottle and current art have distinct saturation when on cooldown.
  const ny=33.8
  const count=flaskMax(s)
  for(let j=0;j<count;j++){
    icon(c,'vial',x+4+j*9,ny,10.4,p.vials>j?1:.28)
  }
  const k=x+count*9+6
  const art=arts[s.art],ok=p.mp>=cost(s)&&p.spellCD<=0
  diamond(c,k+4,ny,5.5,'#080e26',ok?art.color:C.dusk,.52,1.09)
  icon(c,s.art,k+4,ny,9.37,ok?1:.32)
  if(p.spellCD>0)ring(c,k+4,ny,5,art.color,.83,-Math.PI/2,-Math.PI/2+TAU*(1-sat(p.spellCD/art.cd)))
  const drift=p.dashCooldown>0||p.dashAir&&!p.grounded&&!has(s,'lark')
  if(s.flags.drift)icon(c,'drift',k+17,ny,10.27,drift?.35:1)
  if(s.flags.wing)icon(c,'wing',k+30,ny,10.08,p.wings?.28:1)
  if(s.flags.thread)icon(c,'thread',k+43,ny,10.08,p.hookCD>0?.33:1)
  if(s.flags.carp&&g.room.pools)icon(c,'carp',k+(s.flags.trace?69:56),ny,11.54,p.swim&&p.rushCD>0?.39:1)
  if(s.flags.trace){
    const nx=k+56
    if(g.trace)glow(c,nx,ny,10.8,'#fd73e5',.62+.16*Math.sin(t*5))
    icon(c,64,nx,ny,10.65,g.needleCool>0?.47:1)
    if(g.needleCool>0)ring(c,nx,ny,5.3,'#ffe2fa',.91,-Math.PI/2,-Math.PI/2+TAU*(1-sat(g.needleCool/1.29)))
    else if(g.trace)diamond(c,nx,ny+6,1.65,'#ffb9df')
  }
  if(s.reserve.length){
    diamond(c,23,ny+3.8,6.44,'#0a1635',weapons[s.weapon].color,.53)
    icon(c,s.weapon,23,ny+3.8,10.53)
    if(g.swapTimer>0){
      c.globalAlpha*=sat(g.swapTimer*4)
      const title=weapons[s.weapon].name+'  ·  '+art.name
      const w=measure(c,title,7.82)
      rect(c,10,45,w+42,16,gradient(c,9,45,w+53,45,'#040918e8','#070e1ffe','#080b1700'))
      rect(c,11,46,1,14,weapons[s.weapon].color)
      icon(c,s.weapon,22,53,12)
      text(c,title,32,53.5,7.82,C.vellum,'left',132,1.05)
    }
  }
  c.restore()
}
function popups(ui:Stage,cx:number,cy:number){
  const {view:c,g,s}=ui
  c.save()
  for(const n of g.pops){
    const u=n.age/n.life
    c.globalAlpha=sat(4.5*(1-u))
    const x=clamp(n.x-cx,14,W-14),y=clamp(n.y-cy-(1-(1-u)**4)*9,12,251)
    const size=n.size*(1+Math.max(0,1-u*5)*.24)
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
  const notice=g.info.time>0?g.info:g.tip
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
function bossBar(ui:Stage){
  const {view:c,g}=ui,b=g.boss
  if(!b)return
  const fade=g.victory?sat(g.victory):ease(g.fightTime*3)
  c.save();c.globalAlpha=fade
  const name=monsters[b.kind].name
  rect(c,54,229,372,40,gradient(c,54,229,426,229,'#06091c00','#090918cc','#050c1dee','#090918cc','#06091c00'))
  const x=108,y=251,w=264
  text(c,name,240,240,10.2,C.vellum,'center',174,1.38)
  rule(c,x-4,240,91,C.rim,true);rule(c,x+w-87,240,91,C.rim,true)
  for(const d of [-1,1]){
    const xx=d<0?x:x+w
    polygon(c,[xx,254,xx+d*19,250,xx+d*9,254,xx+d*7,257],'#c49760',C.ink,.71)
    diamond(c,xx+d*4,254,3.68,'#94213f',C.gold,.67,1.58)
    star(c,xx+d*3.8,253.4,2.44,'#ffcca1')
  }
  fillMeter(c,x,y,w,5.37,clamp(b.hp/b.maxHP,0,1)*fade,'#d2254c','#ff8769','#791030')
  rect(c,x+1,y+7.6,w-2,1.65,'#1e131d')
  const balance=b.stagger>=1?'#fff5d7':'#ffbe67'
  if(b.stagger>0)rect(c,x+1,y+7.6,(w-2)*b.stagger,1.25,balance)
  if(b.stagger>.02)diamond(c,x+1+(w-2)*b.stagger,y+8.2,1.47,balance)
  for(const cut of phaseCuts(b.kind)){
    const xx=x+w*cut
    ln(c,xx,y,xx,y+5,C.ink,.7)
    diamond(c,xx,y+5.5,1.3,C.gold)
  }
  if(g.callout.time>0){
    c.globalAlpha*=sat(g.callout.time*3)
    rect(c,168,39,144,23,gradient(c,168,0,312,0,'#100b1f00','#180f21dd','#100b1f00'))
    text(c,g.callout.text,240,50,11.26,C.gold,'center',143,1.27)
    rule(c,194,59,92,C.rim)
  }
  if(b.state==='wind'&&ui.settings.hint){
    const danger=b.glow===2
    const str=bossName(b)+(danger?'  ·  闪避':'  ·  可格返')
    const w=measure(c,str,8.06)+17
    rect(c,465-w,12,w,18,'#060619b7')
    text(c,str,457,21,8.19,danger?'#ff9696':C.gold,'right',119,1.11)
  }
  c.restore()
}
export function hud(ui:Stage,cx:number,cy:number){
  const c=ui.view,g=ui.g
  if(g.dead)return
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

