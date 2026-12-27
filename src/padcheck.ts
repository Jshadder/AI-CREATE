import type {Stage} from './ui.ts'
import {Key,binds,labels,samplePad,padName,layout,tapped,type Frame,type PadSample} from './controls.ts'
import {clamp,sat} from './math.ts'

// The game enters a horizontal action at the configured threshold, and
// releases it at 75% of that value. A resting stick needs to clear both.
// The right stick is a flick, with an independent 0.74 / 0.34 hysteresis.
const settle=.47,windowLength=1.44,hold=.56
export class Center {
  time=0
  x=0;y=0
  samples=0
  get progress(){return sat((this.time-settle)/windowLength)}
  get finished(){return this.progress>=1}
  get failed(){return this.samples<12||this.x>.376||this.y>.41}
  get suggestion(){return clamp(Math.ceil((this.x+.024)/.75*100)/100,.12,.54)}
  frame(pad:PadSample,dt:number){
    if(this.finished)return
    this.time+=clamp(dt,0,.091)
    if(this.time<settle)return
    this.x=Math.max(this.x,Math.abs(pad.axes[0]||0))
    this.y=Math.max(this.y,Math.abs(pad.axes[1]||0))
    this.samples++
  }
}
export class PadCheck {
  center?:Center
  original:number
  id=''
  bits=0
  axis=0
  tested=0
  last=''
  elapsed=0
  apply=0
  exit=0
  rumble=''
  status=''
  applied=false
  constructor(dead:number){this.original=dead}
  get measuring(){return !!this.center&&!this.center.finished}
  get ready(){return this.center?.finished&&!this.center.failed&&!this.applied}
  get missing(){return !this.id}
  get level(){return sat(this.exit/hold)}
  get accept(){return sat(this.apply/hold)}
  clear(){
    this.center=undefined
    this.status=''
    this.applied=false
  }
  rumbleTest(ui:Stage){
    const h=ui.pad.pad?.vibrationActuator
    if(!ui.settings.vibration){this.rumble='设置中已关闭震动';return}
    if(!h||!h.playEffect){this.rumble='设备未提供震动';return}
    const id=this.id
    this.rumble='已请求短震动'
    try{
      h.playEffect('dual-rumble',{duration:175,weakMagnitude:.68,strongMagnitude:.41,startDelay:0})
        .then(result=>{if(this.id===id)this.rumble=result==='complete'?'震动指令已完成':'震动已中止'})
        .catch(()=>{if(this.id===id)this.rumble='设备未能执行震动'})
    }catch{this.rumble='设备未能执行震动'}
  }
  save(ui:Stage,n:number){
    ui.settings.dead=n
    ui.changePrefs()
    ui.click('accept')
    this.status='已设为 '+Math.round(n*100)+' %'
    this.applied=true
    this.bits=0
  }
  measure(ui:Stage){
    if(!ui.pad.pad||ui.pad.pad.axes.length<2||this.measuring)return
    if(this.ready){this.save(ui,this.center!.suggestion);return}
    this.clear()
    this.center=new Center()
    ui.click('cursor')
  }
  reset(ui:Stage){
    this.clear()
    if(ui.settings.dead!==this.original)this.save(ui,this.original)
    else ui.click('cancel')
  }
  step(ui:Stage,f:Frame,dt:number){
    const input=ui.pad,pad=input.pad
    const id=pad?pad.index+' '+pad.id:''
    if(this.id!==id||input.inactive){
      this.clear();this.id=id;this.exit=this.apply=0;this.tested=0;this.bits=0
      this.last=this.rumble='';this.axis=0
    }
    const kb=input.keysDown
    if(tapped(f,'back')&&input.device!=='pad'||kb.has('Escape')||kb.has('Backspace')){ui.back();return}
    if(!pad||input.inactive)return
    const raw=input.raw
    const reading=samplePad(pad,input.gameTable.pad,ui.settings.dead,this.bits)
    this.bits=reading.bits;this.axis=reading.axis
    this.tested|=raw
    this.elapsed+=dt
    if(this.bits||raw){
      const parts=binds.filter(a=>!!(this.bits&Key[a])).map(a=>labels[a])
      this.last=parts.length?parts.join('  ·  '):padName(pad.id,input.prefs.glyphs,31-Math.clz32(raw))
      this.elapsed=0
    }
    this.exit=raw&2?this.exit+dt:0
    if(this.exit>=hold){ui.back();return}
    if(this.measuring)this.center!.frame(pad,dt)
    if(!(raw&1))this.apply=0
    else if(this.apply>=0&&this.ready)this.apply+=dt
    if(this.apply>=hold||kb.has('Enter')&&tapped(f,'ok')||!this.ready&&tapped(f,'ok')&&!!(raw&1)){
      this.apply=-1
      this.measure(ui)
    }
    if(tapped(f,'more'))this.rumbleTest(ui)
    if(tapped(f,'map'))this.reset(ui)
  }
}
export const controllerProfile=(id:string,glyphs:Stage['settings']['glyphs'])=>({ps:'PlayStation',xbox:'Xbox',switch:'Switch'})[layout(id,glyphs)]
export function checkDevice(ui:Stage){
  ui.push('padcheck',{deviceTest:new PadCheck(ui.settings.dead)})
}

