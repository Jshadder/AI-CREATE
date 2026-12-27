import {ornaments,type Ornament} from './binding.ts'
import {type Ctx,images,canvas,ln,rect,gradient,diamond,ring,dot,star,clipRect} from './draw.ts'
import {sat,mod,TAU} from './math.ts'

type Corner='sea'|'tower'|'ruby'|'quill'
const cache=new Map<string,HTMLCanvasElement>()
// Render at an intermediate size to hang on to the thin brass lines at
// 720p. Reuse the same mip at all three scene settings.
function texture(key:Ornament,wide:number){
  const [x,y,w,h]=ornaments[key]
  const size=Math.min(w,wide>290?1050:wide>133?700:wide>75?428:wide>43?244:wide>23?122:wide>13?73:52)
  const label=key+size
  const old=cache.get(label)
  if(old)return old
  const c=canvas(size,Math.round(h*size/w))
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  c.drawImage(images.binding,x,y,w,h,0,0,c.canvas.width,c.canvas.height)
  cache.set(label,c.canvas)
  return c.canvas
}
export function jewel(c:Ctx,k:Ornament,x:number,y:number,w:number,h=0,opacity=1,face=1){
  if(!images.binding||opacity<=0||w<=0)return
  const src=texture(k,w)
  if(!h)h=w*src.height/src.width
  c.save();c.globalAlpha*=sat(opacity);c.imageSmoothingEnabled=true
  c.translate(x,y);c.scale(face,1)
  c.drawImage(src,-w/2,-h/2,w,h)
  c.restore()
}
export function clasp(c:Ctx,k:Corner,x:number,y:number,d:number,e:number,size:number,alpha=1){
  if(!images.binding)return
  const src=texture(k,size)
  const dx=k==='ruby'?.095:k==='tower'?.073:k==='quill'?.106:.067
  const dy=k==='ruby'?.111:k==='tower'?.128:k==='quill'?.086:.076
  c.save();c.translate(x,y);c.scale(d,e)
  c.imageSmoothingEnabled=true;c.globalAlpha*=alpha
  c.drawImage(src,-dx*size,-dy*size,size,size*src.height/src.width)
  c.restore()
}
export function corners(c:Ctx,k:Corner,x:number,y:number,w:number,h:number,s:number,alpha=1){
  const size=Math.min(h*.414,w*.387,s)
  for(const d of [-1,1])for(const e of [-1,1])clasp(c,k,x+(d<0?w:0),y+(e<0?h:0),d,e,size,alpha)
}
// Leave the centre blank for lettering. The crossguard belongs on the
// left, aligned with the cursor, while the tail travels with the highlight.
export function ribbon(c:Ctx,x:number,y:number,w:number,h:number,alpha=1){
  if(!images.binding||w<4||h<2)return
  const source=texture('sash',Math.max(w,291)),W=source.width,H=source.height
  const e=Math.min(w*.26,h*2)
  c.save()
  c.globalAlpha*=alpha
  c.imageSmoothingEnabled=true
  const copy=(start:number,stop:number,at:number,width:number)=>
    c.drawImage(source,W*start,0,W*(stop-start),H,at,y-h*.489,width,h*1.94)
  copy(0,.18,x,e)
  copy(.18,.408,x+e-.16,w-e*2+.34)
  copy(.82,1,x+w-e-.18,e+.18)
  c.restore()
}
export function glint(c:Ctx,x:number,y:number,w:number,t:number){
  const u=mod(t,4.88)/1.12
  if(u>=1)return
  const X=x+w*u,a=Math.sin(u*Math.PI)
  c.save();c.globalAlpha*=a*.87
  ln(c,X-11,y,X+11,y,gradient(c,X-11,0,X+11,0,'#fff1bc00','#fff2d4','#fffffe00'),.76)
  star(c,X,y,1.3+1.38*a,'#fffae0',t*.42)
  c.restore()
}
// Fine engraved groove with a highlight only above, as on the brass HUD.
export function fillet(c:Ctx,x:number,y:number,w:number,h:number,tone='#cda76a'){
  const a=gradient(c,x,y,x+w*.34,y+h,'#ffe2a6',tone,'#694332','#d8aa64','#806347')
  c.lineJoin='miter'
  c.strokeStyle='#010416';c.lineWidth=1.42;c.strokeRect(x,y,w,h)
  c.strokeStyle=a;c.lineWidth=.52;c.strokeRect(x,y,w,h)
  ln(c,x+.81,y+.91,x+w-.77,y+.91,'#ffe4ad2b',.51)
  ln(c,x+.92,y+h-.85,x+w-.62,y+h-.85,'#190d21',.69)
}
export function rosette(c:Ctx,x:number,y:number,r:number,t:number,a=.55){
  c.save();c.translate(x,y);c.globalAlpha*=a
  ring(c,0,0,r,'#e4c586',.44)
  ring(c,0,0,r*.956,'#e4c58679',.35)
  ring(c,0,0,r*.787,'#e4c5866c',.41)
  c.rotate(t*.04)
  for(let i=0;i<36;i++){
    c.rotate(TAU/36)
    const major=i%3===0
    if(major){
      diamond(c,0,r*.864,r*.034,'#cfaa6c')
      if(i%9===0)star(c,0,r,r*.094,'#ffdea1')
    }else ln(c,0,r*.815,0,r*.886,'#f7d08c8f',.49)
  }
  c.restore()
}
