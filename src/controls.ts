import {sendPulse,stopPulse,type Impact} from './haptics.ts'
import {clamp, sign} from './math.ts'

export const Key = {
  left:1, right:2, up:4, down:8, jump:16, attack:32, dash:64, art:128,
  parry:256, heal:512, hook:1024, use:2048, menu:4096, map:8192,
  ok:16384, back:32768, prev:65536, next:131072, more:262144, full:524288, trace:1048576,swap:2097152,skill:4194304,
} as const
// Keep a jump plus a cut. During recoil the last exclusive action wins.
// In water jump becomes a rush. During the duet art changes the lead.
export function recoveryGroup(thread:boolean,swim:boolean,duo:boolean){
  const common=Key.attack|Key.dash|Key.heal|(duo?0:Key.art)
  return swim?common|Key.jump:common|Key.parry|Key.skill|(thread?Key.hook:0)
}
export type Action = keyof typeof Key
export const actions = Object.keys(Key) as Action[]
export interface Frame { held:number, press:number, release:number, axis:number, flick?:number }
// Keep the four compass bits captured on the button edge. A single
// integer is enough, even when a guard and a cut share a frozen frame.
// Neutral or newly released controls never create extra movement.
const guard=Key.parry|Key.dash|Key.hook
export function rememberAim(old:number,edge:number,bits:number,queued?:number){
  if(!(edge&(Key.attack|guard|Key.skill|Key.art)))return old
  const dir=bits&15
  const now=queued??(dir|(dir<<4)|(dir<<8)|(dir<<12))
  const mask=(edge&Key.attack?15:0)|(edge&guard?240:0)|(edge&Key.skill?3840:0)|(edge&Key.art?61440:0)
  return (old&~mask)|(now&mask)
}
export const aimOf=(f:Frame,group:'cut'|'guard'|'form'|'spell')=>
  f.flick===undefined?(f.held|f.press)&15:(f.flick>>(group==='cut'?0:group==='guard'?4:group==='form'?8:12))&15
export function turnTo(direction:number){
  const horizontal=direction&(Key.left|Key.right)
  return horizontal===Key.left?-1:horizontal===Key.right?1:0
}
export const empty:Frame = Object.freeze({held:0,press:0,release:0,axis:0})
export const tapped = (f:Frame,k:Action) => (f.press & Key[k]) !== 0
export const holding = (f:Frame,k:Action) => (f.held & Key[k]) !== 0
export const labels:Partial<Record<Action,string>> = {
  left:'左移',right:'右移',up:'向上',down:'下蹲',jump:'跳跃',attack:'挥剑',dash:'闪避',art:'奏术',parry:'格返',heal:'饮药',hook:'牵星',use:'互动',menu:'暂停',map:'地图',trace:'留影',swap:'换装',skill:'剑式'
}
// A field prompt must name the actual circle under the player's thumb.
export const finger:Partial<Record<Action,string>>={
  left:'←',right:'→',up:'↑',down:'↓',jump:'跃',attack:'剑',dash:'闪',art:'术',parry:'返',heal:'药',
  hook:'索',use:'查',menu:'停',map:'图',trace:'影',swap:'换',skill:'式'
}
export const binds = Object.keys(labels) as Action[]
export type Mapping = Partial<Record<Action,string>>
export interface ControlPrefs {
  keys: Mapping, buttons: Mapping, dead: number, vibration: boolean, softRumble:boolean,
  glyphs: 'auto'|'xbox'|'ps'|'switch', touch:'auto'|'on'|'off'
}
export const defaultControls = ():ControlPrefs => ({keys:{},buttons:{},dead:0.21,vibration:true,softRumble:false,glyphs:'auto',touch:'auto'})
export const keys:Record<Action,string[]> = {
  left:['KeyA','ArrowLeft'], right:['KeyD','ArrowRight'], up:['KeyW','ArrowUp'], down:['KeyS','ArrowDown'],
  jump:['Space','KeyK','KeyZ'], attack:['KeyJ','KeyX'], dash:['ShiftLeft','ShiftRight','KeyL','KeyC'],
  art:['KeyU','KeyV'], parry:['KeyI','KeyF'], heal:['KeyQ'], hook:['KeyO','KeyR'], use:['KeyE'],
  menu:['Escape','KeyP'], map:['Tab','KeyM'], ok:['Enter','Space','KeyJ','KeyZ','NumpadEnter'],
  back:['Escape','Backspace','KeyK','KeyX'], prev:['KeyQ','PageUp'], next:['KeyE','PageDown'], more:['KeyY','KeyU'],full:['F11'],trace:['KeyH','KeyT'],swap:['KeyG'],skill:['KeyB','KeyN']
}
// Standard mapping is positional. Face buttons remain in the same physical place across profiles.
export const padBindings:Record<Action,number[]> = {
  left:[14],right:[15],up:[12],down:[13],jump:[0],attack:[2],dash:[1,7],art:[3],parry:[5],
  heal:[4],hook:[6],use:[11],menu:[9],map:[8],ok:[0],back:[1],prev:[4],next:[5],more:[3],full:[],trace:[10],swap:[30],skill:[29]
}
export function keyName(code:string) {
  return (({ArrowLeft:'←',ArrowUp:'↑',ArrowRight:'→',ArrowDown:'↓',Escape:'Esc',Space:'空格',Backspace:'退格',ShiftLeft:'Shift',ShiftRight:'右 Shift',ControlLeft:'Ctrl',ControlRight:'右 Ctrl',AltLeft:'Alt',AltRight:'右 Alt'} as Record<string,string>)[code])||code.replace(/^Key|^Digit/,'')
}
const glyphs = {
  xbox:['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','↑','↓','←','→','Guide'],
  ps:['×','○','□','△','L1','R1','L2','R2','Share','Options','L3','R3','↑','↓','←','→','PS'],
  switch:['B','A','Y','X','L','R','ZL','ZR','−','+','LS','RS','↑','↓','←','→','Home']
}
export type Device='key'|'pad'|'touch'
export function layout(id:string, pref:ControlPrefs['glyphs']){
  if(pref!=='auto')return pref
  if(/joy-con|nintendo|057e|switch/i.test(id))return 'switch'
  if(/xbox|xinput|045e|microsoft/i.test(id))return 'xbox'
  return /dualshock|dualsense|playstation|054c|sony|wireless controller/i.test(id)?'ps':'xbox'
}
export function padName(id:string,pref:ControlPrefs['glyphs'],index:number){
  if(index===29)return '右杆上拨'
  if(index===30)return '右杆横拨'
  return glyphs[layout(id,pref)][index]||('按键 '+index)
}
export function shown(prefs:ControlPrefs,device:Device,id:string,action:Action){
  if (device==='touch') return labels[action]||({ok:'确定',back:'返回',prev:'上页',next:'下页',more:'选项',full:'全屏'} as Mapping)[action]||''
  if(device==='pad'){
    if (action==='use' && prefs.buttons.use===undefined) return padName(id,prefs.glyphs,Number(prefs.buttons.up??12))
    const n=Number(prefs.buttons[action]??padBindings[action][0])
    return padName(id,prefs.glyphs,n)
  }
  return keyName(prefs.keys[action]||keys[action][0])
}
export function rebind(p: ControlPrefs, act:Action, code:string, pad:boolean){
  const target=pad?p.buttons:p.keys
  const current=(a:Action)=>target[a]??String((pad?padBindings:keys)[a][0])
  const from=current(act)
  for (const other of binds) if (other!==act && current(other)===code) target[other]=from
  target[act]=code
}
export function bindings(p:ControlPrefs){
  let keyboard:Record<string,number> = {}, pad:number[]=[]
  for(const action of actions){
    const codes = p.keys[action]?[p.keys[action]!]:keys[action]
    const buttons = p.buttons[action]!==undefined?[+p.buttons[action]!]:padBindings[action]
    for (const code of codes) {
      if (!p.keys[action] && labels[action] && Object.values(p.keys).includes(code)) continue
      keyboard[code]=(keyboard[code]||0)|Key[action]
    }
    for (const button of buttons) {
      if (p.buttons[action]===undefined && labels[action] && Object.values(p.buttons).includes(String(button))) continue
      pad[button]=(pad[button]||0)|Key[action]
    }
  }
  return {keyboard,pad}
}
const menuPrefs=defaultControls()
const menuBindings=bindings(menuPrefs)
// Keep a dedicated menu layout even if a player moves Pause to a face button.
// Otherwise a custom jump / pause swap can make the options screen unreachable.
export function activeCodes(p:ControlPrefs,a:Action,pad:boolean){
  if(pad){
    if(p.buttons[a]!==undefined)return [Number(p.buttons[a])]
    const taken=Object.values(p.buttons)
    return padBindings[a].filter(b=>!taken.includes(String(b)))
  }
  if(p.keys[a])return [p.keys[a]!]
  const taken=Object.values(p.keys)
  return keys[a].filter(k=>!taken.includes(k))
}
export interface PadSample { id:string, index:number, axes:readonly number[], buttons:readonly {pressed:boolean,value:number}[] }
export function samplePad(pad:PadSample, table:number[], dead:number, last:number):{bits:number,axis:number,raw:number}{
  const x=pad.axes[0]||0, y=pad.axes[1]||0
  const d=clamp(dead,.08,.54)
  // Hysteresis keeps a drift-prone stick from oscillating at the threshold.
  let bits=0,raw=0
  for(let i=0;i<pad.buttons.length;i++){
    const b=pad.buttons[i]
    if (b && (b.pressed||b.value>.5)){ bits|=table[i]||0;raw|=1<<i }
  }
  // Latch a single gesture until the right stick recentres. An arc
  // back through the diagonal must not also spend the player's MP or
  // change their loadout. A central dead wedge allows imperfect aim.
  const rx=Math.abs(pad.axes[2]||0),ry=-(pad.axes[3]||0)
  if(Math.max(rx,Math.abs(ry))>.34){
    const n=last&table[29]?29:last&table[30]?30:
      ry>.74&&ry>rx*1.09?29:rx>.74&&rx>Math.abs(ry)*1.09?30:0
    if(n){bits|=table[n]||0;raw|=1<<n}
  }
  const horizontal = Math.abs(x) > (last&(Key.left|Key.right)? d*.75:d)
  const vertical = Math.abs(y)>Math.max(d, last&(Key.up|Key.down)?.45:.57)
  const dp = bits&(Key.left|Key.right)
  let axis = dp===Key.left?-1:dp===Key.right?1:0
  if (!dp && horizontal && Math.abs(x) > Math.abs(y)*.39) {
    axis = sign(x)*clamp(.36+.84*(Math.abs(x)-d)/(1-d),.36,1)
    bits|=x<0?Key.left:Key.right
  }
  if (vertical && !(bits&(Key.up|Key.down))) bits|=y<0?Key.up:Key.down
  return {bits, axis,raw}
}
export class Input {
  prefs:ControlPrefs
  device:Device='key'
  padID=''
  index=-1
  pad:Gamepad|null=null
  raw=0
  gameTable: ReturnType<typeof bindings>
  playing=false
  inactive=false
  get table(){return this.playing?this.gameTable:menuBindings}
  keysDown=new Set<string>()
  keyBits=0
  padBits=0
  touchBits=0
  held=0
  edges=0
  ends=0
  flick=0
  axis=0
  capture: null | {pad:boolean, done:(code:string|null)=>void}=null
  onDisconnect=()=>{}
  onWake=()=>{}
  onBlur=()=>{}
  onDevice=()=>{}
  constructor(prefs:ControlPrefs) {
    this.prefs=prefs;this.gameTable=bindings(prefs)
    window.addEventListener('keydown',e=>{
      if (e.metaKey||e.altKey||e.ctrlKey) return
      if (this.capture && !e.repeat) {
        e.preventDefault()
        if (e.code==='Escape') this.bound(null)
        else if (!this.capture.pad && e.code!=='F11') this.bound(e.code)
        return
      }
      if (!this.table.keyboard[e.code])return
      e.preventDefault()
      if (e.repeat)return
      this.mode('key'); this.keysDown.add(e.code); this.keyUpdate()
      this.onWake()
    },{capture:true})
    window.addEventListener('keyup',e=>{this.keysDown.delete(e.code);this.keyUpdate()},{capture:true})
    const blur=()=>{this.inactive=true;this.silence();this.reset();this.onBlur()}
    const focus=()=>{if(!document.hidden)this.inactive=false}
    window.addEventListener('focus',focus)
    window.addEventListener('blur',blur)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();else focus()})
    window.addEventListener('gamepaddisconnected',e=>{if(this.index===e.gamepad.index)this.unplug()})
    window.addEventListener('pointerdown',()=>this.onWake(),{passive:true})
  }
  mode(d:Device){if(d!==this.device){this.device=d; this.onDevice()}}
  name(a:Action,context:'auto'|'menu'|'field'='auto'){
    if(this.device==='touch'&&(context==='field'||context==='auto'&&this.playing)&&finger[a])return finger[a]!
    if(context==='menu'||context==='auto'&&!this.playing&&(a==='menu'||a==='map'||a==='up'||a==='down'||a==='left'||a==='right')){
      menuPrefs.glyphs=this.prefs.glyphs
      return shown(menuPrefs,this.device,this.padID,a)
    }
    return shown(this.prefs,this.device,this.padID,a)
  }
  context(playing:boolean){
    if(this.playing===playing)return
    this.playing=playing
    this.padBits=this.axis=0
    if(this.pad){
      const sample=samplePad(this.pad,this.table.pad,this.prefs.dead,0)
      this.padBits=sample.bits;this.axis=sample.axis
    }
    this.keyUpdate()
    this.flush()
  }
  keyUpdate(){
    let bits=0
    for(const k of this.keysDown)bits|=this.table.keyboard[k]||0
    this.keyBits=bits; this.collect()
  }
  touch(bits:number){if(bits)this.mode('touch');this.touchBits=bits;this.collect()}
  collect(){
    const n=this.touchBits|this.keyBits|this.padBits
    const edge=n&~this.held
    if(edge)this.flick=rememberAim(this.flick,edge,n)
    this.edges|=edge;this.ends|=this.held&~n;this.held=n
  }
  reload(){
    this.gameTable=bindings(this.prefs)
    this.keyUpdate()
  }
  reset(){
    this.keysDown.clear();this.keyBits=this.padBits=this.touchBits=this.held=this.axis=0
    this.flush()
  }
  flush(){this.edges=this.ends=this.flick=0}
  bound(code:string|null){
    const c=this.capture;this.capture=null
    c?.done(code);this.reload();this.flush()
  }
  unplug(){
    this.silence()
    const playing=this.device==='pad'
    this.index=-1;this.pad=null;this.raw=this.padBits=this.axis=0;this.padID='';this.collect();this.flush()
    if(playing){this.mode('key');this.onDisconnect()}
  }
  poll(){
    if(this.inactive)return
    let pads:(Gamepad|null)[]
    try {pads=navigator.getGamepads?.()??[]}catch{return}
    if (this.index>=0 && !pads[this.index]?.connected) this.unplug()
    let pick=this.index>=0?pads[this.index]:null
    for(const p of pads) {
      if (!p || !p.connected) continue
      if (!pick || (p.index!==this.index && p.buttons.some(b=>b.pressed))) pick=p
    }
    if (!pick) return
    this.index=pick.index;this.pad=pick;this.padID=pick.id
    const {bits,axis,raw}=samplePad(pick,this.table.pad,this.prefs.dead,this.padBits)
    const edge=raw&~this.raw
    this.raw=raw
    if (this.capture?.pad && edge){
      this.bound(String(31-Math.clz32(edge&-edge)))
      this.padBits=samplePad(pick,this.table.pad,this.prefs.dead,this.padBits).bits
      this.collect();this.flush();return
    }
    if ((bits&~this.padBits)||edge) {this.mode('pad'); this.onWake()}
    this.padBits=bits;this.axis=axis;this.collect()
  }
  frame():Frame{
    const keys=this.keyBits|this.touchBits
    const axis=keys&(Key.left|Key.right)? +!!(keys&Key.right)- +!!(keys&Key.left) : this.axis
    const f={held:this.held,press:this.edges,release:this.ends,axis,flick:this.flick};this.flush();return f
  }
  silence(){if(this.device==='pad')stopPulse(this.pad)}
  rumble(strength:number,ms:number,impact:Impact='general'){
    if(this.inactive||this.device!=='pad'||!this.prefs.vibration||!this.pad)return
    void sendPulse(this.pad,{strength,ms,impact},this.prefs.softRumble)
  }
}
