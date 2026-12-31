import type {Stage} from './ui.ts'
import {tryBlade,trySong} from './brasspaint.ts'
import {forms} from './forms.ts'
import {openStudy} from './studypaint.ts'
import type {Ability,Art,Weapon,Gear,Charm,Save,Reward} from './model.ts'
import {C,keyText,rule,current,header,screenBase,text,brush,panel,paragraph} from './letter.ts'
import {rect,ln,star,gradient,icon,glow,diamond} from './draw.ts'
import {clamp} from './math.ts'
import {prepareItem,powers,weapons,arts,charms,entry,kindOf,hpMax,flaskMax,atk,cost,slots} from './catalog.ts'
import {answer} from './cadence.ts'
import {detail,nameTag,wearing,bladeStats,songStats,replaceCharm} from './loadout.ts'
import {jewel} from './bookwork.ts'
import {measureStats,stamp,relic,beat,notice} from './regalia.ts'
import {goldwork} from './metal.ts'
import {tabs,scroll} from './options.ts'

interface Item {key:string;name:string;ok?:boolean;meta?:string;spare?:boolean}
function contents(s:Save,x:number){
  const items:Item[]=[]
  if(x<3){
    for(const k of s.inventory){
      if(kindOf(k)!==(['weapon','art','charm'][x]))continue
      const ok=wearing(s,k),spare=s.reserve.includes(k)
      items.push({key:k,name:nameTag(s,k),ok,spare,meta:ok?'装备中':spare?'备用':x===0?'剑击 '+atk(s,k as Weapon):x===1?'消耗 '+cost(s,k as Art):''})
    }
  }else if(x===3){
    for(const k in powers)if(s.flags[k])items.push({key:k,name:entry(k).name,ok:true,meta:'已掌握'})
  }else{
    const supplies:[Reward,string][]=[
      ['name',s.names+' / 6'],['pottery',['fragment1','fragment2','fragment3'].filter(k=>s.flags[k]).length+' / 3'],['verse',s.verses+' / 4'],
      ['scale',s.scales>=3?'已集齐  '+s.scales+' 枚':s.scales+' / 3'],['sigil',s.sigils+' / 3'],['shard',String(s.shards)],
      ['ore',String(s.ore)],['vial',String(flaskMax(s))],['health',String(s.health)],['soul',String(s.soul)],['coin',String(s.coins)]
    ]
    for(const [k,m] of supplies)items.push({key:k,name:entry(k).name,meta:m})
  }
  return items
}
function rack(ui:Stage,items:Item[]){
  const {view:c,top:p,s}=ui,lines=8,n=items.length,tab=p.tab
  const step=150/lines
  const start=clamp(p.index-4,0,Math.max(0,n-lines))
  panel(c,16,72,176,165,C.edge,.87,2)
  if(n<6&&tab<4){
    const a=79+n*step,h=233-a,y=a+h*.51
    const cap=tab===0?weapons:tab===1?arts:tab===2?charms:powers
    const count=Object.keys(cap).length
    const m=Math.min(103,h-23)
    if(m>20){
      stamp(c,tab,104,y-7,m,.34)
      rule(c,41,y+m*.5-2,126,C.edge)
      text(c,['佩剑','奏术','佩饰','能力'][tab]+'   '+n+' / '+count,104,y+m*.5+7,7.61,C.sub,'center')
    }
  }
  for(let i=start;i<Math.min(start+lines,n);i++){
    const item=items[i],h=p.index===i,y=79+(i-start+.5)*step
    if(h)current(c,22,y-step*.466,163,step*.932,ui.t)
    else if(i>start&&i!==p.index+1)ln(c,44,y-step*.5,179,y-step*.5,'#899eb31c',.37)
    icon(c,item.key,35,y,step*(h?.87:.77),h?1:.88)
    text(c,item.name,48,y,8.78,h?C.white:item.ok?C.gold:C.silver,'left',84,h?.89:.43)
    if(item.meta)text(c,item.meta,179,y,7.52,item.ok?C.mint:item.spare?C.gold:C.sub,'right',46,.78)
    if(item.ok&&tab!==3)diamond(c,149,y,1.24,C.mint)
    ui.row(i,20,y-step*.5,165,step)
  }
  scroll(c,185.5,81,146,n,start,lines)
  const tag=['佩剑','奏术','随身佩饰','探索能力','行囊'][tab]
  return tag
}
function plaque(ui:Stage,opt:Item,tag:string){
  const {view:c,s,top:p}=ui
  const k=opt.key,n=entry(k),x=p.tab
  const a=notice(ui,k)
  panel(c,201,72,263,165,C.edge,.94,4)
  rect(c,206,78,252,55,gradient(c,207,80,403,103,n.color+'20','#172f4a0b','#17263700'))
  relic(ui,245,107,k,58,a?.ok?a.time:-2)
  const title=nameTag(s,k),type=x===3?'探索能力':tag
  brush(c,title,284,98,17.24,n.color,'left',159,1.05,1.13)
  const label=opt.ok?(x===3?'常驻':'已装备'):opt.spare?'备用':x<3?'可装备':'旅途收集'
  if(a)text(c,a.line,285,119,8.17,a.ok?C.mint:C.ruby,'left',166)
  else if(x===0){
    const f=forms[k as Weapon]
    keyText(c,'{skill}  '+f.name+'   共鸣 '+f.mp,ui.pad,285,119,8.46,C.mint,'left',103,true,'field')
  }else if(!opt.ok&&x<2){
    const now=x===0?s.weapon:s.art
    text(c,'对比',285,119,8.29,C.sub)
    icon(c,now,316,118.7,13.22)
    text(c,nameTag(s,now),328,119,8.33,C.vellum,'left',61)
  }else text(c,type+'  ·  '+label,285,119,8.58,opt.ok?C.mint:C.silver)
  if(x===1){
    const mark=ui.pad.device==='pad'?'{attack} 试奏':ui.pad.device==='touch'?'试奏台':'{parry} 试奏'
    const open=()=>trySong(ui,k as Art)
    panel(c,392,109.7,58,18.74,C.rim,.88)
    keyText(c,mark,ui.pad,421,119,8.34,C.gold,'center',51,true,'menu')
    ui.hit(390,106.4,62,25,open)
    ui.onPage=open
  }
  if(x===0){
    const rank=s.rank[k]||0
    const mark=ui.pad.device==='pad'?'{attack} 试剑':ui.pad.device==='touch'?'试剑台':'{parry} 试剑'
    const open=()=>tryBlade(ui,k as Weapon)
    panel(c,392,109.7,58,18.74,C.rim,.88)
    keyText(c,mark,ui.pad,421,119,8.34,C.gold,'center',51,true,'menu')
    ui.hit(390,106.4,62,25,open)
    ui.onPage=open
    for(let i=0;i<3;i++)diamond(c,419+i*11,98,3.4,i<rank?C.gold:'#09121a',i<rank?C.white:C.edge,.59,1.33)
  }
  rule(c,211,137,243,C.edge)
  paragraph(c,detail(s,k),215,146.5,235,8.48,C.white,11.37,2)
}
function preview(ui:Stage,opt:Item){
  const {view:c,s,top:p,g}=ui,k=opt.key
  if(p.tab===0){
    const blade=k as Weapon
    const [name,power]=answer[blade]
    const f=forms[blade]
    text(c,'剑式 · '+f.name,215,171.58,8.17,C.mint)
    text(c,f.effect,268,171.58,7.97,C.white,'left',182)
    text(c,'合鸣 · '+name,215,184.31,8.17,C.gold)
    text(c,power,268,184.31,7.93,C.silver,'left',182)
    rule(c,211,191,244,C.edge)
    measureStats(c,bladeStats(s,blade),216,199.5,232,12.96)
  }else if(p.tab===1){
    const song=k as Art
    keyText(c,'{art} 施放',ui.pad,215,175,7.87,C.gold)
    text(c,'共鸣  '+Math.floor(g.p.mp)+'    可施放 '+Math.floor(g.p.mp/cost(s,song))+' 次',448,175,8.06,C.silver,'right')
    rule(c,211,185,244,C.edge,true)
    measureStats(c,songStats(s,song),216,198,232,19)
  }else if(p.tab===2){
    rule(c,214,173,237,C.edge,true)
    text(c,'佩饰',220,193,8.14,C.sub)
    text(c,s.charms.length+' / '+slots(s),220,208,9.4,C.gold)
    for(let i=0;i<slots(s);i++){
      const item=s.charms[i],x=slots(s)===3?277+i*70:309+i*85
      const h=item===k
      const color=item?entry(item).color:C.sub
      if(h)glow(c,x,196,21,color,.57)
      goldwork(c,'socket',x,196,35.41,item?1:.46,34.26)
      if(item)icon(c,item,x,196,19.2)
      else star(c,x,196,2.21,C.edge)
      text(c,item?entry(item).name:'空位',x,220,7.62,h?C.gold:item?C.white:C.sub,'center',63)
      if(item)ui.hit(x-28,178,56,49,()=>ui.select(s.inventory.filter(v=>kindOf(v)==='charm').indexOf(item)))
    }
  }else if(p.tab===3){
    rule(c,214,174,237,C.edge,true)
    keyText(c,entry(k).effect||'',ui.pad,332,189,8.44,C.gold,'center',229,true,'field')
    const list=Object.keys(powers)
    for(let i=0;i<list.length;i++){
      const xx=232+200*i/Math.max(1,list.length-1),id=list[i],ok=s.flags[id]
      if(id===k)diamond(c,xx,215,11.07,'#2d365091',C.gold,.54,1.04)
      if(ok){
        icon(c,id,xx,215,17.5,id===k?1:.72)
        ui.hit(xx-14,201,28,28,()=>ui.select(list.filter(r=>s.flags[r]).indexOf(id)))
      }else diamond(c,xx,215,3.31,'#0b1528',C.edge,.41)
    }
  }else{
    rule(c,214,178,237,C.edge,true)
    stamp(c,4,410,205,56,.37)
    text(c,'当前持有',216,204,8.39,C.sub)
    text(c,opt.meta||'',266,203,13,C.gold,'left',105)
  }
}
function empty(ui:Stage){
  const {top:p,view:c}=ui
  const power=p.tab===3
  panel(c,201,72,263,165,C.edge,.89,4)
  jewel(c,power?'waxing':'shell',332,111,43)
  brush(c,power?'沉睡的回声':'空着的佩饰槽',332,146,14.79,C.gold,'center')
  jewel(c,'mercy',332,161,94)
  paragraph(c,power?'第一道红潮幕后边还有路。\n先去外港东边找把守收费关的人。':'留意暗墙和锁起来的宝箱。\n灯市的调律师也有几件现货。',332,185,232,9.03,C.silver,15.51,3,'center')
}
export function inventory(ui:Stage){
  const {view:c,s,g,top:p}=ui
  screenBase(c,g.room.zone,.81)
  header(c,'装备与能力','EQUIPMENT','剑击  '+atk(s)+'     佩饰  '+s.charms.length+' / '+slots(s))
  tabs(ui,['武器','奏术','佩饰','能力','行囊'])
  const x=p.tab,items=contents(s,x)
  ui.list(items.length)
  const tag=rack(ui,items),opt=items[p.index]
  if(opt){plaque(ui,opt,tag);preview(ui,opt)}
  else empty(ui)
  const canWear=opt&&(x===2||x<2&&!opt.ok)
  if(canWear)ui.onAccept=()=>{
    const k=items[p.index].key as Gear
    ui.putOn(k,false)
    if(ui.top===p)beat(ui,k,wearing(s,k)?'已装备':'已取下')
  }
  ui.onMenu=()=>ui.escape()
  let shortcut=''
  if(x===3&&opt)ui.onAccept=()=>openStudy(ui,items[p.index].key as Ability)
  const action=x===2&&opt?.ok?'取下':x===2&&s.charms.length>=slots(s)?'替换':'装备'
  const suffix=(canWear?'{ok} '+action+'     ':x===3&&opt?'{ok} 观看与练习     ':'')+'{back} 返回'
  if(x<2&&opt&&!opt.ok){
    const k=opt.key as Gear
    const note=opt.spare?'移出备用':'设为备用'
    ui.onMore=()=>{
      if(prepareItem(s,k)){
        g.swapBuffer=0;g.commit();ui.click('sew')
        beat(ui,k,s.reserve.includes(k)?'已设为备用':'已移出备用')
      }
    }
    shortcut='{more} '+note+'    '
    const rest=keyText(c,suffix,ui.pad,0,0,8.04,C.silver,'right',281,false)
    const keyW=keyText(c,shortcut,ui.pad,0,0,8.04,C.silver,'right',281,false)
    ui.hit(463-rest-keyW-3,244,keyW+3,26,()=>ui.onMore?.())
  }
  ui.foot(shortcut+suffix,x<2&&s.reserve.length?'{prev} {next} 分类   {swap} 战中换装':'{prev} {next} 切换分类')
}
export function replace(ui:Stage){
  const {view:c,s,top:p}=ui,newItem=p.key as Charm
  screenBase(c,'cover',.85)
  header(c,'替换佩饰','REPLACE','佩饰  '+s.charms.length+' / '+slots(s))
  ui.list(s.charms.length,()=>{
    if(!replaceCharm(s,newItem,p.index))return
    ui.g.p.hp=Math.min(ui.g.p.hp,hpMax(s))
    ui.g.commit();ui.pop()
    if(ui.top.view==='inventory')beat(ui,newItem,'已装备')
    ui.click('forge')
  })
  const selected=s.charms[p.index]
  const next={...s,charms:s.charms.map((it,i)=>i===p.index?newItem:it)}
  const compare=(k:Charm,left:number,tag:string)=>{
    panel(c,left,49,210,127,C.rim,.89,k===newItem?2:4)
    text(c,tag,left+19,72,8.25,C.sub)
    relic(ui,left+165,86,k,52)
    brush(c,entry(k).name,left+18,94,15.26,entry(k).color,'left',103,.81,1)
    rule(c,left+13,118,183,C.edge)
    paragraph(c,detail(s,k),left+17,131,176,8.46,C.white,11.75,3)
  }
  compare(selected,16,'取下');compare(newItem,254,'装备')
  jewel(c,'sword',240,111,23,12)
  for(let i=0;i<s.charms.length;i++){
    const k=s.charms[i],h=i===p.index,x=17+(3-s.charms.length)*75+i*150
    if(h)current(c,x,192,143,32,ui.t)
    else rect(c,x,192,143,32,'#0b1528b5')
    icon(c,k,x+22,208,21)
    text(c,entry(k).name,x+41,208,9.54,h?C.vellum:C.silver)
    ui.row(i,x,189,145,39)
  }
  ui.onX=d=>ui.navY(d)
  const warn=ui.g.p.hp>hpMax(next)
  ui.foot('{ok} 替换    {back} 返回',warn?'生命将降至 '+hpMax(next):hpMax(s)!==hpMax(next)?'生命上限  '+hpMax(s)+' → '+hpMax(next):'{left} {right} 选择要取下的佩饰')
}
