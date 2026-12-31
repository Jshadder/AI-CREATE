import type {Ctx} from './draw.ts'
import {glow,gradient,ln,snap,star,diamond,ellipse,polygon} from './draw.ts'
import type {Weapon,Attack,Particle} from './model.ts'
import type {Game} from './game.ts'
import {weapons} from './catalog.ts'
import {bladePoints} from './cels.ts'
import {sat,smooth,lerp,ease,mod,clamp} from './math.ts'
import {strikeStart,strikeEnd} from './timing.ts'

// The sweep follows the heel pivot until the action is cancelled. Continuous
// curves between the drawn keys make the edge readable at 30 and 120 Hz alike.
// Three pigment steps keep it visible against a white window or black masonry.
const pigment:Record<Weapon,[string,string,string]>={
  fork:['#782942','#ffa744','#fff6cb'],needle:['#134981','#56c8ff','#d7faff'],
  tutor:['#8b3c16','#ffb526','#fffac1'],sabre:['#932431','#ff7139','#ffdd76'],
  dirge:['#a52723','#ff5e14','#ffcf51'],coral:['#95285a','#ff3e76','#ffb9ba'],
  baton:['#711c8e','#df6dff','#ffe2ff'],bluefin:['#1c298b','#178dff','#83ffff'],
  reed:['#1f6357','#63e9a2','#fff4bf'],
  snips:['#9a3a27','#ffa946','#fffee1'],
  glass:['#12697a','#50e0d7','#b9fffa']
}

type Cut=Attack['kind']
type Trace={cx:number;cy:number;rx:number;ry:number;first:number;last:number;skew:number}
export function orbit(kind:Cut,reach:number):Trace {
  // Extrema match the extended side of strikeBox. The near end runs under
  // the guard, clearing the player's face when striking close to a wall.
  switch(kind){
    case 'upper':return {cx:6,cy:-26,rx:26,ry:reach+.5,first:.06,last:-2.38,skew:.105}
    case 'rise':return {cx:9,cy:-24,rx:reach-6,ry:25,first:1.38,last:-1.69,skew:.03}
    case 'finish':case 'counter':
      return {cx:12,cy:-22,rx:reach+(kind==='finish'?2:6),ry:22,first:-1.46,last:1.52,skew:.17}
    case 'low':return {cx:9,cy:-10,rx:reach-2,ry:10,first:-1.27,last:1.31,skew:.14}
    default:return {cx:11,cy:-19,rx:reach-9,ry:15,first:-1.35,last:1.37,skew:.18}
  }
}
function scatter(c:Ctx,w:Weapon,x:number,y:number,ang:number,s:number,hot:string,i:number) {
  const [,metal,edge]=pigment[w]
  const dx=Math.cos(ang)*s,dy=Math.sin(ang)*s
  if(w==='coral'){
    ellipse(c,x,y,1.65*s,.97*s,i%2?edge:metal,ang)
    ln(c,x,y,x+dx,y+dy,'#fff9de',.55)
  }else if(w==='bluefin'){
    ellipse(c,x,y,s*1.14,s*.75,metal,ang)
    ellipse(c,x+.3,y-.35,s*.81,s*.46,hot,ang)
  }else if(w==='glass'){
    polygon(c,[x-dy*.45,y+dx*.45,x-dx,y-dy,x+dy*.8,y-dx*.8,x+dx*2.6,y+dy*2.6],i%2?hot:metal)
  }else if(w==='baton'&&i%3===0){
    ellipse(c,x,y,1.6*s,s,edge,-.34)
    ln(c,x+s,y,x+s,y-4*s,hot,.54)
    ln(c,x+s,y-4*s,x+2.5*s,y-3.54*s,edge,.54)
  }else if(w==='dirge'||w==='sabre'){
    polygon(c,[x,y,x+dx*2-dy*.7,y+dy*2+dx*.7,x+dx*5,y+dy*5,x+dx*1.3+dy*.7,y+dy*1.3-dx*.7],metal)
    ln(c,x+dx,y+dy,x+dx*2.6,y+dy*2.6,hot,.7)
  }else{
    if(i%3)diamond(c,x,y,s*.84,edge)
    else star(c,x,y,s*1.9,hot,ang,.14)
  }
}

function sweep(c:Ctx,w:Weapon,path:Trace,u:number,heavy:boolean,beat:boolean,detail:number,foe?:string){
  const [shade,metal,edge]=foe?['#872344',foe,'#fff3cf']:pigment[w]
  const gild=beat?'#ffde66':edge
  const {cx,cy,rx,ry,first,last,skew}=path
  const t=sat(u),enter=ease(t*1.95)
  const start=.73*t*t-.115
  const finish=.57+.439*enter+.096*t
  const width=(heavy?8.6:w==='sabre'||w==='dirge'?7.1:5.35)*(.81+.32*Math.sin(Math.PI*t))
  const alpha=c.globalAlpha*sat((1-u)*4.1)*(.85+.15*sat(u*12))
  const XX=(v:number,n=0)=>cx+Math.cos(lerp(first,last,v))*(rx+n)+Math.sin(lerp(first,last,v))*skew*7
  const YY=(v:number,n=0)=>cy+Math.sin(lerp(first,last,v))*(ry+.66*n)
  const hotX=XX(.48),hotY=YY(.48)
  const metalToTip=gradient(c,XX(start),YY(start),XX(finish),YY(finish),shade+'11',metal,gild,'#fffee2')
  const tip=gradient(c,XX(start),YY(start),XX(finish),YY(finish),gild+'00',gild,'#fffffb','#fffffe',edge+'22')
  const crest=Math.sin(t*Math.PI)
  glow(c,hotX,hotY,20+width*1.5,metal,.37*(1-t))
  const N=detail>.6?25:13
  function trail(a:number,b:number,outer:number,size:number,opacity:number,col:string|CanvasGradient,broken=0){
    if(b<=a+.005)return
    c.globalAlpha=alpha*opacity
    c.beginPath()
    for(let i=0;i<=N;i++){
      const v=i/N,angle=lerp(first,last,lerp(a,b,v))
      const x=cx+Math.cos(angle)*(rx+outer)+Math.sin(angle)*skew*7
      const y=cy+Math.sin(angle)*(ry+.66*outer)
      if(!i)c.moveTo(snap(x),snap(y))
      else c.lineTo(snap(x),snap(y))
    }
    for(let i=N;i>=0;i--){
      const v=i/N,angle=lerp(first,last,lerp(a,b,v))
      const h=outer-size*(Math.sin(v*Math.PI)*(.75+.66*v))*(1-broken*mod(i*.483,1))
      c.lineTo(snap(cx+Math.cos(angle)*(rx+h)+Math.sin(angle)*skew*7),snap(cy+Math.sin(angle)*(ry+.66*h)))
    }
    c.closePath();c.fillStyle=col;c.fill()
  }
  trail(start,finish,1,width*2.71,.26,metalToTip,.28)
  trail(start-.07,finish+.06,2.1,width*.71,.62,shade)
  trail(start-.064,finish+.04,1.56,width*1.2,.87,metalToTip,.13)
  trail(start-.018,finish,.56,width*.59,1,tip)
  trail(start+.18,finish-.06,-width*1.4,width*.28,.56,metalToTip,.42)
  if(detail>.3){
    trail(start-.017,finish-.061,-width*.87,.95,.82,gild)
    trail(start+.13,finish-.082,3.05,.65,.76,'#fffee9')
  }
  if(w==='fork'||w==='glass'||w==='baton'||heavy||beat){
    const n=w==='baton'?3:w==='glass'?2:1
    for(let i=0;i<n;i++){
      const gap=i*2.03
      trail(start-.07,finish-.153-i*.04,-5-gap-width*.67,(w==='glass'?2.59:1.33)+.48*crest,.81,tip)
    }
  }
  c.globalAlpha=alpha
  const striking=lerp(.505,.86,enter)
  const xx=XX(striking),yy=YY(striking)
  glow(c,xx,yy,16,metal,.47)
  star(c,xx,yy,(heavy?6.8:4.55)*(.53+.44*crest),gild,lerp(first,last,striking)+.26,.112)
  star(c,xx,yy,3.4,'#ffffff',lerp(first,last,striking)-.57,.125)
  const count=detail*(w==='dirge'||w==='coral'||heavy?13:7)
  for(let i=0;i<count;i++){
    const life=sat((t-.185*mod(i*.382,1))*1.36)
    if(life<=0||life>=1)continue
    const v=.09+.61*mod(i*.657,1)+life*.24
    const z=(i%2?1:-1)*(3+mod(i*.89,1)*9+life*10)
    const s=.62+.51*Math.sin(i*17.8)
    const a=lerp(first,last,v)+1.38
    c.globalAlpha=alpha*sat(Math.sin(life*Math.PI)*1.54)
    scatter(c,w,XX(v,z),YY(v,z)+life*life*5,a,s+.31,gild,i)
  }
}

function thrust(c:Ctx,w:Weapon,u:number,y:number,len:number,heavy:boolean,beat:boolean,detail:number){
  const [shade,metal,edge]=pigment[w]
  const a=c.globalAlpha*sat((1-u)*3.1)
  // The tip flashes where a hit becomes possible. A receding wake follows
  // the withdrawal, without sending a separate projectile through the target.
  const start=8+smooth(u)*.56*len
  const end=len-.5-Math.max(0,u-.33)**2*7
  const width=(heavy?5.2:3.3)*(1-.77*u)
  const high=beat?'#ffdf6d':'#fffef7'
  const shaft=gradient(c,start,0,end,0,shade+'00',metal,edge,high)
  c.globalAlpha=a
  glow(c,end-5,y,heavy?20:15,metal,.65)
  polygon(c,[start,y-width*2,end-7,y-width,end+1.5,y,end-7,y+width,start,y+width*2],shaft)
  polygon(c,[start,y,end-9,y-.9,end+1.38,y,end-9,y+.9],high)
  const rx=3.5*(1-u)+.05,ry=(heavy?10:8)*Math.sin(.24+u*2.72)
  const loc=end-6-u*10
  c.strokeStyle=edge;c.lineWidth=.69
  c.beginPath();c.ellipse(loc,y,rx,ry,.17,-1.42,1.47);c.stroke()
  for(let k=-1;k<=1;k+=2){
    polygon(c,[end,y,end-11,y+k*width*1.6,end-6,y+k*width*.44],edge)
    ln(c,loc-20,y+ry*.58*k,end-8,y+ry*.41*k,shaft,.7)
    if(w==='tutor'||heavy){
      ln(c,loc-13,y+k*5,loc+8,y+k*3,edge,1.02)
      ln(c,loc-11,y+k*6,loc+9,y+k*3.75,metal,.46)
    }
  }
  star(c,end,y,(heavy?7.4:5.1)*(1-u*.69),high,.194,.13)
  for(let i=0;i<detail*8;i++){
    const life=sat(u*1.51-.47*mod(i*.718,1))
    if(!life||life===1)continue
    const xx=end-(u*.4+.36)*mod(i*.65,1)*36
    const yy=y+(i%2?1:-1)*(.77+mod(i*.381,1)*8*life)
    c.globalAlpha=a*Math.sin(life*Math.PI)
    ln(c,xx,yy,xx-8+life*8,yy+(i%2?1:-1),edge,.74)
    if(i%3===0)diamond(c,xx,yy,.9,high)
  }
}

export function swordWind(c:Ctx,g:Game,n:number,x:number,y:number) {
  const p=g.p,a=p.swing
  if(!a||!a.fired||a.kind!==p.pose)return
  const w=a.weapon??g.s.weapon
  const detail=g.settings.light?0:clamp(g.settings.particles,0,1)
  const start=strikeStart(a.kind),u=(a.t/a.duration-start)/(strikeEnd-start+.107)
  const k=a.kind
  const heavy=k==='finish'||k==='counter'
  const reach=weapons[w].reach
  c.save();c.translate(x,y);c.scale(a.dir,1)
  if(k==='dive'||k==='fall'){
    const tip=bladePoints[n]||bladePoints[20]
    const [,metal,edge]=pigment[w]
    const X=tip[2],Y=tip[3]
    const power=k==='dive'?1:.72
    c.globalAlpha*=power
    glow(c,X,Y,15,metal,.66)
    for(const sign of [-1,1]){
      const length=16+11*power+Math.sin(g.animTime*17)*4
      const gradient1=gradient(c,0,Y-length,0,Y+8,metal+'00',metal+'8e',edge)
      polygon(c,[X,Y+9,X+sign*11,Y-length,X+sign*2,Y-26],gradient1)
      ln(c,X,Y+9,X+sign*4,Y-2,edge,.72)
    }
    star(c,X,Y+5,4,edge,.18)
  }else if(u>=-.0001&&u<1){
    const thrusting=w!=='dirge'&&(k==='low'||a.ground&&(w==='needle'||w==='tutor'||w==='reed')&&(k==='cut'||heavy))
    if(thrusting){
      const h=clamp(bladePoints[n]?.[3]??-28,k==='low'?-18:-31,k==='low'?-10:-25)
      thrust(c,w,u,h,reach+(k==='low'?7:heavy?k==='finish'?14:18:2),heavy,a.accent,detail)
    }else sweep(c,w,orbit(k,reach),u,heavy,a.accent,detail)
  }
  c.restore()
}

export function monsterEdge(c:Ctx,x:number,y:number,angle:number,d:number,r:number,h:number,t:number,col:string,bold:boolean){
  c.save();c.translate(x,y);c.scale(d,1);c.rotate(angle)
  const path={cx:0,cy:0,rx:r,ry:h*.79,first:-1.41,last:1.42,skew:.35}
  sweep(c,'sabre',path,t,bold,false,.68,col)
  c.restore()
}

export function duetBlade(c:Ctx,f:Particle,u:number) {
  c.save();c.translate(f.x,f.y+22);c.scale(f.angle<0?-1:1,1)
  sweep(c,'sabre',orbit('finish',f.size),u,true,true,1)
  c.restore()
}
