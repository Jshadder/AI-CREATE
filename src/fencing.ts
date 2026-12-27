import type {Mob,ZoneHit} from './model.ts'
import {type Ctx,sprite,star,ln,ellipse,glow,ring,clipRect,gradient,polygon} from './draw.ts'
import {W,ease,lerp,sat,smooth} from './math.ts'
import {beat} from './companion.ts'

// The rapier travels along the horizontal hit rectangle. A short bright
// edge remains visible even with particle count and flashes turned down.
export function foil(c:Ctx,r:ZoneHit,u:number,fine:boolean){
  const x=r.dir===1?r.x:r.x+r.w
  const y=r.y+r.h*.5
  const reach=r.w,echo=r.kind==='shade'
  const z=sat(u/.31),thick=1-smooth((u-.57)/.43)
  const col=echo?'#ff906a':'#ff384c',light=echo?'#ffec98':'#ff98aa'
  c.save()
  c.translate(x,y);c.scale(r.dir,1)
  clipRect(c,0,-r.h/2,reach,r.h)
  c.globalAlpha*=.31+.69*thick
  const tip=reach*(.83+.17*ease(z))
  const edge=gradient(c,0,0,reach,0,col+'00',col,col,light,'#fff3c9')
  // A running pin of gold at the very end marks the maximum reach.
  const depth=(.41+.59*thick)*r.h*.37
  for(const d of [-1,1]){
    c.beginPath();c.moveTo(0,d*depth)
    c.quadraticCurveTo(tip*.32,d*depth*.21,tip,0)
    c.quadraticCurveTo(tip*.26,d*depth*.151,0,d*depth*.78)
    c.fillStyle=edge;c.fill()
  }
  polygon(c,[6,-depth*.37,tip,0,6,depth*.37],edge)
  ln(c,7,-.7,tip,0,'#ffdd9d',1.34)
  ln(c,13,.26,tip,0,'#fffef6',.87)
  if(fine){
    for(let i=0;i<3;i++){
      const q=sat(u*1.43-i*.17)
      if(q<=0||q>=1)continue
      c.save()
      c.translate(reach*(.22+q*.69),0);c.scale(.25,1)
      ring(c,0,0,3+q*12,i===1?'#fff6d9':light,1.61-q)
      c.restore()
    }
    for(let i=0;i<9;i++){
      const k=(i*.392)%1
      const a=(i%2?1:-1)*(.24+k*.7)
      const xx=reach*(.15+(i%5)*.116+.28*ease(u))
      const dy=a*depth*(.93+u*.84)
      ellipse(c,xx,dy,3.15,1.05,i%3===0?'#ffdb97':light,-dy*.044+u*2.6)
    }
  }
  glow(c,tip-1,0,15,light,.7*thick)
  star(c,tip-1.96,0,3.62+3.45*(1-u),'#fffaf2',.81+u*1.72)
  c.restore()
}

export function partnerEcho(c:Ctx,m:Mob,x:number,y:number,cel:number){
  const d=m.face
  if(m.state==='attack'&&m.vx!==0&&!m.stun){
    const first=m.origin.x,dist=Math.abs(x-first)
    const amount=(m.act===2?.44:.29)*sat(dist/23)*(1-smooth((m.time/m.next-.83)*6))
    for(let i=1;i<=3;i++){
      const xx=lerp(x,first,Math.min(.89,i*19/Math.max(1,dist)))
      if(Math.abs(xx-x)<4||xx<0||xx>W)continue
      sprite(c,'twin'+cel,xx,y,d,1,i%2?'#ff3b58':'#ffcea0',amount*(1-i*.19))
    }
  }
  if(m.state==='wind'&&m.act===1){
    // The five rays foreshadow the same fan as the five actual knives.
    const u=smooth((m.time/m.next-.26)/.74)
    const a=Math.atan2(m.aim.y-(m.y-m.h*.5),m.aim.x-m.x)
    const y0=y-m.h*.55
    c.save();c.globalAlpha=.88*u
    for(let i=-2;i<=2;i++){
      const k=a+1.15*i/4,cos=Math.cos(k),sin=Math.sin(k)
      const len=39+15*u
      const X=x+cos*len,Y=y0+sin*len
      ln(c,x+cos*26,y0+sin*26,X,Y,'#2c0922',1.88)
      ln(c,x+cos*26,y0+sin*26,X,Y,'#ffce8e',.66)
      star(c,X,Y,1.92,'#fff9db',k)
    }
    c.restore()
  }
  const age=m.age-m.lastParry
  if(m.lastParry&&age<beat*3){
    // A brief glimpse of her without the mask, following the old two taps.
    const p=age/(beat*3)
    const alpha=Math.sin(p*Math.PI)
    const X=x-d*(8+ease(p)*24)
    sprite(c,'fei'+(p<.52?53:54),X,y,d,1,undefined,.66*alpha)
    sprite(c,'fei'+(p<.52?53:54),X,y,d,1,'#ffaba3',.18*alpha)
    glow(c,X,y-19,23,'#ffbf84',.32*alpha)
  }
}
