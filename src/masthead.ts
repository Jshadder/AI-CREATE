import type { Stage } from './ui.ts'
import type { Ctx } from './draw.ts'
import {stableFooting} from './weave.ts'
import {duration,type Duet} from './duet.ts'
import {dashStock,feiStock,KOI_SHOT,FEI_STRIKE} from './ready.ts'
import {forms,formReady} from './forms.ts'
import { images,Inset,small,seal,type Plate,rect,ln,star,dot,diamond,gradient,ring,glow,icon } from './draw.ts'
import { sat,TAU,lerp,mod,smooth,ease } from './math.ts'
import { weapons,arts,has,hpMax,mpMax,cost,flaskMax } from './catalog.ts'
import { C,text,measure,portrait,caps } from './letter.ts'
import { goldwork,setting,enamel,chasedRail } from './metal.ts'

const portraits=new Map<number,Plate>()
function locket(c:Ctx,scale:number,x:number,y:number,fei=false,size=46) {
  const key=fei?-scale:scale
  let art=portraits.get(key)
  if(!art){
    const d=small(46*scale,46*scale)
    d.setTransform(scale,0,0,scale,23*scale,23*scale)
    d.imageSmoothingEnabled=true;d.imageSmoothingQuality='high'
    dot(d,0,0,15.35,'#080916')
    d.save()
    d.beginPath();d.arc(0,0,13.95,0,TAU);d.clip()
    if(fei)portrait(d,'fei',-13.9,-13.91,31.42,31.42,true,false,.006)
    else portrait(d,'hero',-14.65,-14.26,29.1,29.1,true,false,.061)
    d.restore()
    ring(d,0,0,13.27,'#ffdb9e',.54)
    goldwork(d,fei?'rose':'bezel',0,1.32,41.24,1,36.55)
    art=seal(d);portraits.set(key,art)
  }
  if(size<40){
    c.save();c.translate(x,y);c.scale(-1,1)
    c.drawImage(art,-size/2,-size/2,size,size)
    c.restore()
  }else c.drawImage(art,x-size/2,y-size/2,size,size)
}

// Keep the jewels and the portrait in front of both liquid surfaces.
// Regenerating a fraction of an MP should only move the blue glass.
const cache=new WeakMap<Stage,Inset>()
const rails=new WeakMap<Stage,Inset>()
export function heroBar(ui:Stage,c=ui.view,sz=ui.sz) {
  const {g,s,vitals:v}=ui,p=g.p,a=hpMax(s),b=mpMax(s)
  if(g.duo){relayBar(ui,g.duo);return}
  const low=p.hp>0&&p.hp<a*.25
  const count=flaskMax(s),f=s.flags,fee=cost(s)
  const reduced=ui.settings.flash<=.15||ui.settings.light
  const len=89+Math.min(22,(a-100)*.112),mpLen=64+Math.min(22,(b-68)*.24)
  const animateLife=v.life.active,full=!v.resonance.active&&v.resonance.value>=b
  let frame=rails.get(ui)
  if(!frame||frame.c.canvas.width!==202*sz){
    frame=new Inset(202,32,sz)
    rails.set(ui,frame)
  }
  const base=[len,mpLen,animateLife?'':v.life.value,full].join('|')
  c.drawImage(frame.redraw(base,d=>{
    const x=36,y=10.73,bottom=21.34,h=6.36,mh=3.7
    d.fillStyle=gradient(d,7,7,len+91,7,'#030612ed','#050a19e1','#05091cbf','#060c2284','#0c172700')
    d.fillRect(12,8,len+72,19)
    chasedRail(d,x,y,len,h)
    chasedRail(d,x,bottom,mpLen,mh)
    if(!animateLife)enamel(d,x,y,len,h,v.life,reduced,1,8)
    if(full)enamel(d,x,bottom,mpLen,mh,v.resonance,reduced)
  }),0,0,202,32)
  if(animateLife)enamel(c,36,10.73,len,6.36,v.life,reduced,1,8)
  if(!full)enamel(c,36,21.34,mpLen,3.7,v.resonance,reduced)
  const key=[mpLen,len,Math.floor(p.mp/fee),b,s.level,count,s.art,fee,s.weapon,low,
    f.drift,has(s,'lark'),p.swim?1:dashStock(s,p),v.evade.left>0,f.wing,p.wings,f.thread,p.hookCD>0,
    p.swim,p.swim&&!!g.trace,p.swim&&p.attackCD>0,formReady(s.weapon,p.mp,p.formCD),p.spellCD>0,f.trace,
    !!(g.trace||stableFooting(p))&&g.needleCool<=0,f.carp&&!!g.room.pools].join(',')
  let entry=cache.get(ui)
  if(!entry||entry.c.canvas.width!==202*sz){
    entry=new Inset(202,50,sz)
    cache.set(ui,entry)
  }
  c.drawImage(entry.redraw(key,d=>gauges(ui,d,len,mpLen,b,low,sz)),0,0,202,50)
  glass(ui,c,len,low,reduced,sz)
  effects(ui,c,reduced)
  const x=23.25,y=20.9
  if(!ui.settings.light){
    // One short reflection on the red glass. Keep the static portrait cached.
    const u=mod(ui.t,5.62)
    if(u<.55)star(c,x+.2,y-15.3,2.56*Math.sin(u/.55*Math.PI),'#fff5be',u)
  }
  if(v.coinAge<1.67&&v.gain&&g.swapTimer<=0){
    c.save();c.globalAlpha*=smooth((1.67-v.coinAge)*3.55)*smooth(v.coinAge*14)
    const y=51+(1-ease(v.coinAge*5.6))*4
    const amount=(v.gain>0?'+':'')+v.gain,w=measure(c,''+v.shownCoins(),8.31)+5
    const left=p.streak>=4&&p.noteTime>0?63:38
    rect(c,left-6,y-7,w+66,14,gradient(c,left-6,y,left+w+60,y,'#06081200','#080d1feb','#071329d6','#07142600'))
    icon(c,'coin',left+5,y,9.3)
    text(c,v.shownCoins(),left+12,y+.3,8.31,C.vellum,'left',46,1.23)
    text(c,amount,left+12+w,y+.37,6.78,v.gain>0?'#ffd080':'#ff9a97','left',34,1.2)
    c.restore()
  }
}
function gauges(ui:Stage,c:Ctx,len:number,mpLen:number,b:number,low:boolean,sz:number){
  const {s,g,vitals:v}=ui,p=g.p
  const x=36,y=10.73,bottom=21.34,h=6.36,mh=3.7
  // Marks remain fixed while the liquid retreats. They show how many
  // complete casts can be made without looking down at a number.
  const fee=cost(s)
  if(fee>0)for(let point=fee;point<b;point+=fee){
    const q=x+mpLen*point/b
    ln(c,q,bottom+mh+1,q,bottom+mh-1.1,'#091428',1.19)
    diamond(c,q,bottom+mh+.53,.85,p.mp>=point?'#fff0b0':'#986c51',undefined,.1,1.16)
  }
  setting(c,x+len+3.43,y+h*.5,3.56,low?'#ff7235':'#ca182f')
  setting(c,x+mpLen+2.46,bottom+mh*.5,2.61,'#18a7e3')
  caps(c,'LV',x+mpLen+10.54,23.69,5.47,'#e9bf83','left',.5,14)
  text(c,s.level,x+mpLen+20.74,23.41,7.41,C.vellum,'left',18,1.19)
  const mx=23.25,my=20.9
  const k=x+flaskMax(s)*10.3+9.6
  const f=s.flags
  const right=k+(p.swim?30:f.carp&&g.room.pools?(f.trace?82:70):f.trace?67:f.thread?54:f.wing?42:31)
  c.fillStyle=gradient(c,x-7,34,right,34,'#060a17d9','#081329cf','#09112abb','#09122a88','#0a112000')
  c.beginPath();c.moveTo(x-3,25.2);c.lineTo(right,25.2);c.lineTo(right,40.21)
  c.quadraticCurveTo(x+45,42.88,x-12,39.4);c.fill()
  locket(c,sz,mx,my)
  ring(c,mx,my,13.08,'#160c1b',.94)
  const xx=k+4,ready=!p.swim&&formReady(s.weapon,p.mp,p.formCD),ink=weapons[s.weapon].color
  if(p.swim){
    socket(c,28,ny+2.61,103,'#94eaff',!p.attackCD)
    socket(c,xx,ny,'carp','#ffbe78',!p.rushCD)
    if(g.trace)badge(c,64,k+18.2,ny,10.65,g.needleCool<=0)
    return
  }
  socket(c,28,ny+2.61,s.weapon,ink,ready)
  if(ready)star(c,32.8,ny-1.19,1.93,ink)
  const art=arts[s.art]
  socket(c,xx,ny,s.art,art.color,p.mp>=fee&&p.spellCD<=0,true)
  const stock=dashStock(s,p)
  badge(c,f.drift?101:100,k+18.2,ny,11.07,stock>0&&p.dashCooldown<=0)
  if(f.drift&&has(s,'lark'))pip(c,k+18.2,ny+5.4,stock)
  if(f.wing)badge(c,109,k+31,ny,10.88,!p.wings)
  if(f.thread)badge(c,'thread',k+44,ny,10.34,p.hookCD<=0)
  if(f.carp&&g.room.pools)badge(c,'carp',k+(f.trace?70:57),ny,11.11,true)
  if(f.trace)badge(c,64,k+57,ny,10.65,!!(g.trace||stableFooting(p))&&g.needleCool<=0)
}

const ny=34.33, mx=23.25,my=20.9,start=-TAU/4
function pip(c:Ctx,x:number,y:number,stock:number){
  for(let j=0;j<2;j++){
    const X=x+(j?1:-1)*2.06,on=stock>j
    diamond(c,X,y,1.94,'#081020','#120811',.67,1.1)
    diamond(c,X,y,1.39,on?'#9dfffb':'#152338',on?'#faedd3':'#b49261',.46,1.16)
  }
}
function badge(c:Ctx,id:string|number,x:number,y:number,size:number,ok:boolean){
  dot(c,x,y,5.87,'#070a1ee8')
  ring(c,x,y,5.67,ok?'#b4864c':'#615467',.46,.22,Math.PI-.22)
  ring(c,x,y,5.67,ok?'#d8ae62':'#615467',.43,Math.PI+.22,TAU-.22)
  diamond(c,x-5.68,y,.78,ok?'#ffe7a2':'#aa8182')
  mark(c,id,x,y,size,ok?1:.37)
}
function mark(c:Ctx,id:string|number,x:number,y:number,size:number,amount:number){
  if(typeof id==='number'&&id>=100&&images.tells){
    const pixel=c.imageSmoothingEnabled
    c.imageSmoothingEnabled=true
    const i=id-100
    const old=c.globalAlpha
    c.globalAlpha*=amount
    c.drawImage(images.tells,i%4*128,(i>>2)*128,128,128,x-size*.5,y-size*.5,size,size)
    c.globalAlpha=old;c.imageSmoothingEnabled=pixel
  }else icon(c,id,x,y,size,amount)
}
function socket(c:Ctx,x:number,y:number,id:string|number,ink:string,ok:boolean,ornate=false){
  diamond(c,x,y,ornate?6.1:6.55,'#080d1c',ok?ink:C.dusk,ornate?.39:.64,ornate?1.05:1)
  if(ornate)goldwork(c,'socket',x,y,17.39,.97,15.8)
  mark(c,id,x,y,id===102?12.33:ornate?8.31:10.13,ok?1:.46)
}
const numerals=new WeakMap<Stage,Inset>()
function glass(ui:Stage,c:Ctx,len:number,low:boolean,reduced:boolean,sz:number){
  const {s,g,vitals:v}=ui,p=g.p
  const pulse=v.life.effect
  const restoring=v.life.delta>0&&pulse>.04
  const alert=low||!restoring&&pulse>.035
  const col=restoring?'#b0ffdc':alert?'#ffb49b':C.white
  // No text re-shaping on every tick while mana, dodge or a spell recovers.
  let face=numerals.get(ui)
  if(!face||face.c.canvas.width!==35*sz){
    face=new Inset(35,19,sz)
    numerals.set(ui,face)
  }
  if(pulse>.01&&!reduced)text(c,v.life.numeral,49.2+len,14.22,10.56+pulse*.61,col,'left',24,1.66)
  else c.drawImage(face.redraw(v.life.numeral+col,d=>{
    text(d,v.life.numeral,3.2,9.22,10.56,col,'left',24,1.66)
  }),46+len,5,35,19)
  const angle=start+v.experience.ratio*TAU
  if(angle>start){
    ring(c,mx,my,13.08,'#ffd47a',.73,start,angle)
    dot(c,mx+Math.cos(angle)*13.08,my+Math.sin(angle)*13.08,.85,'#ffecad')
  }
  if(v.levelAge<1&&!reduced){
    glow(c,mx,my,22,'#ffd478',.5*(1-v.levelAge))
    star(c,mx+Math.sin(v.levelAge*TAU)*14,my-Math.cos(v.levelAge*TAU)*14,3.12,'#ffefca',.45)
  }
  if(low){
    const r=reduced?.44:.56+.41*Math.sin(g.animTime*5)
    glow(c,mx,my+17.42,12,'#ff2743',r)
    ring(c,mx,my,12.94,'#ff654eb3',.52+.74*r)
  }
  if(pulse>.01){
    const ink=restoring?'#91ffdc':'#ff3253'
    glow(c,mx,my,21,ink,pulse*(reduced?.18:.41))
    c.save();c.globalAlpha*=pulse*(reduced?.58:1)
    ring(c,mx,my,13,ink,1.04)
    c.restore()
  }
  // Vials at the edge of the locket have their own 0.42 second settling arc.
  const count=flaskMax(s)
  for(let j=0;j<count;j++){
    const xx=42.25+j*10.3,hasDose=p.vials>j
    const using=p.drink>0&&!p.healed&&j===p.vials-1
    const changed=hasDose!==(v.before>j)
    const a=changed?sat(v.bottleAge/.42):1
    if((using||a<1)&&!reduced)glow(c,xx,ny,10.31,'#ff784c',using?.72:1-a)
    goldwork(c,hasDose?'flask':'glass',xx+.94,ny-(using?1.43:0),12.84+(using?1.86:0)+Math.sin(Math.PI*a)*2,hasDose?1:.8)
    if(!reduced&&a<1)star(c,xx-1,ny+1-a*9,2.69*(1-a),'#ffdf91',a)
  }
}
function sweep(c:Ctx,x:number,y:number,r:number,phase:number,ink:string){
  ring(c,x,y,r,'#050714',1.3)
  if(phase>.01){
    const angle=start+TAU*sat(phase)
    ring(c,x,y,r,ink,.78,start,angle)
    dot(c,x+Math.cos(angle)*r,y+Math.sin(angle)*r,.76,'#fff5d3')
  }
}
function evade(ui:Stage,c:Ctx,x:number,y:number,reduced:boolean){
  const e=ui.vitals.evade
  if(e.left>0&&!e.spent)sweep(c,x,y,5.51,e.ratio,'#ffe1ab')
  else if(!e.spent&&!e.left&&e.readyAge<.19&&!reduced){
    const t=e.readyAge/.19
    star(c,x+3.5,y-3.6,2.93*(1-t*t),'#fff6d8',t*.62)
  }
}
function guard(ui:Stage,c:Ctx,reduced:boolean){
  const v=ui.vitals
  if(v.guard.left>0||v.window.left>0){
    const live=v.window.left>0
    const a=TAU*.34,b=TAU*.91
    const p=live?1-v.window.ratio:v.guard.ratio
    const end=lerp(a,b,p)
    const radius=16.19
    ring(c,mx,my,radius,'#0d1020',2.18,a,b)
    ring(c,mx,my,radius,live?'#ffd17b':'#aac6ee',live?1.27:.8,a,end)
    const x=mx+Math.cos(end)*radius,y=my+Math.sin(end)*radius
    dot(c,x,y,live?1.06:.78,live?'#fffde3':'#cfe9ff')
    if(live&&!reduced)star(c,x,y,2.63,'#ffea88',p)
  }else if(v.guard.readyAge<.19&&!reduced){
    const t=v.guard.readyAge/.19
    star(c,mx-14.96,my+1.8,3.28*(1-t*t),'#fffacc',t*.93)
  }
}
function effects(ui:Stage,c:Ctx,reduced:boolean){
  const {s,g,vitals:v}=ui,p=g.p
  const k=45.6+flaskMax(s)*10.3
  const art=arts[s.art]
  const xx=k+4,yy=ny+2.61
  if(p.swim){
    if(p.attackCD>0)sweep(c,28,yy,5.68,1-p.attackCD/KOI_SHOT,'#a7f9ff')
    evade(ui,c,xx,ny,reduced)
  }else{
    guard(ui,c,reduced)
    if(p.spellCD>0)sweep(c,xx,ny,5.51,1-p.spellCD/arts[p.spellSource??s.art].cd,art.color)
    evade(ui,c,k+18.2,ny,reduced)
    if(p.formCD>0)sweep(c,28,yy,5.68,1-p.formCD/forms[p.formSource??s.weapon].cd,weapons[s.weapon].color)
  }
  if(s.flags.trace&&(!p.swim||g.trace)){
    const nx=k+(p.swim?18.2:57)
    if(g.trace){
      if(!reduced)glow(c,nx,ny,10.8,'#fd73e5',.48+.16*Math.sin(g.animTime*5))
      diamond(c,nx,ny+5.8,1.65,'#ffb9df','#672461',.68)
    }
    if(g.needleCool>0)sweep(c,nx,ny,5.3,v.needle.ratio,'#ffe2fa')
  }
  if(g.swapTimer>0&&!p.swim){
    c.save();c.globalAlpha*=sat(g.swapTimer*4)
    const title=weapons[s.weapon].name+'  ·  '+art.name
    const w=measure(c,title,7.82)
    const left=p.streak>=4?61:10
    rect(c,left,45,w+42,16,gradient(c,left-1,45,left+w+43,45,'#040918e8','#070e1ffe','#080b1700'))
    rect(c,left+1,46,1,14,weapons[s.weapon].color)
    icon(c,s.weapon,left+12,53,12)
    text(c,title,left+22,53.5,7.82,C.vellum,'left',132,1.05)
    c.restore()
  }
}

const relayFrames=new WeakMap<Stage,Inset>()
function relayBar(ui:Stage,d:Duet){
  // These rooms have no enemies. Leave the upper bridge clear and use its
  // small strip of sky for just the companion, current actions and targets.
  const {view:c,g,s,sz}=ui
  const a=d.top?d.fei:g.p,reduced=ui.settings.flash<=.15||ui.settings.light
  const col=d.top?'#ffcd80':'#a3eaff'
  const stock=d.top?feiStock(a):dashStock(s,a)
  const double=!d.top&&s.flags.drift&&has(s,'lark')
  const weapon=d.top?102:s.weapon
  const wait=d.top?d.strike:a.attackCD
  const x=46.8,y=31.54
  const plan=d.plan
  const end=duration(g,d)
  const timer=isFinite(end)&&!d.done
  let entry=relayFrames.get(ui)
  if(!entry||entry.c.canvas.width!==154*sz){
    entry=new Inset(154,48,sz)
    relayFrames.set(ui,entry)
  }
  const key=[g.room.id,weapon,double,stock,a.dashCooldown>0,wait>0,!!a.wings,s.flags.wing,d.top,d.upper,d.lower,timer].join(',')
  c.drawImage(entry.redraw(key,b=>{
    const names=d.top?'绯':'弥洛'
    const other=d.top?'#91cde2':'#f5b879'
    rect(b,22,7.1,109,20.65,gradient(b,22,8,131,8,'#070d1cfb','#0b142aef','#080e25d3','#090d2100'))
    ln(b,38,9.64,78,9.64,'#965f48',.53)
    ln(b,38,23.7,78,23.7,'#e2b977',.52)
    locket(b,sz,77,15.94,!d.top,26.55)
    locket(b,sz,mx,my,d.top)
    ring(b,mx,my,13.1,col,.94)
    ring(b,77,15.94,7.43,other,.57)
    diamond(b,64,16.42,2.24,'#080d21','#967444',.56,1.26)
    diamond(b,64,16.42,1.33,col,undefined,0,1.31)
    text(b,names,50.9,16.94,9.86,col,'center',22,1.13)
    socket(b,x,y,weapon,col,wait<=0)
    badge(b,101,x+14.26,y,10.7,stock>0&&!a.dashCooldown)
    if(double)pip(b,x+14.26,y+5.33,stock)
    if(!d.top&&s.flags.wing)badge(b,109,x+27.14,y,10.8,!a.wings)
    let t=98
    for(let j=0;j<2;j++){
      if(j?!plan.bottom:!plan.top)continue
      const lit=j?d.lower:d.upper
      const paint=j?'#aff7ff':'#ffda6c'
      dot(b,t,16.74,8.19,'#090c1be9')
      mark(b,104+j,t,16.74,19,lit?1:.56)
      diamond(b,t,25.33,2.63,'#071025','#221527',.62,1.15)
      diamond(b,t,25.33,1.87,lit?'#a1ffe2':'#0b1221',lit?'#f9ffd9':paint,.73,1.23)
      if(lit)star(b,t,25.33,2.77,'#fffcd4',0,.32)
      t+=18
    }
    if(timer){
      ln(b,90,31.4,124,31.4,'#0b0f20',4.59)
      ln(b,90,30,124,30,'#ffdb9c',.52)
      ln(b,90,32.8,124,32.8,'#bd925b',.52)
      for(const x of [90,124])setting(b,x,31.41,1.71,other)
    }
  }),0,0,154,48)
  if(timer){
    const u=sat(1-d.elapsed/end)
    const X=92+30*u
    ln(c,92,31.4,X,31.4,d.elapsed?u<.25?'#f99979':'#81ffdf':'#7d7766',1.49)
    if(d.elapsed){
      star(c,X,31.4,2.76,'#fff7c5',.17)
      text(c,(Math.ceil((end-d.elapsed)*10)*.1).toFixed(1),129,31.43,7.91,u<.25?'#ffbba1':'#adffde','left',17,1.42)
    }
  }
  if(d.top&&wait>0)sweep(c,x,y,5.65,1-wait/FEI_STRIKE,col)
  evade(ui,c,x+14.26,y,reduced)
  if(d.change>0&&!reduced){
    const t=sat(d.change/.34)
    glow(c,mx,my,20,col,t*.64)
    star(c,38+39*t,16-8*Math.sin(Math.PI*t),5.43*Math.sin(Math.PI*t),col,t*1.82)
  }
}
