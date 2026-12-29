import {ariaSprite} from './aria.ts'
import {paintedNote} from './songpaint.ts'
import type {Shot,Particle} from './model.ts'
import {heated as heat,breakable,span,heading,rotation,glyph,halfIndex} from './splinters.ts'
import {type Ctx,images,glow,star,ring,polygon,ln,dot,diamond,snap,sprite} from './draw.ts'
import {missiles,type Missile} from './shotFrames.ts'
import {TAU,sat,mod} from './math.ts'

const dark='#211125',rind='#fff1aa',blade='#ffc33a'
export function brokenMissile(c:Ctx,p:Particle,u:number){
  const f=missiles[halfIndex(p.variant)]
  if(!images.ordnance||!f)return
  const w=p.size*(1-.32*u),h=w*f[3]/f[2]
  c.save()
  c.translate(p.x,p.y);c.rotate(p.angle)
  c.scale(1,.26+.74*Math.abs(Math.cos(6.3*u)))
  c.imageSmoothingEnabled=true
  c.drawImage(images.ordnance,f[0]+(p.variant&1)*f[2]*.5,f[1],f[2]*.5,f[3],-w*.25,-h*.5,w*.5,h)
  const x=p.variant&1?-w*.25:w*.25
  if(u<.5)ln(c,x,-h*.33,x,h*.35,'#ffefb9',.71*(1.12-2*u))
  c.restore()
}
function body(c:Ctx,id:Missile,w:number,flip=false) {
  const f=missiles[id],h=w*f[3]/f[2]
  if(!images.ordnance)return
  if(flip)c.scale(1,-1)
  c.imageSmoothingEnabled=true
  c.drawImage(images.ordnance,f[0],f[1],f[2],f[3],-w*.5,-h*.5,w,h)
}
// The ring marks the real collision core, even on the shafts of narrow
// projectiles. Tail details are all behind the core, and disappear on
// lower detail. The arrow always follows the instantaneous trajectory.
function halo(c:Ctx,rad:number,can:boolean,t:number,cut:boolean){
  const size=rad+.87,light=can?rind:'#ffe9d5'
  if(can){
    // An open leading rim follows the hit radius. Leave the silhouette
    // free at the back, especially where adjacent hits are overlapping.
    const arc=cut?1.41:1.93
    ring(c,0,0,size,dark,1.82,-arc,arc)
    ring(c,0,0,size,blade,1.05,-arc,arc)
    ring(c,0,0,size+.23,light,.5,-1.24,.35)
    const pos=size+.52
    polygon(c,[pos+2.38,0,pos-.6,-1.64,pos-.28,0,pos-.6,1.64],light,dark,.47)
    if(cut){
      const a=.856+.046*Math.sin(t*6)
      const x=-(size+.34)*Math.cos(a),y=(size+.34)*Math.sin(a)
      diamond(c,x,y,1.54,'#bffff1',dark,.48)
      diamond(c,x,-y,1.54,'#bffff1',dark,.48)
    }
  }else{
    ring(c,0,0,size,dark,2.22)
    ring(c,0,0,size,'#ff3e51',1.13)
    ring(c,0,0,size+.25,light,.51,-1.59,1.59)
    for(const d of [-1,1]){
      diamond(c,0,size*d,2.05,'#ff404e',dark,.78)
      ln(c,-1,size*d-1,1,size*d+1,light,.59)
      ln(c,-1,size*d+1,1,size*d-1,light,.59)
    }
  }
}
function silk(c:Ctx,r:number,col:string,q:Shot){
  const a=q.age*13.7
  for(let j=0;j<2;j++){
    const u=j?1:-1
    c.beginPath()
    c.moveTo(-1,1.5*u)
    const y=Math.sin(a+j)*6.4
    c.bezierCurveTo(-12.8,y,-18,-y,-22-j*4.82,y)
    c.lineWidth=j?.797:1.76;c.strokeStyle=j?'#ffe4ba':col;c.stroke()
  }
}
function trail(c:Ctx,r:number,k:string,q:Shot){
  const a=q.age
  if(k==='page'){
    // A slip of the same parchment rolls up and shows the blue ink.
    for(let i=0;i<3;i++){
      const u=mod(.25*i+a*3.5,1)
      const x=-r*(.88+1.57*u),y=Math.sin(i*3.1+u*4.6)*r*.78
      const size=(1-u)*1.58
      polygon(c,[x-size,y-size,x+.8*size,y-.4*size,x+size*1.57,y+size,x-size,y+size*.68],i===0?'#89e1ff':'#ffedcb')
    }
  }else if(k==='seed'){
    for(let i=0;i<3;i++){
      const u=mod(.36*i+a*3.78,1),x=-r*(.93+2*u),y=r*(i%2?-1:1)*Math.sin(u*4.2+i)*.73
      const size=1.78*(1-u)
      polygon(c,[x-size,y,x+size*.18,y-size*.82,x+1.28*size,y-.27*size,x,y+size*.69],i%2?'#ff85cd':'#ff6093')
    }
  }else{
    c.beginPath()
    for(let j=0;j<=12;j++){
      const x=(-.56-j*.16)*r,y=Math.sin(j*.515+a*13.6)*r*(.51-j*.021)
      if(!j)c.moveTo(x,y)
      else c.lineTo(x,y)
    }
    c.lineWidth=.76;c.strokeStyle='#fff4c2';c.stroke()
    ring(c,-1.28*r,0,r*.72,'#ffc6ec',.64,2.14,4.12)
  }
}
function wake(c:Ctx,r:number,col:string,q:Shot){
  const hot=heat.has(q.kind),echo=q.kind==='reflect'
  const len=(hot?3.1:echo?3.6:2.33)*r*sat(q.age*8)
  if(len<1)return
  const time=q.age
  c.save()
  c.globalAlpha=hot?.62:.42
  const fire=hot?'#ff7743':echo?'#84ffed':col
  for(let i=0;i<(hot?5:2);i++){
    const t=mod(time*4.73+.381*i,1)
    const s=(i%2?1:-1)*r*.65
    const y=s*Math.sin(6.28*t+i)
    polygon(c,[r*.1,0,-r*.3,s,-len*(1.33-t*.74),y,-r,-s*.21],fire)
  }
  c.globalAlpha=.88
  if(hot){
    for(let i=0;i<4;i++){
      const t=mod(time*2.93+i*.27,1)
      star(c,-len*(.43+t),r*1.28*Math.sin(time*17+i*3),1.35*(1-t),'#fff6c4',time+i)
    }
  }else if(echo){
    for(let d of [-1,1])ln(c,-len,d*2,-2,d*4.2,'#dfffff',.76)
  }else ln(c,-len,0,-3,0,'#fff8cc',.55)
  c.restore()
}
function crescent(c:Ctx,r:number,col:string,t:number,k:string,fine:boolean){
  const cyc=Math.sin(t*17)*.061+1
  c.scale(cyc,cyc)
  for(let i=2;i>=0;i--){
    const h=r*(i*.075+1.08)
    const d=i*3.7
    c.beginPath();c.moveTo(-h-d,-h)
    c.quadraticCurveTo(r*1.84-d,0,-h-d,h)
    c.quadraticCurveTo(r*(.32+i*.24)-d,0,-h-d,-h)
    c.fillStyle=i===0?'#fffdf0':col;c.fill()
  }
  if(fine){
    for(let j=0;j<8;j++){
      const u=mod(t*1.94+j*.371,1),d=j%2?1:-1
      const x=r*(-.06-1.94*u),y=d*r*(.4+u*.68)+Math.sin(u*4.9+j*.793)*1.5
      star(c,x,y,1.8*(1-u),j%3===0?'#fffdf4':col,t)
    }
  }
  star(c,r*.3,0,k==='echo'?3.6:5.1,'#fffdea',t*.361)
}
function swell(c:Ctx,r:number,q:Shot,time:number){
  const side=q.vx<0?-1:1
  c.scale(1,side)
  for(let i=2;i>=0;i--){
    const ul=mod(.027-i*.33+time*4.882,1),d=i*8.34
    const hot=i===0?'#ffe176':i===1?q.color:'#ad453c'
    const h=r*(1.23-i*.176)+ul*2.52
    const x=r*.09-d
    polygon(c,[x-10,9,x-6,-4,x-3,2,x+3,-h,x+8,-2,x+11,9],
      i===0?'#a04139':'#6f2935',hot,.81)
    polygon(c,[x-5,6,x+3,-h*.87,x+2,3,x+9,7],hot)
    if(i===0)ln(c,x-3,-1,x+3,-h+.6,'#fff7c3',1.12)
    dot(c,x-7,-h*1.19+ul*7,1.21*(1-ul),hot)
  }
}
export function missile(c:Ctx,q:Shot,t:number,fine:boolean){
  const r=q.radius,k=q.kind,col=q.fromHero&&q.reflected?'#82ffed':q.color
  const a=heading(q)
  const frame=glyph(q),echo=!!q.reflected
  // A delayed fan occupies one point until it opens. The leading
  // missile owns the wind-up so its light never stacks nine times.
  if(q.delay>.33||q.delay>0&&q.volley===false)return
  c.save();c.translate(snap(q.x),snap(q.y))
  if(q.delay>0) {
    const u=sat(1-q.delay*3.1)
    c.globalAlpha=u*.72
    glow(c,0,0,16,col,1)
    if(!q.fromHero)ring(c,0,0,r*(2-u),q.parryable?rind:'#ff8787',.62,-1.57,TAU*u-1.57)
    star(c,0,0,4.4,'#fff2bc',q.spin+t*3)
    c.restore();return
  }
  glow(c,0,0,r*3.54+4,col,echo?.93:.71)
  c.rotate(a)
  const note=ariaSprite(q)
  if(note>=0){
    paintedNote(c,note,q,fine)
    c.restore()
    return
  }
  const cut=breakable(q)
  if(cut&&fine)trail(c,r,k,q)
  else if(fine&&frame&&frame!=='spool')wake(c,r,col,q)
  if(frame==='spool'||k==='ribbon')silk(c,r,col,q)
  if(!q.fromHero)halo(c,r,q.parryable,t,cut)
  if(k==='fold'){
    c.rotate(Math.sin(q.age*19)*.13)
    sprite(c,'goldCrane',0,0,1,.61)
    star(c,-r*.86,r*.08,1.59,'#fff9cb')
  }else if((q.reflected||k)==='crane'){
    // The beak of the folded paper bird points left in the atlas.
    c.rotate(Math.sin(q.age*11)*.22)
    sprite(c,'paperCrane',0,0,-1,r*.082)
    if(echo)sprite(c,'paperCrane',0,0,-1,r*.082,'#78ffe7',.47)
    star(c,r*.62,-r*.213,1.85,'#fff6d2')
  }else if(frame){
    const width=span(frame,r)
    c.save()
    c.rotate(rotation(q,frame,t,a)-a)
    if(frame==='knife'||frame==='hand')c.translate(-r*.265,0)
    const flip=q.vx<0&&(frame==='fish'||frame==='feather'||frame==='leaf')
    body(c,frame,width,flip)
    c.restore()
    if(fine){
      const phase=mod(q.age*2.3+.46,1)
      if(phase<.48)star(c,.32*r,-.31*r,Math.sin(phase/.48*Math.PI)*2.12,'#fffdf2',q.spin)
    }
    if(echo){
      ring(c,0,0,r+1.4,'#c2fff3',.9,q.spin,4.083+q.spin)
      star(c,r*.73,0,2.6,'#edfffe',.12)
    }
  }else if(k==='ribbon'){
    c.rotate(q.age*14)
    for(const i of [-1,1])polygon(c,[0,0,r*i,-r*.58,r*.86*i,r*.6],col,rind,.91)
    star(c,0,0,3.5,'#fffbe5')
  }else if(k==='echo'||k==='tide'||k==='flame')crescent(c,r,col,q.age,k,fine)
  else if(k==='quake'||k==='wave'||k==='ice')swell(c,r,q,t)
  else{
    c.rotate(q.spin)
    diamond(c,0,0,r+.33,col,'#fffbc3',1.13,1.13)
    star(c,0,0,r*.93,'#ffffe8',0,.34)
  }
  c.restore()
}
