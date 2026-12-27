import type {Stage} from './ui.ts'
import type {Art,Weapon,Gear,Charm,Save,Ability,Reward,Species,BossKind} from './model.ts'
import { C,key,keyText,promptText,rule,current,header,footer,screenBase,text,measure,caps,panel,paragraph,corner,pointer,embers,chip,portrait,fillMeter } from './letter.ts'
import { R,rect,stroke,dot,ln,diamond,ring,star,glow,polygon,clipRect,gradient,backdrop,icon,sprite,iconSprite,darken } from './draw.ts'
import { W,H,TAU,mod,clamp,sat,smooth,ease,timeText,pad } from './math.ts'
import {world,rooms,memories as tokens,treasures,warpRooms} from './world.ts'
import {overview} from './game.ts'
import {prepareItem,gear,powers,weapons,arts,entry,kindOf,has,hpMax,mpMax,flaskMax,atk,cost,artPower,critRate,needed,slots,zones,monsters,foes,bosses,MAX_LEVEL,storeItems,difficulties} from './catalog.ts'
import {memories} from './story.ts'
import {names,inscription} from './names.ts'
import {activeQuest,journalEntries,questID,objectives as course,questClue,selectQuest} from './quest.ts'
import {owns} from './save.ts'
import {answer} from './cadence.ts'
import {travelPlan} from './chart.ts'
import {tabs,scroll} from './options.ts'

const nameTag=(s:Save,id:string)=>entry(id).name+(s.rank[id]?' +'+s.rank[id]:'')
const wearing=(s:Save,k:Gear)=>s.weapon===k||s.art===k||s.charms.includes(k as Charm)
function place(ui:Stage,label:string,v:string,x:number,y:number,w:number,clr:string=C.vellum) {
  text(ui.view,label,x,y,8,C.sub)
  text(ui.view,v,x+w,y,8.59,clr,'right',w-measure(ui.view,label,8)-3)
}
export function pause(ui:Stage){
  const {view:c,g,s,top:p}=ui,o=overview(s),a=g.p
  const objectives=course(s,g.room.id)
  const resume=()=>ui.escape()
  const list:[string,()=>void,string][]=[
    ['继续探索',resume,'RESUME'],['装备与能力',()=>ui.push('inventory'),'EQUIPMENT'],
    ['潮汐图',()=>ui.bringMap(),'MAP'],['旅途手记',()=>ui.push('journal'),'JOURNAL'],
    ['异兽图鉴',()=>ui.push('codex'),'BESTIARY'],['操作说明',()=>ui.push('manual'),'GUIDE'],
    ['系统设置',()=>ui.push('settings'),'OPTIONS'],['记录与离开',()=>ui.push('system'),'ARCHIVE']
  ]
  darken(c,0,0,W,H,.78)
  header(c,'歇息','INTERMISSION',difficulties[s.mode]+(s.plus?' +'+s.plus:'')+'    '+timeText(s.seconds))
  panel(c,16,45,155,188,C.edge,.78)
  ui.onMenu=ui.onBack=resume
  ui.onMap=()=>ui.bringMap()
  ui.onMore=()=>ui.push('inventory')
  ui.list(list.length,()=>list[p.index][1]())
  for(let i=0;i<list.length;i++){
    const y=62+i*22.02,h=i===p.index
    if(h)current(c,23,y-9.45,141,19,ui.t)
    text(c,list[i][0],33,y,9.6,h?C.vellum:C.silver)
    caps(c,list[i][2],158,y+.5,5.44,h?C.gold:C.dusk,'right',.46,59)
    ui.row(i,22,y-10.94,145,21.88)
  }
  panel(c,181,45,283,117,C.edge,.86)
  portrait(c,'hero',190,54,83,98,true)
  rect(c,190,121,83,31,gradient(c,190,121,190,152,'#03091a00','#04071bd6','#04071bf2'))
  text(c,'弥洛',198,142,10.61,C.vellum)
  text(c,'Lv. '+s.level,265,143,8,C.gold,'right')
  const x=285
  place(ui,'生命',a.hp+' / '+hpMax(s),x,58,166,C.white)
  fillMeter(c,x,67,166,3.69,a.hp/hpMax(s),'#dd4560','#fd946c','#901624')
  place(ui,'共鸣',Math.floor(a.mp)+' / '+mpMax(s),x,81,166,C.silver)
  fillMeter(c,x,89,166,3.26,a.mp/mpMax(s),'#3e9ec8','#8be1fb','#205b92')
  place(ui,'经验',s.level===MAX_LEVEL?'已满':s.xp+' / '+needed(s.level),x,103,166)
  place(ui,'银铢',String(s.coins),x,118,77,C.gold)
  place(ui,'星铁',String(s.ore),x+95,118,71,C.gold)
  rule(c,x,127,166,C.edge)
  const equipped:Gear[]=[s.weapon,s.art,...s.charms]
  for(let j=0;j<slots(s)+2;j++){
    const k=equipped[j],xx=x+13+j*34
    diamond(c,xx,142,11.37,'#030b1c',k?C.edge:C.slate,.51)
    if(k)icon(c,k,xx,142,16.16)
    ui.hit(xx-12,131,24,23,()=>ui.push('inventory',{tab:j===0?0:j===1?1:2}))
  }
  panel(c,181,171,283,62,C.edge,.86)
  const title=ui.settings.guide?objectives[0]:zones[g.room.zone].name+' · '+g.room.name
  text(c,title,194,185,9.52,C.gold)
  text(c,'探索  '+o.percent.toFixed(1)+' %',451,185,7.65,C.mint,'right')
  rule(c,190,195,258,C.edge)
  const desc=ui.settings.guide?objectives[1]:'记录 '+s.records.length+' / '+tokens.length+'     铭牌 '+s.names+' / 6     乐谱 '+s.verses+' / 4     守门人 '+o.boss+' / '+o.bossTotal
  paragraph(c,desc,194,207,254,8.14,C.silver,11.42,2)
  ui.foot('{more} 装备    {map} 地图    {ok} 选择    {back} 返回',g.room.name)
}
export function system(ui:Stage) {
  const {view:c,s,g,top:p}=ui,m=ui.book.writable
  screenBase(c,g.room.zone,.81)
  header(c,'记录与离开','ARCHIVE','记录 '+pad(s.slot+1))
  const choices:[string,string,()=>void][]=[
    ['记录旅程','保留等级、物品和机关状态。下次从本室入口或最后休息的位置继续。',()=>{
      g.commit(true);ui.say(ui.book.writable?'已保存第 '+(s.slot+1)+' 栏。':'无法使用本地存储，请导出存档。')
    }],
    ['导出存档','将当前旅程下载为 JSON 文件。可在标题的「旅程记录」中导入。',()=>ui.export(s.slot)],
    ['返回休息处','回到「'+world[s.rest].name+'」并补满生命和药液。房间内的战斗将重置。',()=>ui.confirm('回到 '+world[s.rest].name+'？','保留已取得的物品与进度。',()=>{ui.escape();g.rewind('rest')})],
    ['返回标题',m?'进度会先写入当前栏位。下次在标题选择「继续旅程」。':'本地存储不可用。关闭页面前请先导出存档。',()=>ui.confirm('返回标题？',m?'将保存当前旅程。':'页面关闭后无法恢复，请先导出存档。',()=>ui.leave())]
  ]
  panel(c,43,62,174,141,C.rim)
  ui.list(choices.length,()=>choices[p.index][2]())
  for(let i=0;i<choices.length;i++){
    const y=86+i*31,h=p.index===i
    if(h)current(c,52,y-12,156,24,ui.t)
    text(c,choices[i][0],67,y,10.37,h?C.gold:C.silver)
    ui.row(i,52,y-14,152,28)
  }
  text(c,g.room.name,244,86,12.11,C.vellum)
  text(c,timeText(s.seconds),436,88,8.8,C.gold,'right')
  rule(c,239,101,202,C.edge)
  paragraph(c,choices[p.index][1],244,117,194,9.32,C.silver,14.57,5)
  text(c,m?'已开启自动记录':'请导出存档文件',244,186,8.3,m?C.mint:C.ruby)
  ui.foot('{ok} 选择    {back} 返回')
}
type Item={key:string;name:string;ok?:boolean;meta?:string;icon?:number}
function inventoryList(ui:Stage,items:Item[],accept?:()=>void,lines=8){
  const {view:c,top:p}=ui
  ui.list(items.length,accept)
  const start=clamp(p.index-Math.floor(lines*.5),0,Math.max(0,items.length-lines))
  const step=150/lines
  panel(c,16,72,185,165,C.edge,.82)
  if(!items.length){
    text(c,'尚未取得',108,148,10,C.sub,'center')
    return null
  }
  for(let i=start;i<Math.min(start+lines,items.length);i++){
    const n=items[i],h=p.index===i,y=79+(i-start+.5)*step
    if(h)current(c,22,y-step*.452,170,step*.904,ui.t)
    if(n.key)icon(c,n.icon??n.key,34,y,step*.82)
    text(c,n.name,n.key?47:32,y,lines>=9?8.44:8.8,h?C.white:n.ok?C.gold:C.silver,'left',111)
    if(n.meta)text(c,n.meta,186,y,7.4,n.ok?C.mint:C.rim,'right',45)
    if(n.ok&&!n.meta)diamond(c,177,y,2.38,C.gold)
    ui.row(i,22,y-step*.5,170,step)
  }
  scroll(c,194,81,146,items.length,start,lines)
  return items[p.index]
}
function itemPanel(ui:Stage,k:string,desc='',loading=false){
  const {view:c,s}=ui,n=entry(k)
  panel(c,210,72,254,165,C.edge,.86)
  const x=252,y=112
  if(!loading){
    glow(c,x,y,38,n.color,.37)
    ring(c,x,y,25,n.color+'73',.54)
    ring(c,x,y,26,n.color+'4c',.3)
    polygon(c,[x,y-29,x+29,y,x,y+29,x-29,y],'#060e2164',n.color+'76',.46)
    icon(c,k,x,y,35)
  }
  text(c,nameTag(s,k),291,103,12.03,n.color,'left',156)
  text(c,desc,291,123,8.18,C.silver,'left',154)
  rule(c,222,144,228,C.edge,true)
  const detail=k==='moon'&&s.flags.safeHarbor?'贴身闪避会缓时。格返或贴身闪避时，绯会追上一剑。':n.detail
  return paragraph(c,detail,224,158,226,8.77,C.white,12.76,3)
}
export function inventory(ui:Stage) {
  const {s,top:p,g,view:c}=ui
  screenBase(c,g.room.zone,.88)
  header(c,'装备与能力','EQUIPMENT','剑击  '+atk(s)+'    佩饰  '+s.charms.length+' / '+slots(s))
  tabs(ui,['武器','奏术','佩饰','能力','行囊'])
  const x=p.tab
  const items:Item[]=[]
  if(x<3){
    for(const k of s.inventory){
      if(kindOf(k)!==(['weapon','art','charm'][x]))continue
      const ok=wearing(s,k)
      items.push({key:k,name:nameTag(s,k),ok,meta:ok?'已装备':s.reserve.includes(k)?'备用':x===0?'剑击 '+atk(s,k as Weapon):x===1?'消耗 '+cost(s,k as Art):''})
    }
  }else if(x===3){
    for(const k in powers)if(s.flags[k])items.push({key:k,name:entry(k).name,ok:true,meta:'掌握'})
  }else{
    const supplies:[Reward,string][]=[
      ['name',s.names+' / 6'],['pottery',['fragment1','fragment2','fragment3'].filter(k=>s.flags[k]).length+' / 3'],['verse',s.verses+' / 4'],['scale',s.scales>=3?'已集齐  '+s.scales+' 枚':s.scales+' / 3'],['sigil',s.sigils+' / 3'],['shard',String(s.shards)],['ore',String(s.ore)],['vial',String(flaskMax(s))],['health',String(s.health)],['soul',String(s.soul)],['coin',String(s.coins)]
    ]
    for(const [k,m] of supplies)items.push({key:k,name:entry(k).name,meta:m})
  }
  const opt=inventoryList(ui,items,x<3?()=>{if(items[p.index])ui.putOn(items[p.index].key as Gear)}:undefined)
  if(opt){
    const k=opt.key,n=entry(k)
    itemPanel(ui,k,x<3?opt.ok?'已装备':s.reserve.includes(k as Gear)?'备用':'持有':x===3?'探索能力 · 常驻':'旅途收集')
    const y=209
    if(x===0){
      const w=k as Weapon,d=weapons[w],v=atk(s,w)
      const [name,power]=answer[w]
      text(c,'合鸣 · '+name+'    '+power,223,185,7.66,C.gold,'left',228)
      place(ui,'剑击',atk(s)+' → '+v,224,y-6,99,v>=atk(s)?C.mint:C.ruby)
      place(ui,'暴击',critRate(s,w)+' %',338,y-6,109)
      place(ui,'攻速',R(d.speed*100)+' %',224,y+10,99)
      place(ui,'调律',(s.rank[w]||0)+' / 3',338,y+10,109)
    }else if(x===1){
      const a=k as Art
      place(ui,'基础威力',String(artPower(s,a)),224,y-6,111)
      place(ui,'消耗',String(cost(s,a)),350,y-6,97)
      place(ui,'间隔',arts[a].cd.toFixed(2)+' 秒',224,y+10,111)
      keyText(c,'{art} 施放',ui.pad,447,y+10,8.18,C.gold,'right')
    }else if(x===2){
      for(let i=0;i<slots(s);i++){
        const k=s.charms[i],x=257+i*78
        if(k)icon(c,k,x,y-6,21)
        else diamond(c,x,y-6,9.6,C.night,C.edge,.62,1.12)
        text(c,k?entry(k).name:'空位',x,y+11,7.48,k?C.white:C.sub,'center',69)
      }
    }else if(x===3)keyText(c,n.effect||'',ui.pad,336,y+5,8.31,C.gold,'center',229)
    else{
      place(ui,'当前持有',opt.meta||'',224,y+4,221,C.gold)
    }
  }else{
    panel(c,210,72,254,165,C.edge,.78)
    paragraph(c,x===3?'守门人的能力会改变探索方式。\n留意那些暂时够不到的地方。':'佩饰可在宝箱和秘密通道中取得。\n灯市也有几件现货。',337,140,204,9.35,C.silver,17,4,'center')
  }
  ui.onMenu=()=>ui.escape()
  let shortcut=''
  if(x<2&&opt){
    const k=opt.key as Gear
    const note=s.reserve.includes(k)?'移出备用':'设为备用'
    ui.onMore=()=>{
      if(prepareItem(s,k)){
        g.swapBuffer=0
        g.commit();ui.click('sew')
        ui.say(s.reserve.includes(k)?entry(k).name+'  ·  已设为备用':entry(k).name+'  ·  已移出备用',.94)
      }else ui.say('请选择一件尚未装备的'+(x===0?'武器':'奏术')+'。',1.05)
    }
    shortcut='{more} '+note+'    '
    const rest=keyText(c,'{ok} 装备     {back} 返回',ui.pad,0,0,7.7,C.silver,'right',281,false)
    const keyW=keyText(c,shortcut,ui.pad,0,0,7.7,C.silver,'right',281,false)
    ui.hit(463-rest-keyW-3,244,keyW+3,26,()=>ui.onMore?.())
  }
  ui.foot(shortcut+(x<3?'{ok} '+(x===2&&opt?.ok?'取下':'装备')+'     ':'')+'{back} 返回',x<2?'{prev} {next} 分类   {swap} 战中换装':'{prev} {next} 切换分类')
}
export function replace(ui:Stage) {
  const {view:c,s,top:p}=ui
  screenBase(c,'cover',.82)
  panel(c,110,51,260,169,C.rim)
  text(c,'替换一件佩饰',240,73,11.26,C.vellum,'center')
  text(c,'要为「'+entry(p.key).name+'」腾出哪个位置？',240,93,8.69,C.silver,'center')
  rule(c,145,106,190,C.edge,true)
  ui.list(s.charms.length,()=>{
    s.charms[p.index]=p.key as Charm
    ui.g.p.hp=Math.min(ui.g.p.hp,hpMax(s))
    ui.g.commit()
    ui.pop();ui.click('forge')
  })
  for(let i=0;i<s.charms.length;i++){
    const k=s.charms[i],h=i===p.index,y=129+i*30
    if(h)current(c,136,y-12,201,24,ui.t)
    icon(c,k,156,y,19)
    text(c,entry(k).name,180,y,9.92,h?C.vellum:C.silver)
    ui.row(i,138,y-14,208,28)
  }
  ui.foot('{ok} 替换    {back} 返回')
}
export function shop(ui:Stage) {
  const {view:c,s,g,top:p}=ui
  screenBase(c,'foundry',.81)
  header(c,'灯市','THE TUNER','银铢  '+s.coins+'     星铁  '+s.ore)
  tabs(ui,['购买','调律'])
  if(p.tab===0){
    const offered=storeItems.map((x,index)=>({...x,index})).filter(x=>owns(s,x.gate))
    const items:Item[]=offered.map(x=>{
      const ok=x.id!=='ore'&&!!(s.flags['buy.'+x.id]||s.inventory.includes(x.id as Gear))
      return {key:x.id,name:entry(x.id).name,ok,meta:ok?'售罄':x.price+' 铢'}
    })
    const selected=inventoryList(ui,items,()=>{
      const a=offered[p.index]
      if(!a)return
      if(!g.buy(a.index)){
        ui.say(items[p.index].ok?'这件已经卖完了。':'还缺 '+Math.max(0,a.price-s.coins)+' 枚银铢。')
        ui.click('locked')
      }else ui.say('购入「'+entry(a.id).name+'」。')
    })
    if(selected){
      const k=selected.key
      itemPanel(ui,k,selected.ok?'售罄':selected.meta)
      text(c,selected.ok?'已经售出。':k==='ore'?'可反复购买。':'此物仅此一件。',224,209,8.51,C.gold)
    }
  }else{
    const list=s.inventory.filter(k=>k in weapons) as Weapon[]
    const chosen=inventoryList(ui,list.map(k=>({key:k,name:nameTag(s,k),ok:s.weapon===k,meta:s.weapon===k?'装备中':''})),()=>{
      const w=list[p.index]
      if(!g.forge(w)){ui.say((s.rank[w]||0)>=3?'这把剑已经调到最好的音色了。':'银铢或星铁不足。');ui.click('locked')}
      else ui.say('调律完成。')
    })
    if(chosen){
      const w=chosen.key as Weapon,n=s.rank[w]||0
      itemPanel(ui,w,'调律 '+n+' / 3')
      if(n<3){
        const future=atk({...s,rank:{...s.rank,[w]:n+1}},w)
        place(ui,'剑击',atk(s,w)+'  →  '+future,224,202,222,C.mint)
        place(ui,'所需','银铢 '+(62+62*n)+'   星铁 '+(n+1),224,218,222,C.gold)
      }else text(c,'调律已满。',224,210,9.08,C.gold)
    }
  }
  ui.foot('{ok} '+(p.tab?'调律':'购买')+'     {back} 离开','{prev} {next} 切换分类')
}


export function journal(ui:Stage) {
  const {view:c,s,g,top:p}=ui
  screenBase(c,'study',.83)
  header(c,'旅途手记','THE LOGBOOK','拾遗  '+s.records.length+' / '+tokens.length)
  tabs(ui,s.names||s.flags.metLight?['委托与线索','沿途拾遗','航行记录','黄铜铭牌']:['委托与线索','沿途拾遗','航行记录'])
  if(!p.tab){
    const list=journalEntries(s,g.room.id,ui.settings.guide)
    const tracked=ui.settings.guide?activeQuest(s,g.room.id):undefined
    const pinned=(q:typeof list[number])=>q[2]!=='hero'&&tracked&&questID(q)===questID(tracked)
    inventoryList(ui,list.map(q=>({key:'',name:q[0],meta:q[4]?'完成':pinned(q)?'★ 追踪':q[3],ok:!!q[4]||!!pinned(q)})))
    const [name,desc,w,meta,end]=list[p.index]
    panel(c,210,72,254,165,C.edge,.84)
    const face=w!=='twin'?w:s.flags.safeHarbor?'fei':s.flags.twin?'broken':s.flags.parted?'mask':s.flags.sawBoat?'watch':'fei'
    portrait(c,face,220,82,58,58,true)
    text(c,name,288,101,11.82,C.gold,'left',157)
    text(c,meta+(end?'  ·  已完成':''),288,122,8.52,C.mint)
    rule(c,221,150,229,C.edge)
    const selected=list[p.index],pin=pinned(selected)
    const detail=end||pin&&questClue(s,selected).desc||desc
    paragraph(c,detail,224,166,222,9.28,C.silver,14.05,4)
    const verb=end||!ui.settings.guide?'查看潮汐图':p.index?(pin?'取消追踪':'追踪这条线索'):tracked?'回到主线':'查看潮汐图'
    keyText(c,'{ok} '+verb,ui.pad,225,222,7.55,C.gold)
    ui.onAccept=()=>{
      if(ui.settings.guide&&!end){
        selectQuest(s,selected)
        g.commit()
      }
      ui.bringMap()
      if(ui.settings.guide&&p.index&&!end&&s.tracking){
        const {targets,cells}=questClue(s,selected)
        const id=travelPlan(ui).nearest(cells,targets)
        const [x,y]=id.split(',').map(Number)
        ui.top.x=x;ui.top.y=y
      }
    }
  }else if(p.tab===1){
    const known=s.records.filter(v=>memories[v])
    const items:Item[]=known.map(k=>({key:'verse',name:memories[k][0]}))
    const selected=inventoryList(ui,items)
    panel(c,210,72,254,165,C.edge,.86)
    if(selected){
      const id=known[p.index],mem=memories[id],site=rooms.find(r=>r.objects.some(o=>o.kind==='memory'&&o.value===id))
      text(c,mem[0],224,91,11.79,C.gold)
      if(site)text(c,site.name,449,91,7.77,C.sub,'right')
      rule(c,218,104,235,C.edge,true)
      paragraph(c,mem.slice(1).join('\n\n'),224,120,222,8.99,C.silver,13.14,9)
    }else paragraph(c,'拾起路边摊开的书页，就能在这里重读。',335,146,206,9.2,C.silver,14,3,'center')
  }else if(p.tab===3){
    const words=names.map((v,i)=>inscription(s,i))
    inventoryList(ui,words.map((v,i)=>({key:v.found?'name':'',name:v.title,meta:v.region,ok:v.found})),undefined,6)
    const a=names[p.index],e=words[p.index]
    panel(c,210,72,254,165,C.edge,.86)
    const col=e.found?a.color:C.rim,t=ui.t
    const n=e.returned?'引灯亭 · 灯已点亮':e.found?'背面的刻字':'守灯人的笔记'
    const image=e.found?a.room.vista||a.room.zone:'cove'
    backdrop(c,image,212,74,250,48,true,.46)
    rect(c,212,74,250,49,gradient(c,212,74,212,123,'#09142a20','#070f1d87','#071125ff'))
    const x=237,y=98
    ln(c,x,74,x,y-13,C.rim,.82)
    if(e.found)glow(c,x,y,32,col,.63+.14*Math.cos(t*3))
    diamond(c,x,y,17,C.night,C.edge,1.18,1.18)
    diamond(c,x,y,15,'#282340',col,.74,1.21)
    if(e.found)icon(c,'name',x,y,20)
    else text(c,'？',x,y,10,C.sub,'center')
    if(e.returned)star(c,x+11,y+7,3+1.46*Math.cos(t*3),C.white,t)
    text(c,e.title+(e.found?'  ·  '+a.job:''),262,91,11.7,C.vellum,'left',182,1.55)
    text(c,n,263,109,7.83,col,'left',169,1.16)
    paragraph(c,e.letter,224,133,225,9.24,C.white,13.61,3)
    rule(c,221,172,228,C.edge,true)
    if(e.reply)paragraph(c,e.reply,224,185,225,8.56,e.returned?C.gold:C.silver,12.26,2)
    if(e.found&&s.map[a.cell]){
      keyText(c,'{ok} 查看拾取地点',ui.pad,224,220,7.55,C.gold)
      ui.onAccept=()=>{
        const key=names[p.index].cell
        if(!s.map[key])return
        ui.bringMap()
        const [x,y]=key.split(',').map(Number)
        ui.top.x=x;ui.top.y=y
      }
    }
    text(c,'铭牌  '+s.names+' / 6',449,220,7.73,C.mint,'right')
  }else {
    const o=overview(s)
    panel(c,16,75,213,157,C.edge,.8)
    const columns:[string,string][]=[
      ['探索度',o.percent.toFixed(1)+' %'],['已踏足',o.cells+' / '+o.total],['宝藏',o.loot+' / '+o.treasures],
      ['点亮灯台',g.unlocked().length+' / '+warpRooms.length],['已达成结局',s.endings.length+' / 3'],['击破',String(s.kills)],['陨落',String(s.deaths)],['格返',String(s.parries)],['合鸣',String(s.duets)],['最高连击',String(s.bestChain)]
    ]
    for(let i=0;i<columns.length;i++)place(ui,...columns[i],31,88+i*14.61,183)
    panel(c,239,75,225,157,C.edge,.8)
    text(c,'守门人',252,90,9.88,C.gold)
    text(c,'交战时间',450,90,8.1,C.gold,'right')
    const entries=Object.keys(bosses) as BossKind[]
    for(let i=0;i<entries.length;i++){
      const k=entries[i],v=s.defeatTimes[k]
      place(ui,s.known[k]||v?bosses[k].name:'？？？',v?v.toFixed(1)+' 秒':'—',252,106+i*Math.min(15.36,116/(entries.length-1)),197)
    }
  }
  ui.foot('{back} 返回','{prev} {next} 切换分类')
}
export function codex(ui:Stage){
  const {view:c,s,top:p}=ui
  screenBase(c,'library',.86)
  const list=Object.keys(p.tab?bosses:foes) as Species[]
  const seen=list.filter(k=>s.known[k]||s.bestiary[k])
  header(c,'异兽图鉴','BESTIARY',seen.length+' / '+list.length)
  tabs(ui,['城中生灵','守门人'])
  const selected=inventoryList(ui,list.map((k,i)=>({key:'',name:seen.includes(k)?monsters[k].name:'？？？',meta:pad(i+1),ok:!!s.bestiary[k]})))
  const k=list[p.index],m=monsters[k]
  panel(c,210,72,254,165,C.edge,.86)
  if(seen.includes(k)){
    const room=rooms.find(r=>r.spawns.some(q=>q.kind===k))!
    backdrop(c,room.vista||room.zone,218,81,96,86)
    darken(c,218,81,96,86,.46)
    const f=Math.floor(ui.t*2)%2
    iconSprite(c,k+f,265,124,p.tab?78:62)
    stroke(c,218,81,96,86,C.edge,.54)
    text(c,m.name,324,93,10.76,m.color,'left',128)
    text(c,zones[room.zone].name,324,111,8.04,C.silver)
    place(ui,'基础生命',String(m.hp),324,130,126)
    place(ui,'击破次数',String(s.bestiary[k]||0),324,145,126)
    place(ui,'经验',String(m.xp),324,160,126)
    rule(c,222,178,226,C.edge,true)
    paragraph(c,m.tip,224,192,225,8.92,C.white,13,3)
  }else{
    text(c,'尚未相遇',337,140,11.41,C.sub,'center')
    text(c,'遇见它，便能写下第一笔。',337,166,8.01,C.dusk,'center')
  }
  ui.foot('{up} {down} 翻阅     {back} 返回','{prev} {next} 切换分类')
}
const manualPages:[string,string,string][][]=[
  [['移动','{left} {right}','方向键或摇杆移动。站定后按住上、下可观察竖井。'],
   ['跳跃','{jump}','松开就会降低高度。落地前一点按也能接上下一跳。'],
   ['穿过薄台','{down} ＋ {jump}','从木台、花枝和轻型踏板往下落。'],
   ['交谈与调查','{use}','停在灯台、居民或机关旁。向上也能互动。'],
   ['地图','{map}','确认可放标记。选择已探明的地点，可展开房间详图。'],
   ['追踪委托','','在手记中确认一条线索，潮汐图会标出已到访的目标。'],
   ['暂停','{menu}','在这里换装、读手记、修改设置和导出存档。']],
  [['剑击','{attack}','连续三斩。剑光一闪时再次挥剑可打出强化斩。'],
   ['上挑','{up} ＋ {attack}','迎击头顶敌人。蹲下挥剑则可压低身位。'],
   ['下刺','{down} ＋ {attack}','从空中下刺，命中后弹起。获得坠钟后改为猛坠。'],
   ['闪避','{dash}','短暂无敌。可中断剑招收势，也可穿过敌人。'],
   ['格返','{parry}','近身看金环收拢，远程等弹丸贴身。格返后接剑追斩。'],
   ['奏术','{art}','消耗共鸣。剑击命中后回充，失去目标时可自由瞄准。'],
   ['药液','{heal}','恢复约一半生命。饮用需要时间，灯台会补满药瓶。']],
  [['黄光与红光','','金光可以格返。红色交叉标志要用闪避或跳跃避开。'],
   ['灯火','','在灯台休息后再次互动，可在点亮的灯台间传送。'],
   ['暗墙','','松动的砖石会漏光。用剑多试几处看似死路的位置。'],
   ['吊钟','','普通的钟用剑敲响。留意机关和桥面是否会复原。'],
   ['调律','','在灯市用星铁与银铢强化剑。每把剑的音色各不相同。'],
   ['合鸣','{swap}','设好备用武器。击中后，剑尖闪金光时换装可发动合鸣。'],
   ['旅程记录','','经过房间、拾取和休息都会记录。失足将回到落脚处。']],
  [['绯潮步','{dash}','空中也能冲刺。冲刺时穿过红色潮幕。'],
   ['盐羽','{jump}','跳到半空再按一次起跳。落地、牵星时恢复。'],
   ['坠钟','{down} ＋ {attack}','空中对准金纹地板落下。重击的冲击能波及两侧。'],
   ['牵星索','{hook}','借金星荡向高处。拉索结束前能预先按下一次。'],
   ['复音','{art}','用奏术击破银墙与白钟。每五次连击发出一道剑波。'],
   ['留影针','{trace}','留一道影子踩住机关。再按折返，伤及路径上的敌人。'],
   ['上升气流','{jump}','按住跳跃乘风上升。气流会恢复空中的跳跃和冲刺。']],
  [['赤鲤衣','','白瓷潮宫的青芥能让你在发光的釉水中化作红鲤。'],
   ['游动','{left} {up}','支持八个方向，松手刹停。离水时恢复人形。'],
   ['冲撞','{dash}','朝当前方向撞破鱼纹闸，撞伤敌人并抵消普通弹丸。'],
   ['跃龙门','{jump}','在水里径直向上冲，跃出水面。能接跳跃与冲刺。'],
   ['水弹','{attack}','朝当前方向喷出水弹，打击附近的敌人。'],
   ['饮药','{heal}','在水里也能使用药瓶。']]
]
export function manual(ui:Stage){
  const {view:c,g,top:p,pad:input}=ui
  screenBase(c,'cloister',.87)
  header(c,'操作说明','FIELD GUIDE')
  tabs(ui,['探索','战斗','其他','机关与能力','游水'])
  const lines=manualPages[p.tab]
  panel(c,16,74,448,160,C.edge,.78)
  for(let i=0;i<lines.length;i++){
    const [a,b,s]=lines[i],y=90+i*(lines.length===7?21.17:25)
    text(c,a,30,y,8.92,C.gold)
    if(b)keyText(c,b,input,110,y,7.79,C.white,'center',75)
    text(c,s,b?158:114,y,8.84,C.silver,'left',b?295:337)
    if(i<lines.length-1)rule(c,24,y+11,431,'#29394e')
  }
  ui.onAccept=()=>ui.push('bind',{tab:input.device==='pad'?1:0})
  ui.foot('{ok} 按键设置    {back} 返回','{prev} {next} 切换分类')
}

