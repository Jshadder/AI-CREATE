import {part} from './clockwork.ts'
import {surf} from './current.ts'
import {water} from './tide.ts'
import type {Game} from './game.ts'
import type {Ctx} from './draw.ts'
import type {Platform} from './model.ts'
import {clamp,mod,W,H,TAU,sat,lerp} from './math.ts'
import {R,rect,ln,line,glow,ring,ellipse,diamond,dot,sprite,icon,clipRect,stroke,star,gradient,polygon} from './draw.ts'

export function carpGate(c:Ctx,s:Platform,t:number){
  const {x,y,w,h}=s
  const X=x+w*.5,Y=y+h*.5,a=.5+.5*Math.sin(3.85*t)
  if(h>w){
    const door=w*2.57,d=(h-door)*.5,n=Math.max(1,Math.round(d/64))
    for(let j=0;j<n;j++){
      const h=d/n
      part(c,'ceramic',x,y+h*j,w,h+.32)
      part(c,'ceramic',x,Y+door*.5+h*j,w,h+.32)
    }
    part(c,'carpGate',x-4,Y-door*.5,w+8,door+.38)
    glow(c,X,Y,29,'#ff6e31',.23+.22*a)
    for(const k of [-1,1]){
      star(c,X,Y+k*(door*.45),1.82+1.08*a,'#ffc766',k*t)
    }
  }else{
    part(c,'hatch',x,y,w,h+1.6)
    part(c,'badge',X-15,Y-15,30,30)
    glow(c,X,Y,26,'#ff741d',.21+.19*a)
    star(c,X,Y-14,3.71,'#ffe9b0',t)
  }
}
export function pools(c:Ctx,g:Game,t:number,cx:number,cy:number){
  if(!g.room.pools)return
  const particles=g.settings.particles
  for(const o of g.room.pools){
    const r=water(o,g.s,g.time)
    if(!r||r.x+r.w<cx-18||r.y+r.h<cy-18||r.x>cx+W+18||r.y>cy+H+18)continue
    const x=R(r.x),y=R(r.y),w=r.w,h=r.h,mid=x+w/2
    c.save()
    clipRect(c,x-1,y-5,w+2,h+8)
    rect(c,x,y,w,h,gradient(c,x,y,x,y+h,'#47f3ffa3','#209ada85','#083d96b9','#266dbc98'))
    rect(c,x,y,w,h,gradient(c,x,y,x+w,y,'#3cddff5e','#0719430f','#13ecfa39'))
    rect(c,x,y+1,2,h-2,'#81f4ff87');rect(c,x+w-2,y+1,2,h-2,'#81f4ff87')
    rect(c,x,y+h-1,w,1,'#5cc8ebc9')
    for(let i=0;i<w+h*.32;i+=49){
      const j=x+i+Math.sin(.6*t+i)*4
      const end=j-h*.32
      polygon(c,[j,y,j+12,y,end+28,y+h,end,y+h],'#44ffff15')
      polygon(c,[j+18,y,j+21,y,end+37,y+h,end+34,y+h],'#bfffee15')
    }
    for(let i=0;i<Math.floor(w*h*particles/1130);i++){
      const v=mod(t*(25+i%17)+i*17,h)
      const xx=x+mod(i*71.56+Math.sin(i+t*2.8)*3.7+4,w)
      const yy=y+h-v
      if(i%4===0){
        ring(c,xx,yy,1.12+(i%3)*.48,'#a1efffa8',.86)
        rect(c,xx-1,yy-1,1,1,'#e9ffff')
      }else rect(c,xx,yy,1,2,'#68daf5c9')
    }
    surf(c,g,3,t,cx,x,y,w,h)
    for(let j=0;j<2;j++){
      const sx=j?x+w-1:x
      for(let i=0;i<h;i+=24){
        const v=mod(t*23+i,h)
        rect(c,sx,y+h-v,1,4,'#c8ffffdd')
      }
    }
    c.restore()
    if(w>=98&&h>60){
      const f=mod(t*.18+o.x*.143,1)
      const x0=mid+Math.cos(f*TAU)*(w*.34)
      const y0=y+h*.49+Math.sin(f*TAU*2)*h*.21
      sprite(c,'koi'+(Math.floor(t*7)%4),x0,y0,f>.5?1:-1,.45,'#b5fff9',.4)
      sprite(c,'koi'+(Math.floor(t*9)%4),x0+6,y0+10,f>.5?1:-1,.31,'#bef9ff',.52)
    }
  }
}
export function paintFish(c:Ctx,g:Game,t:number){
  const p=g.p
  if(g.respawnTimer>0)return
  const f=p.face,x=R(p.x),y=R(p.y-8+Math.sin(t*4.58)*.55)
  const n='koi'+Math.floor(p.swimAge*(p.rush?17:10))%4
  const a=p.swimAngle*f
  const rush=p.rush>0
  if(rush){
    for(let i=3;i>=1;i--){
      const k=i*.023
      c.save();c.translate(R(x-p.vx*k),R(y-p.vy*k));c.rotate(a)
      sprite(c,n,0,10,f,1,i>1?'#ff5737':'#ffd5a1',.62-i*.14);c.restore()
    }
  }
  c.save()
  c.translate(x,y);c.rotate(a)
  if(p.hurt||p.inv>.15&&!rush&&Math.floor(t*24)%2)c.globalAlpha=.71
  glow(c,0,0,rush?35:24,'#ffd06a',rush?.56:.28)
  sprite(c,n,-1,10,f,1,'#130822')
  sprite(c,n,0,11,f,1,'#130822')
  sprite(c,n,0,9,f,1,'#ffe5a7',.91)
  sprite(c,n,0,10,f)
  if(rush){
    line(c,-f*23,0,f*17,0,'#fff9cb')
    star(c,f*10,-1,4.67,'#fffcd3',0)
  }
  c.restore()
  if(p.rushCD>.02){
    const d=sat(1-p.rushCD/.354)
    rect(c,x-9,y+14,18,2,'#0b203e')
    rect(c,x-9,y+14,d*18,1,'#ffce7e')
  }
}


export function porcelain(c:Ctx,x:number,y:number,t:number,font:boolean){
  // A little cobalt bowl on a fluted pedestal in the atelier and refectory.
  const rim=y-(font?27:24)
  c.save()
  ellipse(c,x,y,19,2,'#070619d4')
  part(c,'basin',x-(font?22:15),rim-2,font?44:30,y-rim+2)
  if(font){
    ellipse(c,x,rim,18,1.29,'#97f3fb')
    glow(c,x,rim-10,31,'#00e4ff',.38)
    for(let j=0;j<3;j++){
      const dx=x+(j-1)*9,amp=j===1?24:13
      for(let q=0;q<amp;q++){
        const u=q/amp
        rect(c,dx+Math.cos(u*2.6+t*6+j)*u*2.2,rim-q,1,1,mod(q+q*.4-t*51+j,8)<4?'#a2faff':'#53c9fbc9')
      }
      const a=mod(t*1.55+j*.32,1)
      rect(c,dx+(j-1)*a*4,rim-amp-5*Math.sin(a*Math.PI),2,2,'#c3ffff')
    }
  }else{
    for(let j=-2;j<=2;j++){
      const tip=x+j*5,top=rim-20-4*Math.sin(j*4)
      line(c,x+j*2,rim,tip,top,'#586666')
      ellipse(c,x+j*3,rim-9,1.8,5,'#98a0a3',j*.46)
      for(let step=0;step<5;step++){
        dot(c,tip+Math.sin(step*1.26)*3,top+Math.cos(step*1.26)*2.6,2,j%2?'#cc5038':'#e0814d')
      }
      dot(c,tip,top,1.4,'#ffe68d')
    }
  }
  c.restore()
}

