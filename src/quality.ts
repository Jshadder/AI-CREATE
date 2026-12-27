import type {Settings} from './model.ts'
import {clamp} from './math.ts'

// Only the architecture changes resolution. Input, movement, text, actors
// and attack warnings keep their own clocks and scale. A locked 30 Hz display
// with headroom should not be mistaken for an overloaded 60 Hz device.
export class SceneQuality {
  level=3
  seconds=0
  frames=0
  busy=0
  late=0
  steady=0
  cool=0
  private selection=''
  density(settings:Pick<Settings,'light'|'quality'>,ink:number){
    const key=settings.quality+(settings.light?'!':'')+ink
    if(key!==this.selection){
      this.selection=key;this.reset()
    }
    if(settings.light)return 1
    if(settings.quality==='high')return 3
    if(settings.quality==='smooth')return 2
    return Math.min(this.level,clamp(ink,2,3))
  }
  private clear(){
    this.seconds=this.frames=this.busy=this.late=0
  }
  reset(){
    this.level=3;this.cool=this.steady=0
    this.clear()
  }
  measure(dt:number,spentMs:number,active:boolean,ink:number){
    if(!active||dt<=0||dt>=.095){
      this.clear()
      return
    }
    if(this.cool>0){this.cool-=dt;return}
    this.frames++;this.seconds+=dt
    if(dt>.0207)this.late++
    if(spentMs>10.7)this.busy++
    if(this.seconds<2.32||this.frames<30)return
    const mean=this.seconds/this.frames
    const cap=Math.min(3,ink)
    if(this.late/this.frames>.31&&mean>.022&&this.busy/this.frames>.25){
      const next=this.level>=3&&cap>=3?2:mean>.032&&this.busy>this.frames*.52?1:this.level
      if(next<this.level){
        this.level=next
        this.cool=4.6
      }
      this.steady=0
    }else if(this.late/this.frames<.025&&this.busy/this.frames<.1&&mean<.0179){
      this.steady+=this.seconds
      if(this.steady>=16&&this.level<cap){
        this.level++
        this.steady=0
        this.cool=4.6
      }
    }else this.steady=0
    this.clear()
  }
}
