import type {Game} from './game.ts'
import type {Hero} from './model.ts'
import type {Ctx} from './draw.ts'
import {scarfAnchors} from './cels.ts'
import {clamp,lerp,sat} from './math.ts'
import {gradient,snap} from './draw.ts'

// Only the ends beyond the two hand-painted folds move independently.
// Positions are in world coordinates. A stop, a fall and a reversal transfer
// different amounts of momentum, without ever entering player physics.
type Link={x:number;y:number;px:number;py:number;edge:number}
const count=8
const points=()=>Array.from({length:count+1},():Link=>({x:0,y:0,px:0,py:0,edge:0}))
export class Ribbon {
  parts=[points(),points()]
  last=-1
  lastX=0
  lastY=0
  lastDir=1
  tag=''
  tick(x:number,y:number,dir:number,vx:number,vy:number,cel:number,t:number,room:string,wind:number){
    const [dx,h]=scarfAnchors[cel]||scarfAnchors[0]
    x+=dx*dir;y-=h
    const dt=t-this.last,flip=dir!==this.lastDir
    const jump=this.last<0||this.tag!==room||dt>.14||dt<0||Math.abs(x-this.lastX)>51||Math.abs(y-this.lastY)>55
    if(!jump&&dt===0&&this.lastX===x&&this.lastY===y)return
    const speed=sat(Math.abs(vx)/155)
    const dashing=cel===19||cel===77||cel===78||cel===261||cel===262
    const fall=clamp(vy/290,-.78,1.16)
    const bent=cel===64||cel===18||cel===35||cel===70||cel===257||cel===260||cel===273
    const stretch=dashing?27:bent?12:15.2+speed*6.7
    const n=jump?1:clamp(Math.ceil(dt*120),1,16)
    const q=jump?1:clamp(dt*120/n,.06,1.15)
    for(let j=0;j<2;j++){
      const band=this.parts[j]
      const length=stretch*(j?.807:1)
      const size=length/count
      const rootY=y+(j?1.45:-1.34)
      const left=this.lastX,top=this.lastY+(j?1.45:-1.34)
      if(flip&&!jump){
        // The turn draws the ends around the shoulders. A narrower arc lets
        // the free tip take a few frames to open back out on the other side.
        for(const node of band){
          node.x=x-(node.x-left)*.39
          node.px=node.x+dir*.21
          node.y+=rootY-top+.74
          node.py=node.y+.32
        }
      }
      for(let frame=1;frame<=n;frame++){
        const root=band[0]
        root.x=jump||flip?x:lerp(left,x,frame/n)
        root.y=jump||flip?rootY:lerp(top,rootY,frame/n)
        const phase=(t-dt+dt*frame/n)*(7.35+wind*.47)+j*1.46
        for(let i=1;i<=count;i++){
          const f=i/count,a=band[i],b=band[i-1]
          // A crest travels from the shoulder to the free end. The bias
          // towards the lee of the body keeps the cloth out of the sword hand.
          const wave=Math.sin(phase-i*.89)*(.32+.42*f)
          const lift=cel===69||cel===70||cel===20?-.91:dashing?-.12:.26-.29*speed
          const pitch=lift-fall*.81+wave*(.71-speed*.25)+j*.11+wind*.09
          const tx=b.x-dir*size*Math.cos(pitch)
          const ty=b.y+size*Math.sin(pitch)
          if(jump){
            a.x=a.px=tx;a.y=a.py=ty;continue
          }
          const dx=(a.x-a.px)*.817,dy=(a.y-a.py)*.786
          a.px=a.x;a.py=a.y
          const strength=(.34-.12*f)*q*q
          a.x+=dx*q+(tx-a.x)*strength
          a.y+=dy*q+(ty-a.y)*strength
          const ux=a.x-b.x,uy=a.y-b.y
          const dist=Math.sqrt(ux*ux+uy*uy)
          if(dist>size*1.023||dist<size*.68){
            const factor=clamp(dist,size*.68,size*1.023)/Math.max(.001,dist)
            a.x=b.x+ux*factor;a.y=b.y+uy*factor
          }
          // A soft lateral limit prevents knots after a hook or recoil.
          if((b.x-a.x)*dir<size*.15)a.x=lerp(a.x,tx,.68)
        }
      }
      for(let i=0;i<=count;i++){
        const u=i/count
        band[i].edge=(j?1.04:1.52)*(1-.69*u)*(.84+.16*Math.sin(2.55*t+u*7+j))
      }
    }
    this.last=t;this.lastDir=dir;this.lastX=x;this.lastY=y;this.tag=room
  }
}
const cloth=new WeakMap<Hero,Ribbon>()
export function ribbons(c:Ctx,g:Game,x:number,y:number,n:number,t:number,dir:number){
  if(n===126||n===127||n===108||n===109||n===16||n>=44&&n<=49||n===38||n===39)return
  let rig=cloth.get(g.p)
  if(!rig){rig=new Ribbon();cloth.set(g.p,rig)}
  const z=g.room.zone
  rig.tick(x,y,dir,g.p.vx,g.p.vy,n,t,g.room.id,z==='zephyr'?2:z==='quay'?.94:.17)
  c.save()
  c.lineJoin='round'
  for(let k=1;k>=0;k--){
    const strand=rig.parts[k],p=strand[0],end=strand[count]
    const dy=end.y-p.y
    const ruby=k?gradient(c,p.x,p.y,end.x,end.y,'#9a2934','#76192d','#ca343e'):
      gradient(c,p.x,p.y,end.x,end.y,'#992438','#d93936','#b82333','#fa5147')
    c.beginPath()
    for(let i=0;i<=count;i++){
      const l=strand[i]
      c.lineTo(snap(l.x),snap(l.y-l.edge))
    }
    c.lineTo(snap(end.x-dir*1.41),snap(end.y+dy*.078-end.edge))
    for(let i=count-1;i>=0;i--){
      const l=strand[i]
      c.lineTo(snap(l.x),snap(l.y+l.edge))
    }
    c.closePath()
    c.strokeStyle='#370d24';c.lineWidth=.93;c.stroke()
    c.fillStyle=ruby;c.fill()
    c.beginPath()
    for(let i=0;i<=count;i++){
      const l=strand[i];c.lineTo(snap(l.x),snap(l.y-.62*l.edge))
    }
    c.strokeStyle=k?'#de493e':'#ff8861';c.lineWidth=k?.38:.45;c.stroke()
    if(!k){
      for(const i of [count-1,count-2]){
        const l=strand[i]
        c.beginPath();c.moveTo(l.x-dir*.31,l.y-l.edge);c.lineTo(l.x+dir*.22,l.y+l.edge)
        c.strokeStyle='#ffca75';c.lineWidth=.39;c.stroke()
      }
    }
  }
  c.restore()
}
