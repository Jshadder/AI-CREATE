import type {Stage} from './ui.ts'
import type {BossKind,Mob} from './model.ts'
import {type Ctx,Inset,ln,rect,diamond,gradient,star,glow} from './draw.ts'
import {chasedRail,guardianMark,enamel,setting} from './metal.ts'
import {monsters,isBoss} from './catalog.ts'
import {sat,smooth,ease} from './math.ts'
import {C,caps,measure,rule,text} from './letter.ts'
import {phaseCuts} from './boss.ts'
import {advantage,againstArmour} from './balance.ts'
import {windNotice} from './readout.ts'

// Separate the life surface from its case. Rapid hits, lingering damage,
// armour changes and the capped balance meter never repaint the goldwork.
const x=110,y=249.54,w=260,h=5.46,Y=260.5
class Crown{
  face:Inset
  surface:Inset
  cuts:Inset
  size:number
  constructor(sz:number){
    this.size=sz
    this.face=new Inset(360,44,sz,60,226)
    this.surface=new Inset(264,10,sz,108,247)
    this.cuts=new Inset(264,15,sz,108,246)
  }
}
const instruments=new WeakMap<Stage,Crown>()

function casework(c:Ctx,kind:BossKind,tag:string){
  const name=monsters[kind].name
  const mid=y+h*.5
  rect(c,60,227,360,43,gradient(c,60,229,420,229,'#06091c00','#080e1d9e','#060717ec','#0a101fb6','#06091c00'))
  caps(c,name,240,238.39,10.26,C.vellum,'center',1.02,148)
  const span=Math.min(103,w*.5-measure(c,name,10.3)*.5-name.length*.5-7)
  for(const d of [-1,1]){
    const xx=d<0?x:x+w
    if(!tag||d===-1)rule(c,d<0?xx+2:xx-span-2,238.9,span,'#daa565',true)
    else{
      const center=xx-span*.5
      rule(c,xx-span-1.9,238.9,span*.5-16,C.edge)
      rule(c,center+14.6,238.9,span*.5-17,C.edge)
      const col=tag==='护甲'?C.gold:'#adf9fc'
      caps(c,tag,center-1,238.64,8.86,col,'center',1.04,25,'body',1.26)
    }
  }
  chasedRail(c,x,y,w,h,true)
  for(const d of [-1,1]){
    const xx=d<0?x:x+w
    glow(c,xx+d*10,mid,16,'#090919',.83)
    guardianMark(c,kind,xx+d*12,mid+1.08,26.11,d>0)
  }
  ln(c,x+1,Y,x+w-1,Y,'#040511',4.2)
  ln(c,x+1,Y,x+w-1,Y,'#382438',1.79)
  ln(c,x+1,Y+1.62,x+w-1,Y+1.62,'#a26548',.52)
  for(let i=0;i<=4;i++){
    const xx=x+1+(w-2)*i*.25
    if(i===0||i===4)setting(c,xx,Y,1.54,'#edab70',1.21)
    else ln(c,xx,Y+.11,xx,Y+1.59,'#ffe3adad',.68)
  }
}
function pins(c:Ctx,kind:BossKind,ratio:number){
  for(const cut of phaseCuts(kind)){
    const xx=x+w*cut
    ln(c,xx,y-.5,xx,y+h,C.ink,1.21)
    ln(c,xx+.55,y,xx+.55,y+h,'#ffeebd92',.42)
    setting(c,xx,y+h+.75,1.91,ratio>cut?'#ffd878':'#76132f',1.27)
  }
}
function balance(c:Ctx,b:Mob,t:number,reduced:boolean){
  const stun=advantage(b)
  const u=sat(b.stagger)
  const left=x+3
  const width=w-6
  if(u>0){
    const xx=left+width*u,full=againstArmour(b)
    const col=full?'#fff2d2':u>.83?'#fff09b':'#ffbf65'
    ln(c,left,Y,xx,Y,gradient(c,left,Y,xx,Y,'#b55f35','#f5ad60',col),1.8)
    ln(c,left,Y-.47,xx,Y-.47,'#fff9b9b9',.46)
    for(let i=1;i<4;i++){
      const at=x+1+(w-2)*i*.25
      if(xx>at)ln(c,at,Y-.7,at,Y+1,'#55211d',.81)
    }
    diamond(c,xx,Y,1.57,col,'#762814',.51,1.26)
    if(u>.83&&!reduced){
      const r=.48+.25*Math.sin(t*9)
      glow(c,xx,Y,9,'#ffd458',r)
      star(c,xx,Y,1.94+r*1.84,'#fffee4',.18)
    }
  }
  if(stun>0){
    // Blue closes from both sides. It has its own track to avoid losing the
    // existing gold progress on a parry, which does not reset balance.
    const yy=265.64,half=width*.5*stun
    ln(c,left,yy,left+width,yy,C.ink,3.71)
    ln(c,left,yy,left+width,yy,'#272347',1.21)
    const ice=gradient(c,240-half,yy,240+half,yy,'#9bfeff','#53baff','#d6fffa','#53baff','#9bfeff')
    ln(c,240-half,yy,240+half,yy,ice,1.69)
    for(const d of [-1,1])diamond(c,240+half*d,yy,2.04,'#edffff','#085177',.63,1.19)
  }
}

export function bossBar(ui:Stage){
  const {view:c,g,sz}=ui,b=g.boss
  if(!b||!isBoss(b.kind))return
  const fade=g.victory?sat(g.victory):ease(g.fightTime*3)
  const life=ui.vitals.enemies.get(b)
  if(!life||fade<=0)return
  c.save();c.globalAlpha*=fade
  const reduced=ui.settings.light||ui.settings.flash<=.15
  let a=instruments.get(ui)
  if(!a||a.size!==sz){a=new Crown(sz);instruments.set(ui,a)}
  const kind=b.kind
  const tag=b.stun>0?b.stunnedBy==='parry'?'格返':'失衡':againstArmour(b)?'护甲':''
  c.drawImage(a.face.redraw(kind+tag,d=>casework(d,kind,tag)),60,226,360,44)
  if(life.active||fade<1){
    enamel(c,x,y,w,h,life,reduced,fade)
    if(life.effect>0&&!reduced){
      for(const xx of [x-12,x+w+12])glow(c,xx,y+3.53,14,'#ff923e',life.effect*.57)
    }
  }else c.drawImage(a.surface.redraw(life.target+'|'+life.limit,d=>enamel(d,x,y,w,h,life,reduced)),108,247,264,10)
  c.drawImage(a.cuts.redraw(kind+b.phase,d=>pins(d,kind,life.ratio)),108,246,264,15)
  balance(c,b,ui.t,reduced)
  if(g.callout.time>0){
    c.save()
    c.globalAlpha*=sat(g.callout.time*3)
    rect(c,168,39,144,23,gradient(c,168,0,312,0,'#100b1f00','#180f21dd','#100b1f00'))
    text(c,g.callout.text,240,50,11.26,C.gold,'center',143,1.27)
    rule(c,194,59,92,C.rim)
    c.restore()
  }
  windNotice(ui,b)
  c.restore()
}
