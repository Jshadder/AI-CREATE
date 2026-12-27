import type {Game} from './game.ts'
import type {Platform} from './model.ts'
import {type Ctx,plate,glow,ln,TEXELS} from './draw.ts'
import {sat,clamp,rnd,seed} from './math.ts'

type Piece={path:Path2D,x:number,y:number,vx:number,vy:number,w:number,delay:number,rim:[number,number,number,number]}
type Broken={texture:HTMLCanvasElement,pieces:Piece[]}
const mosaics=new WeakMap<Platform,Broken>()

// One irregular grid shared by neighbouring fragments. At time zero their
// union is exactly the last intact sprite, including its gilding and badge.
function breakUp(p:Platform,draw:(c:Ctx)=>void){
  const {x,y,w,h,rupture}=p,from=rupture!
  const texture=plate(w+12,h+12)
  texture.translate(6-x,6-y)
  draw(texture)
  const random=rnd(seed(p.key||'slab'))
  const cols=Math.max(2,Math.round(w/23)),rows=Math.max(2,Math.round(h/28))
  const grid=Array.from({length:rows+1},(_,j)=>
    Array.from({length:cols+1},(_,i)=>[
      x-6+(w+12)*(i+(i&&i<cols?.56*(random()-.5):0))/cols,
      y-6+(h+12)*(j+(j&&j<rows?.53*(random()-.5):0))/rows
    ]))
  const pieces:Piece[]=[]
  const sideways=h>w
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const vertices=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]]
    if(random()<.5)vertices.push(vertices.shift()!)
    for(const k of [0,2]){
      const [a,b]=vertices[k],[d,e]=vertices[k+1],[f,g]=vertices[2-k]
      const X=(a+d+f)/3,Y=(b+e+g)/3,dx=X-from.x,dy=Y-from.y
      const distance=Math.hypot(dx,dy)
      const path=new Path2D()
      path.moveTo(a,b);path.lineTo(d,e);path.lineTo(f,g);path.closePath()
      const speed=1.17-.67*sat(distance/99)
      const vx=sideways?from.away*(48+random()*151):clamp(dx*1.75,-108,108)+124*(random()-.5)
      const vy=sideways?-57+clamp(dy,-85,86)+101*(random()-.5):32+121*random()
      pieces.push({path,x:X,y:Y,vx:vx*speed,vy:vy*speed,w:(random()-.5)*21,
        delay:.00053*distance,rim:[a,b,f,g]})
    }
  }
  return {texture:texture.canvas,pieces}
}

export function fracture(c:Ctx,g:Game,p:Platform,draw:(c:Ctx)=>void){
  if(!p.rupture||p.switchedAt===undefined)return
  const t=g.time-p.switchedAt
  if(t<0||t>.48||!g.settings.particles||g.settings.light){mosaics.delete(p);return}
  let a=mosaics.get(p)
  if(!a){a=breakUp(p,draw);mosaics.set(p,a)}
  const {texture,pieces}=a
  const edge=p.breakable==='ram'?'#c7f8ff':p.kind==='seal'?'#efeaff':'#ffefb4'
  for(const f of pieces){
    const age=Math.max(0,t-f.delay)
    const alpha=sat(1-(age-.107)*3.95)
    if(!alpha)continue
    c.save()
    c.globalAlpha*=alpha
    c.translate(f.x+f.vx*age,f.y+f.vy*age+225*age*age)
    c.rotate(f.w*age)
    c.scale(Math.cos(f.w*age*.53),1-age*.77)
    c.translate(-f.x,-f.y)
    c.clip(f.path)
    c.drawImage(texture,p.x-6,p.y-6,texture.width/TEXELS,texture.height/TEXELS)
    if(age<.211)ln(c,...f.rim,edge,.76)
    c.restore()
  }
  if(t<.147)glow(c,p.rupture.x,p.rupture.y,34,edge,(1-t/.147)*.86)
}
