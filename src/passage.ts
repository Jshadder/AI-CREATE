import {H,W,TAU,clamp,mod,sat,smooth} from './math.ts'
import {type Ctx,rect,ln,ring,star,diamond,radial,polygon,gradient,glow,ellipse} from './draw.ts'
import {crest} from './landmarks.ts'
import {world} from './world.ts'
import type {Game,Crossing} from './game.ts'

const ink='#040613'
const gold='#ecc483'
const sea='#7cd5e6'
const x=W/2,y=H/2

// The simulation changes rooms at the midpoint. The two halves must meet
// on the same fully opaque frame even on a low refresh rate.
export function cover(u:number,quick:boolean){
  return smooth((1-Math.abs(u*2-1))*(quick?1.29:1.49))
}
// Move the scenery past the cut in the direction of travel. No actor
// crosses the actual map boundary before collision is live again.
export function doorPan(g:Game){
  const t=g.travel
  if(!t||t.full||g.settings.light||!g.settings.shake)return 0
  const u=t.t/t.duration
  const distance=10.6+Math.min(1,t.speed/173)*6.7
  return t.dir*(t.done?-1:1)*smooth(Math.min(u,1-u)*2)*distance*sat(g.settings.shake*2)
}
export function passage(c:Ctx,g:Game,t:Crossing){
  const u=sat(t.t/t.duration),s=cover(u,!t.full)
  c.save()
  if(!t.full&&s>0&&s<1&&g.settings.shake&&!g.settings.light){
    const east=t.done?t.dir<0:t.dir>0
    const wipe=c.createLinearGradient(east?0:W,0,east?W:0,0)
    const edge=Math.min(.31,s*(1-s)*1.44)
    wipe.addColorStop(0,'rgba(4,6,19,'+sat(s+edge)+')')
    wipe.addColorStop(1,'rgba(4,6,19,'+sat(s-edge)+')')
    rect(c,0,0,W,H,wipe)
    // Cover the gutter at the outer wall even with a sharp pan.
    const x=east?W:0,d=east?-1:1,w=Math.abs(doorPan(g))
    rect(c,east?W-w:0,0,w,H,ink)
    rect(c,east?W-w-28:w,0,28,H,gradient(c,x+d*w,0,x+d*(w+28),0,ink,'#04061300'))
    c.restore();return
  }
  c.globalAlpha=s
  rect(c,0,0,W,H,ink)
  if(!t.full||s<.004){c.restore();return}
  const a=smooth(Math.min(u,1-u)*4.68)
  const quiet=g.settings.light||g.settings.flash<.1
  const motion=quiet?.5:u
  const dest=world[t.destination]
  c.globalAlpha=a
  if(t.reason==='lift'){
    // The shaft passes down when climbing. Identical motion on either
    // side of a cut depends on the original floor, not the current room.
    const first=world[t.origin]
    const rise=first.gridY<dest.gridY?-1:1
    const d=rise*(motion-.5)
    const shade=gradient(c,0,0,0,H,'#82604100','#9264384b','#e4ba7368','#9264384b','#82604100')
    for(const sign of [-1,1]){
      const X=x+sign*126
      ln(c,X-1,9,X-1,H-9,shade,3)
      ln(c,X+2,7,X+2,H-7,shade,.72)
      ln(c,X+sign*6.51,8,X+sign*6.51,H-8,shade,1)
      for(let i=-1;i<13;i++){
        const Y=i*23+mod(d*272,23)
        diamond(c,X,Y,2.18,ink,shade,.82,2.9)
      }
      for(let i=-2;i<=2;i++){
        const Y=y+d*178+i*64
        c.globalAlpha=a*sat(1-Math.abs(Y-y)/98)
        const L=8-Math.abs(i)*1.3
        ln(c,x-L,Y+rise*4,x,Y-rise*1.5,gold,.84)
        ln(c,x,Y-rise*1.5,x+L,Y+rise*4,gold,.84)
      }
      c.globalAlpha=a
    }
    glow(c,x,y,60,'#9c672c',.21*a)
    ring(c,x,y,20.88,'#806345',.68)
    ring(c,x,y,19.35,'#46321f',.5)
    crest(c,dest.zone,x,y,31)
    for(const sign of [-1,1])diamond(c,x+sign*21,y,1.64,gold,ink,.37)
  }else if(t.reason==='ferry'){
    // Wake and moon are intentionally offset. The return journey mirrors
    // the boat, without mirroring the shoreline.
    const side=dest.id==='breakwater'?-1:1
    rect(c,0,0,W,H,radial(c,x,y-12,158,'#25405f','#151b39','#04061300'))
    const X=x+(motion-.5)*side*177,Y=y+16+Math.cos(motion*TAU)*1.2
    ellipse(c,x,y-12,14,14,'#d8dec8')
    ellipse(c,x-5,y-15,14,13,'#253958')
    for(let i=0;i<36;i++){
      const dx=Math.cos(i*74.43)*46+(i%3===0?9:1)
      const yy=y+17+(i%15)*2.14
      const xx=x+dx+Math.sin(16*i+motion*4)*6
      ln(c,xx,yy,xx+4+(i*17%8),yy,Math.abs(dx)<21?'#d8dcc58a':'#60848588',.58)
    }
    c.translate(X,Y);c.scale(side,1)
    polygon(c,[-18,-4,-8,-2,4,-2,19,-6,14,1,-9,1],ink,'#857c6b',.73)
    ln(c,-12,-3,6,-14,'#b09368',.8)
    ln(c,6,-14,15,-4,'#b09368',.8)
    polygon(c,[-10,-10,-7,-10,-4,-3,-12,-3],ink)
    ellipse(c,-8.52,-12,2,2,'#0c0d13')
    ln(c,-11,-9,-25,5,'#a19776',.92)
    glow(c,7,-7,12,'#ee9d52',a*.48)
    diamond(c,7,-7,1.48,'#fff5b7',gold,.43,1.66)
  }else{
    const recover=t.reason==='respawn',col=recover?gold:sea
    const f=clamp(g.settings.flash,0,1)
    const radius=30+(1-a)*37
    rect(c,0,0,W,H,radial(c,x,y,117,col+'26','#070d2100'))
    for(const i of [-1,1]){
      const start=TAU*(motion*.25+i*.25)
      ring(c,x,y,radius,col+'6e',.74,start,start+2.74)
      ring(c,x,y,radius-2.4,col+'33',.46,start+.13,start+2.6)
      diamond(c,x+i*radius,y,1.93,col)
      const X=x+i*(radius+5)
      ln(c,X,y,X+i*96,y,gradient(c,X,y,X+i*96,y,col+'b8',col+'00'),.66)
      if(!quiet)for(let n=0;n<11;n++){
        const q=mod(motion*1.3+n*.161,1)
        const X=x+i*(4+mod(n*47,98))
        const Y=y+(q-.5)*119
        ln(c,X,Y,X,Y-(3+n%3),col+'59',.52)
      }
    }
    if(f>0)glow(c,x,y,52,col,f*a*.41)
    crest(c,recover?'watch':dest.zone,x,y,42)
    star(c,x+18*Math.sin(motion*3.14),y-19,2.16+2*f,col,motion)
  }
  c.restore()
}
