import type {Stage} from './ui.ts'
import type {Game} from './game.ts'
import type {Ctx} from './draw.ts'
import {W,H,FLOOR as F,clamp,sat,pad,mod,TAU} from './math.ts'
import {clipRect,backdrop,sprite,star,glow,ln,rect,gradient,diamond,ellipse} from './draw.ts'
import {keyText,text,brush,caps,C} from './letter.ts'
import {avatar,enemies,mobFrame,heroFrame} from './actors.ts'
import {particles,castArea} from './battlepaint.ts'
import {loopedShadow} from './loompaint.ts'
import {pools,paintFish} from './glazepaint.ts'
import {jewel,glint} from './bookwork.ts'
import {combatNumber} from './figures.ts'
import {moveTitles} from './rehearsal.ts'
import {monsters} from './catalog.ts'

function reflection(c:Ctx,g:Game,t:number){
  const p=g.p,m=g.mobs[0]
  c.save()
  clipRect(c,-7,F,W+14,H-F)
  c.translate(Math.sin(t*2)*.7,2*F)
  c.scale(1,-1)
  sprite(c,'hero'+heroFrame(p.pose,p.age,p.run,g.s.weapon,p.swing?!p.swing.ground:!p.grounded),p.x,p.y,p.face,1,undefined,.46)
  if(m&&!m.dead)sprite(c,m.kind+mobFrame(m),m.x,m.y,m.face,1,undefined,.38)
  c.restore()
  rect(c,-7,F,W+14,H-F,gradient(c,0,F,0,H,'#0511293b','#05132cc9','#010818'))
  ln(c,-6,F,W+6,F,'#85cde396',.63)
  for(let i=0;i<37;i++){
    const x=mod(i*183.25+t*(i%3===0?-3:2),540)-30,y=F+.65+(i*23.83)%35
    const a=.5+.5*Math.sin(t*(i%4+1)*.7+i*3.6)
    c.globalAlpha=a*.42
    ln(c,x-9*a,y,x+14*a,y,i%4===0?'#ffc882':'#7ab3d1',.37)
  }
  c.globalAlpha=1
  if(p.grounded)for(let j=0;j<2;j++){
    const u=mod(t*.765+j/2,1)
    c.save();c.globalAlpha=.57*(1-u);c.beginPath();c.ellipse(p.x,F+.72,9+u*26,.74+u*4.28,0,0,TAU)
    c.lineWidth=.47;c.strokeStyle='#ffe5a0';c.stroke();c.restore()
  }
}
function trace(c:Ctx,g:Game){
  c.save()
  for(const n of g.pops){
    const u=n.age/n.life,x=clamp(n.x,23,W-22),y=clamp(n.y-9,46,226)
    c.globalAlpha=sat(4.5*(1-u))
    if(!combatNumber(c,n.text,x,y,n.size,n.color,u,g.settings.light))
      text(c,n.text,x,y,n.size,n.color,'center',137,1.36)
  }
  c.restore()
}
export function training(ui:Stage){
  const {view:c,pad:padInput}=ui,r=ui.top.rehearsal!,g=r.g,m=r.enemy,p=g.p
  const t=ui.t,k=r.choice.kind,move=moveTitles(k)[r.choice.move]
  const touch=ui.mobile&&padInput.device!=='pad'
  c.save()
  c.imageSmoothingEnabled=ui.sz!==3
  backdrop(c,'dojo',-4,-3,W+8,H+6)
  const a=g.camera.shock
  c.translate(a*Math.sin(g.animTime*241),a*Math.cos(g.animTime*192))
  if(!ui.settings.light){
    for(let i=0;i<27;i++){
      const y=mod(229+i*82-t*(4+(i%4)*1.16),240),x=mod(i*184+3*t,480)+3*Math.sin(t+i)
      c.globalAlpha=sat((211-y)/52)*(.39+.37*Math.sin(i+t))
      star(c,x,y,.67+i%3*.28,'#ffc878',i+t*.83)
    }
    c.globalAlpha=1
    for(const x of [24,461])glow(c,x,166,25+Math.sin(7*t)*1.41,'#f39338',.16)
  }
  reflection(c,g,t)
  if(g.room.pools)pools(c,g,g.animTime,0,0)
  particles(c,g,true)
  if(!r.ready)castArea(c,g,g.animTime,true)
  enemies(c,g,g.animTime,0,0,!r.ready)
  loopedShadow(c,g,g.animTime,0,0)
  if(p.swim)paintFish(c,g,g.animTime)
  else avatar(c,g,g.animTime)
  if(!r.ready)castArea(c,g,g.animTime,false)
  particles(c,g,false)
  trace(c,g)
  c.restore()
  const flash=g.screen
  if(flash.t>0&&!r.result){
    c.save();c.globalAlpha=sat(flash.t/flash.duration)*flash.alpha
    rect(c,0,0,W,H,flash.color);c.restore()
  }
  rect(c,0,0,W,54,gradient(c,0,0,0,54,'#030717ed','#06081cac','#03041700'))
  jewel(c,'waxing',21,21,25)
  brush(c,'水镜演武',40,15,12.42,C.vellum)
  text(c,'第 '+pad(r.round)+' 回',40,29,7.1,C.silver)
  brush(c,move,240,16,15.2,C.vellum,'center',128,1)
  const title=monsters[k].name+(m.boss?'  ·  第'+['','一','二','三'][m.phase]+'幕':'')
  text(c,title,240,33,7.9,C.white,'center',174,1.4)
  for(const d of [-1,1])jewel(c,'plume',240+d*(move.length*7.7+25),16,39,11,.92,-d)
  text(c,'连续无伤',414,15,8,C.vellum,'right',80,.91)
  text(c,'最佳  '+r.peak,414,29,7.4,C.silver,'right',72,.86)
  caps(c,pad(r.streak),442,20,17.6,C.gold,'center',1.32,41,'roman',1)
  if(m.state==='wind'&&r.ready===0){
    const u=sat(m.time/m.next),red=m.glow===2,col=red?'#ff858d':'#ffe1a5'
    ln(c,188,42,292,42,'#15101c',2.08)
    for(const dir of [-1,1]){
      const x=240+dir*(52*(1-u))
      ln(c,240,42,x,42,col,.85)
      diamond(c,x,42,1.62,col,'#38253b',.51,1.34)
    }
    text(c,red?'红光  ·  跳跃或闪避':'金光  ·  可以格返',240,53,8.35,col,'center',175,1.48)
  }else if(!r.result&&g.s.parries>0)text(c,'格返  ×  '+g.s.parries,240,48,8.24,C.gold,'center',159,1.32)
  if(r.ready>0){
    c.save();c.globalAlpha=sat(r.ready*11)
    text(c,'准备',240,89,9.55,C.white,'center',88,1.55)
    c.restore()
  }else if(r.result){
    const col=r.result.kind==='hit'?'#ff9692':r.result.kind==='safe'?C.silver:'#beffed'
    const u=sat(r.finish*8)
    c.save();c.globalAlpha=sat((1.12-r.finish)*9)*u
    c.translate(0,5*(1-u))
    rect(c,57,69,366,42,gradient(c,57,0,423,0,'#03071800','#08091ad9','#0a0e20f5','#08091ad9','#03071800'))
    jewel(c,'mercy',240,71,213,13,.9)
    brush(c,r.result.line,240,93,12.47,col,'center',287,.29,1.2)
    glint(c,142,71,196,t);c.restore()
  }else if(g.callout.time>0)
    text(c,g.callout.text,240,72,9.5,C.gold,'center',204,1.32)
  if(touch){
    text(c,r.slow?'半速    ·    重来不消耗药液':'重来不消耗药液',240,253,8,C.gold,'center',147,1.4)
    return
  }
  rect(c,0,241,W,29,gradient(c,0,241,0,H,'#03081800','#060919dd','#060919ff'))
  keyText(c,'{parry} 格返     {dash} 闪避     {jump} 跳跃',padInput,15,256,7.91,C.white,'left',204,true,'field')
  keyText(c,'{map} '+(r.slow?'恢复常速':'半速')+'     {heal} 重来     {menu} 退出',padInput,466,256,7.95,C.gold,'right',225,true,'field')
  ui.hit(255,240,76,30,()=>r.slow=!r.slow)
  ui.hit(334,240,66,30,()=>r.again())
  ui.hit(401,240,79,30,()=>ui.back())
}
