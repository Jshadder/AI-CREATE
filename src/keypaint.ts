import type {Game} from './game.ts'
import {deck} from './alley.ts'
import {duration,type Duet} from './duet.ts'
import {fittings} from './keyframes.ts'
import {type Ctx,images,ln,rect,glow,clipRect,snap,ellipse,ring,polygon,gradient,star,diamond,figure,sprite} from './draw.ts'
import {TAU,sat,lerp,mod,smooth} from './math.ts'

function fitting(c:Ctx,i:number,x:number,y:number,w:number,h:number){
  const atlas=images.lockwork
  const [sx,sy,sw,sh]=fittings[i]
  if(atlas)c.drawImage(atlas,sx,sy,sw,sh,snap(x),snap(y),w,h)
}
const gold='#ffc16b',silver='#98edff',mint='#94ffdc'

export function frenchDoor(c:Ctx,g:Game,t:number){
  const r=g.room.id,f=g.s.flags
  const flash=.5+.5*Math.sin(t*3)
  if(r==='inside'){
    const x=244
    const hot=!!f.frontDoor
    const flare=g.castLights.door||0
    rect(c,x-68,120,136,102,gradient(c,x-68,0,x+68,0,'#180e2000','#180b24a6','#180e2000'))
    fitting(c,hot?10:9,x-43,126,84,96)
    if(hot){
      glow(c,x,191,51+flare*27,'#ff9e26',.39+flash*.15+flare*.6)
      for(let j=0;j<8;j++){
        const d=mod(t*.37+j*.138,1)
        star(c,x+Math.sin(j*51+t*1.3)*11,221-68*d,1.51*Math.sin(d*3.14),'#ffec97',t)
      }
    }else{
      for(const i of [0,1]){
        const lit=i?f.silverBit:f.brassBit,X=x+(i?1:-1)*47,y=177
        c.save();c.globalAlpha=lit?1:.47
        fitting(c,4+i,X-6,y-11,12,26)
        if(lit)glow(c,X,y-6,19,i?silver:gold,.64+flash*.19)
        c.restore()
      }
    }
    return
  }
  if(r==='brassKey'||r==='ironKey'){
    const i=+(r==='ironKey'),ok=i?f.silverBit:f.brassBit
    const x=i?351:181,col=i?silver:gold
    glow(c,x,188,50,'#050922',.91)
    fitting(c,ok?1:0,x-22,181,44,41)
    glow(c,x,199,21,ok?mint:col,ok?.49:.85)
    if(!ok){
      const y=173+flash*3
      glow(c,x,y-5,30,col,.43)
      fitting(c,4+i,x-7,y-18,14,33)
      star(c,x+2,y-14,3+flash*2,'#fff6c2',t*.54)
    }
  }
}
function gate(c:Ctx,d:Duet,i:number,t:number){
  const b=d.bars[i],y=b.onTop?deck:222,Y=b.onTop?222:deck
  const down=b.plate||b.pinned
  const h=b.onTop?87:90,k=b.at,end=b.gate,u=smooth(b.raise)
  const center=123
  const col=down?mint:gold
  const s=b.onTop?1:-1
  // A sprocket at each corner. Links move towards the gate as it rises.
  const length=Math.abs(center-y),extent=Math.abs(k-end),delta=Math.sign(end-k)
  c.save();c.globalAlpha*=b.pinned?.37:1
  ln(c,k,y,k,center,'#170e20',3.5)
  ln(c,k,center,end,center,'#170e20',3.5)
  ln(c,end,center,end,center+4*s,'#170e20',3.5)
  for(let v=mod(u*37,4);v<length+extent;v+=4){
    const x=v<length?k:k+(v-length)*delta,Y=v<length?y+v*s:center
    diamond(c,x,Y,1.21,down?'#c0ffde':'#e4ab68','#46202a',.48,.81)
  }
  for(const x of [k,end]){
    ring(c,x,center,3.84,'#120e22',2.8);ring(c,x,center,4.02,col,.94)
    c.save();c.translate(x,center);c.rotate(u*5.7)
    star(c,0,0,3.71,col,0,.48)
    c.restore()
  }
  if(b.plate&&b.raise<1)star(c,k+delta*u*extent,center,5.14,'#fbffce',t*3)
  c.restore()
  glow(c,k,y+3,26,col,b.plate?.86:b.pinned?.21:.39)
  fitting(c,down?7:6,k-23,y-(down?1.79:5.4),46,14)
  ln(c,k-18,y-(down?1.2:4.6),k+18,y-(down?1.2:4.6),down?'#7dffce':'#fff092',1.4)
  if(!down){
    diamond(c,k,y-13+Math.sin(t*4)*1.42,6.62,'#29192eab','#f8b444',.66)
    star(c,k,y-13+Math.sin(t*4)*1.42,5.01,'#ffe182',0,.39)
  }
  c.save()
  clipRect(c,end-24,Y-h-1,48,h+2)
  glow(c,end,Y-32,48,'#080b21',.82*(1-u))
  fitting(c,8,end-17.5,Y-h-u*(h-4),35,h)
  glow(c,end,Y-h*.48-u*h,16,'#ef7934',.51)
  c.restore()
  if(!b.pinned&&u===1)star(c,end,Y-h+6,3,mint,t)
}
function gong(c:Ctx,g:Game,d:Duet,top:boolean,t:number){
  const point=top?d.plan.top:d.plan.bottom
  if(!point)return
  const [x,y]=point
  const lit=top?d.upper:d.lower
  const left=1-d.elapsed/duration(g,d)
  const col=lit?mint:top?gold:silver,phase=t*3+x
  const alpha=d.done?.42:1
  c.save();c.globalAlpha*=alpha
  const h=top?12:135
  ln(c,x,h,x,y-11,'#251827',2.3)
  for(let i=h;i<=y-12;i+=4)ln(c,x-.69,i,x+.69,i+1,'#ffd996',1.1)
  glow(c,x,y,35,'#050821',1)
  const shine=.5+.5*Math.sin(phase)
  glow(c,x,y,29,col,lit?.79:.43+shine*.32)
  c.save()
  c.translate(x,y-14);c.rotate(Math.sin(phase)*.035+(!lit||d.done?0:.27*Math.exp(-d.elapsed*6)*Math.sin(d.elapsed*22)))
  fitting(c,top?2:3,-14,0,28,35)
  c.restore()
  if(lit||!d.done){
    const n=lit?24:8
    const frac=lit&&!d.done?left:1
    for(let j=0;j<n*frac;j++){
      const a=(lit?0:t*.15)+TAU*j/n-TAU*.25
      const r=lit?18:17.7+shine*1.26
      diamond(c,x+Math.cos(a)*r,y+Math.sin(a)*r,lit?.83:j%2?1.15:1.42,col,'#15121c',.35)
    }
    if(lit&&!d.done){
      c.beginPath();c.arc(x,y,18.6,-TAU*.25,TAU*(frac-.25))
      c.lineWidth=1.37;c.strokeStyle=left<.28?'#ff995e':'#acffdb';c.stroke()
    }
    glow(c,x,y,12,col,lit?.76:.38)
    star(c,x,y,lit?5.7:3+shine*1.2,lit?'#f1ffe4':'#fff3b7',t*.73)
  }
  c.restore()
}

export function walkway(c:Ctx,g:Game,d:Duet,t:number){
  const active=d.top?deck:222
  // Dark silhouettes under both actors leave a free strip of the
  // distant horizon. Do not erase the inverted street below it.
  for(const y of [deck,222]){
    const s=y===active?'#06092163':'#080c2a94'
    rect(c,0,y-66,480,65,gradient(c,0,y-66,0,y,'#14133200',s,s))
  }
  rect(c,0,deck,480,19,'#091022bf')
  c.save();c.globalAlpha=.62
  for(let x=0;x<480;x+=48)fitting(c,11,x,deck,48,19)
  c.restore()
  rect(c,0,deck,480,2.1,'#4c2230');rect(c,0,deck,480,.75,'#ffe19a')
  rect(c,0,130,480,2,'#191327')
  rect(c,0,132,480,.78,'#86d4ff97')
  if(!g.settings.light){
    for(let j=0;j<41;j++){
      const x=mod(67.31*j+t*(j%2?14:-8),480)
      rect(c,x,133+mod(j*6.87+t*2.44,6.3),2+j%9,.57,j%3?'#b3edff8a':'#ffde939b')
    }
  }
  for(const b of g.list)if(b.kind==='stone'&&b.style!=='duet'){
    fitting(c,11,b.x,b.y,b.w,b.h)
    rect(c,b.x,b.y,b.w,1.84,'#f6dda3')
    star(c,b.x+b.w*.5,b.y,2.66,'#fff0c6')
  }
  for(const [x,h] of d.plan.hurdles||[]){
    rect(c,x-13,deck-h,26,h,'#140f23')
    fitting(c,11,x-13,deck-h,26,h)
    rect(c,x-13,deck-h,26,1.52,'#ffd488')
    star(c,x,deck-h,2.32,'#ffefd6')
  }
  for(let i=0;i<d.bars.length;i++)gate(c,d,i,t)
  gong(c,g,d,true,t);gong(c,g,d,false,t)
}
export function secondFigure(c:Ctx,g:Game,d:Duet,t:number){
  const a=d.fei,x=snap(a.x),y=snap(a.y),dir=a.face
  c.save()
  if(a.grounded)ellipse(c,x,y,11,1.6,'#020519b4')
  const col=d.top?gold:silver
  if(d.top)glow(c,x,y-21,33,'#0e0f1f',.84)
  if(a.dash&&!g.settings.light)for(let i=1;i<4;i++)sprite(c,'fei6',x-dir*i*7,y,dir,1,'#ff5964',.42-i*.094)
  figure(c,'fei'+d.cel,x,y,dir,1,.268)
  if(d.strike<=.28&&d.strike>.114){
    const u=sat((.28-d.strike)/.166)
    const X=x+dir*(31+27*smooth(u*2)),Y=y-22+u*.66
    c.globalAlpha*=sat(2-u*2)
    glow(c,X,Y,16,col,.68)
    polygon(c,[x+dir*5,Y-1.34,X+dir*3,Y,x+dir*5,Y+1.48],gradient(c,x,Y,X,Y,'#ffc75300','#ffae65','#fffee5'))
    ln(c,x+dir*12,Y,X,Y,'#fffce5',.8)
    star(c,X,Y,5.37*Math.sin(Math.PI*u),'#fffacd',t)
  }
  c.restore()
}
export function diadem(c:Ctx,g:Game,d:Duet,t:number){
  const a=d.top?d.fei:g.p,b=d.top?g.p:d.fei
  const u=smooth(sat(d.change*4.6))
  const col=d.top?gold:silver
  c.save()
  if(u>.01&&!g.settings.light){
    for(let i=0;i<9;i++){
      const k=sat(u+i*.029)
      const X=lerp(a.x,b.x,k),Y=lerp(a.y,b.y,k)-25-Math.sin(k*Math.PI)*18
      star(c,X,Y,3.2-i*.29,col,t*2)
      if(!i)glow(c,X,Y,16,col,.66)
    }
  }
  const x=snap(a.x),y=Math.max(11,snap(a.y-53+Math.sin(4*t)*1.25))
  glow(c,x,y,15,col,.66)
  polygon(c,[x-7,y-3,x,y-1,x+7,y-3,x,y+5],col,'#110d21',1.46)
  diamond(c,x,y-3.6,3.32,d.top?'#bc341d':'#1467a3','#170f20',1.41,1.32)
  diamond(c,x,y-3.6,1.84,'#fffbe3',col,.65,1.43)
  c.restore()
}
