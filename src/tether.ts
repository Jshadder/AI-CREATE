import type {Game} from './game.ts'
import {type Ctx,ln,glow,star,diamond,ring,polygon} from './draw.ts'
import {sat,mod} from './math.ts'

// Fists are registered to the same foot origin as the scarf and blade.
export const grip:Record<number,[number,number]>={
  132:[17.65,-37.05],133:[16.5,-43.2],134:[6.18,-46.38],135:[9.36,-38.84]
}

export function castLine(c:Ctx,g:Game,n:number,x:number,y:number,dir:number){
  const h=g.p.hook
  if(!h||!grip[n])return
  const [u,v]=grip[n],sx=x+dir*u,sy=y+v
  const len=Math.hypot(h.x-sx,h.y-sy),a=Math.atan2(h.y-sy,h.x-sx)
  const t=h.t,fly=sat(t/.038),latched=fly>=1,L=len*fly
  c.save()
  c.translate(sx,sy);c.rotate(a)
  const sag=Math.min(9,L*.15)*(latched?.19*Math.exp(-23*(t-.038)):.29+.64*(1-fly))
  // Small travelling wave just before it takes the weight of the player.
  const ym=(x:number)=>Math.sin(Math.PI*x/(L||1))*sag
  for(let band=0;band<3;band++){
    c.beginPath();c.moveTo(0,0)
    c.quadraticCurveTo(L*.5,2.05*sag,L,0)
    c.lineWidth=band===0?2.69:band===1?1.84:.79
    c.strokeStyle=band===0?'#2b1927':band===1?'#c77438':'#ffec9a'
    c.stroke()
  }
  if(!g.settings.light){
    for(let i=L-mod(t*284,5.23);i>=2;i-=5.23){
      const Y=ym(i)
      ln(c,i-1,Y+1.13,i+.79,Y-1.11,'#4f3041',.82)
      ln(c,i-.27,Y+1.02,i+1.3,Y-1.07,'#ffe3a1',.61)
    }
  }
  const light=latched?L*(1-mod((t-.038)*6.8,1)):L
  glow(c,light,ym(light),10,'#83f9ff',.82)
  star(c,light,ym(light),3.16,'#ebffff',.28)
  polygon(c,[L-8,0,L-2,-3,L+2,0,L-2,3],'#a77539','#ffd978',.75)
  diamond(c,L-2,0,1.96,'#7fe9fb','#fff6bc',.5)
  c.restore()
  if(latched){
    const u=sat((t-.038)/.168)
    glow(c,h.x,h.y,22,'#fff0a3',.53)
    star(c,h.x,h.y,8-4*u,'#fff6c3',t*3)
    if(u<1){
      c.save();c.globalAlpha*=1-u
      ring(c,h.x,h.y,5+14*u,'#8df6ff',1.21)
      c.restore()
    }
  }
  glow(c,sx,sy,9,'#6fe9ed',.74)
}
