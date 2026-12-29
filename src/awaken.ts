import type {Stage} from './ui.ts'
import type {Ability,Art,Weapon,Gear} from './model.ts'
import {W,H,ease,mod,smooth} from './math.ts'
import {C,brush,keyText,paragraph,text} from './letter.ts'
import {clipRect,images,rect,gradient,radial,backdrop,star,glow,diamond,darken} from './draw.ts'
import {entry,gear,kindOf,powers,slots} from './catalog.ts'
import {relic as medallion,measureStats} from './regalia.ts'
import {jewel,fillet,corners,rosette,glint} from './bookwork.ts'
import {bladeStats,songStats,detail,wearing} from './loadout.ts'
import {openStudy} from './studypaint.ts'

// Each painting is a pair. The gutter is intentionally outside the crop.
const paintings=['drift','wing','plunge','thread','trace','carp','chime','chest']
const instructions:Record<Ability,[string,string]>={
  drift:['按 {dash} 迎着红幕突进','空中也能用一次，落地后恢复'],
  wing:['在空中再按一次 {jump}','踩中敌人可以重获盐羽'],
  plunge:['在空中按住 {down} 并按 {attack} 猛坠','震波会击伤落点周围的敌人'],
  thread:['星环亮起时按 {hook} 飞向它','脱钩后仍可跳跃或冲刺'],
  trace:['站稳后按 {trace} 留下影子','再按一次回到原位，沿途斩击'],
  carp:['用方向键游动，按 {dash} 撞碎鱼纹闸','向上游出水面可以跃起'],
  wick:['在空中贴近纸灯时按 {attack}','借灯跃起，再次使用盐羽和空中闪避'],
  chime:['按 {art} 奏术敲响白钟或银墙','每连续命中五次，唤起一道剑波']
}
function plate(ui:Stage,title:string){
  const {view:c,t,settings,top:p}=ui
  const x=26,y=22,w=168,h=224,k=p.key
  const age=settings.light?1:p.age
  const i=paintings.includes(k)?paintings.indexOf(k):7,img=images['awakening'+'ABCD'[i>>1]]
  c.save()
  clipRect(c,x,y,w,h)
  c.imageSmoothingEnabled=true
  if(k==='wick')backdrop(c,'twoNames',x,y,w,h,true,.67)
  else if(k==='moon')backdrop(c,'handoff',x,y,w,h,true,.5)
  else if(k==='snips')backdrop(c,'foldedPost',x,y,w,h,true,.49)
  else if(k==='reed')backdrop(c,'letters',x,y,w,h,true,.54)
  else if(img){
    const b=img.width/2,cut=3+12*(1-ease(age/.82))
    c.drawImage(img,(i&1)*b+cut,cut,b-cut*2,img.height-cut*2,x,y,w,h)
  }
  rect(c,x,y,w,h,gradient(c,x,y,x,y+h,'#0a0b1f22','#08072100','#19082000','#04081913','#020819f8'))
  if(!settings.light&&settings.particles){
    for(let j=0;j<19;j++){
      const v=mod(j*.473+t*(j%3+1)*.055,1)
      const a=Math.sin(v*Math.PI)
      const cx=x+mod(j*33.5-6+Math.sin(v*6)*7,w),cy=y+h*(1-v)
      glow(c,cx,cy,4,'#ffba51',a*.44)
      star(c,cx,cy,a*(j%4===0?1.56:.74),'#fff5c9',t*.28)
    }
  }
  const m=x+w/2
  brush(c,title,m,225,12.4,C.vellum,'center',108,1.48,1.4)
  for(const d of [-1,1])jewel(c,'plume',m+d*43,225,22,8,.99,-d)
  c.restore()
  fillet(c,x,y,w,h)
  corners(c,'quill',x,y,w,h,28)
  if(!settings.light)glint(c,x+21,y,w-42,t)
}

export function relic(ui:Stage){
  const {view:c,top:p,s,t,settings,pad}=ui
  const k=p.key,r=entry(k),power=k in powers,item=k in gear,wear=k as Gear
  const kind=item?kindOf(wear):''
  const title=power?'能力觉醒':kind==='weapon'?'获得武器':kind==='art'?'习得奏术':k==='moon'?'绯的托付':kind==='charm'?'获得佩饰':'获得物品'
  const mx=323,col=r.color,f=settings.light?1:p.age
  darken(c,0,0,W,H,.78)
  c.save()
  c.translate(0,(1-ease(f/.24))*7)
  rect(c,23,19,432,230,gradient(c,24,19,113,245,'#1c2237','#0a1026','#08091a'))
  c.save();clipRect(c,195,20,258,228)
  rosette(c,mx,65,122,settings.light?0:t*.28,.11)
  rect(c,194,20,260,228,radial(c,mx,66,140,col+'40',col+'0b','#06091b00'))
  rect(c,194,90,260,156,gradient(c,0,90,0,246,'#080d2100','#080b21dd','#070c1ff6','#0b0e22'))
  c.restore()
  fillet(c,23,19,432,230)
  fillet(c,195,22,257,224)
  corners(c,'tower',195,22,257,224,31)
  plate(ui,title)
  c.save()
  c.globalAlpha=smooth(f*5)
  for(const d of [-1,1])jewel(c,'plume',mx+d*60,65,46,15,.68,-d)
  medallion(ui,mx,65,k,68,p.age)
  brush(c,r.name,mx,114,19,col,'center',208,1.8,1.08)
  jewel(c,'mercy',mx,128,173,10)
  paragraph(c,detail(s,k),mx,142,218,9.15,C.white,13.1,2,'center')
  rect(c,205,165,236,41,gradient(c,205,0,441,0,'#08112600','#1c263ea6','#23314972','#1c263ea6','#08112600'))
  if(power){
    const [one,two]=instructions[k as Ability]
    keyText(c,one,pad,mx,177,9.5,C.vellum,'center',224,true,'field')
    text(c,two,mx,193,8.55,C.silver,'center',218)
  }else if(kind==='weapon'||kind==='art'){
    const values=kind==='weapon'?bladeStats(s,k as Weapon):songStats(s,k as Art)
    measureStats(c,values.slice(0,4),219,177,208,16)
  }else if(k==='moon'){
    brush(c,'「我敲一下，你还肯接吗？」',mx,178,10.3,col,'center',211,.21)
    keyText(c,'旅途手记  ·  {more} 体验绯的前夜',pad,mx,194,8.4,C.silver,'center')
  }else if(kind==='charm'){
    const left=slots(s)-s.charms.length
    for(let i=0;i<slots(s);i++)diamond(c,mx+18*(i-(slots(s)-1)*.5),177,4.1,i<s.charms.length?C.rim:'#070a1e',C.gold,.7)
    text(c,left>0?'尚有 '+left+' 个空挂位':'挂位已满，装备时可选择替换',mx,194,8.51,C.silver,'center')
  }
  c.restore()
  const finish=()=>ui.finish()
  ui.onAccept=ui.onBack=ui.onMenu=finish
  if(power)ui.onMore=()=>openStudy(ui,k as Ability)
  else if(item&&!wearing(s,wear))ui.onMore=()=>{finish();ui.putOn(wear)}
  const special=ui.onMore
  if(special){
    keyText(c,power?'{more} 看示范与练习':'{more} 立即装备',pad,267,226,9.35,C.gold,'center',108,true,'menu')
    diamond(c,mx,226,1.47,C.rim)
    ui.hit(204,211,119,33,special)
  }
  keyText(c,'{ok} 收下',pad,special?377:mx,226,9.55,C.white,'center',100,true,'menu')
  ui.hit(special?323:204,211,special?124:243,33,()=>ui.accept())
  c.restore()
}
