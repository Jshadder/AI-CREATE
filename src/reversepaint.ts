import type {Stage} from './ui.ts'
import {type Ctx,ln,rect,gradient,diamond,ring,glow,star,backdrop,ellipse} from './draw.ts'
import {keyStrokes,type OtherHand} from './otherhand.ts'
import {replies} from './swordbook.ts'
import {avatar} from './actors.ts'
import {feiActor} from './nightpaint.ts'
import {C,brush,text,rule,keyText,caps} from './letter.ts'
import {jewel} from './bookwork.ts'
import {weapons,arts} from './catalog.ts'
import {hits} from './readout.ts'
import {sat,clamp,smooth,W,H,TAU} from './math.ts'

export function reverseActors(c:Ctx,r:OtherHand,t:number){
  const g=r.g,p=g.p,q=r.other.p,w=r.wait
  const col=r.move.art?arts[r.move.art].color:'#b1edf9'
  avatar(c,r.other,t)
  if(!r.settled&&w>-.22){
    const u=sat(w/.78),a=smooth(1-u)*smooth((w+.22)*7)
    c.save()
    c.globalAlpha=a
    const xx=clamp(q.x,28,W-28),yy=Math.max(60,q.y-64)
    const bright=w<.21
    if(!r.last){
      ring(c,xx,yy,6.6+u*15,C.gold,1)
      ring(c,xx,yy,6.6,'#ffeaad',.62)
      diamond(c,xx,yy,2.43,bright?C.white:col)
      if(bright)glow(c,xx,yy,17,C.gold,.8)
      const X=clamp(q.x+q.face*(r.move.art?73:21),16,464)
      const span=r.high?18:r.move.art?73:27
      const Y=221
      ln(c,X-span,Y,X+span,Y,gradient(c,X-span,Y,X+span,Y,col+'00',col,col+'00'),1.77)
      for(const d of [-1,1])diamond(c,X+d*span,Y,1.68,col)
    }else{
      ring(c,xx,yy,10.2,C.rim,.66)
      ring(c,xx,yy,10.2,C.gold,1.46,-Math.PI/2,-Math.PI/2+sat(w/.78)*TAU)
      star(c,xx,yy,5,C.gold,t)
    }
    c.restore()
  }
  if(r.move.art&&w>-.33&&w<.46){
    const d=r.face
    const h=q.y-21
    const X=q.x+16*d
    const amt=smooth((.14-w)/.18)
    c.save();c.globalAlpha=sat((.33+w)*4)
    glow(c,X,h,21,col,.83)
    star(c,X,h,9,col,t*3)
    const tip=X+131*d*amt
    if(amt){
      ln(c,X,h,tip,h,gradient(c,X,h,tip,h,col+'00',col),3.15)
      ln(c,X,h,tip,h,'#ffeeb5',.74)
      star(c,tip,h,8,C.white,t*7)
    }
    c.restore()
  }
  feiActor(c,{g,cast:0,ready:false,canKeep:false,drift:0},t)
  if(r.age<2.45&&!r.index){
    c.save();c.globalAlpha=sat((2.45-r.age)*4)
    text(c,'绯',p.x,p.y-64,8.7,'#ffcdad','center',68,1.8)
    diamond(c,p.x,p.y-54,2.68,C.gold,'#3f1218',.53,1.38)
    c.restore()
  }
}
function reading(ui:Stage,r:OtherHand){
  const c=ui.view,line=r.page!
  backdrop(c,line.art,0,0,W,H)
  rect(c,0,0,W,H,gradient(c,0,0,0,H,'#0a092676','#07091600','#07091600','#0e1022b1','#030516'))
  rect(c,0,174,W,96,gradient(c,0,174,0,270,'#05071c00','#060817cd','#050719ff'))
  brush(c,'半寸之外',24,20,12.3,C.vellum,'left',81,1.04,1.11)
  caps(c,'THE OTHER HAND',94,21,6.4,C.gold,'left',1.24,163,'roman',.91)
  if(r.result>=0)brush(c,keyStrokes[r.result],451,20,11.82,C.gold,'right',72,1.41,.8)
  jewel(c,'waxing',32,201,19)
  brush(c,line.who,50,201,12.62,C.gold,'left',82,.71,1.23)
  rule(c,60+line.who.length*15,201,386-line.who.length*15,C.rim)
  text(c,line.text.slice(0,r.visible),34,223,11.13,C.white,'left',412,.93,'diary')
  keyText(c,'{menu} 退出   {map} 跳过',ui.pad,28,252,7.64,C.silver,'left',208,true,'field')
  keyText(c,'{jump} 继续',ui.pad,450,252,8.19,C.vellum,'right',103,true,'field')
  ui.hit(0,0,W,H,()=>r.forward())
  ui.hit(0,235,73,35,()=>ui.back())
  ui.hit(73,235,95,35,()=>r.forward(true))
}
export function reverseScreen(ui:Stage){
  const r=ui.top.reverse!,c=ui.view
  if(r.story){reading(ui,r);return}
  hits(c,r.g,0,0,true)
  const touch=ui.mobile&&ui.pad.device!=='pad'
  rect(c,0,0,W,64,gradient(c,0,0,0,64,'#04081aef','#060817bc','#08051900'))
  if(!touch){
    brush(c,'半寸之外',21,18,11.87,C.vellum,'left',85,.84)
    text(c,r.own?'你的剑路':'旧剑谱',24,34,7.76,C.gold)
    keyText(c,'{map} 重试    {menu} 返回',ui.pad,457,18,7.82,C.gold,'right',142,true,'field')
    const marks=replies(r.parent)
    for(let i=0;i<3;i++)text(c,marks[i]?keyStrokes[i]:'···',382+29*i,35,7.95,marks[i]?C.mint:C.dusk)
  }
  const tint=r.caught?C.mint:r.lost?'#ff9083':C.gold
  const cue=r.last?(r.picked<0?'她的手　·　你的手':keyStrokes[r.picked]):weapons[r.move.weapon].name+'　·　'+r.title
  brush(c,cue,240,17.2,11.89,tint,'center',188,.59,1.02)
  rule(c,173,35,134,C.edge)
  for(let i=0;i<7;i++){
    const x=186+i*18
    diamond(c,x,35,4.93,C.night,i===r.index?tint:C.edge,.83)
    diamond(c,x,35,2.94,i<r.index?C.mint:i===r.index?tint:'#43344c')
    if(i===r.index)glow(c,x,35,11,tint,.53)
  }
  const y=touch?58:252
  rect(c,51,y-14,378,28,gradient(c,51,0,429,0,'#02071b00','#070a20dc','#0a0c23ef','#070a20dc','#03051600'))
  keyText(c,r.text,ui.pad,240,y,9.4,r.hint?tint:C.white,'center',touch?301:351,true,'field')
  if(r.last){
    if(r.picked>=0){
      const q=r.g.p
      brush(c,keyStrokes[r.picked],q.x,q.y-62,10.41,C.gold,'center',55,.87,1.3)
      diamond(c,q.x,q.y-51,2.28,C.gold)
    }
    const t=sat(r.wait/r.duration)
    for(const d of [-1,1])ln(c,240,y+10,240+d*125*t,y+10,C.gold,.74)
  }
}
