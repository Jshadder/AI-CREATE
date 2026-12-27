import type { Ctx } from './draw.ts'
import { R, rect, clipRect, stroke, ln, line, dot, ellipse, ring, polygon, diamond, star, gradient, radial, glow, sprite } from './draw.ts'
import { TAU, W,H, sat,clamp,lerp,mod,sign, ease, tint } from './math.ts'
import type { Game } from './game.ts'
import type { Particle, Shot, ZoneHit } from './model.ts'

function crescent(c:Ctx,x:number,y:number,angle:number,dir:number,r:number,h:number,u:number,color:string,accent=false) {
  const a=ease(u)
  c.save()
  c.translate(x,y);c.scale(dir,1);c.rotate(angle)
  const tip=.16+.87*a
  const end=.1+Math.min(.88,u*u*.97)
  const width=accent?8:5
  c.globalAlpha*=sat((1-u)*4)
  const sweep=(shift:number,size:number,col:string,from:number,to:number,alpha:number)=>{
    c.save();c.globalAlpha*=alpha
    c.beginPath()
    for(let i=0;i<=16;i++){
      const s=lerp(from,to,i/16),k=(s-.5)*2.12
      const xx=Math.cos(k)*(r+shift),yy=Math.sin(k)*h
      if(!i)c.moveTo(xx,yy)
      else c.lineTo(xx,yy)
    }
    for(let i=16;i>=0;i--){
      const s=lerp(from,to,i/16),k=(s-.5)*2.12
      const w=size*(Math.sin(i/16*Math.PI))**.81
      c.lineTo(Math.cos(k)*(r+shift-w),Math.sin(k)*(h-.33*w))
    }
    c.closePath();c.fillStyle=col;c.fill();c.restore()
  }
  const a0=end-.12,a1=tip+.17
  sweep(-1,18,color,a0,a1,.16)
  sweep(0,width*1.5,color,a0,a1,.53)
  sweep(.8,width*.77,'#fffceb',a0+.035,a1-.012,1)
  sweep(-8,width*.27,color,a0-.09,a1-.14,.73)
  if(accent)sweep(4,1.8,'#fff5c6',a0-.06,a1-.28,.98)
  const k=(a1-.506)*2.12
  star(c,Math.cos(k)*r,Math.sin(k)*h,accent?7:5,'#fffddc',k-1.19)
  c.restore()
}
function slash(c:Ctx,f:Particle,u:number) {
  const {x,y,size:r,color}=f,d=sign(f.angle)
  switch(f.variant){
    case 0:crescent(c,x+6*d,y,-.08,d,r-4,21,u,color);break
    case 1:c.save();c.translate(0,y);c.scale(1,-1);crescent(c,x+3*d,6,.1,d,r-1,32,u,color);c.restore();break
    case 2:case 5:crescent(c,x+4*d,y-2,-.22,d,r,34,u,color,true);break
    case 3:crescent(c,x+6*d,y-10,-1.42,d,r+2,32,u,color,true);break
    case 4:crescent(c,x+7*d,y+8,.026,d,r,14,u,color);break
  }
}
export function particles(c:Ctx,g:Game,under:boolean) {
  c.save()
  for(const f of g.fx){
    if(f.under!==under)continue
    const {size:s,color:col,angle:a}=f,x=R(f.x),y=R(f.y),u=sat(f.age/f.life),v=1-u
    c.globalAlpha=sat(v*2.1)
    switch(f.kind){
      case 'dust':case 'smoke':{
        const r=s*(.46+u*.83)
        c.globalAlpha=v*.386
        ellipse(c,x,y,r*1.33,r*.88,col)
        dot(c,x-r*.63,y-r*.88,r*.63,col)
        break
      }
      case 'swipe':slash(c,f,u);break
      case 'ring':{
        const r=s*ease(u)
        c.globalAlpha=v*.78
        if(f.variant===2){
          c.save();c.translate(x,y);c.scale(1,.395);ring(c,0,0,r,col,2);c.restore()
        }else{
          ring(c,x,y,r,col,Math.max(.75,2.75*v))
          ring(c,x,y,r*.9,'#fffae2',.85,u*TAU,u*TAU+2.7)
          if(s>=30)for(let j=0;j<4;j++)star(c,x+Math.sin(u+j*TAU/4)*r,y+Math.cos(u+j*TAU/4)*r,3*v,col)
        }
        break
      }
      case 'feather':{
        c.globalAlpha=sat(v*1.6)
        const rise=ease(u)
        for(let d=-1;d<=1;d+=2){
          for(let j=0;j<6;j++){
            const a=-1.18+j*.22+rise*.62
            const r=s*(1.2-j*.078)*(.66+rise*.45)
            const m=x+d*(6+rise*7),n=y+5+j*.77
            const X=m+d*Math.cos(a)*r,Y=n+Math.sin(a)*r
            c.beginPath();c.moveTo(m,n)
            c.quadraticCurveTo(m+d*r*.69,Y+6,X,Y)
            c.quadraticCurveTo(m+d*r*.57,Y+12,m,n)
            c.fillStyle=j%2?'#fff9dc':col;c.fill()
            star(c,X,Y,3*v,'#fff3a7')
          }
        }
        break
      }
      case 'flash':{
        c.globalCompositeOperation='lighter'
        glow(c,x,y,s*1.84,col,v*.76)
        star(c,x,y,s*1.26*v,col,a,.145)
        star(c,x,y,s*.92*v,col,a+.87,.16)
        c.globalCompositeOperation='source-over';break
      }
      case 'streak':case 'line':{
        const length=(f.kind==='streak'?s*8+2:s)*v,a=f.kind==='line'?f.angle:Math.atan2(f.vy,f.vx)
        const X=x-length*Math.cos(a),Y=y-length*Math.sin(a)
        ln(c,x,y,X,Y,col,Math.max(.73,f.kind==='line'?1.01:s*v))
        if(s>1.39)rect(c,x,y,1,1,'#fff7e2')
        break
      }
      case 'chip':case 'shard':{
        const t=s*(1-u*.47)
        ellipse(c,x,y,t,t*.57,col,a)
        rect(c,x,y,1,1,'#ffebd3');break
      }
      case 'wave':{
        c.globalAlpha=v*.79
        const r=s*ease(u)
        c.save();c.translate(x,y);c.scale(1,.163)
        ring(c,0,0,r,col,5*v);ring(c,0,0,r*.74,'#ffffcf',4*v)
        c.restore()
        for(let j=-1;j<=1;j+=2)star(c,x+j*r,y,9*v,col,u*.51)
        break
      }
      case 'note':{
        dot(c,x,y,s*.85,col);rect(c,x+s*.5,y-6,1,6,col);line(c,x+s,y-6,x+s+3,y-5,col);break
      }
      case 'petal':case 'flake':{
        ellipse(c,x,y,s,s*.51,col,a)
        ellipse(c,x+1,y,s*.7,s*.22,'#ffdfd5',a-.24);break
      }
      case 'bubble':case 'circle':ring(c,x,y,s*(.6+.4*u),col,.9);rect(c,x-1,y-1,1,1,'#fffee7');break
      case 'glyph':{
        const r=s+3*Math.sin(14*u)
        glow(c,x,y,r*2,col,.55)
        for(let j=0;j<3;j++){
          const yy=y-12+j*7+mod(u*18,7)
          ln(c,x-5,yy,x,yy+3,col,1.45);ln(c,x,yy+3,x+5,yy,col,1.45)
        }
        ring(c,x,y,r,col,1.2);break
      }
      case 'star':case 'glint':default:{
        if(s>3.5)glow(c,x,y,s*1.74,col,v*.69)
        const size=s*(.45+.54*Math.sin(u*Math.PI))
        if(size>1.23)star(c,x,y,size,col,a,.265)
        else rect(c,x,y,1,1,col)
      }
    }
  }
  c.restore()
}
function missile(c:Ctx,q:Shot,t:number) {
  const {kind:k,radius:r,color:col}=q
  const a=Math.atan2(q.vy,q.vx),x=R(q.x),y=R(q.y)
  c.save();c.translate(x,y)
  if(q.delay>0) {
    c.globalAlpha=sat(1-q.delay*3)*.68
    glow(c,0,0,16,col,1)
    star(c,0,0,5,'#fff2bc',q.spin+t*3)
    c.restore();return
  }
  const hot=q.parryable?'#fff0a2':'#ff9680', edge=q.fromHero?col:q.parryable?'#712e39':'#b02034'
  glow(c,0,0,r*3.3+5,col,.68)
  c.rotate(a)
  if(!q.fromHero){
    ring(c,0,0,r+1.23,edge,2);ring(c,0,0,r+.61,hot,.93)
    if(!q.parryable){
      for(let i=-1;i<=1;i+=2)polygon(c,[0,0,-r*.55,i*(r+.5),r*.13,i*(r+3),r*.53,i*(r+.5)],'#ff5251')
    }
  }
  if(k==='feather'){
    polygon(c,[r+4,0,r*.2,-r*.56,-r-5,-r*.55,-r,-.7,-r-6,3,-r,4.5,r*.34,3],col,'#ffedcb',.62)
    ln(c,-r-4,2,r+4,0,'#fffef1',1.6)
    for(let j=0;j<3;j++)ln(c,-1-j*3,1,-4-j*3,-r*.48,'#fffdf0',.73)
  }else if(k==='ribbon'||k==='spool'){
    for(let i=0;i<2;i++){
      c.beginPath();c.moveTo(1,i-1)
      const curl=Math.sin(q.age*21+q.spin+i)*7
      c.bezierCurveTo(-14,curl,-18,-curl,-23-i*3,curl*.7)
      c.strokeStyle=i?col:'#ffdce2';c.lineWidth=i?1.4:2;c.stroke()
    }
    c.rotate(q.age*14)
    if(k==='spool'){
      rect(c,-4,-4,8,8,col);rect(c,-5,-4,2,8,hot);rect(c,3,-4,2,8,hot)
      for(let i=0;i<3;i++)line(c,-2,-1+i*2,2,-3+i*2,'#fff9e0')
    }else{
      for(const i of [-1,1])polygon(c,[0,0,r*i,-r*.58,r*.86*i,r*.6],col,hot,.91)
      star(c,0,0,3.5,'#fffbe5')
    }
  }else if(k==='anchor'){
    c.rotate(q.age*5)
    ring(c,0,0,r-1,'#ffc573',2)
    for(let i=0;i<3;i++){
      c.rotate(TAU/3)
      polygon(c,[-1,-1,6,-3,7,-6,9,-2,6,2,1,1],'#ffe2a9','#6e3140',.71)
    }
    diamond(c,0,0,4,'#a84840','#fff0bf',1)
  }else if(k==='echo'||k==='tide'||k==='flame'){
    const f=1+.07*Math.sin(q.age*17)
    c.scale(f,f)
    for(let i=0;i<3;i++) {
      const h=r*(i*.19+1.1)
      const dx=i*4
      c.beginPath();c.moveTo(-h-dx,-h);c.quadraticCurveTo(r*1.42-dx,0,-h-dx,h)
      c.quadraticCurveTo(r*(.52+i*.27)-dx,0,-h-dx,-h);c.fillStyle=i===0?'#fffde9':col;c.fill()
    }
    star(c,r*.3,0,5,'#fffffd',.26)
  }else if(k==='knife'||k==='hand'||k==='meteor'||k==='page'){
    polygon(c,[-r-5,-r*.24,0,-r*.58,r+5,0,-r-5,r*.37,-r+1,0],col,hot,.88)
    ln(c,-r,0,r+4,0,'#fffce4',1.64)
    if(k==='hand')ring(c,-r,0,2.5,hot,1.12)
  }else if(k==='leaf'||k==='seed'||k==='fish'){
    const color=k==='leaf'||k==='seed'?'#ffd4bf':'#cbfffc'
    ellipse(c,-3,0,r*1.3,.68*r,col,-.23)
    ellipse(c,0,0,r,.69*r,color,.21)
    line(c,-r,1,r-1,-1,col)
  }else if(k==='quake'||k==='wave'||k==='ice'){
    polygon(c,[-15,8,-7,-3,-3,4,4,-14,9,8],col,hot,1.2)
    polygon(c,[-7,7,4,-8,5,6],'#fffde4')
  }else{
    if(k==='ember'||k==='coal'||k==='cannon'||k==='gem'){
      polygon(c,[-r*3,-2,-r*1.7,-5,r*.55,-r*.55,r*.71,r*.67,-r*2,4,-r,1],col)
    }
    c.rotate(q.spin)
    if(k==='chord'||k==='bell'||k==='bubble'||k==='tear'){
      ring(c,0,0,r-1,col,1.7)
      ring(c,0,0,r*.61,'#fff8d3',.86,.3,3.4)
      star(c,-r*.63,0,r*.52,'#ffffd8')
      dot(c,0,0,r*.37,col)
    }else{
      diamond(c,0,0,r+.7,col,hot,1.13,1.13)
      star(c,0,0,r*.97,'#ffffe8',0,.34)
    }
  }
  c.restore()
}
function warning(c:Ctx,r:ZoneHit,t:number) {
  const {x,y,w,h}=r
  const u=sat(r.age/r.delay),col=r.player?r.color:r.parryable?'#ffda74':'#ff5264',bright=r.player?'#eaffff':'#ffdfb1'
  c.save()
  c.globalAlpha=(.07+u*.25)
  rect(c,x,y,w,h,col)
  const horiz=w>h
  c.globalAlpha=.34+.46*u
  if(horiz){
    rect(c,x,y,w,1,col);rect(c,x,y+h-1,w,1,col)
    rect(c,x,y+h*.5-1,w*u,1.5,bright)
    for(let j=x+mod(t*99,27);j<x+w-3;j+=27){
      line(c,j,y+h*.5-3,j+3,y+h*.5,col);line(c,j,y+h*.5+3,j+3,y+h*.5,col)
    }
  }else{
    const xx=x+w*.5
    rect(c,x,y,1,h,col);rect(c,x+w-1,y,1,h,col)
    rect(c,x,y+h-3,w,2,bright)
    rect(c,xx-1,y+h-h*u,1,h*u,bright)
    for(let j=y+h-9-mod(t*83,25);j>y+1;j-=25){
      line(c,xx-3,j+2,xx,j-1,col);line(c,xx+3,j+2,xx,j-1,col)
    }
  }
  c.restore()
}
function zone(c:Ctx,r:ZoneHit,t:number) {
  const k=r.kind.replace('!',''),{x,y,w,h,color:col}=r,xx=x+w*.5,yy=y+h*.5
  const u=sat((r.age-r.delay)/r.life),v=1-u
  const slash=k==='dancer'||k==='shade'||k==='slash'||k==='hookslash'||k==='axe'||k==='duel'||k==='arc'
  if((k==='shade'||k==='dancer')&&r.line){
    const q=r.line,u=sat(r.age/r.delay),f=r.age<r.delay?2:3
    const px=R(q.x2+r.dir*5*u)
    sprite(c,(k==='dancer'?'prima':'twin')+f,px,q.y2,r.dir,1,'#f898c3',.22+.56*u)
    if(k==='dancer'){
      for(const d of [-1,1])ln(c,px+d*28,-10,px+d*14,q.y2-34,'#ffbfa0bf')
      sprite(c,'prima'+f,px,q.y2,r.dir,1,undefined,.41*u)
    }
    const left=r.dir===1?x:x+w
    if(r.age<r.delay){
      ln(c,left,y+h*.5,left+r.dir*w*u,y+h*.5,'#f8c77e',1)
      ring(c,px,y+7,5+8*(1-u),'#ffe480',1.48,-Math.PI*.5,u*TAU-Math.PI*.5)
      star(c,px,y+7,5,'#ffefbf')
    }
  }
  if(r.age<r.delay){ if(!slash)warning(c,r,t);return }
  c.save();c.globalAlpha=sat(v*2.15)
  if(slash)crescent(c,r.dir===1?x+4:x+w-4,yy,k==='hookslash'?-.12:0,r.dir,w-6,h*.64,u,col,w>75)
  else if(k==='shock'||k==='hymn'){
    const radius=w*.5
    c.globalAlpha*=.64
    glow(c,xx,yy,radius*1.26,col,.87)
    for(let i=0;i<3;i++)ring(c,xx,yy,radius*mod(ease(u)+i/3,1),i===0?'#ffffce':col,2)
    for(let i=0;i<12;i++){
      const a=i*TAU/12+t*.92
      star(c,xx+Math.cos(a)*radius,yy+Math.sin(a)*radius,5,col,a)
    }
  }else if(k==='thread'){
    rect(c,x,y,w,h,gradient(c,x,y,x+w,y,'#b9003b38','#fe6492c1','#fff4e5','#e3407dd4','#bf112a42'))
    for(let j=0;j<12;j++){
      const yy=y+mod(j*21+u*204,h)
      const dx=Math.cos(t*18+j*1.1)*w*.4
      ln(c,xx+dx,yy,xx-dx,yy+14,'#ffc4cf',1.3)
      star(c,xx+dx,yy,2.2,'#fff8cf')
    }
    diamond(c,xx,y+h-9,12,'#ff9ab1','#fffce0',.41,1)
  }else if(k==='inkdrop'){
    glow(c,xx,yy,35,col,.64)
    dot(c,xx,yy,18,'#260e48')
    ring(c,xx,yy,15+u*5,col,2)
    for(let j=0;j<10;j++){
      const d=j*TAU/10+u*3
      line(c,xx+Math.cos(d)*7,yy+Math.sin(d)*7,xx+Math.cos(d)*18,yy+Math.sin(d)*18,'#ffbaff')
    }
  }else if(k==='cinder'){
    const high=y<10,dir=high?1:-1,mid=high?y+h:y
    const mass=['#ffdfa7e6',col+'ef','#de3215ea','#8b0c1bd8']
    rect(c,x,y,w,h,gradient(c,x,y,x,y+h,...(high?mass.reverse():mass)))
    for(let i=0;i<22;i++){
      const q=x+mod(37*i+42*Math.cos(4*t+i)+58*t,w)
      const lip=mid-dir*(7+12*Math.sin(t*12+i*.2))
      polygon(c,[q-7,mid-dir*h,q+3,lip-dir*14,q+16,lip,q+8,lip-dir*29,q+12,mid-dir*h],'#ffc86951')
      rect(c,q,mid-dir*mod(i*17-192*t,h),3,2,'#ffedb9c4')
    }
    for(let i=0;i<36;i++){
      const q=mod(t*162+i*47,w),b=mid+dir*(5+Math.sin(i*62+t*19)*6)
      polygon(c,[q-7,mid-dir*18,q+6,b,q+10,mid-dir*18],'#ffedbbbd')
      rect(c,q,b+dir*(6+Math.sin(i+t*17)*5),2,3,'#fff4c8')
    }
    line(c,x,mid,x+w,mid,'#ffe8cc')
    line(c,x,mid-dir*2,x+w,mid-dir*2,'#ff9410')
  }else if(k==='storm'){
    rect(c,x,y,w,h,gradient(c,x,y,x+w,y,'#4b216cbc','#296c92cb','#72baeda6','#65396d94'))
    const side=x===0?1:-1
    const end=x===0?w:x
    line(c,end,y,end,y+h,'#ffada3')
    for(let j=0;j<11+w*.08;j++){
      const py=y+mod(j*17-u*390,h)
      const px=x+mod(73*j+u*354*side,w)
      const len=7+mod(j*7,23)
      ln(c,px,py,px+side*Math.min(len,Math.abs(px-end)),py-16,j%3===0?'#fff7d4':'#b9f2ffae',1.4)
      if(j%3===0)star(c,px,py,3,'#ffecd8',1)
    }
  }else if(k==='black'){
    rect(c,x,y,w,h,'#06041aec')
    rect(c,x,y,w,h,gradient(c,x,y,x+w,y,col+'9a',col+'00',col+'44'))
    for(let j=0;j<7;j++){
      const q=x+mod(j*53+t*155,w)
      rect(c,q,y,1,h,col)
      star(c,q,y+mod(j*71-t*411,h),8,'#ffc985')
    }
    rect(c,x,y,2,h,'#ff9665');rect(c,x+w-2,y,2,h,'#ff9665')
  }else if(k==='slashbeam'||k==='smash'){
    rect(c,x,y,w,h,gradient(c,x,y,x,y+h,col+'2c',col,'#fff3c9',col,col+'2c'))
    rect(c,x,yy-1,w,3,'#ffffff')
    for(let j=0;j<Math.ceil(w/22);j++){
      const dx=x+mod(j*23-t*281,w)
      rect(c,dx,y+mod(j*7,h),24,1,'#fff6d9')
    }
  }else{
    const shade=gradient(c,x,y,x+w,y,col+'12',col+'ef','#fff8df',col+'ef',col+'12')
    if(k==='light')rect(c,x,y,w,h,shade)
    const base=y+h
    for(let j=0;j<5;j++){
      const X=x+(j+.5)*w*.2
      const Y=y+Math.abs(j-2)*9+Math.sin(t*25+j)*6
      const z=.1+.15*u
      const a=j%2?1:-1
      polygon(c,[X-w*.26,base,X-w*z,base-h*.56,X+a*w*.14,Y,X+w*z,base-h*.75,X+w*.32,base],shade)
      ln(c,X,base,X+a*w*.14,Y+5,j===2?'#ffffeb':col,1.52)
    }
    star(c,xx,yy,12,'#fff5b2',t*.45)
  }
  c.restore()
}
function grapnel(c:Ctx,g:Game,q:Shot){
  const m=g.boss
  if(!m||m.dead)return
  const x=m.x+sign(q.x-m.x)*12,y=m.y-25,d=Math.hypot(x-q.x,y-q.y)
  const n=Math.ceil(d/5),a=Math.atan2(q.y-y,q.x-x)
  for(let i=0;i<n;i++){
    const u=i/n,xx=lerp(x,q.x,u),yy=lerp(y,q.y,u)+Math.sin(Math.PI*u)*Math.min(6,d/24)
    const h=i%2?1.6:1
    ellipse(c,xx,yy,3.6,h+.5,'#140e15',a)
    ellipse(c,xx,yy,2.9,h,i%2?'#c49060':'#efc793',a)
    if(i%2)ellipse(c,xx,yy,1.66,.72,'#773e2a',a)
  }
}
function whiteBell(c:Ctx,x:number,t:number,u:number){
  const y=142+Math.sin(t*6)*3,z=R(x)
  glow(c,z,y,61,'#a0fff9',.6+.1*u)
  rect(c,z-37,0,74,222,gradient(c,z,0,z,222,'#91edff00','#85ffff14','#acf7ff33'))
  rect(c,z-42,221,84,2,'#d8fffb')
  for(const dir of [-1,1]){
    const a=z+dir*43
    ln(c,a,34,a,222,'#b6fffa',1)
    for(let i=0;i<4;i++)star(c,a,212-mod(i*43+t*151,172),4,'#e7fffa')
    polygon(c,[z+dir*30,y,z+dir*37,y-5,z+dir*37,y+5],'#ffffd3')
  }
  ring(c,x,y,24,'#9eeedd',1)
  ring(c,x,y,24,'#fffddd',2,-Math.PI*.5,-Math.PI*.5+TAU*u)
  c.save();c.translate(z,y-1);c.rotate(Math.sin(t*8)*.19)
  ring(c,0,-13,3,'#fffeda',2)
  polygon(c,[-12,9,-9,3,-8,-7,-4,-11,4,-11,8,-7,9,3,12,9],'#fffeda','#386e81',1.4)
  ln(c,-11,6,11,6,'#69b2c1',1.5)
  ln(c,-5,-5,-6,1,'#80dccd',2)
  dot(c,-2,12,2.8,'#fffbd3');star(c,5,-6,6,'#ffffff')
  c.restore()
}
export function castArea(c:Ctx,g:Game,t:number,behind:boolean) {
  const b=g.boss
  if(behind){
    for(const q of g.shots)if(q.kind==='anchor'&&q.life>0)grapnel(c,g,q)
    if(b&&b.kind==='eclipse'&&b.act===4&&(b.state==='wind'||b.state==='attack'&&b.time<.25)){
      whiteBell(c,b.tx,t,b.state==='wind'?sat(b.time/b.next):1)
    }
  }
  for(const r of g.zones){
    // Broad curtains of fire and ink lie behind the protagonist even while
    // live. Their bright borders still show through the space around her.
    const backdrop=r.kind==='cinder'||r.kind==='storm'||r.kind==='black'
    if(r.life>0&&(backdrop||r.age<r.delay)===behind)zone(c,r,t)
  }
  if(!behind)for(const q of g.shots)if(q.life>0)missile(c,q,t)
}

