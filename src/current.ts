import type {Game} from './game.ts'
import {type Ctx,images,glow,line,ln,ellipse,dot,star,rect,clipRect,gradient,snap,diamond,ring} from './draw.ts'
import {mod,TAU,sat,W,smooth,ease} from './math.ts'

const tones=[
 ['#10235a','#050817','#699ff6','#f9ecb7'],
 ['#390e32','#120316','#f34066','#ffdbd8'],
 ['#a51d21','#280d1c','#ff7217','#fff990'],
 ['#239fc3','#084082','#63fff1','#ddffff']
]
// Native-resolution crests move across one another. Alternating tiles
// share edge samples so the left and right edges can scroll indefinitely.
function scroll(c:Ctx,row:number,y:number,h:number,w:number,from:number,to:number,delta:number){
  c.save()
  c.translate(0,snap(y))
  for(let k=Math.floor((from-delta)/w);k<=(to-delta)/w;k++){
    c.save();c.translate(snap(delta+w*k),0)
    if(k%2){c.translate(w,0);c.scale(-1,1)}
    c.drawImage(images.whitecaps,0,row*166,1536,166,0,0,w+.12,h)
    c.restore()
  }
  c.restore()
}
export function surf(c:Ctx,g:Game,row:number,t:number,cx:number,x:number,y:number,w:number,h:number){
  const start=Math.max(cx-5,x),end=Math.min(cx+W+5,x+w)
  if(end<=start)return
  const [deep,abyss,col,edge]=tones[row]
  const hot=row===2,pool=row===3
  const speed=hot?.64:pool?.81:1.05
  const time=t*speed+x*.063
  c.save();clipRect(c,start,y-19,end-start,h+19)
  if(!pool)rect(c,x,y+3,w,h,gradient(c,0,y,0,y+h,deep,abyss))
  c.imageSmoothingEnabled=true
  c.globalAlpha=pool?.6:.78
  scroll(c,row,y-11.36+.89*Math.sin(time*2.38),32,380,start,end,time*11.1)
  c.globalAlpha=pool?.82:.96
  scroll(c,row,y-10.06+1.11*Math.sin(time*3.03),39,456,start,end,-time*19.76)
  c.imageSmoothingEnabled=false
  c.globalAlpha=1
  for(let i=Math.floor((start-x)/58);i<(end-x)/58;i++){
    const xx=x+i*58+13
    const pulse=.5+.5*Math.sin(i*31.21+time*4)
    glow(c,xx,y+1,hot?41:25,col,(hot?.43:.14)+pulse*.14)
    const u=mod(time*.75+Math.sin(i*51.34),1),q=Math.sin(u*Math.PI)
    if(hot){
      const Y=y-20*u*q
      diamond(c,xx+u*18,Y-1,1.45*q,edge,undefined,0,1.61)
      glow(c,xx+u*18,Y-1,7,col,q)
      const v=mod(u+.54,1)
      dot(c,xx+24+Math.sin(i*4+time*13)*1.38,y-v*19,.71*(1-v),edge)
    }else{
      const xx0=xx-6+31*u
      const yy=y+.1+Math.cos(time*2+i)*1.84
      ln(c,xx0-q*4,yy,xx0+q*3.66,yy,edge,.57)
      if(q>.78)star(c,xx0+1,yy,(q-.78)*12,edge,.37)
      if(pool)ring(c,xx-8,y+5+q*7,1.18*q,'#bfffffac',.49)
    }
  }
  if(!pool){
    const a=gradient(c,start,0,end,0,'#00021473','#00021400','#00021400','#00021480')
    rect(c,start,y+3,end-start,h,a)
  }
  c.restore()
  for(const s of g.wakes){
    if(s.x<x-12||s.x>x+w+12||Math.abs(s.y-y)>36)continue
    const u=sat(s.age/.76),v=1-u,k=s.power
    const X=s.x+s.direction*ease(u)
    c.save()
    clipRect(c,x,y-49,w,h+49)
    c.globalAlpha=v*.83
    const reach=ease(u)*k
    if(s.age<.4){
      const rise=Math.sin(s.age/.4*Math.PI)
      for(let j=-3;j<=3;j++){
        const a=1-.15*Math.abs(j)
        const Y=y-rise*a*(16+6*Math.cos(39*j))*k
        const A=X+j*(1.3+u*11)*k
        ln(c,X+j*.85,y,A,Y,col,1.36*v)
        diamond(c,A,Y,1.53*rise,edge,undefined,0,1.9)
      }
    }
    c.translate(X,y+2);c.scale(1,.145)
    ring(c,0,0,3+reach*41,edge,1.44)
    ring(c,0,0,2+reach*23,col,1.41)
    c.restore()
  }
}
