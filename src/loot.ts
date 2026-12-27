import type {Ctx} from './draw.ts'
import type {Game} from './game.ts'
import {plate,snap,glow,star,ellipse,gradient,ln,polygon,sprite} from './draw.ts'
import {mod,TAU} from './math.ts'

// Pre-filter the die at the same density as battle sprites. The winding face
// is the ship on the currency in the bag and shop, including the milled edge.
const mint=new Map<number,HTMLCanvasElement>()
function strike(index:number){
  const existing=mint.get(index)
  if(existing)return existing
  const c=plate(14,14),coin=index>=0
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  c.translate(7,7)
  if(coin){
    const a=index/20*TAU
    const k=Math.cos(a),r=.47+3.18*Math.abs(k)
    const offset=Math.sin(a)*1.25
    const W=Math.min(4,r+.52)
    ellipse(c,0,0,W+.64,4.78,'#270f20')
    ellipse(c,-offset*.48,0,W,4.24,gradient(c,0,-4,0,4,'#fffad1','#efad4a','#6a3411','#ef9b30','#ffc05a'))
    if(Math.abs(offset)>.4){
      for(let i=-2;i<=2;i++){
        const y=i*1.27
        ln(c,-offset*.71,y,offset*.4,y-.15,i%2?'#ffdb77':'#663321',.38)
      }
    }
    if(Math.abs(k)>.112){
      const x=offset*.5
      c.save();c.translate(x,0);c.scale(k,1)
      ellipse(c,0,0,3.88,4.03,'#eca544')
      sprite(c,'icon43',0,3.73,1,.219)
      c.beginPath();c.ellipse(0,0,3.79,3.96,0,0,TAU)
      c.strokeStyle=gradient(c,-3,-2,3,4,'#fffcb0','#d48237','#864329','#fdbb53')
      c.lineWidth=.47;c.stroke()
      c.clip();c.translate(Math.sin(a)*5.84,0)
      polygon(c,[-3,5,2,-5,3.9,-5,-1.2,5],'#ffffd194')
      c.restore()
    }
  }else{
    const hp=index===-1,h=hp?4.35:5.08,scale=hp?.264:.279
    const name=hp?'icon40':'icon41'
    for(const [x,y] of [[-1,0],[1,0],[0,1],[0,-1]]){
      sprite(c,name,x*.656,h+y*.656,1,scale,'#0b101b')
    }
    sprite(c,name,0,h,1,scale)
    if(hp)ln(c,-3.14,-1.85,-2.3,-2.72,'#fff8ba',.59)
    else ln(c,-1.43,-.63,-.6,-2.35,'#ebffff',.52)
  }
  mint.set(index,c.canvas)
  return c.canvas
}
export function valuables(c:Ctx,g:Game,t:number){
  for(const d of g.drops){
    const coin=d.kind==='coin',hp=d.kind==='hp'
    const color=coin?'#ffca54':hp?'#ff777d':'#75dfff'
    const x=snap(d.x),y=snap(d.y+(d.age>.56&&Math.abs(d.vy)<18?Math.cos(t*6)*.93:0))
    const turn=Math.floor(mod(d.age*1.67+.183,1)*20)
    const key=coin?turn:hp?-1:-2
    const u=mod(d.age*1.26+.26,1)
    if(Math.abs(d.vx)>94||Math.abs(d.vy)>101){
      const X=x-d.vx*.045,Y=y-d.vy*.045
      ln(c,x,y,X,Y,gradient(c,x,y,X,Y,color+'c6',color+'00'),coin?1.23:2.46)
    }
    if(d.floor-d.y<19&&d.floor>=d.y)ellipse(c,x,d.floor+5.6,4,1,'#12061582')
    glow(c,x,y,coin?10:13,color,.38+.11*Math.sin(t*6))
    c.drawImage(strike(key),x-7,y-7,14,14)
    if(u<.56){
      const r=3.46*Math.sin(u/.56*Math.PI)
      star(c,x-2.16,y-2.42,r,coin?'#fffeb0':'#fffbef',-.139,.134)
    }
  }
}
