import type {Game} from './game.ts'
import type {Cord,Pot,Jelly,Book} from './fieldarts.ts'
import {type Ctx,dot,sprite,glow,icon,star,ln,diamond,ring,ellipse,gradient} from './draw.ts'
import {type Point,TAU,sat,lerp,mod,smooth,ease} from './math.ts'
import {arts} from './catalog.ts'

function cord(c:Ctx,w:Cord,fine:boolean){
  const {x,y,end:b,age:t}=w
  const cyan='#85fff6'
  ln(c,x,y,b.x,b.y,'#279cac',2.12)
  ln(c,x,y,b.x,b.y,'#e1ffdf',.92)
  if(fine){
    const r=Math.min(42,Math.hypot(b.x-x,b.y-y))*.124
    for(const d of [-1,1]){
      c.beginPath()
      c.moveTo(x,y)
      c.bezierCurveTo(lerp(x,b.x,.28),lerp(y,b.y,.28)+r*d,lerp(x,b.x,.7),lerp(y,b.y,.7)-r*d,b.x,b.y)
      c.strokeStyle=d>0?'#9bfdd5a5':'#ffd386a3';c.lineWidth=.71;c.stroke()
    }
    // The moths cross in opposite directions on taut thread.
    for(let j=0;j<3;j++){
      const a=mod(t*1.02+j/3,1)
      const u=j===1?a:1-a
      const X=lerp(x,b.x,u),Y=lerp(y,b.y,u)+Math.sin(t*9+j*6.4)*3.46
      c.save();c.translate(X,Y);c.rotate(.36*Math.sin(t*17+j))
      const h=2.12+1.66*Math.sin(t*32+j*2)
      for(const s of [-1,1]){
        ellipse(c,s*h*.61,0,h,1.4,cyan,s*-.74)
        ellipse(c,s*h*.44,1.62,h*.57,1,'#ffde9e',s*.31)
      }
      ln(c,0,2,0,-1.6,'#fffbed',.88)
      c.restore()
    }
  }
  glow(c,x,y,26,cyan,.58+.16*Math.cos(19*t))
  c.save();c.translate(x,y);c.rotate(.127*Math.sin(t*6))
  sprite(c,'mothlight',0,0,1,.87+.18*ease(t*6))
  star(c,0,.88,3.33+1.34*Math.sin(t*7),'#fffef5',.2)
  c.restore()
}
function pot(c:Ctx,w:Pot,fine:boolean,flash:number){
  const {x,y,age:t}=w
  if(w.burst<0){
    const u=t/1.35,b=1+Math.sin(u*u*48)
    glow(c,x,y,13+4*b,'#ff9f48',.64)
    if(fine&&w.ball.grounded)ellipse(c,x,y+6,12,2.2,'#250d1d9e')
    c.save();c.translate(x,y);c.rotate(Math.sin(t*5.5)*.52*w.dir)
    sprite(c,'powderpot',0,0)
    const bright=1.74+b*1.24
    star(c,4.6,-8,bright,'#ffffce',t*9)
    c.restore()
    ring(c,x,y,10.8,'#531f22',2.2,-TAU*.25,TAU*.75-u*TAU)
    ring(c,x,y,10.8,'#ffcf65',1.12,-TAU*.25,TAU*.75-u*TAU)
    return
  }
  const u=sat((t-w.burst)/.33),r=w.size*ease(u*1.5),a=1-smooth(u)
  if(!u)return
  c.globalAlpha*=a
  if(flash)glow(c,x,y,r*1.42,'#ff6822',flash)
  ring(c,x,y,r,'#ffc459',.94+2.14*a)
  ring(c,x,y,r*.939,'#fff1a6',.88)
  if(fine)for(let i=0;i<11;i++){
    const theta=i*TAU/11+.16
    const spread=.65+Math.sin(i*5.54)*.21
    const x0=x+r*spread*Math.cos(theta),y0=y+r*spread*Math.sin(theta)
    dot(c,x0,y0,r*(.12+.09*a),'#991e13a2')
    ring(c,x0,y0,r*.21,'#ffaf49',1.86,theta-1.53,theta+1.17)
    ln(c,x0,y0,x+r*.94*Math.cos(theta),y+r*.94*Math.sin(theta),'#ffef94',.84)
  }
  star(c,x,y,r*(1-u),'#ffe687',.34)
  star(c,x,y,r*.46,'#fffdd8',-.25)
}

function discharge(c:Ctx,a:Point,b:Point,t:number){
  const angle=Math.atan2(b.y-a.y,b.x-a.x)
  const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/7)||1
  const frame=Math.floor(t*35)
  c.beginPath();c.moveTo(a.x,a.y)
  for(let i=1;i<n;i++){
    const u=i/n,y=3.36*Math.sin(i*8.31+frame*7.71)*Math.cos(frame+i*13.78)
    c.lineTo(lerp(a.x,b.x,u)-y*Math.sin(angle),lerp(a.y,b.y,u)+y*Math.cos(angle))
  }
  c.lineTo(b.x,b.y)
  c.lineJoin='round';c.strokeStyle='#a664df';c.lineWidth=4;c.stroke()
  c.strokeStyle='#98f3ff';c.lineWidth=1.86;c.stroke()
  c.strokeStyle='#ffffff';c.lineWidth=.79;c.stroke()
}
function jelly(c:Ctx,w:Jelly,fine:boolean){
  const {x,y,age:t}=w,d=t-w.last
  glow(c,x,y,30,'#bd76ff',.64)
  if(!w.pulses){
    ring(c,x,y,65,'#ecacff50',.67)
    for(let i=0;i<4;i++){
      const a=t*.86+i*TAU/4
      ring(c,x,y,65,'#fbdeff',.83,a-.066,a+.066)
      star(c,x+65*Math.cos(a),y+65*Math.sin(a),1.51,'#fbdeff',.33)
    }
  }
  if(w.pulses&&d<.226){
    c.save();c.globalAlpha*=sat((.23-d)*8)
    let prev:Point=w
    for(const b of w.path){
      if(fine)glow(c,b.x,b.y,24,'#96ddff',.57)
      discharge(c,prev,b,t)
      star(c,b.x,b.y,4.88,'#fcfefb',t)
      prev=b
    }
    c.restore()
  }
  const breath=Math.sin(t*7.16)
  for(let i=0;i<3-w.pulses;i++)diamond(c,x+(i-(2-w.pulses)*.5)*5,y-15,1.65,'#fde6ff','#8d5298',.64,1.33)
  c.save();c.translate(x,y+2*breath);c.rotate(.084*Math.cos(5*t))
  sprite(c,'thunderveil',0,0,w.dir,.84+.09*breath+(d<.22?.2*(1-d/.22):0))
  if(fine)star(c,2.88,-2.61,2.75,'#ffe6fe',-.17)
  c.restore()
}
function book(c:Ctx,w:Book,fine:boolean){
  const {x,y,age:t,dir}=w
  if(w.left){
    const Y=y+2*Math.sin(t*6)
    glow(c,x,Y,20,'#73ffce',.44)
    sprite(c,'inkbook',x,Y,dir,.93)
    for(let i=0;i<w.left;i++){
      diamond(c,x+(i-(w.left-1)*.5)*6,Y+9,2,'#fff8c7','#236552',.6,1.38)
    }
    ring(c,x,Y,14.19,'#85ffe9',.7,-TAU/4,TAU*(.75-sat(t/6)))
  }
  for(const a of w.cuts){
    const u=a.age/.36,X=a.x+a.w/2,Y=a.y+a.h/2
    c.save()
    c.globalAlpha*=u<1?sat(u*7)*.5:sat(1-(u-1)*1.65)*.89
    sprite(c,'hero'+a.cel,a.at.x,a.at.y,a.face,1,u<1?'#50e9af':'#fffec4',.89)
    if(fine)sprite(c,'hero'+a.cel,a.at.x,a.at.y,a.face,1,undefined,.38)
    const k=u>=1?-.23:.27
    c.translate(X,Y);c.scale(a.face,1)
    c.rotate(k)
    const x0=a.w*.55
    if(u>=1){
      const m=gradient(c,-x0,0,x0,0,'#9fffaf00','#95ffd2','#ffffbe','#a8fff500')
      ln(c,-x0,0,x0,0,m,2.39)
      ln(c,-x0,2,x0,-5,m,.87)
      star(c,x0*.41,0,5.5,'#fffbd1',.24)
    }else{
      ln(c,-x0,-6,-x0+2*x0*u,4,'#b1fff5',.97)
      star(c,-x0+2*x0*u,4,2.56,'#e8ffe4',-.63)
    }
    c.restore()
  }
}
export function paintArts(c:Ctx,g:Game){
  const fine=!g.settings.light&&g.settings.particles>.2
  for(const w of g.works){
    c.save()
    c.imageSmoothingEnabled=true
    c.globalAlpha*=sat(w.age*14)*(w.id==='salvo'?1:sat((w.life-w.age)*7.61))
    switch(w.id){
      case 'lampcord':cord(c,w,fine);break
      case 'salvo':pot(c,w,fine,g.settings.flash);break
      case 'stormglass':jelly(c,w,fine);break
      case 'margins':book(c,w,fine);break
    }
    c.restore()
  }
  for(const a of g.notices){
    const v=a.age/.91,u=smooth((v-.165)*1.41)
    const x=lerp(a.x,g.p.x,u),y=lerp(a.y,g.p.y-40,u)-26*Math.sin(v*Math.PI)
    const size=(a.complete?23:14)*ease(v*8)*(1-u*.55)
    const col=arts[a.book].color
    c.save()
    c.globalAlpha*=sat((1-v)*7.3)
    glow(c,x,y,size*1.4,col,.58)
    icon(c,a.book,x,y,size)
    if(fine)for(let i=0;i<4;i++){
      const theta=v*4.9+i*TAU/4
      const r=size*.71
      star(c,x+r*Math.cos(theta),y+r*Math.sin(theta),2.35,'#ffe9a8',.24)
    }
    c.restore()
  }
}
