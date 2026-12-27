import {fracture} from './fracture.ts'
import type {Game} from './game.ts'
import type {Platform,ObjectDef} from './model.ts'
import {machines,type Fitting} from './mechanisms.ts'
import {type Ctx,images,snap,glow,detail,clipRect,ring,ln,rect,diamond,star,sprite,icon,ellipse,gradient,polygon} from './draw.ts'
import {sat,smooth,ease,lerp,TAU,clamp,mod} from './math.ts'
import {world} from './world.ts'
import {owns} from './save.ts'

// The atlas is cut at native pixels. Aspect ratios are chosen at the
// individual rooms so that the visible top is the actual point of contact.
export function part(c:Ctx,k:Fitting,x:number,y:number,w:number,h:number,opacity=1) {
  if(w<=0||h<=0||opacity<=0)return
  const [xx,yy,ww,hh]=machines[k]
  const a=c.globalAlpha,b=c.imageSmoothingEnabled
  c.globalAlpha*=sat(opacity)
  c.imageSmoothingEnabled=true
  c.drawImage(images.machines,xx,yy,ww,hh,snap(x),snap(y),snap(w),snap(h))
  c.imageSmoothingEnabled=b;c.globalAlpha=a
}
export function leash(c:Ctx,x:number,a:number,b:number,w=3.65,opacity=.79){
  if(b<=a)return
  c.save();clipRect(c,x-w*.5,a,w,b-a)
  ln(c,x,a,x,b,'#050515',w*.47)
  const h=w*8.31
  for(let y=a;y<b;y+=h-.25)detail(c,'chain',x-w*.5,y,w,h,opacity)
  c.restore()
}
function shutter(c:Ctx,p:Platform,fraction:number){
  const {x,y,w,h}=p
  // Two leaves slide away horizontally as the last bell rings.
  for(const d of [-1,1]){
    c.save();clipRect(c,x,y,w,h+8)
    const base=x+w*.5+(d<0?-w*.5:0)+fraction*w*d*.5
    for(let j=0;j<2;j++)part(c,'cogs',base+w*.25*j,y,w*.25+.46,h+1)
    ln(c,base,y+h-2,base+w*.5,y+h-2,'#ffdb8d',.67)
    c.restore()
  }
}
function gate(c:Ctx,g:Game,p:Platform,t:number){
  const {x,y,w,h}=p,a=g.time-(p.switchedAt??-100)
  const lift=p.active?0:ease(a/.48)
  if(lift>=1)return
  if(w>h){shutter(c,p,lift);return}
  const key=p.key||''
  const watch=key==='holdEast'||key==='holdWest'||key==='twin|keeper'
  const bars=p.kind==='seal'||key.endsWith('Bell')
  const color=watch?'#ff9d64':bars?'#bacfff':'#ffb748'
  const k=watch?'clock':bars?'pipes':'gate'
  const X=x+w*.5,top=y-lift*(h+3),foot=top+h
  // The centre is ornate, while the upper section recedes into the arch.
  // The side rails have the same separation as the collision box.
  c.save();clipRect(c,x-13,y,w+26,h+.46)
  if(p.kind==='wall'){
    const n=h<131?1:2
    for(let i=0;i<n;i++){
      part(c,'masonry',X-w*.6,top+i*h/n,w*1.2,h/n+1)
    }
    if(Math.sin(t*2.1)>.76){
      const xx=X+Math.sin(t*22)*3
      glow(c,xx,foot-49,13,'#efa65d',.45)
      star(c,xx,foot-49,2.83,'#ffe3ac',t*.41)
    }
    c.restore();return
  }
  const shaft=clamp(w+6,24,34),height=clamp(shaft*3.79,86,127)
  const post=foot-height
  for(const d of [-1,1]){
    const xx=X+d*(w*.5-1.18)
    detail(c,'column',xx-3,top-3,6,Math.max(1,h-height+37),.96)
    leash(c,xx-d*4,top,post+14,4.27,.84)
    ln(c,xx+d*2,top,xx+d*2,post+23,color+'5b',.42)
  }
  part(c,k,X-shaft*.5,post,shaft,height+.46)
  const gemY=post+height*(watch?.436:bars?.46:.47)
  const hot=watch&&!!g.lockScore&&g.lockScore.key===key
  const amp=.5+.5*Math.sin(t*3.8)
  glow(c,X,gemY,18+amp*6,color,hot?.86:.23+amp*.15)
  if(watch){
    const r=shaft*.306
    if(hot){
      ring(c,X,gemY,r+1.5+amp*2,'#ffe695a8',.6)
      star(c,X,gemY,3.1,'#fff4b2',t*1.17)
    }
    if(lift>0)glow(c,X,gemY,29,'#86f5ff',1-lift)
  }else if(!bars){
    diamond(c,X,gemY,1.18,'#ec6545')
  }
  c.restore()
}
function bridge(c:Ctx,g:Game,p:Platform,t:number){
  const {x,y,w,key}=p
  const u=ease((g.time-(p.switchedAt??-100))/.34)
  const lace=g.room.zone==='opera',moon=g.room.zone==='tower'
  const color=lace?'#ff89cf':'#8ef0ff'
  const warm=key&&g.pulses[key]||0
  const held=key&&key!=='minutePath'
  const soon=!held&&warm>0&&warm<1.16
  if(!p.active){
    if(u<1)part(c,lace?'silk':moon?'zodiac':'tide',x,y+10*u,w,16,.63*(1-u))
    const b=.44+.16*Math.sin(t*2)
    c.save();c.globalAlpha*=b
    for(let i=6;i<w-1;i+=11){
      diamond(c,x+i,y+.28*Math.sin(t*3+i*.8),1.11,color)
    }
    c.restore();return
  }
  const fade=soon?.55+.35*Math.cos(t*27):.91
  const height=clamp(w*.161,12.6,21)
  const k=lace?'silk':moon?'zodiac':'tide'
  // A conducting edge is visible from the first traversable frame.
  ln(c,x,y+.46,x+w,y+.46,soon?'#ffd899':'#dbffff',.83)
  part(c,k,x,y,w,height,fade*(.46+u*.54))
  if(u<1){
    const width=w*u*.5
    glow(c,x+width,y,20,color,.71);glow(c,x+w-width,y,20,color,.71)
    ln(c,x+width,y,x+w-width,y,color,1.41)
  }
  if(!held&&warm>0){
    const amber=soon?'#ff9370':'#ffdc9f'
    const remaining=w*sat(warm/5)*.5
    ln(c,x+w*.5-remaining,y+2.25,x+w*.5+remaining,y+2.25,amber,1.26)
    for(const d of [-1,1])star(c,x+w*.5+d*remaining,y+2,2.56,amber,t)
  }
  for(let i=0;i<7;i++){
    const a=mod(t*.57+i/7,1)
    const dx=mod(x*.73+i*29.69,w)
    diamond(c,x+dx,y+height*.63+a*15,(1-a)*1.14,color)
  }
}
function brittle(c:Ctx,g:Game,p:Platform,t:number){
  const {x,y,w,pressed}=p
  const wood=['deep','zephyr','foundry','reef'].includes(g.room.zone)
  const art=wood?'timber':'china',crack=wood?'rotten':'fragile'
  const h=w*(wood?.215:.178)
  if(!p.active){
    if(pressed>=2.05){
      const q=(pressed-2.05)/.3
      part(c,art,x,y+5*(1-q),w,h,q*.49)
      for(let j=1;j<5;j++)diamond(c,x+j*w/5,y,1.25*q,'#ffcfed')
    }else if(pressed<.99){
      const u=(pressed-.42)/.57
      for(let i=0;i<4;i++){
        const a=u*(1+(i%2)*.46)
        const d=(i+.5)*w*.25
        c.save();c.translate(x+d+(i-1.5)*a*4.22,y+a*a*86);c.rotate(a*(i%2?-.83:.69))
        clipRect(c,-w*.1225,0,w*.245,h)
        part(c,crack,-d,0,w,h,1-u)
        c.restore()
      }
    }
    return
  }
  const v=sat(pressed/.42)
  const dy=pressed>0?Math.sin(pressed*76)*v:0
  part(c,pressed>.108?crack:art,x,y+dy,w,h)
  ln(c,x+2,y+.4,x+w-2,y+.4,'#ffccf1',.52)
  if(v>0){
    glow(c,x+w*.5,y+4,16,'#ff934e',v*.9)
    for(let i=0;i<5;i++){
      const a=mod(pressed*6+i*.22,1)
      diamond(c,x+4+mod(i*32,w-7),y+6+19*a*a,.98*v,'#ffbdab')
    }
  }
}
function glass(c:Ctx,g:Game,p:Platform,t:number){
  const {x,y,w,h}=p,X=x+w*.5
  const near=g.p.x>=x-20&&g.p.x<=x+w+20&&Math.abs(g.p.y-y)<162
  const warning=near&&g.p.dive
  const v=.5+.5*Math.cos(t*3)
  part(c,warning?'craze':'amber',x,y,w,h+5)
  ln(c,x+3,y+.52,x+w-3,y+.52,'#ffe78f',.75)
  glow(c,X,y+h*.43,27,'#f7b24b',.47+.21*v)
  // Plunge indicator appears even before the power is obtained.
  for(let j=0;j<2;j++){
    const Y=y+4.71+j*3.7+(near?v*1.2:0)
    polygon(c,[X-4,Y-1,X,Y+1.45,X+4,Y-1,X,Y+3.1],'#fffcce','#702517',.36)
  }
}
function spray(c:Ctx,g:Game,p:Platform,t:number){
  const {x,y,w}=p
  const left=g.pulses[p.key!]||0
  const a=p.active?1:.54
  c.save()
  for(let i=0;i<11;i++){
    const f=i/10
    const u=mod(t*(.67+.12*Math.cos(i))+Math.sin(i*8.55),1)
    const X=snap(x+f*w),Y=snap(y+(p.active?3+Math.sin(i*3.2)*1.36:(u-.38)*31))
    const h=p.active?6+3*Math.sin(f*3.14):3+Math.sin(i*11)*1.3
    c.globalAlpha=a*(p.active?1:Math.sin(Math.PI*u))
    if(p.active){
      const yy=y+4+Math.cos(i*11)*1.67
      ellipse(c,X,yy,4.44,h*.67,'#309cca9e')
      ellipse(c,X,yy+1.6,2.48,h*.37,'#8edefb91')
      ln(c,X-1,yy+h*.46,X+1.18,yy+h*.46,'#c4f1ffb1',.78)
      continue
    }
    polygon(c,[X,Y-h,X+h*.51,Y-1,X+h*.48,Y+h*.32,X,Y+h*.52,X-h*.52,Y,X-h*.3,Y-h*.58],
      gradient(c,X-h*.5,Y,X+h*.5,Y,'#c7ffff','#31abc7','#1776b1','#a3edf6'),'#adffff',.44)
    ln(c,X-h*.26,Y-h*.32,X-h*.23,Y,'#f4ffff',.85)
  }
  c.globalAlpha=1
  if(p.active){
    const flash=left<1?.68+Math.cos(left*19)*.21:1
    c.globalAlpha=flash
    part(c,'tide',x,y,w,12,.91)
    rect(c,x,y,w,7,gradient(c,x,y,x,y+7,'#fbffd9','#84e6ff9e','#289df53a','#2752ac00'))
    ln(c,x,y,x+w,y,'#feffef',1.35)
    for(let i=0;i<4;i++)star(c,x+mod(t*17+i*w*.25,w),y,.88+1.8*Math.sin(i*2+t*4)**2,'#fffade',t)
  }else{
    for(let i=0;i<w;i+=5)ln(c,x+i,y,x+i+2.5,y,'#bcffffac',.69)
  }
  for(const X of [x,x+w]){
    diamond(c,X,y,p.active?3.69:2.74,p.active?'#fffbd3':'#11426d','#bafaff',.67,1.46)
    glow(c,X,y,11,'#5df5ff',p.active?.79:.47)
  }
  c.restore()
}
export function machine(c:Ctx,g:Game,p:Platform,t:number){
  if(p.style==='droplet'){spray(c,g,p,t);return true}
  if(p.rupture&&!p.active&&p.breakable!=='ram'){
    fracture(c,g,p,ctx=>p.kind==='glass'?glass(ctx,g,p,t):gate(ctx,g,{...p,active:true},t))
    return true
  }
  switch(p.kind){
    case 'door':case 'seal':case 'wall':if(p.breakable==='ram')return false;gate(c,g,p,t);return true
    case 'glass':if(p.active)glass(c,g,p,t);return true
    case 'bridge':bridge(c,g,p,t);return true
    case 'crumb':brittle(c,g,p,t);return true
    default:return false
  }
}

export function conveyance(c:Ctx,g:Game,o:ObjectDef,t:number,cy:number){
  const open=owns(g.s,o.require),x=o.x,y=o.y
  const dir=world[o.to!].gridY>g.room.gridY?1:-1
  const mirror=o.style==='mirror'
  const focus=g.focus===o
  const warm=.5+.5*Math.sin(t*3.22+x)
  const y0=Math.max(cy-7,0)
  ellipse(c,x,y,23,2.6,'#040617ce')
  if(o.style==='stairs')sprite(c,'objects9',x,y,1,.91,undefined,.94)
  else if(mirror){
    const k=open?'mirror':'broken'
    const color=open?'#8afffc':'#ff5064'
    const X=open?24:21,Y=79
    part(c,k,x-X,y-Y+1,X*2,Y)
    glow(c,x,y-40,31,color,.39+warm*.22)
    if(open){
      c.save();c.translate(x,y-38);c.scale(.44,1)
      for(let i=0;i<4;i++){
        const a=mod(t*.66+i*.25,1)
        ring(c,0,0,5+16*(1-a),'#9affee98',.81,t+i*3.27,t+1.47+i*3.27)
      }
      c.restore()
      star(c,x,y-38,2.34+warm*1.12,'#fffabe',t*.64)
    }
  }else if(o.style==='chain'){
    leash(c,x,y0,y-69,4.31)
    part(c,'freight',x-24,y-75,48,76,open?.95:.78)
  }else{
    for(const d of [-1,1])leash(c,x+d*13,y0,y-54,3.17)
    part(c,'royal',x-18,y-72,36,73,open?.96:.81)
  }
  if(!open){
    const y0=y-21
    if(!mirror){
      for(const d of [-1,1]){
        c.save();c.translate(x,y0);c.rotate(d*1.18)
        leash(c,0,-19,19,3.06)
        c.restore()
      }
    }
    diamond(c,x,y0,7.53,'#080b1d','#9f7053',.71,1.17)
    icon(c,13,x,y0,12)
  }else{
    const Y=y-(mirror?36:28)+(focus?1.31:.86)*warm
    const col=mirror?'#c7fff9':'#ffdd92'
    glow(c,x,Y,22,col,focus?.56:.34)
    for(let i=0;i<2;i++){
      const y=Y+(i-.5)*6-1.4*dir
      polygon(c,[x-5,y-2*dir,x,y+.86*dir,x+5,y-2*dir,x,y+3.67*dir],i===0?'#fff8de':col,'#30162d',.41)
    }
  }
}
