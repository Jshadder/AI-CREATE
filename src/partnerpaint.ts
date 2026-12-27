import {hilt,mask,promiseSword} from './trucepaint.ts'
import type {Game} from './game.ts'
import {beat} from './companion.ts'
import {has} from './catalog.ts'
import {type Ctx,figure,snap,detail,glow,sprite,ring,ln,ellipse,star,polygon,gradient,diamond,clipRect} from './draw.ts'
import {sat,mod,clamp,smooth,lerp} from './math.ts'
import {floorAt} from './physics.ts'
export function paintPartner(c:Ctx,g:Game,t:number){
  const a=g.partner
  if(!a||g.respawnTimer)return
  if(a.mode==='charm'&&(!a.strike||!has(g.s,'moon')))return
  const x=snap(a.x),y=snap(a.y),d=a.d
  const h=a.strike
  const seat=a.mode==='meal'||a.mode==='camp'
  const solid=a.mode!=='charm'
  const same=Math.abs(g.p.x-x)<20&&Math.abs(g.p.y-y)<40
  const near=g.mobs.some(m=>!m.dead&&Math.abs(x-m.x)<m.w*.5+15&&Math.abs(y-m.y)<m.h)
  const opacity=!solid&&h?sat(h.time*12)*sat((.58-h.time)*6)*.83:same?.47:near&&!h?.53:1
  c.save()
  if(seat)detail(c,'plinth',x-13,y-2,21,25)
  const floor=floorAt(g.list,x,y,68)
  if(floor&&solid){
    c.save()
    clipRect(c,floor.x,floor.y-4,floor.w,9)
    ellipse(c,x,floor.y,12,1.72,'#0206179b')
    c.restore()
  }
  c.globalAlpha*=opacity
  const k='fei'+a.cel
  if(h){
    const u=sat(h.time/beat)
    if(u>.4&&h.time<.34){
      for(let j=1;j<=3;j++){
        const phase=smooth((h.time-.042-j*.032)/.205)
        const X=lerp(h.fromX,h.toX,phase),Y=lerp(h.fromY,h.toY,phase)-Math.sin(phase*Math.PI)*Math.min(31,Math.abs(h.fromX-h.toX)*.119)
        sprite(c,'fei5',X,Y,d,1,'#ff4368',.18*(1-j*.15))
      }
    }
  }
  const halo=solid?'#ff5966':'#a6e9ff'
  if(solid)figure(c,k,x,y,d,1,.268)
  else{
    sprite(c,k,x,y,d,1,undefined,.74)
    sprite(c,k,x,y,d,1,'#bcf7ff',.23)
  }
  if(a.cel===47)promiseSword(c,x,y,d,t)
  else if(a.mode==='oath'&&g.s.flags.returnedSword){
    if(a.returned!==undefined&&a.returned<.117){
      const lift=smooth(a.returned/.117)
      hilt(c,x+d*(20-6*lift),y-2.42-lift*17.78,d,.046*(1-lift),.37)
    }
    if(!g.s.flags.holdEast&&!g.s.flags.towerOpened)mask(c,x,y,d)
  }
  if(a.cel===2||a.cel===3){
    const z=a.cel===3?11:7,tip=a.cel===3?40:51
    const pulse=.5+.5*Math.sin(t*4.36)
    glow(c,x+d*z,y-tip,12,'#ffbe5d',.45*pulse)
    star(c,x+d*z,y-tip,1+2.6*pulse,'#fff7bb',t*1.05)
  }
  if(h&&h.time>.193&&h.time<.41){
    const u=sat((h.time-.193)/.217)
    const tip=snap(x+d*(24+u*22))
    const Y=y-22+u
    c.globalAlpha*=sat(2.3-u*2.3)
    const col=gradient(c,x,Y,tip,Y,halo+'00',halo,'#fffade')
    glow(c,tip,Y,13,halo,.62)
    polygon(c,[x,Y-1.15,tip,Y,x,Y+.89],col)
    ln(c,x+16*d,Y,tip,Y,'#fff3bf',.67)
    star(c,tip,Y,4.28*(1-u),'#fffce5')
    c.save();c.translate(tip-d*10,Y);c.scale(.27,1)
    ring(c,0,0,8+u*6,halo,1.31);c.restore()
  }
  if(a.mode==='shore'&&!g.fight&&!h&&a.age<2.5&&!same){
    c.globalAlpha*=sat(2.5-a.age)
    const X=x-d*3,Y=y-54+Math.sin(t*4)*1.4
    diamond(c,X,Y,2.46,'#3c0e22','#ffc0af',.7,1.25)
    diamond(c,X,Y,1.38,'#ff6f70')
  }
  c.restore()
}

const fin=[0,1,0,2,3,2,0,1,3,0,2,0]
const feeler=[[7,-2.7],[7,-2.7],[7,-2.7],[7,-2.7],[7,1],[6,-5.1],[6,-3.5],[6,-3]]
export function paintPilot(c:Ctx,g:Game){
  const f=g.pilot
  if(!f||!has(g.s,'familiar')||g.respawnTimer)return
  const x=snap(f.x),y=snap(f.y),d=f.d
  const k=f.release>0?7:f.wind>.07||f.second?6:f.wind>0?5:f.quiet>.5&&g.p.y-27>f.y+25?4:fin[Math.floor(f.swim*9)%fin.length]
  const [u,v]=feeler[k],X=x+u*d,Y=y+v
  const a=f.release>0?f.release/.128:sat(f.wind/.14)
  c.save()
  c.globalAlpha*=sat(f.age*7)*sat(1-g.dead*1.5)*f.opacity
  glow(c,x,y,16,'#5ecfff',.41)
  figure(c,'guidefish'+k,x,y,d,1,.32)
  glow(c,X,Y,9+a*7,'#ffca5f',.49+.29*a)
  star(c,X,Y,1.26+.43*Math.sin(f.age*7)+2.2*a,'#fff3c3',f.age*1.2)
  c.restore()
}
