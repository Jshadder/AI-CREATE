import type {Save} from './model.ts'
import type {Stage} from './ui.ts'
import {W,H,mod,ease,sat,smooth} from './math.ts'
import {type Ctx,anticipatePicture,pictureReady,backdrop,star,ln,ring,dot,radial,rect,gradient} from './draw.ts'
import {hand,ink,pause,lastGap} from './fourth.ts'

// Never use a second player's file to unlock a scene or to select the
// knocks. The sky on Continue belongs to the save it actually starts.
export const titlePlates=['cover','coverSunder','coverWindow']
export function furthestPlate(s?:Pick<Save,'flags'>){
  const f=s?.flags
  return f?.safeHarbor?2:f?.twin||f?.parted?1:0
}
export function titleTaps(s?:Save){
  const h=s&&hand(s)
  if(!h)return []
  const a=pause[h.gaps[0]],b=a+pause[h.gaps[1]]
  const r=[0,a,b].map((at,i)=>({at,n:h.notes[i]}))
  if(s!.flags.mercyBeat||s!.flags.safeHarbor)r.push({at:b+lastGap,n:3})
  return r
}
const points=[
  [[361.2,35.5],[252.3,184.2],[372.6,74],[420.7,19.6]],
  [[295.5,142.8],[324.4,75.3],[377.3,65.1],[289,173.3]],
  [[326.5,47.6],[321,79.1],[381,54.1],[282,136.4]]
]
const shafts=[
  [198,175,189,228,'#fff6d8'],[183,184,182,217,'#ff9272'],[217,166,221,204,'#fff9b7']
] as const
function ray(c:Ctx,x:number,y:number,r:number,color:string,a=.09){
  if(r<.2)return
  dot(c,x,y,r*1.9,radial(c,x,y,r*1.9,color+'77',color+'00'))
  star(c,x,y,r,color,a,.14)
  star(c,x,y,r*.61,'#fffceb',a+Math.PI/4,.088)
}
function reflection(c:Ctx,id:number,t:number){
  const [x,y,X,Y,color]=shafts[id]
  for(let i=0;i<25;i++){
    const z=mod(i*.618034+t*.065,1)
    const w=.24+Math.sin(z*3.14)**2*(2.5+z*6)
    const u=x+(X-x)*z+Math.sin(14*i+.8*t)*w*1.77,v=y+(Y-y)*z
    const strength=sat(Math.sin(t*(3.6+i*.087)+1.52*i))
    if(!strength)continue
    c.globalAlpha=strength*.66
    ln(c,u-w*.4,v,u+w*.65*strength,v,color,.25+z*.33)
    if(i%4===0)star(c,u+.25*w,v,1.43*strength,color,.2)
  }
  c.globalAlpha=1
}
function ornaments(ui:Stage,id:number,save?:Save){
  const {view:c,t,settings}=ui
  if(settings.light||settings.particles<=0)return
  const pts=points[id]
  c.save()
  c.globalCompositeOperation='lighter'
  reflection(c,id,t)
  c.globalAlpha=settings.particles
  if(id===2){
    const x=216.5,y=82.3
    const r=43+Math.sin(t*.73)*6
    dot(c,x,y,r,radial(c,x,y,r,'#ffe58d57','#ffad511c','#ff5f0900'))
  }else{
    const q=mod(t-2,9)*.63
    if(q<1){
      const x=id?254:219,y=id?168.4:194.5
      const X=x-162*q,Y=y+(id?78.34:68.45)*q
      const n=22*Math.sin(q*Math.PI),a=id?.484:.422
      ln(c,X-n,Y+n*a,X+n,Y-n*a,gradient(c,X-n,Y+n*a,X+n,Y-n*a,'#ffe8ca00','#ffefeec7','#ffe8ca00'),.75)
      ray(c,X,Y,n*.24,'#ffdfb3',-.47)
    }
  }
  const taps=titleTaps(save)
  if(taps.length){
    const at=mod(t-1,8.3)
    taps.forEach(({at:when,n},i)=>{
      const d=at-when
      if(d<0||d>.55)return
      const [x,y]=pts[i]
      c.globalAlpha=(1-d/.55)**2*settings.particles
      ring(c,x,y,1.12+ease(d/.56)*10,ink[n],.51)
      ray(c,x,y,4.7,ink[n])
    })
  }else{
    const k=mod(t*.78,6)
    if(k<4){
      const [x,y]=pts[Math.floor(k)]
      ray(c,x,y,3.59*Math.sin(k*Math.PI)**6,'#ffdb9a')
    }
  }
  c.restore()
}
export function titleSky(ui:Stage,s?:Save){
  const {top:p,view:c,t}=ui,b=p.cache
  const last=furthestPlate(s)
  if(b.plateDate!==(s?.date??-1)||b.plateMax!==last){
    b.plateDate=s?.date??-1;b.plateMax=last;b.plate=last
    b.showing=0;b.under=0;b.change=-1
  }
  if(last){
    const turn=(d:number)=>{
      b.plate=mod(b.plate+d,last+1)
      anticipatePicture(titlePlates[b.plate],true)
      ui.click('page')
    }
    ui.onX=turn
    ui.onTab=turn
    ui.hit(204,242,36,28,()=>turn(-1))
    ui.hit(240,242,36,28,()=>turn(1))
  }
  // The optional paintings never block input or the first frame. Keep
  // the present one until the new, full-size WebP has been decoded.
  const wanted=titlePlates[b.plate]
  if(b.showing!==b.plate){
    if(!pictureReady(wanted))anticipatePicture(wanted)
    else{
      b.under=b.showing;b.showing=b.plate
      b.change=t
    }
  }
  if(!pictureReady(titlePlates[b.showing])){
    b.showing=b.under=0
    anticipatePicture(wanted,true)
  }
  const alpha=ui.settings.light?1:smooth((t-b.change)*2.62)
  if(alpha<1)backdrop(c,pictureReady(titlePlates[b.under])?titlePlates[b.under]:'cover',0,0,W,H)
  c.save()
  c.globalAlpha*=alpha
  backdrop(c,titlePlates[b.showing],0,0,W,H)
  c.restore()
  if(alpha>.95)ornaments(ui,b.showing,s)
  if(b.showing||alpha<1&&b.under)rect(c,89,0,144,H,gradient(c,89,0,233,0,'#04091679','#060d2058','#06081900'))
  return last
}
