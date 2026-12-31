// Section view of a surveyed room. Geometry is the authored collision map,
// clipped by visited cells. This panel never loads a Game or advances time.
import {engraving} from './etchings.ts'
import {deck,locks} from './alley.ts'
import type {Stage} from './ui.ts'
import type {Room,Save} from './model.ts'
import {world,coords,worldCell,isTreasure} from './world.ts'
import {active} from './physics.ts'
import {owns} from './save.ts'
import {has,zones} from './catalog.ts'
import {crest} from './landmarks.ts'
import {sideLock} from './paths.ts'
import {W,H,mod,clamp} from './math.ts'
import {icon,clipRect,rect,stroke,ln,diamond,star,ring,dot,glow,polygon,backdrop,gradient} from './draw.ts'
import {C,keyText,text,paragraph,header,panel,rule,current,screenBase} from './letter.ts'

export type Port={to:string,hint?:string,cell:string,target:string,x:number,y:number,open:boolean,dir:string,known:boolean}
const dir={left:'西',right:'东',up:'上',down:'下',link:'梯'}
const end=(r:Room,x:number,y:number)=>worldCell(r,clamp(x,1,r.w-1),clamp(y-3,1,r.h-1))
export function surveyed(s:Save,r:Room):Port[]{
  const list:Port[]=[]
  for(const e of r.exits){
    const cell=end(r,e.x,e.y),target=end(world[e.to],e.targetX,e.targetY)
    const known=!!s.map[target]
    if(!s.map[cell]||!owns(s,e.hidden)||e.secret&&!known)continue
    const lock=sideLock(r.id,e),open=owns(s,lock)
    // A port can sit a few strides away from its gate. The gate already
    // carries the intentionally vague hint, valid from either side.
    let hint=open?undefined:e.hint
    if(!open&&!hint&&lock){
      const key=lock.split('|')[0]
      for(const side of [r,world[e.to]]){
        const surface=side.surfaces.find(v=>v.key===key&&v.tip)
        if(surface){hint=surface.tip;break}
      }
    }
    list.push({cell,to:e.to,target,known,dir:dir[e.side],open,x:e.x,y:e.y,hint})
  }
  for(const o of r.objects){
    if(o.kind!=='portal'||!o.to||!s.flags.keeper)continue
    const v=world[o.to],port=v.objects.find(a=>a.kind==='portal'&&a.style==='boat')
    if(!port)continue
    const cell=end(r,o.x,o.y),target=end(v,port.x,port.y)
    if(!s.map[cell])continue
    list.push({cell,to:o.to,target,dir:o.style==='boat'?'舟':'钟',known:!!s.map[target],open:true,x:o.x,y:o.y})
  }
  return list.sort((a,b)=>a.y-b.y||a.x-b.x)
}
export function section(ui:Stage,r:Room,exit:()=>void){
  const {s,top:p,view:c,g}=ui,zone=zones[r.zone],t=ui.t
  const here=g.room===r,chart=has(s,'chart'),known=surveyed(s,r)
  const masks:string[]=[]
  const cell=coords(p.x,p.y)
  const count=r.objects.filter(o=>isTreasure(o.kind)&&!s.flags[o.id]&&s.map[end(r,o.x,o.y)]).length
  const label=zone.name+'  ·  '+r.name
  const east=known.findIndex(a=>a.cell===cell)
  if(p.step<0||p.step>=known.length)p.step=Math.max(0,east)
  const selected=known[p.step]
  const choose=(n:number)=>{
    const dest=known[n]
    if(!dest)return
    if(!dest.known){ui.say('出口的另一端还没有画进潮汐图。',1.2);return}
    const [x,y]=dest.target.split(',').map(Number)
    const back=surveyed(s,world[dest.to]).findIndex(a=>a.target===dest.cell&&a.cell===dest.target)
    p.x=x;p.y=y;p.step=back;p.age=0;ui.changed=true;ui.click('page')
  }
  const pick=(i:number)=>{
    if(p.step===i)choose(i)
    else {p.step=i;ui.changed=true;ui.click('cursor')}
  }
  screenBase(c,r.vista||r.zone,.844)
  header(c,'房间详图','CROSS SECTION',label)
  panel(c,15,44,301,156,C.rim,.85)
  const scale=Math.min(276/r.w,132/r.h),ox=165.5-r.w*scale/2,oy=122-r.h*scale/2
  const xx=(x:number)=>ox+x*scale,yy=(y:number)=>oy+y*scale
  c.save()
  clipRect(c,17,46,297,152)
  backdrop(c,r.vista||r.zone,17,46,297,152,true,.52)
  rect(c,17,46,297,152,gradient(c,17,46,17,198,'#040d22b3','#061423cd','#040b18f4'))
  for(let i=24;i<312;i+=12)for(let j=53;j<197;j+=12)dot(c,i,j,.39,'#f9d99552')
  for(let row=0;row<r.h/H;row++)for(let col=0;col<r.w/W;col++){
    const x=xx(col*W),y=yy(row*H),k=coords(r.gridX+col,r.gridY+row)
    if(!s.map[k])masks.push(k)
    else{
      rect(c,x,y,W*scale,H*scale,k===cell?zone.color+'26':'#0a173434')
      stroke(c,x,y,W*scale,H*scale,k===cell?zone.light+'c8':'#8196b1aa',.55)
    }
  }
  engraving(ui,r,ox,oy,scale)
  const liquid=r.pools||[]
  for(const v of liquid){
    if(v.active&&!owns(s,v.active))continue
    rect(c,xx(v.x),yy(v.y),v.w*scale,v.h*scale,'#27cbdf54')
    ln(c,xx(v.x),yy(v.y),xx(v.x+v.w),yy(v.y),'#81fff5',.88)
  }
  for(const a of r.surfaces){
    if(!active(a,s,here?g.pulses:{}))continue
    const x=xx(a.x),y=yy(a.y),w=a.w*scale,h=a.h*scale
    const sealed=a.kind==='glass'||a.kind==='veil'||a.kind==='seal'||a.kind==='door'
    if(a.dx||a.dy){
      c.save();c.setLineDash([1.4,1.5])
      ln(c,x+w/2,y,xx(a.x+a.dx)+w/2,yy(a.y+a.dy),C.mint,.58)
      c.restore()
    }
    const col=sealed?'#fe9599':a.kind==='crumb'?C.amber:a.dx||a.dy?C.mint:zone.light
    if(!a.oneWay){
      rect(c,x,y,Math.max(1,w),Math.max(1,h),sealed?'#f56770b2':'#10163262')
      c.save()
      clipRect(c,x,y,w,h)
      for(let l=-h;l<w;l+=4.34)ln(c,x+l,y,x+l+h,y+h,sealed?'#ffe29558':zone.color+'28',.46)
      if(sealed)stroke(c,x,y,w,h,col,.71)
      c.restore()
    }else{
      ln(c,x,y+1.07,x+w,y+1.07,C.ink,1.88)
      for(const xx of [x+1.7,x+w-1.7])polygon(c,[xx-1.17,y+1,xx+1.17,y+1,xx,y+2.77],col)
    }
    ln(c,x,y,x+w,y,col,a.oneWay?1.17:1.33)
  }
  const pair=locks[r.id],live=here?g.duo:undefined
  if(pair){
    const clear=!!s.flags[pair.latch]
    ln(c,xx(0),yy(deck),xx(W),yy(deck),C.gold,1.49)
    for(const [x,h] of pair.hurdles||[])rect(c,xx(x-13),yy(deck-h),26*scale,h*scale,C.rim)
    for(const [i,v] of pair.treadles.entries()){
      const here=live?.bars[i]
      const y=yy(v.onTop?deck:222),Y=yy(!v.onTop?deck:222),x=xx(v.at),X=xx(v.gate)
      const open=clear||here&&!here.wall.active
      if(!v.onTop&&!open)rect(c,X-3,yy(10),6,Y-yy(10),C.ruby+'cb')
      const color=open?C.mint:C.gold
      c.save();c.setLineDash([1.3,1.48])
      ln(c,x,y,X,Y-21,color+'a6',.74)
      c.restore()
      ln(c,x-11,y,x+11,y,color,2.55)
      star(c,x,y-4,4.68,color)
      diamond(c,X,Y-21,2.32,color)
    }
    for(const top of [true,false]){
      const at=top?pair.top:pair.bottom
      if(!at)continue
      const x=xx(at[0]),y=yy(at[1]),on=clear||(top?live?.upper:live?.lower)
      ring(c,x,y,6,on?C.mint:top?C.amber:'#84edfe',.94)
      if(on)dot(c,x,y,2.52,C.mint)
      else diamond(c,x,y,2.52,top?C.amber:'#84edfe')
    }
    if(live){
      const x=xx(live.fei.x),y=yy(live.fei.y-live.fei.h*.53)
      glow(c,x,y,14,'#ff7f46',.68);dot(c,x,y,3.35,C.ink);dot(c,x,y,2.6,C.amber)
      if(live.top)polygon(c,[x-2.87,y-7.6,x+2.87,y-7.6,x,y-4.4],C.vellum)
    }
  }
  for(const a of r.hazards){
    const x=xx(a.x),y=yy(a.y)
    if(a.kind==='thorn'||a.kind==='spike'||a.kind==='magma')rect(c,x,y,Math.max(a.w*scale,2),Math.max(a.h*scale,1.42),'#f26178a2')
    else diamond(c,x+a.w*scale/2,y+a.h*scale/2,2.22,'#d84a65',C.night,.55)
  }
  for(const o of r.objects){
    if(o.hidden&&!owns(s,o.hidden)||!s.map[end(r,o.x,o.y)])continue
    const x=xx(o.x),y=yy(o.y)
    if(o.kind==='friend'&&(o.style==='reed'&&s.flags.safeHarbor||o.style==='glass')){
      const ink=(o.style==='glass'?s.flags.cipher:s.flags.reedMatch)?'#9cf9c1':'#ffda91'
      glow(c,x,y-10,9,ink,.32)
      diamond(c,x,y-10,7.53,C.ink,ink,.7,1.08)
      icon(c,73,x,y-10,9.15)
    }
    if(o.kind==='votive'&&s.flags.wick){
      const color=o.style==='next'?'#ffe9cc':o.value&&s.flags[o.value]?'#a5f6d6':'#ffad57'
      glow(c,x,y,6,color,.43)
      diamond(c,x,y,2.36,color,C.ink,.7,1.18)
      if(o.style==='post'&&!s.flags[o.value!])icon(c,84,x,y+5.8,8.96)
    }
    if(o.kind==='lanternpost'&&o.style!=='wings'){
      const lit=o.style==='window'?s.flags.wick:o.style==='dock'?s.flags.gotSnips:s.flags.sentLamp
      diamond(c,x,y-7,4.33,lit?C.mint:C.gold,C.ink,.85,1.11)
      dot(c,x,y-7,1.84,C.night)
    }
    if(o.kind==='star')star(c,x,y,3.55,'#ffdf8d',.18,.27)
    if(o.kind==='save'||o.kind==='rest'){
      diamond(c,x,y-4.2,3.45,s.flags[o.id]?C.mint:C.sub,C.night,.86,1.36)
      dot(c,x,y-4.2,1,C.night)
    }
    if(o.kind==='lever'||o.kind==='bell'||o.kind==='plate'||o.kind==='drill'){
      const col=o.value&&s.flags[o.value]?C.dusk:'#efbcff'
      ring(c,x,y-3.5,2.7,col,.92);dot(c,x,y-3.5,.87,col)
    }
    if(chart&&isTreasure(o.kind)&&!s.flags[o.id]){
      const h=y-4
      rect(c,x-3.1,h-2.56,6.2,5.1,C.gold);stroke(c,x-3.1,h-2.56,6.2,5.1,C.night,.56)
      ln(c,x-2.9,h-.42,x+3,h-.42,C.ink,.7)
    }
  }
  for(const key of masks){
    const [a,b]=key.split(',').map(Number)
    const x=xx((a-r.gridX)*W),y=yy((b-r.gridY)*H)
    c.fillStyle='#081022';c.fillRect(x-1,y-1,W*scale+2,H*scale+2)
    text(c,'？',x+W/2*scale,y+H/2*scale,10,C.dusk,'center')
  }
  for(const [i,e] of known.entries()){
    const x=xx(e.x),y=yy(e.y)-4.36,color=e.open?C.vellum:'#ff8887'
    if(e===selected){
      glow(c,x,y,13,color,.72)
      ring(c,x,y,6.5+.54*Math.sin(5*t),color,.74)
    }
    diamond(c,x,y,4,e===selected?color:C.night,color,.72,1.14)
    dot(c,x,y,1.15,e===selected?C.night:color)
    ui.hit(x-7.3,y-7.3,14.6,14.6,()=>pick(i))
    // Side doors in vertical shafts can share the same cardinal point
    // three times. Set their destinations at the corresponding landing.
    if(r.h>H&&(e.dir==='西'||e.dir==='东')){
      const d=e.dir==='西'?-1:1,ink=e===selected?color:e.open?C.sub:'#ec9599'
      const length=d<0?x-25:305-x
      const tail=x+d*length
      const a=x+d*19,b=tail-d*4
      ln(c,x+d*7,y,a,y,ink,.63)
      diamond(c,a,y,1.65,ink)
      ln(c,a,y,b,y,ink+'63',.52)
      if(e===selected)star(c,b,y,3.06,ink)
      const left=Math.min(a,b)
      rect(c,left,y-13,Math.abs(b-a),12.45,gradient(c,left,y-13,left,y,'#09132d00','#030716b5'))
      text(c,e.known?world[e.to].name:'尚未踏足',a+d*3,y-6.2,7.82,ink,d<0?'right':'left',Math.abs(b-a)-5,.85)
      ui.hit(left,y-14,Math.abs(b-a),17,()=>pick(i))
    }
  }
  if(here){
    const x=xx(g.p.x),y=yy(g.p.y-g.p.h*.53)
    glow(c,x,y,13,'#fff5c9',.81)
    dot(c,x,y,3.02,C.ink);dot(c,x,y,2.31,'#fffee1')
    if(!live?.top)polygon(c,[x-2.77,y-7.3,x+2.77,y-7.3,x,y-4.2],C.white)
  }
  c.restore()
  panel(c,322,44,143,156,C.edge,.85)
  crest(c,r.zone,338,55.7,17.8)
  text(c,'相连的出口',352,57,9.27,C.gold)
  text(c,String(known.length),454,57,8.38,C.sub,'right')
  rule(c,329,66,129,C.edge)
  const hint=ui.settings.guide?selected?.hint:undefined
  const step=Math.min(21,(hint?89:124)/Math.max(1,known.length))
  for(const [i,e] of known.entries()){
    const y=69+step*(i+.5),color=!e.open?'#fb9797':e===selected?C.vellum:C.sub
    if(e===selected)current(c,327,y-step*.45,132,step*.9,t)
    text(c,e.dir,333,y,7.55,e.open?C.gold:C.ruby)
    text(c,e.known?world[e.to].name:'尚未踏足',350,y,8.22,color,'left',89)
    if(!e.open)text(c,'锁',453,y,7.41,C.ruby,'right')
    ui.hit(328,y-step/2,131,step,()=>pick(i))
  }
  if(hint){
    const ty=Math.min(157,74+step*known.length)
    rule(c,329,ty,129,C.edge)
    paragraph(c,hint,331,ty+10,124,7.7,'#ffccac',10.25,3)
  }
  const sel=selected?selected.known?selected.open?'确认可查看相邻房间':'机关尚未开启，可查看相邻房间':'另一端仍在潮雾中':'尚未发现相邻出口'
  text(c,sel,461,214,7.74,C.sub,'right',140)
  const tags=pair?[['● 弥洛',C.white],['● 绯',C.amber],['★ 踏板',C.gold],['○ 日月轮',C.mint],['◆ 闸门',C.ruby]]:[['● 自身',C.white],['◆ 灯台',C.mint],['○ 机关','#efbcff'],['★ 牵星点',C.gold],['◆ 危险与封印',C.ruby]]
  let x=18
  for(const [k,v] of tags){text(c,k,x,214,7.67,v);x+=k.length>5?72:51}
  text(c,pair?'绯走在上层，弥洛在水下。两道剑光能解开门上的锁。':chart?'已探索范围还有 '+count+' 处宝藏。':'佩戴绣图罗盘，可查看已探索范围内遗漏的宝藏。',18,230,7.91,C.gold,'left',296)
  text(c,'示意图显示机关初始位置',461,230,7.51,C.sub,'right')
  const cycle=(d:number)=>{if(known.length){p.step=mod(p.step+d,known.length);ui.click('cursor')}}
  ui.onMenu=ui.onBack=ui.onPage=exit
  ui.onMap=()=>ui.pop()
  ui.onX=ui.onY=cycle
  ui.onAccept=()=>choose(p.step)
  ui.onMore=()=>{
    const r=g.room
    const a=end(r,g.p.x,g.p.y).split(',').map(Number)
    p.x=a[0];p.y=a[1];p.step=-1;ui.click('cursor')
  }
  ui.foot('{up} {down} 选出口    {ok} 看邻室    {more} 归位    {back} 潮汐图')
}

