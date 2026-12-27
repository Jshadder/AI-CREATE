import type {Ctx} from './draw.ts'
import type {Game} from './game.ts'
import {snap,diamond,glow,polygon,ring,ln,star} from './draw.ts'
import {sat,lerp,smooth,TAU,ease,mod} from './math.ts'
import {sparks} from './remains.ts'
import {drift} from './afterfall.ts'

// A short edge at contact is held over hit-stop. Splinters and the colder
// return stroke start travelling only when the simulation clock resumes.
export function struck(c:Ctx,g:Game){
  for(const f of g.contacts){
    const {type,material,dir,strong,color}=f
    const [shade,light,edge]=sparks[material]
    const u=sat(f.age/f.life),v=1-u
    const metal=material==='iron'||material==='bronze'||material==='china'
    const crisp=type==='critical'||type==='counter'
    const guard=type==='block'||type==='parry'
    const flash=1-smooth(u*1.71)
    const high=crisp?'#ffbd3d':guard?'#ffc03e':color
    const accent=guard?'#fff192':metal?edge:light
    const q=(strong?1.28:1)*(type==='parry'?1.32:1)
    const energy=.55+g.settings.flash*.45
    c.save()
    c.translate(snap(f.x),snap(f.y))
    c.scale(dir,1)
    glow(c,0,0,q*(14+u*7),high,.72*flash*energy)
    if(guard){
      const radius=(6+ease(u)*13)*q
      for(let d=0;d<2;d++){
        const R=radius-1.9*d
        const end=d?1.12:1.51
        c.globalAlpha=v*(d?.72:1)
        ring(c,7,0,R,d?'#fff7bd':'#ffa535',d?.75:1.28,Math.PI-end+u*.81,Math.PI+end)
      }
      if(type==='parry'){
        for(let i=0;i<8;i++){
          const a=(i+u)*TAU/8
          const x=Math.cos(a)*radius,y=Math.sin(a)*radius
          diamond(c,x,y,v*2.38,edge,'#ffe3b0',.58,1.28)
        }
      }
    }
    const a=type==='magic'?.094:guard?1.37:crisp?-.62:-.36
    if(flash>0){
      c.save();c.rotate(a)
      c.globalAlpha=flash*energy
      const size=(strong?16.6:12.4)*(1-.27*u)
      polygon(c,[-size,1.18,2,-2.28,size*.93,0,1,1.55],shade)
      polygon(c,[-size*1.1,.1,0,-1.83,size,0,0,1.07],high)
      polygon(c,[-size*.69,0,0,-.91,size*.91,.31,0,1.02],'#ffffed')
      star(c,0,0,(strong?9.6:6.91)*v,accent,.18,.11)
      star(c,0,0,(strong?7.65:5.73)*v,'#fffef7',-.56,.126)
      c.restore()
    }
    const n=g.settings.light?2:Math.floor((strong?9:6)*g.settings.particles)
    for(let i=0;i<n;i++){
      const ratio=mod(.387+i*.686,1)
      const angle=lerp(-1.98,.86,ratio)+(i%5===2?Math.PI:0)
      const strength=.44+.56*mod(i*.369+.733,1)
      const dist=(2.5+ease(u)*(strong?27:20))*strength
      const dx=Math.cos(angle),dy=Math.sin(angle)
      const lift=metal?10:-8
      const X=dx*dist,Y=dy*dist+u*u*lift
      c.globalAlpha=sat(v*1.4)*(.38+.59*smooth(u*6))
      if(metal||guard||i%2){
        const length=Math.min(dist-1,(strong?11:7)*v)
        const w=strong?.77:.56
        polygon(c,[X+dy*w,Y-dx*w,X-dx*length,Y-dy*length,X-dy*w,Y+dx*w,X+dx*1.65,Y+dy*1.65],i%3===0?accent:light)
        ln(c,X,Y,X-dx*length*.46,Y-dy*length*.46,'#fffad7',.44)
      }
      if(!metal||i%2===0)drift(c,material,X,Y,.4+v*(.72+.4*strength),angle+u*4,high,i)
    }
    if(crisp){
      c.globalAlpha=v*.9
      const R=22*ease(u)+3
      ring(c,0,0,R,high,1.15,u-.96,u+.37)
      ring(c,0,0,R,high,.75,u+2.6,u+3.84)
      for(let i=-1;i<=1;i+=2)star(c,R*.94*i,-R*.33*i,4*v,edge,u*1.8,.14)
    }
    c.restore()
  }
}
