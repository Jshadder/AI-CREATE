import type {Stage} from './ui.ts'
import {jewel,clasp,corners,fillet,ribbon,glint,rosette} from './bookwork.ts'
import {C,brush,measure,text,caps,paragraph,wrap,keyText,panel,portrait,header,screenBase,rule,footer,current,corner,embers,chip,pointer,key,keyWidth,fillMeter} from './letter.ts'
import {R,rect,stroke,star,dot,ring,polygon,ln,glow,diamond,gradient,radial,backdrop,icon,clipRect,images} from './draw.ts'
import {W,H,TAU,sat,ease,mod,lerp,clamp,smooth,pad,timeText} from './math.ts'
import {zones,difficulties,difficultyInfo,entry,physicalMod,enemyMod} from './catalog.ts'
import {fresh,ngPlus} from './save.ts'
import {world} from './world.ts'
import {overview} from './game.ts'
import {prologue,endings,titleLatin,title} from './story.ts'
import {score} from './audio.ts'
import {loops} from './loops.ts'
import type {Difficulty,Save,Music} from './model.ts'
import {remembered} from './recital.ts'
import {layout} from './controls.ts'

export function titleScreen(ui:Stage) {
  const {view:c,top:p,t,pad:input}=ui
  const latest=ui.slots.filter(Boolean).sort((a,b)=>b!.date-a!.date)[0]
  backdrop(c,'cover',0,0,W,H)
  rect(c,0,0,223,H,gradient(c,0,0,223,0,'#01071562','#020d1f43','#050c1900'))
  rect(c,0,99,232,160,radial(c,112,175,108,'#07122fd9','#01091a80','#040a1c00'))
  rect(c,0,211,W,59,gradient(c,0,211,0,270,'#03061000','#04051430','#03051680'))
  if(ui.settings.particles>0)embers(c,t,true,.79)
  const px=115
  c.save();c.globalAlpha=ease(p.age*3.6)
  const y=21+(1-ease(p.age*1.68))*5
  const logo=images.logotype
  c.imageSmoothingEnabled=true
  c.shadowColor='#040919';c.shadowBlur=6*ui.sz;c.shadowOffsetY=1.4*ui.sz
  c.drawImage(logo,14,y,205,205*logo.height/logo.width)
  c.shadowOffsetY=c.shadowBlur=0
  caps(c,titleLatin,px,y+86,8.94,'#ffe3ae','center',1.76,145,'roman',.82)
  rule(c,21,y+86,28,C.rim);rule(c,181,y+86,28,C.rim)
  for(const d of [-1,1])diamond(c,px+d*68,y+86,1.17,C.gold)
  jewel(c,'mercy',px,y+98,96,7.63,.89)
  const sparkle=mod(t,7)
  if(sparkle<2.1){
    const x=22+sparkle*89
    star(c,x,y+40-11*Math.sin(sparkle*4),Math.abs(Math.sin(sparkle*6))*2.42,'#fff5d3',.12)
  }
  c.restore()
  const route=()=>{ui.sync();ui.push('slots',{index:latest?.slot||0})}
  const opts:[string,()=>void][]=[
    [latest?'继续旅程':'开始旅程',()=>{
      if(latest)ui.start(ui.book.get(latest.slot)!)
      else ui.push('new',{slot:0,index:1})
    }],['旅程记录',route],
    ['音乐室',()=>ui.push('music')],['系统设置',()=>ui.push('settings')]
  ]
  if(latest)opts.splice(1,0,['新的旅程',()=>{
    const k=ui.slots.findIndex(s=>!s)
    if(k<0)ui.push('slots',{key:'new'})
    else ui.push('new',{slot:k,index:1})
  }])
  const trial=!!latest&&remembered(ui.slots).length>0
  if(trial)opts.splice(3,0,['回声试炼',()=>ui.push('recital')])
  ui.list(opts.length,()=>opts[p.index][1]())
  const step=trial?16.88:latest?18.72:20.56,y0=trial?137:latest?141:147.6
  const target=y0+p.index*step
  const from=p.cache.cursor??target
  // The highlight changes immediately. Only the two steel pointers have
  // travel, so rapid input never leaves the selected word ambiguous.
  const travel=ui.settings.light?target:lerp(from,target,1-Math.exp(-ui.dt*31))
  p.cache.cursor=travel
  ribbon(c,px-76,target-8.31,152,16.64,.95)
  glint(c,px-42,target-7.27,84,t*1.17)
  for(const d of [-1,1]){
    const wobble=Math.sin(4*t)*1.17
    jewel(c,'sword',px+d*(53+wobble),travel,19.23,10.64,1,-d)
  }
  for(let i=0;i<opts.length;i++){
    const y=y0+i*step,h=p.index===i
    const s=opts[i][0]
    caps(c,s,px,y+.44,h?11.13:10.39,h?'#fff4d1':'#e1e4ea','center',h?1.77:1.33,81,'body',1.15)
    ui.row(i,px-71,y-step*.5,142,step)
  }
  if(latest&&p.index===0){
    const r=world[latest.current]
    if(r)text(c,world[latest.current].name+'    Lv. '+latest.level+'    '+timeText(latest.seconds),px,trial?237:232,7.12,'#d6c9af','center',169,1.45)
  }
  // Keep the title free of web navigation. The controller glyphs match the last device.
  const joy=input.device==='pad',has=!!input.pad
  if(input.device!=='touch'){
    keyText(c,'{up} {down} 选择      {ok} 确认',input,17,255,7.39,'#e3dbc7')
    if(joy||has){
      const device={xbox:'Xbox',ps:'PlayStation',switch:'Switch'}[layout(input.padID,ui.settings.glyphs)]
      text(c,device+' 手柄已连接',463,255,7.4,C.mint,'right',150,1.18)
    }
    else text(c,'按手柄任意键连接',463,255,7.64,'#dad9ce','right',125,1.1)
  }
  ui.onMore=()=>ui.fullScreen()
  ui.onMap=route
  ui.onBack=()=>ui.select(0)
}
export function slotsScreen(ui:Stage){
  const {view:c,top:p,slots}=ui
  screenBase(c,'prologue',.68);embers(c,ui.t,false,.44)
  header(c,p.key==='new'?'选择新记录栏':'旅程记录','VOYAGES',ui.book.writable?'自动记录已开启':'仅保存在内存中')
  ui.list(3,()=>{
    const save=ui.book.get(p.index)
    if(!save)ui.push('new',{slot:p.index,index:1})
    else if(p.key==='new')ui.push('new',{slot:p.index,index:1})
    else ui.push('file',{slot:p.index,save})
  })
  for(let i=0;i<3;i++){
    const s=slots[i],y=44+i*64,h=p.index===i
    const r=s&&world[s.current]
    panel(c,39,y,402,55,h?C.gold:C.edge,h?.96:.81,h?1:0)
    if(h){
      glow(c,39,y+27,23,'#eeba61',.47)
      pointer(c,34+Math.sin(ui.t*3.92)*1.38,y+27,1,C.gold,1.26)
      rect(c,40,y+2,398,51,gradient(c,40,y,441,y,'#f1b4581c','#f1b45800'))
    }
    caps(c,'0'+(i+1),56,y+26,13.5,h?C.gold:C.sub,'center',.5)
    ln(c,74,y+8,74,y+46,C.edge,.51)
    if(s&&r){
      backdrop(c,r.vista||r.zone,82,y+5,86,45)
      stroke(c,82,y+5,86,45,C.rim,.37)
      text(c,r.name,181,y+16,11.6,C.vellum)
      text(c,zones[r.zone].name+'  ·  '+difficulties[s.mode]+(s.plus?'  +'+s.plus:''),181,y+35,8.14,C.silver)
      text(c,'Lv. '+s.level,297,y+16,9,C.gold)
      text(c,overview(s).percent.toFixed(1)+' %',297,y+35,8.16,C.mint)
      text(c,timeText(s.seconds),427,y+16,8.69,C.silver,'right')
      text(c,s.endings.length?'已达成 '+s.endings.length+' 个结局':'守门人  '+overview(s).boss+'/'+overview(s).bossTotal,427,y+35,8.1,C.sub,'right')
    }else{
      text(c,'空白记录',103,y+19,10.74,C.vellum)
      text(c,'从渡口启程',103,y+36,8.31,C.sub)
      rule(c,281,y+27,142,C.edge,true)
    }
    ui.row(i,39,y,402,55)
  }
  ui.onMore=()=>ui.import(p.index)
  ui.hit(13,244,139,25,()=>ui.import(p.index))
  ui.foot('{ok} 选择    {back} 返回','{more} 导入存档文件')
}
export function fileScreen(ui:Stage){
  const {view:c,top:p}=ui,s=p.save!,r=world[s.current]||world.breakwater
  screenBase(c,r.vista||r.zone,.66)
  header(c,'旅程 '+pad(p.slot+1),'MEMORY',timeText(s.seconds))
  panel(c,47,56,174,160,C.rim,.84)
  backdrop(c,r.vista||r.zone,54,63,160,74)
  text(c,r.name,62,155,11,C.vellum)
  text(c,difficulties[s.mode]+(s.plus?' +'+s.plus:''),207,155,8.8,C.gold,'right')
  text(c,'等级  '+s.level+'       探索  '+overview(s).percent.toFixed(1)+' %',62,176,8.5,C.silver)
  text(c,'累计击破  '+s.kills+'       陨落  '+s.deaths,62,195,7.98,C.silver)
  const opts:[string,()=>void][]=[
    ['继续旅程',()=>ui.start(s)],['导出存档文件',()=>ui.export(p.slot)],
    ['导入存档文件',()=>ui.import(p.slot)],
    ['重新开始',()=>ui.push('new',{slot:p.slot,index:1})],
    ['清空记录',()=>ui.confirm('清空记录 '+pad(p.slot+1)+'？','此操作不可撤销。可以先导出存档文件。',()=>{
      ui.book.erase(p.slot);ui.sync();ui.pop();ui.say('记录已清除。')
    })]
  ]
  if(s.endings.length)opts.splice(1,0,['新周目',()=>ui.push('new',{slot:p.slot,index:1,save:s,key:'plus'})])
  ui.list(opts.length,()=>opts[p.index][1]())
  for(let i=0;i<opts.length;i++){
    const y=138+(i-(opts.length-1)*.5)*24,h=i===p.index
    if(h)current(c,260,y-10,151,20,ui.t,i===opts.length-1?C.ruby:C.rim)
    text(c,opts[i][0],272,y,10.07,h?C.vellum:i===opts.length-1?'#d79195':C.silver)
    ui.row(i,258,y-11,162,22)
  }
  ui.foot('{ok} 选择     {back} 返回','记录 '+pad(p.slot+1))
}
export function newScreen(ui:Stage){
  const {view:c,top:p}=ui,plus=p.key==='plus'
  const modes:Difficulty[]=['story','normal','abyss']
  const subs=['STORY','VIGIL','ABYSS']
  screenBase(c,plus?'sisters':'prologue',.78)
  rect(c,0,26,W,213,gradient(c,0,0,W,0,'#050c1b9c','#080f1e15','#060f2304'))
  header(c,plus?'新周目':'选择难度','A NEW VOYAGE','记录 '+pad(p.slot+1))
  ui.list(3,()=>{
    const s=p.save,mode=modes[p.index]
    const begin=()=>ui.start(plus&&s?ngPlus(s,p.slot,mode):fresh(p.slot,mode),true)
    if(ui.slots[p.slot])ui.confirm(plus?'开始下一周目？':'重新启程？','第 '+(p.slot+1)+' 栏原来的位置和探索进度将被覆盖。',begin)
    else begin()
  })
  for(let i=0;i<3;i++){
    const h=p.index===i,m=modes[i],hot=[C.gold,'#ade6f9','#ff9a9e'][i]
    const X=98+i*142
    const k='f'+i,base=+(p.index===i)
    const u=p.cache[k]=ui.settings.light?base:lerp(p.cache[k]??base,base,1-Math.exp(-ui.dt*17))
    const w=122+9*u,b=193+3.61*u,x=X-w/2,y=53-7*u,height=b-y
    const art=images.triptych,one=art.width/3
    c.save()
    rect(c,x-2,y-1,w+4,height+4,'#050819')
    clipRect(c,x,y,w,height)
    c.imageSmoothingEnabled=true
    c.drawImage(art,i*one+2,0,one-4,one*height/w,x,y,w,height)
    rect(c,x,y,w,height,gradient(c,x,b-73,x,b,'#05061d00','#080c1abd','#03061afc'))
    c.globalAlpha=(1-u)*.41
    rect(c,x,y,w,height,'#060d20')
    c.restore()
    const titleY=b-28.3
    brush(c,difficulties[m],X,titleY,20+2*u,h?C.vellum:C.silver,'center',84,2,1.68)
    caps(c,subs[i],X,b-11.4,6.79,h?hot:C.silver,'center',1.67,88,'roman',.78)
    fillet(c,x,y,w,height,h?C.gold:'#876e56')
    if(h){
      stroke(c,x-1.38,y-1.37,w+2.76,height+2.74,'#ffc87a',.37)
      corners(c,'quill',x,y,w,height,19.31,1)
      jewel(c,'plume',X,b+.18,27.3,9.43)
      glint(c,x,y,w,ui.t)
    }else corners(c,'ruby',x,y,w,height,11,.69)
    ui.row(i,X-68,y-3,136,height+6)
  }
  const mode=modes[p.index]
  const tuning={mode} as Save
  const damage=Math.round(physicalMod(tuning)*100),hp=Math.round(enemyMod(tuning)*100)
  const desc=plus?'继承等级、武器、佩饰与调律。周目加成另计。':difficultyInfo[mode]
  text(c,desc,240,212.7,9.46,C.vellum,'center',434,.85)
  const pace=['出招较慢','标准节奏','出招更快'][p.index]
  const stats='所受伤害  '+damage+' %      ·      敌人生命  '+hp+' %      ·      '+pace
  text(c,stats,240,230,8.27,C.silver,'center',391,.97)
  ui.onX=d=>ui.navY(d)
  ui.foot('{ok} 启程    {back} 返回','{left} {right} 选择')
}
export function confirmScreen(ui:Stage){
  const {view:c,top:p}=ui
  screenBase(c,ui.game?.room.zone||'prologue',.83)
  panel(c,102,72,276,121,C.rim,.99)
  caps(c,p.key,240,96,12,C.vellum,'center',.55,240)
  rule(c,154,108,172,C.edge,true)
  paragraph(c,p.then,240,124,234,8.81,C.silver,13,2,'center')
  const answer=(ok:boolean)=>{ui.pop();if(ok)p.yes?.();else p.no?.()}
  ui.list(2,()=>answer(p.index===0))
  ui.onX=i=>ui.navY(i)
  ui.onBack=()=>answer(false)
  for(let i=0;i<2;i++){
    const x=187+i*106,h=p.index===i
    if(h)chip(c,x-50,154,100,21)
    text(c,i?'返回':'确定',x,164,10.3,h?C.vellum:C.silver,'center')
    ui.row(i,x-50,150,100,28)
  }
  ui.foot('{ok} 确定    {back} 返回')
}
export function musicScreen(ui:Stage){
  const {view:c,top:p,audio:a}=ui
  const ids=Object.keys(score) as Music[],id=ids[p.index],v=score[id],duration=loops[id][1]
  const position=a.current?.id===id?a.elapsed():a.position.get(id)||0
  screenBase(c,v[2],.836)
  header(c,'音乐室','THE MUSIC BOX',pad(p.index+1)+' / '+pad(ids.length))
  panel(c,15,46,240,186,C.rim,.83)
  backdrop(c,v[2],20,51,230,127)
  rect(c,20,124,230,54,gradient(c,20,124,20,178,'#080e1e00','#050815dc'))
  text(c,v[0],30,150,12.35,C.white,'left',198,1)
  caps(c,v[1],30,166,6.07,C.gold,'left',1.2,198)
  const playing=a.current?.id===id&&!p.full
  const play=()=>{p.full=!p.full;ui.changed=true}
  const x=34,y=205
  if(playing){
    rect(c,x-3,y-5,2,10,C.gold);rect(c,x+1,y-5,2,10,C.gold)
  }else polygon(c,[x-3,y-5,x-3,y+5,x+4,y],C.gold)
  ui.hit(23,189,21,31,play)
  const tc=(t:number)=>pad(t/60)+':'+pad(t%60)
  text(c,tc(position),49,204,7.81,C.vellum)
  text(c,tc(duration),240,204,7.8,C.silver,'right')
  fillMeter(c,82,203,121,3,position/duration,C.rim,C.gold,'#876939')
  star(c,82+position/duration*121,204,3.43,C.white,.2)
  ui.list(ids.length,play)
  ui.onMore=()=>{p.full=false;a.restart(id)}
  const rows=12,first=clamp(p.index-5,0,Math.max(0,ids.length-rows))
  if(ids.length>rows){
    rect(c,467,45,1.27,186,C.edge)
    rect(c,467,45+186*first/ids.length,1.27,186*rows/ids.length,C.rim)
  }
  for(let i=first;i<Math.min(ids.length,first+rows);i++){
    const y=52+(i-first)*15.63,h=i===p.index
    if(h)current(c,270,y-7.33,194,14.8,ui.t)
    text(c,pad(i+1),281,y,6.88,C.rim)
    text(c,score[ids[i]][0],304,y,8.44,h?C.vellum:C.silver,'left',139)
    if(h&&playing){
      for(let j=0;j<5;j++){
        const h=3+5*Math.sin(ui.t*10+j*3)**2
        rect(c,444+j*2,y+3-h,1,h,C.gold)
      }
    }
    ui.row(i,270,y-7.8,195,15.6,()=>{if(a.current?.id===ids[i])play();else p.full=false})
  }
  ui.onY=d=>{ui.select(mod(p.index+d,ids.length));p.full=false}
  ui.onX=d=>{ui.settings.music=clamp(ui.settings.music+d*.05,0,1);ui.changePrefs()}
  ui.foot('{more} 重播    {ok} '+(p.full?'播放':'暂停')+'    {back} 返回','{left} {right} 音乐  '+Math.round(ui.settings.music*100)+' %')
}

