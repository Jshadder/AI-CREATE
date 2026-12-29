import type {Stage} from './ui.ts'
import type {BossKind} from './model.ts'
import {Recital,RecitalGame,available,remembered,order,conditions,kits,rounds,readMark,scoreKey,stars,stageOf,rating,stopwatch} from './recital.ts'
import {W,H,sat,clamp,mod,pad,ease} from './math.ts'
import {bosses,difficulties,zones,weapons,arts,entry,hpMax} from './catalog.ts'
import {C,header,screenBase,text,caps,paragraph,keyText,current,panel,rule,portrait,chip,pointer,embers,corner,fillMeter} from './letter.ts'
import {rect,gradient,backdrop,darken,glow,diamond,stroke,star,icon,iconSprite,line} from './draw.ts'
import {tabs} from './options.ts'
import {prefetch} from './prepare.ts'
import {battleTheme} from './game.ts'

function face(ui:Stage,id:BossKind,x:number,y:number,size:number,known=true){
  const c=ui.view
  if(known&&portrait(c,id,x,y,size,size,true))return
  const room=stageOf(id)
  if(known){
    backdrop(c,room.vista||room.zone,x,y,size,size)
    darken(c,x,y,size,size,.42)
    iconSprite(c,id+'0',x+size*.5,y+size*.5,size*.91)
  }else{
    rect(c,x,y,size,size,'#0a1022')
    text(c,'？',x+size*.5,y+size*.53,Math.min(16,size*.5),C.dusk,'center')
  }
  stroke(c,x,y,size,size,C.rim,.48)
}

export function recital(ui:Stage){
  const {view:c,top:p,slots}=ui,keys=remembered(slots)
  const k=kits[p.x],mode=conditions[p.y]
  screenBase(c,'enpointe',.829)
  header(c,'回声试炼','RECITAL','已解锁    '+keys.length+' / '+order.length+'    ·    '+difficulties[mode])
  tabs(ui,['单场重演','连续讨伐'])
  const set=p.tab?rounds.map(r=>r.list):order.map(k=>[k])
  p.index=clamp(p.index,0,set.length-1)
  const n=p.index,ready=available(set[n],keys),stages=set[n],first=stages[0]
  const start=()=>{
    if(!ready){
      ui.say(p.tab?'先在旅程中战胜此组的所有守门人。':'先在旅程中战胜这位守门人。',1.9)
      return
    }
    ui.startRound(new Recital(p.tab,n,p.x,mode))
  }
  const scores=set.map((_,i)=>readMark(ui.book,scoreKey(p.tab,i,mode)))
  ui.list(set.length,start)
  panel(c,16,70,170,165,C.edge,.84)
  const row=154/set.length
  for(let i=0;i<set.length;i++){
    const yes=available(set[i],keys)
    const y=76+row*(i+.5)
    const selected=n===i
    const id=set[i][0]
    const word=p.tab?rounds[i].name:yes?bosses[id].name:'尚未相遇'
    const score=scores[i]
    if(selected)current(c,21,y-row*.5,160,row,ui.t)
    text(c,pad(i+1),29,y,6.86,selected?C.gold:C.dusk)
    text(c,word,44,y,p.tab?9.45:8.5,yes?selected?C.vellum:C.silver:C.dusk,'left',108)
    if(score&&score.grade===3)star(c,168,y,4.43,C.gold,ui.t,.32)
    else if(score)diamond(c,168,y,2.65,score.grade===2?C.mint:C.gold,C.gold)
    else if(!yes&&!p.tab)diamond(c,168,y,1.9,C.night,C.dusk,.65)
    if(!yes&&p.tab)text(c,set[i].filter(n=>keys.includes(n)).length+'/'+set[i].length,172,y,7.11,C.sub,'right')
    ui.row(i,21,y-row*.5,160,row)
  }
  panel(c,194,70,270,165,C.edge,.89)
  const best=scores[n]
  if(!p.tab){
    const r=stageOf(first)
    face(ui,first,203,79,65,ready)
    text(c,ready?bosses[first].name:'未解锁的回声',279,91,11.38,C.gold,'left',171)
    text(c,ready?zones[r.zone].name+'  ·  '+r.name:'战胜后，可在此反复挑战。',279,108,8.23,C.sub,'left',172)
    if(ready)paragraph(c,bosses[first].tip,279,123,174,7.85,C.silver,11.5,3)
    else paragraph(c,'试炼中提供固定装备与全部移动能力。旅程记录独立保留。',279,123,174,7.85,C.silver,11.5,3)
  }else{
    const f=rounds[n]
    const step=stages.length>4?249.5/stages.length:37.5,w=stages.length>4?step-2.2:32.8
    for(let i=0;i<stages.length;i++){
      face(ui,stages[i],204+step*i,78,w,keys.includes(stages[i]))
    }
    const y=stages.length>4?112:121
    text(c,ready?f.title:'尚未集齐回声',204,y,9.68,C.gold)
    text(c,stages.length+' 场',452,y,8.1,C.mint,'right')
    if(stages.length<=4)text(c,'过关回复三成生命和全部共鸣，每三场补一瓶药。',204,139,7.8,C.silver,'left',248)
    else paragraph(c,'连续挑战十二位守门人。过关回复三成生命和全部共鸣，每三场补一瓶药。败北后须从头挑战。',204,127,248,7.42,C.silver,10.5,2)
  }
  rule(c,202,153,253,C.edge)
  if(best&&ready){
    text(c,'最快  '+stopwatch(best.time)+'    ·    最少受击  '+best.hits,204,164,7.65,C.mint,'left',189)
    text(c,stars[best.grade]+'  × '+best.wins,453,164,7.5,C.gold,'right',65)
  }else text(c,ready?'标准等级 12　全能力　成绩单独保存':'继续旅程，新的对手会在此现身。',204,164,7.77,C.sub)
  rule(c,202,174,253,C.edge)
  const switchKit=(d:number)=>{p.x=mod(p.x+d,kits.length);ui.click('cursor');ui.changed=true}
  ui.onX=switchKit
  ui.onMore=()=>{p.y=mod(p.y+1,conditions.length);ui.click('cursor');ui.changed=true}
  ui.hit(355,5,111,28,ui.onMore)
  pointer(c,211,193,1,C.gold,.92)
  pointer(c,291,193,-1,C.gold,.92)
  text(c,k.name,251,193,10.43,C.vellum,'center')
  ui.hit(199,179,49,31,()=>switchKit(-1))
  ui.hit(249,179,52,31,()=>switchKit(1))
  for(const [j,item] of [k.weapon,k.art,...k.charms].entries()){
    const x=316+j*30.8
    diamond(c,x,193,11.12,'#0a0d18',C.edge,.5)
    icon(c,item,x,193,15.8)
  }
  text(c,weapons[k.weapon].name+'  ·  '+arts[k.art].name+'    '+k.description,328,219,8.1,C.silver,'center',247)
  ui.hit(305,178,148,32,()=>switchKit(1))
  ui.foot('{prev} {next} 分组  {more} 难度  {ok} 开战  {back} 返回','{left} {right} 换装   '+difficulties[mode])
  if(ui.loaded&&ready&&p.age>.14)prefetch(stageOf(first))
}

export function counter(ui:Stage) {
  const g=ui.g as RecitalGame
  if(g.dead||g.victory)return
  const {view:c}=ui,k=g.run,a=k.total
  const info=k.tab?(k.results.length+1)+' / '+k.stages.length:'单场'
  const badge=stopwatch(a.ticks+g.ticks)
  rect(c,186,6,117,20,gradient(c,186,6,303,6,'#02081a00','#071025c9','#071025ee','#060e25bf','#02081a00'))
  text(c,info,221,16.4,7.2,C.gold,'right')
  diamond(c,227,16.1,1.28,C.rim)
  text(c,badge,234,16.1,8.14,C.white,'left',59,1)
}

export function interval(ui:Stage){
  const {view:c,top:p}=ui,g=ui.g as RecitalGame,r=g.run
  darken(c,0,0,W,H,.76)
  panel(c,141,40,198,188,C.edge,.91)
  caps(c,'试炼暂停',240,62,13,C.vellum,'center',2.09)
  text(c,bosses[g.target].name+'   ·   '+kits[r.kit].name,240,82,8,C.sub,'center')
  rule(c,158,94,164,C.edge,true)
  const go=()=>ui.escape()
  const opts:[string,()=>void][]=[
    ['继续交锋',go],
    [r.tab?'重开整组':'重新挑战',()=>ui.confirm('重新挑战？',r.tab?'本组成绩归零，从第一战再来。':'重置本场计时和生命。',()=>ui.startRound(r.restart()))],
    ['操作说明',()=>ui.push('manual')],['系统设置',()=>ui.push('settings')],
    ['回到试炼厅',()=>ui.confirm('结束挑战？','本次计时不计入最佳成绩。',()=>ui.returnToRecital(r))]
  ]
  ui.list(opts.length,()=>opts[p.index][1]())
  ui.onMap=ui.onMenu=ui.onBack=go
  for(const [i,[word]] of opts.entries()){
    const y=111+i*22.1
    if(i===p.index)current(c,161,y-9.49,158,19,ui.t)
    text(c,word,240,y,9.53,i===p.index?C.vellum:C.silver,'center')
    ui.row(i,158,y-10,164,21)
  }
  ui.foot('{ok} 确认      {back} 继续',stopwatch(g.ticks+r.total.ticks))
}


export function recap(ui:Stage){
  const {view:c,top:p}=ui,g=ui.g as RecitalGame,r=g.run
  const a=r.total,n=r.results.length,t=g.target
  const finish=r.complete,win=a.won,inter=win&&!finish
  const bg=stageOf(t),stamp=r.tab?rounds[r.index].name:bosses[t].name
  const grade=rating(a,n)
  const color=win?C.gold:'#f09f91'
  screenBase(c,bg.vista||bg.zone,.79)
  if(ui.settings.particles>0)embers(c,p.age,false,.48)
  header(c,'回声试炼',win?'BRAVO':'DA CAPO',stamp+'   ·   '+difficulties[r.mode])
  panel(c,27,53,426,157,C.edge,.87)
  const title=inter?'幕间休息':finish?grade===3?'无伤谢幕':'终演谢幕':'弦音暂歇'
  const right=win?r.fastest?'新时间纪录':r.bestGrade?'新评价':stars[grade]:'再来一次'
  face(ui,t,40,65,89)
  caps(c,title,144,77,14.13,color,'left',1.52)
  text(c,right,287,78,8.12,win?C.mint:C.silver,'right',61)
  text(c,bosses[t].name,144,103,10,C.vellum,'left',141)
  text(c,'第 '+n+' / '+r.stages.length+' 战   ·   '+kits[r.kit].name,144,124,8,C.sub)
  text(c,'本场   '+stopwatch(g.ticks),144,145,8.4,C.silver)
  rule(c,41,164,244,C.edge)
  if(inter){
    const next=p.save??=r.prepare()
    text(c,'下一位　'+bosses[r.current].name,41,179,8.5,C.gold,'left',240)
    text(c,'生命  '+next.savedHP+' / '+hpMax(next)+'      共鸣已满      药瓶  '+next.savedVials,41,196,7.65,C.mint,'left',243)
    if(p.age>.14){prefetch(stageOf(r.current));ui.audio.anticipate(battleTheme(r.current))}
  }else{
    const hint=win?grade===3?'整场没有一记攻击击中你。':grade===2?'华彩。下次试试不受伤地演完整曲。':'每场平均受击两次以内，可获得「华彩」。':bosses[t].tip
    paragraph(c,hint,41,181,242,8,C.silver,12.26,2)
  }
  line(c,299,65,299,197,C.edge)
  const rows:[string,string][]=[
    ['总时间',stopwatch(a.ticks)],['受击',String(a.injuries)],['格返',String(a.guards)],['最高连击',String(a.chain)]
  ]
  for(const [i,[name,v]] of rows.entries()){
    const y=79+i*22.1
    text(c,name,312,y,8,C.sub)
    text(c,v,439,y,9.2,i?C.vellum:color,'right')
  }
  rule(c,310,164,132,C.edge)
  const best=readMark(ui.book,r.key)
  text(c,'最佳时间',312,186,8,C.sub)
  text(c,best?stopwatch(best.time):'—',439,186,8.66,C.mint,'right')
  const leave=()=>ui.returnToRecital(r)
  const action=()=>ui.startRound(inter?r:r.restart())
  const prompts=[inter?'继续下一战':r.tab?'重开整组':'再战一次','回到试炼厅']
  ui.list(2,()=>p.index?leave():action())
  ui.onX=d=>ui.navY(d)
  ui.onBack=leave
  for(let i=0;i<2;i++){
    const x=168+i*144
    if(i===p.index)current(c,x-62,217,124,20,ui.t)
    text(c,prompts[i],x,227,9.4,i===p.index?C.vellum:C.sub,'center')
    ui.row(i,x-62,217,124,20)
  }
  ui.foot('{ok} 确认    {back} 回到试炼厅',r.tab?'连续讨伐':'单场重演')
}

