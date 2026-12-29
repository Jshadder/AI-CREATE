import {beacons} from './beacons.ts'
import {truce} from './trucepaint.ts'
import type {Mob} from './model.ts'
import type {Ctx} from './draw.ts'
import {figure,ring,ln,glow,star,sprite,diamond,clipRect,gradient,rect} from './draw.ts'
import {surface,sparks} from './remains.ts'
import {bossFrames} from './bossFrames.ts'
import {drift} from './afterfall.ts'
import {sat,mod,TAU,smooth,lerp,ease} from './math.ts'
import {kneel,curtain} from './coda.ts'

// Phase transitions are an outward wave. The first ring collapses before
// the new attack pattern starts, so it can't be mistaken for a hitbox.
export function secondWind(c:Ctx,m:Mob,x:number,y:number,col:string){
  const mat=surface[m.kind],phase=m.state==='change'
  const t=m.age
  const r=m.h*.78,yy=y-m.h*.55
  const u=phase?sat(m.time/m.next):0
  glow(c,x,yy,m.h*1.16,col,phase?.48:m.phase>1?.21:.136)
  if(m.phase<=1||m.dead)return
  c.save()
  if(phase){
    const radius=r*(.91+.48*Math.sin(Math.PI*u))
    c.globalAlpha=.69*Math.sin(u*Math.PI)
    for(let k=0;k<8;k++){
      const a=k*TAU/8+smooth(u)*1.92
      ring(c,x,yy,radius,col,.84,a,a+.53)
      ring(c,x,yy,radius+2.9,'#ffdfaf',.5,a-.08,a+.38)
      diamond(c,x+Math.cos(a)*radius,yy+Math.sin(a)*radius,1.89,col,'#fff9de',.57)
    }
  }
  const n=phase?26:m.phase===3?11:7
  for(let j=0;j<n;j++){
    const w=mod(.62*t+j*.618,1)
    const k=(phase?u:w)
    const a=TAU*j*.383+1.62*t
    const xx=x+r*Math.cos(a)*(.61+.46*k)
    const Y=yy+(.54-k)*r*2.08
    const v=Math.sin(k*Math.PI)
    c.globalAlpha=v*(phase?.99:.67)
    drift(c,mat,xx,Y,(phase?1.46:.91)*(.6+v*.44),a,col,j)
  }
  c.restore()
}

// The close and release are tied to the landed silhouette. Cut only the
// exact outgoing texels, leaving other characters and particles untouched.
export function farewell(c:Ctx,m:Mob,key:string,x:number,y:number,d:number,col:string,flash:number) {
  if(m.kind==='twin'){truce(c,m);return}
  const t=m.dying
  const mat=surface[m.kind],light=sparks[mat][2]
  const u=smooth((t-.824)/.947)
  const z=sat((t-kneel)/.974)
  const closed=t>=kneel
  const q=bossFrames[key]||beacons[key]
  const top=closed?y-q[5]/q[6]:y-m.h
  const tip=lerp(y+3,top-4,u)
  const remaining=sat((curtain-t)/.38)
  c.save()
  if(closed){
    glow(c,x,y-10,m.w+27,col,(.27+u*.33)*remaining)
    c.save()
    c.translate(x,y-.34);c.scale(1,.142)
    const r=(m.w+9)*(.67+ease(z)*.42)
    c.globalAlpha=sat(z*7.5)*remaining
    for(let i=0;i<3;i++){
      const a=t*1.56+i*TAU/3
      ring(c,0,0,r+2,col,1.81,a,a+1.75)
      ring(c,0,0,r+6,light,.63,a+.43,a+2)
    }
    c.restore()
  }
  c.save()
  if(u>0){
    const cutoff=.205
    c.globalAlpha=1-u*cutoff
    clipRect(c,x-137,y-159,274,159+tip-y)
  }
  figure(c,key,x,y,d,1,.39)
  if(t<.184)sprite(c,key,x,y,d,1,light,(1-sat(t/.183))*.56*flash)
  if(u>0&&u<1){
    sprite(c,key,x,y,d,1,col,u*.81)
    clipRect(c,x-137,tip-4.81,274,5.31)
    sprite(c,key,x,y,d,1,'#fffbe1',.86)
  }
  c.restore()
  if(t>kneel){
    const n=44
    for(let i=0;i<n;i++){
      const a=11.386*i
      const age=(t-kneel-.622*mod(i*.32,1))/.91
      if(age<=0||age>=1)continue
      const p=Math.sin(age*Math.PI),width=m.w*(.29+age*.76)
      const X=x+width*(Math.cos(a)+.18*Math.sin(a+t*6.47))
      const Y=y-2-ease(age*.54)*(37+mod(i*37,57))
      c.globalAlpha=p*remaining
      drift(c,mat,X,Y,(.9+mod(i*.573,1))*p,a+t*(i%3?4.2:-2.22),col,i)
      if(i%7===0)star(c,X,Y,p*3.36,light,a+t)
    }
    if(z>.15){
      c.globalAlpha=(.26+.66*u)*remaining
      const h=m.h*(.67+1.14*z)
      const lightShaft=gradient(c,x,y-h,x,y,light+'00',col+'13',col+'69')
      for(let i=-3;i<=3;i++){
        const X=x+i*m.w*.174
        const high=h*(.49+.3*Math.sin(3.7*t+i*2.77))+.18*h
        rect(c,X-1.13,y-high,2.26,high,lightShaft)
      }
    }
  }
  c.restore()
}
