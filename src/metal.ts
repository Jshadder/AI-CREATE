// Gilt settings of the mariners' instruments. Coordinates are in the 480x270
// stage, but these marks are drawn on the full-resolution type layer.
import type {Ctx} from './draw.ts'
import {diamond,dot,glow,gradient,images,ln,polygon,rect,ring,star,small,seal,type Plate} from './draw.ts'
import {sat,smooth,tint,TAU,lerp} from './math.ts'
import type {Meter} from './vitals.ts'

const fittings={
  bezel:[6,45,372,422],rose:[392,46,370,420],flask:[828,45,309,398],
  glass:[1212,45,309,398],socket:[2,540,380,436],bird:[400,539,354,447],
  skull:[770,584,379,343],sand:[1197,542,296,414]
} as const
type Fitting=keyof typeof fittings
// At two or three pixels across an engraved rim, straight bilinear
// sampling drops highlights. Prefilter the icons once per target size.
const cutouts=new Map<string,Plate>()
export function goldwork(c:Ctx,k:Fitting,x:number,y:number,h:number,a=1,w?:number) {
  const s=images.insignia
  if(!s||a<=0)return
  const [sx,sy,sw,sh]=fittings[k]
  const width=w||h*sw/sh
  const bucket=h>36?204:h>22?144:h>14?92:58
  const key=k+bucket
  let v=cutouts.get(key)
  if(!v){
    const r=small(bucket*sw/sh,bucket)
    r.imageSmoothingEnabled=true;r.imageSmoothingQuality='high'
    r.drawImage(s,sx,sy,sw,sh,0,0,r.canvas.width,r.canvas.height)
    v=seal(r)
    cutouts.set(key,v)
  }
  const before=c.globalAlpha
  c.globalAlpha*=sat(a)
  c.drawImage(v,x-width/2,y-h/2,width,h)
  c.globalAlpha=before
}
export function lacquer(c:Ctx,x:number,y:number,w:number,h:number){
  return gradient(c,x,y,x+w,y+h,'#562c22','#ebb372','#ffebbe','#9c613b','#ffe2a0','#8b5138','#461c20')
}
export function setting(c:Ctx,x:number,y:number,r:number,color:string,a=1.28){
  const gold=gradient(c,x,y-r*a,x,y+r*a,'#ffeec0','#da9653','#7e482d','#ffc771')
  diamond(c,x,y,r+.76,'#07091a','#080918',.34,a)
  diamond(c,x,y,r,gold,'#ffe2a1',.22,a)
  diamond(c,x,y,r*.76,'#100d1c',undefined,0,a)
  diamond(c,x,y,r*.59,gradient(c,x,y-r*.59,x,y+r*.59,tint(color,'#ffefcf',.55),color,tint(color,'#210523',.75),color),undefined,0,a)
  dot(c,x-.13*r,y-.35*r,.14*r,'#fff4d5')
}
function quill(c:Ctx,x:number,y:number,d:number,size:number) {
  c.save();c.translate(x,y);c.scale(d*size,size)
  c.beginPath()
  c.moveTo(0,-1);c.bezierCurveTo(3,-3,7,-3,13,-2.3)
  c.bezierCurveTo(10,-2,8,-1.4,7,-.39)
  c.lineTo(10.5,-.59)
  c.bezierCurveTo(7,-.03,6,.81,4.8,1.12);c.lineTo(7.37,.86)
  c.bezierCurveTo(4.72,2.21,2.69,2.61,0,1.7)
  c.closePath();c.lineWidth=1.3;c.strokeStyle='#100b14';c.stroke()
  c.fillStyle=gradient(c,0,-2.78,.1,2.31,'#fed792','#ae774a','#fff3bb','#8c5133','#f7c97e')
  c.fill();ln(c,.28,.21,8.4,-1.44,'#57282a',.48)
  ln(c,1,.44,5.6,-.72,'#ffe7a8',.39)
  c.restore()
}
const inlay={
  life: ['#ffac8d','#ff5b59','#da283b','#9b112d','#54092a','#c72e40'],
  resonance: ['#d2ffff','#73d6f9','#328dd4','#2455a2','#173573','#388ace'],
  enemy: ['#fff1bb','#f4895a','#ca4139','#a52c39','#661a36','#cc4e4c'],
  boss: ['#ffada0','#fd5368','#d42254','#981539','#510c26','#b8334d'],
  experience: ['#ffefb0','#f7bf67','#bf793f','#9d562d','#753827','#c68734']
}
export function chasedRail(c:Ctx,x:number,y:number,w:number,h:number,leftCap=false,rightCap=true){
  const mx=x+w
  const trim=gradient(c,x,y-1.67,x,y+h+1.65,'#ffecbb','#78432f','#190f1a','#754732','#2b1720','#bb8048','#753e2a')
  c.fillStyle='#040610'
  c.fillRect(x-2,y-2.04,w+4,h+4.57)
  c.fillStyle=trim;c.fillRect(x-1,y-1.36,w+2,h+2.72)
  ln(c,x,y-1.08,mx,y-1.08,'#ffe5aa',.46)
  ln(c,x,y+h+.82,mx,y+h+.82,'#efb76a',.4)
  const gold=gradient(c,x,y-3,mx,y-3,'#e4af74','#ffefa1','#a17441','#ffdd93','#965f39')
  for(const d of [-1,1]){
    if(!(d<0?leftCap:rightCap))continue
    const xx=d===1?mx:x,yy=y+h/2
    const k=h/2+1.62
    polygon(c,[xx-d*4,yy-k,xx+d*2.3,yy-k,xx+d*11,yy,xx+d*2.3,yy+k,xx-d*4,yy+k],trim,'#080918',.65)
    polygon(c,[xx-d*1.3,y-.7,xx+d*2.27,y-.7,xx+d*7,yy,xx+d*2.27,y+h+.7,xx-d*1.3,y+h+.7],'#050615',gold,.5)
    quill(c,xx+d*3,yy,d,k*.155)
  }
}
export function enamel(c:Ctx,x:number,y:number,w:number,h:number,m:Meter,reduced=false,opacity=1,divisions=0){
  const palette=inlay[m.style]
  const gain=m.delta>0
  const aura=m.style==='resonance'?'#80eaff':gain?'#8bffcf':'#ffbc7a'
  const fade=m.effect*(reduced?.34:1)
  const front=x+w*sat(m.ratio)*opacity
  const echo=x+w*sat(m.echo/m.limit)*opacity
  const stop=x+w*sat(m.target/m.limit)*opacity
  const from=x+w*sat(m.from/m.limit)*opacity
  c.fillStyle=gradient(c,x,y,x,y+h,'#0c0510','#221927','#352438','#130e1d')
  c.fillRect(x-.3,y-.56,w+.6,h+1.12)
  if(echo>front+.12){
    c.fillStyle=gradient(c,x,y,x,y+h,'#fffadd','#ffbf7a','#e87a4c')
    c.fillRect(front,y,echo-front,h)
  }else if(stop>front+.12){
    c.fillStyle=gradient(c,front,y,stop,y,aura+'bd',aura+'40',aura+'21')
    c.fillRect(front,y,stop-front,h)
    ln(c,stop-.25,y,stop-.25,y+h,aura,.49)
  }
  if(front>x){
    c.fillStyle=gradient(c,x,y,x,y+h,...palette)
    c.fillRect(x,y,front-x,h)
    ln(c,x,y+.53,front,y+.53,'#fff3dd87',.36)
    ln(c,x,y+h*.47,front,y+h*.47,'#ffffff1a',.34)
    if(gain&&fade>0&&front>from){
      c.save()
      c.globalAlpha*=fade
      c.fillStyle=gradient(c,from,y,front,y,aura+'0b',aura+'72',aura+'bb')
      c.fillRect(from,y,front-from,h)
      c.restore()
    }
    ln(c,front-.41,y+.14,front-.41,y+h-.14,palette[0],.74)
  }
  for(let i=1;i<divisions;i++){
    const q=x+w*i/divisions
    const big=i%2===0
    ln(c,q,y+h+.25,q,y+h-(big?1.88:1.2),'#240e16b8',.74)
    ln(c,q+.36,y+h+.2,q+.36,y+h-(big?1.68:1),'#fff7d49c',.42)
  }
  if(fade>0){
    c.save();c.globalAlpha*=fade
    const lead=gain?front:echo,mid=y+h*.47
    glow(c,lead,mid,gain?17:11,aura,.62)
    ln(c,lead,y-1,lead,y+h+1,'#ffffe3',1)
    star(c,lead,mid,h*(gain?1.04:.81),'#fffde5',.17)
    if(gain&&!reduced&&m.style==='life'){
      for(let i=1;i<=6;i++){
        const a=m.age*1.78+i*.137
        const u=a%1
        const xx=Math.max(x,lead-18*u)
        const yy=mid+Math.cos(i*73)*(1+7*u)
        star(c,xx,yy,(1-u)*1.71,'#e4ffef',a)
      }
    }
    c.restore()
  }
}

const crests={
  warden:0,orchid:1,anvil:2,siren:3,scribe:4,keeper:5,twin:6,eclipse:7,
  prima:8,alcyon:9,chilong:10,lampholder:11
} satisfies Record<import('./model.ts').BossKind,number>
export function guardianMark(c:Ctx,kind:keyof typeof crests,x:number,y:number,size:number,flip=false){
  const n=crests[kind],atlas=images.houseSeals
  if(!atlas)return
  c.save()
  c.imageSmoothingEnabled=true
  c.translate(x,y)
  if(flip)c.scale(-1,1)
  c.drawImage(atlas,(n%4)*192,(n>>2)*192,192,192,-size*.5,-size*.5,size,size)
  c.restore()
}
