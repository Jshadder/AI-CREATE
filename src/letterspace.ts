import type {Mob,Pop} from './model.ts'
import {frames} from './frames.ts'
import {beacons} from './beacons.ts'
import {undertow} from './undertow.ts'
import {bestiary} from './bestiary.ts'
import {company} from './company.ts'
import {bossFrames} from './bossFrames.ts'
import {W,clamp,ease,sat,sign} from './math.ts'

// Cel heights are measured from the foot anchor. All poses of a species
// share one gauge line, even if its spear or mane moves with the wind-up.
const height=new Map<string,number>()
export function peak(kind:string){
  if(height.has(kind))return height.get(kind)!
  let h=0
  for(let i=0;i<(kind==='twin'?28:18);i++){
    const cel=frames[kind+i]||bestiary[kind+i]||bossFrames[kind+i]||company[kind+i]||beacons[kind+i]||undertow[kind+i]
    if(cel)h=Math.max(h,cel[5]/cel[6])
  }
  height.set(kind,h)
  return h
}
export function meterLine(m:Mob){
  const vet=m.spawn.veteran
  return m.y-Math.max(peak(m.kind)*(vet?1.14:1)+6.54,m.h+(vet?24:9))
}

// Positions use the visible HUD rectangle, so a series at a wall or the
// ceiling does not collapse to a single clamped value. This layout has
// no effect on the simulation or random sequence.
export interface Caption{
  n:Pop
  u:number
  x:number;y:number
  w:number;h:number
}
export interface Margin {
  left:number;right:number;top:number;bottom:number
}
const places=new WeakMap<Pop,{dx:number,dy:number}>()
function dimensions(n:Pop){
  const critical=n.text.startsWith('◆ '),s=critical?n.text.slice(2):n.text
  if(/^[+−]?\d{1,5}$/.test(s)){
    const a=Math.min(.93,n.size/12)*1.07
    return [Math.ceil((s.length*8+2)*a+(critical?14:0)+1.3),Math.ceil(13.5*a+1.7)]
  }
  return [Math.min(118,Math.ceil(n.text.length*n.size*1.07))+3,n.size*1.21+3]
}
export function boxes(list:Pop[],cx:number,cy:number,bounds:Margin,reduced=false){
  const out:Caption[]=[]
  for(const n of list){
    const u=sat(n.age/n.life)
    if(u>=1||n.x-cx< -67||n.x-cx>W+67||n.y-cy< -90||n.y-cy>316)continue
    const [w,h]=dimensions(n),edge=4+w*.5
    const initialX=clamp(n.x-cx,edge,W-edge)
    const initialY=n.y-cy-(reduced?2.48:ease(u*2)*9)
    const bottom=bounds.bottom-h/2
    const floor=(x:number)=>Math.min(bottom,h*.5+Math.max(bounds.top,x-w/2<170?bounds.left:x+w/2>357?bounds.right:0))
    const baseY=clamp(initialY,floor(initialX),bottom)
    const free=(x:number,y:number)=>{
      for(const o of out)if(Math.abs(x-o.x)<(o.w+w)*.5&&Math.abs(y-o.y)<(o.h+h)*.5)return false
      return true
    }
    // Reuse the same displacement for a rising caption. Headroom grows
    // when a neighbour expires but that should not pull this one back.
    const old=places.get(n)
    let X=clamp(initialX+(old?.dx||0),edge,W-edge)
    let Y=clamp(baseY+(old?.dy||0),floor(X),bottom)
    if(!free(X,Y)){
      let best=Infinity
      const dir=sign(n.vx)
      const probe=(x:number,y:number)=>{
        if(x<edge||x>W-edge||y<floor(x)||y>bottom)return
        const dx=x-X,dy=y-Y
        const score=dx*dx*.71+dy*dy*(dy>0?2.45:1)+(dx*dir<0?13:0)
        if(score<best&&free(x,y)){best=score;bx=x;by=y}
      }
      let bx=X,by=Y
      for(const o of out){
        if(Math.abs(X-o.x)>118||Math.abs(Y-o.y)>93)continue
        const l=o.x-(w+o.w)/2-2.12,r=o.x+(w+o.w)/2+2.12
        const t=o.y-(h+o.h)/2-2.07,b=o.y+(h+o.h)/2+2.07
        probe(l,Y);probe(r,Y);probe(X,t);probe(o.x,t)
        probe(l,t);probe(r,t);probe(X,b);probe(l,b);probe(r,b)
      }
      // Bounded fallback for repeated hits at the very top corners.
      if(best===Infinity){
        outer:for(let j=0;j<11;j++)for(let i=0;i<9;i++){
          const px=X+Math.ceil(i/2)*(i%2?1:-1)*dir*(w+1.5)
          const py=clamp(Y+Math.ceil(j/2)*(j%2?-1:1)*(h+1.5),floor(px),bottom)
          probe(px,py)
          if(best<Infinity)break outer
        }
      }
      X=bx;Y=by
      places.set(n,{dx:X-initialX,dy:Y-baseY})
    }
    out.push({n,u,x:X,y:Y,w,h})
  }
  return out
}
