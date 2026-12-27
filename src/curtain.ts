import type {Stage} from './ui.ts'
import {C,brush,caps,embers,keyText,text,paragraph,rule,footer} from './letter.ts'
import {jewel,glint,ribbon,rosette} from './bookwork.ts'
import {W,H,ease,smooth,timeText} from './math.ts'
import {backdrop,rect,diamond,gradient,glow} from './draw.ts'
import {difficulties} from './catalog.ts'
import {overview} from './game.ts'
import {endings} from './story.ts'

// Preserve both faces of the family in the artwork. The same letterpress
// sits on opposite sides of the city depending on which pier we stand on.
function theatre(ui:Stage,bg:string,right:boolean){
  const {view:c,t,settings}=ui
  const x=right?356:124
  rect(c,0,0,W,H,'#060b1e')
  backdrop(c,bg,0,0,W,H)
  if(settings.particles)embers(c,t,false,.44)
  const v=right?480:0,d=right?-1:1
  rect(c,0,0,W,H,gradient(c,v,0,v+d*310,0,'#030618fc','#04091af5','#070b1df1','#071025e4','#07122d9d','#080d1c00'))
  rect(c,0,0,W,H,gradient(c,0,0,0,H,'#02041057','#03081600','#03081600','#0307121f','#05091d99'))
  c.save();c.beginPath();c.rect(0,0,W,244);c.clip()
  rosette(c,x,24,161,settings.light?0:t*.23,.082)
  c.restore()
  glow(c,x,76,95,'#edb474',.054)
  return x
}
interface Choice{id:string;label:string;line:string}
export function finalChoice(ui:Stage){
  const {view:c,g,s,pad,top:p}=ui
  const sea=p.key==='duetChoice',trueEnd=g.finales(true).includes('duet')
  const choices:Choice[]=[]
  if(!sea){
    choices.push({id:'toll',label:'交出自己的名字',line:'替洛笙留下来，做下一个守钟人。'},
      {id:'ferry',label:'回到渡船',line:'把两把音叉带回外港，去找钟底的海。'})
  }else{
    if(trueEnd)choices.push({id:'duet',label:'与洛笙合奏',line:'翻到谱子的最后一页，等所有人都开口。'})
    choices.push({id:'tide',label:'让海带走钟声',line:'我想带妹妹回家。其余的人，随潮水远行。'})
  }
  const wait=s.flags.twin&&!s.flags.safeHarbor?'绯还守在水下。穿过遗物室，去西边的双闸。':'先回去看看那几盏没点亮的灯。'
  choices.push({id:'',label:'还没准备好',line:wait})
  const x=theatre(ui,sea?'lastMeasure':'watch',!sea)
  const t=ui.settings.light?0:ui.t
  if(sea&&!ui.settings.light)glow(c,361,142,21,'#ffdd78',.14+.13*Math.cos(t*3.6))
  jewel(c,'waxing',x,29,28)
  for(const d of [-1,1])jewel(c,'plume',x+d*39,30,38,12,.86,-d)
  brush(c,sea?'最后一小节':'第十三钟',x,62,20.8,C.vellum,'center',202,1.85,1.07)
  caps(c,sea?'THE LAST MEASURE':'THE THIRTEENTH BELL',x,81,6.68,C.gold,'center',1.5,175)
  ui.list(choices.length,()=>{
    const k=choices[p.index].id
    ui.pop()
    if(k){g.ending(k);ui.command()}
  })
  for(let i=0;i<choices.length;i++){
    const y=132+(i-(choices.length-1)*.5)*25.6,active=p.index===i
    if(active){
      ribbon(c,x-97,y-10,194,20,.93)
      glint(c,x-60,y-8.7,115,t)
      for(const d of [-1,1])jewel(c,'sword',x+d*(67+.98*Math.sin(t*3)),y,19,11,1,-d)
    }
    const one=choices[i],known=s.endings.includes(one.id)
    text(c,one.label,x,y,active?11.57:10.66,active?C.white:C.silver,'center',118,1.11)
    if(known)diamond(c,x-90,y,2.4,C.gold,'#362327',.48,1.36)
    ui.row(i,x-100,y-12,200,24)
  }
  jewel(c,'mercy',x,178,155,11)
  paragraph(c,choices[p.index].line,x,193,195,9.09,C.vellum,13.21,2,'center')
  const reminder=sea&&!trueEnd?'乐谱 '+s.verses+' / 4      '+(s.flags.restored?'铭牌已归还':'铭牌 '+s.names+' / 6  ·  尚未归还'):'结局后仍可回到这里，继续探索'
  text(c,reminder,x,227,8.1,C.silver,'center',203,1)
  footer(c,pad,'{ok} 选择      {back} 返回','{up} {down} 选择去路')
  ui.hit(312,243,93,27,()=>ui.accept())
  ui.hit(406,243,74,27,()=>ui.back())
  ui.hit(0,243,42,27,()=>ui.navY(-1))
  ui.hit(42,243,117,27,()=>ui.navY(1))
}

export function credits(ui:Stage){
  const {s,top:p,view:c,settings,pad}=ui,detail=endings[p.key],right=p.key==='toll'
  const x=theatre(ui,detail.bg,right)
  const a=overview(s),f=settings.light?1:p.age,t=settings.light?0:ui.t
  const ending=['toll','tide','duet'].indexOf(p.key)
  const badge=['I','II','III'][ending]
  const total=s.endings.length
  caps(c,'终曲  '+badge,x,27,10.06,C.gold,'center',1.52)
  for(const d of [-1,1])jewel(c,'plume',x+d*42,27,33,11,.96,-d)
  brush(c,detail.name,x,52+(1-ease(f*2.7))*5,20.9,C.vellum,'center',207,1.8,1.42)
  caps(c,detail.latin,x,72,6.86,C.gold,'center',1.3,199)
  jewel(c,'mercy',x,85,194,11)
  const stats=[['航行时间',timeText(s.seconds)],['地图探索',a.percent.toFixed(1)+'%'],['守门人',a.boss+' / '+a.bossTotal],
    ['宝藏',a.loot+' / '+a.treasures],['格返',s.parries+' 次'],['最高连击',s.bestChain+' 段']]
  for(let i=0;i<stats.length;i++){
    const row=i>>1
    const fade=smooth((f-row*.086)*3.64)
    const xx=x-99+i%2*106,y=103+row*18+(1-fade)*6
    c.save();c.globalAlpha=fade
    if(i%2)diamond(c,x,y,1.1,C.edge)
    text(c,stats[i][0],xx,y,8.2,C.silver,'left',42)
    text(c,stats[i][1],xx+91,y,8.72,C.gold,'right',49)
    c.restore()
  }
  rule(c,x-96,152,192,C.rim,true)
  if(!settings.light)glint(c,x-91,152,177,t)
  text(c,difficulties[s.mode]+'    ·    第 '+(s.plus+1)+' 周目    ·    结局 '+total+' / 3',x,165,8.2,C.gold,'center',192)
  text(c,'设计与实现  Codex',x,185,7.72,C.silver,'center')
  text(c,'插画  OpenAI Image       配乐  Sound',x,198,7.72,C.silver,'center',200)
  const thank=s.flags.safeHarbor?'谢谢你，把他们都接回了岸上。':'谢谢你，为他们把这一小节听完。'
  text(c,thank,x,221,10.06,C.vellum,'center',215,.82,'diary')
  ui.onAccept=()=>ui.leave()
  ui.onBack=()=>{ui.finish();ui.say('可继续探索，在「旅途手记 · 终曲」重温结局。',3.3)}
  ui.onMore=()=>ui.export(s.slot)
  rect(c,0,242,W,28,gradient(c,0,242,0,270,'#04091b61','#04091bf7'))
  rule(c,14,242,452,C.edge)
  text(c,ui.book.writable?'终曲已收录':'仅本次有效，请导出存档',16,256,7.96,ui.book.writable?C.mint:C.ruby,'left',112)
  let left=465
  const buttons:[string,()=>void][]=[['{back} 继续探索',()=>ui.back()],['{ok} 返回标题',()=>ui.accept()],['{more} 导出存档',ui.onMore]]
  for(const [label,fn] of buttons){
    const w=keyText(c,label,pad,left,256,8.55,C.vellum,'right',92)
    ui.hit(left-w-9,243,w+18,27,fn)
    left-=w+23
  }
}
