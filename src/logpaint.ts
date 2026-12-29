import type {Stage} from './ui.ts'
import type {BossKind,Zone} from './model.ts'
import {C,text,brush,keyText,rule,panel,current,portrait} from './letter.ts'
import {jewel,corners,fillet,rosette} from './bookwork.ts'
import {images,clipRect,gradient,backdrop,rect,ln,dot,diamond,glow,star} from './draw.ts'
import {crest} from './landmarks.ts'
import {timeText,clamp} from './math.ts'
import {districts,vignette,type District} from './logbook.ts'
import {mapAt,world,warpRooms} from './world.ts'
import {overview} from './game.ts'
import {zones,bosses} from './catalog.ts'
import {scroll} from './options.ts'
import {travelPlan} from './chart.ts'
import {readWatch} from './nightwatch.ts'
import {reveal} from './pages.ts'
import {questClue,type Quest} from './quest.ts'

export function requestPage(ui:Stage,selected:Quest,pin:boolean,verb:string){
  const {view:c,s}=ui
  const [name,desc,w,meta,end]=selected
  const art=vignette(s,selected)
  const duo=w==='twin'||w==='hero'&&art==='sisters'
  panel(c,210,72,254,165,C.rim,.954,0)
  if(duo){
    // Keep both faces and the waterline in frame. A wide centre crop
    // amputates the heads in the ferry illustration.
    const src=images[art]
    c.save()
    clipRect(c,212,74,250,84)
    c.imageSmoothingEnabled=true
    const width=165
    c.drawImage(src,462-width,art==='pledge'?68:74,width,src.height*width/src.width)
    c.restore()
    rect(c,212,74,250,84,gradient(c,212,0,462,0,'#080d22','#181930','#17152a','#060a1d00','#01061a00','#01061a00','#01061a00'))
    rect(c,212,74,250,84,gradient(c,0,77,0,158,'#06112900','#06132400','#07112700','#10192c'))
    jewel(c,'plume',256,90,21,6.31)
  }else{
    backdrop(c,art,212,74,250,82)
    rect(c,212,74,250,84,gradient(c,212,78,212,158,'#03061300','#07091717','#050919bf','#0f192c'))
    rect(c,274,103,188,52,gradient(c,274,0,462,0,'#040619af','#08081c66','#070c1d00'))
    glow(c,250,113,37,pin?'#e97f52':'#ffe59b',.44)
    portrait(c,w==='postcard'?'echo':w,222,86,54.68,54.68,true)
  }
  if(end){
    jewel(c,'seal',442,137,24.46,30.53)
  }else if(pin){
    const x=duo?286:447
    jewel(c,'bookmark',x,94.8,14.07,45.5)
    star(c,x,105,3+.5*Math.cos(ui.t*3),C.gold)
  }
  brush(c,name,duo?221:286,duo?113:116.92,13.83,C.vellum,'left',duo?81:140,.79,1.24)
  text(c,meta+(end?'  ·  已完成':pin?'  ·  追踪中':''),duo?222:287,136,8.41,end?C.mint:C.gold,'left',duo?85:132,1.03)
  const detail=end||pin&&questClue(s,selected).desc||desc
  reveal(c,detail,detail.length,223,162,228,9.37,13.37,4,C.silver)
  rule(c,221,210,232,C.edge,true)
  keyText(c,'{ok} '+verb,ui.pad,224,222,7.85,C.gold)
  ui.hit(214,211,116,25,()=>ui.accept())
  if(w==='twin'&&s.flags.twin){
    const status=readWatch(s)
    keyText(c,'{more} 前夜船票   '+status.count+' / 3',ui.pad,449,222,7.85,C.mint,'right',108)
    ui.hit(333,209,129,28,()=>ui.onMore?.())
  }
  fillet(c,210,72,254,165,C.rim)
  corners(c,'quill',210,72,254,165,16.5)
}

function cover(ui:Stage,name:string,label:string,hint:string,emblem?:Zone){
  const {view:c}=ui
  backdrop(c,name,193,74,269,56)
  rect(c,193,74,269,59,gradient(c,0,74,0,133,'#07112813','#02081d38','#070917a8','#101a2e'))
  rect(c,193,74,205,57,gradient(c,193,0,391,0,'#061126c6','#07122473','#03081b00'))
  const x=emblem?250:208
  if(emblem){
    dot(c,221,101,19.5,'#06091aab')
    rosette(c,221,101,20.74,0,.8)
    crest(c,emblem,221,101,37.61)
  }
  brush(c,label,x,94.61,14.54,C.vellum,'left',173,1.04,1.18)
  text(c,hint,x,114,8.11,C.gold,'left',151,.93)
  rule(c,204,131.7,247,C.edge,true)
}
function lines(ui:Stage,rows:[string,string][],x:number,y:number,right:number,dist:number,accent:string=C.mint){
  const c=ui.view
  for(let i=0;i<rows.length;i++){
    const [key,value]=rows[i],cy=y+i*dist
    text(c,key,x,cy,8.11,C.sub,'left',right*.54)
    text(c,value,x+right,cy,8.48,i===0?accent:C.vellum,'right',right*.56)
  }
}
function summary(ui:Stage){
  const {view:c,s,g}=ui,o=overview(s)
  cover(ui,'registry','航行记录',timeText(s.seconds)+'   ·   Lv. '+s.level)
  lines(ui,[['探索度',o.percent.toFixed(1)+' %'],['已踏足',o.cells+' / '+o.total],['宝藏',o.loot+' / '+o.treasures],
    ['灯台',g.unlocked().length+' / '+warpRooms.length],['结局',s.endings.length+' / 3']],205,145,108,19.16)
  lines(ui,[['最高连击','× '+s.bestChain],['击破',String(s.kills)],['格返',String(s.parries)],['合鸣',String(s.duets)],
    ['陨落',String(s.deaths)]],337,145,112,19.16,C.gold)
  ln(c,325,144,325,220,C.edge,.49)
}
function report(ui:Stage,area:District){
  const {view:c}=ui
  const z=zones[area.zone],plan=travelPlan(ui)
  const selected=plan.nearest(area.focus,[])
  const r=world[mapAt[selected]]
  cover(ui,area.zone,z.name,z.english,area.zone)
  if(area.done)jewel(c,'seal',437,101,30,37.6)
  const list:[string,number,number][]=[
    ['已踏足',area.area.seen,area.area.total],['宝藏',area.loot,area.total],
    ['沿途拾遗',area.read,area.papers],['点亮灯台',area.lit,area.lamps],
    ['守门人',area.defeated,area.bosses]
  ]
  for(let i=0;i<list.length;i++){
    const [name,n,total]=list[i],y=144+i*14.5
    const progress=total>0?n/total:0,ink=progress===1?C.gold:z.light
    text(c,name,206,y,8.08,total?C.silver:C.dusk)
    const x=252,w=137
    rect(c,x,y-1.72,w,3.44,'#030518')
    if(total){
      rect(c,x,y-1.46,w*progress,2.97,gradient(c,x,y-2,x,y+1.6,ink,progress===1?'#d89b40':z.color))
      for(let j=1;j<total;j++)ln(c,x+w*j/total,y-2,x+w*j/total,y+2,'#0307129f',.67)
      if(progress===1)diamond(c,396,y,1.82,ink)
    }
    text(c,total?n+' / '+total:'—',449,y,8.21,total?ink:C.dusk,'right',42)
  }
  rule(c,204,212,245,C.edge)
  const msg=area.seeking?'罗盘感应到宝藏':area.lit?'已点亮的灯台':'已经踏足'
  text(c,msg,206,223,7.87,area.seeking?C.gold:C.sub,'left',86)
  keyText(c,'{ok} 查看「'+r.name+'」',ui.pad,448,223,8.29,C.mint,'right',156)
  ui.onAccept=()=>{
    ui.bringMap()
    const [x,y]=selected.split(',').map(Number)
    ui.top.x=x;ui.top.y=y
  }
  ui.hit(194,212,269,25,()=>ui.accept())
}
function rivals(ui:Stage){
  const {view:c,s}=ui
  const enemies=Object.keys(bosses) as BossKind[]
  const o=overview(s)
  text(c,'守门人   '+o.boss+' / '+o.bossTotal,207,86,9.58,C.gold)
  text(c,'交战时间',449,86,8.1,C.gold,'right')
  rule(c,204,96,245,C.edge)
  for(let i=0;i<enemies.length;i++){
    const k=enemies[i],v=s.defeatTimes[k],f=s.flags[k]
    const seen=s.known[k]||v||f
    const y=105.5+i*12.06
    diamond(c,209,y,1.57,f?C.gold:C.ink,f?C.gold:C.edge,.51,1.32)
    text(c,seen?bosses[k].name:'？？？',218,y,8.3,seen?C.vellum:C.dusk,'left',140)
    text(c,v?v.toFixed(1)+' 秒':'—',449,y,8.36,v?C.mint:C.dusk,'right')
  }
}
export function almanac(ui:Stage){
  const {view:c,top:p,s}=ui
  const list=districts(s)
  const names=['本次旅程','守门人',...list.map(v=>zones[v.zone].name)]
  panel(c,16,72,165,165,C.rim,.86)
  ui.list(names.length)
  const first=clamp(p.index-4,0,Math.max(0,names.length-8))
  const step=18.92
  for(let i=first;i<Math.min(first+8,names.length);i++){
    const y=88+(i-first)*step,h=i===p.index,row=list[i-2]
    if(h)current(c,22,y-8.88,148,17.76,ui.t)
    if(row){
      crest(c,row.zone,35,y,15.6)
      text(c,row.area.seen+' / '+row.area.total,164,y,7.45,row.done?C.gold:C.sub,'right',37)
    }else jewel(c,i?'sword':'shell',35,y,14,11.5,.87)
    text(c,names[i],49,y,8.82,h?C.vellum:row?.done?C.gold:C.silver,'left',80)
    if(i===1)text(c,overview(s).boss+' / '+Object.keys(bosses).length,164,y,7.43,C.sub,'right')
    if(row?.done)star(c,120,y,2.2,C.gold)
    ui.row(i,22,y-step*.5,148,step)
  }
  scroll(c,172,81,146,names.length,first,8)
  panel(c,191,72,273,165,C.rim,.932,0)
  if(!p.index)summary(ui)
  else if(p.index===1)rivals(ui)
  else report(ui,list[p.index-2])
  fillet(c,191,72,273,165,C.rim)
  corners(c,'quill',191,72,273,165,14.13)
}
