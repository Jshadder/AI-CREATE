import {restingPose,sparks,surface,type Material} from './remains.ts'
import {beacons} from './beacons.ts'
import {bestiary} from './bestiary.ts'
import type {Ctx} from './draw.ts'
import type {Game} from './game.ts'
import {snap,figure,sprite,images,glow,ln,ellipse,star,ring,polygon,gradient} from './draw.ts'
import {rnd,sat,TAU,clamp,ease} from './math.ts'
import {monsters} from './catalog.ts'

export function drift(c:Ctx,m:Material,x:number,y:number,size:number,angle:number,tint:string,i:number){
  const [deep,warm,fire]=sparks[m]
  const a=Math.sin(angle)*size,b=Math.cos(angle)*size
  if(m==='wing'||m==='silk'||m==='petal'){
    const width=size*(.74+.43*Math.sin(angle*1.35))
    ellipse(c,x,y,size*2.2,width,i%2?warm:tint,angle)
    ln(c,x-b*2.1,y-a*2.1,x+1.4*b,y+a*1.4,fire,.45)
    if(m==='wing')ln(c,x,y,x+b+a,y+a-b,fire,.38)
  }else if(m==='spirit'||m==='brine'){
    if(m==='brine'){
      ring(c,x,y,size,tint,.42)
      ellipse(c,x-size*.22,y-size*.44,.57,.34,fire,-.46)
    }else{
      star(c,x,y,size*1.5,fire,angle*.26,.22)
      ln(c,x,y,x+.3,y+size*3.4,warm,.45)
    }
  }else{
    polygon(c,[x-a,y+b,x+2*b,y+2*a,x+a,y-b,x-b,y-a],m==='china'?fire:deep)
    polygon(c,[x-a,y+b,x+b*2,y+a*2,x-b,y-a],i%3===1?fire:warm)
    if(size>1.26)ln(c,x-a,y+b,x+1.39*b,y+1.39*a,fire,.51)
  }
}

export function fallen(c:Ctx,g:Game,cx:number,cy:number) {
  for(const q of g.remains){
    if(q.x<cx-80||q.x>cx+560||q.y<cy-120||q.y>cy+353)continue
    const {x,y,progress,ash,frame}=restingPose(q)
    const kind=q.kind,d=q.direction,t=q.age
    const key=kind+(kind==='dart'||kind==='lamplighter'?7:frame)
    const def=monsters[kind],col=def.color,m=surface[kind]
    const [deep,warm,fire]=sparks[m]
    const meta=bestiary[key]||beacons[key]
    const s=q.scale
    const air=m==='wing'||m==='brine'||m==='spirit'||m==='silk'
    const impact=t-q.dropTime
    c.save()
    if(m!=='spirit'&&q.floor-q.y<70){
      c.globalAlpha=.53*(1-ash)*sat(1-(q.floor-y)/63)
      ellipse(c,x,q.floor+.39,def.width*(.49+.24*progress),1.5,'#090419')
    }
    if(impact>=0&&impact<.24&&q.floor-q.y<72&&m!=='spirit'){
      const kick=ease(impact/.241)
      c.globalAlpha=.71*(1-kick)
      const radius=def.width*.84+kick*12
      c.fillStyle=gradient(c,x-radius,0,x+radius,0,deep+'00',warm,fire,warm,deep+'00')
      c.fillRect(x-radius,snap(y-1),radius*2,.91)
      if(!air){
        for(let i=0;i<5;i++){
          const sign=i%2?1:-1,dx=x+sign*(6+i*.93+kick*(10+i*4))
          ln(c,dx,y-1-4*kick,dx-sign*4,y-3*kick,fire,.58)
        }
      }
    }
    c.globalAlpha=1
    if(!meta||ash===0||g.settings.light){
      c.globalAlpha=sat((1-ash)*1.32)*(frame===7?.86:1)
      const k=meta?key:kind+1
      figure(c,k,snap(x),snap(y),d,s,.18)
      if(t<.091)sprite(c,k,x,y,d,s,'#ffefbe',g.settings.flash*.45*sat(1-t/.091))
      if(ash>0&&ash<.67)sprite(c,k,x,y,d,s,warm,ash*.9)
    }else{
      // Separate small parts of the actual painted silhouette instead of
      // dropping an opaque flash over it. The same record can be rendered
      // twice or revisited while paused without spawning more fragments.
      const [sx,sy,w,h,ox,oy,scale]=meta
      const columns=clamp(Math.ceil(w/20),4,9),rows=clamp(Math.ceil(h/16),4,9)
      const multiplier=s/scale
      const random=rnd(q.seed)
      const scattering=ash*.75
      c.save();c.translate(snap(x),snap(y));c.scale(d,1)
      for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
        const left=Math.floor(i*w/columns),right=Math.floor((i+1)*w/columns)
        const top=Math.floor(j*h/rows),end=Math.floor((j+1)*h/rows)
        const phase=sat((ash-.19*random()-.33*j/rows-.142*i/columns)*2.38)
        const side=(random()-.47)*1.82
        if(phase>=.978)continue
        const dx=side*(2*phase+phase*phase*13)
        const dy=(air?-15:-9)*phase*(.6+Math.abs(side))-(air?21:7)*phase*phase
        const dw=(right-left)*multiplier,dh=(end-top)*multiplier
        const width=dw*(1-.81*phase),height=dh*(1-.91*phase)
        const X=snap((left-ox)*multiplier+dx+.5*(dw-width))
        const Y=snap((top-oy)*multiplier+dy+.5*(dh-height))
        c.globalAlpha=.88*(1-phase)*sat(1.57-scattering)
        c.drawImage(beacons[key]?images.beacons:images.bestiary,sx+left,sy+top,right-left,end-top,X,Y,snap(width),snap(height))
      }
      c.restore()
      const front=(h*ash*1.41-oy)*multiplier
      glow(c,x,y+front,w*multiplier*.58,warm,.446*Math.sin(ash*Math.PI))
    }
    const r=rnd(q.seed^17283)
    const amount=g.settings.particles*(g.settings.light?5:air?18:15)
    for(let i=0;i<amount;i++){
      const from=r()-.5,vel=r()-.5,travel=r(),delay=r()*.29
      const u=sat(ash*1.55-delay+.122*progress)
      if(u<=0||u>=1)continue
      const size=(.56+travel*1.29)*(1-.53*u)
      const a=TAU*vel+u*(vel*12+3)
      const xx=x+from*def.width*.94+vel*32*u+(air?Math.sin(a)*u*5:0)
      const yy=y-(def.height*.54*(.98-delay*2.6))-(air?35:19)*u+Math.sin(u*3.14)*vel*15
      c.globalAlpha=sat(u*5)*sat((1-u)*2.6)
      drift(c,m,xx,yy,size,a,col,i)
    }
    c.restore()
  }
}
