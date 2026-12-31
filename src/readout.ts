import type {Stage} from './ui.ts'
import type {Game} from './game.ts'
import type {Msg,Mob} from './model.ts'
import {lanternLens} from './sending.ts'
import {combatNumber} from './figures.ts'
import {bossName} from './boss.ts'
import {sat,smooth,clamp,ease} from './math.ts'
import {type Ctx,Inset,icon,rect,glow,gradient,ln,star,polygon,ring,dot,diamond} from './draw.ts'
import {setting,goldwork} from './metal.ts'
import {C,brush,text,caps,keyText,measure} from './letter.ts'
import {crest} from './landmarks.ts'
import {jewel} from './bookwork.ts'
import {balanced,clearance} from './caption.ts'
import {boxes} from './letterspace.ts'

const loud=new Set(['格返','应剑','合击','失衡'])
export function hits(c:Ctx,g:Game,cx=0,cy=0,practice=false){
  if(!g.pops.length)return
  const opt=g.settings,quiet=opt.light
  const inFight=g.fight||!!g.victory
  const avoid=practice?{top:63,bottom:219,left:63,right:63}:
    {top:g.callout.time>0?63:g.roomTitle>0&&!inFight?32:9,
      bottom:inFight?221:237,left:g.p.streak>=4?74:46,right:inFight?40:opt.minimap?(g.s.bearing&&opt.guide?57:43):12}
  const all=boxes(g.pops,cx,cy,avoid,quiet)
  c.save()
  for(const {n,x,y,u} of all){
    c.globalAlpha=sat(4.5*(1-u))
    if(combatNumber(c,n.text,x,y,n.size,n.color,u,quiet))continue
    const size=n.size*(1+(quiet?0:Math.max(0,1-u*5)*.091))
    if(loud.has(n.text)||n.text.startsWith('合鸣')){
      const r=n.text.length*size*.47+5
      rect(c,x-r-5,y-size*.78,r*2+10,size*1.53,gradient(c,x-r-5,y,x+r+5,y,'#03092000','#150b29c8','#120c20dc','#110d29bd','#040c2000'))
      if(!quiet&&u<.46){
        const s=2.4*(1-u*2.1)
        star(c,x+r*.77,y-4,s,n.color,u*1.68)
        ln(c,x-r,y+size*.63,x+r,y+size*.63,gradient(c,x-r,y,x+r,y,n.color+'00',n.color,n.color+'00'),.52)
      }
      brush(c,n.text,x,y-.16,size*1.07,n.color,'center',118,.55,1.29)
    }else text(c,n.text,x,y,size,n.color,'center',118,1.48)
  }
  c.restore()
}
export function chain(ui:Stage,cx:number,cy:number){
  const {view:c,g,s}=ui,p=g.p
  if(p.streak<4||p.noteTime<=0)return
  const q=sat(p.noteTime/1.75),u=1-q
  const pulse=ui.settings.light?0:1-smooth(u*9.19)
  const chord=s.flags.chime
  const col=p.streak%5===0&&chord?'#a3ffe5':C.gold
  const fade=smooth(p.noteTime*3.57)
  const x=11,y=56.72
  c.save()
  c.globalAlpha=fade*(p.x-cx<71&&p.y-cy<102?.39:1)
  rect(c,4,45,56,24,gradient(c,4,45,60,45,'#1c081800','#070819e2','#091024c5','#0a142300'))
  if(pulse>0)glow(c,20,y,22,col,pulse*.61)
  const font=16.74+pulse*1.98
  caps(c,String(p.streak),22.35,y-1,font,C.vellum,'center',.26,25,'roman',1.3)
  text(c,'连击',36,y-.3,7.8,col,'left',21,1.04)
  // Time left in the current phrase and, once acquired, the five notes
  // until the chime. The fifth lights up only on the bonus strike.
  ln(c,x,y+8.44,x+39,y+8.44,'#08091d',2.1)
  ln(c,x,y+8.44,x+39,y+8.44,'#90705a',.55)
  ln(c,x,y+8.44,x+39*q,y+8.44,col,.98)
  diamond(c,x+39*q,y+8.44,1.3,'#fff2b8','#241324',.41)
  if(chord){
    const n=p.streak%5||5
    for(let j=0;j<5;j++){
      const xx=x+3+j*8.2,yy=y+12.15
      if(n===5&&pulse)glow(c,xx,yy,8,col,pulse*.48)
      diamond(c,xx,yy,1.76,j<n?col:'#312740','#0c0a14',.64,.87)
    }
  }
  c.restore()
}
// The vanes meet on release, exactly as in the water-mirror study. The
// projected warning on the floor still owns the timing of distant hits.
const cues=new WeakMap<Stage,Inset>()
export function windNotice(ui:Stage,b:Mob){
  const c=ui.view
  if(!ui.settings.hint||b.state!=='wind'||!b.next)return
  const red=b.glow===2
  const title=bossName(b),note=b.kind==='lampholder'&&b.act===3?'踏灯':b.kind==='lampholder'&&b.act===4?'先跳':red?'闪避':'可格返',u=sat(b.time/b.next)
  const col=red?'#ff7b81':'#ffcf75',hi=red?'#ffe2cf':'#fff5cd'
  const t=ui.settings.light||ui.settings.flash<=.15?0:smooth((.15-b.next+b.time)/.15)
  const s=red?'#791f32':'#69401e'
  const x=372,y=20,w=98,emblem=x+11
  c.save()
  c.globalAlpha*=.65+.35*ease(b.time*27)
  let banner=cues.get(ui)
  if(!banner||banner.c.canvas.width!==112*ui.sz){
    banner=new Inset(112,36,ui.sz,364,2)
    cues.set(ui,banner)
  }
  const mx=x+59.4,my=y+7.12
  c.drawImage(banner.redraw(title+note+col,c=>{
    rect(c,x-4,y-12,w+7,26,gradient(c,x-4,y,x+w+3,y,'#07071800','#070917ef','#080c1ff4','#060a1bf9','#070b1dd2'))
    const rail=gradient(c,x,0,x+w,0,col+'00',col,'#f2d7a9',col+'85')
    ln(c,x+11,y-11,x+w,y-11,rail,.51)
    ln(c,x+w,y-11,x+w,y+11,col+'82',.52)
    glow(c,emblem,y,15,col,.34)
    if(red){
      diamond(c,emblem,y,8.11,'#0d0817',col,.83)
      diamond(c,emblem,y,6.56,s,'#ea6b5c',.43)
      for(const d of [-1,1])ln(c,emblem-2.94,y-d*3.02,emblem+2.94,y+d*3.02,hi,1.27)
    }else{
      dot(c,emblem,y,7.62,'#070719')
      ring(c,emblem,y,7.28,col,.72)
      dot(c,emblem,y,5.85,s)
      ring(c,emblem,y,6.04,col,.33)
    }
    text(c,title,x+40.5,y-1.83,9.1,C.vellum,'center',35,1.07)
    diamond(c,x+59.7,y-1.83,1.14,col)
    text(c,note,x+78.91,y-1.83,8.27,col,'center',32,.96)
    ln(c,mx-33,my,mx+33,my,'#583638',1.12)
  }),364,2,112,36)
  if(t>0)glow(c,emblem,y,15,col,t*.34)
  if(!red)star(c,emblem,y,4.9+t*.83,hi,0,.24)
  for(const d of [1,-1]){
    const z=mx+d*33*(1-u)
    ln(c,mx,my,z,my,col,.94)
    diamond(c,z,my,1.57,hi,'#2c1128',.47,1.31)
  }
  if(t)star(c,mx,my,3.3*t,hi,0,.18)
  c.restore()
}
export function actionHint(ui:Stage,cx:number,cy:number){
  const {view:c,g,pad}=ui,o=g.focus
  if(!o||g.fight||g.dead||g.victory)return
  const label=g.prompt(o)
  if(!label)return
  const str='{use} '+label
  const w=keyText(c,str,pad,0,0,8.31,C.white,'center',143,false,'field')+21
  const lens=g.lamps.sending&&lanternLens(g,cx)
  const x=clamp(lens?lens.x+(o.x-cx)*lens.scale:o.x-cx,w*.5+8,472-w*.5)
  const y=clamp(lens?lens.y+(o.y-cy-84)*lens.scale:o.y-cy-(o.kind==='rest'?88:o.kind==='lanternpost'?92:o.kind==='bell'?73:65),55,220)
  const t=ui.t,alpha=ui.settings.light?1:ease((g.time-g.focusAt+.029)*7.44)
  const special=o.kind==='lanternpost'||o.kind==='bell'||o.kind==='friend'||o.kind==='end'
  const shade=special?'#ffbba5':o.kind==='rest'||o.kind==='save'?'#a3ffe5':'#f3c989'
  c.save()
  c.globalAlpha*=.58+.42*alpha
  c.translate(x,y+(1-alpha)*2.6)
  const a=w*.5
  polygon(c,[-a-3,-1,-a+1,-10,a-1,-10,a+3,-1,a-1,8,-a+1,8],gradient(c,0,-10,0,8,'#341e2cfa','#0c142af9','#070b1bed'),'#05091b',1.7)
  for(const d of [-1,1]){
    const center=d<0?-9.59:7.59
    ln(c,1-a,center,a-1,center,gradient(c,-a,0,a,0,'#9c623e',shade,'#b17c50'),.62)
    ln(c,(1-a)*d,-9.5,(-a-2)*d,-1,shade,.51)
    ln(c,(1-a)*d,7.5,(-a-2)*d,-1,shade,.51)
    setting(c,d*(a+1),-1,1.61,shade,1.67)
  }
  keyText(c,str,pad,0,-.86,8.31,C.white,'center',143,true,'field')
  const b=11.68+(ui.settings.light?0:Math.sin(t*4.4)*.87)
  ln(c,0,8,0,b,shade,.61)
  diamond(c,0,b,2.42,shade,'#1c1125',.73,1.31)
  dot(c,0,b-.4,.7,'#fff7e7')
  c.restore()
  ui.hit(x-w*.5-3,y-12,w+6,28,()=>{
    if(g.focus===o&&!g.p.swing&&!g.p.drink&&!g.p.spell)g.use(o)
  })
}

const cards=new WeakMap<Msg,{size:number;ink:Inset;width:number;height:number;opacity:number;at:number;top:number}>()
function reward(m:Msg,c:Ctx,size:number){
  const old=cards.get(m)
  if(old&&size===old.size)return old
  const rows=m.desc?balanced(c,m.desc,7.37,145):[]
  const w=Math.ceil(clamp(Math.max(measure(c,m.title,9.41),...rows.map(s=>measure(c,s,7.37)))+39,89,195))
  const h=rows.length?23+Math.min(3,rows.length)*10:24
  const ink=new Inset(w+10,h+8,size,-7,-4)
  const card={size,ink,width:w,height:h,opacity:1,at:-1,top:-1}
  cards.set(m,card)
  ink.redraw(m.title,d=>{
    const col=m.tone||C.gold
    const y=h*.5,left=8
    rect(d,left-3,0,w-left+3,h,gradient(d,0,0,w,0,'#03081900','#070e23e1','#091225f4','#080f21f2'))
    rect(d,25,1,w-25,14,gradient(d,26,0,w,0,col+'00',col+'08',col+'1b'))
    for(const i of [0,h]){
      ln(d,8,i,w,i,gradient(d,8,i,w,i,'#80674800',C.rim,'#efc998',C.edge),.52)
      diamond(d,w,i,1.29,C.gold,'#120b12',.52)
    }
    ln(d,w,1,w,h-1,C.edge,.51)
    text(d,m.title,w-8,rows.length?10:y,9.28,col,'right',w-37,.92)
    rows.slice(0,3).forEach((s,i)=>text(d,s,w-8,22.08+i*10,7.37,C.silver,'right',w-37,.82))
    if(m.icon){
      const r=rows.length?13.25:11.7,xx=12
      dot(d,xx,y,r,'#060f21')
      glow(d,xx,y,21,col,.32)
      ring(d,xx,y,r-.1,col,.46)
      goldwork(d,'rose',xx,y,2.49*r,.97)
      if(m.icon==='beacon')crest(d,'quay',xx,y,r*1.72)
      else if(m.icon==='key')jewel(d,'key',xx,y,r*1.53)
      else icon(d,m.icon,xx,y,r*1.36)
    }else jewel(d,'plume',13,y,23,11,.92)
  })
  return card
}
export function notices(ui:Stage,cx:number,cy:number){
  const {g,view:c}=ui
  if(!g.toasts.length)return
  const bearing=!!g.s.bearing&&g.settings.guide
  // Leave the move warning free when a level-up or pickup occurs in combat.
  let y=g.fight?41:ui.settings.minimap?(bearing?61:46):bearing?28:12
  let floor=y
  for(let j=g.toasts.length-1;j>=Math.max(g.toasts.length-2,0);j--){
    const m=g.toasts[j],card=reward(m,c,ui.sz),{ink,width:w,height:h}=card
    const k=ui.settings.light?1:ease(m.age*5.92)
    const x=469-w+(1-k)*31
    const dt=clamp(ui.t-card.at,0,.083)
    if(card.top<0||ui.settings.light)card.top=y
    else card.top+=(y-card.top)*(1-Math.exp(-dt*27))
    card.top=Math.max(floor,card.top)
    floor=card.top+h+3.67
    const visible=clearance(g,{x:cx+x-8,y:cy+card.top-4,w:w+12,h:h+8})
    // Moving out of the way is immediate. Readability eases back in once
    // a burst has passed without blinking between two close projectiles.
    card.opacity=visible<=card.opacity?visible:card.opacity+(visible-card.opacity)*(1-Math.exp(-dt*8))
    card.at=ui.t
    c.save();c.translate(0,card.top-y)
    c.globalAlpha=sat((m.life-m.age)*3.4)*sat(m.age*12)*card.opacity
    c.drawImage(ink.image!,x-7,y-4,w+10,h+8)
    if(!ui.settings.light&&m.age<.65){
      const glowAt=sat(m.age/.65)
      star(c,x+21+(w-22)*glowAt,y,Math.sin(glowAt*3.14)*2.14,C.vellum,m.age)
    }
    c.restore()
    y+=h+4
  }
}
