import type { Ctx } from './draw.ts'
import { R, rect, clipRect, stroke, ln, line, dot, ellipse, ring, polygon, diamond, star, gradient, radial, glow, sprite } from './draw.ts'
import { TAU, W,H, sat,clamp,lerp,mod,sign, ease, tint } from './math.ts'
import type { Game } from './game.ts'
import type { Particle, Shot, ZoneHit } from './model.ts'

import {act} from './acting.ts'
import {formMark} from './formpaint.ts'
import {foil} from './fencing.ts'
import {beat} from './companion.ts'
import {waveBell,sing,kindle} from './songpaint.ts'
import {missile,brokenMissile} from './ordnance.ts'
import {torrent,maelstrom,redLine,spireFor} from './spires.ts'
import {areaOmen} from './omens.ts'
import {struck} from './struck.ts'
import {duetBlade,monsterEdge} from './swordwind.ts'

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
      case 'swipe':duetBlade(c,f,u);break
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
      case 'seal':sing(c,f,u,g.settings.light);break
      case 'feather':{
        // Both ruby hinges follow the take-off impulse. The stroke stays in
        // the air after the acrobat leaves it, even if she cancels to a dash.
        const phase=u<.066?0:u<.147?1:u<.235?2:u<.38?3:u<.49?4:u<.608?5:u<.72?6:7
        const gap=2.3+6.5*ease(u)+15*Math.max(0,u-.7)
        const lift=2.8*Math.sin(u*TAU)
        c.globalAlpha=sat(v*2.53)*.944
        if(!g.settings.light)glow(c,x,y-4,36,col,.36*v)
        for(let d=-1;d<=1;d+=2){
          const X=f.x+d*gap,Y=f.y-lift
          sprite(c,'pinion'+phase,X,Y,d)
          if(!g.settings.light){
            glow(c,X,Y,12,'#ff8d60',.71)
            star(c,X,Y,2.8+v,'#ffebb0',d*u*3.23)
            if(phase>2){
              const a=-.75+Math.min(1,(u-.23)*1.96)*1.62
              const r=31+5*Math.sin(a*2)
              star(c,X+d*Math.cos(a)*r,Y+Math.sin(a)*r,2.82*v,'#fff3bb')
            }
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
        const length=(f.kind==='streak'?Math.min(s*7+2,Math.hypot(f.vx,f.vy)*f.age+1.32):s)*v,a=f.kind==='line'?f.angle:Math.atan2(f.vy,f.vx)
        const X=x-length*Math.cos(a),Y=y-length*Math.sin(a)
        ln(c,x,y,X,Y,col,Math.max(.73,f.kind==='line'?1.01:s*v))
        if(s>1.39)rect(c,x,y,1,1,'#fff7e2')
        break
      }
      case 'ceramic':case 'splinter':{
        const t=s*(1-u*.38),porcelain=f.kind==='ceramic',flip=Math.cos(2*a+f.variant)
        c.save();c.translate(f.x,f.y);c.rotate(a)
        c.scale(1,.18+.82*Math.abs(flip))
        const back=porcelain?'#173b81':'#873032'
        polygon(c,[-t,-t*.68,t*.78,-t*.34,t,t*.12,-t*.67,t*.75],flip<0?back:col,back,.35)
        polygon(c,[-t,-t*.68,t*.78,-t*.34,-t*.41,t*.43],flip<0?col:porcelain?'#fdfbdb':'#ffebb7')
        if(porcelain)ln(c,-t*.53,-t*.46,-t*.23,t*.34,'#2147ac',.49)
        else if(f.variant===2&&flip>.53)star(c,t*.68,-t*.32,1.75,'#ffffdc',a)
        c.restore();break
      }
      case 'half':brokenMissile(c,f,u);break
      case 'scrap':{
        const flip=Math.cos(a*2+f.variant)
        c.save();c.translate(f.x+Math.sin(a*1.1)*u*4,f.y);c.rotate(a)
        c.scale(1,.22+.78*Math.abs(flip))
        polygon(c,[-s,-s*.68,s*.72,-s*.5,s*.32,s*.59,-s*.3,s*.48],flip<0?'#a3877c':col,'#5e3e42',.28)
        ln(c,-s*.57,-s*.23,s*.22,-s*.11,flip<0?'#ffeebb':'#806056',.37)
        c.restore();break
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
        const h=s*(.12+.55*Math.abs(Math.sin(a+f.variant)))
        c.save();c.translate(x,y);c.rotate(a)
        c.fillStyle=col;c.beginPath();c.moveTo(-s,0)
        c.quadraticCurveTo(s*.42,-1.5*h,s,-h*.26)
        c.lineTo(s*.53,-.02*h);c.lineTo(s*.99,h*.31)
        c.quadraticCurveTo(s*.42,1.39*h,-s,0);c.fill()
        ln(c,-s*.78,0,s*.35,-.17*h,'#fff5e3',.54);c.restore();break
      }
      case 'ember':{
        const q=sat(1-u*.87),dx=-f.vx*.054,dy=-f.vy*.056
        ln(c,x,y,x+dx,y+dy,'#ea571e',s*q)
        ln(c,x,y,x+dx*.47,y+dy*.47,'#fff5a0',s*.6*q)
        break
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
  if(!under)struck(c,g)
}
function wickCut(c:Ctx,r:ZoneHit,t:number,fine:boolean){
  const {x,y,w,h}=r,u=sat(r.age/r.delay),live=r.age>=r.delay
  const a=sat((r.age-r.delay)/r.life)
  const v=1-a
  const lane=r.kind==='shears',ceiling=y<2
  c.save()
  if(!live)areaOmen(c,r,t)
  if(lane){
    const X=x+w*.5
    if(!live){
      const trail=1-u
      ln(c,X,y,X,y+h,'#560d279b',2)
      for(let i=0;i<4;i++){
        const at=mod(t*140+56*i,h)
        diamond(c,X,y+at,1.22,'#ffd493',undefined,1,1.53)
      }
      c.translate(X,20+Math.min(29,h*.22)*u);c.rotate(Math.PI)
      sprite(c,'shears',0,0,1,.92)
      star(c,0,-9,4.42-2*trail,'#fff6ba')
    }else{
      c.globalAlpha*=sat(2.37*v)
      rect(c,x,y,w,h,gradient(c,x,y,x+w,y,'#ea253616','#ffa346a7','#fffdd7db','#fb53249a','#99002722'))
      for(const d of [-1,1]){
        const xx=X+d*(w*.45*v)
        polygon(c,[xx,y,xx+d*4,y, X,y+h,xx-d*2.21,y+h*.34],'#fffaf4','#ffba62',.72)
      }
      star(c,X,y+h*(1-u*.02),13*v,'#fffba4',.45)
    }
  }else{
    const edge=ceiling?y+h:y
    if(!live){
      const strength=sat(1-(r.delay-r.age)/.28)
      const z=ceiling?-1:1
      for(let i=0;i<5;i++){
        const k=mod(i*.21+t*.68,1)
        const X=x+w*(r.dir<0?1-k:k)
        diamond(c,X,edge+4*z,2.18+strength*.6,'#ff647a','#491233',.61,1.2)
      }
      for(const d of [-1,1]){
        c.save()
        c.translate(x+w*.5+d*(w*.5-22-14*u),edge+14*z)
        c.rotate(d*1.57)
        sprite(c,'shears',0,0,1,.91)
        star(c,0,8,3+3*strength,'#fff9d9')
        c.restore()
      }
    }else{
      const Y=ceiling?y:y+h
      c.globalAlpha*=sat(1.87*v)
      rect(c,x,y,w,h,gradient(c,x,Y,x,edge,'#bc092a62','#fa644144','#ff945ac7'))
      const spread=4*Math.sin(v*Math.PI)
      for(let i=-1;i<=1;i++)ln(c,x,edge-spread*i,x+w,edge+spread*i,i?'#ffcd87':'#fffcd6',i?1.21:2.65)
      if(fine)for(let j=0;j<10;j++){
        const xx=x+mod(39.69*j+a*100*r.dir,w)
        star(c,xx,edge,5*v,'#ffffbb',j)
      }
    }
  }
  c.restore()
}
function zone(c:Ctx,r:ZoneHit,t:number,fine:boolean) {
  if(r.kind==='wickCut'||r.kind==='shears'){wickCut(c,r,t,fine);return}
  if(r.owner==='form'){formMark(c,r,t,fine);return}
  const k=r.kind.replace('!',''),{x,y,w,h,color:col}=r,xx=x+w*.5,yy=y+h*.5
  const u=sat((r.age-r.delay)/r.life),v=1-u
  const slash=k==='dancer'||k==='shade'||k==='slash'||k==='hookslash'||k==='axe'||k==='duel'||k==='arc'
  if((k==='shade'||k==='dancer')&&r.line){
    const q=r.line,u=sat(r.age/r.delay),f=r.age<r.delay?2:3
    const px=R(q.x2+r.dir*5*u)
    if(k==='shade'){
      // This is her unmasked thrust from the breakwater. It arrives
      // from the other side of the player, where an ally used to land.
      const wait=r.delay-r.age
      const id=wait>beat*1.62?32:wait>beat?25:wait>0?33:26
      const span=Math.max(0,1-wait/beat)
      const dx=px+r.dir*(wait>0?0:36*sat(span-1))
      sprite(c,'fei'+id,dx,q.y2,r.dir,1,undefined,.24+.32*u)
      sprite(c,'fei'+id,dx,q.y2,r.dir,1,'#ff7386',.43*u)
    }else{
      sprite(c,'prima'+f,px,q.y2,r.dir,1,'#f898c3',.22+.56*u)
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
  if(k==='reed'&&r.player){
    const d=r.dir,bx=d>0?x:x+w,sy=yy-4,q=sat(r.age/r.delay),foot=y+h+2
    const early=r.age<r.delay,red=col==='#ffad88'
    const px=bx+d*(early?6:8+13*ease(u))
    const key=red?'fei'+(early?25:26):'hero'+(early?(q<.57?84:85):86)
    sprite(c,key,px,foot,d,1,col,(.16+.37*q)*sat(2*v))
    if(early){
      ln(c,bx,sy,bx+d*w*q,sy,col+'84',.55)
      star(c,bx+d*w*q,sy,3.44,col)
    }else{
      c.save();c.globalAlpha*=sat(v*2.2)
      const tip=bx+d*w,span=5.8*v
      polygon(c,[px+d*9,sy,px+d*23,sy-span,tip,sy,px+d*24,sy+span],col+'a4')
      ln(c,px+d*4,sy,tip,sy,'#fffde1',1.44)
      star(c,tip,sy,7.8*v,col)
      if(fine){
        for(const s of [-1,1])ln(c,px+d*13,sy+span*s*1.38,tip-d*7,sy+span*s*.48,col,.7)
      }
      c.restore()
    }
    return
  }
  if(k==='fire'&&r.player){
    kindle(c,r,fine,t)
    if(r.age<r.delay)return
  }
  if(k==='hymn'&&r.player){waveBell(c,r,fine);return}
  if(r.age<r.delay){ if(!slash)areaOmen(c,r,t);return }
  const art=spireFor(r,k)
  if(art){torrent(c,r,art,u,t,fine);return}
  c.save();c.globalAlpha=.34+.66*sat(v*2.15)
  if(slash&&r.origin?.kind==='twin')foil(c,r,u,fine)
  else if(slash)monsterEdge(c,r.dir===1?x+4:x+w-4,yy,k==='hookslash'?-.12:0,r.dir,w-6,h*.64,u,col,w>75)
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
    maelstrom(c,r,t,k,u,fine)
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
    maelstrom(c,r,t,k,u,fine)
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
    maelstrom(c,r,t,k,u,fine)
    for(let j=0;j<7;j++){
      const q=x+mod(j*53+t*155,w)
      rect(c,q,y,1,h,col)
      star(c,q,y+mod(j*71-t*411,h),8,'#ffc985')
    }
    rect(c,x,y,2,h,'#ff9665');rect(c,x+w-2,y,2,h,'#ff9665')
  }else if(k==='slashbeam'||k==='smash'){
    rect(c,x,y,w,h,gradient(c,x,y,x,y+h,col+'2c',col,'#fff3c9',col,col+'2c'))
    if(r.origin?.kind==='twin')redLine(c,r,t,u)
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
  const f=m.kind==='warden'?act(m):0
  const x=m.x+(f===16?36*m.face:f===17?31*m.face:sign(q.x-m.x)*12)
  const y=m.y-(f===16?52:f===17?47:25),d=Math.hypot(x-q.x,y-q.y)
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
    const k=r.kind.endsWith('!')?r.kind.slice(0,-1):r.kind
    const backdrop=k==='wickCut'||k==='shears'||k==='kiln'||k==='fork'||k==='hymn'||k==='cinder'||k==='storm'||k==='black'||k==='slashbeam'||k==='smash'||!!spireFor(r,k)
    if(r.life>0&&(backdrop||r.age<r.delay)===behind)zone(c,r,t,!g.settings.light)
  }
  for(const q of g.shots){
    if(q.life<=0)continue
    // The returning moon and the three rising koi cross the sword hand.
    // Bring them in front of the targets once the silhouette is clear.
    const close=q.fromHero&&(q.kind==='fish'||q.kind==='echo')&&
      Math.abs(q.x-g.p.x)<q.radius+15&&Math.abs(q.y-g.p.y+23)<q.radius+20
    if(close===behind)missile(c,q,t,!g.settings.light&&g.settings.particles>.34)
  }
}

