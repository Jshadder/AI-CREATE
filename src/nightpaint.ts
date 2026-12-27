import {OtherHand} from './otherhand.ts'
import {impressions,replies} from './swordbook.ts'
import {NightWatch,readWatch,tickets} from './nightwatch.ts'
import {itinerary,type Mark} from './westbank.ts'
import {leapCel,beat} from './companion.ts'
import {handAt,heightOf} from './sluices.ts'
import {strikeStart} from './timing.ts'
import {type Stage} from './ui.ts'
import {type Ctx,rect,ln,star,dot,diamond,polygon,figure,sprite,ellipse,ring,gradient,glow,snap,backdrop,clipRect} from './draw.ts'
import {W,H,TAU,mod,pad,lerp,smooth,sat} from './math.ts'
import {C,keyText,text,current,caps,brush,panel,portrait,rule} from './letter.ts'
import {setting,chasedRail,enamel,goldwork} from './metal.ts'
import {hits} from './readout.ts'
import {bloodMarks} from './hud.ts'
import {jewel,fillet,corners} from './bookwork.ts'
import {swordWind} from './swordwind.ts'
import {shadow} from './actors.ts'

const previews=['fareTicket','hourlocks','lifeboat','immersion','veilChoice','rivalry']
const travel=['倒雨长街','双闸上廊','渡船的名字','舷窗以外','无人应我','半寸之外']
const intros=['昨夜，洛笙借给我一块表。','水珠停在半空中，能一路走到渡口。','那些灯，每一盏都要数到。','我还有一把剑，和三根红绳。','我一向是接第二下的那个。']
export function stubs(ui:Stage){
  const {top:p,s,view:c}=ui
  const {count,bits,complete,page}=readWatch(s)
  const at=complete?5:Math.min(page,4)
  const start=()=>{
    if(p.index>at)return
    if(p.index===5){
      ui.push('reverse',{reverse:new OtherHand(s,ui.settings,()=>ui.g.commit())})
      ui.click('watch');return
    }
    const watch=new NightWatch(s,ui.settings,()=>ui.g.commit(),p.index)
    ui.push('watch',{watch})
    ui.click('page')
  }
  ui.list(at+1,start)
  const n=p.index
  const image=previews[n]
  backdrop(c,image,0,0,W,H)
  rect(c,0,0,W,H,gradient(c,0,0,W,0,'#030414ff','#080c1efa','#09102678','#06112704','#0405184a'))
  rect(c,0,0,W,H,gradient(c,0,32,0,243,'#06091739','#09112800','#04071942','#050819f8'))
  fillet(c,7,6,466,233,C.edge)
  corners(c,'ruby',7,6,466,233,25)
  caps(c,'FEI   /   THE NIGHT BEFORE',30,24,6.14,C.gold,'left',1.25)
  brush(c,'绯的前夜',28,49,21,C.vellum,'left',177,1.43)
  jewel(c,'mercy',103,69,150,8)
  const spacing=complete?18.45:22
  for(let i=0;i<(complete?6:itinerary.length);i++){
    const y=(complete?83:89)+i*spacing,ok=i<=at
    if(n===i)current(c,23,y-spacing*.46,157,spacing*.92,ui.t)
    caps(c,i===5?'◇':pad(i+1),38,y,8.21,ok?C.gold:C.edge,'left',.49)
    text(c,ok?travel[i]:'未抵达',57,y,10,ok?i===n?C.white:C.silver:C.dusk,'left',90,.82)
    const slip=tickets.find(a=>a.room===itinerary[i])
    if(slip&&ok)stub(c,163,y,!!(slip.bit&bits),.63)
    if(i===5)star(c,163,y,3.38,C.gold,ui.t*.52)
    if(ok)ui.row(i,23,y-spacing*.5,158,spacing)
  }
  rule(c,28,194,146,C.edge)
  text(c,'船票   '+count+' / 3',31,212,8.51,C.gold)
  for(let i=0;i<3;i++)text(c,bits&tickets[i].bit?tickets[i].name:'···',99+i*29,212,8.11,bits&tickets[i].bit?C.vellum:C.sub,'center')
  if(n===5){
    const marks=replies(s)
    text(c,'无影舞台    ·    '+(impressions(s).length?'你的剑路':'旧剑谱'),448,180,8.62,C.gold,'right',229,1.3)
    text(c,'「这回，让我站到她那边。」',449,200,11.21,C.vellum,'right',250,1.13,'diary')
    text(c,'以绯的视角接剑     ·     回应    '+marks.filter(Boolean).length+' / 3',447,221,8.24,C.silver,'right',236,1.12)
    ui.foot('{ok} 进入镜中     {back} 返回','{up} {down} 选择路段')
    return
  }
  const slip=tickets.find(a=>a.room===itinerary[n])
  text(c,slip&&bits&slip.bit?slip.name+'的船票':complete?'绯  ·  前夜手记':'绯  ·  昨夜',448,182,8.7,C.gold,'right',229,.92)
  const message=slip&&bits&slip.bit?slip.text:intros[n]
  text(c,'「'+message+'」',449,201,10.23,C.vellum,'right',242,.97,'diary')
  text(c,complete&&count===3?'船已满员  ·  渡船靠岸后，绯的追击可恢复共鸣':'分段记录  ·  不会改变主线的位置和消耗品',447,221,7.78,C.silver,'right',236,.83)
  if(complete){
    ui.onMore=()=>{p.index=5;ui.click('cursor');ui.changed=true}
    ui.hit(259,242,108,27,ui.onMore)
  }
  ui.foot('{ok} '+(n!==at||complete?'重走这段':n?'继续前夜':'从头开始')+'    {back} 返回',complete?'{more} 半寸之外      {up} {down} 选择路段':'{up} {down} 选择路段')
}

function stub(c:Ctx,x:number,y:number,taken:boolean,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.rotate(-.22)
  polygon(c,[-9,-5.8,9,-5.8,9,-2,7.35,0,9,2,9,5.8,-9,5.8,-9,1.8,-7,0,-9,-2],
    taken?gradient(c,0,-6,0,6,'#ffe6a0','#fff2c9','#bc763a'):'#160e22',taken?'#ffdc80':C.rim,.81)
  ln(c,3,-5,3,5,taken?'#9e5041':C.rim,.6)
  diamond(c,-2,0,3.77,taken?'#8c172e':'#644342',taken?'#e47745':C.edge,.5,1.23)
  diamond(c,-2,0,1.67,taken?'#ffefca':C.edge,undefined,.5,1.3)
  ln(c,6,-2.81,6,2.91,taken?'#82412b':C.edge,.82)
  c.restore()
}
function knot(c:Ctx,a:Mark,t:number,age:number){
  const pulse=.5-.5*Math.cos(t*4.65)
  const open=sat(1-age/.62)
  const q=2.8*Math.sin(t*2.4+a.x)
  const x=a.x+q,y=a.y+2.17*Math.sin(t*1.6+a.x)
  c.save()
  c.beginPath();c.moveTo(a.x,0);c.bezierCurveTo(a.x-6,51,x+7,y-44,x,y)
  c.strokeStyle='#21071e';c.lineWidth=3.56;c.stroke()
  c.strokeStyle='#c83754';c.lineWidth=2.09;c.stroke()
  c.strokeStyle='#ffa35e';c.lineWidth=.54;c.stroke()
  c.translate(x,y)
  c.globalAlpha=1-open
  glow(c,0,0,26,'#ff1652',.56+.22*pulse)
  for(const d of [-1,1]){
    c.save();c.scale(d,1)
    const v=9+Math.cos(t*3.29)*2
    polygon(c,[0,0,5,-4,10,-5,13,-2,10,1,4,4,v,12,13,19,9,18,7,21,4,13,1,5],
      gradient(c,1,-3,9,21,'#ffa08e','#fa3054','#8f0d3e','#e94162'),'#ffbb7d',.51)
    ln(c,2,.65,10,-2,'#ffdf96',.9)
    c.restore()
  }
  ring(c,0,0,14+pulse*2,'#ffdd98ab',.48,t,t+TAU*.39)
  ring(c,0,0,14+pulse*2,'#ffdd98ab',.48,t+Math.PI,t+TAU*.89)
  diamond(c,0,0,6,'#620b32','#ffd89a',1,1.23)
  diamond(c,0,0,4.04,'#ff4363','#fff6c6',.61,1.24)
  star(c,0,0,2+pulse*1.68,'#fffcde',t)
  c.restore()
}
function deck(c:Ctx,w:NightWatch,t:number){
  let i=0
  for(const m of w.data.marks){
    const yes=i++<w.wave
    for(let j=0;j<4;j++){
      const x=m.x-24+j*16,y=118+Math.cos(j*1.7+t+i*4)*4
      ln(c,x,0,x,y-4,yes?'#f4bb736e':'#3b203583',.56)
      diamond(c,x,y,4.36,yes?'#d6492d':'#2a1d39',yes?'#ffdb89':'#c18058',.73,1.44)
      if(yes){
        glow(c,x,y,13,'#ff902c',.67)
        diamond(c,x,y,2.55,'#ffe8a4',undefined,0,1.57)
        star(c,x,y,2.5,'#fff9da',t*.5)
      }
    }
  }
  if(!w.ready)return
  ellipse(c,240,222,50,4,'#ffdf865c')
  for(const d of [-1,1])diamond(c,240+56*d,209+Math.cos(t*4),2.62,'#f9bc65','#fff0be',.74,1.53)
  glow(c,240,193,45,'#ffc042',.45)
  if(!w.canKeep)star(c,240,197+Math.cos(t*2)*3,6,C.vellum,t*.54)
}
function flash(c:Ctx,w:NightWatch,t:number){
  const shot=w.shot
  const high=!w.g.s.flags.crossedWest
  const x=handAt(high),y=heightOf(high)
  if(!shot){
    ring(c,x,y,18+2*Math.cos(t*4),'#ffe2a2bb',.81)
    const py=y-33+2*Math.sin(t*4)
    diamond(c,x,py,3.44,'#e83050','#ffdc9b',.8,1.26)
    polygon(c,[x-5,py+3,x,py+7,x+5,py+3,x,py+11],'#fff4b4','#52132c',.66)
    for(const d of [-1,1])ln(c,x+d*6,py,x+d*16,py,'#ffe4a9ad',.64)
    return
  }
  const b=shot,dt=b.age-b.delay
  c.save()
  if(dt<0){
    const length=Math.min(45,b.x-b.start)
    const col=gradient(c,b.x-length,b.y,b.x,b.y,'#fa315600','#ff6980','#fff3cb')
    polygon(c,[b.x-length,b.y,b.x-9,b.y-1.56,b.x+6,b.y,b.x-9,b.y+1.56],col)
    glow(c,b.x,b.y,23,'#f63153',.83)
    star(c,b.x,b.y,6.34,'#fff3ba',.02)
  }else{
    c.globalAlpha=sat((1.29-dt)*1.7)
    for(let i=0;i<3;i++){
      const age=dt-i*beat
      if(age<0)continue
      ring(c,b.x,b.y,9+age*36,'#fff0c3b9',.76)
    }
  }
  c.restore()
}

type Performer={g:import('./game.ts').Game}&Pick<NightWatch,'cast'|'drift'|'ready'|'canKeep'|'shot'>
function pose(w:Performer){
  const p=w.g.p
  if(p.hp<=0||p.drink>0)return 35
  if(p.hurt>0)return 34
  if(p.dash>0)return w.drift>0?33:6
  if(p.parry>0)return p.counter>0?33:32
  if(p.swing){
    const a=p.swing,u=a.t/a.duration
    if(u<strikeStart(a.kind))return a.kind==='rise'||a.kind==='low'?29:a.kind==='counter'?32:25
    if(a.kind==='dive'||a.kind==='fall')return 36
    if(u>.719)return u>.871?31:27
    switch(a.kind){
      case 'rise':return 30
      case 'finish':return 6
      case 'upper':return 37
      case 'counter':return 33
      case 'low':return 38
      default:return 26
    }
  }
  if(w.cast>0||w.ready&&w.canKeep&&p.idle>.36)return 39
  if(!p.grounded)return leapCel(p.vy)
  if(p.crouch)return 28
  if(p.land>0||p.pose==='stop')return 23
  if(p.pose==='run'||p.pose==='walk')return 8+Math.floor(p.run*8)
  if(w.shot)return w.shot.age<beat?26:w.shot.age<.63?27:0
  if(p.pose==='look')return 2
  if(p.pose==='ready')return 24
  if(p.idle>4.8&&p.idle<6)return 3
  return Math.floor(p.idle*2.68)%2
}
export function paintFei(c:Ctx,w:NightWatch,t:number){
  const {g}=w
  for(const m of w.data.marks){
    if(m.kind==='silk')knot(c,m,t,g.time-(w.silks.get(m.id)??-30))
    if(m.kind!=='ticket'||tickets.some(a=>a.room===w.place&&a.bit&w.bits))continue
    const y=m.y+Math.cos(t*3.14)*2.44
    glow(c,m.x,y,19,'#ffac33',.51)
    stub(c,m.x,y,true)
    star(c,m.x+6,y-6,2.57+Math.sin(t*3.5),C.white,t)
  }
  if(w.place==='ship')deck(c,w,t)
  if(w.place==='reply')flash(c,w,t)
  feiActor(c,w,t)
}
export function feiActor(c:Ctx,w:Performer,t:number){
  const {g}=w,p=g.p,x=snap(p.x),y=snap(p.y),d=p.face
  const cel=pose(w),k='fei'+cel
  shadow(c,g,x,y,21)
  if(g.respawnTimer>0)return
  for(const a of g.trail){
    const power=1-a.age/a.life
    sprite(c,'fei6',a.x,a.y,a.face,1,'#fa235d',power*.36)
    sprite(c,'fei6',a.x,a.y,a.face,1,undefined,power*.19)
  }
  c.save()
  if(g.time>.29&&p.inv>0&&!p.dash&&!p.hurt&&!p.counter&&Math.floor(t*20)%2)c.globalAlpha=.68
  if(p.dash){
    glow(c,x,y-16,32,'#ff3053',.54)
    for(let i=0;i<3;i++){
      const Y=y-13-i*5
      const fill=gradient(c,x-60*d,Y,x+40*d,Y,'#ff245400','#ed214d',i===1?'#fff2be':'#ff7488')
      polygon(c,[x-60*d,Y+1,x,Y-1,x+36*d,Y,x,Y+2],fill)
    }
  }
  figure(c,k,x,y,d,1,.292)
  if(p.hurt>.04)sprite(c,k,x,y,d,1,'#ffe3e1',.84*g.settings.flash)
  if(p.dash>0){
    const X=x+d*33,Y=y-(cel===6?17:25)
    ln(c,x+11*d,Y,X+4*d,Y,C.white,1.09)
    star(c,X,Y,3.46,'#fff4b4',t)
    glow(c,X,Y,11,'#ffac43',.54)
  }
  if(cel===39||cel===3){
    const xx=x+d*(cel===39?9:11),yy=y-(cel===39?47:40)
    glow(c,xx,yy,18,'#ffc867',.64)
    star(c,xx,yy,3+Math.cos(t*5),C.white,t)
    if(w.cast)ring(c,xx,yy,6+(1-w.cast/.347)*21,'#ffe3bfbd',.69)
  }
  if(p.parry>0){
    const xx=x+d*11,yy=y-29
    ring(c,xx,yy,10+p.parry*74,'#ffeea1',.85)
    ring(c,xx,yy,11+p.parry*74,'#ff9697',.46)
    star(c,xx,yy,4.44,'#fff7e2',t)
  }
  swordWind(c,g,p.pose==='fall'?20:19,x,y)
  c.restore()
}
function read(ui:Stage,w:NightWatch){
  const {view:c}=ui
  const s=w.line!
  backdrop(c,s.art,0,0,W,H)
  rect(c,0,0,W,H,gradient(c,0,157,0,268,'#09091d00','#080b1cd0','#030616f7','#050616'))
  rect(c,0,0,202,45,gradient(c,0,0,0,45,'#09091c76','#09112100'))
  brush(c,'绯的前夜',27,22,11.5,C.vellum,'left',86,1.33,1)
  caps(c,'NOCTURNE',93,23,6.1,C.gold,'left',1.64,90,'roman',.73)
  const y=204
  jewel(c,'waxing',35,y,17)
  brush(c,s.who,51,y,12.8,C.gold,'left',69,.76)
  rule(c,56+s.who.length*14,y+1,391-s.who.length*14,C.edge)
  const ln=s.text.slice(0,w.glyphs)
  text(c,ln,34,y+21,10.52,C.white,'left',415,.77)
  keyText(c,'{menu} 退出     {map} 跳过这段',ui.pad,29,251,7.72,C.silver)
  const done=w.glyphs>=s.text.length
  if(ui.mobile&&ui.pad.device!=='pad')text(c,'轻触继续',441,251,8.25,C.vellum,'right')
  else keyText(c,'{jump} '+(done?'继续':'显示全文'),ui.pad,440,251,8.11,C.vellum,'right')
  diamond(c,449,251,2.42,C.gold,undefined,0,1.24)
  ui.hit(0,0,W,H,()=>w.forward())
  ui.hit(0,236,75,34,()=>ui.back())
  ui.hit(75,236,95,34,()=>w.forward(true))
}
function timepiece(c:Ctx,w:NightWatch,x:number,y:number,t:number){
  const done=w.frozen
  const a=done?-Math.PI*.5:w.stopped?TAU*(1-w.stopped)-Math.PI*.5:t*5.7
  const color=done?'#f48883':'#8ef8ff'
  dot(c,x,y,12,'#0c1029')
  ring(c,x,y,11.5,C.edge,1.23)
  ring(c,x,y,10.6,C.gold,.54)
  if(w.stopped||w.soaked)ring(c,x,y,12.2,color,1.52,-Math.PI*.5,TAU*(w.stopped||w.soaked/2.62)-Math.PI*.5)
  for(let i=0;i<12;i++){
    const b=i*TAU/12,u=Math.cos(b),v=Math.sin(b)
    ln(c,x+u*9.62,y+v*9.62,x+u*(i%3?8.64:7.3),y+v*(i%3?8.64:7.3),C.gold,.57)
  }
  ln(c,x,y,x-4.8,y+1.6,C.gold,1.14)
  ln(c,x,y,x+Math.cos(a)*8,y+Math.sin(a)*8,color,1)
  diamond(c,x,y,1.45,C.gold)
  setting(c,x,y-12.43,2.25,color,1)
  if(done)diamond(c,x,y+12.26,2.34,'#b31638','#edc28d',.59)
}
export function watchScreen(ui:Stage){
  const w=ui.top.watch!
  if(w.book){read(ui,w);return}
  const c=ui.view,{g}=w,p=g.p,bar=w.vitals.life
  bloodMarks(ui,g.camera.x,g.camera.y,g,w.vitals)
  hits(c,g,g.camera.x,g.camera.y)
  const t=g.animTime
  const dark=gradient(c,0,0,181,0,'#050819ee','#070b21ba','#08091b00')
  rect(c,0,0,181,39,dark)
  chasedRail(c,30,14,81,5.94)
  enamel(c,30,14,81,5.94,bar,ui.settings.light,1,5)
  setting(c,114,17,3.4,'#ff285c')
  timepiece(c,w,21,20,t)
  text(c,bar.numeral,124,16.79,10.67,bar.ratio<.32?'#ff8982':C.white,'left',31,1.13,'roman')
  text(c,'绯',39,29.56,8.92,C.vellum,'left',13,.68)
  if(p.vials>0)goldwork(c,'flask',58,29.69,13.08)
  else goldwork(c,'glass',58,29.69,13.08,.53)
  for(let i=0;i<3;i++)stub(c,75+i*14,29.57,!!(w.bits&tickets[i].bit),.61)
  rect(c,327,0,153,39,gradient(c,327,0,480,0,'#06071900','#050919ab','#050819ec'))
  brush(c,w.data.room.name,459,14.93,10.51,C.vellum,'right',110,.57,1.01)
  keyText(c,'{map} 重试    {menu} 退出',ui.pad,459,29.27,7.12,C.silver,'right',124)
  const message=ui.pad.device==='touch'?w.text.replace(/{art}/g,'「表」').replace(/{dash}/g,'「闪」'):w.text
  if(message){
    const touch=ui.mobile&&ui.pad.device!=='pad'
    const small=touch
    const y=small?51:253
    const max=small?258:396
    const width=keyText(c,message,ui.pad,240,y,8.8,C.vellum,'center',max,false)
    const l=240-Math.min(width,max)*.5-23
    rect(c,l,y-11,480-2*l,22,gradient(c,l,0,W-l,0,'#0a081e00','#06091fee','#070c21f8','#070a20ee','#06091e00'))
    keyText(c,message,ui.pad,240,y,8.8,w.reading>0?C.gold:C.white,'center',max)
  }
  if(g.dead){
    rect(c,0,0,W,H,'#2708237c')
    brush(c,'让这一刻重来',240,135,14,C.gold,'center',260,1.22)
  }
  if(w.age<.27){
    c.save();c.globalAlpha=1-smooth(w.age/.27);rect(c,0,0,W,H,C.night);c.restore()
  }
}
