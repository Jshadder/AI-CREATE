import {readWatch} from './nightwatch.ts'
import type {Stage} from './ui.ts'
export {pause} from './intermission.ts'
import type {Species,BossKind} from './model.ts'
import {recollections,type Memory} from './remembrance.ts'
import {endingsSeen,type Print} from './finals.ts'
import {leaf,pageTitle,reveal} from './pages.ts'
import {stamp} from './regalia.ts'
import {jewel,corners,fillet,glint,rosette} from './bookwork.ts'
import { C,brush,key,keyText,promptText,rule,current,header,footer,screenBase,text,measure,caps,panel,paragraph,corner,pointer,embers,chip,portrait } from './letter.ts'
import { R,rect,stroke,dot,ln,diamond,ring,star,glow,polygon,clipRect,gradient,backdrop,icon,sprite,iconSprite,darken } from './draw.ts'
import { W,H,TAU,mod,clamp,sat,smooth,ease,timeText,pad } from './math.ts'
import {world,rooms,memories as tokens,treasures,warpRooms} from './world.ts'
import {overview} from './game.ts'
import {zones,monsters,foes,bosses,isBoss} from './catalog.ts'
import {blocking,sample} from './acting.ts'
import {differentPhases} from './boss.ts'
import {Rehearsal,moveTitles} from './rehearsal.ts'
import {specimen} from './draw.ts'
import {bestiary as newFoes} from './bestiary.ts'
import {memories} from './story.ts'
import {names,inscription} from './names.ts'
import {activeQuest,journalEntries,questID,questClue,selectQuest} from './quest.ts'
import {travelPlan} from './chart.ts'
import {tabs,scroll} from './options.ts'

function place(ui:Stage,label:string,v:string,x:number,y:number,w:number,clr:string=C.vellum) {
  text(ui.view,label,x,y,8,C.sub)
  text(ui.view,v,x+w,y,8.59,clr,'right',w-measure(ui.view,label,8)-3)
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
export {inventory,replace} from './wardrobe.ts'
export {shop} from './market.ts'

function playback(ui:Stage,episodes:Memory[]){
  const {top:p,view:c}=ui
  const row=episodes[p.index]||episodes[0]
  const start=()=>ui.push('dialogue',{lines:row.lines,memory:row})
  const x=209,y=73,w=255,h=163
  inventoryList(ui,episodes.map((a,i)=>({key:'moon',icon:a.id==='lunch'?71:a.id==='boat'?43:a.id==='duel'?0:35,name:a.title,meta:pad(i+1)})),start)
  backdrop(c,row.art,x,y,w,h)
  rect(c,x,y,w,h,gradient(c,x,138,x,230,'#01041700','#060b21b3','#03071bee'))
  fillet(c,x,y,w,h,C.rim);corners(c,'quill',x,y,w,h,18.33)
  jewel(c,'bookmark',x+w-18,y+15,11.36)
  brush(c,row.title,225,188,15.99,C.vellum,'left',213,.79,1.27)
  text(c,row.room,226,214,8.92,C.gold,'left',107,.95)
  keyText(c,'{ok} 重看',ui.pad,447,214,8.42,C.white,'right',106)
  ui.hit(x,y,w,h,start)
}
function showcase(ui:Stage,prints:Print[]){
  const {top:p,view:c}=ui
  const row=prints[p.index]||prints[0]
  const play=()=>ui.push('story',{key:row.key,screening:row})
  const help=row.version==='alone'?'在新的旅程里，绯也许会有别的回答。':row.version==='wait'?'窗边的位子还空着。':row.key==='toll'?'港口的窗前多了一只碗。':row.key==='tide'?'一共十二声。':'有人给我们留了早饭。'
  const x=210,y=72,w=254,h=164
  inventoryList(ui,prints.map((a,i)=>({key:'moon',icon:a.version==='wait'?35:a.version==='alone'?10:71,name:a.title,meta:a.line})),play)
  backdrop(c,row.art,x,y,w,h)
  rect(c,x,y,w,h,gradient(c,x,120,x,232,'#02051b00','#02051b74','#06091bed'))
  fillet(c,x,y,w,h);corners(c,'quill',x,y,w,h,20)
  brush(c,row.title,226,174,16.65,C.vellum,'left',213,.75,1.27)
  text(c,help,226,195,8.45,C.silver,'left',220,.81)
  text(c,row.line,226,218,8.56,C.gold,'left',117,1.02)
  keyText(c,'{ok} 观看尾声',ui.pad,447,218,8.51,C.white,'right',106)
  ui.hit(x,y,w,h,play)
}
function notebook(ui:Stage){
  const {s,view:c,top:p}=ui
  const known=s.records.filter(v=>memories[v])
  const items:Item[]=known.map(k=>({key:'verse',name:memories[k][0]}))
  const selected=inventoryList(ui,items)
  leaf(c,211,72,252,164)
  if(!selected){
    stamp(c,5,338,125,76,.81)
    paragraph(c,'摊开的书页上有微光。\n捡起它，就能在这里重读。',338,170,208,10.15,'#46231f',16,3,'center','diary')
    return
  }
  const id=known[p.index],mem=memories[id],site=rooms.find(r=>r.objects.some(o=>o.kind==='memory'&&o.value===id))
  pageTitle(c,mem[0],211,72,252,site?.name)
  const full=mem.slice(1).join('\n\n')
  reveal(c,full,full.length,231,120,214,10.37,13.45,7,'#3b231c','left','diary',0)
  text(c,pad(p.index+1)+' / '+pad(known.length),232,221,7.94,'#634229')
  jewel(c,'seal',443,220,25.66)
  ui.onAccept=()=>{
    // Reading the original slip is safe from the journal: no pickup,
    // quest or destination command is attached to this page.
    const lines=mem.slice(1).map(t=>({who:mem[0],text:t!,face:'paper'}))
    ui.push('dialogue',{lines})
  }
}
export function journal(ui:Stage){
  const {view:c,s,g,top:p}=ui
  const episodes=recollections(s),prints=endingsSeen(s)
  const listNames=['委托与线索','沿途拾遗','航行记录']
  if(s.names||s.flags.metLight)listNames.push('黄铜铭牌')
  if(episodes.length)listNames.push('剑声留影')
  if(prints.length)listNames.push('终曲')
  if(p.tab>=listNames.length){p.tab=0;p.index=0}
  const theatre=listNames[p.tab]==='剑声留影',finals=listNames[p.tab]==='终曲'
  screenBase(c,'study',.772)
  header(c,'旅途手记','THE LOGBOOK',finals?'结局  '+s.endings.length+' / 3    ·    尾声  '+prints.length+' 段':theatre?'留影  '+episodes.length+' 段':'拾遗  '+s.records.length+' / '+tokens.length)
  tabs(ui,listNames)
  if(finals)showcase(ui,prints)
  else if(theatre)playback(ui,episodes)
  else if(!p.tab){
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
  }else if(p.tab===1)notebook(ui)
  else if(p.tab===3){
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
  if(s.flags.twin){
    ui.onMore=()=>{ui.push('tickets',{index:readWatch(s).start});ui.click('page')}
    ui.hit(87,243,131,27,ui.onMore)
  }
  ui.foot((p.tab===1&&s.records.length?'{ok} 展开    ':'')+'{back} 返回','{prev} {next} 切换分类'+(s.flags.twin?'       {more} 绯的前夜':''))
}
function rotatePose(k:Species,move:number,time:number){
  const t=mod(time,3.55)
  if(isBoss(k)){
    const seq=blocking[k]
    if(t<1.08)return sample(seq.rest,t/1.08)
    if(t<2.12)return sample(seq.wind[move],(t-1.08)/1.04)
    if(t<2.87)return sample(seq.release[move],(t-2.12)/.75)
    return sample(seq.rest,(t-2.87)/.68)
  }
  const advanced=!!newFoes[k+4]
  if(k==='blade')return Math.floor(time*10)%4
  if(t<1.08||t>=2.87)return monsters[k].fly?sample([0,1,2,1,0,1,2,1],t%1):Math.floor(t*2)%2
  if(t<2.12)return t<1.5&&advanced?4:2
  return t<2.48||!advanced?3:5
}
export function codex(ui:Stage){
  const {view:c,s,top:p}=ui
  screenBase(c,'library',.865)
  const list=Object.keys(p.tab?bosses:foes) as Species[]
  const seen=list.filter(k=>s.known[k]||s.bestiary[k])
  header(c,'异兽图鉴','BESTIARY',seen.length+' / '+list.length)
  tabs(ui,['城中生灵','守门人'])
  inventoryList(ui,list.map((k,i)=>({key:'',name:seen.includes(k)?monsters[k].name:'？？？',meta:pad(i+1),ok:!!s.bestiary[k]})))
  const k=list[p.index],m=monsters[k]
  panel(c,210,72,254,165,C.edge,.86)
  if(!seen.includes(k)){
    jewel(c,'waxing',337,115,51,0,.44)
    brush(c,'尚未相遇',337,161,13.4,C.silver,'center')
    text(c,'遇见它，便能写下第一笔。',337,181,8.46,C.sub,'center')
    ui.foot('{up} {down} 翻阅     {back} 返回','{prev} {next} 切换分类')
    return
  }
  const titles=moveTitles(k),choice=p.cache[k]||0
  const phase=isBoss(k)&&differentPhases(k,choice),late=phase&&!!p.cache[k+choice]
  const room=rooms.find(r=>r.spawns.some(q=>q.kind===k))!
  backdrop(c,room.vista||room.zone,217,80,98,82)
  darken(c,217,80,98,82,.56)
  rosette(c,266,122,36,ui.t,.39)
  glow(c,266,119,46,m.color,.22)
  specimen(c,k,rotatePose(k,choice,p.age),266,121+(m.fly?Math.sin(ui.t*3)*2:0),87,71)
  fillet(c,217,80,98,82);corners(c,'sea',217,80,98,82,14)
  brush(c,m.name,323,90,12.98,m.color,'left',130,.23)
  text(c,zones[room.zone].name,324,108,8.12,C.silver)
  rule(c,323,117,127,C.edge)
  place(ui,'基础生命',String(m.hp),324,126,126)
  place(ui,'击破次数',String(s.bestiary[k]||0),324,141,126)
  place(ui,'经验',String(m.xp),324,156,126)
  paragraph(c,m.tip,220,174,232,8.76,C.white,11.7,3)
  rule(c,218,205,236,C.edge)
  const swap=(d:number)=>{
    p.cache[k]=mod(choice+d,titles.length);p.age=0
    ui.click('cursor');ui.changed=true
  }
  if(titles.length>1){
    ui.onX=swap
    ui.hit(214,207,24,29,()=>swap(-1))
    ui.hit(297,207,24,29,()=>swap(1))
    for(const d of [-1,1])polygon(c,[266+42*d,220,266+37*d,217,266+37*d,223],C.gold)
    for(let i=0;i<titles.length;i++)diamond(c,266+(i-(titles.length-1)*.5)*6.1,229,1.45,i===choice?C.gold:C.slate,C.rim,.42)
  }
  text(c,titles[choice],266,titles.length>1?217:221,9.52,C.vellum,'center',65)
  if(phase){
    ui.onMore=()=>{p.cache[k+choice]=+!late;p.age=0;ui.click('cursor')}
    ui.hit(315,206,56,29,ui.onMore)
    keyText(c,'{more} '+(late?'末幕':'初幕'),ui.pad,342,220,7.7,late?'#ffac96':C.mint,'center',49)
  }
  ui.onAccept=()=>{
    const rehearsal=new Rehearsal(s,ui.settings,{kind:k,move:choice,late})
    ui.push('training',{rehearsal})
  }
  rect(c,374,211,79,18,gradient(c,374,211,374,229,'#9c364a','#4d152e'))
  fillet(c,374,211,79,18)
  keyText(c,'{ok} 水镜演武',ui.pad,413.5,220,8.4,C.vellum,'center',69)
  ui.hit(373,207,86,28,()=>ui.accept())
  ui.foot((titles.length>1?'{left} {right} 选招    ':'')+'{ok} 练习    {back} 返回','{prev} {next} 切换分类')
}
const manualPages:[string,string,string][][]=[
  [['移动','{left} {right}','方向键或摇杆移动。站定后按住上、下可观察竖井。'],
   ['跳跃','{jump}','松开就会降低高度。落地前一点按也能接上下一跳。'],
   ['穿过薄台','{down} ＋ {jump}','从木台、花枝和轻型踏板往下落。'],
   ['交谈与调查','{use}','停在灯台、居民或机关旁。向上也能互动。'],
   ['地图','{map}','确认可放标记。在已到访的地点点亮引路灯，小地图会指路。'],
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
    if(b)keyText(c,b,input,110,y,7.79,C.white,'center',75,true,'field')
    text(c,s,b?158:114,y,8.84,C.silver,'left',b?295:337)
    if(i<lines.length-1)rule(c,24,y+11,431,'#29394e')
  }
  ui.onAccept=()=>ui.push('bind',{tab:input.device==='pad'?1:0})
  ui.foot('{ok} 按键设置    {back} 返回','{prev} {next} 切换分类')
}

