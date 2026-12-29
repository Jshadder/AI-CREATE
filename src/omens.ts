import type {Game} from './game.ts'
import type {Mob,Species,ZoneHit} from './model.ts'
import {type Ctx,glow,ring,dot,diamond,star,ln,polygon,rect,gradient} from './draw.ts'
import {TAU,sat,clamp,W,mod,lerp,ease,smooth,FLOOR as F} from './math.ts'
import {flightPoint,isFlier,swooping} from './flight.ts'

const amber='#ffb43a',sun='#fff4b9',scarlet='#ff394e',rose='#ffdfcf'
const coal='#1c0718'
const reach:Partial<Record<Species,number>>={lamplighter:69,ceramic:107,lancer:82,pike:77,shade:83,shell:45}
const range=(m:Mob)=>{
  switch(m.kind){
    case 'prima':return m.act===0||m.act===3?85:0
    case 'warden':return m.act===0||m.act===3?92:0
    case 'keeper':return m.act===0?104:m.act===2?96:0
    case 'twin':return m.act===0||m.act===3?84:0
    case 'sentry':return m.cycle%2===1?84:73
    default:return reach[m.kind]||0
  }
}
function arrow(c:Ctx,x:number,y:number,angle:number,size:number,col:string,edge:string){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
  polygon(c,[3.5,0,-3.4,-2.35,-1.8,0,-3.4,2.35],col,edge,.62)
  c.restore()
}
function stopped(c:Ctx,x:number,y:number,d:number,strong:string,soft:string){
  const a=d<0?Math.PI:0
  for(let i=0;i<2;i++){
    const s=i===0?2.32:.99
    ring(c,x,y,3.5,i===0?coal:strong,s,a-1.27,a+1.27)
  }
  diamond(c,x,y,1.61,soft,coal,.61)
}
// These graphics live below the enemy. The pip over the character is
// reserved for timing. Spatial marks should never obscure the weapon.
export function attackPath(c:Ctx,g:Game,m:Mob,x:number,y:number,t:number){
  const d=m.face,u=sat(m.time/m.next),red=m.glow===2
  const col=red?scarlet:amber,soft=red?rose:sun
  c.save()
  c.globalAlpha=.52+u*.4
  if(swooping(m)||isFlier(m)){
    c.beginPath()
    c.moveTo(x,y-m.h*.5)
    const n=18
    for(let i=1;i<=n;i++){
      const q=flightPoint(g,m,i/n)
      c.lineTo(q.x,q.y)
    }
    c.strokeStyle='#190e20a5';c.lineWidth=1.96;c.stroke()
    c.setLineDash([3.8,3.4]);c.lineDashOffset=-t*44;c.strokeStyle=soft;c.lineWidth=.78;c.stroke()
    c.setLineDash([])
    for(let j=0;j<2;j++){
      const v=.19+.74*mod(m.time*1.43+j*.5,1)
      const a=flightPoint(g,m,v-.05),b=flightPoint(g,m,v)
      if(Math.abs(b.x-a.x)+Math.abs(b.y-a.y)>1.1)arrow(c,b.x,b.y,Math.atan2(b.y-a.y,b.x-a.x),1,col,coal)
    }
    const q=flightPoint(g,m,1)
    stopped(c,q.x,q.y,d,col,soft)
  }else if(m.kind==='anvil'&&m.act===1){
    const end=clamp(m.tx,24+m.w/2,W-24-m.w/2)
    ln(c,x,y-3,end,y-3,coal,2.62)
    ln(c,x,y-3,end,y-3,col,1.21)
    for(let dx=mod(t*67,26);dx<Math.abs(end-x)-3;dx+=26){
      arrow(c,x+d*dx,y-8,d<0?Math.PI:0,1.27,soft,coal)
    }
    stopped(c,end,y-4,d,col,soft)
  }else if(m.kind==='warden'&&m.act===2){
    const end=clamp(m.aim.x+d*45,24,W-24)
    ln(c,x,F-25,end,F-25,coal,1.98)
    c.setLineDash([6,4]);c.lineDashOffset=-t*42
    ln(c,x,F-25,end,F-25,soft,.87);c.setLineDash([])
    diamond(c,end,F-25,4.1,col,coal,.89)
    diamond(c,end,F-25,2.8,coal,soft,.62)
  }else if(m.kind==='gunner'){
    const xx=x+m.face*m.w*.29,yy=y-m.h*.55
    c.setLineDash([3,4])
    ln(c,xx,yy,m.aim.x,m.aim.y,soft,.71);c.setLineDash([])
    ring(c,m.aim.x,m.aim.y,3+6*(1-u),soft,.81)
  }else if(m.kind==='jelly'){
    const xx=x-52,yy=y-66
    const h=105
    // The shock trigger is a box. Keep its extremities visible even
    // though the discharge itself is drawn as a ring.
    c.setLineDash([4,4]);c.lineDashOffset=-t*18;c.strokeStyle=scarlet
    c.lineWidth=1;c.strokeRect(xx,yy,104,h);c.setLineDash([])
    for(const X of [xx,xx+104])for(const Y of [yy,yy+h])diamond(c,X,Y,2.26,col,rose,.72)
    ring(c,x,y-13,51,rose,.91,-1.57,u*TAU-1.57)
  }else{
    const n=range(m)
    if(n){
      const yy=y-Math.min(22,m.h*.52)
      c.globalAlpha*=.8
      ln(c,x,yy,x+d*n,yy,coal,1.87)
      ln(c,x,yy,x+d*n,yy,col,.65)
      ln(c,x,yy,x+d*n*u,yy,soft,.87)
      arrow(c,x+d*n,yy,d<0?Math.PI:0,1.09,soft,coal)
    }
  }
  c.restore()
}

// Last contraction = release, not necessarily contact. Reflected shots
// retain their own bright rim while crossing the room.
export function parrySign(c:Ctx,m:Mob,x:number,y:number){
  const red=m.glow===2,u=sat(m.time/m.next),last=1-smooth((m.next-m.time)/.153)
  const r=(m.boss?6.28:5.29)
  const col=red?scarlet:amber,soft=red?rose:sun
  const xx=x+m.face*(m.w*.48+r*.72),yy=y-m.h*.62
  c.save();c.translate(xx,yy)
  const open=9.7*(1-ease(u*.84))+(1-last)*2
  glow(c,0,0,r*3+last*12,col,.49+last*.44)
  if(red){
    // The silhouette also works in greyscale: four sharp corner teeth
    // and two crossing blades, never a closed circular crest.
    diamond(c,0,0,r*1.27,coal,col,1.12)
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2)
      const z=r+open
      polygon(c,[0,-z+.81,-1.83,-z-3.54,0,-z-2.91,1.83,-z-3.54],col,coal,.5)
    }
    const w=r*.69+last*1.32
    for(const d of [-1,1]){
      ln(c,-w,-d*w,w,d*w,scarlet,2.31)
      ln(c,-w,-d*w,w,d*w,soft,1.13)
    }
  }else{
    dot(c,0,0,r+.39,coal)
    ring(c,0,0,r,amber,1.19)
    ring(c,0,0,r-.5,sun,1.01,-Math.PI*.5,u*TAU-Math.PI*.5)
    const w=r+open
    for(let i=0;i<2;i++){
      const a=i*Math.PI+.71*u-.35
      ring(c,0,0,w,coal,1.92,a-.64,a+.64)
      ring(c,0,0,w,sun,.92,a-.64,a+.64)
      diamond(c,w*Math.cos(a),w*Math.sin(a),1.75,amber,sun,.55)
    }
    star(c,0,0,1.62+u*1.81+last*3.94,sun,0,.24)
  }
  c.restore()
}

// Broad spells and thin beams keep their real four corners. Two lit
// filaments meet in the middle of each long edge at the moment of impact.
export function areaOmen(c:Ctx,r:ZoneHit,t:number){
  const {x,y,w,h}=r
  if(w<.05||h<.05)return
  const u=sat(r.age/r.delay),left=r.delay-r.age
  const loud=1-smooth((left-.07)/.65),burst=1-smooth(left/.143)
  const steel=r.player?r.color:r.parryable?amber:scarlet
  const light=r.player?'#c7ffff':r.parryable?sun:'#ffdbbc'
  const broad=w>h&&r.kind!=='black'&&r.kind!=='storm'
  const len=broad?w:h,depth=broad?h:w
  c.save()
  if(broad)c.translate(x,y)
  else{c.translate(x+w,y);c.rotate(Math.PI*.5)}
  c.globalAlpha=.036+loud*.072+burst*.051
  rect(c,0,0,len,depth,steel)
  const v=smooth(u),edge=Math.min(4.28,depth*.13)
  for(let i=0;i<2;i++){
    c.save()
    if(i){c.translate(len,depth);c.rotate(Math.PI)}
    // A narrow dark under-stroke makes the edge readable against flame,
    // the bright windows of the chapel and the frozen water alike.
    c.globalAlpha=.45+.5*loud
    rect(c,0,-.25,len,1.76,coal)
    rect(c,0,.08,len,.92,steel)
    c.globalAlpha=.13+.19*loud
    rect(c,0,.96,len,edge,gradient(c,0,0,0,edge,steel,steel+'00'))
    c.globalAlpha=.56+.44*loud
    const f=len*.5*v
    rect(c,0,.19,f,.7,light)
    rect(c,len-f,.19,f,.7,light)
    if(len>35&&u>0&&left>.025){
      diamond(c,f,.37,1.47,light,coal,.47)
      diamond(c,len-f,.37,1.47,light,coal,.47)
    }
    const tooth=Math.min(3.74,depth*.143)
    const count=Math.max(1,Math.floor(len/17))
    c.globalAlpha=.43+loud*.51
    c.fillStyle=steel
    c.beginPath()
    for(let j=0;j<count;j++){
      const a=(j+.5)*len/count
      c.moveTo(a-2.41,1);c.lineTo(a,1+tooth);c.lineTo(a+2.41,1)
    }
    c.fill()
    c.restore()
  }
  const k=Math.min(.875,depth*.039,len*.041)
  const n=broad&&len>=310?2:1
  for(let j=0;j<n;j++){
    c.save();c.translate((j+.5)*(len/n),depth*.5);c.scale(k,k)
    if(!broad)c.rotate(-Math.PI*.5)
    c.globalAlpha=.26+loud*.63
    if(!r.player&&!r.parryable){
      const d=2.57+burst*1.18
      diamond(c,0,0,5.78+burst,coal,steel,.97)
      for(const s of [-1,1])ln(c,-d,-d*s,d,d*s,light,1.09)
    }else{
      dot(c,0,0,4,coal)
      ring(c,0,0,4,steel,.98)
      star(c,0,0,2.73,light)
    }
    c.restore()
  }
  // Trace energy towards each crest of the seal. These stay INSIDE the
  // marked area, especially in the narrow safe lanes of the final battle.
  if(depth>34){
    c.globalAlpha=.31+.52*loud
    const count=Math.max(3,Math.floor(len*depth/916))
    for(let i=0;i<count;i++){
      const xx=3+mod(i*41.67+len*.321,len-6)
      const yy=4+mod(t*(13+(i%4)*5)+i*9.72,depth-8)
      rect(c,xx,yy,.82,i%3?1.26:2.14,i%3?light:steel)
    }
  }
  c.restore()
}
