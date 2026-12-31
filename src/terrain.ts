import {headlandStone,headlandLedge,headlandWalls} from './lighthouse.ts'
import type { Ctx } from './draw.ts'
import { canvas, plate, detail, R, rect, clipRect, stroke, ln, line, dot, ellipse, ring, polygon, diamond, star, gradient, radial, glow, sprite, tile, images, darken } from './draw.ts'
import type { Room, Surface, Zone, Hazard, Platform } from './model.ts'
import { W,H,TAU,clamp,rnd,seed,mod,tint } from './math.ts'
import { zones } from './catalog.ts'
import { ground } from './builders.ts'

export interface Palette {ink:string;edge:string;shade:string;stone:string;chip:string;rim:string;top:string;trim:string;metal:string;void:string}
function scheme(ink:string,edge:string,shade:string,stone:string,chip:string,rim:string,top:string,trim:string,metal:string,abyss:string):Palette{
  return {ink,edge,shade,stone,chip,rim,top,trim,metal,void:abyss}
}
export const pal:Record<Zone,Palette>={
  quay:scheme('#080c1c','#0e1730','#182747','#283b60','#445c82','#738fb5','#b5d5e9','#bf8543','#664331','#101a38'),
  nave:scheme('#060f1a','#0d1e2c','#142e3c','#204857','#32717c','#72a6ad','#c0decb','#e8b75e','#936237','#072531'),
  garden:scheme('#0e0c1e','#1d1c30','#293045','#325160','#4e7680','#8bb3a5','#e4e8c2','#d7a670','#895465','#0e2030'),
  foundry:scheme('#0e0a18','#201424','#361e33','#573048','#92524c','#b38067','#f7c686','#ed923e','#8e4936','#2c0e23'),
  reef:scheme('#0a0c24','#111832','#172649','#293863','#494f8a','#7588b6','#b3d7e6','#99bdc1','#6374a1','#0a1737'),
  library:scheme('#110d1e','#21162d','#36213c','#553453','#785067','#b07882','#ffdaa4','#dfac5b','#875344','#25112f'),
  tower:scheme('#100e1d','#23182c','#31233f','#51375a','#82596c','#b7847c','#ffdfac','#f4bc57','#97523a','#1f162b'),
  opera:scheme('#100916','#240d22','#381330','#552242','#7c3357','#c76f84','#ffdfb4','#ffd690','#864753','#260f28'),
  palace:scheme('#051023','#102042','#203a65','#2d5187','#40689c','#62a2bc','#e6f7ff','#e8bd81','#9a414b','#102647'),
  zephyr:scheme('#081122','#172443','#243858','#37566c','#507691','#89b7c0','#faefd0','#e4bf75','#935c44','#132444'),
  lamplit:scheme('#110b20','#20122d','#30203d','#493152','#755068','#9c6b7b','#e7b5a1','#ecaa68','#894538','#24112e'),
  deep:scheme('#060814','#0d1022','#1d2034','#323650','#535b77','#99a2b7','#ecedeb','#d98983','#693354','#11142a')
}
function slab(c:Ctx,x:number,y:number,w:number,h:number,col:string,bright:string,shade:string,base:string){
  rect(c,x,y,w,h,col);rect(c,x,y,w,1,bright);rect(c,x,y,1,h,bright)
  rect(c,x+w-1,y+1,1,h-1,shade);rect(c,x,y+h-1,w,1,base)
}
function chain(c:Ctx,x:number,y:number,end:number,wide=1,color='#93663c'){
  y=Math.max(y,-36)
  if(end<=y)return
  const width=wide*3.59,h=width*8.3
  c.save();clipRect(c,x-width,y,width*2,end-y+.25)
  ln(c,x,y,x,end,'#04051e',Math.max(1,wide*1.91))
  for(let j=y;j<end;j+=h-.75)detail(c,'chain',x-width*.5,j,width,h,.71)
  ln(c,x-width*.245,y,x-width*.245,end,color+'45',.34)
  c.restore()
}
export function vine(c:Ctx,x:number,y:number,len:number,k:number,col:string,leaves:string,flower=false){
  let X=x
  const random=rnd(R(x*17+y*13+k*77))
  for(let i=0;i<len;i++){
    const px=R(x+Math.sin(i*.115+k)*2+i*.08*Math.sin(k*.32))
    line(c,X,y+i,px,y+i,col);X=px
    if(random()<.245){
      const d=signRand(random)
      line(c,px+d,y+i,px+4*d,y+i+2,leaves);line(c,px+d,y+i+1,px+3*d,y+i+2,col)
      if(flower&&random()<.4){
        ellipse(c,px+4*d,y+i+3,2,2,'#b54f72');rect(c,px+3*d,y+i+1,2,2,'#ffacab')
      }
    }
  }
}
const signRand=(rng:()=>number)=>rng()<.5?1:-1
function spiral(c:Ctx,x:number,y:number,r:number,p:Palette){
  for(const d of [-1,1]){
    ring(c,x+d*(r-1),y,r-1,p.ink,2)
    ring(c,x+d*(r-1),y,r-1,p.metal,.86)
    line(c,x,y-r+1,x+d*r,y-r+1,p.trim)
    rect(c,x+d*(r-1)-1,y-1,2,2,p.trim)
  }
  diamond(c,x,y,3,p.trim,p.ink,1,1.42)
}
function masonry(c:Ctx,p:Palette,x:number,y:number,w:number,h:number,random:()=>number){
  if(h<2||w<1)return
  c.save();clipRect(c,x,y,w,h);rect(c,x,y,w,h,p.ink)
  let row=0
  const colors=[p.shade,p.shade,p.edge,p.stone,tint(p.shade,p.stone,.58)]
  for(let yy=y;yy<y+h;){
    const hh=7+(random()*5|0)
    for(let xx=x-(row%2?12:0);xx<x+w;){
      const ww=14+(random()*13|0)
      const color=colors[random()*colors.length|0]
      slab(c,xx,yy,ww-1,hh-1,color,tint(color,p.chip,.26),p.edge,p.ink)
      for(let i=0;i<7;i++){
        rect(c,xx+2+(random()*(ww-5)|0),yy+1+(random()*(hh-3)|0),1+(random()*3|0),1,random()<.6?p.edge:p.shade)
      }
      if(random()<.27){
        const sx=xx+random()*8+3
        line(c,sx,yy,sx+2,yy+3,p.edge);line(c,sx+2,yy+3,sx,yy+6,p.ink)
      }
      xx+=ww
    }
    yy+=hh;row++
  }
  c.restore()
}
function arch(c:Ctx,x:number,y:number,w:number,h:number,p:Palette,dark=false){
  if(w<9||h<8)return
  const span=Math.min(h*.78,w*.74)
  c.save();c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+span)
  c.quadraticCurveTo(x,y+span*.48,x+w*.5,y);c.quadraticCurveTo(x+w,y+span*.48,x+w,y+span)
  c.lineTo(x+w,y+h);c.closePath();c.fillStyle=dark?p.ink:p.edge;c.fill()
  c.strokeStyle=p.ink;c.lineWidth=5;c.stroke();c.strokeStyle=p.stone;c.lineWidth=2.5;c.stroke()
  c.strokeStyle=p.chip;c.lineWidth=.85;c.stroke()
  c.clip();rect(c,x,y,w,h,gradient(c,x,y,x+w,y,p.edge,p.ink,p.ink,p.ink,p.edge))
  line(c,x+3,y+span-6,x+3,y+h,p.shade);line(c,x+w-3,y+span-5,x+w-3,y+h,p.shade)
  c.restore()
}
function pavement(c:Ctx,x:number,y:number,w:number,p:Palette,random:()=>number,metal=false){
  rect(c,x,y,w,11,p.ink)
  rect(c,x,y+1,w,6,p.shade)
  for(let xx=x;xx<x+w;){
    const n=Math.min(x+w-xx,(metal?17:10)+Math.floor(random()*(metal?3:14)))
    const base=random()<.45?p.chip:p.stone
    slab(c,xx,y+1,n-1,6,base,p.rim,p.shade,p.edge)
    rect(c,xx,y,n-1,1,random()<.83?p.top:p.rim)
    rect(c,xx+1,y+1,Math.min(n-1,4+random()*4),1,random()<.35?p.top:p.rim)
    rect(c,xx,y+4,n-1,1,p.shade)
    if(n>9){
      rect(c,xx+2,y+3,2,1,p.chip)
      rect(c,xx+random()*(n-7)+2,y+5,4,1,p.edge)
      if(metal){
        for(let j=1;j<n-4;j+=6)line(c,xx+j,y+5,xx+j+2,y+3,p.rim)
      } else {
        const k=R(xx+random()*(n-5))+2
        if(random()<.39){line(c,k,y+1,k-2,y+4,p.shade);rect(c,k-1,y,1,1,p.chip)}
      }
    }
    xx+=Math.max(1,n)
  }
  rect(c,x,y+6,w,1,p.edge)
  rect(c,x,y+7,w,1,p.rim)
  rect(c,x,y+8,w,1,p.shade)
  if(w>18)rect(c,x+2,y+10,w-4,1,p.stone)
}
// Deep masonry needs a visible base even when it hangs from the ceiling.
// Each tiled panel is drawn once into the room's cached foreground.
function relief(c:Ctx,r:Room,p:Palette,x:number,y:number,w:number,h:number){
  const bottom=y+h,glaze=r.zone==='palace'
  const a=glaze?'#183061':p.edge,b=glaze?'#2d5682':p.shade
  const cap=glaze?'#8cc8ed':tint(p.rim,p.chip,.48),d=glaze?'#7e6955':p.metal
  const lo=y+(glaze?11:44),hi=bottom-9
  const width=Math.max(1,w-10),across=Math.max(1,R(width/(glaze?23:38)))
  const rows=Math.max(1,R((hi-lo)/(glaze?24:44)))
  rect(c,x+1,lo,w-2,hi-lo,p.ink)
  for(let j=0;j<rows;j++){
    const sy=R(lo+(hi-lo)*j/rows),ey=R(lo+(hi-lo)*(j+1)/rows)
    const mid=R((sy+ey)/2)
    for(let i=0;i<across;i++){
      const sx=R(x+5+width*i/across),ex=R(x+5+width*(i+1)/across)
      const cx=R((sx+ex)/2),len=Math.min(10,Math.floor(Math.min(ex-sx,ey-sy)/2)-1)
      slab(c,sx,sy,ex-sx-1,ey-sy-1,a,b,p.edge,p.ink)
      if(len<4)continue
      if(glaze){
        diamond(c,cx,mid,len,p.edge,b,1)
        const petal=(i+j)%2?'#5487b8':'#4872af'
        for(const dir of [-1,1]){
          diamond(c,cx,mid+dir*R(len*.47),len*.36,petal,undefined,.6,1)
          diamond(c,cx+dir*R(len*.47),mid,len*.33,petal,undefined,1,.6)
          rect(c,cx+dir*(len-1),mid,1,1,'#9eb5ca')
          rect(c,cx,mid+dir*(len-1),1,1,'#9fbcd2')
        }
        diamond(c,cx,mid,1.73,'#deb172')
      }else{
        diamond(c,cx,mid,len,p.ink,b,1,1.25)
        diamond(c,cx,mid,len*.6,b,d,1,1.25)
        rect(c,cx-1,mid-1,2,2,p.chip)
      }
    }
  }
  // A glaze run catches a little light on the curved face of each pillar.
  if(glaze&&w<144){
    rect(c,x,lo,w,hi-lo,gradient(c,x,lo,x+w,lo,'#05132bc9','#62c5f517','#0a103642','#060a1c9c'))
  }
  rect(c,x,lo,w,hi-lo,gradient(c,x,lo,x,hi,'#05092183','#06132231','#04061977'))
  for(const side of [x,x+w-5]){
    slab(c,side,lo,5,bottom-lo-2,p.shade,cap,p.ink,p.ink)
    rect(c,side+2,lo,1,hi-lo,d)
    for(let j=lo+4;j<hi-4;j+=22){
      rect(c,side,j,5,4,p.ink);rect(c,side,j+1,5,1,d);rect(c,side+2,j+1,1,2,p.trim)
    }
  }
  for(const yy of [lo-2,hi]){
    rect(c,x,yy,w,2,p.ink);rect(c,x+1,yy,w-2,1,d)
  }
  slab(c,x,hi+2,w,7,p.edge,p.chip,p.ink,p.ink)
  for(let i=x+5;i<x+w-3;i+=7)rect(c,i,hi+4,3,1,d)
  rect(c,x+1,bottom-3,w-2,1,cap)
  rect(c,x+1,bottom-2,w-2,1,p.stone)
}
// Wide bases use the entire block. A narrower tide gauge repeats its
// central tracery below the brass moulding without elongating the pendulum.
function pier(c:Ctx,r:Room,s:Surface){
  const a=images.colonnade
  const i=r.zone==='quay'?0:r.zone==='reef'?1:r.zone==='foundry'?2:r.zone==='palace'?3:r.zone==='deep'?4:5
  const {x,y,w,h}=s
  const tx=(i*256+23)*a.width/1536,tw=210*a.width/1536
  const ty=35*a.height/1024,th=948*a.height/1024
  const len=Math.max(1,R(w/(h*.287))),unit=w/len
  const water=r.zone==='palace'
  c.save();clipRect(c,x,y,w,h)
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  for(let j=0;j<len;j++){
    const xx=x+R(unit*j),width=R(unit*(j+1))-R(unit*j)
    const over=width*.037
    const dh=Math.min(h,width*4.62)
    const part=(from:number,section:number,top:number,height:number)=>{
      c.drawImage(a,tx,ty+th*from,tw,th*section,xx-over,top,width+2*over,height)
    }
    if(dh<h-2){
      part(.62,.367,y+dh*.51,h-.51*dh)
      part(0,.567,y,dh*.567)
    }else part(0,1,y,h)
    rect(c,xx,y+3,width,h-3,gradient(c,xx,y+3,xx,y+h,'#06051923',water?'#0c215763':'#03133121','#02072180'))
  }
  ln(c,x,y+.47,x+w,y+.47,pal[r.zone].top,.95)
  c.restore()
}
export function staticSurface(c:Ctx,r:Room,s:Surface){
  const p=pal[r.zone],rand=rnd(seed(s.id))
  const {x,y,w,h}=s
  const metal=r.zone==='foundry'||r.zone==='tower'
  if(s.kind==='floor'||s.kind==='stone'){
    if(r.zone==='lamplit')return headlandStone(c,r,s)
    if(s.kind==='stone'&&h>=68&&images.colonnade)return pier(c,r,s)
    c.save();clipRect(c,x,y,w,h)
    masonry(c,p,x,y,w,h,rand)
    if(h>27){
      const n=Math.max(1,Math.round(w/(metal?50:61))),size=w/n
      for(let i=0;i<n;i++){
        const start=R(x+i*size)
        if(metal){
          rect(c,start+3,y+19,size-7,h-16,p.ink)
          for(let j=6;j<size-6;j+=7){
            line(c,start+j,y+19,start+j,y+h,p.metal)
            line(c,start+j+1,y+19,start+j+1,y+h,p.shade)
          }
          for(let j=0;j<2;j++)line(c,start+3,y+22+j,start+size-6,y+44+j,j?p.shade:p.chip)
          for(let j=0;j<2;j++)line(c,start+3,y+44+j,start+size-6,y+22+j,j?p.shade:p.chip)
          tile(c,'objects10',start+size*.5-8,y+25,16,16,1,.67)
        }else if (r.zone==='quay'&&['pier','wreck','rushes'].includes(r.scheme||'')){
          for(let j=0;j<3;j++){
            rect(c,start,y+19+j*8,size-1,6,p.edge);rect(c,start,y+20+j*8,size-1,1,p.stone)
            line(c,start+6,y+25+j*7,start+size-8,y+24+j*7,p.ink)
          }
          line(c,start+2,y+15,start+size-3,y+55,p.chip)
          for(let j=1;j<4;j++)line(c,start+2,y+15+j,start+size-3,y+55+j,p.shade)
        }else{
          arch(c,start+8,y+17,size-15,h-12,p)
          if(size>36)arch(c,start+13,y+21,size-25,h-19,p,true)
        }
        slab(c,start-3,y+13,8,h,p.shade,p.chip,p.edge,p.ink)
        line(c,start,y+14,start,y+h,p.stone)
        slab(c,start-6,y+14,14,5,p.stone,p.rim,p.shade,p.ink)
        slab(c,start-4,y+19,10,3,p.edge,p.metal,p.shade,p.ink)
        if(rand()<.45)diamond(c,start+1,y+16,2,p.trim,p.ink,.75,1.3)
      }
      rect(c,x,y+11,w,4,p.edge)
      rect(c,x,y+10,w,1,p.chip)
      for(let i=5;i<w-6;i+=12){rect(c,x+i,y+12,7,1,p.metal);rect(c,x+i+1,y+12,2,1,p.trim)}
      rect(c,x,y+14,w,1,p.ink);rect(c,x,y+15,w,1,p.stone)
    }
    for(let i=0;i<2;i++){
      const xx=x+(i?w-5:0)
      slab(c,xx,y+4,5,h,p.stone,p.chip,p.edge,p.ink)
    }
    pavement(c,x,y,w,p,rand,metal)
    rect(c,x,y+10,w,h-10,gradient(c,x,y+10,x,y+Math.min(44,h),'#02031600','#04071968','#020517da'))
    // Repeating relief ends precisely at the playable lip. The top row keeps
    // the local stone hue even where a different architectural style returns.
    const texture=images.masonry
    if(texture&&h>=21){
      const column={quay:['pier','wreck'].includes(r.scheme||'')?0:r.boss?2:1,nave:r.id==='vestry'?2:3,
        garden:r.scheme==='root'?10:4,foundry:5,reef:r.scheme==='cistern'?11:6,library:7,tower:8,opera:7,zephyr:2,palace:7,deep:r.id==='undertow'?10:9}[r.zone]
      const cellW=texture.width/3,cellH=texture.height/4
      const sx=column%3*cellW+2,sy=Math.floor(column/3)*cellH+2,tw=cellW-4,th=cellH-4
      const w0=metal?111:r.zone==='reef'?129:r.zone==='garden'?123:r.zone==='quay'?126:102
      const n=Math.max(1,R(w/w0)),unit=w/n
      c.imageSmoothingEnabled=true
      c.globalAlpha=.94
      for(let i=0;i<n;i++){
        const x0=R(i*unit),x1=R((i+1)*unit)
        c.drawImage(texture,sx,sy,tw,th,x+x0,y,x1-x0,Math.max(48,Math.min(64,h+4)))
      }
      c.globalAlpha=1
      rect(c,x,y+1,w,4,p.rim+'4a')
      rect(c,x,y,w,1,p.top+'bb')
      rect(c,x,y+4,w,1,p.ink+'86')
      rect(c,x,y+5,w,h-5,gradient(c,x,y+5,x,y+Math.min(55,h),'#02081a04','#05071837','#020317a6'))
      for(const edge of [x,x+w-1])rect(c,edge,y+1,1,h,p.ink+'9a')
    }
    if((h>=66||r.zone==='palace'&&h>37)&&w>=14){
      if(s.kind==='floor')c.globalAlpha=.48
      c.imageSmoothingEnabled=false
      relief(c,r,p,x,y,w,h)
    }
    c.restore()
    if(r.zone==='garden'||r.zone==='reef'){
      for(let i=3;i<w-3;i+=7+rand()*21){
        vine(c,x+i,y+5,rand()*35+6,rand()*10,p.shade,p.chip,r.zone==='garden'&&rand()<.46)
      }
    }
  }else if (s.kind==='ledge'){
    planking(c,r.zone,x,y,w)
  }
}
// The silhouette starts on the collision line. Allow for one stray rope
// knot on the timber tile. The white hairline means "land here" throughout.
export function planking(c:Ctx,zone:Zone|'lift',x:number,y:number,w:number){
  if(zone==='lamplit')return headlandLedge(c,x,y,w)
  const broken=zone==='garden'||zone==='reef'
  const n=Math.max(1,Math.ceil(w/135))
  const h=clamp((w/n)*.16,10.5,17.38)+(broken?1.25:0)
  const rim=zone==='lift'?'#ffe290':pal[zone].top
  for(let j=0;j<n;j++){
    const start=x+R(j*w/n),len=x+R((j+1)*w/n)-start
    detail(c,zone,start,y-(zone==='quay'?.46:0),len,h)
    ln(c,start+.93,y+.51,start+len-.93,y+.51,rim,.79)
    ln(c,start+1.87,y+1.94,start+len-1.87,y+1.94,'#03061d43',.56)
    // Two notches at either end stay recognisable in peripheral vision.
    for(const side of [start+2,start+len-2]){
      ln(c,side-1,y+.65,side+1,y+.65,'#fff4cd',.66)
    }
  }
}
const signFace=(rng:()=>number)=>rng()>.5?1:-1
export interface Emitter {kind:string;x:number;y:number;phase:number;size:number}
function railing(c:Ctx,x:number,y:number,width:number,k:string,height:number,alpha:number) {
  c.save();clipRect(c,x,y-height-2,width,height+3)
  const w=k==='harbor8'?R(height*1.25):R(height*1.78)
  for(let i=0;i<width;i+=w-1)tile(c,k,x+i,y-height,w,height,1,alpha)
  c.restore()
}
function bgProp(c:Ctx,k:string,x:number,y:number,h:number,ratio:number,a=.88,d=1,soft=.39){
  const w=h*ratio
  c.save()
  tile(c,k,x-w/2,y-h,w,h,d,a)
  if(soft>0){
    // Tint only the newly placed prop by drawing a pre-multiplied silhouette.
    const f=decoration(k,w,h,soft)
    if(d===-1){c.translate(x*2,0);c.scale(-1,1)}
    c.globalAlpha=a;c.drawImage(f,R(x-w/2),R(y-h),R(w),R(h))
  }
  c.restore()
}
const shades=new Map<string,HTMLCanvasElement>()
function decoration(k:string,w:number,h:number,a:number){
  const key=k+'-'+R(w)+'-'+R(h)+'-'+R(a*20)
  const old=shades.get(key);if(old)return old
  const c=plate(R(w),R(h));tile(c,k,0,0,R(w),R(h))
  c.globalCompositeOperation='source-in';c.globalAlpha=a
  rect(c,0,0,w,h,'#05091e');c.globalAlpha=1
  if(shades.size>148)shades.delete(shades.keys().next().value!)
  shades.set(key,c.canvas)
  return c.canvas
}
function columns(c:Ctx,r:Room,x:number,h:number,p:Palette,w=39){
  const q=x-w*.5
  for(let i=0;i<h;i+=131){
    bgProp(c,'harbor1',x,h-i,146,w/115,.98,1,.59)
    if(i>0) {
      slab(c,q+1,h-i-10,w-3,5,p.shade,p.chip,p.edge,p.ink)
      slab(c,q-1,h-i-5,w,3,p.edge,p.metal,p.ink,p.ink)
    }
  }
  rect(c,q+4,0,w-9,h,gradient(c,q,0,q+w,0,'#0b0d26a4','#01020c42','#030317d0'))
}
function parapet(c:Ctx,r:Room,p:Palette,x:number,y:number,w:number,random:()=>number) {
  if(w<48)return
  if(r.zone==='quay'&&['pier','wreck'].includes(r.scheme||'')){
    const n=Math.ceil(w/61)
    const posts=Array.from({length:n+1},(_,i)=>({
      x:x+i*w/n,h:22+random()*6,link:random()>.16,
      key:i%5===3?'netpost' as const:i%4===1?'fender' as const:'bollard' as const
    }))
    for(let i=1;i<posts.length;i++){
      const a=posts[i-1],b=posts[i]
      if(!a.link)continue
      const width=b.x-a.x
      c.save()
      c.translate(a.x,y-a.h*.69)
      c.transform(1,(a.h-b.h)*.69/width,0,1,0,0)
      detail(c,'hawser',0,0,width,12,.68)
      c.restore()
    }
    for(const post of posts){
      const w=post.h*(post.key==='netpost'?.71:post.key==='fender'?.618:.416)
      detail(c,post.key,post.x-w*.5,y-post.h,w,post.h,.88)
    }
  } else if(r.zone==='reef'||r.zone==='deep'){
    railing(c,x,y,w,'harbor9',26,.48)
  } else if(r.zone==='library')railing(c,x,y,w,'harbor9',22,.64)
  else railing(c,x,y,w,'harbor8',24,.82)
}

export function buildArchitecture(r:Room,lights:Emitter[],c=plate(r.w,r.h)){
  const p=pal[r.zone],rand=rnd(seed('facade'+r.id)),floor=ground(r)
  if(r.zone==='lamplit'){headlandWalls(c,r);return c.canvas}
  if(r.tune==='doorstep'||r.id==='mirrorhall'||r.id==='rushes'||r.id==='oriole')return c.canvas
  const kind=r.scheme||'spire',isArena=!!r.boss
  function light(k:string,x:number,y:number,size=38){lights.push({kind:k,x,y,phase:rand()*TAU,size})}
  function gas(x:number,y:number,h=76){
    bgProp(c,'harbor3',x,y,h,.428,1,1,.16)
    light('lantern',x,y-h*.684,46)
  }
  function candle(x:number,y:number,h=53){
    bgProp(c,'relics1',x,y,h,.54,1,1,.28);light('candle',x,y-h*.78,36)
  }
  function banner(x:number,y:number,h=99,d=1){bgProp(c,'relics0',x,y+h,h,.6,1,d,.27)}
  function chandelier(x:number,y:number,h=74) {
    chain(c,x,0,y-h,1,p.metal);bgProp(c,'relics2',x,y,h,.96,1,1,.29);light('candle',x,y-h*.45,55)
  }
  function cable(x:number,y:number,h:number){chain(c,x,y,h,1,p.metal)}
  function gear(x:number,y:number,d:number){light('gear',x,y,d)}
  for(const f of r.surfaces.filter(f=>f.kind==='floor')){
    const x=f.x+5,y=f.y,w=f.w-10
    if(isArena || ['shelter','colonnade','pier','market','gallery','bellhouse','arch','terrace','arena','wreck','stacks','trellis'].includes(kind)||rand()<.51)
      parapet(c,r,p,x,y,w,rand)
  }
  if(isArena){
    for(const d of [-1,1]){
      const x=W*.5+d*213
      if(r.zone==='garden'){
        bgProp(c,'relics5',x,89,136,1.06,.96,d,.33)
        bgProp(c,'relics4',x,floor,59,.91,.9,d,.48)
      }else if(r.zone==='quay'){
        bgProp(c,'harbor0',x,floor,157,.36,.95,d,.55)
        gas(x-d*31,floor,73)
      }else if(r.zone==='foundry'){
        bgProp(c,'relics10',x,floor,135,.8,1,d,.59)
        gear(x,35,87)
      }else if(r.zone==='reef'){
        bgProp(c,'relics7',x,floor,65,1.16,1,d,.22)
        cable(x,-5,93);bgProp(c,'objects3',x,103,48,.76,1,d,.57)
      }else if(r.zone==='opera'){
        bgProp(c,'velvet',x,116,143,.78,.98,-d,.22)
        candle(x-d*15,floor,57)
      }else if(r.zone==='zephyr'){
        cable(x,0,26)
        bgProp(c,'vane',x,105,88,.89,.94,-d,.34)
        gas(x,floor,66)
      }else if(r.zone==='deep'){
        bgProp(c,'harbor2',x,floor,85,.68,.89,d,.44)
      }else{
        columns(c,r,x,floor,p,38);banner(x-d*17,-11,128,-d);candle(x-d*32,floor,64)
      }
    }
    return c.canvas
  }
  if(r.zone==='quay'){
    if(r.id==='breakwater'){
      bgProp(c,'harbor6',-13,floor,257,.87,.94,1,.61)
      bgProp(c,'harbor4',26,floor+1,44,2.04,1,-1,.29);gas(67,floor,84)
      bgProp(c,'harbor5',306,floor+1,32,1.4,1,1,.38)
      bgProp(c,'harbor11',427,floor,42,.83,1,1,.48)
      detail(c,'fishsign',321,floor-33,28,33,.74)
      gas(465,floor,73)
      bgProp(c,'harbor7',647,floor,121,.98,.96,1,.49)
      detail(c,'winch',724,floor-45,47,45,.81)
      bgProp(c,'harbor6',844,floor,248,.85,.85,1,.54)
      cable(847,0,95)
    }else if(r.id==='masts'){
      bgProp(c,'harbor6',172,floor,224,.96,.82,-1,.42)
      bgProp(c,'harbor7',469,floor,146,.96,.97,1,.48)
      bgProp(c,'harbor5',544,floor,45,1.41,1,1,.37);gas(815,floor,78)
      detail(c,'cormorant',268,floor-77,54,77,.82)
      detail(c,'swinglamp',115,31,53,58,.73)
      light('lantern',155,75,37)
    }else if(r.id==='lantern'){
      for(const x of [65,420])bgProp(c,'harbor10',x,floor,194,.77,.86,x<100?-1:1,.51)
      candle(186,floor,64);candle(275,floor,49)
      detail(c,'niche',50,floor-98,35,98,.79)
      detail(c,'niche',398,floor-98,35,98,.79,-1)
    }else {
      for(let x=81;x<r.w;x+=242){
        bgProp(c,rand()<.5?'harbor10':'harbor7',x,floor,146,.94,.89,signFace(rand),.45)
        if(rand()<.6)gas(x+66,floor,65)
      }
      for(let x=205;x<r.w;x+=341)bgProp(c,'harbor5',x,floor,44,1.42,1,-1,.4)
    }
  }
  if(r.zone==='nave'){
    for(let x=44;x<=r.w+24;x+=r.w>W?274:392){
      columns(c,r,x,floor,p,52);banner(x,-27,149,x>200?1:-1)
    }
    if(r.id==='atrium'){
      for(const y of [201,476,725]){
        chandelier(69,y-83,61);chandelier(411,y-83,61)
        if(y>400){banner(23,y-201,111);banner(457,y-201,111,-1)}
      }
      bgProp(c,'harbor2',127,floor,91,.78,.94,1,.37)
      bgProp(c,'harbor2',372,floor,85,.78,.94,-1,.37)
      candle(189,floor,61);candle(282,floor,56)
    }else if(r.id==='market'){
      bgProp(c,'relics8',145,floor,124,.84,1,1,.38);chandelier(237,99,91)
      bgProp(c,'relics11',304,floor,70,.95,.98,-1,.38);light('fire',309,floor-32,45)
      bgProp(c,'harbor5',71,floor,46,1.48,.95,-1,.26)
    }else{
      for(let x=142;x<r.w;x+=257){
        if(rand()>.33)chandelier(x,82,54)
        bgProp(c,'harbor0',x+60,floor,136,.33,.9,-1,.45)
        candle(x-32,floor,58)
      }
    }
  }
  if(r.zone==='garden'){
    for(let x=23;x<r.w;x+=297){
      const face=signFace(rand)
      const h=190+rand()*77
      if(rand()<.46)bgProp(c,'relics6',x,floor,h,.7,.91,face,.49)
      else columns(c,r,x,floor,p,40)
      bgProp(c,'relics5',x+19,82+rand()*52,161,1.1,1,face,.29)
    }
    for(const f of r.surfaces)if(f.kind==='floor'){
      bgProp(c,'relics4',f.x+f.w*.78,f.y,rand()*32+36,.93,.97,signFace(rand),.39)
    }
    for(let x=0;x<r.w;x+=20+rand()*77)vine(c,x,-3,24+rand()*79,x,'#15313a','#4b7456',rand()<.47)
    if(kind==='shelter')bgProp(c,'harbor2',334,floor,102,.84,.93,-1,.49)
  }
  if(r.zone==='foundry'){
    for(let x=68;x<r.w;x+=195){
      const y=floor
      if(kind==='pistons'||rand()>.48){
        bgProp(c,'relics10',x,y,127,.77,.93,signFace(rand),.44)
        gear(x+45,y-132,64)
      } else {
        bgProp(c,'relics11',x,y,69,.86,.92,signFace(rand),.33);light('fire',x,y-23,51)
      }
      if(rand()>.41)gear(x,4,99)
      const len=70+rand()*72
      cable(x+32,0,len);bgProp(c,'objects3',x+32,len+18,36,.74,.93,1,.51)
    }
    if(r.h>H){
      for(const x of [47,420])for(const y of [172,449]){
        gear(x,y,106);bgProp(c,'relics10',x,y+53,176,.64,.88,x<90?1:-1,.63)
      }
    }
  }
  if(r.zone==='reef'){
    for(let x=33;x<r.w;x+=186){
      const d=signFace(rand)
      if(rand()>.55)bgProp(c,'harbor10',x,floor,147,.91,.77,d,.45)
      if(kind==='shelter'||rand()>.39)bgProp(c,'relics7',x+29,floor,58,.99,.92,d,.32)
      for(let i=0;i<5;i++)vine(c,x+i*10,-6,21+rand()*53,x+i*6,'#11203d','#193955')
    }
    if(kind==='shelter')gas(85,floor,92)
  }
  if(r.zone==='library'){
    for(let x=43;x<r.w;x+=250){
      if(rand()>.32||r.h>H)for(let y=floor;y>0;y-=170)bgProp(c,'relics8',x,y,172,.8,.95,1,.56)
      if(rand()<.6)columns(c,r,x-29,floor,p,36)
      if(x+125<r.w)chandelier(x+124,84,69)
      bgProp(c,'relics9',x+34,floor,34,1.24,1,1,.4);candle(x+89,floor,49)
    }
  }
  if(r.zone==='tower'){
    for(let x=30;x<r.w;x+=213){
      if(kind==='terrace'){bgProp(c,'harbor0',x,floor,128,.32,.94,-1,.56);gas(x+48,floor,69)}
      else {
        columns(c,r,x,floor,p,39)
        for(let y=36;y<floor;y+=208)gear(x+27,y,64+rand()*64)
        if(kind==='bellhouse')bgProp(c,'objects3',x+72,129,111,.76,.85,1,.38)
        else cable(x+89,0,floor)
      }
    }
  }
  if(r.zone==='opera'){
    for(const d of [-1,1]){
      const x=d<0?22:r.w-22
      bgProp(c,'velvet',x,117,145,.78,.98,-d,.31)
      if(kind==='shelter'||kind==='gallery'||r.h>H){
        for(let y=floor-38;y>108;y-=270)
          bgProp(c,'balcony',x,y,93,.97,.94,-d,.49)
      }
      candle(x-d*27,floor,52)
    }
    for(let x=165;x<r.w-92;x+=348){
      if(kind==='shelter'||r.w>W)chandelier(x,98+rand()*35,67)
      if(r.w>W){
        bgProp(c,'balcony',x+122,120,99,.96,.87,1,.6)
        if(rand()<.4)candle(x+46,floor,49)
      }
    }
    if(r.h>H){
      for(const x of [75,400]){
        cable(x,0,floor-53)
        gear(x,58,59)
        gear(x,408,72)
      }
    }
  }
  if(r.zone==='zephyr'){
    for(let x=49;x<r.w;x+=255+rand()*101){
      const h=111+rand()*74
      bgProp(c,'harbor0',x,floor,h,.29,.89,1,.5)
      bgProp(c,'vane',x+29,floor-h+62,74,.89,.94,1,.29)
      if(rand()<.61)gas(x+79,floor,64)
    }
    for(let x=121;x<r.w-60;x+=330){
      if(r.h>H||kind==='shelter'){
        cable(x,0,53)
        bgProp(c,'vane',x,119,75,.89,.91,1,.43)
      }
      bgProp(c,'harbor5',x+102,floor,32,1.47,.93,1,.51)
    }
    if(r.h>H)for(let y=105;y<floor;y+=224){
      gear(23,y,74);gear(r.w-23,y,74)
    }
  }
  if(r.zone==='deep'){
    for(let x=33;x<r.w;x+=337){
      bgProp(c,rand()<.65?'harbor10':'harbor2',x,floor,117,.91,.89,signFace(rand),.26)
      if(rand()<.49)banner(x+35,-24,117)
    }
  }
  // Thin platforms can be dropped through. Their chains, brackets and
  // vines explain what supports each one, without adding collision.
  for(const s of r.surfaces){
    if(s.kind!=='ledge'&&s.kind!=='bridge'&&s.kind!=='lift'&&s.kind!=='crumb')continue
    if(s.kind==='bridge')continue
    if(r.zone==='garden'&&s.kind==='ledge'){
      vine(c,s.x+7,s.y+2,18+rand()*31,s.x,p.stone,p.chip,true)
      if(rand()<.48)vine(c,s.x+s.w*.8,0,s.y,s.x+45,p.edge,p.stone)
    }else if(s.kind==='lift'){
      const x=s.x+s.w*.5
      ln(c,x,s.y+4,x+s.dx,s.y+s.dy+4,p.ink,3);ln(c,x,s.y+4,x+s.dx,s.y+s.dy+4,p.metal,1)
    }else if(s.kind!=='crumb'&&(rand()>.53||metallic(r))){
      for(const d of [s.x+7,s.x+s.w-7])cable(d,0,s.y)
    }else if(s.kind==='ledge'&&s.y<floor-15&&s.h<14){
      const x=s.x+s.w*.5,hh=Math.min(floor-s.y+10,87)
      for(const d of [-1,1]){
        line(c,x+d*(s.w*.5-5),s.y+5,x+d*5,s.y+25,p.edge)
        line(c,x+d*(s.w*.5-5),s.y+8,x+d*5,s.y+28,p.metal)
      }
      if(floor-s.y<137) {
        const pole=r.zone==='quay'||r.zone==='library'?'column':'niche'
        const h=floor-s.y-6,w=clamp(h*.238,14,22)
        detail(c,pole,x-w*.5,s.y+6,w,h,.7)
      }
    }
  }
  return c.canvas
}
function metallic(r:Room){return r.zone==='foundry'||r.zone==='tower'}

export function buildMasonry(r:Room,c=plate(r.w,r.h)){
  for(const s of r.surfaces)if(!s.key&&!s.period)staticSurface(c,r,s)
  return c.canvas
}
// Broken lanterns leave the physical support behind. A suspended lamp
// always attaches to the nearest platform or ceiling, including in shafts.
function mounts(c:Ctx,r:Room){
  const p=pal[r.zone]
  for(const o of r.objects){
    if(o.kind!=='lamp')continue
    const {x,y}=o
    let top=0,floor=r.h+99
    for(const s of r.surfaces){
      if(s.key||s.period||x<s.x||x>s.x+s.w)continue
      if(s.y+8<y-11)top=Math.max(top,s.y+8)
      if(s.y>y+11)floor=Math.min(floor,s.y)
    }
    if(floor-y>=49||(top>1&&y-top<72&&r.zone!=='quay')){
      chain(c,x,top,y-8,.62,p.metal)
      ring(c,x,y-9,1.52,p.trim,.48)
    }else{
      const h=floor-y-8.8
      const w=clamp(h*.43,9,13)
      const statue=r.zone==='nave'||r.zone==='library'||r.zone==='palace'
      const shape=statue?'plinth':r.zone==='quay'?'column':'niche'
      detail(c,shape,x-w*.5,y+8.8,w,h,.87)
      ln(c,x-w*.39,floor-.8,x+w*.39,floor-.8,p.trim,.48)
      ellipse(c,x,floor-.43,w*.54,.6,'#05051d8a')
    }
  }
}
export function makeRoomArt(r:Room){
  const lights:Emitter[]=[]
  const middle=buildArchitecture(r,lights)
  mounts(middle.getContext('2d')!,r)
  // Opaque platforms can share the architectural pass in dry rooms.
  // Water is drawn behind masonry, so wet rooms keep a second layer.
  const ground=r.pools?.length?buildMasonry(r):undefined
  if(!ground)buildMasonry(r,middle.getContext('2d')!)
  return {middle,ground,lights}
}

