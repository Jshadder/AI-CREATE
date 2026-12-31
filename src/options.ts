import type { Stage } from './ui.ts'
import {checkDevice} from './padcheck.ts'
import {glint} from './bookwork.ts'
import { C,text,rule,key,keyText,keyWidth,promptText,panel,header,footer,screenBase,caps,corner,pointer,current,paragraph,wrap,chip,embers,fillMeter } from './letter.ts'
import { R,rect,stroke,ln,diamond,ring,star,glow,polygon,clipRect,gradient,backdrop,icon,darken } from './draw.ts'
import { W,H,mod,clamp,sat,ease,rnd } from './math.ts'
import { labels,binds,layout,shown,keyName,rebind,keys,padBindings,activeCodes,padName } from './controls.ts'
import type { Action } from './controls.ts'
import { defaults } from './save.ts'
import type {Settings} from './model.ts'

export function tabs(ui:Stage,labels:string[],x=17,y=44,w=446,h=19){
  const c=ui.view,p=ui.top,unit=w/labels.length
  const n=labels.length,mid=y+h*.5
  ui.tabs(n)
  rect(c,x,y,w,h,gradient(c,x,y,x,y+h,'#081124ab','#0c152ae6','#0911269c'))
  for(let i=0;i<n;i++){
    const xx=x+i*unit,selected=i===p.tab,cx=xx+unit*.5
    if(selected){
      const grad=gradient(c,xx,y,xx+unit,y,'#47182c2a','#682941f7','#9c3746','#60203bfa','#41172c2b')
      rect(c,xx,y,unit,h,grad)
      rect(c,xx,y,unit,h,gradient(c,xx,y,xx,y+h,'#ffdb9833','#d46c6212','#22051a5b'))
      rule(c,xx-1,y,unit+2,C.gold);rule(c,xx-1,y+h,unit+2,C.rim)
      const v=Math.min(unit*.41,labels[i].length*5.04+15.7)
      for(const d of [-1,1]){
        diamond(c,cx+d*v,mid,2.11,'#e9b271','#472631',.73,1.2)
        diamond(c,cx+d*(v+5),mid,.86,C.gold)
      }
      if(!ui.settings.light)glint(c,xx+4,y,unit-8,ui.t)
    }
    caps(c,labels[i],cx,mid+.13,selected?9.99:9.13,selected?C.vellum:C.sub,'center',1.1,unit-25,'body',.65)
    ui.hit(xx,y-.62,unit,h+1.24,()=>{if(i!==p.tab)ui.onTab?.(i-p.tab)})
    if(i!==0){
      ln(c,xx,y+2,xx,y+h-2,'#96745ba7',.42)
      diamond(c,xx,mid,1.19,C.edge,C.ink,.4,1.36)
    }
  }
  for(const d of [0,w])diamond(c,x+d,mid,1.94,C.night,C.rim,.47,1.91)
}
export function scroll(c:Stage['view'],x:number,y:number,h:number,n:number,start:number,visible:number){
  if(n<=visible)return
  const r=visible/n*h
  const dy=start/(n-visible)*(h-r)
  ln(c,x,y,x,y+h,'#66728583',1.02);ln(c,x,y+dy,x,y+dy+r,C.rim,1.25)
  diamond(c,x,y+dy,1,C.gold)
}
type Field=keyof Settings
interface Row {name:string;hint:string;label:string;adjust:(n:number)=>void;bar?:number;sub?:boolean}
export function options(ui:Stage){
  const {view:c,top:p,settings:a,pad:input}=ui
  screenBase(c,ui.game?.room.zone||'cover',.86,.77)
  const status=input.pad?'手柄已连接':'键盘 / 鼠标'
  header(c,'系统设置','PREFERENCES',status)
  tabs(ui,['操作','画面','声音','辅助'])
  const rows:Row[]=[]
  const toggle=(name:string,k:Field,desc:string)=>{
    rows.push({name,hint:desc,label:a[k]?'开':'关',adjust:()=>{Object.assign(a,{[k]:!a[k]})}})
  }
  function bar(name:string,k:Field,desc:string,from=0,to=1,delta=.05) {
    const v=a[k] as number
    rows.push({name,hint:desc,label:R(v*100)+' %',bar:(v-from)/(to-from),adjust:(step:number)=>{
      Object.assign(a,{[k]:clamp(R((v+step*delta)*100)/100,from,to)})
    }})
  }
  function item(name:string,label:string,hint:string,act:()=>void){
    rows.push({name,label,hint,adjust:act,sub:true})
  }
  function cycle(name:string,k:Field,hint:string,choices:Record<string,string>){
    const keys=Object.keys(choices),at=keys.indexOf(String(a[k]))
    rows.push({name,label:choices[keys[at]],hint,adjust:n=>{
      Object.assign(a,{[k]:keys[mod(at+n,keys.length)]})
    }})
  }
  if(!p.tab){
    item('按键设置','查看与更改','更改键盘、手柄的战斗和移动按键。菜单确认与返回保持默认。',()=>{
      ui.push('bind',{tab:input.device==='pad'?1:0})
    })
    item('手柄试调','按键与回中','试按组合键，检查扳机与摇杆。松开左杆可以测出适合这只手柄的死区。',()=>checkDevice(ui))
    cycle('手柄图标','glyphs','自动识别设备。这里改变提示上的图标，按键仍按物理位置映射。',{auto:'自动',xbox:'Xbox',ps:'PlayStation',switch:'Switch'})
    bar('摇杆死区','dead','轻推摇杆无反应的范围。出现方向漂移时可调高。图中实时显示左右摇杆。',.08,.54,.02)
    rows.push({name:'手柄震动',label:!a.vibration?'关':a.softRumble?'轻柔':'标准',hint:'轻剑和格返偏向短促的振动，受击和重落地更沉。轻柔会减弱两侧马达。',adjust:d=>{
      const i=mod((a.vibration?a.softRumble?1:2:0)+d,3)
      a.vibration=i!==0;a.softRumble=i===1
      if(!i)input.silence()
    }})
    toggle('按住连斩','auto','按住挥剑即可连击。关闭后可以逐次输入，在剑尖闪光时衔接强化斩。')
    toggle('奏术辅助瞄准','aim','未主动指定方向时，向附近目标微调逐浪的发射角度。')
    cycle('触屏按键','touch','触屏设备会自动显示方向和动作区。建议横屏游玩。',{auto:'自动',on:'总是显示',off:'关闭'})
    toggle('失焦暂停','pauseBlur','切换窗口时暂停，手柄断开会自动暂停。')
  }
  if(p.tab===1){
    item('全屏',document.fullscreenElement?'退出全屏':'进入全屏','切换全屏。也可以直接按 F11。',()=>ui.fullScreen())
    cycle('画面缩放','scale','保持比例以完整显示场景。整数倍让像素边缘更清晰。',{fit:'保持比例',pixel:'整数倍',fill:'铺满窗口'})
    cycle('场景精度','quality','自动模式遇到持续掉帧会先调低远景，再降低战斗画面精度。精绘保留三倍场景，流畅固定两倍。',{auto:'自动',high:'精绘',smooth:'流畅'})
    bar('远景明度','brightness','改变远景亮度，帮助区分角色、平台和建筑。',.7,1.35)
    bar('镜头震动','shake','调整受击、踏地、重剑与首领招式带来的镜头晃动。',0,1,.1)
    bar('打击闪光','flash','调低打击和传送时的闪光。各类攻击提示会保留。',0,1,.1)
    bar('环境粒子','particles','减少飘雪、花瓣、尘土和火花。性能不稳定时可调低。',0,1,.1)
    toggle('轻量绘制','light','远景一倍，角色两倍，减少灯火和飘尘。保留出招提示和全部动作。')
    toggle('帧率显示','fps','左下角显示帧率、每帧耗时、场景和前景的绘制倍率。')
  }
  if(p.tab===2){
    bar('主音量','vol','调整所有声音。')
    bar('音乐','music','调整探索、交战和叙事配乐的音量。')
    bar('效果音','fx','调整剑击、脚步、音叉与菜单反馈等效果音。')
    bar('环境声','ambience','调整港口浪声、塔楼机芯、洞穴滴水、风声和室内回声。')
    item('音乐室','聆听曲目','选择一首原创曲目，试听或单曲循环。',()=>ui.push('music'))
  }
  if(p.tab===3){
    toggle('操作提示','hint','显示地点教学和守门人招式提示。')
    toggle('航路指引','guide','在暂停页及潮汐图上指出建议的下一步。')
    const chart=a.minimap?a.soundings?0:1:2
    rows.push({name:'小地图',label:['地形','邻室','关'][chart],
      hint:'地形显示脚下的平台和出口。邻室显示走过的房间。两种视图都能打开潮汐图。',adjust:n=>{
        const next=mod(chart+n,3)
        a.minimap=next!==2
        a.soundings=next===0
      }})
    toggle('伤害数字','damage','显示对敌人造成的伤害。')
    toggle('敌人血量','bar','在受伤的普通敌人上方显示剩余生命。')
    bar('阅读速度','texts','调整对话与剧情文字的显示速度。调至 300% 后立即全部显示。',.5,3,.25)
    bar('游戏速度','slow','降低游戏内时间的流速，为反应留出更多时间。音乐和菜单仍保持原速。',.6,1,.05)
    item('重置设置','恢复默认','将画面、音量与按键偏好全部恢复为初始状态。进度不受影响。',()=>{
      ui.confirm('恢复默认设置？','自定义按键也会恢复默认。',()=>{Object.assign(a,defaults());input.reload();ui.changePrefs();ui.onResize()})
    })
  }
  panel(c,16,72,259,164,C.edge,.81)
  panel(c,286,72,178,164,C.edge,.72)
  const change=(d:number)=>{
    const row=rows[p.index]
    if(!row)return
    row.adjust(d)
    ui.changePrefs()
    if(p.tab===0&&p.index===4&&a.vibration)input.rumble(.61,110)
    ui.onResize()
    if(!row.sub)ui.click('cursor')
  }
  ui.list(rows.length,()=>change(1))
  ui.onX=d=>{if(rows[p.index]?.sub)ui.onTab?.(d);else change(d)}
  for(let i=0;i<rows.length;i++){
    const gap=rows.length>8?16.95:18.9
    const y=87+i*gap,h=p.index===i,r=rows[i]
    if(h)current(c,23,y-gap*.47,245,gap*.94,ui.t)
    text(c,r.name,31,y,8.87,h?C.white:C.silver,'left',108)
    if(r.bar!==undefined)fillMeter(c,138,y-1.48,65,3,r.bar,C.rim,C.gold,'#806538')
    text(c,r.label,251,y,8.12,h?C.gold:C.silver,'right',102)
    ui.row(i,24,y-gap*.496,244,gap*.992)
    if(!r.sub){
      pointer(c,119,y,-1,h?C.gold:C.dusk,.5);pointer(c,263,y,1,h?C.gold:C.dusk,.5)
      ui.hit(108,y-gap*.5,29,gap,()=>change(-1),i)
      ui.hit(251,y-gap*.5,18,gap,()=>change(1),i)
    }
  }
  const row=rows[p.index]
  text(c,row.name,301,90,10.83,C.gold)
  rule(c,296,103,152,C.edge)
  paragraph(c,row.hint,301,118,146,8.7,C.silver,13.11,5)
  if(p.tab===0&&input.pad){
    text(c,input.padID.split('(')[0].trim(),375,170,7.36,C.mint,'center',148)
    for(let i=0;i<2;i++){
      const x=339+i*72,y=201
      const v=input.pad.axes[i*2]||0,u=input.pad.axes[i*2+1]||0
      ring(c,x,y,16,'#73899d',.64)
      ring(c,x,y,16*a.dead,C.rim,.71)
      ln(c,x-16,y,x+16,y,C.slate,.33)
      ln(c,x,y-16,x,y+16,C.slate,.33)
      diamond(c,x+v*16,y+u*16,2.18,C.gold)
      text(c,i?'R':'L',x-22,y,7.34,C.sub,'center')
    }
  }else if(p.tab===1){
    backdrop(c,ui.game?.room.zone||'quay',299,168,151,56)
    rect(c,299,168,151,56,'rgba(5,8,28,'+clamp(.19+(1-a.brightness)*.57,.01,.62)+')')
  }else{
    const s=p.tab===2?'音乐室可单独播放全部配乐。':p.tab===0?'手柄接入后，按下任意键激活。':'进度自动保留，设置可随时再改。'
    paragraph(c,s,301,200,144,7.88,C.sub,11.18)
  }
  ui.foot('{left} {right} 调整   {ok} 选择   {back} 返回','{prev} {next} 切换分类')
}
export function controls(ui:Stage){
  const {view:c,top:p,settings:prefs,pad:input}=ui
  screenBase(c,'cover',.87)
  header(c,'按键设置','CONTROLS',input.pad?'手柄已连接':'未检测到手柄')
  tabs(ui,['键盘','手柄'])
  const choices=[...binds,'reset'] as (Action|'reset')[]
  const n=Math.ceil(choices.length/2),spacing=137/n
  const reset=()=>{
    if(p.tab===1)prefs.buttons={};else prefs.keys={}
    input.reload();ui.changePrefs()
    ui.say('已恢复这组按键的默认设置。')
  }
  ui.list(choices.length,()=>{
    const a=choices[p.index]
    if(a==='reset'){reset();return}
    p.age=0
    const pad=p.tab===1
    input.capture={pad,done:code=>{
      if(code!==null){
        rebind(prefs,a,code,pad)
        ui.changePrefs()
        ui.click('accept');ui.say('已更改「'+labels[a]+'」。',1.36)
      }
      ui.changed=true
    }}
  })
  ui.onMore=reset
  ui.onX=ui.onTab
  ui.onY=d=>{ui.select(mod(p.index+d,choices.length))}
  for(let j=0;j<2;j++){
    const x=16+j*228
    panel(c,x,73,218,151,C.edge,.78)
    for(let k=0;k<n;k++){
      const i=n*j+k
      if(i>=choices.length)break
      const h=i===p.index,y=80+(k+.5)*spacing,a=choices[i]
      if(h)current(c,x+6,y-spacing*.46,206,spacing*.92,ui.t)
      text(c,a==='reset'?'恢复默认按键':labels[a]||a,x+15,y,8.66,h?C.white:C.silver)
      if(a!=='reset'){
        const codes=activeCodes(prefs,a,!!p.tab).slice(0,3).map(k=>typeof k==='number'?padName(input.padID,prefs.glyphs,k):keyName(k))
        if(p.tab&&a==='use'&&prefs.buttons.use===undefined)codes.unshift(shown(prefs,'pad',input.padID,'up'))
        let z=x+202
        for(const code of [...codes].reverse()){
          const mark=p.tab?layout(input.padID,prefs.glyphs):'key'
          z-=keyWidth(c,code,7.21,mark)
          key(c,code,z,y,7.21,C.vellum,mark)
          z-=4
        }
      }
      ui.row(i,x+6,y-spacing*.49,206,spacing*.98)
    }
  }
  text(c,'菜单用方向键选择，Enter 或下方按键确认，Esc 或右侧按键返回。',240,233,7.41,C.sub,'center',428)
  ui.onMap=()=>checkDevice(ui)
  ui.foot('{map} 手柄试调    {more} 重置    {ok} 更改    {back} 返回','{prev} {next} 键盘 / 手柄')
  if(input.capture){
    darken(c,0,0,W,H,.71)
    panel(c,119,98,242,74,C.rim,.99)
    text(c,input.capture.pad?'按下新的手柄按键':'按下新的键盘按键',240,119,11.4,C.vellum,'center')
    text(c,'「'+labels[choices[p.index] as Action]+'」',240,139,9.6,C.mint,'center')
    text(c,'Esc 取消   ·   '+Math.max(0,Math.ceil(9-p.age))+' 秒',240,158,7.67,C.sub,'center')
    if(p.age>=9)input.bound(null)
  }
}

