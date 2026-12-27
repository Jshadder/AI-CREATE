import {water} from './tide.ts'
import type {Game} from './game.ts'
import type {Ctx} from './draw.ts'
import type {Platform} from './model.ts'
import {clamp,mod,W,H,TAU,sat,lerp} from './math.ts'
import {R,rect,ln,line,glow,ring,ellipse,diamond,dot,sprite,icon,clipRect,stroke,star,gradient,polygon} from './draw.ts'

export function carpGate(c:Ctx,s:Platform,t:number){
  const {x,y,w,h}=s
  const n=Math.floor(Math.max(w,h)/10),cx=x+w*.5,cy=y+h*.5
  rect(c,x,y,w,h,'#080d29')
  rect(c,x+2,y+2,w-4,h-4,'#182858')
  for(let i=0;i<n;i++){
    const xx=h>w?cx:x+(i+.5)*w/n,yy=h>w?y+(i+.5)*h/n:cy
    const d=mod(i+t*4,7)
    diamond(c,xx,yy,d<1?6:4,d<1?'#fff0a8':'#c94735','#ffb64d',1)
    line(c,xx-3,yy,xx,yy+3,'#ffdcc1')
  }
  for(const d of [-1,1]){
    if(h>w){
      line(c,cx+d*(w/2-2),y,cx+d*(w/2-2),y+h,'#ffd18c')
      line(c,cx+d*(w/2-4),y,cx+d*(w/2-4),y+h,'#d8733c')
    }else{
      line(c,x,cy+d*(h/2-2),x+w,cy+d*(h/2-2),'#ffd18c')
      line(c,x,cy+d*(h/2-4),x+w,cy+d*(h/2-4),'#d8733c')
    }
  }
  glow(c,cx,cy,32,'#ff8a24',.37+.1*Math.sin(t*6))
  diamond(c,cx,cy,19,'#090d20','#fff6ec',1)
  icon(c,68,cx,cy,21)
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
    for(let i=0;i<w;i+=3){
      const q=R(1.46*Math.sin(t*3+i*.095)+1.11*Math.sin(t*4.32-i*.15))
      rect(c,x+i,y-3+q,3,5,'#40dfee')
      rect(c,x+i,y-3+q,3,1,'#ecffff')
      if(Math.cos(t*3+i*.09)>.46)rect(c,x+i,y+3+q,3,1,'#99ffff')
      if(q===-2)rect(c,x+i,y-4+q,3,3,'#baffff')
    }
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
  const gold='#dda85a',blue='#285787',shadow='#101737',light='#cae8ea'
  const bowl=y-(font?19:7)
  c.save()
  ellipse(c,x,y,17,2,'#070619d4')
  if(font){
    rect(c,x-6,bowl,12,y-bowl-2,shadow)
    for(let i=0;i<3;i++){
      const dx=x-4+i*3
      rect(c,dx,bowl,2,y-bowl-2,blue);rect(c,dx,bowl,1,y-bowl-2,'#5990b4')
    }
  }
  rect(c,x-10,y-4,21,4,shadow);rect(c,x-9,y-4,19,1,gold)
  const height=font?9:23
  for(let q=0;q<=height;q++){
    const u=q/height
    const half=R(font?Math.sqrt(1-(u-.15)**2)*16:8+5*Math.sin(u*Math.PI)-2*u)
    const yy=bowl-height+q
    rect(c,x-half-1,yy,half*2+3,1,shadow)
    rect(c,x-half,yy,half*2+1,1,'#567aa3')
    rect(c,x-half+1,yy,half*1.44,1,'#a1bfcc')
    rect(c,x-half+2,yy,Math.max(1,half*.39),1,light)
    if(q===2||q===height-1)rect(c,x-half,yy,half*2+1,1,blue)
  }
  for(let j=-1;j<=1;j++){
    const X=x+j*8,Y=bowl-Math.floor(height*.5)
    diamond(c,X,Y,font?2:4,blue,undefined,.76,1)
    if(!font)diamond(c,X,Y,2,'#89afda')
    rect(c,X,Y,1,1,gold)
  }
  const rim=bowl-height,r=font?17:9
  ellipse(c,x,rim,r,3,gold)
  ellipse(c,x,rim-1,r-1,2,font?'#97f3fb':shadow)
  line(c,x-r+2,rim+1,x+r-2,rim+1,light)
  if(font){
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

