import type {Stage} from './ui.ts'
import {forms,signs,colours,type Reeds} from './reeds.ts'
import type {Game} from './game.ts'
import {C,brush,keyText,text} from './letter.ts'
import {jewel} from './bookwork.ts'
import {avatar} from './actors.ts'
import {beat} from './companion.ts'
import {sat,TAU,W,H,FLOOR as F,mod,lerp,ease,smooth} from './math.ts'
import {type Ctx,snap,figure,star,sprite,icon,rect,ellipse,ln,diamond,glow,gradient,ring,clipRect,polygon} from './draw.ts'

function tuft(c:Ctx,x:number,y:number,t:number,k:number,d:number,s:number,a=1){
  c.save()
  c.translate(x,y)
  c.rotate(.045*Math.sin(t*1.87+x)+.031*Math.sin(t*3.8))
  sprite(c,'icon'+k,0,0,d,s,undefined,a)
  c.restore()
}
function seeds(c:Ctx,x:number,span:number,t:number,n:number){
  for(let i=0;i<n;i++){
    const u=mod(.031*t*(1+i%5*.22)+i*.721,1),dx=x+span*u
    const y=F-20-mod(41*i+u*84,118)+Math.sin(i*13+u*18)*7
    const a=sat(8*u)*sat(8*(1-u))
    c.save();c.translate(dx,y);c.rotate(-.75+.76*Math.cos(t*2+i))
    c.globalAlpha*=a*.78
    ellipse(c,0,0,1.1+i%3*.59,.75,'#ffedb5')
    ln(c,-2,0,-4,.25,'#fffbef',.44)
    c.restore()
  }
}
export function meetingPoint(c:Ctx,g:Game,t:number,cx:number){
  if(cx>207)return
  const x=104,a=g.partner
  tuft(c,x-16,F,t,76,1,.64,.93)
  tuft(c,x+24,F,t,77,-1,.47,.95)
  if(!a?.strike){
    const near=Math.abs(g.p.x-x)<18&&g.p.y>F-36,d=g.p.x<x?-1:1
    const u=mod(t,5.3)
    const pose=!g.s.flags.reedMatch&&u>3.9?u<4.12?53:u<4.85?54:55:u<2.18?1:0
    ellipse(c,x,F,13,2,'#0908199e')
    c.save();c.globalAlpha*=near?.5:1
    figure(c,'fei'+pose,x,F,d,1,.268)
    c.restore()
    if(!g.focus&&Math.abs(g.p.x-x)<290){
      const y=F-61+Math.sin(t*3)*1.5
      glow(c,x,y,14,'#ffa053',.6)
      icon(c,g.s.flags.reedMatch?73:75,x,y,17)
    }
  }
  tuft(c,x-26,F+1,t,78,1,.446)
  seeds(c,x-34,83,t,6)
}

function timing(c:Ctx,a:Reeds,col:string){
  const {wait:w,round:r}=a
  const x=r===1?222:r===2?242:181,y=196
  const gap=sat((w-.144)/1.064),lit=w<=.214&&w>=-.043
  const z=10.6+29*gap
  c.save();c.globalAlpha*=sat((1.59-w)*4.1)
  glow(c,x,y,z+11,col,lit?.69:.23)
  for(const j of [0,1]){
    const angle=Math.PI*j
    ring(c,x,y,z,'#0d132be2',2.5,angle+.16,angle+2.98)
    ring(c,x,y,z,lit?'#fffde5':col,1.04,angle+.16,angle+2.98)
  }
  ring(c,x,y,10.6,'#28122c',1.75)
  ring(c,x,y,10.6,col,1.08)
  for(const d of [-1,1])diamond(c,x+z*d,y,lit?2.89:1.75,'#2c172a',col,.8)
  if(lit){
    const v=sat((.214-w)/.134)
    for(const d of [-1,1])star(c,x+10.6*d,y,4+2.6*v,'#fff3c4')
  }
  if(r===1&&w<.86&&w>.086){
    for(let i=0;i<4;i++){
      const sx=190+i*13+mod(a.all*43,13)
      ln(c,sx,y+18,sx+4,y+21,col,1.23)
      ln(c,sx,y+24,sx+4,y+21,col,1.23)
    }
  }
  c.restore()
}

export function reedField(c:Ctx,a:Reeds,t:number){
  const g=a.g,col=colours[a.round],{x,d,cel}=a.fei
  const u=a.clock,met=a.state==='met',ready=a.state==='ready'
  const {x:fx,y:fy}=a.flower
  if(!g.settings.light){
    glow(c,132,100,58,'#ff9421',.19+.03*Math.sin(1.63*t))
    for(let i=0;i<41;i++){
      const v=mod(.157*i+t*.018,1),cy=115+v*90
      const cx=132+Math.cos(i*31+t*.964)*(6+v*33)
      const l=Math.sin(t*2.1+i*1.66)
      if(l<.065)continue
      c.save();c.globalAlpha*=l*.59
      rect(c,cx,cy,v*7+1.4,.49+v*.53,'#ffe8a7')
      if(i%8===0)star(c,cx,cy,3*l,'#fff4ba')
      c.restore()
    }
    const bx=61+mod(t*5,348),by=157+Math.sin(t*3)*1.5
    icon(c,74,bx,by,18,.94)
    ln(c,bx-13,by+4,bx+13,by+4,'#ffe9b374',.66)
    icon(c,74,bx,by+5,14,.22)
    seeds(c,-6,500,t,17)
  }
  for(const d of [1,-1]){
    const edge=d===1?0:W
    tuft(c,edge+10*d,F,t,76,d,1.21)
    tuft(c,edge+90*d,F,t,77,d,.776)
    tuft(c,edge+43*d,F,t,76,d,.72)
    tuft(c,edge+80*d,F,t,78,d,.54)
  }
  c.save()
  clipRect(c,0,0,W,F)
  if(ready)timing(c,a,col)
  c.restore()
  const fast=a.round===1&&Math.abs(a.wait)<.22
  if(fast){
    for(let i=3;i>0;i--)sprite(c,'fei26',x+11*i,F,d,1,'#ff596e',.36-.078*i)
    ln(c,x-41,F-29,x+71,F-29,gradient(c,x-41,F-29,x+71,F-29,'#ffeecd','#ff9a8d','#ff9a8d00'),1.34)
  }
  if(a.round===2&&met&&u<.44){
    const f=smooth(u/beat),start=lerp(172,fx-18,f),end=lerp(190,fx,f)
    star(c,end,F-28,6*sat((.44-u)*7),'#ffc1a3')
    ln(c,start,F-28,end,F-28,'#fff2d5',1.36)
    ln(c,start-8,F-26,end,F-28,'#f37049',.78)
  }
  ellipse(c,x,F,13,1.8,'#0508109b')
  figure(c,'fei'+cel,snap(x),F,d,1,.268)
  avatar(c,g,t)
  if(a.round!==1&&a.state!=='late'){
    const alpha=ready?1:sat(((a.round===2?beat:.68)-u)*12+1)
    if(alpha){
      c.save();c.translate(fx,fy);c.globalAlpha*=alpha
      glow(c,0,0,16,col,.45)
      c.rotate(Math.cos(a.time*7)*.35)
      icon(c,73,0,0,17.5)
      star(c,5,-4,2.7+Math.sin(12*t),'#ffefbe',2*t)
      c.restore()
    }
  }
  if(a.round===2&&met&&u>beat&&u<beat+.58){
    const v=sat((u-beat)/.58)
    c.save()
    c.globalAlpha*=sat((1-v)*2)
    glow(c,fx,fy,25,'#85ffcd',.71)
    star(c,fx,fy,18*(1-v),'#fff9cc',Math.PI*.25)
    for(let j=0;j<9;j++){
      c.save();c.translate(fx,fy);c.rotate(TAU*j/9+.11)
      const end=ease(v)*(37+j%4*9)
      polygon(c,[end*.55,0,end*.8,1.07,end,0,end*.8,-1.07],j%2?'#ffc088':'#afffe5')
      c.restore()
    }
    c.restore()
  }
  tuft(c,4,F+6,t,78,1,1)
  tuft(c,471,F+6,t,78,-1,1.07)
}
const leads=['看准飘来的芦花，金圈重合时 {parry} 格返','绯冲到红圈时，向右 {dash} 穿过她','看芦花落到绿圈，向左 {attack} 接住它']
const replies=['「好，接着。」','「换我站这边。」','「我接第二下。」']
export function reedScreen(ui:Stage){
  const a=ui.top.reeds!,c=ui.view,r=a.round,w=a.wait
  const col=colours[r],touch=ui.mobile&&ui.pad.device!=='pad'
  const met=a.state==='met',ready=a.state==='ready'
  const early=w>1.9
  c.save()
  const cover=1-sat((129-a.g.p.y)/50)*.67
  c.globalAlpha=cover
  rect(c,0,0,W,77,gradient(c,0,0,0,77,'#050a20fa','#070721eb','#100a2096','#03071800'))
  icon(c,75,22,19,22)
  brush(c,'芦花渡',39,19,13.28,C.vellum,'left',78,1.06)
  for(let i=0;i<3;i++){
    const active=i===r,done=i<r||active&&met
    const x=407+i*21
    diamond(c,x,19,active?6:4.82,done?colours[i]:'#1a1429',active||done?colours[i]:'#987f73',.91,1.32)
    if(active&&!met)star(c,x,19,2.64,colours[i])
    if(done)diamond(c,x,19,2.17,'#925239')
  }
  const title='第'+['一','二','三'][r]+'招   '+forms[r]
  brush(c,title,W/2,18,14.6,met?'#cbffe5':col,'center',140,.88)
  for(const d of [-1,1])jewel(c,'plume',240+d*63,18,28,10,.92,-d)
  const line=met?replies[r]:ready?a.assisted?'按住 '+signs[r]+'，绯会配合你的时机。':leads[r]:a.memo
  keyText(c,line,ui.pad,W/2,39,9.46,C.white,'center',288,true,'field')
  c.restore()
  if(ready&&!early&&w<=.73&&w>=-.092){
    const u=sat((.73-w)*8)*sat((w+.092)*11),cue=w<=.224
    const y=(r===2?77:141)+(.98-u)*6
    c.save();c.globalAlpha*=u
    rect(c,178,y-12,124,24,gradient(c,178,y,302,y,'#0e092000','#120c23eb','#140d24f2','#120c23eb','#0e092000'))
    keyText(c,signs[r],ui.pad,W/2,y,cue?11.65:10.23,cue?col:C.vellum,'center',101,true,'field')
    for(const d of [-1,1])star(c,240+d*(37+sat(w/.7)*16),y,cue?4.8:2.84,col)
    c.restore()
  }
  if(!ready&&met&&r===2&&a.clock>.48){
    const u=sat((a.clock-.48)*3.75)
    c.save();c.globalAlpha*=u*sat((2.45-a.clock)*3.7)
    const y=112+(1-u)*5
    rect(c,99,y-19,282,38,gradient(c,99,y,381,y,'#100e1e00','#130e23c9','#0c0a20ec','#130e23c9','#100e1e00'))
    jewel(c,'mercy',240,y-18,171,11)
    brush(c,a.perfect?'三剑 · 一气呵成':'三剑 · 合鸣',240,y,15.72,'#fff1c7','center',217,1.13)
    c.restore()
  }
  rect(c,0,236,W,34,gradient(c,0,236,0,H,'#03051800','#07091bed','#04061a'))
  if(touch){
    text(c,a.assisted?'按住提示的按键':'三次失手后可按住过招',240,256,8,C.vellum,'center',191)
  }else{
    text(c,a.assisted?'绯在等你 · 可按住按键':'不损失生命   ·   失手只重来这一招',18,257,8.28,C.vellum,'left',250,1.14)
    keyText(c,'{map} 重来这招     {menu} 返回长堤',ui.pad,461,257,8.45,C.gold,'right',195,true,'field')
  }
}
