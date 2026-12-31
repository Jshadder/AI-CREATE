import {soundings} from './soundingspaint.ts'
import {crest} from './landmarks.ts'
import {jewel} from './bookwork.ts'
import {currentCell,guidance,requestCourse,areaSurvey,destination} from './pilotage.ts'
import {section} from './section.ts'
import type {Stage} from './ui.ts'
import type {Ctx} from './draw.ts'
import {R,Inset,rect,stroke,dot,ln,diamond,ring,star,glow,polygon,clipRect,gradient,backdrop,icon} from './draw.ts'
import type {Room,Save,Exit} from './model.ts'
import {W,H,TAU,mod,clamp,lerp,sign,sat,tint} from './math.ts'
import {coords,rooms,world,widthInCells as mw,heightInCells as mh,mapAt,worldCell,warpRooms,isTreasure} from './world.ts'
import {owns} from './save.ts'
import {objectives,mapMarks,activeQuest} from './quest.ts'
import {routes,pos,sideLock,type Path} from './paths.ts'
import {zones,has} from './catalog.ts'
import {overview} from './game.ts'
import {C,panel,keyText,header,rule,screenBase,text,measure,corner,caps,current,fillMeter,paragraph} from './letter.ts'

export function here(ui:Stage){
  return pos(currentCell(ui.g))||[ui.g.room.gridX,ui.g.room.gridY]
}
function exitCell(r:Room,e:Exit) {
  return worldCell(r,clamp(e.x,1,r.w-1),e.y-4)
}
function mapSymbol(c:Ctx,symbol:string,x:number,y:number,r:number,col:string){
  switch(symbol){
    case 'boat':
      polygon(c,[x-r*1.39,y+.12,x+r*1.42,y+.12,x+r*.64,y+r*.8,x-r*.66,y+r*.8],col,C.ink,.43)
      polygon(c,[x-r*.98,y-.43,x,y-r*1.29,x,y-.43],col,C.ink,.35)
      ln(c,x,y-r*1.34,x,y,col,.61)
      break
    case 'rest':
      diamond(c,x,y,r,col,C.ink,.53,1.32)
      dot(c,x,y,.41*r,C.ink);break
    case 'save':diamond(c,x,y,r*.81,C.ink,col,.65);break
    case 'boss':ring(c,x,y,r,col,.89);ln(c,x-r*.67,y-r*.67,x+r*.67,y+r*.67,col,.77);ln(c,x-r*.67,y+r*.67,x+r*.67,y-r*.67,col,.77);break
    case 'shop':polygon(c,[x-r,y+r,x,y-r*1.33,x+r,y+r],col,C.ink,.36);break
    case 'treasure':rect(c,x-r,y-r*.74,r*2,r*1.54,col);ln(c,x-r,y,x+r,y,C.ink,.5);break
    case 'self':dot(c,x,y,r+.69,C.ink);dot(c,x,y,r,col);break
    case 'lift':ln(c,x,y-r,x,y+r,col,.83);for(const d of [-1,1]){ln(c,x-r*.63,y+d*r*.44,x,y+d*r,col,.64);ln(c,x+r*.63,y+d*r*.44,x,y+d*r,col,.64)}break
    case 'pin':diamond(c,x,y,r,col,C.ink,.55,1.2);ln(c,x,y,x,y+1.8*r,col,.8);break
    case 'goal':star(c,x,y,r*1.64,col,.1,.32);break
  }
}
const chartStep=145/mh,chartWidth=300/mw
const pinColors=['','#ff9f80','#f8da80','#baffe3','#d5adff']
const pinNames=['未标记','朱红','琥珀','碧绿','淡紫']
const ids=Object.keys(mapAt)
const links:Record<string,{list:Exit[],r:Room,rest:string,boat:boolean,save:boolean,shop:boolean,treasure:string[]}>={}
for(const id of ids){
  const r=world[mapAt[id]],objects=r.objects.filter(o=>worldCell(r,o.x,o.y-2)===id)
  links[id]={list:r.exits.filter(e=>exitCell(r,e)===id),r,
    boat:objects.some(o=>o.kind==='portal'&&o.style==='boat'),
    rest:objects.find(o=>o.kind==='rest')?.id||'',save:objects.some(o=>o.kind==='save'),shop:objects.some(o=>o.value==='smith'),
    treasure:objects.filter(o=>isTreasure(o.kind)).map(o=>o.id)}
}
const plotted=new WeakMap<Stage,{page:object,from:string,plan:ReturnType<typeof routes>}>()
export function travelPlan(ui:Stage){
  const from=here(ui).join(',')
  let o=plotted.get(ui)
  if(!o||o.page!==ui.top||from!==o.from){
    o={from,page:ui.top,plan:routes(ui.s,from)}
    plotted.set(ui,o)
  }
  return o.plan
}
function drawGuide(c:Ctx,route:Path,t:number,x:number,y:number,cw:number,ch:number){
  let [ox,oy]=pos(route.from)
  c.save()
  for(let j=0;j<route.steps.length;j++){
    const {cell,via}=route.steps[j],[a,b]=pos(cell)
    const X=x+cw*(ox+.5)+.42,Y=y+ch*(oy+.5)+.46,u=x+cw*(a+.5)+.42,v=y+ch*(b+.5)+.46
    if(via==='boat'){
      for(const [xx,yy] of [[X,Y],[u,v]]){
        ring(c,xx,yy,5.17,'#ffbf88',.86)
        mapSymbol(c,'boat',xx,yy,2.92,'#fff4d2')
      }
    }else if(via==='lamp'){
      for(const [xx,yy] of [[X,Y],[u,v]]){
        ring(c,xx,yy,4.65,'#87ffcf',.89)
        ring(c,xx,yy,4.06+mod(t*.98,1)*1.96,'#a9ffd886',.41)
      }
    }else{
      const len=Math.hypot(X-u,Y-v),gap=via==='lift'?5:3.54
      const margin=via==='inside'?1.35:3
      for(let k=margin+mod(t*9.5+j,gap);k<len-margin;k+=gap){
        const q=k/len,hx=lerp(X,u,q),hy=lerp(Y,v,q)
        dot(c,hx,hy,1.15,'#39201bd7');dot(c,hx,hy,.76,via==='lift'?'#ffb467':'#ffef87')
      }
    }
    ox=a;oy=b
  }
  c.restore()
}
function chart(ui:Stage,x:number,y:number,cw:number,ch:number,gx:number,gy:number,gw:number,gh:number,mini=false,travel=false,c=ui.view) {
  const s=ui.s,p=ui.top,t=ui.t,[px,py]=here(ui),a=!mini&&ui.settings.guide?mapMarks(s,ui.g.room.id):null
  const vis=(i:number,j:number)=>i>=0&&j>=0&&i<mw&&j<mh
  const full=has(s,'chart')
  c.save()
  clipRect(c,x-1,y-1,cw*gw+2,ch*gh+2)
  if(!mini){
    for(let j=0;j<=gh;j++)for(let i=0;i<=gw;i++){
      dot(c,x+cw*i,y+ch*j,.34,'#ab917260')
    }
  }
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){
    const xx=i+gx,yy=j+gy
    if(!vis(xx,yy))continue
    const id=coords(xx,yy),q=links[id]
    const X=x+i*cw,Y=y+j*ch
    if(!q)continue
    const r=q.r,z=zones[r.zone],here=r.id===ui.g.room.id
    const seen=s.map[id]
    if(!seen&&!here)continue
    const wash=seen?(travel&&!q.rest?.42:1):.39
    c.globalAlpha=wash
    const col=z.color
    const left=i>0&&mapAt[coords(xx-1,yy)]===r.id
    const top=j>0&&mapAt[coords(xx,yy-1)]===r.id
    const gap=mini?.8:1.2
    const l=X+(left?0:gap),o=Y+(top?0:gap),w=cw-(left?0:gap),h=ch-(top?0:gap)
    c.fillStyle=col;c.fillRect(l,o,w,h)
    const f=mini?.49:.78
    const bl=X+(left?0:gap+f),bt=Y+(top?0:gap+f)
    const br=X+cw-(mapAt[coords(xx+1,yy)]===r.id?0:f),bb=Y+ch-(mapAt[coords(xx,yy+1)]===r.id?0:f)
    c.fillStyle=here?'#0b204669':'#0a132b84'
    c.fillRect(bl,bt,br-bl,bb-bt)
    if(!seen&&here){
      c.globalAlpha=1
      continue
    }
    const dx=X+cw*.5+gap*.5,dy=Y+ch*.5+gap*.5
    let lift=''
    for(const e of q.list){
      if(!owns(s,e.hidden)||e.secret&&!s.seen[e.to])continue
      const open=owns(s,sideLock(r.id,e)),c1=open?C.vellum:'#ff7b67'
      if(e.side==='left'||e.side==='right'){
        const d=e.side==='left'?-1:1,edge=X+(d<0?gap:cw),m=ch*(mini?.15:.159)
        c.fillStyle=col;c.fillRect(edge-1.37,dy-m,2.74,2*m)
        ln(c,edge,dy-m,edge,dy+m,c1,open?.84:1.48)
        if(!mini&&!s.seen[e.to]){
          ln(c,edge+d*1.3,dy-1.57,edge+d*3,dy,c1,.83)
          ln(c,edge+d*1.3,dy+1.57,edge+d*3,dy,c1,.83)
        }
      }else{
        lift=c1
        if(mini||!s.seen[e.to])continue
        const rr=world[e.to],tx=rr.gridX+Math.floor(e.targetX/W),ty=rr.gridY+Math.floor((e.targetY-2)/H)
        if(!s.map[coords(tx,ty)]||j>ty)continue
        const bx=x+(tx-gx+.5)*cw+.5,by=y+(ty-gy+.5)*ch+.5
        c.save();c.setLineDash([1.55,1.45]);ln(c,dx,dy,bx,by,c1,.68);c.restore()
      }
    }
    const rad=mini?1.84:3.21
    const pin=s.pins[id]
    if(!mini&&full&&q.treasure.some(k=>!s.flags[k]))mapSymbol(c,'treasure',dx+3.27,dy-2.84,2.18,'#ffea99')
    if(q.rest)mapSymbol(c,'rest',dx,dy,rad*1.06,s.flags[q.rest]?'#a9ffce':C.silver)
    else if(q.boat&&s.flags.keeper)mapSymbol(c,'boat',dx,dy,rad*1.02,'#ffd295')
    else if(q.save&&!mini)mapSymbol(c,'save',dx,dy,rad,C.vellum)
    else if(q.shop)mapSymbol(c,'shop',dx,dy,rad,'#ffd086')
    else if(r.boss)mapSymbol(c,'boss',dx,dy,rad,s.flags[r.boss]?'#e5dcd6':'#ff8a8d')
    else if(lift)mapSymbol(c,'lift',dx,dy,rad*1.1,lift)
    if(a&&(a.targets.includes(r.id)||a.cells.includes(id))&&!travel){
      const offset=full&&q.treasure.some(k=>!s.flags[k])?-3.48:3.38
      star(c,dx+offset,dy-2.63,4.47,'#100622',.1,.39)
      mapSymbol(c,'goal',dx+offset,dy-2.63,rad*.74,'#fffda6')
    }
    if(s.bearing===id&&ui.settings.guide){
      ring(c,dx,dy,rad+1.94,'#031320',2.1)
      ring(c,dx,dy,rad+1.94,C.mint,1.19)
      if(!mini)star(c,dx+rad*1.28,dy-rad*1.03,2.23,'#e0ffe3')
    }
    if(pin)mapSymbol(c,'pin',dx+cw*.17,dy-ch*.18,rad,pinColors[pin]||C.gold)
    if(!travel&&!mini&&xx===px&&yy===py){
      const off=q.rest||q.shop||r.boss||(q.boat&&s.flags.keeper)?.22*cw:0
      mapSymbol(c,'self',dx-off,dy+off*.44,rad*.78,'#fffde0')
      ring(c,dx-off,dy+off*.44,rad*.8+(.69+.35*Math.sin(t*6))*rad,'#fffbc6',.71)
    }
    c.globalAlpha=1
  }
  if(!mini){
    if(!travel&&ui.settings.guide){
      const path=travelPlan(ui).query(coords(p.x,p.y))
      if(path)drawGuide(c,path,t,x,y,cw,ch)
    }
    const xx=x+(p.x-gx)*cw+.63,yy=y+(p.y-gy)*ch+.63
    c.save()
    stroke(c,xx-.51,yy-.51,cw+1.02,ch+1.02,C.night,1.36)
    stroke(c,xx-.61,yy-.61,cw+1.22,ch+1.22,C.gold,.89)
    for(const d of [0,1])for(const e of [0,1]){
      const x0=xx+cw*d+(d-.5)*1.49,y0=yy+ch*e+(e-.5)*1.54
      ln(c,x0,y0,x0+(d?-1:1)*4.1,y0,C.white,1.34)
      ln(c,x0,y0,x0,y0+(e?-1:1)*4.1,C.white,1.34)
    }
    c.restore()
  }
  c.restore()
}
const maps=new WeakMap<Stage,{ink:Inset;s:Save;refresh:number;px:number;py:number;step:number}>()
function sea(c:Ctx,charted:number,dim=false){
  // Allow the drawing to show through the fog. As the map fills in,
  // keep the gilding well below the luminance of the passages.
  c.save()
  c.globalAlpha=(dim?.51:.84)-.29*sat(charted/140)
  backdrop(c,'chartwater',16,46,307,152)
  c.restore()
}
export function mini(ui:Stage) {
  if(ui.settings.soundings){soundings(ui);courseCue(ui);return}
  const c=ui.view,[px,py]=here(ui),gx=clamp(px-3,0,mw-7),gy=clamp(py-1,0,mh-3)
  const x=396,y=9,w=74,h=30,m=ui.sz
  const cw=9.51,ch=8.12
  let a=maps.get(ui)
  if(!a||a.ink.c.canvas.width!==(w+4)*m){
    a={ink:new Inset(w+4,h+4,m),s:ui.s,refresh:-1,px,py,step:0}
    maps.set(ui,a)
  }
  if(a.px!==px||a.py!==py||a.refresh<=ui.t||a.s!==ui.s||a.step!==ui.g.version){
    a.ink.key=''
    a.ink.redraw('map',v=>{
      rect(v,2,2,w,h,gradient(v,2,2,w+2,h+2,'#050a19c0','#09142ddb'))
      stroke(v,2,2,w,h,'#c3a269ad',.51)
      for(const i of [0,1])for(const j of [0,1])diamond(v,2+i*w,2+j*h,.9,C.rim)
      chart(ui,5.28,4.52,cw,ch,gx,gy,7,3,true,false,v)
    })
    a.px=px;a.py=py;a.s=ui.s;a.step=ui.g.version;a.refresh=ui.t+.269
  }
  c.drawImage(a.ink.image!,x-2,y-2,w+4,h+4)
  const q=links[coords(px,py)]
  const off=q&&(q.rest||q.shop||q.r.boss)?.22*cw:0
  const dx=x+3.68+(px-gx+.5)*cw-off,dy=y+2.92+(py-gy+.5)*ch+off*.44
  mapSymbol(c,'self',dx,dy,1.43,'#fffde0')
  ring(c,dx,dy,2.74+.64*Math.sin(ui.t*6),'#fffbc6',.51)
  courseCue(ui)
  ui.hit(x,y,w,h,()=>ui.bringMap())
}
export function courseCue(ui:Stage){
  const c=ui.view,guide=guidance(ui.g)
  if(guide&&!ui.g.dead){
    const {kind,cue}=guide
    const light=kind==='lost'?C.amber:C.mint
    const y0=ui.settings.minimap?47.6:16
    const long=measure(c,cue,7.48)>62
    const left=long?374:391
    const b=470-left
    rect(c,left-17,y0-7,b+18,14,gradient(c,left-17,y0,471,y0,'#02081800','#071125dc','#0c1427ed'))
    const r=left+6
    if(kind==='boat'||kind==='lift'||kind==='lamp')mapSymbol(c,kind==='lamp'?'rest':kind,r,y0,3.45,light)
    else if(kind==='lost')text(c,'？',r,y0,8.12,light,'center')
    else{
      c.save();c.translate(r,y0);c.rotate(({right:0,left:Math.PI,up:-1.571,down:1.571})[kind])
      const dx=ui.settings.light?0:Math.sin(ui.t*4)*1.18
      c.translate(dx,0)
      polygon(c,[-4,-3.6,5,0,-4,3.6,-1,0],light)
      c.restore()
    }
    text(c,cue,left+14.32,y0,7.43,C.vellum,'left',b-16,1.13)
    ui.hit(left,y0-7,b,14,()=>ui.bringMap())
  }
}
function selectCell(ui:Stage,d:number,vertical:boolean){
  const p=ui.top
  if(vertical)p.y=clamp(p.y+d,0,mh-1)
  else p.x=clamp(p.x+d,0,mw-1)
  ui.click('cursor')
}
const names=[['self','所在位置','#fff9ce'],['rest','传送灯台','#a9ffce'],['save','休息处',C.vellum],['shop','灯市','#ffd086'],['lift','楼梯与升降笼',C.vellum],['boss','守门人','#ff8a8d'],['goal','线索',C.vellum],['pin','标记','#ff9f80']]
export function mapScreen(ui:Stage){
  const {view:c,top:p,s,g}=ui,cell=coords(p.x,p.y),total=overview(s)
  const q=links[cell],r=q?.r
  const [px,py]=here(ui)
  const loc=r&&s.map[cell]?r:null
  const inspect=()=>{
    if(!loc){ui.say('走过这里后，就能查看房间详图。',1);return}
    p.full=!p.full;p.step=-1;p.age=0;ui.changed=true;ui.click('page')
  }
  if(p.full&&loc){section(ui,loc,inspect);return}
  p.full=false
  ui.onPage=inspect
  if(ui.settings.guide){
    ui.onCourse=()=>{
      const before=s.bearing,msg=requestCourse(g,cell)
      ui.say(msg,1.4)
      ui.click(before!==s.bearing?'bell':'cursor')
      ui.changed=true
    }
  }
  screenBase(c,'prologue',.865)
  header(c,'潮汐图','CHART OF THE BELLS',total.cells+' / '+total.total+' 格    '+total.percent.toFixed(1)+' %')
  panel(c,14,44,311,156,C.edge,.82,1)
  sea(c,total.cells)
  chart(ui,19,49,chartWidth,chartStep,0,0,mw,mh)
  const go=()=>{
    if(!loc){ui.say('走过这里后，才能留下标记。',1.21);return}
    const n=(s.pins[cell]||0)+1
    if(n===pinColors.length){delete s.pins[cell];ui.say('已清除标记。',.88)}
    else {s.pins[cell]=n;ui.say('留下'+pinNames[n]+'标记。',.87)}
    ui.g.requestSave(.03);ui.changed=true
  }
  ui.onAccept=go
  ui.onMap=()=>ui.pop()
  ui.onMenu=()=>ui.escape()
  ui.onMore=()=>{p.x=px;p.y=py;ui.click()}
  ui.onX=d=>selectCell(ui,d,false)
  ui.onY=d=>selectCell(ui,d,true)
  ui.onTab=d=>{
    const lit=ui.g.unlocked()
    if(!lit.length)return
    const n=lit.findIndex(r=>r.id===q?.r.id)
    const room=lit[mod(n<0?(d===1?0:lit.length-1):n+d,lit.length)]
    const o=room.objects.find(o=>o.kind==='rest')!
    p.x=room.gridX+Math.floor(o.x/W);p.y=room.gridY+Math.floor((o.y-2)/H)
    ui.click('cursor')
  }
  for(let j=0;j<mh;j++)for(let i=0;i<mw;i++)ui.hit(19+i*chartWidth,49+j*chartStep,chartWidth,chartStep,()=>{
    if(p.x===i&&p.y===j)go()
    else {p.x=i;p.y=j;ui.click('cursor')}
  })
  const col=loc?zones[loc.zone].light:C.sub
  if(loc)backdrop(c,loc.vista||loc.zone,335,45,130,53,true,.46)
  else backdrop(c,'prologue',335,45,130,53)
  rect(c,335,45,130,53,gradient(c,335,45,335,98,loc?'#070e241a':'#050915ee','#07112757','#070c1efa'))
  stroke(c,335,45,130,53,C.edge,.63)
  if(loc){
    const msg=ui.pad.device==='touch'?'点此查看详图':ui.pad.device==='pad'?'{attack} 详图':'{parry} 详图'
    rect(c,399,48,64,14,'#040b1dda')
    keyText(c,msg,ui.pad,458,55,7.4,C.vellum,'right',57,true,'menu')
    ui.hit(335,45,130,53,inspect)
  }
  if(loc){
    const area=areaSurvey(s,loc.zone)
    glow(c,352.39,76.38,25,zones[loc.zone].color,.45)
    crest(c,loc.zone,352.39,76.38,31)
    text(c,zones[loc.zone].name,371,71,7.61,col,'left',51,1.13)
    text(c,area.seen+' / '+area.total,458,71,7.18,C.gold,'right',35,1)
    text(c,loc.name,371,86.33,10.6,C.vellum,'left',89,1.2)
  }else{
    text(c,'潮雾之中',342,71,7.22,col,'left',105,1)
    text(c,'未知地点',342,87,11,C.vellum,'left',116,1.2)
  }
  let next=109
  if(loc){
    const pin=s.pins[cell],treasure=loc.objects.filter(o=>isTreasure(o.kind))
    const lines=[q.boat&&s.flags.keeper?(r?.zone==='quay'?'渡船可去无名海':'渡船可回外港'):q.rest?(s.flags[q.rest]?'灯台已点亮':'灯台尚未点亮'):q.save?'可歇息':q.shop?'可交易与调律':q.r.boss?(s.flags[q.r.boss]?'守门人已退却':'有强敌守卫此地'):null,
      has(s,'chart')&&treasure.length?'宝藏  '+treasure.filter(o=>s.flags[o.id]).length+' / '+treasure.length:null,
      q.list.some(e=>owns(s,e.hidden)&&(!e.secret||s.seen[e.to])&&!owns(s,sideLock(q.r.id,e)))?'仍有门锁着':null,
      pin?pinNames[pin]+'标记':null].filter(Boolean)
    if(lines.length)next=paragraph(c,lines.join('  ·  '),337,next,127,7.55,C.silver,10,3)
    else next=paragraph(c,loc.flavor||'此处已绘入潮汐图。',337,next,126,7.5,C.sub,11,2)
  }
  if(ui.settings.guide){
    const [a,b]=objectives(s,g.room.id)
    rule(c,334,140,132,C.edge,true)
    const tracked=activeQuest(s,g.room.id)
    text(c,(tracked?'★ ':'')+a,337,151,9,C.gold,'left',128)
    const path=loc?travelPlan(ui).query(cell):null
    paragraph(c,b,337,165,126,7.68,C.silver,10.34,path?4:5)
    if(path){
      text(c,path.detail,337,207,7.57,C.mint,'left',path.warps?112:125)
      if(path.warps)mapSymbol(c,'rest',460,207,2.71,C.mint)
    }
  }else{
    text(c,'航路指引已关闭',337,155,8,C.sub)
    paragraph(c,'在系统设置中重新开启，可查看下一处目的地。',337,169,122,8,C.sub)
  }
  for(let i=0;i<names.length;i++){
    const x=21+(i%4)*77,y=212+Math.floor(i/4)*16,[kind,label,color]=names[i]
    mapSymbol(c,kind,x,y,2.65,color)
    text(c,label,x+8,y,7.65,C.silver)
  }
  text(c,'宝藏  '+total.loot+'/'+total.treasures+'    守门人  '+total.boss+'/'+total.bossTotal,337,226,8,C.vellum,'left',127)
  if(ui.settings.guide){
    const stop=s.bearing&&(cell===s.bearing||cell===currentCell(g))
    const caption=ui.pad.device==='touch'?(stop?'收灯':'引路'):(stop?'{hook} 收灯':'{hook} 引路')
    rect(c,337,47,58,15,'#040b1dbf')
    keyText(c,caption,ui.pad,366,54.75,7.48,stop?C.gold:C.mint,'center',55,true,'menu')
    ui.hit(336,45,61,18,ui.onCourse!)
  }
  const to=ui.settings.guide?destination(s):undefined
  ui.foot('{prev} {next} 灯台    {more} 归位    {ok} 标记    {back} 返回',to?'引路 · '+to.name:g.room.name)
}
export function warpScreen(ui:Stage){
  const {view:c,top:p,g}=ui
  const destinations=g.unlocked()
  const r=destinations[p.index]||g.room
  const o=r.objects.find(a=>a.kind==='rest')!
  p.x=r.gridX+Math.floor(o.x/W);p.y=r.gridY+Math.floor((o.y-2)/H)
  screenBase(c,r.vista||r.zone,.84)
  header(c,'灯台传送','BETWEEN TWO LIGHTS',destinations.length+' / '+warpRooms.length+' 座')
  panel(c,14,44,311,156,C.edge,.86)
  sea(c,overview(ui.s).cells,true)
  chart(ui,19,49,chartWidth,chartStep,0,0,mw,mh,false,true)
  ui.list(destinations.length,()=>{
    if(r===g.room){ui.pop();return}
    if(g.warp(r.id))ui.escape()
  })
  const spacing=Math.min(18.1,182/Math.max(1,destinations.length-1))
  for(let i=0;i<destinations.length;i++){
    const room=destinations[i],x=340,y=51+i*spacing,o=room.objects.find(a=>a.kind==='rest')!
    const gx=room.gridX+Math.floor(o.x/W),gy=room.gridY+Math.floor((o.y-2)/H)
    if(i===p.index)current(c,334,y-8,132,16,ui.t)
    ui.row(i,334,y-spacing*.5,135,spacing)
    crest(c,room.zone,x+3,y,Math.min(15,spacing-.26))
    text(c,room.name,x+12,y,8.78,i===p.index?C.white:C.silver)
    if(room===g.room)text(c,'这里',459,y,7.59,C.mint,'right')
    ui.row(i,19+gx*chartWidth,49+gy*chartStep,chartWidth,chartStep,()=>ui.select(i))
  }
  crest(c,r.zone,34,220,31)
  text(c,zones[r.zone].name,57,212,8.19,zones[r.zone].light)
  text(c,r.name,57,225,11.75,C.vellum,'left',152)
  const area=areaSurvey(ui.s,r.zone)
  text(c,'已绘  '+area.seen+' / '+area.total+' 格',313,220,8.4,C.silver,'right',92)
  jewel(c,'plume',219,220,26,8,.98)
  ui.foot('{ok} 前往     {back} 返回','已恢复生命、共鸣与药液')
}

