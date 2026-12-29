import type {Stage} from './ui.ts'
import type {Reward,Weapon} from './model.ts'
import {tryBlade} from './brasspaint.ts'
import {C,keyText,rule,current,header,text,brush,panel,paragraph} from './letter.ts'
import {rect,ln,icon,glow,gradient,backdrop,star,diamond} from './draw.ts'
import {clamp,sat} from './math.ts'
import {entry,storeItems,weapons,atk,hpMax,mpMax,flaskMax} from './catalog.ts'
import {detail,nameTag,stock,tuning} from './loadout.ts'
import {tabs,scroll} from './options.ts'
import {jewel,glint} from './bookwork.ts'
import {beat,notice,relic} from './regalia.ts'

const advice:Record<string,string>={
  needle:'听，燕尾针在唱高音。格返以后刺出去，快得很。',
  seal:'眼睛要是跟不上，就让这枚蜡印替你多等一刻。',
  chart:'离开一间屋子前，看看图上是不是还落着一颗星。',
  net:'那些孩子把它叫做网兜。捞钱的本事倒也不差。',
  vial:'留一口给回家的路。喝完了可以去灯下灌满。',
  health:'别小看这点心火。它可是从海底一路烧上来的。',
  ruby:'这是借来的脉搏。把它摘下来，那三十点也要跟着走。',
  soul:'瓶口朝向海面。听见了么？满满一瓶潮声。',
  clapper:'钟没了，舌头还在唱。少花点共鸣，多奏一回。',
  ore:'铸所的石头会唱歌。这块是升半音的，好好收着。'
}
const burnish:Record<Weapon,string>={
  fork:'双股只能一起调。少了一根，另一根会跟着走音。',
  needle:'针尖能挑出一根线来。让我再听听它的高音。',
  sabre:'船桅这一断，倒成了一把好刀。听这沉劲。',
  tutor:'学舍那只猫还在么？这把匕首是我给它看管的。',
  coral:'让我看看刺。花不见得喜欢被人拿来当剑使。',
  dirge:'别离得太近。再敲三下，这家伙就要醒了。',
  baton:'排练散了，影子还要再跳一曲。这棒子怪得很。',
  bluefin:'小心磕碰。青花瓷上的两尾鱼会咬我。',
  reed:'我没敢磨掉那两道刻痕。把松了的红线，给你重新系了一遍。',
  snips:'你妹妹剪过我整匹的云锦。只给我赔了一只小纸船。',
  glass:'别在太阳底下拔剑。会照见两个你，我怕认错了。'
}
type Row={id:Reward;name:string;meta:string;sold?:boolean;locked?:boolean}
function shelves(ui:Stage,rows:Row[],accept:()=>void){
  const {view:c,t,top:p}=ui
  ui.list(rows.length,accept)
  const n=rows.length,count=8,start=clamp(p.index-4,0,Math.max(0,n-count)),h=18.97
  panel(c,146,72,145,165,C.edge,.91)
  if(n<5){
    const y=80+n*h,w=Math.min(86,224-y)
    jewel(c,'seal',218,(y+227)*.5,w*.8,0,.37)
  }
  for(let i=start;i<Math.min(start+count,n);i++){
    const {id,name,meta,sold,locked}=rows[i]
    const y=79.4+(i-start+.5)*h,on=i===p.index
    if(on)current(c,152,y-h*.46,131,h*.92,t)
    else if(i>start&&p.index!==i-1)ln(c,166,y-h*.5,280,y-h*.5,'#8796b029',.38)
    icon(c,id,163,y,15.07,sold?.5:1)
    text(c,name,175,y,8.63,on?C.white:sold?C.dusk:C.silver,'left',66,.66)
    text(c,meta,279,y,7.55,sold?C.dusk:locked?'#f9a594':C.gold,'right',35,.63)
    ui.row(i,148,y-h*.5,136,h)
  }
  scroll(c,285,83,143,n,start,count)
}
function smith(ui:Stage,line:string,k:string){
  const {view:c,t}=ui
  const n=notice(ui,k)
  if(n?.ok&&!ui.settings.light){
    const a=1-sat(n.time*2)
    glow(c,124,138,65,'#ffad60',a*ui.settings.flash)
    for(let i=0;i<9;i++){
      const f=1-a
      star(c,131-Math.sin(i*7)*f*34,148-f*(50+Math.cos(i)*19)+f*f*41,2.1*a,'#ffdc83',i+4*f)
    }
  }
  rect(c,0,130,147,114,gradient(c,0,130,0,227,'#04061600','#080917cd','#071025fd','#070917'))
  if(!ui.settings.light)glint(c,41,177,73,t)
  brush(c,'钢琴婆婆',16,166,13.9,C.vellum,'left',82,1.22,1.35)
  jewel(c,'mercy',76,178,115,9.07)
  paragraph(c,line,16,190,120,9.19,C.white,12.6,4,'left','diary')
}
function display(ui:Stage,id:Reward,subtitle:string){
  const {s,view:c}=ui,n=notice(ui,id)
  panel(c,299,72,165,165,C.rim,.958,2)
  rect(c,303,77,157,54,gradient(c,381,74,381,128,entry(id).color+'17','#1a324500'))
  relic(ui,335,105,id,52,n?.ok?n.time:-2)
  brush(c,nameTag(s,id),367,97,13.12,entry(id).color,'left',88,.58,1)
  text(c,subtitle,368,115,8.08,C.gold,'left',87,.61)
  rule(c,306,131,151,C.edge)
  paragraph(c,detail(s,id),311,140,142,id in weapons?7.69:8.25,C.silver,id in weapons?10.6:11,id in weapons?2:4)
  if(id in weapons){
    const k=id as Weapon,open=()=>tryBlade(ui,k)
    ui.onPage=open
    const msg=ui.pad.device==='touch'?'进入试剑台':ui.pad.device==='pad'?'{attack} 试剑':'{parry} 试剑'
    const x=id==='tutor'?411:383
    panel(c,x-33,163,66,16,C.rim,.93,1)
    keyText(c,msg,ui.pad,x,171,8.05,C.gold,'center',60,true,'menu')
    ui.hit(x-36,161,72,19,open)
  }
  rule(c,308,181,147,C.edge)
}
function trade(ui:Stage){
  const {view:c,top:p,g,s}=ui
  const items=storeItems.map((_,i)=>stock(s,i)).filter(q=>q!==null)
  shelves(ui,items.map(v=>({id:v.id,name:entry(v.id).name,sold:v.sold,locked:v.short>0,meta:v.sold?'售罄':v.price+' 铢'})),()=>{
    const v=items[p.index]
    if(!g.buy(v.index)){
      beat(ui,v.id,v.sold?'已经售罄':'还差 '+v.short+' 铢',false)
      ui.click('locked')
    }else beat(ui,v.id,'购入「'+entry(v.id).name+'」')
  })
  const {id,sold,short,price}=items[p.index],n=notice(ui,id)
  display(ui,id,sold?'售罄':id==='ore'?'可反复购买':'仅此一件')
  const adviceLine=n?.ok?(id==='ore'?'瞧，它还热着。要不要趁热替你调一把剑？':'收好了。在灯下多照照，看看合不合心意。'):sold?'这件我记得卖给你了。怎么，还想要一件？':advice[id]
  smith(ui,adviceLine,id)
  if(!sold){
    const label=id==='health'?'生命上限  '+hpMax(s)+' → '+(hpMax(s)+15):id==='soul'?'共鸣上限  '+mpMax(s)+' → '+(mpMax(s)+12):
      id==='vial'?'药量  '+flaskMax(s)+' → '+(flaskMax(s)+1):id==='needle'?'剑击  '+atk(s)+' → '+atk(s,id):id==='ore'?'星铁  '+s.ore+' → '+(s.ore+1):'佩饰  ·  买下后可装备'
    text(c,label,382,194.4,8.28,C.silver,'center',141)
  }else text(c,'已收入行囊',382,194.4,8.26,C.sub,'center')
  const col=n?.ok?C.mint:sold?C.dusk:short?'#ff9f91':C.gold
  const status=n?.line||(sold?'售罄':short?'还差 '+short+' 枚银铢':price+' 银铢   ·   余 '+(s.coins-price))
  text(c,status,382,216,9.42,col,'center',142,.78)
  return !sold&&!short
}
function forge(ui:Stage){
  const {view:c,s,top:p,g}=ui
  const list=s.inventory.filter(k=>k in weapons) as Weapon[]
  shelves(ui,list.map(id=>({id,name:nameTag(s,id),meta:s.weapon===id?'装备中':(s.rank[id]||0)>=3?'已满':''})),()=>{
    const w=list[p.index]
    const b=tuning(s,w)
    if(!g.forge(w)){
      beat(ui,w,b.max?'已到最高调律':'还差 '+b.short,false)
      ui.click('locked')
    }else beat(ui,w,'调律成功   '+b.damage+' → '+b.future)
  })
  const w=list[p.index],a=tuning(s,w),n=notice(ui,w)
  display(ui,w,'调律 '+a.rank+' / 3')
  smith(ui,n?.ok?a.max?'准了。听听看，这个音和你来时的脚步一样。':'听到了吗？多了一层泛音。再往上调会用更多的铁。':a.max?'已经不能再敲了。剩下那点差别，就靠使剑的人了。':burnish[w],w)
  const damage=a.max?'剑击  '+a.damage:'剑击  '+a.damage+' → '+a.future
  text(c,n?.ok?n.line:damage,382,194,9.15,n?.ok||a.ready?C.mint:C.white,'center',140,.67)
  if(!a.max){
    const value=(x:number,id:'coin'|'ore',v:number,short:boolean)=>{
      icon(c,id,x,209,10.71)
      text(c,v+' '+entry(id).name,x+8,209,7.56,short?'#ffa18e':C.silver,'left',52)
    }
    value(321,'coin',a.price,a.price>s.coins);value(392,'ore',a.ore,a.ore>s.ore)
    text(c,a.short?'还差 '+a.short:'可调律',382,223,7.84,a.short?'#ff9f97':C.gold,'center',139)
  }else{
    for(let i=0;i<3;i++)diamond(c,370+12*i,206,2.25,C.gold,C.rim,.52,1.15)
    text(c,'已到最高调律',382,220,8.62,C.gold,'center')
  }
  return a.ready
}
export function shop(ui:Stage){
  const {view:c,s,top:p,t}=ui
  backdrop(c,'brassBench',0,0,480,270)
  rect(c,0,0,480,270,gradient(c,0,0,406,143,'#0a11243b','#07112232','#061124cd','#040b20d9'))
  rect(c,0,0,480,47,gradient(c,0,0,0,47,'#04051aef','#060822c3','#070c2300'))
  header(c,'灯市','THE TUNER')
  for(const [id,x,value] of [['coin',274,s.coins],['ore',382,s.ore]] as const){
    icon(c,id,x,18.33,15.12)
    text(c,entry(id).name,x+12,18.73,8.39,C.sub)
    text(c,value,x+74,18.39,10.37,C.gold,'right',48,.89)
  }
  if(!ui.settings.light){
    glow(c,39,26,35,'#fe9b4f',.13+.08*Math.cos(t*3.6))
    glow(c,111,35,29,'#ffd877',.12+.05*Math.sin(t*3.1))
  }
  tabs(ui,['购买','调律'],146,44,318)
  const can=p.tab===0?trade(ui):forge(ui)
  ui.foot((can?'{ok} '+(p.tab?'调律':'购买')+'     ':'')+'{back} 离开','{prev} {next} 切换分类')
}
