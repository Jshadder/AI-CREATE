import {avatar} from '../src/actors.ts'
import {Game} from '../src/game.ts'
import {loadImages,canvas} from '../src/draw.ts'
import {paintLevel} from '../src/render.ts'
import {world,rooms} from '../src/world.ts'
import {fresh} from '../src/save.ts'
import {DT} from '../src/math.ts'
window.rooms=rooms.map(r=>r.id)
window.ready=loadImages(()=>{}).then(()=>{
  const c=canvas(480,270,false)
  document.body.append(c.canvas)
  window.draw=(id,x,y,t,pose,focus)=>{
    // Compare pivots and silhouette shape on a uniform background.
    if(id==='strip'){
      const block=canvas(108*6,76*9,false)
      const opts=['stand','run','cut','rise','finish','upper','low','cast','guard','look','land','falling','hook','hurt','drink','dash','dive','ready']
      const s=fresh();s.flags.opened=true
      const g=new Game(s)
      block.fillStyle='#374572';block.fillRect(0,0,block.canvas.width,block.canvas.height)
      const cells=[]
      for(const w of ['fork','needle','sabre','dirge','coral','baton','glass']){
        cells.push([w,'stand',.07,0],[w,'cut',.39,0],[w,'rise',.34,0],[w,'finish',.55,0],[w,'low',.43,0],[w,'cut',.42,1])
      }
      for(let j=0;j<6;j++)cells.push(['fork','vault',j*.053+.02,1])
      for(const name of ['stand','stand','stand','stand','land','hook'])cells.push(['fork',name,[0,.59,1.14,1.78,0,0][cells.length%6],name==='hook'?1:0])
      cells.forEach(([weapon,pose,age,air],i)=>{
        const p=g.p
        g.s.weapon=weapon
        p.x=(i%6)*108+50;p.y=Math.floor(i/6)*76+63
        p.age=age;p.pose=pose
        p.face=1;p.grounded=!air
        p.swing=['cut','rise','finish','low'].includes(pose)?{kind:pose,t:.33,duration:1,ground:!air}:null
        block.fillStyle='#28365a'
        block.fillRect(p.x-50,p.y,106,1);block.fillRect(p.x,p.y-55,1,65)
        avatar(block,g,.55+i*.19)
      })
      return block.canvas.toDataURL()
    }
    let r=world[id],s=fresh()
    if(!r)return false
    s.flags.opened=true;s.flags.wing=s.flags.thread=s.flags.carp=true
    const g=new Game(s), start=g.fallback(r)
    x= x??start.x;y=y??start.y
    if(focus==='lamps'){
      s.flags.restored=true;s.names=6
    }
    g.enter(id,x,y)
    if(t)for(let j=0;j<t;j++){
      let cmd=g.commands.shift()
      if(cmd&&cmd.then)g.after(cmd.then)
      g.step(DT)
    }
    g.animTime=2.5
    if(pose)g.p.pose=pose
    if(focus==='center'){g.camera.x=(r.w-480)/2;g.camera.y=(r.h-270)/2}
    paintLevel(c,g)
    return c.canvas.toDataURL()
  }
  return true
})
