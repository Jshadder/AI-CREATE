import {support} from './haptics.ts'
import {type Stage} from './ui.ts'
import {layout,padName} from './controls.ts'
import {controllerProfile} from './padcheck.ts'
import {C,header,screenBase,caps,key,keyWidth,keyText,text,rule,panel,fillMeter,paragraph,brush} from './letter.ts'
import {rect,glow,gradient,diamond,dot,ring,ln,backdrop} from './draw.ts'
import {clamp,sat,TAU} from './math.ts'

const x0=148
function plate(ui:Stage){
  const c=ui.view,input=ui.pad,pad=input.pad,s=ui.top.deviceTest!,a=ui.settings
  const profile=layout(input.padID,a.glyphs),name=(n:number)=>padName(input.padID,a.glyphs,n)
  const held=input.raw
  function cap(x:number,y:number,n:number,size=8.37){
    const live=held&(1<<n),past=s.tested&(1<<n)
    if(live){
      glow(c,x,y,18,C.amber,.76)
      ring(c,x,y,9.13,C.gold,1.3)
    }
    const w=keyWidth(c,name(n),size,profile)
    key(c,name(n),x-w*.5,y+(live?.55:0),size,live?C.white:C.gold,profile)
    if(past&&!live)dot(c,x,y+size*.5+3.3,1.01,C.mint)
  }
  function well(x:number,y:number,i:number){
    const value=(k:number)=>clamp(pad?.axes[k]||0,-1,1)
    const dx=value(i*2),dy=value(i*2+1),r=15.6,down=held&(1<<(10+i))
    dot(c,x,y,r+1.5,'#020517')
    ring(c,x,y,r+.81,'#edce89',.57)
    dot(c,x,y,r,gradient(c,x,y-r,x,y+r,'#0e162b','#192641','#0b1426'))
    for(let j=0;j<12;j++){
      const k=TAU*j/12,a=Math.cos(k),b=Math.sin(k)
      ln(c,x+a*(r-2.3),y+b*(r-2.3),x+a*r,y+b*r,C.rim,.44)
    }
    ln(c,x-r,y,x+r,y,'#62728b',.43);ln(c,x,y-r,x,y+r,'#62728b',.43)
    const limit=(i?.74:a.dead)*r
    for(const d of [-1,1]){
      const h=Math.sqrt(r*r-limit*limit)
      ln(c,x+d*limit,y-h,x+d*limit,y+h,i?'#9c6d50':C.amber,.55)
    }
    const active=!!(i?held&((1<<30)|(1<<29)):s.axis)
    if(active)ln(c,x,y,x+dx*r,y+dy*r,C.gold,1.3)
    const xx=x+dx*r,yy=y+dy*r
    const color=down?C.amber:active?C.mint:C.vellum
    dot(c,xx,yy,6.41,'#010719')
    dot(c,xx,yy,5.6,gradient(c,xx,yy-5,xx,yy+5,down?'#bd6a31':'#364b68','#040818'))
    ring(c,xx,yy,5.8,color,.66)
    text(c,i?'R':'L',xx,yy+.4,7.31,color,'center',9,0,'roman')
    if(down)glow(c,xx,yy,16,C.amber,.74)
    if(s.tested&(1<<(10+i)))diamond(c,x,y+17.62,1.33,C.mint)
  }
  backdrop(c,'brasspad',21,65,254,169,false)
  const abs=(n:number)=>sat(pad?.buttons[n]?.value??0)
  for(let i=0;i<2;i++){
    const d=i?1:-1
    const x=x0+d*76,y=117
    const n=6+i,trigger=abs(n)
    fillMeter(c,x-16,62,32,2.21,trigger,C.amber,C.gold,C.edge)
    cap(x-4,52,n,7.18)
    text(c,Math.round(100*trigger)+'%',x+9,52,6.69,C.silver,'left',20)
    cap(x-d*35,56,4+i,7.38)
    cap(x0+d*25,102,8+i,6.72)
    well(x0+d*35,137,i)
    if(i){
      cap(x,y+14.1,0);cap(x+14.3,y,1);cap(x-14.3,y,2);cap(x,y-14.1,3)
    }else{
      const dx=[0,0,-1,1],dy=[-1,1,0,0]
      for(let j=0;j<4;j++){
        const index=12+j,pressed=held&(1<<index)
        c.save();c.translate(x,y);c.rotate(Math.atan2(dy[j],dx[j])+Math.PI*.5)
        rect(c,-5,-16,10,17,pressed?'#ae663f':gradient(c,0,-17,0,1,'#465677','#0e1934','#141c36'))
        ln(c,-5,-16,5,-16,C.gold,.68)
        for(let k of [-1,1])ln(c,5*k,-16,5*k,-5,C.rim,.54)
        const color=pressed?C.white:s.tested&(1<<index)?C.mint:C.rim
        ln(c,-2,-10,0,-13,color,1.02);ln(c,0,-13,2,-10,color,1.02)
        c.restore()
      }
      diamond(c,x,y,4.7,'#101e35')
    }
  }
  const seen=Array.from({length:16},(_,i)=>s.tested>>i&1).filter(Boolean).length
  text(c,seen===16?'逐键测试完成':'已试按 '+seen+' / 16',x0,181,7.84,seen===16?C.mint:C.sub,'center')
  if(s.elapsed<2.11&&s.last){
    const ringing=!!s.bits||held
    if(ringing)glow(c,x0,198,28,'#53d6d0',.12)
    text(c,s.last,x0,199,9.88,ringing?C.mint:C.sub,'center',122,.63)
  }else text(c,pad?'试试同时按下两键':'按手柄任意键激活',x0,199,8.44,C.vellum,'center',119)
  const percent=(n:number)=>Math.round(100*Math.abs(n))+' %'
  text(c,'横移  '+percent(s.axis)+'     右杆  '+(held&(1<<29)?'上拨':held&(1<<30)?'横拨':percent(pad?.axes[2]||0)),x0,216,7,C.sub,'center',132)
}
export function checkScreen(ui:Stage){
  const {view:c,top:p,pad:input,settings:a}=ui
  const s=p.deviceTest!,pad=input.pad,probe=s.center
  screenBase(c,'cover',.905,.63)
  header(c,'手柄试调','CONTROLLER',pad?controllerProfile(pad.id,a.glyphs)+'   ·   '+(pad.mapping==='standard'?'标准映射':'自定义映射'):'等待连接')
  panel(c,281,44,182,190,C.edge,.82)
  if(!pad)c.globalAlpha=.52
  plate(ui);c.globalAlpha=1
  const px=296,w=152
  if(!pad){
    brush(c,'等待接入',px,64,12.86,C.gold)
    rule(c,px-2,78,w+4,C.edge)
    paragraph(c,'接好手柄，按一下任意键。\n\n若没有反应，请保持游戏窗口在最前面，或改用有线连接。',px,94,w,8.76,C.silver,13.81,7)
    paragraph(c,'浏览器可能限制手柄读取，请从本机地址打开游戏。',px,194,w,8.08,C.sub,12.31,3)
  }else{
    const label=pad.id.split('(')[0].trim()||'游戏手柄'
    text(c,label,px,60,9.38,C.gold,'left',w)
    rule(c,px-2,72,w+4,C.edge)
    text(c,'左杆死区',px,87,8.98,C.silver)
    text(c,Math.round(a.dead*100)+' %',px+w,87,11.41,C.gold,'right')
    fillMeter(c,px,98,w,3.11,(a.dead-.08)/.46,C.amber,C.vellum,C.sub)
    const desc=pad.axes.length<2?'当前设备没有左摇杆。':s.measuring?'松开左摇杆。测量期间请保持手柄静止。':s.ready?'回中偏差  '+Math.round(probe!.x*100)+' %     建议死区  '+Math.round(probe!.suggestion*100)+' %':s.status||probe?.failed&&'偏移过大，请松开左杆再试。'||'松开左摇杆，测试回中偏差。金线标示左右触发位置。'
    paragraph(c,desc,px,117,w,8.23,s.ready||s.applied?C.mint:C.silver,12.14,2)
    if(s.measuring){
      text(c,'正在测量',px,150,8.54,C.gold)
      fillMeter(c,px+44,148,107,3,probe!.progress,C.aqua,C.mint,C.slate)
    }else if(pad.axes.length>=2){
      const keep=s.ready&&input.device==='pad'?'长按应用建议':s.ready?'应用建议':'测量回中'
      keyText(c,'{ok}  '+keep,input,px,150,8.47,C.gold,'left',w)
      if(s.accept>0)fillMeter(c,px+91,149,60,2,s.accept,C.amber,C.vellum,C.sub)
      ui.hit(px-5,139,w+12,21,()=>s.measure(ui))
    }
    const rumble=support(pad)
    rule(c,px-1,165,w+2,C.edge)
    keyText(c,'{more}  试震',input,px,180,8.58,C.gold,'left',w)
    text(c,s.rumble||(!a.vibration?'震动已关闭':rumble==='dual'?'支持双马达':rumble==='pulse'?'支持单路震动':'未提供震动'),px+w,180,7.68,C.sub,'right',93)
    ui.hit(px-5,169,w+12,21,()=>s.rumbleTest(ui))
    keyText(c,'{map}  '+(s.center&&a.dead===s.original?'清除测量':'恢复进入时的死区'),input,px,209,8.29,C.silver,'left',w)
    ui.hit(px-5,197,w+12,26,()=>s.reset(ui))
  }
  if(s.level>0)fillMeter(c,391,242,71,2.07,s.level,C.amber,C.vellum,C.rim)
  ui.foot(input.device==='pad'?'长按 {back} 返回':'{back} 返回','亮点表示已经试过的按键')
}
