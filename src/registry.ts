// The ferry manifest. A time in the corner is the actual local date of
// the last entry. The chronometer always counts time within the voyage.
import type {Stage} from './ui.ts'
import type {Save} from './model.ts'
import {world} from './world.ts'
import {overview} from './game.ts'
import {zones,difficulties} from './catalog.ts'
import {C,brush,caps,text,header,screenBase,rule,embers,panel,current,paragraph,pointer} from './letter.ts'
import {pad,timeText,ease} from './math.ts'
import {jewel,fillet,corners,glint,ribbon} from './bookwork.ts'
import {crest} from './landmarks.ts'
import {images,rect,backdrop,ln,gradient,glow,star,dot,ring} from './draw.ts'

export function savedOn(s:Save){
  const t=new Date(s.date)
  if(!s.date||!Number.isFinite(t.getTime()))return '时间未知'
  return t.getFullYear()+'.'+pad(t.getMonth()+1)+'.'+pad(t.getDate())+'   '+pad(t.getHours())+':'+pad(t.getMinutes())
}
const difficulty=(s:Save)=>difficulties[s.mode]+(s.plus?'  +'+s.plus:'')
function desk(ui:Stage,alpha=.68){
  const {view:c,settings:s}=ui
  screenBase(c,images.registry?'registry':'prologue',alpha)
  if(s.particles&&!s.light)embers(c,ui.t,false,.23)
}

export function slotsScreen(ui:Stage){
  const {view:c,top:p,slots}=ui
  desk(ui,.54)
  header(c,p.key==='new'?'选择新记录栏':'旅程记录','VOYAGES',ui.book.writable?'已开启自动记录':'仅保存在内存中')
  ui.list(3,()=>{
    const save=ui.book.get(p.index)
    if(!save||p.key==='new')ui.push('new',{slot:p.index,index:1})
    else ui.push('file',{slot:p.index,save})
  })
  const latest=slots.reduce((max,n)=>n&&(!max||n.date>max.date)?n:max,null)
  for(let i=0;i<3;i++){
    const s=slots[i],y=44+i*64,h=p.index===i
    const r=s&&world[s.current]
    const ink=h?C.gold:C.rim
    panel(c,27,y,426,55,ink,h?.97:.85,h?4:1)
    if(h){
      glow(c,27,y+27.5,18.36,'#ffd978',.37)
      pointer(c,24+Math.sin(ui.t*3.92)*1.05,y+27.5,1,C.gold,1.17)
      rect(c,29,y+2,418,51,gradient(c,29,y,420,y,'#ae4d3b46','#ffbc4511','#f1b45800'))
      glint(c,29,y,414,ui.t)
    }
    const cx=49
    caps(c,'0'+(i+1),cx,y+26.4,12.44,ink,'center',.63)
    if(latest&&s===latest)text(c,'最近',cx,y+41,6.91,C.gold,'center',30,.68)
    else jewel(c,'plume',cx,y+40.6,14.6,4.8,.69)
    ln(c,68,y+7,68,y+48,C.edge,.52)
    if(s&&r){
      const o=overview(s),z=zones[r.zone]
      backdrop(c,images[r.vista||r.zone]?r.vista||r.zone:'prologue',76,y+5,88,45)
      fillet(c,76,y+5,88,45,ink)
      if(images.company){
        dot(c,164,y+27.5,10,'#0b1021')
        ring(c,164,y+27.5,10,ink,.56)
        crest(c,r.zone,164,y+27.5,19.55)
      }
      brush(c,r.name,182,y+17.15,11.89,C.vellum,'left',95,.67)
      text(c,z.name+'   ·   '+difficulty(s),182,y+36.6,8.17,z.light,'left',97,.59)
      text(c,'Lv. '+s.level,284,y+17.1,9.05,C.gold,'left',46,.61,'roman')
      text(c,'探索  '+o.percent.toFixed(1)+' %',284,y+36.6,7.85,C.mint,'left',57)
      caps(c,timeText(s.seconds),438,y+17.1,9.29,C.vellum,'right',.61,75,'roman',.66)
      text(c,savedOn(s),438,y+36.6,7.47,C.silver,'right',91,.56)
    }else{
      jewel(c,'shell',117,y+27.5,29,23.6,h?.94:.41)
      brush(c,'空白记录',182,y+18.5,10.38,h?C.vellum:C.silver,'left',84,1.25)
      text(c,'从渡口启程',182,y+36.5,8.24,C.sub)
      jewel(c,'mercy',352,y+27.5,127,8.74,h?.85:.34)
    }
    ui.row(i,27,y,426,55)
  }
  ui.onMore=()=>ui.import(p.index)
  ui.hit(12,244,151,25,ui.onMore)
  ui.foot('{ok} 选择    {back} 返回','{more} 导入存档文件')
}

// This illustration uses the exact room vista, not a generic district
// screenshot. The transfer comparison uses two crops at a fixed scale.
function certificate(ui:Stage,s:Save,x:number,y:number,w:number,label:string,focus=false,exchange=false){
  const {view:c}=ui
  const r=world[s.current]||world.breakwater,o=overview(s)
  const ink=focus?C.gold:C.rim
  const pic=r.vista||r.zone
  const z=zones[r.zone]
  const h=exchange?129:183
  panel(c,x,y,w,h,ink,.974,0)
  const end=y+(exchange?65:93)
  backdrop(c,images[pic]?pic:'prologue',x+2,y+2,w-4,end-y-2)
  rect(c,x+2,y+2,w-4,end-y,gradient(c,0,y,0,end,'#07102aad','#03041807','#070c1cd6','#10192c'))
  rect(c,x+2,y+2,w-4,24,gradient(c,x,y,x+w,y,'#041125df','#03081b61','#070c1c0a'))
  caps(c,label,x+13.82,y+13.66,8.21,C.gold,'left',.9,w-85,'body',1)
  if(!exchange){
    text(c,difficulty(s),x+w-12,y+14.2,8.33,z.light,'right',53,1.07)
    if(images.company){
      dot(c,x+25,end-19.22,13.29,'#040411be')
      ring(c,x+25,end-19.22,13.3,C.rim,.49)
      crest(c,r.zone,x+25,end-19.22,26.07)
    }
    brush(c,r.name,x+46,end-19.15,14.16,C.white,'left',w-112,.61,1.34)
    text(c,'Lv. '+s.level,x+w-13,end-17.31,8.9,C.gold,'right',45,1.4,'roman')
  }else {
    brush(c,r.name,x+12,end-14.92,13.21,C.white,'left',w-70,.49,1.34)
    text(c,difficulty(s),x+w-12,end-14.19,8.21,z.light,'right',42,1.34)
  }
  rule(c,x+11,end,w-22,C.edge,true)
  const row=(a:string,value:string,dy:number,clr:string=C.silver)=>{
    const yy=end+dy
    text(c,a,x+12.7,yy,8.1,C.sub,'left',w*.45)
    text(c,value,x+w-12.7,yy,8.37,clr,'right',w*.57)
  }
  if(exchange){
    row('等级  '+s.level,'探索  '+o.percent.toFixed(1)+' %',12,C.mint)
    row('旅程时间',timeText(s.seconds),30,C.vellum)
    row(focus&&['重新启程','开始新周目'].includes(ui.top.key)?'启程时间':'上次记录',savedOn(s),49)
  }else{
    row(z.name,'探索  '+o.percent.toFixed(1)+' %',14,C.mint)
    row('守门人   '+o.boss+' / '+o.bossTotal,'结局   '+s.endings.length+' / 3',32)
    rule(c,x+11,end+44,w-22,C.edge)
    row('旅程时间',timeText(s.seconds),57,C.gold)
    row('上次记录',savedOn(s),74)
  }
  fillet(c,x,y,w,h,ink)
  corners(c,'quill',x,y,w,h,exchange?14.6:19.3,focus?1:.83)
  if(focus)glint(c,x,y,w,ui.t)
}
export function exchange(ui:Stage){
  const {view:c,top:p}=ui
  const s=ui.slots[p.slot]
  desk(ui,.74)
  header(c,p.key,'MANIFEST','记录 '+pad(p.slot+1))
  if(s)certificate(ui,s,23,46,197,'现有旅程',false,true)
  certificate(ui,p.save!,260,46,197,p.key==='导入存档'?'存档文件':p.key==='取回旧档'?'上一次覆盖前':'新的旅程',true,true)
  jewel(c,'sword',240,111,27.6,15)
  const tip=p.key==='取回旧档'?'这两份记录将交换位置。下次仍可在本栏取回现有旅程。':ui.leaves[p.slot]?'这次会用现有旅程替换上一份旧档。每栏只保留一份旧档。':'覆盖后，可在「旅程记录」中取回这次覆盖前的旧档。'
  text(c,tip,240,189.8,8.48,C.silver,'center',414,1.11)
  const answer=(yes:boolean)=>{ui.pop();if(yes)p.yes?.()}
  ui.list(2,()=>answer(!p.index))
  ui.onX=d=>ui.navY(d);ui.onBack=()=>answer(false)
  for(let i=0;i<2;i++){
    const x=174+132*i,y=218,on=p.index===i
    if(on)ribbon(c,x-59,y-10,118,20)
    text(c,i?'返回':'确认覆盖',x,y,10.54,on?C.vellum:i?C.silver:'#ed9d95','center',88,1.11)
    ui.row(i,x-60,y-14,120,28)
  }
  ui.foot('{ok} 选择    {back} 返回','{left} {right} 切换')
}

export function fileScreen(ui:Stage){
  const {view:c,top:p}=ui,s=p.save!,leaf=ui.leaves[p.slot]
  desk(ui,.735)
  header(c,'旅程 '+pad(p.slot+1),'MEMORY',ui.book.writable?'已开启自动记录':'仅保存在内存中')
  type Choice=[string,string,()=>void]
  const opts:Choice[]=[
    ['继续旅程','从「'+world[s.current].name+'」继续。',()=>ui.start(s)],
    ['导出存档文件','将这段旅程保存为 JSON 文件，方便换设备或更新游戏。',()=>ui.export(p.slot)],
    ['导入存档文件','选择一份 JSON 文件。确认覆盖前可以比较两份记录。',()=>ui.import(p.slot)],
    ['重新开始','重新选择难度，开始一段新的旅程。',()=>ui.push('new',{slot:p.slot,index:1})],
    ['清空记录','删除此栏和它的旧档。请先导出要保留的旅程。',()=>ui.confirm('清空记录 '+pad(p.slot+1)+'？','此栏和它的旧档将一并清除。此操作不可撤销。',()=>{
      const ok=ui.book.erase(p.slot)
      ui.sync();ui.pop();ui.say(ok?'记录已清除。':'此浏览器未能清除本地记录。')
    })]
  ]
  if(leaf)opts.splice(-2,0,['取回旧档','将两份记录交换，可再次取回当前旅程。',()=>ui.substitute(leaf,'取回旧档')])
  if(s.endings.length)opts.splice(1,0,['新周目','继承等级、武器、佩饰与调律，从外港重新启程。',()=>ui.push('new',{slot:p.slot,index:1,save:s,key:'plus'})])
  ui.list(opts.length,()=>opts[p.index][2]())
  const change=opts[p.index][0]==='取回旧档'
  certificate(ui,change&&leaf?leaf:s,27,49,198,change?'上次覆盖前的旧档':'当前旅程',true)
  rect(c,240,39,228,197,gradient(c,240,0,468,0,'#03071c22','#040921b1','#03081ccc','#03071c22'))
  const step=Math.min(25,142/opts.length)
  for(let i=0;i<opts.length;i++){
    const y=116+(i-(opts.length-1)*.5)*step,h=i===p.index,warn=i===opts.length-1
    if(h)current(c,259,y-step*.47,186,step*.94,ui.t,warn?C.ruby:C.rim)
    text(c,opts[i][0],277,y,h?10.02:9.53,h?C.vellum:warn?'#fa9b9e':C.silver,'left',133,.94)
    if(h)jewel(c,'sword',427,y,15.73,8.6,.91)
    ui.row(i,256,y-step*.5,194,step)
  }
  rule(c,253,193,200,C.edge,true)
  paragraph(c,opts[p.index][1],257,206.8,191,8.4,C.silver,13.4,2)
  ui.foot('{ok} 选择     {back} 返回','{up} {down} 选择操作')
}
export function system(ui:Stage) {
  const {view:c,s,g,top:p}=ui,m=ui.book.writable
  desk(ui,.65)
  header(c,'记录与离开','ARCHIVE','记录 '+pad(s.slot+1))
  const choices:[string,string,()=>void][]=[
    ['记录旅程','保留等级、物品和机关状态。下次从本室入口或最后休息的位置继续。',()=>{
      if(g.commit(true)){
        p.cache.sealed=ui.t;ui.click('forge')
        ui.say('已记录在第 '+(s.slot+1)+' 栏。',1.22)
      }else ui.say('无法使用本地存储，请导出存档。')
    }],
    ['导出存档','下载 JSON 存档文件。换浏览器或更新时，在标题的「旅程记录」中导入。',()=>ui.export(s.slot)],
    ['返回休息处','回到「'+world[s.rest].name+'」并补满生命和药液。房间内的战斗将重置。',()=>ui.confirm('回到 '+world[s.rest].name+'？','保留已取得的物品与进度。',()=>{ui.escape();g.rewind('rest')})],
    ['返回标题',m?'进度会先写入当前栏位。下次在标题选择「继续旅程」。':'本地存储不可用。关闭页面前请先导出存档。',()=>ui.confirm('返回标题？',m?'将保存当前旅程。':'页面关闭后无法恢复，请先导出存档。',()=>ui.leave())]
  ]
  ui.list(choices.length,()=>choices[p.index][2]())
  rect(c,7,44,190,184,gradient(c,7,0,197,0,'#02071b45','#07091ede','#020521cc','#02061d36'))
  for(let i=0;i<choices.length;i++){
    const y=93+i*29,h=p.index===i
    if(h)ribbon(c,19,y-11.4,169,22.8)
    if(h)jewel(c,'sword',51,y,18.23,10)
    caps(c,choices[i][0],74,y,h?10.8:9.96,h?C.vellum:C.silver,'left',1.39,106,'body',1.25)
    ui.row(i,19,y-14,166,28)
  }
  const end=p.index===2?world[s.rest]:g.room
  const place=end.vista||end.zone
  const a=p.index===1?'registry':p.index===3?'prologue':place
  panel(c,208,46,252,187,C.rim,.979,0)
  backdrop(c,images[a]?a:'prologue',210,48,248,99)
  rect(c,210,48,248,102,gradient(c,0,48,0,150,'#07152b39','#0207150a','#08102414','#050c1bca','#0e192c'))
  brush(c,p.index===1?'存档文件':p.index===3?'返回标题':end.name,221,128,13.77,C.vellum,'left',145,.86,1.71)
  text(c,timeText(s.seconds),447,129,8.82,C.white,'right',65,1.13,'roman')
  paragraph(c,choices[p.index][1],223,157.5,220,9.08,C.silver,14.1,3)
  rule(c,221,197,224,C.edge)
  text(c,m?'自动记录已开启':'请导出存档',223,214.9,8.21,m?C.mint:C.ruby)
  if(m)text(c,savedOn(s),446,214.9,7.95,C.silver,'right',117)
  fillet(c,208,46,252,187,C.rim)
  corners(c,'quill',208,46,252,187,17.55)
  const age=ui.t-(p.cache.sealed??-99)
  if(age<1.25&&!ui.settings.light){
    const f=ease(1-age/1.25)
    const size=1+.24*(1-ease(age*7.6))
    glow(c,426,86,29,'#ffce84',f*.66)
    jewel(c,'seal',426,86,37*size,45*size,f)
    star(c,417,71,3*f,'#ffe59b',age)
  }
  ui.foot('{ok} 选择    {back} 返回','{up} {down} 选择操作')
}
