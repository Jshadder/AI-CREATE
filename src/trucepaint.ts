import type {Ctx} from './draw.ts'
import {snap,glow,figure,ellipse,polygon,star,ln,ring,dot,gradient} from './draw.ts'
import type {Mob} from './model.ts'
import {FLOOR,mod,sat} from './math.ts'
import {rapier,trucePose,porcelainOnStone} from './truce.ts'

// The last held pixel of the fall is also the first pixel of the NPC.
// A point of light stays on the guard until the player gives it back.
export function hilt(c:Ctx,x:number,y:number,d:number,angle:number,pulse:number){
  x=snap(x);y=snap(y)
  const a=sat(1-(FLOOR-y)/54)
  ellipse(c,x+d*8,FLOOR+.32,18*a,1.13,'#0804197f')
  c.save();c.translate(x,y);c.scale(d,1);c.rotate(angle)
  if(pulse)glow(c,0,-1,10.5,'#ff9754',.47*pulse)
  ln(c,-6,0,25,0,'#0e0417',2.67)
  ln(c,-6,0,-.23,0,'#c8934e',1.15)
  for(let i=1;i<=5;i++)ln(c,-i-.32,-.75,-i+.28,.71,'#473130',.55)
  polygon(c,[0,-1.18,26,.02,0,.93],gradient(c,0,0,25,0,'#f33447','#ff728e','#fb5341'))
  ln(c,0,-.61,24,-.08,'#ffe2c3',.49)
  dot(c,-6.75,0,1.43,'#a56a36');dot(c,-7,-.35,.71,'#fce9b8')
  ellipse(c,-1.13,-.45,2.79,2.27,'#903426')
  ring(c,-1.28,-.5,2.63,'#dd9a47',.92)
  ln(c,.32,-3.37,.62,2.01,'#ffe89e',.85)
  ln(c,-2.53,-2.35,-.63,1.67,'#ffd37e',.66)
  dot(c,-2,-1.04,.81,'#ffffd6')
  star(c,-1.4,-1.18,1.32+2.23*pulse,'#fff2b9',pulse)
  c.restore()
}
export function mask(c:Ctx,x:number,y:number,d:number){
  c.save();c.translate(snap(x+17*d),y-1.66);c.scale(d,1)
  ellipse(c,-.5,1.83,5.2,1.21,'#020116b3')
  polygon(c,[-4,-.83,-2,-2.27,1.25,-2.08,4.67,.93,1.41,1.83,-2.46,1.12],gradient(c,0,-2,0,2,'#f9ebdf','#d9bdd1','#956075'),'#19071b',.56)
  ln(c,-2,-1.79,1,-.23,'#702331',.72)
  ln(c,2,.63,4,.97,'#fff6d6',.57)
  c.restore()
}
export function truce(c:Ctx,m:Mob){
  const x=snap(m.x),y=snap(m.y)
  const t=m.dying,d=m.face
  const v=rapier(m)
  if(t<.63)glow(c,x,y-21,28,'#ff555c',.35*(1-t/.63))
  figure(c,'fei'+trucePose(t),x,y,d,1,.324)
  if(t>=1.563)mask(c,x,y,d)
  if(t>.78&&t<porcelainOnStone){
    const u=sat((t-.78)/.59)
    star(c,x+d*(u<.44?15:18),y-(u<.44?26:29),2.73*Math.sin(u*Math.PI),'#ffe7be',u)
  }
  hilt(c,v.x,v.y,d,v.angle,t>.47?Math.max(0,1-(t-.47)*3.47):.1)
}
export function promiseSword(c:Ctx,x:number,y:number,d:number,t:number){
  mask(c,x,y,d)
  const period=mod(t,2.18)
  const a=Math.pow(Math.max(0,Math.sin(period*3.13)),3)
  hilt(c,x+d*20,y-2.42,d,.046,a)
}
