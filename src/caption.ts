import type {Game} from './game.ts'
import type {Ctx} from './draw.ts'
import type {Rect} from './math.ts'
import {measure,wrap} from './letter.ts'

// Short announcements are read at a glance. Choose the narrowest measure
// giving the original line count, with a preference for punctuation.
export function balanced(c:Ctx,str:string,size:number,max:number){
  return str.split('\n').flatMap(row=>{
    let lines=wrap(c,row,size,max)
    const count=lines.length
    if(count<=1||count>3)return lines
    let best=Infinity
    for(let i=0;i<=9;i++){
      const width=max-i*size*.72
      const a=i?wrap(c,row,size,width):lines
      if(a.length>count)break
      const lengths=a.map(line=>measure(c,line,size))
      const last=lengths[count-1]
      const split=a.slice(0,-1).filter(part=>!/[，。？！：；」…]$/.test(part)).length
      const score=Math.max(...lengths)-Math.min(...lengths)
        +Math.max(0,2.5*size-last)*3+split*size*1.26+Math.max(0,last-lengths[0])*.37
      if(score<best){lines=a;best=score}
    }
    return lines
  })
}
// Forecast 90 ms of motion rather than waiting for a projectile's centre
// to intersect a letter. Ignore defeated enemies and harmless afterimages.
export function clearance(g:Game,r:Rect){
  function covered(x:number,y:number,w:number,h:number){
    return x+w>=r.x&&x-w<=r.x+r.w&&y+h>=r.y&&y-h<=r.y+r.h
  }
  const p=g.p
  if(covered(p.x,p.y-p.h*.5,15+Math.abs(p.vx)*.07,p.h*.5+13))return .26
  if(g.duo&&covered(g.duo.fei.x,g.duo.fei.y-22,16,35))return .26
  for(const m of g.mobs){
    if(m.dead||m.hp<=0||m.state==='sleep')continue
    const hot=m.state==='wind'||m.contact||m.state==='attack'
    if(hot&&covered(m.x,m.y-m.h*.5,Math.max(m.w*.68,26)+Math.abs(m.vx)*.09,m.h*.5+23))return .21
  }
  for(const q of g.shots){
    if(q.fromHero||q.life<=q.age||q.delay>.146)continue
    if(covered(q.x+q.vx*.045,q.y+q.vy*.045,8+q.radius+Math.abs(q.vx)*.045,8+q.radius+Math.abs(q.vy)*.045))return .21
  }
  for(const z of g.zones){
    if(z.player||z.life<=0||z.age>z.delay+z.life||z.age+.16<z.delay)continue
    if(covered(z.x+z.w*.5,z.y+z.h*.5,z.w*.5+5,z.h*.5+5))return .21
  }
  for(const m of g.mobs){
    if(m.dead||m.hp<=0||m.state==='sleep')continue
    if(covered(m.x,m.y-m.h*.5,m.w*.5+6,m.h*.5+9))return .5
  }
  return 1
}
