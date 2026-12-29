import type {ZoneHit} from './model.ts'
import {type Ctx,sprite,ln,ring,star,glow,polygon,diamond,ellipse,dot,gradient} from './draw.ts'
import {sat,ease,TAU} from './math.ts'
import {monsterEdge} from './swordwind.ts'
import {torrent} from './spires.ts'

// Form marks share their bounds, timing and facing with the live
// effects. Cool lines are ours. Enemies keep the warm warning colour.
export function formMark(c:Ctx,r:ZoneHit,t:number,fine:boolean){
  const {kind:k,x,y,w,h,color:col,dir:d}=r
  const u=sat((r.age-r.delay)/r.life),v=1-u,q=r.delay?sat(r.age/r.delay):1
  const mx=x+w*.5,my=y+h*.5,back=d===1?x:x+w,tip=back+w*d,before=r.age<r.delay
  c.save()
  c.globalAlpha*=sat(v*2.25)
  if(k==='fork'){
    const a=16+51*ease(sat(u*1.59))
    ring(c,mx,my,a,col+'b5',.71)
    ring(c,mx,my,a-3,'#a1f7ff6b',1.23)
    if(fine){
      ring(c,mx,my,a*.69,'#70a9ff6f',.65)
      glow(c,mx,my,a*.8,'#ffda9d',.22*v)
    }
    for(let j=0;j<10;j++){
      const n=j*TAU/10+d*u*.42,xx=mx+a*Math.cos(n),yy=my+a*Math.sin(n)
      c.save();c.translate(xx,yy);c.rotate(n)
      const edge=j%2?'#a8f0ff':'#fff8c7'
      if(fine)glow(c,0,0,8,edge,.37)
      star(c,0,0,j%2?2.3:4.29,edge,0,.18)
      if(fine)for(let z=1;z<4;z++)ln(c,0,z*4,-(z===2?3.4:2),z*4,edge+'a5',.72)
      c.restore()
    }
  }else if(k==='needle'){
    if(before){
      if(r.delay<.1||q>.55)star(c,back+8*d,my,3.6*q,col,t*3)
    }else{
      const sx=back+w*.38*d*u,ex=tip-14*d*(1-ease(sat(u*6)))
      const y1=my+(w===88?3:-3),vy=4.5*v
      polygon(c,[sx,y1,sx+19*d,my-vy,ex,my,sx+17*d,my+vy],col+'93')
      ln(c,sx,y1,ex,my,'#f4ffff',1.22)
      for(const i of [-1,1])ln(c,sx+8*d,my+i*4.2,ex-6*d,my+i*1.7*v,'#81d9ff',.54)
      glow(c,ex,my,10,'#80dfff',.58)
      star(c,ex,my,5.1*v,'#ffffff',.12)
    }
  }else if(k==='sabre'){
    c.save();c.translate(back+d*15,my-5);c.scale(d,1)
    const n=-1+ease(sat(2*u))*1.71
    ring(c,0,0,54,'#ff9c3eab',2.9,n-.8,n+.1)
    ring(c,0,0,58,'#ffdfa3',.81,n-1.06,n+.19)
    for(let j=0;j<9;j++){
      const a=n-.17*j,b=(55+Math.sin(j*4)*3)
      star(c,b*Math.cos(a),b*Math.sin(a),6.1/(1+.39*j),'#fff7be',a)
    }
    c.restore()
  }else if(k==='coral'){
    for(let j=0;j<11;j++){
      const a=TAU*j/11+d*u*1.48,b=(13+14*ease(u))*(.96+.15*Math.sin(j*8))
      c.save();c.translate(mx+Math.cos(a)*b,my+Math.sin(a)*b);c.rotate(a-1.22)
      ellipse(c,0,0,6.1*v,2.05*v,j%2?'#ff76a1':'#fbe4cd',.1)
      ln(c,-4*v,0,3.4*v,0,'#ffe7ae',.57)
      if(j%3===1)star(c,0,0,3.25,'#fff3ca')
      c.restore()
    }
    if(fine)ring(c,mx,my,11+16*ease(u),col+'82',.76)
  }else if(k==='dance'||k==='encore'){
    if(!before){
      monsterEdge(c,back,my,k==='dance'?-.04:.14,d,w-4,h*.69,u,col,false)
      for(let j=0;j<5;j++){
        const a=sat(u*1.81-.07*j)*Math.PI
        star(c,back+d*w*.93*Math.sin(a),my-h*.46*Math.cos(a),3.74/(1+j*.37),'#fce8ff',a)
      }
    }else if(k==='encore'&&q>.53){
      const a=(q-.53)/.47
      star(c,back,my,5*a,col,t*2.3)
      diamond(c,back,my,4*a,'#190e40',col,.7,1.83)
    }
  }else if(k==='kiln'||k==='cinder'){
    if(before){
      glow(c,mx,y+h-2,17,'#fd551d',.59)
      ln(c,x+.78,y+h-1,x+w-.78,y+h-1,'#ffb649',1.2)
      for(let j=0;j<5;j++){
        const s=(t*4+j*.231)%1
        dot(c,x+4+5*j,y+h-2-s*12,.76,'#ffcf79')
      }
      star(c,mx,y+h-3,1+3*q,'#ffed96',t*3)
    }else torrent(c,r,'fire',u,t,fine)
  }else if(k==='snips'){
    const end=r.line!,dx=end.x2-x,dy=end.y2-y,L=Math.hypot(dx,dy)
    c.translate(x,y);c.scale(d,1);c.rotate(Math.atan2(dy,Math.abs(dx)))
    if(before){
      ln(c,0,0,L*q,0,col+'b8',.62)
      const z=L*q*.48
      ln(c,z-7,-1.58,z+7,-1.58,'#fff7ca',.78)
      star(c,L*q,0,1.56+1.77*q,col,-t*4)
      if(dy>0)sprite(c,'cutlery',-6+q*12,0,1,.42+.12*q,undefined,.58+q*.42)
    }else{
      const head=L*(.68+.32*ease(sat(u*3.19)))
      if(fine)glow(c,L*.5,0,21*v,col,.44)
      polygon(c,[-4,0,L*.65,-6*v,head+4,0,head*.72,2*v],col+'ad')
      ln(c,-4,0,head,0,'#fffadd',2.28*v)
      ln(c,L*.2,2*v,head,0,col,1.35*v)
      star(c,head,0,7.5*v,col,u*.6)
      for(let j=0;j<4;j++)diamond(c,head*.41+12*j,((j%2)*2-1)*(4+u*7),1.91*v,'#ffebc2',col)
    }
  }else if(k==='oath'){
    const end=r.line!,dx=end.x2-x,dy=end.y2-y
    const a=Math.atan2(dy,Math.abs(dx)),reach=Math.hypot(dx,dy)
    const step=before?0:ease(sat(u*2))*.279
    const xx=x+dx*step,yy=y+dy*step
    if(fine)glow(c,xx,yy,26,'#ff7897',.31)
    const n=before?(q<.43?24:25):26
    sprite(c,'fei'+n,xx,yy+21,d,1,undefined,.42+.49*q)
    sprite(c,'fei'+n,xx,yy+21,d,1,'#fda298',.18)
    c.translate(x,y)
    c.scale(d,1);c.rotate(a)
    if(before){
      ln(c,-2,-2,reach*q,-2,'#ffd0a8a6',.84)
      ln(c,0,2,reach*q,2,'#78ffdaa2',.72)
      star(c,reach*q,-2,4.1,'#ffcf9c',q*.53)
      ring(c,0,-31,5,'#fff7d1',.81,-Math.PI*.5,TAU*q-Math.PI*.5)
    }else{
      const ink=gradient(c,0,0,reach,0,'#ffc99400','#ff698dd0','#ffe59880','#ffb68400')
      for(const s of [-1,1]){
        polygon(c,[-5,0,reach*.58,10*v*s,reach+4,0],ink)
        ln(c,8,5*v*s,reach,0,s===1?'#86ffdf':'#ff98b9',1.45)
      }
      ln(c,3,0,reach,0,'#fffceb',1.49)
      star(c,reach,0,9.6*v,'#ffca8c',u*.28)
    }
  }
  c.restore()
}
