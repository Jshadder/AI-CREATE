import type {Game} from './game.ts'
import {handAt,heightOf} from './sluices.ts'
import {type Ctx,snap,figure,sprite,ellipse,gradient,ln,glow,ring,diamond,star,polygon} from './draw.ts'
import {TAU,sat,mod,smooth} from './math.ts'

// The far bank is behind the grille. Her sword and the reflected glint
// cross in front of it so the instant of contact is visible on both sides.
export function sluicePartner(c:Ctx,g:Game,t:number){
  const a=g.lockScore,f=g.s.flags
  if(f.holdWest)return
  const high=!!f.holdEast,x=handAt(high),y=heightOf(high)+21
  if(x<g.camera.x-45||x>g.camera.x+525)return
  const u=a?a.age-a.turn:1
  const parry=!!a?.response
  const cel=parry?2:u<-.15?2:u<-.047?4:u<0?5:u<.222?6:u<.36?4:Math.floor(t*2.1)%2
  c.save()
  const alpha=a?1:sat((g.p.x-x-24)/60)
  c.globalAlpha*=alpha
  ellipse(c,x,y,14,1.62,'#03061bcb')
  glow(c,x,y-19,46,'#ea5a6d',.315)
  if(a&&u>=0&&u<.28)sprite(c,'fei5',x-6,y,1,1,'#d02d63',.22*(1-u/.28))
  figure(c,'fei'+cel,x,y,1,1,.34)
  if(cel===2||cel===6){
    const X=x+(cel===6?39:7),Y=y-(cel===6?21:51)
    glow(c,X,Y,19,'#ff9753',.43)
    star(c,X,Y,4.5,'#fff5b1',t*1.24)
  }else if(!a){
    const Y=y-56+Math.sin(t*3.67)
    diamond(c,x,Y,3.53,'#421021','#ffdfaa',.62,1.45)
    diamond(c,x,Y,2.09,'#ff786d')
  }
  c.restore()
}

export function sluiceGleam(c:Ctx,g:Game,t:number){
  const a=g.lockScore
  if(!a)return
  const p=g.p,x=snap(a.x),y=snap(a.y)
  if(a.age<a.turn){
    const k=smooth(a.age/(a.turn-.142))
    const v=.74+.26*Math.sin(t*14)
    glow(c,x,y,23,'#ff925b',.74)
    star(c,x,y,6*v,'#fff9d4',t*2)
    star(c,x,y,3.54,'#ffc7b0',-t)
    const span=26*Math.sin(k*Math.PI)
    for(let n=1;n<=4;n++){
      const X=x+n*span*.25,Y=y+.27*n*span*Math.cos(k*Math.PI)
      diamond(c,X,Y,1.5-n*.28,'#ffda98')
    }
  }else{
    const d=a.response?-1:1
    const col=a.response?'#78edff':'#ffac56',core=a.response?'#cefffb':'#fff9b2'
    const v=.5+.5*Math.cos(t*13)
    c.save();c.translate(x,y);c.scale(d,1)
    const beam=gradient(c,-52,0,3,0,col+'00',col+'92',core)
    glow(c,1,0,24+v*4,col,.78)
    polygon(c,[-52,-1.3,-6,-2.16,9,0,-6,2.16,-45,1.2],beam)
    ln(c,-43,0,9,0,beam,.6)
    // Two offset curved edges make the pair of blades recognisable
    // against either the dark gate or the illuminated water.
    for(const h of [-1,1]){
      c.save();c.scale(1,h)
      c.beginPath()
      c.moveTo(-9,-14);c.quadraticCurveTo(3,-8,7,0)
      c.lineTo(1,1);c.quadraticCurveTo(2,-6,-9,-14)
      c.fillStyle=beam;c.fill()
      c.strokeStyle=core;c.lineWidth=.56;c.stroke()
      c.restore()
      for(let j=0;j<5;j++){
        const u=mod(t*2.62+j*.2+(h<0?.094:0),1)
        const X=-u*45,Y=h*(2+u*6+Math.sin(j*36+t*8)*1.4)
        diamond(c,X,Y,1.27*(1-u),core)
      }
    }
    star(c,1,0,6.61+v*2,'#ffffee',.36)
    c.restore()
  }
  if(a.response)return
  const X=snap(p.x-12),Y=heightOf(a.high)
  const remain=a.turn-a.age+(X-a.start)/a.speed
  const k=sat(1-Math.abs(remain)*3.32)
  const ready=p.y>=Y-3&&p.y<=Y+46
  const col=ready?'#ffe396':'#91edf7'
  c.save()
  c.globalAlpha*=sat(a.age*4)*(.65+.35*k)
  if(k>0)glow(c,X,Y,22,col,k*.68)
  const r=11.75
  ring(c,X,Y,r,'#211527c0',2.29)
  ring(c,X,Y,r,col,.8)
  for(let j=0;j<4;j++){
    const angle=j*TAU/4
    ring(c,X,Y,r+2.31,col,.63,angle-.49,angle+.49)
    diamond(c,X+Math.cos(angle)*r,Y+Math.sin(angle)*r,1.43,col)
  }
  if(!ready&&p.y>Y+46){
    const h=Y+23-mod(t*13,8)
    polygon(c,[X-4,h+4,X,h,X+4,h+4,X,h+2],col)
  }else if(k>0){
    ring(c,X,Y,r+(1-k)*12,'#fffab5',.62+k*.64)
    if(k>.5)star(c,X,Y,6*k,'#fffde7',t)
  }
  c.restore()
}
