import type {Room,Surface,ObjectDef} from './model.ts'
import {type Ctx,tile,sprite,rect,ln,ellipse,polygon,gradient,star,glow,ring,clipRect} from './draw.ts'
import {W,H,mod,TAU,rnd,seed,sat,clamp} from './math.ts'
import type {Game} from './game.ts'

// A clear stone lip is shared by all load-bearing tiles. Walk-through
// balconies use a thinner pale top and a visible tassel at either end.
export function headlandStone(c:Ctx,r:Room,s:Surface){
  const {x,y,w,h}=s
  const metal=r.scheme==='foil'||r.scheme==='prism'
  const n=Math.max(1,Math.round(w/195))
  const tileName=metal?'sill2':r.scheme==='inn'||r.scheme==='arena'?'sill1':'sill0'
  c.save()
  clipRect(c,x,y,w,h)
  rect(c,x,y,w,h,'#0b0816')
  for(let i=0;i<n;i++){
    const left=x+Math.round(w*i/n),right=x+Math.round(w*(i+1)/n)
    tile(c,tileName,left,y,right-left,metal?32:33)
    if(h>=33)tile(c,metal?'sill1':'sill5',left,y+(metal?31:32),right-left,25)
  }
  ln(c,x,y+.39,x+w,y+.39,'#ffe6c5',.75)
  ln(c,x,y+3.48,x+w,y+3.48,'#4b1a30ab',.71)
  rect(c,x,y+4,w,h-4,gradient(c,x,y+4,x,y+47,'#250c2619','#080e295f','#03011ee6'))
  c.restore()
}
export function headlandLedge(c:Ctx,x:number,y:number,w:number){
  const n=Math.max(1,Math.round(w/127)),width=w/n
  for(let i=0;i<n;i++){
    const left=x+i*width,lavender=(x+y)%4===0
    tile(c,lavender?'sill4':'sill3',left,y,width,clamp(width*.132,11.5,18.9))
    ln(c,left+.84,y+.44,left+width-.84,y+.44,'#fff1ce',.9)
    for(const s of [left+1.68,left+width-1.68]){
      ln(c,s,y+.45,s,y+3.3,'#e98b45',1.45)
      star(c,s,y+1.06,1.28,'#fffbd5')
    }
  }
}
function balcony(c:Ctx,x:number,y:number,width:number){
  if(width<42)return
  const n=Math.max(1,Math.round(width/182))
  c.save()
  const w=width/n
  for(let i=0;i<n;i++)tile(c,'sill5',x+i*w,y-18.5,w,20.5,1,.49)
  rect(c,x,y-19,width,19,gradient(c,x,y-20,x,y,'#27103236','#18102ecd'))
  c.restore()
}
function post(c:Ctx,id:number,x:number,y:number,w:number,h:number,strength:number,d=1){
  tile(c,'shrine'+id,x-w*.5,y-h,w,h,d,strength)
  rect(c,x-w*.5,y-h,w,h,gradient(c,x,y-h,x,y,'#0d082b57','#100c322d','#0b02206a'))
}
export function headlandWalls(c:Ctx,r:Room){
  const random=rnd(seed('belfry.'+r.id)),kind=r.scheme
  const floor=r.h-48,indoors=kind!=='violet'&&kind!=='grotto'
  const tall=r.h>H
  c.save()
  if(indoors||r.id==='violetWay'||r.id==='sunsetRail'){
    for(const s of r.surfaces)if(s.kind==='floor')balcony(c,s.x+2,s.y,s.w-4)
  }
  if(kind==='arena'){
    for(const d of [-1,1])post(c,2,240+228*d,223,31,152,.97,d)
  }else if(kind==='inn'||r.id==='undersill'){
    for(const d of [-1,1]){
      const right=d>0
      post(c,r.id==='lamproom'?5:r.id==='vellum'?0:1,right?456:22,223,45,229,.82,d)
      const x=right?406:63
      sprite(c,'bolts',x,223,d,.9+random()*.32,undefined,.76)
      sprite(c,'paperCrane',x+d*9,176,d,.42,undefined,.67)
    }
  }else if(kind==='grotto'){
    for(const s of r.surfaces)if(s.kind==='floor'&&s.w>90){
      const x=s.x+s.w*.63
      post(c,0,x,s.y,27,120+random()*70,.53)
      sprite(c,'paperCrane',x-7,s.y-9,1,.41,undefined,.77)
    }
  }else if(indoors){
    for(const d of [-1,1]){
      const x=d>0?r.w-13:13
      for(let i=0;i<Math.ceil(r.h/205);i++){
        const h=tall?r.h/Math.ceil(r.h/205):225
        post(c,kind==='foil'?4:3,x,floor-i*h,32,h+4,.79,d)
      }
    }
  }else if(r.id!=='skypond'&&r.id!=='promontory'){
    for(const s of r.surfaces)if(s.kind==='floor'&&s.w>90){
      const x=s.x+(s.x===0?39:s.w-41)
      post(c,0,x,s.y,33,221+random()*20,.64)
    }
  }
  for(const s of r.surfaces)if(s.kind==='ledge'){
    const slant=s.x===0||s.x+s.w===r.w
    if(slant){
      const x=s.x===0?11:r.w-11,d=s.x===0?1:-1
      for(let j=0;j<2;j++){
        const z=x+d*j*8
        ln(c,z,s.y+37,z+d*(s.w*.62),s.y+8,'#1d0d28',3.25)
        ln(c,z,s.y+36,z+d*(s.w*.62),s.y+7,'#97583c',.59)
        ln(c,z,s.y+38,z+d*(s.w*.62),s.y+9,'#61364b',.79)
      }
    }else if(tall){
      for(const d of [-1,1]){
        const xx=s.x+s.w*.5+d*(s.w*.5-5)
        ln(c,xx,s.y,xx-d*18,Math.max(0,s.y-142),'#13082284',1.31)
        for(let i=0;i<19;i++){
          const y=s.y-6-i*7.36
          if(y<0)break
          ellipse(c,xx-d*18*(s.y-y)/Math.min(142,s.y),y,.71,1.43,'#d9875161',-d*.135)
        }
      }
    }
  }
  c.restore()
}
export function headlandLight(c:Ctx,g:Game,t:number,x:number,y:number,w:number,h:number){
  const vista=g.room.vista||'lamplit'
  c.save()
  c.globalCompositeOperation='lighter'
  if(vista==='lamplit'){
    const xx=x+.818*w,yy=y+h*.235
    const z=Math.sin(t*.37)
    const bright=.55+.28*Math.cos(t*.74)
    const length=z*w*1.16
    const top=yy+35*Math.sin(t*.27),widen=74*Math.abs(z)
    const f=gradient(c,xx,yy,xx+length,top,'#fcb66c6a','#ffae6823','#ff806600')
    polygon(c,[xx,yy-6,xx+length,top-widen,xx+length,top+widen,xx,yy+6],f)
    glow(c,xx,yy,52,'#ff7719',bright)
    glow(c,xx,yy,23,'#ffe881',bright*.86)
    star(c,xx,yy,5+5*bright,'#ffdf8d')
  }else if(vista==='fresnel'){
    const xx=x+w*.689,yy=y+h*.41
    glow(c,xx,yy,80,'#ff653e',.21+.11*Math.sin(t*2))
    for(let j=0;j<3;j++){
      const u=mod(t*.107+j/3,1)
      ring(c,xx,yy,17+u*176,'#ffad641c',1.11)
    }
  }else if(vista==='chrysalis'){
    const q=.33+.11*Math.sin(t*1.59)
    glow(c,x+w*.5,y+h*.22,67,'#ffa324',q)
    for(const d of [-1,1]){
      const xx=x+w*(.5+d*.188),yy=y+h*.152
      glow(c,xx,yy,23,'#74deff',.44+Math.sin(t*1.86)*.14)
      star(c,xx,yy,5.78,'#ffe2bba3',t*.1)
    }
  }else if(vista==='glassworks'){
    glow(c,x+w*.858,y+h*.292,76,'#ff5e28',.29+.069*Math.cos(t*8))
    glow(c,x+w*.101,y+h*.55,59,'#7afff6',.22)
  }else if(vista==='waterpost'){
    for(let j=0;j<5;j++){
      const xx=x+w*[.732,.618,.482,.307,.198][j]+Math.sin(j*.7+t*.73)*15
      const light=gradient(c,xx,0,xx,172,'#ffd78b2d','#5aedd10f','#5deaff00')
      polygon(c,[xx-7,0,xx+7,0,xx-23,168,xx-72,168],light)
    }
    for(let j=0;j<17;j++){
      const yy=mod(j*413.6-t*(9+mod(j,6)),206)
      ring(c,x+w*(.328+mod(j*.171,.619))+Math.sin(3*j+t)*6,yy,.65+mod(j*.38,1.47),'#8bffff5b',.48)
    }
  }else if(vista==='lastLight'){
    for(let i=0;i<19;i++){
      const a=mod(t*.021+i*.047+(i%3)*.18,1),wave=Math.sin(t*1.19+i*2)
      const xx=x+(a*.67+.14+Math.cos(i*7)*.115)*w+wave*4,yy=y+(.56-a*.68)*h+Math.sin(i)*22
      const q=(.8+Math.sin(i*6)*.21)*(1.6+a)
      const color=i%2?'#ff755e':'#ff9c50'
      glow(c,xx,yy,5*q,color,.45)
      ellipse(c,xx,yy,q*.68,q,'#ffbd7fd0',wave*.16)
    }
  }
  if(vista==='firefly'||vista==='wisteria'||vista==='paperInn'){
    const sea=y+h*(vista==='paperInn'?.665:vista==='firefly'?.593:.522)
    for(let i=0;i<45;i++){
      const speed=.3+(i%7)*.059
      const phase=mod(t*speed+i*.75,1),xx=x+w*(mod(i*.647,1))+.8*Math.sin(t+i)
      const yy=sea+mod(i*5.33,17)+phase*36
      c.globalAlpha=Math.sin(phase*Math.PI)*.41
      rect(c,xx,yy,2.12+mod(i*.4,7),.51,i%4===0?'#86e6ff':'#ff9371')
    }
  }
  c.restore()
}

export function skyBreak(c:Ctx,r:Room,x:number,y:number,w:number,h:number,t:number,cx:number){
  const left=Math.max(x,cx-3),right=Math.min(cx+W+3,x+w)
  if(right<=left)return
  const blue=r.zone==='zephyr',v=blue?2:0
  c.save()
  clipRect(c,left,y-30,right-left,h+32)
  c.imageSmoothingEnabled=true
  for(let layer=0;layer<=1;layer++){
    const length=layer?431:372
    const delta=t*(layer?17:8)+cx*(layer?.08:.29)+layer*77
    const upper=y-(layer?8:20)+1.41*Math.cos(t*1.75+layer)
    for(let i=Math.floor((left-delta)/length);i<=(right-delta)/length;i++){
      tile(c,'billow'+(v+layer),i*length+delta,upper,length+1,41,i%2?-1:1,layer?.96:.81)
    }
  }
  rect(c,left,y,right-left,h+2,gradient(c,left,y,left,y+h,'#15112c00',blue?'#040930a6':'#230928cc'))
  c.restore()
}
