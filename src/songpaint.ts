import type {Game} from './game.ts'
import type {ZoneHit,Particle,Shot} from './model.ts'
import {type Ctx,glow,ring,star,ln,polygon,diamond,ellipse,sprite,gradient} from './draw.ts'
import {lerp,sat,TAU,smooth,ease,mod} from './math.ts'

export function sing(c:Ctx,f:Particle,u:number,low:boolean){
  const k=f.variant,d=f.angle,r=f.size*.5,a=sat((1-u)*1.64),n=k===3||k===4
  const size=.58+.43*ease(u*3)+.28*smooth((u-.44)*1.8)
  const x=f.x+(n?0:8*d*ease(u)),y=f.y-(n?0:u*5)
  c.save()
  c.globalAlpha=a
  c.imageSmoothingEnabled=true
  glow(c,x,y,r*1.83,f.color,.69)
  if(!low){
    for(let i=-1;i<=1;i+=2){
      const theta=d*(1-u)*2.92+i*TAU/4,rad=(r+4)*size
      ring(c,x,y,rad,f.color,.8,theta-1.32,theta+.15)
      ring(c,x,y,rad+2.7,'#fff1c4',.63,theta-.51,theta+.15)
      star(c,x+rad*Math.cos(theta),y+rad*Math.sin(theta),2.84,'#fff7e8',theta)
    }
  }
  sprite(c,'sigil'+k,x,y,d,r*size/27,undefined,n?.72:.88)
  if(k===3&&u>.25){
    // The little bronze clapper swings once per actual pulse.
    const angle=Math.sin((f.age-.134)*TAU/.134)*.22
    c.translate(x,y-r*.5);c.rotate(angle)
    sprite(c,'aria3',0,12,1,.826,undefined,.95)
  }
  c.restore()
}

export function waveBell(c:Ctx,r:ZoneHit,fine:boolean){
  if(r.age<r.delay)return
  const x=r.x+r.w*.5,y=r.y+r.h*.5
  const age=sat((r.age-r.delay)/r.life),width=r.w/2,rad=width*ease(age)
  const a=r.delay/.134
  c.save()
  c.globalAlpha=.6*sat((1-age)*3.7)
  glow(c,x,y,width*1.14,r.color,.5)
  ring(c,x,y,rad,'#82e4a4',3.16*(1-age)+.65)
  ring(c,x,y,rad,'#fffdbe',1.16)
  ring(c,x,y,width,'#8bf5d5',.61)
  if(fine){
    for(let j=0;j<8;j++){
      const A=j*TAU/8+a*.32+age*.527
      const R=rad+2.3
      const X=x+Math.cos(A)*R,Y=y+Math.sin(A)*R
      if(j%2===0){
        star(c,X,Y,3.6,'#fff8c3',A)
        diamond(c,X,Y,1.24,'#ffffed')
      }else{
        ellipse(c,X,Y,2.7,1.73,'#ffe09b',-.44)
        ln(c,X+2,Y,X+2,Y-8.1,'#fffae1',1.04)
        ln(c,X+2,Y-8,X+5,Y-5.6,'#ffeeaf',1.01)
      }
      ring(c,x,y,rad*.893,'#bafff0',.75,A+.21,A+.51)
    }
  }
  c.restore()
}

export function swallows(c:Ctx,g:Game,t:number){
  const x=g.p.x,y=g.p.y-18
  const age=1.16-g.windShield
  const a=sat(age*16)*sat(g.windShield*8)
  c.save()
  c.globalAlpha=a*.93
  c.imageSmoothingEnabled=true
  ring(c,x,y,47,'#acfff79c',.48)
  for(let j=0;j<2;j++){
    const theta=age*7.77+j*Math.PI
    const X=x+Math.cos(theta)*47,Y=y+Math.sin(theta)*47
    const flap=Math.sin(t*31+.274*j)
    ring(c,x,y,47,'#94f6f8bf',1.35,theta-2.64,theta)
    ring(c,x,y,52,'#e4fff9a9',.72,theta-2.21,theta-.33)
    const aa=theta+.23
    star(c,x+Math.cos(aa)*47,y+Math.sin(aa)*47,2.16,'#fff5ca',t)
    if(g.settings.light)continue
    for(let i=0;i<6;i++){
      const h=theta-1.7*i/6-(i%2?.37:.72)
      const d=43+8*Math.sin(i*.25-t*9)
      ring(c,x,y,d,i%2?'#a1d9ffc0':'#fff4c97a',.744,h-.38,h)
    }
    c.save()
    glow(c,X,Y,15,'#72f6ff',.79)
    c.translate(X,Y)
    c.rotate(theta+Math.PI/2)
    sprite(c,flap>0?'aria4':'aria5',0,0)
    c.restore()
  }
  c.restore()
}

// The origin of each cel marks the contact point, not the centre of its
// decorative tail. q's velocity has already been applied to the canvas.
export function paintedNote(c:Ctx,n:number,q:Shot,fine:boolean){
  const r=q.radius,k=q.kind
  const s=n===0?r/13:n===7?r/6:n===2?r/13:n===6?r/8:r/5
  c.imageSmoothingEnabled=true
  const flap=Math.sin(23*q.age)
  if(n===0){
    c.scale(1,q.vx<0?-1:1)
    c.rotate(flap*.078)
    ring(c,-10,0,15.69,'#9ce8ff',.81,-1.07,1.09)
    ring(c,-11,0,15.65,'#fffac5',1.26,-.74,.63)
    if(fine){
      for(let i=0;i<4;i++){
        const t=mod(i*.317+q.age*3.11,1)
        const y=(i%2?1:-1)*(11+3.14*Math.cos(t*4.8+i))
        ring(c,-t*21,y,2-.81*t,'#cff6ff',.76)
      }
    }
  }else if(n===7||n===1){
    c.scale(1,q.vx<0?-1:1)
    c.rotate(flap*(n===7?.19:.11))
  }else if(n===2||n===6){
    if(fine){
      const x=-Math.min(q.age*349,n===2?36:46)
      const ink=n===2?'#ffc462':'#caa7ff'
      const edge=gradient(c,x,0,0,0,ink+'00',ink+'82','#fffbd9')
      polygon(c,[x,-6.41,x*.67,0,x,6.41,2,.87,1,-1.2],edge)
      ln(c,x,-4,0,0,edge,.85)
      ln(c,x*.91,5,0,0,edge,.59)
    }
  }
  const id='aria'+n
  sprite(c,id,0,0,1,s)
  if(n===2||n===6)star(c,0,0,4.6+flap*1.35,'#fffced',q.age,.184)
  if(n===0&&fine)star(c,5,-6*flap,2.4,'#fff8c8',q.age*3)
}

export function kindle(c:Ctx,r:ZoneHit,fine:boolean,t:number){
  const u=sat((r.age-r.delay)/r.life),x=r.x+r.w*.5,y=r.y+r.h-6,w=r.w*.5
  const hot=r.age>=r.delay
  const a=hot?1-u:sat(1-(r.delay-r.age)/.243)*.8
  c.save()
  c.translate(x,y)
  c.globalAlpha*=a
  c.scale(1,.23)
  ring(c,0,0,w*.95,'#e03824',3)
  ring(c,0,0,w*.95,'#ffdb85',1.41)
  if(fine)ring(c,0,0,w*.78,'#ffac39',1.65,t*12,t*12+4.82)
  c.restore()
  if(!hot&&a>.1){
    glow(c,x,y-1,16,'#ff6d27',.48*a)
    star(c,x,y-1,7.31*a,'#ffe391',t*.34,.17)
  }
  if(!hot&&fine){
    c.save();c.globalAlpha*=a
    for(let i=0;i<5;i++){
      const xx=x+(i-2)*w*.42,v=mod(t*2.8+i*.271,1)
      ln(c,xx,y-v*23,xx+Math.sin(i),y-v*23-1-4*(1-v),'#ffcb73',.93)
    }
    c.restore()
  }
}
