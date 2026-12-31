import type {Stage} from './ui.ts'
import {score} from './audio.ts'
import {zones} from './catalog.ts'
import {loops} from './loops.ts'
import type {Music} from './model.ts'
import {moments,nocturne} from './movements.ts'
import {C,caps,brush,text,keyText,screenBase,header,current,rule} from './letter.ts'
import {images,backdrop,gradient,rect,dot,diamond,ring,ln,glow,star,polygon,type Ctx} from './draw.ts'
import {fillet,corners,jewel} from './bookwork.ts'
import {TAU,pad,clamp,sat,mod} from './math.ts'
import {setting} from './metal.ts'

const ids=Object.keys(score) as Music[]
const minute=(time:number)=>pad(time/60)+':'+pad(time%60)
const running=ids.reduce((n,id)=>n+loops[id][1],0)
export const suites:Partial<Record<Music,[string,number][]>>={
  promise:[['并肩',0],['隔镜',moments.rival[0]],['窗边',moments.window[0]]],
  solitude:[['来客',0],['登船',nocturne.boarding[0]],['停表',nocturne.still[0]],['回程',nocturne.waltz[0]]]
}
const notes:Partial<Record<Music,string>>={
  overture:'开场  ·  末班渡船',duel:'交锋  ·  收名夜',masque:'独舞人偶  ·  伊蕾',
  fourth:'隔窗剑室  ·  两人的暗号',
  doorstep:'退潮街  ·  绯的新家',scissors:'剪烛人  ·  阿绫',kiln:'护窑兽  ·  螭吻',tempest:'寄风者  ·  白隼',final:'决战  ·  长针逆转',dawn:'终曲  ·  返航'
}
// Use the decoded track for the gilded comb. No oscillator, network
// lookup, AudioContext capture, or analyser insertion in the mix.
const teeth=86
const levels=new WeakMap<AudioBuffer,Float32Array>()
export function contour(b:AudioBuffer){
  const prior=levels.get(b)
  if(prior)return prior
  const bins=new Float32Array(teeth)
  const left=b.getChannelData(0),right=b.numberOfChannels>1?b.getChannelData(1):left
  let peak=.000001
  for(let i=0;i<teeth;i++){
    let power=0
    const start=Math.floor(i*b.length/teeth)
    const end=Math.floor((i+1)*b.length/teeth)
    const step=Math.max(1,Math.floor((end-start)/713))
    let n=0
    for(let j=start;j<end;j+=step){
      power+=left[j]*left[j]+right[j]*right[j];n++
    }
    bins[i]=Math.sqrt(power/(n||1));peak=Math.max(peak,bins[i])
  }
  for(let i=0;i<teeth;i++)bins[i]=Math.pow(bins[i]/peak,.785)
  levels.set(b,bins)
  return bins
}
export function nextCue(id:Music,at:number,d:number){
  const events=suites[id]
  if(!events)return clamp(at+d*10,0,loops[id][1]-.106)
  if(d<0){
    for(let i=events.length-1;i>=0;i--)if(events[i][1]<at-.64)return events[i][1]
    return 0
  }
  return events.find(e=>e[1]>at+.035)?.[1]||0
}
function change(ui:Stage,index:number){
  const p=ui.top
  if(p.index===index){p.full=!p.full;ui.changed=true;return}
  ui.select(index)
  p.full=false
}
// Match the hardware clock even if a background tab drops the whole end
// of the record. Enabling the program halfway through the fifth repeat
// still lets the fifth repeat finish. A seek starts a fresh source.
export function advanceRecord(ui:Stage){
  const {top:p,audio:a}=ui
  const id=ids[p.index],v=a.current
  if(!p.tab||p.full||!v?.listening||v.id!==id||a.pending||!a.ctx)return
  const n=(p.index+1)%ids.length
  const remaining=(p.cache.voice===v.start?p.cache.end:v.start+v.source.loopEnd-v.offset)-a.ctx.currentTime
  if(remaining<6)a.anticipate(ids[n])
  if(remaining>0)return
  ui.select(n,false)
  a.listenAt(ids[n],0)
}
export function toggleProgram(ui:Stage){
  const {top:p,audio:a}=ui
  p.tab=1-p.tab
  const v=a.current
  if(p.tab&&v?.listening&&v.id===ids[p.index]&&a.ctx&&!a.pending){
    p.cache.voice=v.start
    p.cache.end=a.ctx.currentTime+v.source.loopEnd-a.elapsed()
  }else p.cache.voice=-1
  ui.changed=true;ui.click('page')
}
function disc(c:Ctx,x:number,y:number,r:number,phase:number,active:boolean,reduce:boolean){
  c.save()
  c.translate(x,y)
  dot(c,1.25,2.76,r+2.37,'#030517da')
  ring(c,0,0,r+1.7,'#342129',1.16)
  c.imageSmoothingEnabled=true
  if(images.phonograph){
    c.save()
    if(!reduce)c.rotate(phase)
    c.drawImage(images.phonograph,-r,-r+.006*r,2*r,2*r)
    c.restore()
  }
  const tipX=active?r*.56:r*.96
  c.save();c.translate(r*.93,-r*.73)
  ring(c,0,0,3,C.rim,1.29);dot(c,0,0,2.25,'#422531')
  const dx=tipX-r*.93,dy=r*.57
  ln(c,0,0,dx+2,dy,'#080616',3.2)
  ln(c,0,0,dx+2,dy,C.rim,1.85)
  ln(c,0,0,dx+2,dy,'#ffeab8',.65)
  ln(c,dx+2,dy,dx,dy+1,C.rim,1.66)
  setting(c,0,0,3.62,'#7d2b23')
  if(active)star(c,dx,dy+1,2.86,C.white,.25)
  c.restore()
  c.restore()
}
function comb(ui:Stage,id:Music,t:number,playing:boolean){
  const {view:c,audio:a,top:p}=ui
  const X=29,w=205,y=188
  const buf=a.memory.get(id)||((a.current?.id===id&&a.current.source.buffer)||null)
  const data=buf&&contour(buf)
  const q=sat(t/loops[id][1])
  const gold=gradient(c,0,y-8,0,y+8,'#ffdfaf','#ffe3a9','#d69044')
  const sky=gradient(c,0,y-8,0,y+8,'#d8d5c6','#90a6cb','#587095')
  for(let i=0;i<teeth;i++){
    const x=X+(i+.5)*w/teeth,v=(data?.[i]??0)
    const h=1.02+v*6.73
    rect(c,x-.67,y-h,1.34,h*2,i/teeth<=q?gold:sky)
  }
  const head=X+w*q
  if(playing)glow(c,head,y,10,'#ffb437',.54)
  ln(c,head,y-9.54,head,y+9.54,C.white,.82)
  diamond(c,head,y-10.39,1.84,C.gold)
  const go=(at:number)=>{p.full=false;a.listenAt(id,at)}
  ui.hit(X-2,y-10,w+4,20,()=>go(sat((ui.x-X)/w)*loops[id][1]))
  const suite=suites[id]
  if(suite){
    const n=suite.length
    for(let i=0;i<n;i++){
      const [label,t0]=suite[i],on=t>=t0&&(i+1===n||t<suite[i+1][1])
      const x=X+(i+.5)*w/n
      if(i)diamond(c,x-w/n*.5,166,1.27,C.edge)
      if(on)jewel(c,'plume',x-19,166,12,4.2,.94)
      text(c,label,x,166,8.38,on?C.gold:C.silver,'center',38,.82)
      ui.hit(x-w/n*.5,156,w/n,19,()=>go(t0))
      if(i)diamond(c,X+t0/loops[id][1]*w,y+9,1.67,on?C.gold:C.edge)
    }
  }else {
    const detail=a.errors.has(id)?'无法读取音轨':!ui.settings.music||!ui.settings.vol?'已静音':a.pending===id?'上弦中…':notes[id]||zones[id as keyof typeof zones]?.name||''
    text(c,detail,131.5,166,8.29,C.gold,'center',130,.75)
    rule(c,29,166,39,C.edge)
    rule(c,195,166,39,C.edge)
  }
  const ay=215
  text(c,minute(t),30,ay,8.28,C.vellum,'left',39,.61,'roman')
  text(c,minute(loops[id][1]),233,ay,8.28,C.silver,'right',38,.61,'roman')
  const step=(d:number)=>go(nextCue(id,a.listenTime(id),d))
  for(const d of [-1,1]){
    const x=131.5+d*32
    polygon(c,[x-3*d,ay-4,x-3*d,ay+4,x+2.1*d,ay],C.gold)
    ln(c,x+3.86*d,ay-3.9,x+3.86*d,ay+3.9,C.gold,1.23)
    ui.hit(x-12,ay-12,24,24,()=>step(d))
  }
  ui.onTab=step
  dot(c,131.5,ay,12.05,'#341523')
  ring(c,131.5,ay,12.63,C.rim,.69)
  ring(c,131.5,ay,10.68,C.edge,.46)
  if(playing){
    rect(c,128,ay-4,2,8,C.gold);rect(c,133,ay-4,2,8,C.gold)
  }else polygon(c,[129,ay-4.64,129,ay+4.64,136,ay],C.gold)
  ui.hit(116,ay-14,31,28,()=>ui.accept())
}
export function musicScreen(ui:Stage){
  const {view:c,top:p,audio:a}=ui
  const id=ids[p.index],v=score[id]
  const pos=a.listenTime(id)
  const playing=!!a.current?.listening&&a.current.id===id&&!p.full
  const slow=ui.settings.light
  screenBase(c,v[2],.874)
  header(c,'音乐室','THE MUSIC BOX',ids.length+' 首   ·   '+minute(running))
  const toggle=()=>toggleProgram(ui)
  ui.onMap=toggle
  keyText(c,'{map} '+(p.tab?'顺序播放':'单曲循环'),ui.pad,289,19.43,8.11,p.tab?C.mint:C.gold,'left',83)
  ui.hit(281,4,96,27,toggle)
  const x=16,y=45,w=232,h=191
  rect(c,x,y,w,h,'#070a1df2')
  const art=!images[v[2]]?'cover':v[2]
  backdrop(c,art,x+2,y+2,w-4,111)
  rect(c,x+2,y+34,w-4,79,gradient(c,0,79,0,158,'#03061800','#0b0d22ba','#080b1e'))
  if(!slow&&playing)p.x=mod(p.x+ui.dt*.636,TAU)
  disc(c,202,113,33.2,p.x,playing,slow)
  brush(c,v[0],30,123,13.86,C.vellum,'left',133,.42,1.37)
  caps(c,v[1],30,141,6.22,C.gold,'left',.78,132,'roman',.8)
  fillet(c,x,y,w,h,C.rim);corners(c,'quill',x,y,w,h,19.4)
  comb(ui,id,pos,playing)
  ui.list(ids.length,()=>{p.full=!p.full;ui.changed=true})
  ui.onMore=()=>{p.full=false;a.listenAt(id,0)}
  const rows=10,first=clamp(p.index-4,0,ids.length-rows)
  for(let i=first;i<first+rows;i++){
    const y=54.4+(i-first)*18.93,h=i===p.index
    if(h)current(c,261,y-8.66,198,17.32,ui.t)
    else if(i!==first&&p.index!==i-1)ln(c,265,y-9.42,458,y-9.42,'#a58f7d26',.52)
    if(h&&playing){
      for(let j=0;j<4;j++){
        const v=2+6*Math.sin((slow?1:pos)*5+j*5)**2
        rect(c,270+j*2.39,y+4-v,1.18,v,C.gold)
      }
    }else caps(c,pad(i+1),270,y,7.84,h?C.gold:C.rim,'left',.47)
    const key=ids[i]
    text(c,score[key][0],291,y,8.84,h?C.vellum:C.silver,'left',120,.46)
    if(suites[key]){
      for(let j=0;j<suites[key]!.length;j++)diamond(c,404+j*4.4,y,1.32,h?C.gold:C.rim,undefined,0,1.31)
    }
    text(c,minute(loops[key][1]),448,y,7.56,h?C.white:C.sub,'right',32,.68,'roman')
    // Pointer hover may not start a decode. Only a deliberate click selects.
    ui.hit(260,y-9.43,199,18.86,()=>change(ui,i))
  }
  ln(c,466,47,466,232,C.edge,.61)
  const cy=49+179*first/(ids.length-rows)
  setting(c,466,cy,3.16,'#cc3944')
  ui.hit(459,42,19,194,()=>change(ui,clamp(Math.floor((ui.y-44)*ids.length/190),0,ids.length-1)))
  ui.onY=d=>change(ui,mod(p.index+d,ids.length))
  ui.onX=d=>{ui.settings.music=clamp(ui.settings.music+d*.05,0,1);ui.changePrefs()}
  ui.foot('{more} 重播    {ok} '+(p.full?'播放':'暂停')+'    {back} 返回',
    '{left} {right} 音量 '+Math.round(ui.settings.music*100)+' %     {prev} {next} '+(suites[id]?'乐章':'十秒'))
}
