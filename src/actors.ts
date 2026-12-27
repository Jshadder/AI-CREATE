import type { Ctx } from './draw.ts'
import { canvas, R, rect, clipRect, stroke, ln, line, dot, ellipse, ring, polygon, diamond, star, gradient, radial, glow, sprite, tile, images, darken,icon,iconSprite } from './draw.ts'
import type { Room, Surface, Zone, Hazard, Platform, ObjectDef, Mob, Hero, BossKind, Species } from './model.ts'
import { W,H,TAU,clamp,rnd,seed,mod,tint,lerp,sat,sign,smooth } from './math.ts'
import { zones, entry, weapons, monsters, has, mpMax, hpMax } from './catalog.ts'
import { floorAt } from './physics.ts'
import type { Game } from './game.ts'
import { frames } from './frames.ts'

import {heroFrame,scarfAnchors} from './cels.ts'
import {gleamBlade} from './blade.ts'
export {heroFrame} from './cels.ts'

export function mobFrame(m:Mob){
  const a=m.anim
  const phase=m.age*9.1
  if(m.boss){
    if(m.dying>0||a==='hurt')return 5
    if(a==='idle'&&m.kind==='eclipse'||a==='fly'){
      const index=R((Math.cos(m.age*4.7)+1)*.96)
      return index
    }
    if(a==='walk')return [0,1,1,0][Math.floor(phase)%4]
    if(a==='step')return 1
    if(a==='wind')return m.kind==='eclipse'?3:2
    if(a==='attack')return m.kind==='siren'?3:m.kind==='scribe'?4:3
    if(a==='rush')return m.kind==='keeper'||m.kind==='twin'||m.kind==='orchid'||m.kind==='siren'||m.kind==='scribe'||m.kind==='alcyon'||m.kind==='eclipse'?4:3
    if(a==='raise')return m.kind==='orchid'?1:m.kind==='scribe'||m.kind==='siren'?3:m.kind==='eclipse'?4:4
    return 0
  }
  if(m.kind==='blade')return Math.floor(m.age*15)%4
  if(a==='wind')return 2
  if(a==='attack')return 3
  if(a==='hurt')return 1
  if(a==='fly'||a==='recover'&&monsters[m.kind].fly)return [0,1,2,1][Math.floor(m.age*(m.kind==='moth'?18:m.kind==='jelly'?6:11))%4]
  if(a==='walk')return Math.floor(m.age*Math.max(5,Math.abs(m.vx)*.19))%2
  if(a==='idle'&&m.kind!=='mimic')return m.kind==='crab'?Math.floor(m.age*2)%2:0
  return 0
}
function shadow(c:Ctx,g:Game,x:number,y:number,w:number) {
  const floor=floorAt(g.list,x,y,132)
  if(!floor)return
  const d=sat(1-(floor.y-y)/150)
  c.save();c.globalAlpha*=.34*d+.29
  clipRect(c,floor.x,floor.y-5,floor.w,10)
  ellipse(c,x,floor.y+.4,w*.71*(.49+d*.56),2.2,'#000414')
  c.restore()
}
function ribbons(c:Ctx,g:Game,x:number,y:number,n:number,t:number,dir:number){
  if(n===16&&g.p.hp<=0||n>=44&&n<=49)return
  const [ax,ay]=scarfAnchors[n]||scarfAnchors[0],p=g.p
  const speed=Math.abs(p.vx), air=clamp(p.vy/246,-.81,1.37)
  const fast=n===19||n>=22&&n<=29||n===36||n===51, falling=n===20||n===3&&air>0
  const length=fast?40:n===18?19:falling?22:24
  const step=length/9
  const X=R(x+ax*dir),Y=R(y-ay)
  const stream=t*(fast?17:7)
  for(let k=1;k>=0;k--){
    const nodes:number[]=[]
    const end:number[]=[]
    for(let i=0;i<10;i++){
      const u=i/9
      const dx=(step*i)*(k?.77:1)
      const curve=(fast?1.4:3.15)*Math.sin(stream-i*.68+k*1.84)*u
      const drift=falling?-u*16:(fast?-3*u:Math.pow(u,1.45)*7)-clamp(air,-.53,1)*u*9
      const xx=R(X-dx*dir),yy=R(Y+drift+curve+(k?u*4.25-1:0)-1)
      const size=u===1?0:Math.max(1,Math.round((1-.49*u)*(k?2:3)))
      nodes.push(xx,yy);end.unshift(xx,yy+size)
    }
    polygon(c,[...nodes,...end],k?'#991e38':'#e32c39','#4e152d',.66)
    for(let i=0;i<nodes.length-2;i+=2){
      line(c,nodes[i],nodes[i+1],nodes[i+2],nodes[i+3],k?'#e1373e':i<8?'#ff5b46':'#ff6349')
    }
  }
}
export function avatar(c:Ctx,g:Game,time:number) {
  const p=g.p,dir=p.face
  let x=R(p.x),y=R(p.y)
  const n=heroFrame(p.pose,p.age,p.run,g.s.weapon,p.swing?!p.swing.ground:!p.grounded)
  const key='hero'+n
  shadow(c,g,x,y,20)
  if(g.respawnTimer>0)return
  if(p.hook){
    const end=p.hook
    const grip=x+dir*14
    ln(c,grip,y-43,end.x,end.y,'#654440',2.8)
    line(c,grip,y-43,end.x,end.y,'#ffefb3')
    const len=Math.hypot(end.x-grip,end.y-y+43)
    for(let k=0;k<len;k+=6){
      const d=k/len
      diamond(c,lerp(grip,end.x,d),lerp(y-43,end.y,d),1.28,'#fff2ca')
    }
    star(c,end.x,end.y,7,'#fff4be',time*2)
  }
  for(const a of g.trail){
    const u=1-a.age/a.life
    sprite(c,'hero'+heroFrame(a.pose,a.frame,a.hold,g.s.weapon),a.x,a.y,a.face,1,a.color,u*.4)
    sprite(c,'hero'+heroFrame(a.pose,a.frame,a.hold,g.s.weapon),a.x,a.y,a.face,1,undefined,u*.21)
  }
  c.save()
  if(g.time>.29&&p.inv>.03&&p.hurt<=0&&p.dash<=0&&p.counter<=0&&p.inv<1.3&&Math.floor(time*22)%2===1)c.globalAlpha=.71
  if(p.dash){
    glow(c,x,y-21,28,'#ff254a',.46)
    for(let i=0;i<3;i++){
      const a=8+i*6
      line(c,x-37*dir,y-a,x+13*dir,y-a-1,i===1?'#ffd4ae':'#f4385a')
    }
  }
  if(p.streak>4&&g.s.flags.chime)glow(c,x,y-20,21,'#ffefa0',.25)
  // Dark one-pixel edge and a cold rim keep the silhouette legible against sun and glass.
  sprite(c,key,x-dir,y+1,dir,1,'#090818',.85)
  sprite(c,key,x+dir,y,dir,1,'#090818',.81)
  sprite(c,key,x,y-1,dir,1,'#f8eacc',.57)
  ribbons(c,g,x,y,n,time,dir)
  sprite(c,key,x,y,dir)
  if(p.hurt>.06)sprite(c,key,x,y,dir,1,'#fff4e3',g.settings.flash*.92)
  gleamBlade(c,g,n,x,y,dir,time)
  if(p.parry>0){
    const center=x+dir*4,a=dir===1?0:Math.PI
    ring(c,center,y-24,20,'#ffeb9c',1.6,a-1.22,a+1.22)
    ring(c,center,y-24,18,'#fff3c8',.88,a-1.42,a+1.42)
    glow(c,x+dir*14,y-24,24,'#f5c56e',.48)
  }
  if(p.counter>0){
    glow(c,x+dir*12,y-26,24,'#ffd160',.66)
    star(c,x+dir*10,y-28,5,'#fffaaf',time*7)
  }
  if(p.swing&&p.swing.t/p.swing.duration>.62&&p.swing.kind!=='finish'){
    const u=sat((p.swing.t/p.swing.duration-.62)/.38)
    star(c,x+dir*16,y-18,5*Math.sin(u*Math.PI),'#fffbc6',time*2)
  }
  if(p.dive>0){
    for(let i=0;i<3;i++){
      const dx=(i-1)*10
      line(c,x+dx,y-11,x+dx*1.4,y-52+(i===1?0:12),'#f8da83')
    }
    glow(c,x,y+7,17,'#ffd769',.72)
  }
  c.restore()
  if(has(g.s,'familiar')){
    const xx=x-dir*22+Math.cos(time*6)*2,yy=y-45+Math.sin(time*4.11)*4
    glow(c,xx,yy,15,'#73ddff',.61)
    iconSprite(c,'icon37',xx,yy,16,dir)
    star(c,xx+dir*5,yy-1,2,'#fff1bc')
  }
}
function windTell(c:Ctx,g:Game,m:Mob,x:number,y:number,t:number){
  const d=m.face, u=sat(m.time/m.next),cx=x+m.face*m.w*.45,cy=y-m.h*.65
  const danger=m.glow===2
  const color=danger?'#ff4a61':'#ffd36c', light=danger?'#ffcecc':'#fff5be'
  const r=m.boss?14:9
  const k=1-u
  glow(c,cx,cy,r*1.28+16*u,color,.42+u*.54)
  star(c,cx,cy,r*(.37+.6*u),light,t*2)
  const rad=r*(.4+k*.85)
  ring(c,cx,cy,rad,color,1.1,0,u*TAU)
  if(danger){
    ln(c,cx-4,cy-4,cx+4,cy+4,'#fff0cf',1.3)
    ln(c,cx-4,cy+4,cx+4,cy-4,'#fff0cf',1.3)
  }
  const dive=['moth','harpy','eel','gargoyle','blade','raptor'].includes(m.kind)||m.kind==='chilong'&&m.act===0||m.kind==='alcyon'&&(m.act===0||m.act===3)||m.kind==='orchid'&&m.act===2||m.kind==='siren'&&m.act===0||m.kind==='scribe'&&m.act===3
  if(dive){
    c.save();c.globalAlpha=.36+.38*u;c.strokeStyle=light;c.lineWidth=.8
    c.setLineDash([5,5]);c.lineDashOffset=-t*35
    c.beginPath();c.moveTo(cx,cy);c.lineTo(m.aim.x,m.aim.y);c.stroke()
    c.restore()
    ring(c,m.aim.x,m.aim.y,6,light,.89)
  }
  if(m.kind==='anvil'&&m.act===1){
    const end=m.tx
    c.save();c.globalAlpha=.33+.39*u
    line(c,x,y-3,end,y-3,'#ffdb79');line(c,x,y-6,end,y-6,'#ffaf55')
    for(let dx=mod(t*68,19);dx<Math.abs(end-x);dx+=19){
      const xx=x+d*dx
      line(c,xx,y-14,xx+d*5,y-11,light)
      line(c,xx,y-8,xx+d*5,y-11,light)
    }
    c.restore()
  }
  if(m.kind==='warden'&&m.act===2){
    const end=clamp(m.aim.x+d*45,24,W-24)
    c.save();c.globalAlpha=.28+.47*u;c.strokeStyle=light;c.lineWidth=.93
    c.setLineDash([6,4]);c.lineDashOffset=-t*42
    c.beginPath();c.moveTo(x,y-25);c.lineTo(end,y-25);c.stroke();c.restore()
    diamond(c,end,y-25,3.5,color,light,1)
  }
  if(m.kind==='jelly')ring(c,x,y-17,56,'#ff76b7',1.4,u*TAU,u*TAU+5.4)
  if(m.kind==='prima'&&(m.act===0||m.act===3)||m.kind==='ceramic'||m.kind==='lancer'||m.kind==='pike'||m.kind==='gunner'||m.kind==='shade'||m.kind==='keeper'&&m.act===0||m.kind==='warden'&&m.act===0){
    const dist=m.boss?101:m.kind==='pike'?78:126
    c.save();c.globalAlpha=.26+.25*u
    const cy=y-Math.min(22,m.h*.52)
    ln(c,x+d*8,cy,x+d*dist,cy,color,1);c.restore()
  }
}
export function enemies(c:Ctx,g:Game,t:number,cx:number,cy:number){
  for(const m of g.mobs){
    if(m.dead&&!m.boss||m.x<cx-90||m.x>cx+W+90||m.y<cy-23||m.y>cy+H+112)continue
    const def=monsters[m.kind]
    const f=mobFrame(m)
    const x=R(m.x), y=R(m.y+(m.boss&&def.fly&&m.state!=='attack'?Math.sin(t*3.5)*1.6:0))
    const d=m.kind==='eclipse'?1:m.face
    const k=m.kind+f, scale=m.spawn.veteran?1.14:1
    shadow(c,g,x,y,m.w*(m.boss?.94:.79))
    c.save()
    if(m.dying>0)c.globalAlpha=sat(1-(m.dying-.3)*.72)
    if(m.boss){
      glow(c,x,y-m.h*.55,m.h*1.06,def.color,m.phase>1?.24:.135)
      if(m.phase>1){
        const phase=(m.age*.49)%TAU
        for(let i=0;i<5;i++){
          const a=phase+i*TAU/5
          star(c,x+Math.cos(a)*m.w*.82,y-m.h*.61+Math.sin(a)*m.h*.76,2.6,def.color,phase)
        }
      }
    }
    if(m.kind==='reel'||m.kind==='prima'||m.kind==='pierrot'){
      const width=m.kind==='prima'?14:m.kind==='reel'?0:8
      const end=m.kind==='prima'&&m.phase>1
      const count=width?3:1
      for(let i=0;i<count;i++){
        const hand=i?i===1?-1:1:0
        const tipX=x+hand*width+Math.sin(t*4+i)*2
        const tipY=y-m.h*(hand?.58:.89)
        const anchor=tipX+hand*21+Math.sin(t*2.3)*7-m.vx*.074
        if(end){
          line(c,tipX,tipY,tipX+hand*5+Math.sin(t*5)*4,tipY-7,'#ffb0ba98')
          continue
        }
        const shimmer=mod(t*.7+i*.32,1)
        ln(c,anchor,cy-15,tipX,tipY,hand?'#ff9d9d93':'#ffdbbbad',.72)
        dot(c,lerp(anchor,tipX,shimmer),lerp(cy-15,tipY,shimmer),.84,'#ffeacf')
      }
    }
    if(m.kind==='wisp'||m.kind==='jelly'||m.kind==='chorus')glow(c,x,y-m.h*.53,m.h*1.3,def.color,.26)
    sprite(c,k,x-d,y+1,d,scale,'#090818',.9)
    sprite(c,k,x+d,y,d,scale,'#090818',.73)
    sprite(c,k,x,y-1,d,scale,'#f8eacc',m.boss?.39:.264)
    sprite(c,k,x,y,d,scale)
    if(m.flash>0||m.dying>0){
      const a=m.dying>0?.45+.45*Math.sin(t*36):sat(m.flash*18)
      sprite(c,k,x,y,d,scale,'#fff4e3',a*(g.settings.flash*.7+.28))
    }
    if(m.poison>0) {
      for(let j=0;j<3;j++){
        const xx=x+Math.sin(t*7+j*2)*m.w*.5,yy=y-mod(t*32+j*13,m.h+5)
        dot(c,xx,yy,1.2,'#bbef77')
      }
    }
    if(m.spawn.veteran)icon(c,7,x,y-m.h-14,12)
    if(m.state==='wind'&&m.glow>0)windTell(c,g,m,x,y,t)
    if(m.stun>.15) {
      for(let j=0;j<3;j++){
        const a=t*10+j*TAU/3
        star(c,x+Math.cos(a)*10,y-m.h-7+Math.sin(a)*3,2.86,'#ffe582',a)
      }
    }
    if(!m.boss&&g.settings.bar&&m.hp<m.maxHP&&m.hp>0){
      const w=Math.max(22,m.w+1),yy=y-m.h-(def.fly?14:8),xx=x-w*.5
      rect(c,xx-1,yy-1,w+2,4,'#130d20')
      rect(c,xx,yy,w,2,'#49263f')
      rect(c,xx,yy,w*m.hp/m.maxHP,2,'#e65457')
      rect(c,xx,yy,w*m.hp/m.maxHP,1,'#ffac70')
    }
    c.restore()
  }
  for(const d of g.drops){
    const col=d.kind==='coin'?'#ffca50':d.kind==='hp'?'#81ffb1':'#8acbff'
    glow(c,d.x,d.y,11,col,.47)
    if(d.kind==='coin'){
      ellipse(c,d.x,d.y,Math.abs(Math.sin(t*11)) *2.7+.3,3.7,'#ffcd61');rect(c,d.x-1,d.y-2,1,3,'#fff5c6')
    }else {
      diamond(c,d.x,d.y,3.8,col,'#202039',1,1.24);star(c,d.x,d.y,2.5,'#ffffff')
    }
  }
}

