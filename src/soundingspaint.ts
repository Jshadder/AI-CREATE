import {dialBounds,dialScroll,dialSigns,type Bounds} from './sounding.ts'
import {C} from './letter.ts'
import {Inset,clipRect,gradient,ln,dot,star,ring,polygon,diamond,release,glow,type Ctx} from './draw.ts'
import {type Stage} from './ui.ts'
import type {Game} from './game.ts'
import type {Hero} from './model.ts'
import {deck} from './alley.ts'
import {W,H,TAU} from './math.ts'
import {zones,has} from './catalog.ts'
import {setting,lacquer} from './metal.ts'
import {lampOn} from './wick.ts'
import {water} from './tide.ts'
import {worldCell} from './world.ts'
import {owns} from './save.ts'

const brass='#d2a363',sea='#07152c',originX=394,originY=8
const w=76,h=30
const symbolColors=['','#ff9f80','#f8da80','#baffe3','#d5adff']

function rim(c:Ctx,ink:string){
  const edge=[4,0,72,0,76,4,76,26,72,30,4,30,0,26,0,4]
  polygon(c,edge,'#03081598','#05071b',2.52)
  polygon(c,edge,gradient(c,0,0,0,h,'#142143cc','#050d21da','#0a1733ce'),lacquer(c,0,0,w,h),.73)
  for(const x of [5,71]){
    const d=x<38?1:-1
    for(const y of [2,28]){
      const e=y===2?1:-1
      ln(c,x,y,x+9*d,y,'#a07549',.42)
      ln(c,x-3*d,y+3*e,x,y,'#ffdd91',.63)
      ln(c,x-3*d,y+3*e,x-3*d,y+6*e,'#b48355',.46)
      dot(c,x+d*9,y,.64,brass)
    }
    setting(c,x-5*d,15,1.55,ink,1.67)
  }
  for(let i=0;i<15;i++){
    const x=17+i*3
    const long=i===7||i===0||i===14
    ln(c,x,.58,x,long?2.08:1.42,long?brass:'#cdb88ba1',long?.63:.46)
    if(i%2===1)ln(c,x,h-.55,x,h-1.5,brass,.38)
  }
  diamond(c,38,0,1.96,brass,'#371d23',.71,.73)
  diamond(c,38,0,1,ink)
  for(let j=6;j<=24;j+=4.5)for(let i=7;i<71;i+=5.2)dot(c,i,j,.3,'#c9d7ec45')
}
function arrow(c:Ctx,x:number,y:number,angle:number,color:string,bold=false){
  c.save()
  c.translate(x,y);c.rotate(angle)
  polygon(c,[-1.93,-2.23,2.38,0,-1.93,2.23,-.9,0],color,'#040b1a',.65)
  if(bold){
    ln(c,-3.57,-1.49,-2,0,color,.77)
    ln(c,-3.57,1.49,-2,0,color,.77)
  }
  c.restore()
}
function survey(c:Ctx,g:Game,b:Bounds){
  const r=g.room,zone=zones[r.zone],{kx,ky,w,h}=b
  const {ports,signs,tiles,next}=dialSigns(g)
  const x=(v:number)=>v*kx,y=(v:number)=>v*ky
  const pin=g.s.pins
  c.save()
  // Only surveyed cells can contribute buildings, water, or footholds.
  c.beginPath()
  for(const tile of tiles)if(tile.lit)c.rect(x(tile.x),y(tile.y),x(W),y(H))
  c.clip()
  for(const tile of tiles)if(tile.lit){
    const a=x(tile.x),d=y(tile.y)
    c.fillStyle=tile.id===next?'#51f3ba37':zone.color+'21'
    c.fillRect(a,d,x(W),y(H))
    c.strokeStyle=zone.light+'66';c.lineWidth=.64;c.strokeRect(a,d,x(W),y(H))
  }
  for(const v of r.pools||[]){
    if(v.period||!owns(g.s,v.active))continue
    c.fillStyle='#0ac6ef73'
    c.fillRect(x(v.x),y(v.y),x(v.w),y(v.h))
    ln(c,x(v.x),y(v.y),x(v.x+v.w),y(v.y),'#8dffff',.56)
  }
  for(const s of g.list){
    if(!s.active||s.period||s.kind==='crumb'||s.style==='duet')continue
    const u=x(s.x),v=y(s.y),a=Math.max(.89,x(s.w)),d=y(s.h)
    const locked=['veil','door','glass','seal'].includes(s.kind)
    if(!s.oneWay||locked){
      c.fillStyle=locked?'#e85652c9':zone.color+'91'
      c.fillRect(u,v,a,Math.max(d,.95))
    }
    ln(c,u,v,u+a,v,locked?'#ff9a79':s.oneWay?zone.color:zone.light,s.oneWay?.87:.76)
  }
  for(const v of r.hazards){
    if(v.kind!=='thorn'&&v.kind!=='spike'&&v.kind!=='magma')continue
    const top=Math.min(h-1,y(v.y))
    const X=x(v.x),wide=x(v.w)
    ln(c,X,top,X+wide,top,'#fa748a',1.17)
    for(let a=1;a<wide;a+=2)ln(c,X+a,top,X+a,top-1.36,'#ff987e',.63)
  }
  if(g.duo){
    ln(c,0,y(deck),w,y(deck),'#ffce92',1)
    for(const [u,d] of g.duo.plan.hurdles||[])ln(c,x(u),y(deck)-.32,x(u),y(deck-d),'#fdc26f',2.24)
  }
  for(const v of r.objects){
    if(v.kind!=='star'||!owns(g.s,v.hidden)||!g.s.flags.thread)continue
    diamond(c,x(v.x),y(v.y),1.05,'#fff8b6',sea,.48)
  }
  c.restore()
  for(const v of tiles){
    const X=x(v.x),Y=y(v.y)
    if(!v.lit){
      // A short stitch stops at the paper edge instead of pointing
      // through an unvisited cell and disclosing a destination.
      for(let i=2;i<x(W)-2;i+=2.6)dot(c,X+i,Y+y(H)*.6,.34,zone.light+'6f')
      continue
    }
    const n=pin[v.id]
    if(n)diamond(c,X+x(W)-2.4,Y+2,1.57,symbolColors[n],sea,.69,1.2)
    if(v.id===g.s.bearing&&g.settings.guide)star(c,X+x(W)*.5,Y+3.9,3.54,C.mint)
  }
  for(const p of ports){
    const col=p.light?C.mint:p.open?p.known?zone.light:'#ffda7b':'#ff765c'
    const side=p.dir==='西'?-1:p.dir==='东'?1:0
    const X=x(p.x)+side*2.11,Y=y(p.y)-1.97
    if(side){
      if(p.open)arrow(c,X,Y,side<0?Math.PI:0,col,p.light)
      else ln(c,X,Y-2.1,X,Y+2.1,col,1.25)
    }else{
      const a=Math.max(2.2,Y-4.18)
      if(p.dir==='舟'||p.dir==='钟'){
        polygon(c,[X-2.47,a,X+2.49,a,X+1.18,a+1.5,X-1.18,a+1.5],col,sea,.43)
        polygon(c,[X,a-2.06,X,a,X-2,a],col)
      }else{
        const down=p.dir==='下',d=down?-1:1
        const v=down?Math.min(h-2,Y+3):a
        ln(c,X,v+3*d,X,Y,brass,.58)
        if(p.open)arrow(c,X,v,-Math.PI*.5*d,col,p.light)
        else diamond(c,X,v,1.6,col,sea,.58,1.18)
      }
    }
  }
  for(const o of signs){
    const X=x(o.x),Y=y(o.y)-(o.kind==='rest'||o.kind==='save'?8.38:4.89)
    const fill=o.kind==='rest'?o.on?C.mint:'#b7caee':o.kind==='treasure'||o.kind==='shop'?'#ffbd61':C.white
    if(o.kind==='shop')polygon(c,[X,Y-2.2,X-2.18,Y+1.69,X+2.18,Y+1.69],fill,sea,.6)
    else if(o.kind==='treasure'){
      c.fillStyle=fill;c.fillRect(X-1.57,Y-1.23,3.14,2.46)
      ln(c,X-1.57,Y,X+1.57,Y,sea,.52)
    }else{
      ln(c,X,Y+1.83,X,Y+5.6,fill,.57)
      if(o.light)ring(c,X,Y,3.25,C.mint,.75)
      diamond(c,X,Y,1.86,fill,sea,.65,1.37)
      dot(c,X,Y,.74,sea)
    }
  }
}

function active(c:Ctx,g:Game,b:Bounds,t:number,light:boolean){
  const {kx,ky}=b
  for(const s of g.list){
    if(!s.active||!s.period&&s.kind!=='crumb')continue
    if(!g.s.map[worldCell(g.room,s.x+s.w*.5,s.y)])continue
    ln(c,s.x*kx,s.y*ky,(s.x+s.w)*kx,s.y*ky,s.period?C.mint:C.amber,1.02)
  }
  for(const q of g.room.pools||[]){
    if(!q.period)continue
    const v=water(q,g.s,g.time)
    if(!v||!g.s.map[worldCell(g.room,v.x+v.w*.5,v.y)])continue
    ln(c,v.x*kx,v.y*ky,(v.x+v.w)*kx,v.y*ky,'#8dffff',.82)
  }
  if(g.s.flags.wick){
    for(const v of g.room.objects){
      if(v.kind!=='votive'||!g.s.map[worldCell(g.room,v.x,v.y)]||!lampOn(g,v))continue
      const x=kx*v.x,y=ky*v.y
      diamond(c,x,y,1.06,'#ffb551',sea,.49,1.39)
      dot(c,x,y-.39,.36,'#fffbb3')
    }
  }
  const d=g.duo
  if(d){
    for(const v of d.bars){
      const y=ky*(v.onTop?deck:222),x=kx*v.gate
      const Y=ky*(v.onTop?222:deck)
      if(v.wall.active)ln(c,x,Y-6.14,x,Y,'#ff8175',1.4)
      ln(c,kx*v.at-1.6,y,kx*v.at+1.6,y,v.plate||v.pinned?C.mint:C.amber,1.39)
    }
    for(const onTop of [true,false]){
      const target=onTop?d.plan.top:d.plan.bottom
      if(!target)continue
      const activated=onTop?d.upper:d.lower
      ring(c,target[0]*kx,target[1]*ky,1.39,activated?C.mint:C.amber,.79)
    }
  }
  function actor(a:Hero,selected:boolean,col:string){
    const X=a.x*kx,Y=(a.y-a.h*.43)*ky-1.03
    const u=light?.33:.5+.5*Math.sin(t*6)
    if(selected&&!light)glow(c,X,Y,5,col,.62)
    dot(c,X,Y,2.08,'#070819')
    dot(c,X,Y,selected?1.55:1.23,col)
    if(selected){
      ring(c,X,Y,2.49+u*.81,col,.5)
      const x=X+3.66*a.face
      polygon(c,[x,Y-1.13,x+a.face*1.55,Y,x,Y+1.13],col)
    }
  }
  if(d)actor(d.fei,!!d.top,'#ffcc7b')
  actor(g.p,!d?.top,d?'#bfeaff':'#fff6ce')
}
type Plates={b:Bounds;rim:Inset;map:Inset;step:number;at:number;size:number;key:string}
const gauges=new WeakMap<Game,Plates>()
export function soundings(ui:Stage,c=ui.view,sz=ui.sz){
  const {g}=ui,r=g.room,s=ui.s
  let plate=gauges.get(g)
  if(!plate||plate.key!==r.id||plate.size!==sz){
    if(plate){release(plate.rim.image);release(plate.map.image)}
    const b=dialBounds(r)
    plate={b,rim:new Inset(w+8,h+6,sz,-4,-3),map:new Inset(w,Math.ceil(b.h+6),sz,-b.pad,-3),
      step:-1,at:-1,size:sz,key:r.id}
    gauges.set(g,plate)
  }
  const b=plate.b
  const frame=plate.rim.redraw('rim',v=>rim(v,zones[r.zone].color))
  if(plate.step!==g.version||ui.t>=plate.at){
    const key=[g.version,has(s,'chart'),s.bearing,ui.settings.guide,Object.entries(s.pins).join(','),
      r.objects.filter(o=>o.kind==='rest'||o.kind==='save').map(o=>+!!s.flags[o.id]).join(''),
      g.list.map(a=>+a.active).join('')].join(':')
    plate.map.redraw(key,v=>survey(v,g,b))
    plate.step=g.version;plate.at=ui.t+.146
  }
  c.save()
  c.translate(originX,originY)
  c.drawImage(frame,-4,-3,w+8,h+6)
  const scroll=dialScroll(b,g.p)
  const y=4-Math.round(scroll*sz)/sz
  c.save()
  clipRect(c,1,2.31,w-2,25.38)
  c.drawImage(plate.map.image!,0,y-3,w,Math.ceil(b.h+6))
  c.translate(b.pad,y)
  active(c,g,b,ui.t,ui.settings.light)
  c.restore()
  const barX=b.pad+b.w+7
  if(b.h>22.1){
    ln(c,barX,4,barX,26,'#55647a',.68)
    const start=4+22*scroll/b.h
    ln(c,barX,start,barX,start+22*22/b.h,brass,1)
    if(scroll>1)arrow(c,barX,4,-TAU/4,brass)
    if(scroll<b.h-23)arrow(c,barX,26,TAU/4,brass)
  }
  c.restore()
  if(c===ui.view)ui.hit(originX-2,originY-2,w+4,h+4,()=>ui.bringMap())
}
