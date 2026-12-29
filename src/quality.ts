import type {Settings} from './model.ts'
import {clamp} from './math.ts'

type Display=Pick<Settings,'light'|'quality'>
// Rendering is budgeted separately from simulation. Observe presentation
// intervals too: browsers can defer the entire raster until after draw().
// Do not interpret an evenly paced 30 Hz display as variable frame loss.
export class SceneQuality {
  level=3
  private soft=false
  private seconds=0
  private frames=0
  private busy=0
  private late=0
  private stalled=0
  private squares=0
  private steady=0
  private cool=0
  private selection=''
  density(settings:Display,ink:number){
    const key=settings.quality+(settings.light?'!':'')+ink
    if(key!==this.selection){
      this.selection=key;this.reset()
    }
    if(settings.light)return 1
    if(settings.quality==='high')return 3
    if(settings.quality==='smooth')return 2
    return Math.min(this.level,clamp(ink,2,3))
  }
  // In battle reduce the foreground only if lowering the background alone
  // failed. Pausing and opening a book always uses the native text density.
  foreground(p:Display,ink:number,active:boolean){
    if(!active)return ink
    if(p.light||p.quality==='smooth')return 2
    if(p.quality==='high')return ink
    if(this.soft)return 2
    return this.level<3?Math.min(ink,3):ink
  }
  private clear(){
    this.seconds=this.frames=this.busy=this.late=this.stalled=this.squares=0
  }
  reset(){
    this.level=3;this.soft=false;this.cool=this.steady=0
    this.clear()
  }
  measure(dt:number,spentMs:number,active:boolean,ink:number){
    if(!active||dt<=0||dt>=.25){
      this.clear()
      return
    }
    // A couple of long rasters used to reset the entire window and make
    // quality stick at 3x on a machine losing every other refresh.
    dt=Math.min(dt,.067)
    if(this.cool>0){this.cool-=dt;return}
    this.frames++;this.seconds+=dt;this.squares+=dt*dt
    if(dt>.0207)this.late++
    if(dt>.037)this.stalled++
    if(spentMs>10.7)this.busy++
    if(this.seconds<1.36||this.frames<28)return
    const n=this.frames,mean=this.seconds/n
    const cap=Math.min(3,ink)
    const jitter=this.squares/n-mean*mean
    const mixed=jitter>.000027&&(this.late/n<.95||this.stalled/n>.14)
    const overload=this.busy/n>.25||mixed
    // Periodic three-to-five frame freezes can cost more input latency
    // than a large number of isolated dropped refreshes.
    const freezes=this.stalled/n>.112&&mean>.0238&&mixed
    if(freezes||(this.late/n>.248&&mean>.021&&overload)){
      if(this.level>2&&cap>2){
        this.level=2;this.cool=.823
      }else if(!this.soft&&ink>2&&(mean>.0232||this.stalled/n>.09)){
        this.soft=true;this.cool=2.79
      }else if(this.level>1&&mean>.032&&this.busy/n>.52){
        this.level=1;this.cool=5
      }
      this.steady=0
    }else if(this.late/n<.025&&this.busy/n<.1&&mean<.0179){
      this.steady+=this.seconds
      if(this.steady>=(this.soft?8:10)&&(this.soft||this.level<cap)){
        if(this.level===1)this.level=2
        else if(this.soft)this.soft=false
        else this.level++
        this.steady=0;this.cool=3.81
      }
    }else this.steady=0
    this.clear()
  }
}
