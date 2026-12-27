import type { Game } from './game.ts'
import type { ObjectDef,Room } from './model.ts'
import type { Ctx } from './draw.ts'
import { R,rect,ln,line,dot,ring,star,stroke,ellipse,diamond,sprite,tile,icon,gradient,polygon,glow } from './draw.ts'
import { W,H,lerp,smooth,mod,TAU,sat,clamp } from './math.ts'
import {onPlate} from './weave.ts'

export function airAndSilk(c:Ctx,g:Game,o:ObjectDef,t:number){
  const x=o.x,y=o.y
  if(o.kind==='plate'){
    const locked=!!g.s.flags[o.value!],on=locked||onPlate(g,o)
    const a=o.style==='pair',wave=Math.sin(t*3+x)
    const color=locked?'#7affce':a?'#ffbaf4':'#bfeaff'
    c.save()
    ellipse(c,x,y-1,24,4,'#14081d')
    rect(c,x-18,y-2,37,3,color)
    sprite(c,'butterfly',x,y+5+(on?2:0),1,1.13)
    glow(c,x,y-5,on?36:25,color,on?.89:.56+.14*wave)
    if(!locked&&!on){
      icon(c,59,x,y-21+wave*1.8,14.38)
      if(a)for(const d of [-1,1])diamond(c,x+11*d,y-20,2.3,'#fc8cda','#fff8cf',.51,1.21)
      else for(const d of [-1,1])line(c,x+10*d,y-23,x+14*d,y-20,color)
    }
    if(on)for(let j=0;j<10;j++){
      const u=mod(t*.83+j/10,1)
      c.globalAlpha=1-u
      rect(c,x+Math.cos(j*22.78+t)*20,y-u*25,1,1.72,color)
    }
    if(a&&!locked&&on){
      const remote=g.room.objects.find(v=>v!==o&&v.value===o.value)
      if(remote)for(let i=0;i<24;i++){
        const u=mod(t*.48+i/24,1)
        const l=lerp(x,remote.x,u),r=lerp(y,remote.y,u)-11-Math.sin(u*Math.PI)*41
        c.globalAlpha=.44
        diamond(c,l,r,1.31,'#f493d4')
      }
    }
    c.restore()
  }else if(o.kind==='envelope'){
    const f=Math.sin(t*3.54)
    ellipse(c,x,y,14,3,'#0b051c79')
    glow(c,x,y-22,34,'#ffd190',.83+f*.13)
    sprite(c,'letter',x,y-12+f*2,1,1.04)
    for(let i=0;i<4;i++){
      const a=t+i*TAU/4
      star(c,x+Math.cos(a)*21,y-22+Math.sin(a)*12,1.7+.73*Math.sin(t*4+i),'#fff9d2',a)
    }
  }else if(o.kind==='breeze'){
    const h=o.amount||120,hot=g.jet>0&&Math.abs(x-g.p.x)<40
    c.save()
    const alpha=hot?1:.73
    c.globalAlpha=alpha
    const y0=y-h
    rect(c,x-33,y0,66,h,gradient(c,x,y0,x,y,'#6fefff00','#67ecff2b','#8ad7ff50'))
    for(let i=0;i<4;i++){
      const u=mod(i*.25+t*.72,1)
      const dy=y-u*h
      c.globalAlpha=alpha*(1-u)
      ellipse(c,x,dy,26+Math.sin(u*TAU)*2,3.1,'#94eaff41')
      for(let j=-1;j<=1;j+=2){
        line(c,x,dy-4,x+j*6,dy+1,'#e0fcff')
        line(c,x+j*3,dy-2,x+j*15,dy+1,'#aeedfe')
      }
    }
    c.globalAlpha=alpha
    for(let j=0;j<19;j++){
      const u=mod(t*(1.13-(j%3)*.133)+j*.4781,1),xx=x+Math.cos(j*32+u*6.54)*25
      const yy=y-u*h
      rect(c,xx,yy,1,4+j%11,j%3===0?'#ddfeffbd':'#91e9fe87')
    }
    c.globalAlpha=1
    glow(c,x,y-7,39,'#60dfff',hot?.82:.54)
    const fan=y<=g.room.h-45
    if(fan)sprite(c,'turbine',x,y+3,1,.77)
    else {
      ellipse(c,x,y,32,4,'#134351')
      ellipse(c,x,y-2,30,3,'#64daff')
    }
    c.restore()
  }
}
export function loopedShadow(c:Ctx,g:Game,t:number,cx:number,cy:number){
  const p=g.p,b=g.trace
  if(b){
    const x=b.x,y=b.y,wave=Math.sin((g.time-b.created)*6)
    const far=x<cx+12||x>cx+W-12||y<cy+30||y>cy+H+15
    c.save()
    const dist=Math.hypot(p.x-x,p.y-y)
    if(dist>27){
      const len=Math.min(42,Math.ceil(dist/12))
      for(let j=1;j<len;j++){
        const u=mod((j+t*4)/len,1)
        rect(c,lerp(x,p.x,u),lerp(y,p.y,u)-18+Math.sin(u*Math.PI)*(6+3*wave),1.34,1.39,'#ffaddeb7')
      }
    }
    if(far){
      const X=clamp(x,cx+15,cx+W-15),Y=clamp(y-23,cy+44,cy+H-31)
      glow(c,X,Y,21,'#f099ff',.71)
      diamond(c,X,Y,8,'#190d27','#f7bbdc',.71)
      icon(c,64,X,Y,12)
    }else{
      glow(c,x,y-20,36,'#e97cff',.36+.08*wave)
      ellipse(c,x,y,15,2,'#ffc6f7')
      sprite(c,'hero0',x,y,b.face,1,'#ff8fea',.62)
      sprite(c,'hero0',x,y-1,b.face,1,'#fff6f1',.26)
      sprite(c,'hero0',x,y,b.face,1,undefined,.3)
      for(let i=0;i<9;i++){
        const q=mod(i/9+t*.47,1)
        rect(c,x-14+mod(i*119.1,28),y-51*q,1,2,'#fcb6fa')
      }
      diamond(c,x,y-52+wave*1.56,3.6,'#8b3278','#ffdeef',.86,1.25)
    }
    c.restore()
  }
  if(g.cut){
    const a=g.cut,u=sat(a.age/.29)
    c.save();c.globalAlpha=(1-u)**1.3
    const n=Math.min(12,Math.ceil(Math.hypot(a.x1-a.x0,a.y1-a.y0)/39))
    for(let j=0;j<n;j++){
      const x=lerp(a.x0,a.x1,j/n),y=lerp(a.y0,a.y1,j/n)
      sprite(c,'hero19',x,y,a.x0<a.x1?1:-1,1,'#fd73e5',.66-j/n*.47)
    }
    for(let i=-1;i<=1;i++)ln(c,a.x0,a.y0-17+i*12,a.x1,a.y1-21+i*3,'#ff8cd8',1.74)
    ln(c,a.x0,a.y0-18,a.x1,a.y1-21,'#fffbdc',2.3)
    c.restore()
  }
  if(g.windShield>0){
    const x=p.x,y=p.y-19
    c.save()
    for(let i=0;i<5;i++){
      const a=t*9+i*TAU/5
      ring(c,x,y,49+i%3*3,'#a4fff8c2',1.15,a,a+.9)
      ring(c,x,y,43+i%3*3,'#75eafca0',1,a+.32,a+.612)
      star(c,x+Math.cos(a)*49,y+Math.sin(a)*49,3,'#faffea',a)
    }
    c.restore()
  }
  if(g.shear>0){
    const d=g.shearSign
    for(let j=0;j<21;j++){
      const x=mod(937*j+t*d*509,531)-25,y=43+mod(j*137+t*32,171)
      ln(c,x,y,x-d*(26+j%8),y+2.5,'#b2f8ff9a')
    }
  }
}
export function footlights(c:Ctx,r:Room,t:number,cx:number,cy:number) {
  if(r.zone==='opera'){
    c.save();c.globalCompositeOperation='lighter'
    for(let j=0;j<3;j++){
      const q=43+j*211-cx*.05,x=q+Math.sin(t*.63+j*2.3)*67,y=223-cy*.04
      const f=gradient(c,q,0,x,y,'#ffeedb00','#ffd7bb09','#ffda9419')
      polygon(c,[q-5,0,q+5,0,x+42,y,x-42,y],f)
      ellipse(c,x,y,42,5,'#ffc69e15')
    }
    c.restore()
  }
  if(r.zone==='zephyr'&&r.vista==='zephyr'){
    for(let i=0;i<8;i++){
      const x=mod(t*21+i*9.8-cx*.21,611)-70,y=24+i*3.71+Math.cos(t*.91+i*1.62)*6
      const b=Math.sin(t*10+i*1.22)*2
      line(c,x-4,y-b,x,y,'#172541');line(c,x,y,x+3,y-b,'#172541')
    }
  }
}

