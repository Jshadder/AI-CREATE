import type {Stage} from './ui.ts'
import type {Gear} from './model.ts'
import {C,header,text,caps,paragraph,brush,rule,panel,embers} from './letter.ts'
import {rect,clipRect,diamond,gradient,glow,images,icon,darken,ln,star,radial} from './draw.ts'
import {jewel,ribbon,glint,rosette} from './bookwork.ts'
import {W,H,smooth,timeText} from './math.ts'
import {overview} from './game.ts'
import {entry,kindOf,slots,MAX_LEVEL,needed,zones,difficulties} from './catalog.ts'
import {objectives} from './quest.ts'
import {memories} from './world.ts'
import {chasedRail,enamel,goldwork} from './metal.ts'

function portrait(ui:Stage){
  const {view:c,t,s,top:p}=ui
  const x=214,active=ui.settings.particles>0&&!ui.settings.light
  rect(c,106,34,228,206,radial(c,x,129,110,'#f5c18880','#85534771','#14305854','#040e2400'))
  rosette(c,x,104,68,active?t:0,.39)
  for(const d of [-1,1]){
    const sx=x+d*53
    star(c,sx,70,1.69,'#ffebb9')
    ln(c,sx,67,sx,42,'#f5c38b68',.42)
    diamond(c,sx,56,1.62,C.rim)
  }
  const img=images.intermission
  const m=active?1-smooth(p.age*6):0
  c.save()
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low'
  clipRect(c,134,34,154,162)
  const w=145
  c.drawImage(img,138-3*m,37.7+1.21*m,w,w*img.height/img.width)
  rect(c,135,127,154,69,gradient(c,135,127,135,185,'#03091900','#0309196a','#030919f2','#030919'))
  c.restore()
  if(active){
    c.save();clipRect(c,138,35,148,135)
    embers(c,t,true,.59)
    c.restore()
  }
  rect(c,151,143,130,27,gradient(c,151,0,281,0,'#150b1700','#120b21bd','#06081ad4','#02061900'))
  brush(c,'弥洛',178,154,16,C.white,'left',53,2,1.43)
  text(c,'Lv. '+s.level,250,157,9.42,C.gold,'right',39,1.1)
  jewel(c,'mercy',213,166,94,7)
}

function equipment(ui:Stage){
  const {view:c,s}=ui
  const items:Gear[]=[s.weapon,s.art,...s.charms]
  const n=2+slots(s)
  for(let j=0;j<n;j++){
    const k=items[j],xx=300+j*(146/(n-1)),y=135
    const color=k?entry(k).color:C.edge
    const tab=j===0?0:j===1?1:2
    if(k)glow(c,xx,y,18,color,.33)
    diamond(c,xx,y,10.26,'#01051bee')
    if(j>0){
      const dx=146/(n-1)
      ln(c,xx-dx+12,y,xx-12,y,C.edge,.41)
      diamond(c,xx-dx*.5,y,1,C.rim)
    }
    goldwork(c,'socket',xx,y,30.73,k?.98:.68,28.68)
    if(k)icon(c,k,xx,y,16.84)
    else{
      star(c,xx,y,2.27,'#e7c48397')
      diamond(c,xx,y,1.3,C.slate)
    }
    text(c,k?entry(k).name:'佩饰',xx,y+19.4,7.2,k?C.silver:C.dusk,'center',n===5?35:44,.62)
    ui.hit(xx-16,y-14,32,38,()=>{
      const index=k?s.inventory.filter(a=>kindOf(a)===kindOf(k)).indexOf(k):0
      ui.click()
      ui.push('inventory',{tab,index:Math.max(0,index)})
    })
  }
}
function state(ui:Stage){
  const {view:c,vitals:v,s}=ui
  const x=299,w=147,reduced=ui.settings.light||ui.settings.flash<=.15
  const score=needed(s.level)
  let y=51
  for(const [i,bar] of [v.life,v.resonance,v.experience].entries()){
    const h=[4.42,3.43,2.12][i]
    const num=i===2?(s.level===MAX_LEVEL?'已满':Math.round(bar.value*score)+' / '+score):
      (i===0?bar.numeral:Math.floor(bar.value))+' / '+bar.limit
    const col=[C.ruby,C.aqua,C.gold][i]
    diamond(c,x-7,y,1.99,col,C.ink,.53,1.32)
    text(c,['生命','共鸣','经验'][i],x,y,8.1,C.silver)
    text(c,num,x+w,y,8.83,i===2?C.gold:C.white,'right')
    chasedRail(c,x,y+7,w,h,true)
    enamel(c,x,y+7,w,h,bar,reduced,1,i===0?8:0)
    y+=23
  }
  equipment(ui)
}
export function pause(ui:Stage){
  const {view:c,g,s,top:p,t}=ui,o=overview(s)
  const [target,clue]=objectives(s,g.room.id)
  const resume=()=>ui.escape(),book=()=>ui.push('journal')
  const list:[string,()=>void,string][]=[
    ['继续探索',resume,'RESUME'],['装备与能力',()=>ui.push('inventory'),'EQUIPMENT'],
    ['潮汐图',()=>ui.bringMap(),'MAP'],['旅途手记',book,'JOURNAL'],
    ['异兽图鉴',()=>ui.push('codex'),'BESTIARY'],['操作说明',()=>ui.push('manual'),'GUIDE'],
    ['系统设置',()=>ui.push('settings'),'OPTIONS'],['记录与离开',()=>ui.push('system'),'ARCHIVE']
  ]
  darken(c,0,0,W,H,.76)
  rect(c,0,0,480,270,gradient(c,0,0,480,0,'#081223af','#050d1e79','#0d182a8a','#020819ba'))
  portrait(ui)
  header(c,'歇息','INTERMISSION',difficulties[s.mode]+(s.plus?' +'+s.plus:'')+'    '+timeText(s.seconds))
  const money=(id:string,x:number,value:number)=>{
    icon(c,id,x,19,13.7)
    text(c,entry(id).name,x+10,19,7.6,C.sub)
    text(c,value,x+30,18.92,8.45,C.gold,'left',35,.55)
  }
  money('coin',210,ui.vitals.shownCoins());money('ore',291,s.ore)
  ui.onMenu=ui.onBack=resume
  ui.onMap=()=>ui.bringMap()
  ui.onMore=()=>ui.push('inventory')
  ui.list(list.length,()=>list[p.index][1]())
  panel(c,15,44,133,190,C.edge,.96,3)
  for(let i=0;i<list.length;i++){
    const y=61.28+i*22.2,h=i===p.index
    if(h){
      ribbon(c,4,y-9,156,18)
      if(!ui.settings.light)glint(c,38,y+8,81,t)
    }else if(i>0&&i!==p.index+1)ln(c,32,y-11,130,y-11,'#90765344',.41)
    text(c,list[i][0],32,y,h?10.39:9.65,h?C.vellum:C.silver,'left',54,h?1.12:.59)
    caps(c,list[i][2],123.8,y+.83,5.75,h?C.gold:C.dusk,'right',.37,38,'roman',.72)
    ui.row(i,17,y-11,128,22)
  }
  state(ui)
  const guide=ui.settings.guide
  panel(c,157,174,307,60,C.edge,.94,4)
  jewel(c,'compass',178,188,20)
  text(c,guide?target:zones[g.room.zone].name+' · '+g.room.name,193,187.72,10.43,C.gold,'left',169,.63)
  text(c,'探索  '+o.percent.toFixed(1)+' %',449,188,8.21,C.mint,'right')
  rule(c,191,196,258,C.edge)
  const desc=guide?clue:'记录 '+s.records.length+' / '+memories.length+'     铭牌 '+s.names+' / 6     乐谱 '+s.verses+' / 4     守门人 '+o.boss+' / '+o.bossTotal
  paragraph(c,desc,172,206,275,8.52,C.silver,10.34,3)
  ui.hit(157,174,307,60,()=>{ui.click();ui.push('journal',{tab:guide?0:2})})
  ui.foot('{more} 装备    {map} 地图    {ok} 选择    {back} 返回',zones[g.room.zone].name+'  ·  '+g.room.name)
}
