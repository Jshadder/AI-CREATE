import {names} from './names.ts'
import type { Ctx } from './draw.ts'
import { airAndSilk,footlights } from './loompaint.ts'
import { canvas, snap, plate, detail, R, rect, clipRect, stroke, ln, line, dot, ellipse, ring, polygon, diamond, star, gradient, radial, glow, sprite, tile, images, darken,icon,iconSprite } from './draw.ts'
import type { Room, Surface, Zone, Hazard, Platform, ObjectDef } from './model.ts'
import { W,H,TAU,clamp,rnd,seed,mod,tint,lerp,sat,sign } from './math.ts'
import { zones, entry } from './catalog.ts'
import { ground } from './world.ts'
import { pal,planking } from './terrain.ts'
import type {RoomArt as Art} from './prepare.ts'
export {warmRoom} from './prepare.ts'
import type { Game } from './game.ts'
import { owns } from './save.ts'
import { hazardAt, hull } from './physics.ts'
import { hookTarget } from './player.ts'

const rng=rnd(1747)
const motes=Array.from({length:119},(_,i)=>({
  x:rng()*W,y:rng()*H,phase:rng()*TAU,speed:14+47*rng(),size:1.1+rng()*2.4,n:i
}))
let vignette:HTMLCanvasElement
function paintVignette(c:Ctx,alpha=1) {
  if(!vignette){
    const d=plate(W,H)
    d.save();d.translate(W*.5,H*.46);d.scale(W/H*1.1,1.05)
    const f=d.createRadialGradient(0,0,45,0,0,201)
    f.addColorStop(0,'#04051b00');f.addColorStop(.5,'#04051b08');f.addColorStop(.8,'#06071838');f.addColorStop(1,'#03041198')
    rect(d,-W,-H,W*2,H*2,f);d.restore()
    rect(d,0,0,W,43,gradient(d,0,0,0,43,'#02061c63','#02061c00'))
    rect(d,0,H-39,W,39,gradient(d,0,H-39,0,H,'#01041400','#01041678'))
    vignette=d.canvas
  }
  const old=c.globalAlpha;c.globalAlpha=old*sat(alpha);c.drawImage(vignette,0,0,W,H);c.globalAlpha=old
}
// Bake the filtered downsample and darkness at authored zoom. Camera scrolling
// then moves one native-size image instead of resampling a painting per frame.
const murals=new Map<string,{picture:HTMLCanvasElement;shade:number;source:CanvasImageSource;dim:boolean}>()
// Preserve the opaque screen on still camera frames. Animated lamps,
// motes and silhouettes are drawn onto the foreground surface.
const retained=new WeakMap<Ctx,{img:HTMLCanvasElement;x:number;y:number}>()
export function backdropLayer(c:Ctx,r:Room,g:Game,t:number,cx:number,cy:number,still?:Art,opaque?:Ctx){
  const rear=opaque||c
  if(!opaque)retained.delete(c)
  const vista=r.id==='quayside'&&g.s.flags.safeHarbor?'quietferry':r.vista||r.zone
  const a=images[vista]||images[r.zone],rng=rnd(seed(r.id))
  const long=r.w>W||r.h>H
  const boss=!!r.boss
  const factor=r.id==='breakwater'?1.092:boss?1.015:long?1.162+rng()*.057:1.075
  const scaleX=r.id==='breakwater'?.975:r.id==='atrium'?.5:.28+rng()*.46
  const width=R(W*factor),height=R(H*factor)
  const px=snap((W-width)*(r.w>W?cx/(r.w-W)*.89+.05:scaleX))
  const py=snap((H-height)*(r.h>H?cy/(r.h-H):.225+rng()*.48))
  if(a){
    const flip=r.id!=='breakwater'&&r.id!=='atrium'&&!boss&&rng()<.405
    const light=r.id==='breakwater'?.11:r.zone==='garden'?.26:r.zone==='tower'?.28:r.zone==='foundry'?.19:r.zone==='nave'?.19:.18
    const shade=clamp(light+(r.dark||0)+(1-g.settings.brightness)*.57,.01,.62)
    // A single opaque blit performs the mural, tint, edge shading and
    // (in a fixed arena) the entire static stage. Add enough bleed for
    // landing recoil so a camera kick cannot expose stale pixels.
    const gutter=8,dim=g.settings.light
    let base=murals.get(r.id)
    const w=still?W+gutter*2:width,h=still?H+gutter*2:height
    const density=rear.canvas.width/W
    if(!base||base.shade!==shade||a!==base.source||dim!==base.dim||base.picture.width!==Math.ceil(w*density)){
      const d=plate(w,h,false,density)
      if(still){
        rect(d,0,0,w,h,pal[r.zone].void)
        d.translate(gutter,gutter)
      }
      d.save()
      d.imageSmoothingEnabled=true;d.imageSmoothingQuality='medium'
      if(flip){d.translate(still?W:width,0);d.scale(-1,1)}
      d.drawImage(a,still?px:0,still?py:0,width,height)
      d.restore()
      const ww=still?W:width,hh=still?H:height
      rect(d,-gutter,-gutter,w+2*gutter,h+2*gutter,'rgba(5,8,28,'+shade+')')
      rect(d,0,0,ww,hh,gradient(d,0,hh*.22,0,hh,'#07102500','#09102706','#080a1c61','#040612a1'))
      if(still){
        d.imageSmoothingEnabled=density<3
        d.drawImage(still.middle,0,0,W,H)
        d.imageSmoothingEnabled=false
        if(dim)emitters(d,r,still,0,0,0,true)
      }
      d.save()
      d.scale(ww/W,hh/H)
      paintVignette(d,r.zone==='deep'?1:.86)
      d.restore()
      base={picture:d.canvas,shade,source:a,dim}
      if(murals.size>=5)murals.delete(murals.keys().next().value!)
      murals.set(r.id,base)
    }
    const x=still?-gutter-cx:flip?W-width-px:px,y=still?-gutter-cy:py
    const prior=opaque?retained.get(opaque):undefined
    if(!prior||prior.img!==base.picture||x!==prior.x||y!==prior.y){
      if(x>0||y>0||x+w<W||y+h<H)rect(rear,0,0,W,H,pal[r.zone].void)
      rear.drawImage(base.picture,x,y,w,h)
      if(opaque)retained.set(opaque,{img:base.picture,x,y})
    }
  }else{
    retained.delete(rear)
    rect(rear,0,0,W,H,pal[r.zone].void)
  }
  if(g.settings.light)return
  if(r.zone==='quay'){
    if(r.id==='breakwater'||r.id==='customs'){
      const horizon=height*.735+py, moonX=width*.35+px
      c.save();c.globalCompositeOperation='lighter'
      if(still)clipRect(c,0,0,W,ground(r)-cy)
      glow(c,moonX,height*.256+py,71,'#a1cbff',.28+.038*Math.sin(t*.75))
      for(const pt of motes){
        const y=horizon+(pt.y*.266+t*.45)%69,x=moonX+(pt.x-240)*(.05+(y-horizon)*.0024)
        c.globalAlpha=Math.max(0,Math.sin(t*2.4+pt.phase))*.42
        rect(c,x+Math.cos(t+pt.phase)*3,y,pt.size*2,.83,'#d8f3ff')
      }
      c.restore()
    }
    if((t%24)<7.7){
      const x=(t%24)*80-92
      for(let i=0;i<7;i++){
        const xx=x-i*10,yy=65+Math.sin(i*.87)*5+i*2+Math.cos(t*1.1)*4
        const s=Math.sin(t*12+i*2.74)>0?-1:1
        line(c,xx-3,yy+2*s,xx,yy,'#1a2548');line(c,xx,yy,xx+2,yy+s,'#1a2548')
      }
    }
  }
  if(r.zone==='reef' ||r.zone==='nave'){
    c.save();c.globalCompositeOperation='lighter'
    const tint=r.zone==='nave'?'#95ffe0':'#77e7ff'
    for(let i=0;i<4;i++){
      const x=94+i*135+Math.sin(t*.13+i)*32-cx*.06
      const dx=r.zone==='nave'?-111:-45
      const q=gradient(c,x,0,x,H,tint+'18',tint+'04',tint+'00')
      polygon(c,[x,0,x+12+i*6,0,x+dx+60,H,x+dx-7,H],q)
    }
    c.restore()
  }
  if(r.zone==='deep'){
    glow(c,W/2,H*.375,104,'#ff91ac',.1+.09*Math.sin(t*.86))
  }
  footlights(c,r,t,cx,cy)
}
export function weather(c:Ctx,r:Room,g:Game,t:number,cx:number,cy:number,near=false){
  const zone=r.zone, fx=g.settings.particles*(g.settings.light?(near?0:.18):1)
  if(fx<=0)return
  c.save()
  const n=R((near?16:zone==='quay'?91:zone==='garden'?41:53)*fx)
  const sp=near?1.13:.54
  const d=near?1.15:.69
  for(let j=0;j<n;j++){
    const p=motes[j+(near?92:0)],v=p.speed*factors(zone),a=p.phase,f=1+Math.sin(t*1.53+a)
    const flow=(zone==='quay'||zone==='tower'?-.43:zone==='reef'?.13:.31)*v
    const x=mod(p.x+flow*t*sp-cx*d+Math.cos(t+a)*4,W+12)-6
    const y=mod(p.y+t*v*sp-cy*d+Math.sin(t*1.1+a*2)*7,H+17)-8
    c.globalAlpha=(near?.39:.21)+f*.15
    if(zone==='garden'||zone==='deep'&&j%5===0){
      const size=p.size*(near?1:.56)
      c.globalAlpha=near?.78:.64
      ellipse(c,x,y,size,size*(.3+.33*f),zone==='garden'?(j%3===0?'#ffe5c7':'#ff90a2'):'#e34365',Math.sin(t*3.6+a)*1.5)
      if(near)rect(c,x-1,y,1,1,'#fff4e9')
    }else if(zone==='reef'){
      if(j%4===0)ring(c,R(x),R(y),p.size*sp,'#96ecff',.58)
      rect(c,x,y,1,1,'#c1ecff')
    }else if(zone==='quay'){
      c.globalAlpha=(near?.22:.12)+f*.043
      line(c,x,y,x-1-p.size*.51*sp,y+p.size*3.85*sp,'#a6c8ee')
    }else if(zone==='library'&&j%4===0){
      polygon(c,[x-2,y,x+2,y-1,x+1,y+1+Math.sin(a+t)*2,x-2,y+1],'#e8cdb0')
    }else if(zone==='foundry'){
      if(j%7===0&&near)glow(c,x,y,7,'#ff6b1f',.82)
      rect(c,x,y,1,p.size*sp,'#ffb157')
    }else{
      if(j%8===0&&near)star(c,x,y,p.size*f,'#fae4b5',t)
      else rect(c,x,y,j%3===0&&near?2:1,1,zone==='deep'?'#e7eaff':'#ffe3ac')
    }
  }
  c.restore()
}
function factors(z:Zone){
  if(z==='quay')return 6.2
  if(z==='garden')return .84
  if(z==='reef')return -.68
  if(z==='foundry')return -1.88
  if(z==='nave'||z==='tower')return -.52
  return .48
}
function flame(c:Ctx,x:number,y:number,t:number,col:string,s=1){
  const a=Math.sin(t*8.17+x*.45)*s,b=Math.sin(t*12+y)*s
  glow(c,x,y,24*s,col,.35+.086*b)
  polygon(c,[x-2*s,y+1,x-3*s,y-3,x+a,y-5*s,x+b*1.94,y-11*s-a,x+3*s,y-2,x+2*s,y],col)
  ellipse(c,x,y-2*s,1.34*s,2.9*s,'#fff9c3',a*.31)
}
function wheel(c:Ctx,x:number,y:number,size:number,angle:number,alpha=.61) {
  c.save();c.translate(R(x),R(y));c.rotate(angle);c.globalAlpha*=alpha
  tile(c,'objects10',-size*.5,-size*.5,size,size)
  c.restore()
}
// Keep parallax, changing platforms, wind, water and hazards at full rate.
const silhouettes=new WeakMap<Art,HTMLCanvasElement>()
export function structure(c:Ctx,r:Room,a:Art,t:number,cx:number,cy:number,light=false,fixed=false){
  if(fixed){
    if(!light)emitters(c,r,a,t,cx,cy,false)
    return
  }
  if(light){
    let frame=silhouettes.get(a)
    if(!frame){
      const baked=canvas(r.w,r.h)
      paintStructure(baked,r,a,0,0,0,true)
      frame=baked.canvas
      silhouettes.set(a,frame)
    }
    c.drawImage(frame,0,0)
  }else paintStructure(c,r,a,t,cx,cy,false)
}
function paintStructure(c:Ctx,r:Room,a:Art,t:number,cx:number,cy:number,all:boolean){
  c.drawImage(a.middle,0,0,r.w,r.h)
  emitters(c,r,a,t,cx,cy,all)
}
function emitters(c:Ctx,r:Room,a:Art,t:number,cx:number,cy:number,all:boolean){
  for(const l of a.lights){
    const {kind,x,y,phase,size}=l
    if(!all&&(x+size<cx||x-size>cx+W||y+size<cy||y-size>cy+H))continue
    const f=.58+.065*Math.sin(t*8.6+phase)+.038*Math.cos(t*21.119+phase)
    if(kind==='gear'){
      wheel(c,x,y,size,t*(x%2===0?.17:-.19)+phase,.58)
      continue
    }
    const col=kind==='fire'?'#ff6521':'#ffad44'
    c.save();c.globalCompositeOperation='lighter'
    glow(c,x,y,size,col,f*.72)
    if(kind==='lantern'||kind==='fire')glow(c,x,y,size*.39,'#ffeab4',f*.81)
    else for(let i=-2;i<=2;i++)flame(c,x+i*4,y+Math.abs(i)*2,t+i*2,'#ffbb57',.49)
    c.restore()
  }
  if(r.scheme==='spire'||r.h>H){
    for(let yy=H;yy<r.h;yy+=H){
      rect(c,0,yy-15,r.w,38,gradient(c,0,yy-15,0,yy+23,'#0b0a1c00','#0c102742','#0b0b2200'))
    }
  }
}
export function doors(c:Ctx,g:Game,t:number,cx:number,cy:number){
  const r=g.room,p=pal[r.zone]
  const sealed=g.boss!=null
  for(const e of r.exits){
    if(e.side!=='left'&&e.side!=='right')continue
    const d=e.side==='right'?-1:1,x=e.x,y=e.y
    if(x<cx-32||x>cx+W+32||y<cy||y>cy+H+99)continue
    const close=sealed||!owns(g.s,e.key)
    c.save();c.translate(x,y);c.scale(d,1)
    rect(c,0,-132,28,132,gradient(c,0,0,28,0,'#050717c6','#040b1d00'))
    if(r.h>H||close||['nave','library','foundry','tower'].includes(r.zone)){
      // The column sits to the outside of the opening, leaving the
      // player, access arrow and floor line visible from either side.
      detail(c,'jamb',-9,-109,48,109,.86)
      if(close){
        detail(c,'grate',-5,-82,25,82)
        const pulse=1+Math.sin(t*3.45)*.09
        glow(c,9,-40,21,'#f7472e',.65*pulse)
        detail(c,'lion',0,-47,18,13)
        star(c,10,-40,1.36*pulse,'#fffbb8')
      }
    }
    if(!close){
      const next=zones[worldZone(e.to)].light
      const ax=7+R(1.6*Math.sin(t*3.1))
      c.globalAlpha=.51+.25*Math.sin(t*3.1)
      glow(c,ax,-32,19,next,.43)
      for(let o=0;o<2;o++){
        line(c,ax+o*5+3,-36,ax+o*5,-32,next);line(c,ax+o*5,-32,ax+o*5+3,-28,next)
      }
    }
    c.restore()
  }
}
import {world} from './world.ts'
function worldZone(id:string){return world[id].zone}

import {workshopProp} from './schoolpaint.ts'
import {carpGate,porcelain} from './glazepaint.ts'
export function liveSurfaces(c:Ctx,g:Game,t:number,cx:number,cy:number) {
  const p=pal[g.room.zone]
  for(const s of g.list){
    const {x,y,w,h}=s
    if(x+w<cx||x>cx+W||y+h+38<cy||y>cy+H)continue
    if(!s.active) {
      if(s.kind==='bridge'&&Math.sin(t*4)<0){
        for(let i=3;i<w;i+=8)rect(c,x+i,y,2,1,'#99dbff83')
      }
      continue
    }
    if(s.kind==='lift'||s.kind==='crumb'||s.kind==='bridge'){
      const weak=s.kind==='crumb',light=s.kind==='bridge'
      const col=light?'#b7e8ff':weak?'#f5bad5':'#ffcf77'
      const k=weak&&s.pressed>0?R(Math.sin(t*53)):0
      c.save();c.translate(R(x),R(y+k))
      if(light)c.globalAlpha=.79+.2*Math.sin(t*9)
      if(s.kind==='lift'){
        planking(c,'lift',0,0,w)
        glow(c,w*.5,6,9,'#ffac32',.48+.11*Math.sin(t*6))
        star(c,w*.5,6,2.78,'#ffffb8',t*.7)
      }else{
        polygon(c,[0,0,w,0,w-7,9,w*.63,9,w*.5,14,w*.36,9,7,9],p.edge,p.ink,1)
        rect(c,0,0,w,2,col);rect(c,3,2,w-6,3,p.stone);rect(c,6,5,w-12,1,p.chip)
        for(let j=6;j<w-4;j+=12){
          if(weak)line(c,j,0,j-3,7,p.edge)
          else diamond(c,j,4,2,col)
        }
      }
      if(weak&&s.pressed>0||light){
        for(let j=0;j<8;j++)rect(c,mod(t*13+j*33,w),5+mod(t*45+j*3,22),1,2,col)
      }
      c.restore()
    }
    if(s.kind==='glass'){
      rect(c,x,y,w,h,p.ink);rect(c,x,y,w,2,'#ffd67b');rect(c,x,y+2,w,h-4,p.stone)
      for(let j=0;j<w-12;j+=23){
        const a=x+j+8
        line(c,a-3,y,a+2,y+5,'#ffd676');line(c,a+2,y+5,a-2,y+11,'#f5bd64')
        line(c,a-2,y+11,a+3,y+16,'#ffb846');line(c,a,y+9,a+9,y+6,'#bb713e')
      }
      glow(c,x+w*.5,y+h*.5,25,'#ffba4b',.64)
      diamond(c,x+w*.5,y+7,10,p.ink,'#ffd77b',1)
      for(let j=0;j<2;j++){line(c,x+w*.5-4,y+3+j*4,x+w*.5,y+7+j*4,'#ffce69');line(c,x+w*.5,y+7+j*4,x+w*.5+4,y+3+j*4,'#ffce69')}
    }
    if(s.kind==='veil'){
      c.save();clipRect(c,x-16,y,w+32,h)
      rect(c,x,y,w,h,gradient(c,x,0,x+w,0,'#ed2b6980','#6c1435ce','#f2275c87'))
      for(let j=0;j<5;j++){
        let prev=x+8
        const v=TAU*j/5
        for(let i=0;i<=h;i+=3){
          const xx=x+8+Math.cos(v+t*4+i*.07)*6+Math.sin(t*1.6+i*.036)*3
          line(c,prev,y+i-3,xx,y+i,j===0?'#ffe7d4':j===1?'#ff9e74':'#ff4b74')
          prev=xx
        }
      }
      for(let i=0;i<h;i+=30)glow(c,x+8,y+i,34,'#ff2851',.43)
      for(let j=0;j<19;j++){
        const yy=y+h-mod(t*47+j*49,h)
        const xx=x+8+Math.sin(yy*.114+j)*16
        rect(c,xx,yy,1,3,'#ff9a9a')
      }
      for(const yy of [y+h-37,y+65]){
        diamond(c,x+8,yy,10,'#39192f','#ffac88',1,1.37)
        for(let n=0;n<2;n++){
          const xx=x+5+n*4
          line(c,xx,yy-4,xx+3,yy,'#ffbb9d');line(c,xx,yy+4,xx+3,yy,'#ffbb9d')
        }
      }
      c.restore()
    }
    if(s.breakable==='ram'){carpGate(c,s,t);continue}
    if(s.kind==='door'||s.kind==='seal'||s.kind==='wall'){
      const col=s.kind==='seal'?'#e1e6fb':s.kind==='wall'?p.chip:'#ffc974'
      if(w>h){
        rect(c,x,y,w,h,p.ink)
        for(let j=0;j<w;j+=20){
          rect(c,x+j,y+1,19,h-4,p.stone);tile(c,'objects10',x+j,y+3,16,16)
        }
        rect(c,x,y+h-3,w,2,col)
      }else{
        rect(c,x,y,w,h,p.ink)
        if(s.kind==='wall'){
          for(let i=0;i<h;i+=11){
            rect(c,x+1,y+i,w-2,10,p.shade);rect(c,x+2,y+i,w-3,1,p.chip)
            rect(c,x+3+(i%2)*9,y+i,1,10,p.ink)
          }
          line(c,x+w*.35,y+h-56,x+w*.6,y+h-38,p.rim);line(c,x+w*.6,y+h-38,x+w*.4,y+h-24,p.rim)
          line(c,x+w*.4,y+h-24,x+w*.65,y+h-16,p.rim)
          if(Math.sin(t*2.2)>.8)star(c,x+w*.4,y+h-24,3,'#ffecca')
        }else{
          for(let i=2;i<w;i+=5){
            rect(c,x+i,y,3,h,p.stone);rect(c,x+i,y,1,h,i%2?p.metal:col)
          }
          for(let i=10;i<h;i+=28){
            rect(c,x-2,y+i,w+4,7,p.ink);rect(c,x-1,y+i+1,w+2,1,col)
            rect(c,x-1,y+i+3,w+2,2,p.metal);diamond(c,x+w*.5,y+i+3,3,col,p.ink)
          }
          diamond(c,x+w/2,y+h-44,14,p.edge,col,1,1.4)
          if(s.kind==='seal')icon(c,'chime',x+w*.5,y+h-44,19)
          else icon(c,13,x+w*.5,y+h-44,16)
          glow(c,x+w*.5,y+h-44,24,col,.42)
        }
      }
    }
  }
}
export function hazards(c:Ctx,g:Game,t:number,cx:number,cy:number){
  const p=pal[g.room.zone]
  for(const h of g.room.hazards){
    const a=hazardAt(h,g.time)
    const x=R(a.x),y=R(a.y),w=h.w,b=h.h
    if(x+w<cx-15||x>cx+W+15||y+b<cy-9||y>cy+H+20)continue
    if(h.kind==='spike'||h.kind==='thorn'){
      const large=b>20,hh=Math.min(b,large?22:15),yy=y+b-hh
      if(h.kind==='spike'){
        const n=Math.max(1,R(w/34))
        for(let j=0;j<n;j++){
          const l=R(j*w/n),width=R((j+1)*w/n)-l
          detail(c,'spike',x+l,yy,width,hh)
          for(let i=0;i<5;i++){
            const tip=x+l+width*(.154+.176*i)
            ln(c,tip,yy+.39,tip-.92,yy+5.82,'#ff735b',.58)
            dot(c,tip,yy+.19,.51,'#ffe6b9')
          }
        }
      }else{
        rect(c,x,yy+hh-3,w,3,p.edge)
        for(let j=0;j<w-4;j+=7){
          const d=(j/7)%2===1?3:0
          polygon(c,[x+j,yy+hh,x+j+3,yy+d,x+j+7,yy+hh],'#933656','#221229',.86)
          line(c,x+j+1,yy+hh-3,x+j+3,yy+d,'#ff8192')
          line(c,x+j+3,yy+d,x+j+3,yy+d+3,'#ffdab3')
        }
      }
      if(large)for(let j=0;j<w-18;j+=22)glow(c,x+j,y+b-7,21,'#eb466b',.32)
    }else if(h.kind==='magma'||h.kind==='tide'){
      const fire=h.kind==='magma',color=fire?'#ff8125':g.room.zone==='deep'?'#f74e73':'#579aff'
      rect(c,x,y,w,b,gradient(c,0,y,0,y+Math.max(8,b),fire?'#f75421':p.chip,fire?'#98203a':p.stone,fire?'#600d21':p.void))
      for(let i=0;i<w;i+=4){
        const dy=R(Math.sin(t*3+i*.08)+Math.cos(i*.14+t*.6))
        rect(c,x+i,y+dy,4,1,fire?'#ffe09a':p.top)
        rect(c,x+i,y+1+dy,4,2,color)
        if(i%8===0)rect(c,x+i,y+7+dy*3,4,1,fire?'#ff6a21':p.rim)
      }
      for(let j=x+11;j<x+w;j+=37)glow(c,j,y+3,36,color,fire?.6:.22)
    }else if(h.kind==='saw'||h.kind==='gear'||h.kind==='pendulum'){
      const X=x+w*.5,Y=y+b*.5
      const anchorX=h.x+h.w/2,anchorY=h.y+h.h/2
      if(h.kind==='pendulum'){
        ln(c,anchorX,-12,X,Y,p.ink,4);ln(c,anchorX,-12,X,Y,p.trim,1.25)
      }else if(h.dx||h.dy){
        ln(c,anchorX,anchorY,anchorX+h.dx,anchorY+h.dy,p.edge,3)
        ln(c,anchorX,anchorY,anchorX+h.dx,anchorY+h.dy,p.metal,1)
      }
      glow(c,X,Y,w*.88,'#ff5349',.49)
      c.save();c.translate(X,Y);c.rotate(t*2.73)
      detail(c,'blade',-w*.525,-w*.525,w*1.05,w*1.05)
      ring(c,0,0,w*.424,'#ff9376',.7,.16,2.13)
      dot(c,0,0,w*.064,'#ff6946')
      dot(c,0,-w*.016,w*.026,'#ffe4a8')
      c.restore()
    }else if(h.kind==='steam'||h.kind==='ray'){
      const fire=h.kind==='steam',col=fire?'#ff9d53':'#ff5f88'
      rect(c,x-2,y+b-4,w+4,5,p.edge);rect(c,x-1,y+b-4,w+2,1,p.rim)
      for(let j=2;j<w;j+=4)rect(c,x+j,y+b-4,2,3,p.ink)
      if(a.warn||a.on){
        const q=x+w*.5
        glow(c,q,y+b-6,30,col,.75)
        if(a.warn){
          for(let j=0;j<b;j+=7)rect(c,q,y+j,1,3,'#ffb881b3')
          for(let j=0;j<6;j++)rect(c,x+mod(j*17.65,w),y+b-mod(t*72+j*8.47,25),2,4,col)
          diamond(c,q,y+b-20,3,col)
        }else{
          rect(c,x,y,w,b,gradient(c,x,0,x+w,0,col+'29',col+'b6',fire?'#ffefbdd4':'#fffde4',col+'a8',col+'2c'))
          for(let j=0;j<(fire?12:3);j++){
            const y0=y+b-mod(j*33+t*368,b)
            if(fire)ellipse(c,x+mod(j*18.257,w),y0,6,11,'#ffe4ca7b')
            else rect(c,q-1,y,2,b,'#fffeda')
          }
          for(let j=y;j<y+b;j+=34)glow(c,q,j,35,col,.42)
        }
      }else if(fire)glow(c,x+w*.5,y+b,15,col,.25)
    }
  }
}


// An empty setting for each person. Light follows the arc of the ropes
// from left to right when the keeper puts all six names back.
function votives(c:Ctx,g:Game,t:number){
  const f=g.s.flags
  const bow=(x:number)=>47+43*Math.sin((x-54)*Math.PI/353)
  if(!g.s.names&&!f.metLight&&!f.restored)return
  for(let x=54;x<=407;x+=5){
    const y=bow(x)
    line(c,x,y+1,x+5,bow(x+5)+1,'#0b081b')
    line(c,x,y,x+5,bow(x+5),'#8f6639')
    rect(c,x+1,y-1,1,1,'#db9e57')
  }
  for(let i=0;i<6;i++){
    const slot=names[i],x=103+51*i,y=bow(x)
    const age=t-g.relitAt-.18-i*.31
    const found=!!f[slot.key],lit=f.restored&&age>0
    const flash=lit?sat(1-age/.85):0
    const h=17+5*(i%2)
    const col=lit?slot.color:found?'#ffc675':'#71584a'
    const w=.07*Math.sin(t*1.7+i*.35)+flash*Math.sin(age*13)*.25
    c.save();c.translate(x,y);c.rotate(w)
    for(let j=0;j<h;j+=3){
      rect(c,0,j,1,3,'#170b1d')
      rect(c,0,j,1,1,'#cd9652')
    }
    c.translate(0,h)
    diamond(c,0,-9,2.6,'#42323a',col,1)
    if(!found&&!lit){
      ring(c,0,-3.4,3,'#bc8552',.78)
      c.restore();continue
    }
    const hot=.57+.12*Math.cos(4*t+i*1.17)
    if(lit)glow(c,0,0,43+27*flash,col,hot+.25)
    polygon(c,[-6,-5,0,-11,6,-5,5,6,0,11,-5,6],'#100f23','#e09d48',1)
    polygon(c,[-4,-6,0,-9,4,-6,0,-5],'#bf752a')
    rect(c,-4,-4,8,10,lit?col:'#80412f')
    rect(c,-2,-4,4,10,lit?'#fff5d7':'#edb756')
    rect(c,0,-1,1,4,lit?'#fffce7':'#854526')
    for(const j of [-6,6]){
      rect(c,-7,j-1,14,2,'#733a22');rect(c,-6,j-1,12,1,'#facc74')
    }
    line(c,0,11,0,17,'#ffc85a')
    diamond(c,0,16,1.7,col,undefined,1,1.83)
    if(lit){
      glow(c,0,0,15,col,.72)
      rect(c,1+Math.sin(t*3)*2,-9-mod(t*11+i*7,19),1,2,'#ffeaae')
      star(c,4,-3,2.3+hot+flash*12,'#fffae5',t*.8)
      if(flash>0)ring(c,0,0,7+22*(1-flash),col+'a9',.8)
    }
    c.restore()
  }
}
export function objects(c:Ctx,g:Game,t:number,cx:number,cy:number){
  if(g.room.id==='lantern')votives(c,g,t)
  const p=pal[g.room.zone],s=g.s,h=g.p,hook=hookTarget(g,g.fLast.axis,h.aimY>0)
  for(const o of g.room.objects){
    if(!g.visible(o)||o.x<cx-94||o.x>cx+W+94||o.y<cy-24||o.y>cy+H+(o.kind==='breeze'?(o.amount||120)+40:124))continue
    const {kind,x,y,id}=o
    const wave=Math.sin(t*3.11+x)
    const a=g.castLights[id]||0
    if(kind==='drill'||kind==='gong'){workshopProp(c,g,o,t);continue}
    if(kind==='glaze'){porcelain(c,x,y,t,o.style==='font');continue}
    if(kind==='plate'||kind==='breeze'||kind==='envelope'){airAndSilk(c,g,o,t);continue}
    if(kind==='lamp'){
      const d=wave*.69
      const hot=.64+.079*Math.cos(t*11+x)
      glow(c,x,y,28,'#ff9c3a',.61)
      sprite(c,'objects2',x+d*.51,y+11,1,.91)
      glow(c,x,y,11,'#ffbc38',hot)
      ellipse(c,x+d*.42,y+.49,1.04,2.83+wave*.61,'#fff7bb',wave*.12)
      star(c,x-.82,y-3,1+.46*wave,'#fffbcd')
      rect(c,x+2,y-7-mod(t*13+x,17),1,1,'#ffe5a6')
    }
    if(kind==='portal'){
      if(o.style==='boat'){
        sprite(c,'harbor4',x,y,1,.85)
        glow(c,x,y-25,45,'#9fe3ff',.7)
        star(c,x,y-44+wave*2,5,'#bee8ff')
      }else{
        const active=!!s.flags.keeper
        for(let i=0;i<y-127;i+=3)rect(c,x-1,i,3,2,p.trim)
        glow(c,x,y-87,119,'#ffee97',.55);sprite(c,'objects3',x,y-39+wave,1,3.12)
        ring(c,x,y-83,58+wave,'#ffdc9aa1',1)
        for(let i=0;i<12;i++)diamond(c,x+Math.cos(t*.12+i*TAU/12)*58,y-83+Math.sin(t*.12+i*TAU/12)*58,1.7,'#fff8ce')
      }
    }
    if(kind==='lever'){
      const ok=s.flags[o.value!]
      glow(c,x,y-11,18,ok?'#8effd6':'#ff7140',.5)
      sprite(c,'objects6',x,y,ok?-1:1,1)
    }
    if(kind==='lift'){
      const open=owns(s,o.require)
      const k=o.style==='stairs'?'objects9':'objects8'
      if(k==='objects8'){
        for(let j=-1;j<=1;j+=2)for(let i=0;i<y-58;i+=4)rect(c,x+17*j,i,2,3,p.metal)
      }
      sprite(c,k,x,y,1,.91,undefined,.91)
      if(!open){
        rect(c,x-17,y-23,34,6,p.edge)
        rect(c,x-16,y-22,32,1,p.metal)
        icon(c,13,x,y-21,12)
      }else{
        const d=world[o.to!].gridY>g.room.gridY?1:-1
        glow(c,x,y-29,23,'#edc885',.4)
        for(let i=0;i<2;i++){
          const yy=y-31+8*i+wave*2
          line(c,x-5,yy,x,yy+4*d,'#fff5b8');line(c,x,yy+4*d,x+5,yy,'#fff5b8')
        }
      }
    }
    if(kind==='save'||kind==='rest'){
      let lit=!!s.flags[id]||g.focus?.id===id
      const k=kind==='rest'?1.12:.7
      const yy=y-40*k,tc=lit?'#6effe6':'#ffc573'
      const rr=31*k
      ring(c,x,yy,rr,lit?'#84fbe199':'#efb9667e',.79)
      ring(c,x,yy,rr-4,lit?'#80ecd866':'#d7955344',.67)
      for(let i=0;i<16;i++){
        const a=TAU/16*i+t*.13
        diamond(c,x+Math.cos(a)*rr,yy+Math.sin(a)*rr,1+(i%4===0?1:0),tc)
      }
      glow(c,x,yy,55*k,tc,.51)
      sprite(c,lit?'objects0':'objects1',x,y,1,k)
      glow(c,x,yy,21*k,tc,lit?.77:.31)
      if(!lit)flame(c,x,yy+4,t,'#f5b759',.84)
      if(lit)rect(c,x-1,yy-5,2,9,'#f0fff3')
      for(let i=0;i<14;i++){
        const yy=y-mod(i*7.464+t*26,83)*k
        rect(c,x+Math.cos(i*1.92+t*.9)*22*k,yy,1,2,tc)
      }
      ellipse(c,x,y,23*k,2,lit?'#8cecd672':'#ffe8bc59')
    }
    if(kind==='star'){
      const target=hook===o, used=o.id===h.lastHook
      const col=target?'#a9fffc':used?'#91a7bf':'#ffd787'
      glow(c,x,y,target?27:17,col,target?.69:.43)
      c.save();c.translate(x,y);c.rotate(t*.36+o.x)
      iconSprite(c,'objects11',0,0,target?23:21,1,used?.48:1)
      c.restore()
      star(c,x,y,4+wave*.64,col,0)
      if(target){
        ring(c,x,y,15,'#89fff6ba',.89,t*.5,t*.5+2.5)
        ring(c,x,y,15,'#89fff6ba',.89,t*.5+Math.PI,t*.5+Math.PI+2.5)
        for(let n=0;n<6;n++){
          const u=mod(t*.49+n/6,1)
          rect(c,lerp(h.x,x,u),lerp(h.y-19,y,u),1,1,'#fffdcad1')
        }
      }
    }
    if(kind==='bell'){
      const lit=s.flags[o.value!]||g.pulses[o.value!]||a>0
      const color=o.style==='silver'?'#e4d8ff':'#ffd683'
      for(let i=0;i<y-14;i+=4)rect(c,x-1,i,2,3,p.metal)
      glow(c,x,y,lit?42:26,color,lit?.82:.4)
      c.save();c.translate(x,y-24);c.rotate(a*Math.sin(t*17)*.48)
      sprite(c,'objects3',0,41)
      if(o.style==='silver')sprite(c,'objects3',0,41,1,1,'#d7e5ff',lit?.31:.57)
      star(c,0,24,3.8+wave,color);c.restore()
    }
    if(kind==='sign'){
      rect(c,x-2,y-30,5,30,p.ink)
      rect(c,x-1,y-26,2,26,p.metal)
      rect(c,x-11,y-25,23,14,p.ink)
      rect(c,x-10,y-24,21,11,p.metal)
      for(let i=0;i<3;i++)rect(c,x-7,y-22+i*3,15-i*3,1,p.trim)
      diamond(c,x,y-29,2.7,p.trim,p.ink)
    }
    if(kind==='memory'){
      sprite(c,'objects7',x,y,1,.74)
      if(!s.flags[id]){
        glow(c,x,y-27,19,'#ffdfa3',.58)
        star(c,x,y-28+wave,3.7,'#fff4b7')
      }
    }
    if(kind==='npc'){
      const who=o.value!
      ellipse(c,x,y,who==='cat'?11:16,3,'#020413a4')
      const face=(x>h.x?1:-1)*(who==='stitch'||who==='post'||who==='painter'?-1:1)
      if(who==='echo')glow(c,x,y-29,46,'#94d9fd',.57)
      let motion=who
      const close=Math.abs(h.x-x)<54&&Math.abs(h.y-y)<36
      // The tailor only lifts her ribbon when a visitor approaches, and
      // the courier does not offer an invitation until both letters exist.
      if(who==='stitch'){
        const phase=mod(t,3.96)
        if(close&&(!s.flags.trace||s.flags.invitation&&!s.flags.encore))motion='stitch5'
        else if(phase<1.37||phase>1.77&&phase<2.27)motion='stitch4'
      }else if(who==='post'){
        if(close&&s.flags.inviteLetter&&s.flags.replyLetter&&!s.flags.invitation)motion='post5'
        else if(!close&&mod(t+.1,4.53)<1.51)motion='post4'
      }else if(who==='painter'){
        const phase=mod(t+.7,5.2)
        const bowl=s.flags.fragment3||s.flags.bowl
        motion=close&&bowl?'painter7':close&&!s.flags.carp?'painter5':
          phase<.73?'painter4':phase<2.8?'painter6':phase<3.6?'painter4':who
      }
      sprite(c,motion,x,y+(who==='echo'?wave*1.6:0),who==='queen'?1:face,1,undefined,who==='echo'?.82:1)
      if(who==='light')glow(c,x+face*6,y-14,17,'#ffb857',.84)
      if(who==='cat') {
        line(c,x+face*8,y-4,x+face*13,y-2+wave*2,'#231c36')
        rect(c,x-face*4,y-12,1,1,'#fe984a')
      }
      const quest=who==='light'&&s.names>=6&&!s.flags.restored||who==='diver'&&s.scales>=3&&!s.flags.whaleSong||who==='post'&&s.flags.inviteLetter&&s.flags.replyLetter&&!s.flags.invitation||who==='stitch'&&(s.flags.invitation&&!s.flags.encore||!s.flags.trace)
      if(!s.messages[o.id]||quest||who==='smith'){
        const yy=y-(who==='cat'?24:who==='child'?40:who==='queen'?94:55)+wave*1.25
        if(who==='smith')icon(c,38,x,yy,11)
        else{
          diamond(c,x,yy,3.2,'#3a2432',quest?'#90fdeb':'#ffe9b3',.83,1.42)
          dot(c,x,yy,1.3,quest?'#90fdeb':'#ffe9b3')
        }
      }
    }
    if(kind==='cache'){
      const opened=!!s.flags[o.id]
      ellipse(c,x,y,16,3,'#000311ad')
      sprite(c,opened?'objects5':'objects4',x,y,1,1)
      if(!opened){
        glow(c,x,y-11,22,'#ffbe53',.52+wave*.076)
        star(c,x+5,y-17,2.6+wave*1.51,'#fff2bc',.2)
      }
    }
    if(kind==='relic'){
      const yy=y-16+R(wave*2),col=entry(o.reward!).color
      ellipse(c,x,y,7,2,'#05041aa1')
      glow(c,x,yy,23,col,.74)
      icon(c,o.reward!,x,yy,o.reward==='coin'?12:16)
      star(c,x-5,yy-7,2.29+wave,col,t*.4)
      if(o.reward!=='coin')rect(c,x-1,y-2,3,1,col)
    }
    if(kind==='end'){
      glow(c,x,y-29,69,'#fff0d0',.61)
      sprite(c,'echo',x,y+wave,1,1)
      const a=t*.64
      ring(c,x,y-26,36+wave*3,'#fff9da9c',.9)
      for(let j=0;j<4;j++)star(c,x+Math.sin(a+j*TAU/4)*36,y-26+Math.cos(a+j*TAU/4)*36,4,'#fff2ca',a)
    }
  }
}
export function nearLayer(c:Ctx,g:Game,t:number,cx:number,cy:number){
  const r=g.room,z=r.zone
  if(r.boss||g.settings.light||!g.settings.particles)return
  // Foreground is intentionally concentrated at edges and below the walkable plane.
  const p=pal[z],a=seed(r.id)
  c.save()
  for(let i=0;i<6;i++){
    const x=R(-111+i*289+mod(a,104)-cx*1.24),y=R(r.h-cy)
    if(x< -92||x>W+90||y>H+53)continue
    if(z==='quay'){
      if(i%3===0)detail(c,'bow',x-29,y-38,92,75,.85,i%2?-1:1)
      else if(i%3===1)detail(c,'piles',x-31,y-32,112,68,.81)
      else {
        detail(c,'piles',x-49,y-33,107,63,.87)
        detail(c,'net',x-42,y-25,93,81,.82)
      }
    }else if(z==='garden'||z==='reef'){
      sprite(c,z==='reef'?'relics7':'relics5',x,y+33,i%2?1:-1,.517,'#03091b',.81)
    }else if(z==='tower'||z==='foundry'){
      c.save();c.translate(x,y+6);c.rotate(t*.141);sprite(c,'objects10',0,44,1,1.13,'#050613',.76);c.restore()
    }else{
      sprite(c,'harbor0',x,y+51,1,.564,'#030613',.9)
    }
  }
  c.restore()
}

