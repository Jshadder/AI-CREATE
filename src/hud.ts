import {glassStaff} from './fourthpaint.ts'
import {soundings} from './soundingspaint.ts'
import {small} from './draw.ts'
import {nextStep} from './duet.ts'
import {slips} from './correspondence.ts'
import {staging} from './sending.ts'
import {meterLine} from './letterspace.ts'
import {hits,chain,notices,actionHint} from './readout.ts'
import type { Stage } from './ui.ts'
import {bossBar} from './crown.ts'
import { R,rect,sprite,ln,star,polygon,diamond,gradient,ring,glow } from './draw.ts'
import { W,H,clamp,sat } from './math.ts'
import { C,text,rule,keyText } from './letter.ts'
import { practiceHelp } from './schoolpaint.ts'
import {mini,courseCue} from './chart.ts'

import {titles} from './landmarks.ts'
import {heroBar} from './masthead.ts'

function popups(ui:Stage,cx:number,cy:number){
  const {view:c,g}=ui
  hits(c,g,cx,cy)
  chain(ui,cx,cy)
  const t=g.animTime
  notices(ui,cx,cy)
  if(g.saveFlash>0&&!g.fight) {
    c.save();c.globalAlpha=sat(g.saveFlash*2.74)
    ring(c,457,251,5,C.gold,.65,t*5,t*5+4.9)
    star(c,457,251,3,C.gold,t*2.45)
    text(c,'已记录',448,251,7.2,C.vellum,'right',48,1.2)
    c.restore()
  }
}
function mapPhrases(ui:Stage){
  const {view:c,g}=ui
  if(g.callout.time>0){
    c.save()
    c.globalAlpha*=sat(g.callout.time*4.7)
    rect(c,151,213,178,23,gradient(c,151,0,329,0,'#050d2000','#080c20eb','#0a101eeb','#050d2000'))
    text(c,g.callout.text,240,224,9.06,C.gold,'center',147,1.27)
    c.restore()
  }
  const n=g.lamps.post.size,done=g.pulses['post.arrival']||0
  if(!n&&!done)return
  const slip=slips.find(a=>a.room===g.room.id)
  if(!slip||g.s.flags[slip.flag]&&!done)return
  const count=slip.size
  // Below the landing line, where banners, the sword arc and the next
  // perch never get covered. Empty hulls become actual paper boats.
  const x=240,y=249
  c.save()
  c.globalAlpha*=done?sat(done*3.9):1
  rect(c,x-59,y-14,118,29,gradient(c,x-59,0,x+59,0,'#06091b00','#040c1cc9','#070920ed','#050b20cd','#07081d00'))
  ln(c,x-43,y+6,x+43,y+6,gradient(c,x-43,0,x+43,0,'#cf903600','#ffdd9b','#ffe9ac','#db9c3300'),.6)
  for(let i=0;i<count;i++){
    const lit=i<n||!!done
    const dx=x+(i-(count-1)/2)*21
    const rise=ui.settings.light?0:Math.sin(i+g.animTime*4)*.82+(i===n-1?2.12*sat(1-7*(g.time-g.lamps.last)):0)
    if(lit){
      glow(c,dx,y-1,13,done?'#7fffce':'#ffb447',.36)
      sprite(c,'return2',dx,y+5-rise,1,.46)
      if(done)star(c,dx,y-5,2.7,'#fffeb3',g.animTime*.87)
    }
    else sprite(c,'return2',dx,y+5,1,.46,'#a7b1cb',.42)
  }
  c.restore()
}
function prompts(ui:Stage,cx:number,cy:number){
  const {view:c,g,pad}=ui,p=g.p
  actionHint(ui,cx,cy)
  const a=g.lockScore
  const message=a?.response?'两柄剑在同一拍落下':a?.high&&p.y>174?'{jump} 跃上短台    ·    {parry} 在金环内格返':a&&(g.s.mode==='story'||a.misses>=3)?'可按住 {parry}  等绯的剑光到来':'剑光靠近金环时按 {parry} 格返'
  if(!g.fight&&!g.victory&&!g.duo)mapPhrases(ui)
  const notice=a?{text:message,time:1}:g.info.time>0?g.info:g.duo?{text:nextStep(g,g.duo),time:1}:g.tip
  if(notice.time>0&&!g.fight&&notice.text&&!g.lamps.post.size&&!g.pulses['post.arrival']){
    const w=keyText(c,notice.text,pad,0,0,8.65,C.white,'center',338,false)+39
    const y=248
    c.save();c.globalAlpha=sat(notice.time*3.25)
    rect(c,W*.5-w*.5-12,y-12,w+24,24,gradient(c,W*.5-w*.5-11,y,W*.5+w*.5+11,y,'#03071500','#030717ed','#050e21f0','#030717eb','#03071500'))
    rule(c,W*.5-w*.5,y-11,w,C.rim);rule(c,W*.5-w*.5,y+11,w,C.edge)
    keyText(c,notice.text,pad,W*.5,y,8.65,C.vellum,'center',338)
    c.restore()
  }
}
export function bloodMarks(ui:Stage,cx:number,cy:number,g=ui.g,vitals=ui.vitals){
  const c=ui.view
  if(!ui.settings.bar||g.travel)return
  for(const m of g.mobs){
    if(m.boss||m.hp>=m.maxHP||m.dead||m.hp<=0)continue
    const meter=vitals.enemies.get(m)
    const vet=m.spawn.veteran
    const x=R(m.x-cx),y=R(meterLine(m)-cy)
    if(!meter||x<0||x>W||y<3||y>H-3)continue
    const w=clamp(m.w*.899+4,21,39),l=x-w/2,r=l+w
    const amount=Math.max(.74,w*meter.ratio)
    const gold=vet?'#ffdb75':'#d5ad72'
    const gap=sat(meter.echo/meter.limit)
    c.save();c.globalAlpha*=m.state==='wind'?.74:.94
    polygon(c,[l-3.5,y+1,l-.63,y-.98,r+.63,y-.98,r+3.5,y+1,r+.63,y+3,l-.63,y+3],
      '#140f21','#06061ab9',.65)
    c.fillStyle='#3a182e';c.fillRect(l,y,w,1.99)
    if(gap>meter.ratio){
      c.fillStyle='#ffe39e';c.fillRect(l,y,w*gap,1.98)
    }
    c.fillStyle=gradient(c,x,y,x,y+2.12,'#ffbe7b','#ef534a','#8c1236')
    c.fillRect(l,y,amount,2.12)
    ln(c,l-.2,y-.55,r+.2,y-.55,vet?'#dfab47':'#b8986f',.41)
    ln(c,l-.2,y+2.52,r+.2,y+2.52,'#c091568f',.43)
    ln(c,l+amount-.26,y,l+amount-.26,y+1.96,'#ffe6a9',.42)
    for(const xx of [l-1.31,r+1.31]){
      diamond(c,xx,y+1.02,1.27,'#6c3726',gold,.38,1.37)
      diamond(c,xx,y+.94,.63,vet?'#ff494a':'#ffe9bd')
    }
    if(m.poison>0)diamond(c,l-1.36,y+1,1.75,'#b1e458',C.ink,.48,1.37)
    c.restore()
  }
}
// Prepare only static cached stamp surfaces while the pier loads. All
// fields, menu hit areas, the simulation and the live canvas stay untouched.
export function lettering(ui:Stage,sz:number,phase:number){
  if(!ui.game||ui.game.duo)return
  const sink=small(1,1)
  if(phase===0)heroBar(ui,sink,sz)
  else if(phase===1)titles(ui,0,0,sink,sz)
  else if(ui.settings.minimap&&ui.settings.soundings)soundings(ui,sink,sz)
}
export function hud(ui:Stage,cx:number,cy:number){
  const c=ui.view,g=ui.g
  if(g.dead)return
  const lens=g.lamps.sending&&staging(g)
  if(lens?.holding){
    if(lens.zoom){
      c.save();c.globalAlpha*=lens.zoom
      rect(c,0,0,480,270,gradient(c,0,0,0,270,'#100a2b9e','#110e2500','#17091800','#15051767'))
      rect(c,0,0,480,lens.zoom*9,'#07091a')
      rect(c,0,270-lens.zoom*9,480,lens.zoom*9,'#07091a')
      c.restore()
    }
    actionHint(ui,cx,cy)
    return
  }
  bloodMarks(ui,cx,cy)
  c.save()
  if(g.travel)c.globalAlpha=g.travel.full?Math.abs(1-2*g.travel.t/g.travel.duration):.88
  if(!g.fight&&g.p.x-cx<168&&g.p.y-cy<75)c.globalAlpha*=.53
  if(g.duo?.fei.y&&g.duo.fei.x<166&&g.duo.fei.y<81)c.globalAlpha*=.31
  heroBar(ui)
  c.restore()
  if(g.travel)return
  if(!g.fight&&!g.victory&&(ui.settings.minimap||g.s.bearing&&g.settings.guide)){
    c.save()
    if(g.p.x-cx>379&&g.p.y-cy<72)c.globalAlpha=.38
    if(g.duo&&g.duo.fei.x>381&&g.duo.fei.y<86)c.globalAlpha*=.29
    if(ui.settings.minimap)mini(ui)
    else courseCue(ui)
    c.restore()
  }
  if(g.fight||g.victory)bossBar(ui)
  else titles(ui,cx,cy)
  if(g.fourth&&!g.fourth.done)glassStaff(ui)
  else if(g.lesson)practiceHelp(ui)
  else prompts(ui,cx,cy)
  popups(ui,cx,cy)
}

