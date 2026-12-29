import type {Ctx} from './draw.ts'
import {ellipse,ln,rect,star,sprite,glow,ring,diamond,dot,gradient,polygon,clipRect} from './draw.ts'
import {mod,lerp,clamp,smooth,sat,TAU,sign} from './math.ts'
import type {Game} from './game.ts'
import type {ObjectDef} from './model.ts'
import {lampOn,canReachLamp,rekindle} from './wick.ts'
import {driftAway,penDown,lastStroke,staging} from './sending.ts'
import {unmoored} from './correspondence.ts'
import {beat} from './companion.ts'

function ribbon(c:Ctx,x:number,y:number,t:number,d:number,len:number,breeze=0){
  const phi=t*5+x*.02
  for(let i=0;i<6;i++){
    const a=i/6,b=(i+1)/6
    const at=x+d*(Math.sin(a*6-phi)*a*3+a*breeze)
    const to=x+d*(Math.sin(b*6-phi)*b*3+b*breeze)
    const dy=y+len*a,end=y+len*b
    ln(c,at,dy,to,end,i===5?'#871b3e':'#ac1536',2.02-a)
    ln(c,at+.32,dy,to+.32,end,i%2?'#ff7e5f':'#ff4661',.8-a*.28)
  }
}
// The hairline is always visible. The wide, fast moving ribbon follows
// the actual contact time, including hit stop, and arrives with the bell.
export function glissando(c:Ctx,g:Game,t:number){
  if(!g.s.flags.wick)return
  if(g.lamps.spare)paperLamp(c,g,g.lamps.spare,t)
  const trap=g.lamps.thread,boss=g.boss
  if(trap&&boss&&boss.state==='wind'){
    const v=sat(boss.time/boss.next),o=trap.light
    const x=boss.x+boss.face*8,y=boss.y-37
    const mx=lerp(x,o.x,.5),my=lerp(y,o.y,.5)+28*(1-v)
    c.save()
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,o.x,o.y)
    c.strokeStyle='#580c2d';c.lineWidth=2.38;c.stroke()
    c.strokeStyle='#ff5160';c.lineWidth=1.47;c.stroke()
    c.setLineDash([5,4]);c.lineDashOffset=-t*86;c.strokeStyle='#ffedac';c.lineWidth=.75;c.stroke()
    c.restore()
    const radius=20+(1-v)*9
    ring(c,o.x,o.y,radius,'#661435',2.69)
    ring(c,o.x,o.y,radius,'#ff6161',1.67)
    ring(c,o.x,o.y,radius,'#ffe390',1.74,-Math.PI*.5,TAU*v-Math.PI*.5)
    for(let i=0;i<4;i++){
      const a=i*TAU*.25+t*2.65
      star(c,o.x+radius*Math.cos(a),o.y+radius*Math.sin(a),3.41,'#fff8d1',a)
    }
  }
  for(const o of g.room.objects){
    if(o.style!=='call'||o.kind!=='votive')continue
    const to=g.room.objects.find(k=>k.kind==='votive'&&k.require===o.value)
    if(!to)continue
    const d=sign(to.x-o.x),rise=Math.min(42,Math.abs(to.x-o.x)*.237)
    const pathY=(q:number)=>lerp(o.y,to.y,q)-4*q*(1-q)*rise
    const pathX=(q:number)=>lerp(o.x,to.x,q)
    const flight=g.lamps.replies.find(k=>k.from===o)
    const u=flight?sat(1+(g.time-flight.at)/beat):mod(t*.55,1)
    c.save();c.beginPath()
    c.moveTo(o.x,o.y)
    c.quadraticCurveTo((o.x+to.x)*.5,(o.y+to.y)*.5-rise*2,to.x,to.y)
    c.lineWidth=flight?1.46:.64
    c.strokeStyle=flight?'#ff9785':'#ffca967e'
    c.stroke()
    for(let i=0;i<3;i++){
      const q=.26+i*.24,x=pathX(q),y=pathY(q)
      diamond(c,x,y,1.55,'#e99679','#6c213b',.42,1.32)
    }
    if(flight){
      for(let j=7;j>0;j--){
        const v=sat(u-j*.048)
        ln(c,pathX(v),pathY(v),pathX(sat(v+.052)),pathY(sat(v+.052)),j>4?'#ff5b5b94':'#fff6c1',3.1-.32*j)
      }
      const x=pathX(u),y=pathY(u)
      glow(c,x,y,23,'#ff6736',.87)
      star(c,x,y,6.8,'#fffecf',u*1.45)
    }else if(!g.settings.light){
      star(c,pathX(u),pathY(u),Math.sin(u*Math.PI)*3.24,'#ffe8b0')
    }
    const age=.54-(g.pulses[to.id+'.arrive']||0)
    if(age<.54&&!g.settings.light){
      const a=sat(1-age/.54),x=to.x-d*(19+5*a),y=to.y+22-a*7
      const key='fei'+(age<.096?25:age<.21?26:27)
      sprite(c,key,x,y,d,.89,undefined,a*.69)
      sprite(c,key,x,y,d,.89,'#fea0a8',a*.26)
    }
    c.restore()
  }
}
export function paperLamp(c:Ctx,g:Game,o:ObjectDef,t:number){
  const lit=lampOn(g,o),pair=o.style==='call'||o.style==='next'
  const royal=o.style==='water'||o.style==='paper'
  const spent=o.value&&g.s.flags[o.value]
  const gift=o===g.lamps.spare,dim=g.settings.light
  const phase=Math.sin(t*2.43+o.x*.063)
  const rest=g.castLights[o.id]||0
  const tap=g.lamps.previous===o.id?g.time-g.lamps.last:5
  const close=lit&&canReachLamp(g,o)
  const x=o.x,y=o.y+(dim?0:phase*1.94+Math.sin(sat(tap/.28)*Math.PI)*7)
  const col=gift?'#ffc2ba':royal?'#ff7539':pair?'#ff9674':'#ffb940'
  const base=royal?'votiveRoyal':pair?'votivePair':'votiveDay'
  if(!lit&&!rest&&!pair&&!gift&&!g.s.flags.wick)return
  if(lit){
    glow(c,x,y,close?42:royal?41:34,col,close?.93:.53+phase*.043)
    if(!dim)glow(c,x,y-1,16,'#fff59c',.5)
  }
  if(o.style==='post'){
    const flying=g.pulses[o.id+'.pennant']||0
    const received=g.lamps.post.has(o.id)||spent
    const h=sat(1-flying/.57)
    const yy=y+17+phase*1.46-(flying?17*h*h:0)
    if(!received){
      ln(c,x,y+10,x-2.1,yy+2,'#e08e4c',.87)
      ln(c,x+.9,y+10,x-1.1,yy+2,'#ffe9b3',.57)
      sprite(c,'return'+[0,1,2,3,2,1][Math.floor(mod(t*5.2+o.x,6))],x,yy+10,1,.48)
    }else if(flying){
      sprite(c,'return'+Math.min(3,Math.floor(h*4)),x+35*h*h,yy+10,1,.48+.41*h,undefined,sat((1-h)*2.3))
    }else{
      diamond(c,x,y+16,2.74,'#bafff1','#144451',.78)
      star(c,x,y+16,2.12,'#ffffff')
    }
    if(close)glow(c,x,y+18,13,'#fff4d7',.36)
  }
  if(royal){
    for(const d of [-1,1])ribbon(c,x+d*9,y+6,t,d,18+phase*2)
  }
  c.save()
  c.translate(x,y)
  if(!dim)c.rotate(Math.sin(t*2+o.y)*.042)
  sprite(c,lit?base:'votiveNight',0,0,1,lit?1:pair?.98:.895,undefined,!lit&&!rest?.84:1)
  if(lit){
    if(!dim)glow(c,-1,1,9,'#ffbd47',.41+Math.sin(t*13+o.x)*.13)
    star(c,-1,0,close?4.42:1.97+phase*.65,'#fffbce')
  }
  c.restore()
  if(!dim&&lit){
    for(let j=0;j<3;j++){
      const u=mod(t*(.42+.11*j)+j/3+x*.69,1)
      const dx=(11+Math.cos(t*2+j+x)*2.6)*(j%2?1:-1)
      star(c,x+dx,y+10-u*27,Math.sin(u*Math.PI)*1.62,'#ffde87',t+u)
    }
  }
  const r=royal?18.53:15.87
  if(close){
    for(let i=0;i<4;i++){
      const a=i*TAU/4+.209+phase*.066
      ring(c,x,y,r+1,'#4b2137b9',2.45,a,a+1.10)
      ring(c,x,y,r+1,'#fff8c6',1.35,a,a+1.10)
      diamond(c,x+Math.cos(a)*(r+1),y+Math.sin(a)*(r+1),1.25,'#ffffff')
    }
  }
  if(rest>0||gift||o.style==='next'&&lit){
    const remaining=rest?1-rest/rekindle:gift?g.lamps.spareTime/(o.style==='promise'?5:3.6):(g.pulses[o.require!]||0)/4.6
    const a=-Math.PI*.5
    ring(c,x,y,r,'#351632a8',1.3)
    ring(c,x,y,r,rest?'#ffd9a4':'#ffbdab',.91,a,a+TAU*sat(remaining))
  }else if(royal&&spent){
    star(c,x,y-r-5,3.4,'#a1fff0')
  }else if(royal){
    diamond(c,x,y-r-5,2.45,'#ff4b35','#fff8cc',.93,1.28)
  }else if(pair&&!lit){
    star(c,x,y-1,3.38+phase,'#daafd5',.25)
  }
}
export function writing(c:Ctx,g:Game,o:ObjectDef,t:number){
  const a=g.lamps.sending!
  const q=smooth((a.age-penDown)/(lastStroke-penDown)),z=staging(g)!
  const u=sat(a.released/driftAway),up=u*u*(2-u)
  const s=z.side,dim=g.settings.light
  const x=o.x+u*(34+Math.sin(t*2.1)*11),y=o.y-z.y-up*167+(dim?0:Math.sin(t*3)*.56)
  const shrink=1-.72*up
  const fly=a.released>=0
  const v=smooth(a.age/.32)*sat((1-u)*1.79)
  // The air on the other side of the paper briefly holds her outline.
  const xx=o.x+s*20
  if(!z.absent){
    glow(c,xx,o.y-25,38,'#ffc59d',.22*v)
    sprite(c,'brush'+z.friend,xx,o.y,-s,1,undefined,v*(g.s.flags.safeHarbor?.99:.83))
    sprite(c,'brush'+z.friend,xx,o.y,-s,1,'#ffefce',v*(g.s.flags.safeHarbor?.021:.107))
  }else{
    for(let j=0;j<4;j++){
      const h=mod(j/4+t*.8,1)
      ellipse(c,xx,o.y-2,h*17,h*2.8,'#d7feff19')
      star(c,xx+5*Math.sin(t+j*3),o.y-5-h*33,1.75*(1-h),'#ffe7b7',h)
    }
  }
  c.save()
  c.translate(x,y);c.scale(shrink,shrink);c.globalAlpha*=sat((1-u)*9)
  glow(c,0,0,45,'#ffbe53',.57+.17*q)
  ribbon(c,0,11,t,-1,a.ready?12:18+23*u,up*19)
  sprite(c,'votiveDay',0,0,1,.97)
  if(!fly||u<.21){
    c.save()
    if(fly)c.globalAlpha*=1-smooth(u/.207)
    // Write the character in its actual stroke order. The tip of
    // each stroke carries one fleck of wet ink.
    const paper=gradient(c,-6,-4,5,8,'#d87826','#ffca65','#fff2b2','#ffdf83','#e47127')
    polygon(c,[-5.7,-5.5,-4.36,-6.51,4.36,-6.51,5.7,-5.5,5.7,4.04,4.9,5.13,-4.9,5.13,-5.7,4.04],paper,'#9c3f23',.48)
    ln(c,-5,-5.38,4.94,-5.38,'#e8782a',.27)
    ln(c,-5,4.55,4.94,4.55,'#d08429',.33)
    c.translate(0,-.47)
    const paths=[
      [-3.1,-3.9,-4.53,-1.4,-2.4,-1.6],[-2.1,-2.6,-4.4,.8,-1.91,.14],
      [-4.49,3.26,-1.9,2.08],[-.1,-3.91,-.1,3.88],[-1.82,-2.1,-.1,-2.1],
      [-1.82,-.15,-.1,-.15],[-1.82,2,-.1,1.85],[1.84,-3.88,1.84,4.02],
      [1.95,-2.1,4.17,-2.1],[1.95,-.15,4.17,-.15],[1.84,1.93,4.6,1.93]]
    c.save()
    c.transform(.89,.016,-.062,.91,.09,0)
    let hx=-3,hy=-3.9
    for(let i=0;i<paths.length&&i<q*paths.length;i++){
      const a=paths[i],n=a.length/2-1,progress=(q*paths.length-i)*n
      for(let k=0;k<n&&k<progress;k++){
        const j=k*2,f=sat(progress-k)
        hx=lerp(a[j],a[j+2],f);hy=lerp(a[j+1],a[j+3],f)
        const x0=a[j],y0=a[j+1],dx=hx-x0,dy=hy-y0
        const w=i===3||i===7?.383:.316,sx=dy*w/(Math.hypot(dx,dy)||1),sy=-dx*w/(Math.hypot(dx,dy)||1)
        polygon(c,[x0-1.19*sx,y0-1.19*sy,x0+sx*.62,y0+sy*.62,hx+sx*1.08,hy+sy*1.08,hx-sx*.84,hy-sy*.84],i%2?'#6a1629':'#842334')
      }
    }
    if(q>0&&q<1)star(c,hx,hy,1.33,'#fff',0,.18)
    c.restore()
    if(a.ready){
      glow(c,7,0,9,'#ffcf70',.63)
      star(c,7,-1,1.69,'#fffde9',q,.24)
    }
    c.restore()
  }
  if(fly&&!a.ready){
    // If he lets go a beat early her last stroke follows it up.
    const tail=19+35*smooth(u*3)
    c.beginPath();c.moveTo(0,7)
    c.bezierCurveTo(-6,17,Math.cos(t*4)*11,tail*.76,Math.sin(t*4.21)*12,tail)
    c.strokeStyle='#8a152e';c.lineWidth=1.08;c.stroke()
    c.strokeStyle='#ffd493';c.lineWidth=.39;c.stroke()
  }
  c.restore()
  if(!dim)for(let j=0;j<9;j++){
    const k=mod(u*3.5+j*.15,1)
    star(c,x+Math.sin(j*3+k*4)*9,y+11+k*19,k*1.97*sat(u*5),'#ffd786')
  }
}
export function lanternStand(c:Ctx,g:Game,o:ObjectDef,t:number){
  const x=o.x,y=o.y,f=g.s.flags
  const wave=Math.sin(2.7*t)
  if(o.style==='dock'){
    const n=3-unmoored(g.s).length,ready=n===3&&!f.gotSnips
    const h=y-4+wave*1.12
    ellipse(c,x,y-1,23,2,'#281026bf')
    for(let i=0;i<7;i++){
      const dx=mod(i*8.7+t*7,45)
      ln(c,x-24+dx,y-(i%3)*1.75,x-20+dx,y-(i%3)*1.75,'#91f1e8ba',.63)
    }
    if(ready)glow(c,x,h-9,34,'#ffe077',.58)
    if(n>1)sprite(c,'return2',x-12,h-3,-1,.52)
    if(n>2)sprite(c,'return3',x+12,h-3,1,.66)
    sprite(c,'return'+[0,1,2,3,2,1][Math.floor(mod(t*5.2,6))],x,h,1,n?.88:.65,undefined,n?1:.56)
    if(ready||!n)star(c,x,h-27,3.6+.92*wave,'#ffffca',t*.43)
  }else if(o.style==='window'){
    glow(c,x,y-34,52,'#65cfea',f.wick?.27:.6)
    sprite(c,'standWindow',x,y)
    c.save()
    clipRect(c,x-13.8,y-41,27,29)
    if(!f.parted||f.safeHarbor)sprite(c,'fei0',x-3,y+6,-1,.94,undefined,.58)
    const v=mod(t*.44,1)
    polygon(c,[x-17,y-61+v*69,x+16,y-75+v*69,x+16,y-69+v*69,x-17,y-51+v*69],'#baffff70')
    c.restore()
    for(let j=0;j<7;j++){
      const a=j+t*1.71,yy=y-10+Math.sin(a)*2.7-j*4.32
      ln(c,x+Math.cos(a)*10-3,yy,x+Math.cos(a)*10+4,yy,'#a5f9ff9e',.62)
    }
    star(c,x-.7,y-49,3.8+wave,'#ffeeaf',.14)
    if(!f.wick)sprite(c,'paperCrane',x+12,y-11+wave,1,.51)
  }else if(o.style==='wings'){
    sprite(c,'bolts',x+1,y,1,.87)
    sprite(c,'shears',x-6,y-33,-1,1.1)
    star(c,x-6,y-38,3.68,'#fffbcf')
  }else{
    sprite(c,'standBook',x-3,y)
    if(g.lamps.sending)return
    else if(!f.sentLamp){
      glow(c,x,y-41,35,'#ffb548',.51)
      sprite(c,'votiveDay',x-4,y-43+wave)
    }else sprite(c,'paperCrane',x-9,y-26+wave,1,.54)
  }
}
