import type { Stage } from './ui.ts'
import type { Ctx } from './draw.ts'
import {forms,formReady} from './forms.ts'
import { R,Inset,small,seal,type Plate,rect,ln,stroke,star,dot,polygon,diamond,gradient,ring,glow,ellipse,icon,clipRect } from './draw.ts'
import { W,H,clamp,sat,TAU,lerp,mod,smooth,ease } from './math.ts'
import { weapons,arts,has,hpMax,mpMax,cost,flaskMax } from './catalog.ts'
import { C,text,measure,rule,portrait,caps } from './letter.ts'
import { goldwork,setting,enamel,chasedRail } from './metal.ts'

const portraits=new Map<number,Plate>()
function locket(c:Ctx,scale:number,x:number,y:number) {
  let art=portraits.get(scale)
  if(!art){
    const d=small(46*scale,46*scale)
    d.setTransform(scale,0,0,scale,23*scale,23*scale)
    d.imageSmoothingEnabled=true;d.imageSmoothingQuality='high'
    dot(d,0,0,15.35,'#080916')
    d.save()
    d.beginPath();d.arc(0,0,13.95,0,TAU);d.clip()
    portrait(d,'hero',-14.65,-14.26,29.1,29.1,true,false,.061)
    d.restore()
    ring(d,0,0,13.27,'#ffdb9e',.54)
    goldwork(d,'bezel',0,1.32,41.24,1,36.55)
    art=seal(d);portraits.set(scale,art)
  }
  c.drawImage(art,x-23,y-23,46,46)
}

// Keep the jewels and the portrait in front of both liquid surfaces.
// Regenerating a fraction of an MP should only move the blue glass.
const cache=new WeakMap<Stage,Inset>()
const rails=new WeakMap<Stage,Inset>()
export function heroBar(ui:Stage) {
  const {view:c,g,s,sz,vitals:v}=ui,p=g.p,a=hpMax(s),b=mpMax(s)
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
  const moving=low||p.formCD>0||p.spellCD>0||g.needleCool>0||g.swapTimer>0||g.trace||p.drink>0||animateLife||v.bottleAge<.56||v.experience.active||v.levelAge<1
  if(moving)gauges(ui,c,len,mpLen,b,low)
  else{
    const key=[v.life.numeral,len,Math.floor(p.mp/fee),b,s.level,v.experience.ratio,count,p.vials,s.art,fee,s.weapon,
      f.drift,p.dashCooldown>0||p.dashAir&&!p.grounded&&!has(s,'lark'),f.wing,p.wings,f.thread,p.hookCD>0,
      p.swim,formReady(s.weapon,p.mp,p.formCD),f.trace,f.carp&&!!g.room.pools,p.swim&&p.rushCD>0].join(',')
    let entry=cache.get(ui)
    if(!entry||entry.c.canvas.width!==202*sz){
      entry=new Inset(202,50,sz)
      cache.set(ui,entry)
    }
    c.drawImage(entry.redraw(key,d=>gauges(ui,d,len,mpLen,b,false)),0,0,202,50)
  }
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
function gauges(ui:Stage,c:Ctx,len:number,mpLen:number,b:number,low:boolean){
  const {s,g,vitals:v}=ui,p=g.p
  const t=g.animTime
  const x=36,y=10.73,bottom=21.34,h=6.36,mh=3.7
  const reduced=ui.settings.flash<=.15||ui.settings.light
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
  const nx=x+len+13.2
  const pulse=v.life.effect
  const restoring=v.life.delta>0&&pulse>.04
  const alert=low||!restoring&&pulse>.035
  const col=restoring?'#b0ffdc':alert?'#ffb49b':C.white
  text(c,v.life.numeral,nx,y+3.49,10.56+pulse*.61,col,'left',24,1.66)
  caps(c,'LV',x+mpLen+10.54,23.69,5.47,'#e9bf83','left',.5,14)
  text(c,s.level,x+mpLen+20.74,23.41,7.41,C.vellum,'left',18,1.19)
  const mx=23.25,my=20.9
  c.fillStyle=gradient(c,x-7,34,144,34,'#060a17c9','#0813298d','#09112a44','#0a112000')
  c.beginPath();c.moveTo(x-3,24.7);c.lineTo(147,24.7);c.lineTo(147,38.77)
  c.quadraticCurveTo(x+45,39.63,x-12,39.4);c.fill()
  locket(c,ui.sz,mx,my)
  const start=-Math.PI/2,angle=start+v.experience.ratio*TAU
  ring(c,mx,my,13.08,'#160c1b',.94)
  if(angle>start){
    ring(c,mx,my,13.08,'#ffd47a',.73,start,angle)
    dot(c,mx+Math.cos(angle)*13.08,my+Math.sin(angle)*13.08,.85,'#ffecad')
  }
  if(v.levelAge<1){
    glow(c,mx,my,22,'#ffd478',.5*(1-v.levelAge))
    star(c,mx+Math.sin(v.levelAge*TAU)*14,my-Math.cos(v.levelAge*TAU)*14,3.12,'#ffefca',.45)
  }
  if(low){
    const r=.56+.41*Math.sin(t*5)
    glow(c,mx,my+17.42,12,'#ff2743',r)
    ring(c,mx,my,12.94,'#ff654eb3',.52+.74*r)
  }
  if(pulse>.01){
    const col=restoring?'#91ffdc':'#ff3253'
    glow(c,mx,my,21,col,pulse*(reduced?.18:.41))
    c.save();c.globalAlpha*=pulse
    ring(c,mx,my,13,col,1.24)
    c.restore()
  }
  const ny=34.33
  const count=flaskMax(s)
  for(let j=0;j<count;j++){
    const xx=x+6.25+j*10.3,hasDose=p.vials>j
    const using=p.drink>0&&!p.healed&&j===p.vials-1
    const changed=hasDose!==(v.before>j)
    const a=changed?sat(v.bottleAge/.42):1
    if(using||a<1)glow(c,xx,ny,10.31,'#ff784c',using?.72:1-a)
    goldwork(c,hasDose?'flask':'glass',xx+.94,ny-(using?1.43:0),12.84+(using?1.86:0)+Math.sin(Math.PI*a)*2,hasDose?1:.8)
    if(a<1)star(c,xx-1,ny+1-a*9,2.69*(1-a),'#ffdf91',a)
  }
  const k=x+count*10.3+9.6
  const art=arts[s.art],ok=p.mp>=fee&&p.spellCD<=0
  const xx=k+4
  diamond(c,xx,ny,6.1,'#080d1c',ok?art.color:C.dusk,.39,1.05)
  goldwork(c,'socket',xx,ny,17.39,.97,15.8)
  icon(c,s.art,xx,ny,8.31,ok?1:.45)
  if(p.spellCD>0)ring(c,xx,ny,5.51,art.color,.89,start,start+TAU*(1-sat(p.spellCD/art.cd)))
  const drift=p.dashCooldown>0||p.dashAir&&!p.grounded&&!has(s,'lark')
  if(s.flags.drift)icon(c,'drift',k+18.2,ny,10.74,drift?.38:1)
  if(s.flags.wing)icon(c,'wing',k+31,ny,10.08,p.wings?.3:1)
  if(s.flags.thread)icon(c,'thread',k+44,ny,10.34,p.hookCD>0?.37:1)
  if(s.flags.carp&&g.room.pools)icon(c,'carp',k+(s.flags.trace?70:57),ny,11.54,p.swim&&p.rushCD>0?.39:1)
  if(s.flags.trace){
    const nx=k+57
    if(g.trace)glow(c,nx,ny,10.8,'#fd73e5',.62+.16*Math.sin(t*5))
    icon(c,64,nx,ny,10.65,g.needleCool>0?.47:1)
    if(g.needleCool>0)ring(c,nx,ny,5.3,'#ffe2fa',.91,start,start+TAU*(1-sat(g.needleCool/1.29)))
    else if(g.trace)diamond(c,nx,ny+6,1.65,'#ffb9df')
  }
  {
    const yy=ny+2.61,ready=!p.swim&&formReady(s.weapon,p.mp,p.formCD),ink=weapons[s.weapon].color
    diamond(c,28,yy,6.55,'#0a1328',ready?ink:C.dusk,.64)
    icon(c,s.weapon,28,yy,10.13,ready?1:.49)
    if(p.formCD>0)ring(c,28,yy,5.68,ink,.94,start,start+TAU*(1-sat(p.formCD/forms[s.weapon].cd)))
    if(ready)star(c,32.8,yy-3.8,1.93,ink)
    if(g.swapTimer>0){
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
}
