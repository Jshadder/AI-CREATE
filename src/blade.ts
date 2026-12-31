import {bladePoints} from './cels.ts'
import {beatStart} from './timing.ts'
import {weapons} from './catalog.ts'
import type {Game} from './game.ts'
import type {Ctx} from './draw.ts'
import {R,snap,rect,line,diamond,glow,star,dot,ln,ring,polygon} from './draw.ts'
import {lerp,clamp,mod,TAU,sat} from './math.ts'

// The sword uses local along-edge and cross-edge coordinates. This lets the
// guard and the two bevels follow each hand-painted drawing in either facing.
export function gleamBlade(c:Ctx,g:Game,n:number,x:number,y:number,d:number,t:number){
  const points=bladePoints[n]
  if(!points)return
  const [sx,sy,ex,ey]=points
  const p=g.p,w=p.swing?.weapon??g.s.weapon,rank=g.s.rank[w]||0
  const col=weapons[w].color
  const a=c.globalAlpha,inked=n>=168&&n<228,drawn=inked||n>=240&&n<276||n>=38&&n<=43||n>=136&&n<=143
  const length=Math.hypot(ex-sx,ey-sy)
  const fast=n>=228&&n<252||n>=260&&n<=263||n>=22&&n<=29||n===19||n>=76&&n<=79
  const atRest=n===0||n>=30&&n<35||n===38||inked&&p.pose==='ready'
  const active=!!p.swing
  const expand=atRest||active||n===14?1:.5
  const extend=drawn||fast||n===35?0:expand*(w==='sabre'||w==='bluefin'?5:w==='glass'?4:w==='coral'||w==='baton'?3:w==='dirge'?7:1)
  const ox=x+sx*d,oy=y+sy
  const ax=(ex-sx)/length,ay=(ey-sy)/length
  const end=length+extend
  const px=(u:number,v=0)=>snap(ox+(ax*u-ay*v)*d),py=(u:number,v=0)=>snap(oy+ay*u+ax*v)
  function edge(u:number,v:number,u2:number,v2:number,color:string){
    ln(c,px(u,v),py(u,v),px(u2,v2),py(u2,v2),color,drawn?.53:w==='fork'?.56:.74)
  }
  const X=px(end),Y=py(end)
  if(!drawn){
    c.globalAlpha=a*(active?.97:fast?.48:.73)
    if(w==='sabre'||w==='dirge'){
      const l=w==='dirge'?2.1:1,h=w==='dirge'?'#b93d24':'#aa5933'
      polygon(c,[ox,oy,px(2,-l),py(2,-l),px(end-2,-l),py(end-2,-l),X,Y,px(end-5,l),py(end-5,l),px(1,l),py(1,l)],h,'#422237',.84)
      edge(0,0,end-4,l,col)
      edge(end-4,l,end,0,'#fffcd2')
      edge(0,-l,end-2,-l,'#ffd18a')
    }else if(w==='reed'){
      polygon(c,[ox,oy,px(4,-1.41),py(4,-1.41),X,Y,px(4,1.44),py(4,1.44)],'#299879','#182838',.71)
      edge(0,-.7,end,0,'#f6ffe0');edge(3,.86,end,0,col)
      for(const f of [.17,.42,.67])edge(end*f,-1,end*f+.63,1,'#ffda86')
      diamond(c,ox,oy,1.88,'#da4d32','#fff4b4')
      const sy=oy+(fast?3:5),dx=ox-d*(5.5+1.7*Math.sin(8*t))
      ln(c,ox,oy,ox-1.62*d,sy,'#8a1836',1.58)
      ln(c,ox-1.62*d,sy,dx,sy+Math.sin(12*t),'#ff6549',1.22)
      dot(c,dx,sy+Math.sin(12*t),.87,'#ffd893')
    }else if(w==='snips'){
      for(const v of [-1,1]){
        const gap=v*(fast||active?2.26:.8)
        edge(-1,v*2.2,4,0,'#934425')
        edge(4,0,end-2.1,gap,'#713223')
        edge(2,-v*.73,end,gap-.62,v>0?'#ffcf75':'#e5fff4')
        ring(c,px(-1.13,v*2.12),py(-1.13,v*2.12),1.94,'#4d2023',1.74)
        ring(c,px(-1.13,v*2.12),py(-1.13,v*2.12),1.94,'#ffbe5a',.83)
      }
      diamond(c,px(4),py(4),1.56,'#be3021','#fff1a3')
    }else if(w==='tutor'){
      polygon(c,[ox,oy,px(3,1.9),py(3,1.9),X,Y,px(3,-1.94),py(3,-1.94)],'#9e5b39','#411e28',.74)
      edge(0,-1,end,0,'#ffee9b');edge(2,1,end,0,'#e9e3cc')
      edge(0,-3,0,3,'#ffbe4b')
      diamond(c,ox,oy,1.66,'#b53831','#fff4b4')
    }else if(w==='bluefin'){
      edge(0,0,end*.7,1,'#eefaff')
      edge(end*.7,1,end,-2,'#eefaff')
      edge(0,-1,end*.7,0,'#2d58ca')
      edge(end*.7,0,end,-2,col)
      diamond(c,px(2),py(2),2.5,'#d56239','#fff7a0')
    }else if(w==='glass'){
      edge(0,0,end,-.55,'#effffd')
      edge(1,1,end-1,2,col)
      edge(end-1,2,end,-.55,'#d9fffc')
      diamond(c,px(1),py(1),2.02,'#2262aa','#cbffff')
    }else if(w==='coral'){
      edge(0,0,end,0,col)
      edge(1,1,end*.6,1,'#903c68')
      for(let i=0;i<4;i++){
        const side=i%2?1:-1,u=(i+1)*end*.164
        edge(u,0,u-1,side*2,i%2?'#ed536a':'#588449')
      }
      diamond(c,ox,oy,2.54,'#bc253e','#ffb48e')
      rect(c,ox-1,oy-1,2,1,'#ffebac')
    }else if(w==='baton'){
      edge(0,0,end,0,col)
      edge(0,0,end*.54,-2,'#ad5ca9')
      edge(end*.54,-2,end,0,'#fcb3e7')
      diamond(c,X,Y,1.8,'#ed7dc0','#fff0bc')
    }else{
      edge(0,0,end,0,col)
      if(w==='fork'){
        edge(end*.51,.38,end,1.21,'#ffe7ad')
        if(active)edge(1,-.56,end,-.38,'#ffffff')
      }
      if(w==='needle')edge(0,0,end*.5,0,'#77bcff')
    }
  }else if(inked){
    // Keep the silhouette of the forked and curved blades clear.
    const glowStrength=active?.47:p.parry?.39:.17
    glow(c,X,Y,active?9:5,col,glowStrength)
    if(w==='fork'){
      for(const v of [-.93,.93])dot(c,px(end,v),py(end,v),.47,'#fff7c4')
    }
  }else{
    edge(0,1,end*.86,1,'#ffc87488')
    glow(c,X,Y,active?11:6,'#ff752a',active?.61:.35)
  }
  c.globalAlpha=a
  if(active){
    rect(c,X,Y,1,1,'#fffae5')
    const swing=p.swing!
    const u=(swing.t/swing.duration-beatStart)/(1-beatStart)
    if(u>0&&swing.kind!=='finish'&&swing.kind!=='dive'){
      const wave=Math.sin(u*Math.PI)
      glow(c,X,Y,9,'#ffd75f',.68*wave)
      star(c,X,Y,5.3*wave,'#fffbc6',t*2,.154)
      star(c,X,Y,3*wave,'#fffdf5',t*2+.78,.13)
    }
    if(rank>0)glow(c,X,Y,3+rank*2,col,.28+rank*.085)
  }
  const q=mod(t,3.52)
  if(atRest&&q<.44){
    const u=q/.44
    star(c,px(end*u),py(end*u),Math.sin(u*Math.PI)*3.47,'#fffee1',t)
  }
  if(atRest&&rank===3){
    const q=mod(t*1.25,1)
    dot(c,px(end*(1-q)),py(end*(1-q)),.88,col)
  }
}

