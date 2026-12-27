import {type Stage} from './ui.ts'
import {Etude,studies} from './etude.ts'
import type {Ability} from './model.ts'
import {Key,type Action} from './controls.ts'
import {W,H,sat} from './math.ts'
import {entry} from './catalog.ts'
import {rect,gradient,glow,diamond,star} from './draw.ts'
import {C,brush,keyText,text} from './letter.ts'
import {jewel} from './bookwork.ts'

export function openStudy(ui:Stage,id:Ability){
  if(!ui.s.flags[id])return
  const etude=new Etude(id,ui.settings)
  ui.push('etude',{etude})
  ui.click('page')
}
const actions:Action[]=['left','right','up','down','jump','attack','dash','art','trace','hook','parry']
export function studyScreen(ui:Stage){
  const {view:c,pad,t}=ui,r=ui.top.etude!
  const opt=entry(r.ability),plan=studies[r.ability]
  const touch=ui.mobile&&pad.device!=='pad'
  const col=r.solved?'#b7ffe5':opt.color
  const label=r.demo?'动作示范':r.solved?'已掌握':'试一试'
  const hero=r.g.p
  // Keep the silk wings and the top of the leap clear of the legend.
  const cover=(1-sat((hero.y-65)/44))*(1-sat((Math.abs(hero.x-240)-95)/60))
  c.save()
  c.globalAlpha=1-.83*cover
  rect(c,0,0,W,72,gradient(c,0,0,0,72,'#03061bfa','#050a20dd','#07072280','#03102500'))
  jewel(c,'waxing',19,20,22)
  brush(c,opt.name,37,19,13.57,C.vellum,'left',93)
  text(c,label,459,19,9.3,col,'right',80,1.04)
  brush(c,plan.target,240,18,13.75,C.gold,'center',194,.45)
  for(const d of [-1,1])jewel(c,'plume',240+d*(plan.target.length*7.3+21),18,31,10,.94,-d)
  keyText(c,plan.hint,pad,240,39,9.03,C.white,'center',271,true,'field')
  c.restore()
  const a=(r.solved?0:.49+.29*Math.cos(t*2.9))
  if(a&&(r.ability==='wing'||r.ability==='thread'||r.ability==='drift')){
    const [x,y]=plan.mark
    c.save();c.globalAlpha=a
    glow(c,x,y-13,18,col,.89)
    diamond(c,x,y-13,4.6,'#120f24',col,.71,1.51)
    star(c,x,y-13,3.73,'#fff7db',0)
    c.restore()
  }
  if(r.solved&&!r.demo&&cover<.56){
    const f=sat(r.timeAfter*6)
    c.save();c.globalAlpha=f*sat(3.3-r.timeAfter)
    const y=74+(1-f)*5
    rect(c,135,y-11,210,22,gradient(c,135,y,345,y,'#03081800','#070b21cc','#06091afa','#070b21cc','#03081800'))
    brush(c,'做到了',240,y,11.5,'#b7ffe5','center',93,1.88)
    jewel(c,'mercy',240,y-11,144,9)
    c.restore()
  }
  const keys=actions.filter(k=>r.shown&Key[k]).map(k=>'{'+k+'}').join(' ')
  if(keys){
    const x=65,y=51,w=keyText(c,keys,pad,x,y,10.53,C.white,'center',93,false,'field')
    glow(c,x,y,27,col,.38)
    rect(c,x-w/2-8,y-10,w+16,20,'#03071ddd')
    for(const d of [-1,1])diamond(c,x+d*(w/2+7),y,1.6,col)
    keyText(c,keys,pad,x,y,10.53,C.white,'center',93,true,'field')
  }
  rect(c,0,238,W,32,gradient(c,0,238,0,H,'#01041800','#030718f4','#030616'))
  if(touch){
    text(c,r.demo?'轻触方向或动作键，开始练习':'演 · 重看示范     重 · 重试     退 · 退出',240,257,8.22,C.vellum,'center',217,1.13)
  }else{
    const status=r.demo?'半速示范    ·    移动或按动作键接手':r.solved?'可继续自由练习':'自由练习    ·    不影响旅程记录'
    text(c,status,18,257,8.03,C.white,'left',211,1.16)
    let x=466
    const commands:[string,()=>void][]=[
      ['{menu} 退出',()=>ui.back()],['{heal} 重来',()=>r.again()],['{map} 看示范',()=>r.again(true)]
    ]
    for(const [legend,run] of commands){
      const w=Math.min(62,keyText(c,legend,pad,x,257,8.18,C.gold,'right',62,true,'field'))
      ui.hit(x-w-6,241,w+12,29,run)
      x-=w+13
    }
  }
}
