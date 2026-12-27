// A small number of independent highlights travel from the heel to the
// throat. Their position follows the player, unlike a world-space pickup.
import type {Game} from './game.ts'
import type {Ctx} from './draw.ts'
import {sip} from './timing.ts'
import {snap,gradient,glow,ln,ring,star,ellipse,polygon} from './draw.ts'
import {sat,smooth,lerp,TAU} from './math.ts'
export function renewal(c:Ctx,g:Game,under:boolean){
  const p=g.p, x=snap(p.x),y=snap(p.y),a=g.animTime-g.remedyAt
  const flash=g.settings.flash
  if(p.drink>0&&!p.healed&&!under){
    const age=sip.end-p.drink,u=sat(age/sip.swallow)
    const xx=x+p.face*(age<sip.draw?5:age<sip.tip?7:5.7)
    const yy=y-(age<sip.draw?25.4:age<sip.tip?35.8:41.3)
    glow(c,xx,yy,10,'#fb5743',.51*u)
    star(c,xx,yy,Math.sin(u*Math.PI)*3.7,'#ffecb2',.18)
  }
  if(a<0||a>.88||g.dead>0||p.hp<=0)return
  const wide=g.remedy==='lamp'||g.remedy==='level'
  const small=g.remedy==='touch'
  const u=sat(a/(small?.36:wide?.87:.696))
  if(u>=1)return
  const tint=g.remedy==='level'?'#ffe093':g.remedy==='lamp'?'#8feaff':'#8fffd3'
  const k=(1-u),w=p.swim?15:wide?22:16,h=p.swim?25:51
  const light=g.settings.light
  c.save()
  c.globalAlpha=(.57+.43*flash)*(small?.51:1)
  if(under){
    glow(c,x,y-h*.43,h*.94,tint,.46*k)
    if(!small){
      const r=(1-(1-u)**4)*w*1.46
      c.save()
      c.translate(x,y-1);c.scale(1,.23)
      c.globalAlpha*=k
      ring(c,0,0,r,tint,2.5)
      for(let i=0;i<2;i++)ring(c,0,0,r*.84,'#feffda',1.56,u*3+i*Math.PI,u*3+i*Math.PI+2.4)
      c.restore()
    }
  }
  const petals=small?4:light?6:10
  for(let i=0;i<petals;i++){
    const t=sat(u*1.34-(i*17%10)*.038)
    if(t===0||t===1)continue
    const angle=i*2.4+t*3.73, side=Math.cos(angle)
    if(side<0!==under)continue
    const xx=x+Math.sin(angle)*w*(.87+.28*Math.sin(i*31))*(1-.31*t)
    const yy=y-1-h*t+side*4
    const size=Math.sin(Math.PI*t)
    const sx=Math.cos(angle)*2
    ln(c,xx-sx,yy+size*10,xx,yy,tint+'93',.96)
    if(i%3===0)star(c,xx,yy,3.96*size,'#fffbe0',t*.3,.19)
    else ellipse(c,xx,yy,.8*size,2.5*size,tint,.35*sx)
  }
  if(!under&&!small){
    for(let j=0;j<2;j++){
      const t=sat(u*1.38-j*.32)
      if(t<=0||t>=1)continue
      const yy=y-h*t,r=w*(.72+.36*Math.sin(t*Math.PI)),a=t*TAU+j*2.3
      c.save();c.translate(x,yy);c.rotate((j?-.22:.22)*(1-t))
      c.scale(1,.275);c.globalAlpha*=Math.sin(t*Math.PI)*.88
      ring(c,0,0,r,tint,1.64,.25,Math.PI-.25)
      ring(c,0,0,r,'#f4fff7',2.1,a,a+1.1)
      c.restore()
    }
  }
  c.restore()
}
