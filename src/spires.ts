import type {ZoneHit} from './model.ts'
import {type Ctx,images,glow,clipRect,rect,ln,star,ellipse,polygon,gradient} from './draw.ts'
import {spires,type Spire} from './baseFrames.ts'
import {sat,ease,mod,smooth,TAU} from './math.ts'

// At full height each column sits inside the warning from the same
// ZoneHit. Light sweeps up the art. The strike retains both boundary
// lines until its final live tick, even as petals and ash start to shed.
export function spireFor(r:ZoneHit,k:string):Spire|undefined{
  if(k==='pillar')return 'brier'
  if(k==='eruption')return 'anvil'
  if(k==='fire')return 'fire'
  if(k==='ice')return r.origin?.kind==='siren'?'geyser':'ice'
  if(k==='light')return r.origin?.kind==='alcyon'?'storm':r.origin?.kind==='eclipse'?'void':'decree'
  if(k==='black'&&r.h<110)return 'void'
}
function draw(c:Ctx,id:Spire,x:number,y:number,w:number,h:number,a:number,mirror=false){
  const s=images.torrents;if(!s)return
  const f=spires[id]
  c.save()
  c.globalAlpha*=a
  c.imageSmoothingEnabled=true
  if(mirror){c.translate(x+w,y);c.scale(-1,1);x=y=0}
  c.drawImage(s,f[0],f[1],f[2],f[3],x,y,w,h)
  c.restore()
}
export function torrent(c:Ctx,r:ZoneHit,k:Spire,u:number,t:number,fine:boolean){
  const {x,y,w,h,color}=r,mid=x+w*.5
  const down=k==='decree'&&r.origin?.kind==='scribe'
  const low=k==='void'?'#691e87':k==='geyser'?'#5debff':k==='ice'?'#64f6eb':k==='fire'||k==='anvil'?'#ff8947':k==='brier'?'#ff3660':color
  const hot=k==='decree'?'#fff3bb':k==='geyser'||k==='ice'||k==='storm'?'#cffffd':'#ffdfc3'
  const intensity=.75+.25*(1-u)
  c.save()
  c.globalAlpha*=intensity
  c.translate(x,down?y:y+h)
  if(down)c.scale(1,-1)
  const rip=(k==='geyser'||k==='fire'||k==='storm')?.963+.037*Math.sin(t*33+mid):1
  const ww=w*rip
  const col=gradient(c,0,0,w,0,low+'39',low+'b6',hot+'b5',low+'ad',low+'39')
  if(r.player){
    const rise=1-sat(u*5.8)
    const fade=sat((1-u)*4.7)
    const shape=ww*(1-.41*rise-.39*(1-fade))
    glow(c,w*.5,-h*.37,w*.82,low,.88)
    c.globalAlpha*=.57+.43*fade
    c.translate(w*.5,0)
    c.rotate(.062*Math.sin(t*26+x))
    c.translate(-w*.5,0)
    draw(c,k,(w-shape)/2,-h*(1-rise*.146),shape,h*(1-rise*.146),1,Math.floor(x)%2===0)
  }else{
    rect(c,0,-h,w,h,col)
    draw(c,k,(w-ww)/2,-h,ww,h,.97,Math.round(x*26)%2===0)
  }
  const flash=1-sat(u*3.24)
  if(flash>0&&!r.player){
    c.save()
    c.globalAlpha*=flash*.63
    rect(c,0,-h,w,h,gradient(c,0,0,w,0,hot+'28',hot,hot+'31'));c.restore()
  }
  if(fine){
    const wave=ease(u)*h
    glow(c,w*.5,-wave,w*.82,low,.74)
    star(c,w*.5,-wave,Math.min(w*.52,10.52)*(1-.8*u),hot,-u*1.5,.147)
    for(let j=0;j<7;j++){
      const a=mod(j*4.63+u*(j%2?.61:1.23),1),d=j%2?1:-1
      const px=w*.5+d*(.27+.163*Math.sin(t*21+j*42+mid))*w
      const py=-a*h
      if(k==='brier'){
        ellipse(c,px,py,1.9,1.04,j%2?'#ff738e':'#ffd1d7',a*6.28)
      }else if(k==='geyser'||k==='storm'){
        ln(c,px,py,px*.95,Math.max(-h,py-9),hot,.65)
      }else{
        polygon(c,[px-1.14,py,px,py-4.34,px+.97,py+1.8],hot)
      }
    }
  }
  if(r.player){c.restore();return}
  const rim='#ffa393'
  for(const edge of [.32,w-.32]){
    ln(c,edge,0,edge,-h,'#280c1fbd',1.43)
    ln(c,edge,0,edge,-h,rim,.66)
  }
  c.restore()
}
export function maelstrom(c:Ctx,r:ZoneHit,t:number,k:'storm'|'black'|'cinder',u:number,fine:boolean){
  const {x,y,w,h}=r
  const spire=k==='black'?'void':k==='storm'?'storm':'fire'
  c.save()
  clipRect(c,x,y,w,h)
  if(k==='cinder'&&y<6){c.translate(0,h);c.scale(1,-1)}
  const size=k==='storm'?75:k==='black'?65:41
  const count=Math.max(1,Math.ceil(w/size))
  const dx=w/count
  const a=k==='cinder'?.78:k==='black'?.61:.69
  for(let i=0;i<count;i++){
    const xx=x+(i-.072)*dx
    const len=h*(k!=='cinder'?.98+.09*Math.cos(3*i+t*13):.89+.24*Math.cos(5*i+t*23))
    draw(c,spire,xx,y+h-len,dx*1.145,len,a,i%2===1)
  }
  if(fine){
    for(let i=0;i<count;i++){
      const px=x+(i+.53)*dx
      const py=y+mod(i*25-t*351,h)
      star(c,px,py,3.21,'#ffd898',u*.8+i,.14)
    }
  }
  c.restore()
}
export function redLine(c:Ctx,r:ZoneHit,t:number,u:number){
  const {x,y,w,h}=r,m=y+h*.5
  c.save();clipRect(c,x,y,w,h)
  const angle=Math.sin(u*Math.PI)*.23
  for(let j=0;j<2;j++){
    const d=j?1:-1
    const c1=m+d*h*(.71-u*.39)
    c.beginPath();c.moveTo(x,c1)
    c.quadraticCurveTo(x+w*(.5+d*angle),m-d*h*.72,x+w,c1)
    c.strokeStyle='#3c0b27';c.lineWidth=2.33;c.stroke()
    c.strokeStyle='#ffdd98';c.lineWidth=.97;c.stroke()
  }
  for(let j=0;j<20;j++){
    const dx=x+mod(j*71.7+t*367,w),dy=m+Math.sin(t*23+j*4.6)*h*.48
    ellipse(c,dx,dy,2.56,1.37,j%2?'#ffd2c7':'#ff5e67',t*14+j)
  }
  c.restore()
}
