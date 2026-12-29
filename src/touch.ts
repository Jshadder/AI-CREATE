import type {Stage} from './ui.ts'
import {C,text} from './letter.ts'
import {clamp} from './math.ts'
import {Key,finger} from './controls.ts'
import type {Action} from './controls.ts'
import {dot,ring,ln,diamond,polygon,gradient} from './draw.ts'
interface Button {key:Action;x:number;y:number;r:number}
const buttons:Button[]=[
  {key:'jump',x:450,y:216,r:18},
  {key:'attack',x:405,y:237,r:20},
  {key:'dash',x:361,y:234,r:14},
  {key:'art',x:410,y:190,r:14},
  {key:'parry',x:451,y:168,r:13},
  {key:'heal',x:368,y:197,r:12},
  {key:'trace',x:330,y:196,r:12},
  {key:'hook',x:326,y:231,r:13},
  {key:'use',x:451,y:127,r:12},
  {key:'skill',x:373,y:150,r:13},
  {key:'swap',x:411,y:148,r:11},
  {key:'menu',x:454,y:58,r:10},
  {key:'map',x:422,y:58,r:10}
]
export class Touchpad {
  stage:Stage
  touches=new Map<number,{bits:number;joy:boolean}>()
  stick={x:51,y:212,dx:0,dy:0}
  constructor(ui:Stage){
    this.stage=ui
    ui.onTouch=(id,x,y,down,start)=>this.pointer(id,x,y,down,start)
  }
  clear(){
    if(!this.touches.size)return
    this.touches.clear();this.reset()
  }
  reset(){
    this.stick={x:51,y:212,dx:0,dy:0}
    this.stage.pad.touch(0)
  }
  visible({key}:Button){
    const ui=this.stage,drill=ui.top.reverse||ui.top.brass||ui.top.reeds||ui.top.rehearsal||ui.top.etude||ui.top.watch,s=drill?.g.s??ui.s
    if(!drill&&ui.g?.duo){
      if(key==='trace'||key==='hook')return false
      if(ui.g.duo.top)return ['map','menu','jump','attack','art','dash'].includes(key)
    }
    if(ui.top.brass&&(key==='hook'||key==='trace'))return false
    if(ui.top.reverse||ui.top.reeds)return key==='map'||key==='menu'||key==='parry'||key==='attack'||key==='dash'||key==='jump'
    if(ui.top.watch){
      if(ui.top.watch.book)return false
      if(key==='use')return ui.top.watch.place==='reply'
      if(key==='art')return !ui.top.watch.frozen
    }
    if(key==='skill')return !ui.top.watch&&!ui.top.etude&&!(drill?.g.p??ui.g.p).swim
    if(key==='swap')return s.reserve.length>0
    if(key==='trace')return !!s.flags.trace
    if(key==='hook')return !!s.flags.thread
    if(key==='use')return !drill&&!!ui.g.focus
    return true
  }
  pointer(id:number,x:number,y:number,down:boolean,start:boolean){
    const ui=this.stage
    let item=this.touches.get(id)
    if(ui.top.watch?.book||ui.top.reverse?.story){this.clear();return false}
    if(!down){
      if(!item)return false
      if(item.joy){this.stick.dx=this.stick.dy=0}
      this.touches.delete(id)
    }else{
      if(!item){
        if(!start||!ui.inField)return false
        if(x<163&&y>106){
          item={bits:0,joy:true}
          this.stick.x=clamp(x,34,113);this.stick.y=clamp(y,164,233)
        }else item={bits:0,joy:false}
      }
      if(item.joy){
        const a=this.stick
        const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy)
        const limit=Math.min(1,20/Math.max(1,d))
        a.dx=dx*limit;a.dy=dy*limit
        const h=dx<-5?Key.left:dx>5?Key.right:0
        const v=dy<-9?Key.up:dy>10?Key.down:0
        item.bits=h|v
      }else{
        const hit=buttons.find(b=>Math.hypot(x-b.x,y-b.y)<b.r+4&&this.visible(b))
        if(!hit&&start)return false
        item.bits=hit?Key[hit.key]:0
      }
      this.touches.set(id,item)
    }
    let bits=0
    for(const v of this.touches.values())bits|=v.bits
    ui.pad.touch(bits)
    if(!this.touches.size)this.reset()
    return true
  }
  paint(){
    const ui=this.stage,c=ui.view,a=this.stick
    if(!ui.mobile||ui.pad.device==='pad'||ui.top.watch?.book||ui.top.reverse?.story)return
    c.save()
    for(const b of buttons){
      const etude=ui.top.etude||ui.top.brass,study=ui.top.rehearsal||etude
      if(!this.visible(b))continue
      const h=ui.pad.touchBits&Key[b.key]
      const label=finger[b.key]!
      const lesson=ui.top.reeds
      const expected=!!lesson&&lesson.state==='ready'&&['parry','dash','attack'][lesson.round]===b.key
      const due=expected&&lesson!.wait<.45
      const active=expected||h
      const col=active?C.gold:b.key==='parry'?'#ffdd93':b.key==='dash'?'#ffae9a':b.key==='heal'?'#98eab7':b.key==='skill'?'#ffe8af':b.key==='art'?'#89ddff':C.silver
      const {x,y,r}=b
      c.globalAlpha=h?.91:due?.9:expected?.76:b.r<11?.67:.54
      dot(c,x,y,r,gradient(c,x,y-r,x,y+r,...(h?['#ba883d','#49202b','#9c5e2d']:['#38446c','#060a21','#151c32'])))
      ring(c,x,y,r-.45,col,active?1.04:.71)
      ring(c,x,y,r-2.17,C.edge,.48)
      ring(c,x,y,r-1.76,h?'#ffeda9':'#c5e3ff99',.58,3.6,5.73)
      if(r>11){
        for(const d of [-1,1])diamond(c,x+r*d,y,1.26,col)
      }
      if(due)ring(c,x,y,r+1.7+Math.max(0,lesson!.wait-.08)*14,col,1.24)
      text(c,ui.top.reeds||ui.top.reverse?(b.key==='menu'?'退':b.key==='map'?'重':label):ui.top.watch?(b.key==='art'?'表':b.key==='use'?'钟':b.key==='menu'?'退':b.key==='map'?'重':label):study?(b.key==='heal'?'重':b.key==='menu'?'退':b.key==='map'?etude?'演':study.slow?'快':'慢':label):label,b.x,b.y,b.r>15?11.5:8.86,C.white,'center')
    }
    c.globalAlpha=.49
    const x=a.x,y=a.y
    dot(c,x,y,34,'#091021')
    ring(c,x,y,34,C.rim,.86)
    for(let d of [-1,1]){
      polygon(c,[x+30*d,y,x+24*d,y-4,x+24*d,y+4],C.silver)
      polygon(c,[x,y+30*d,x-4,y+24*d,x+4,y+24*d],C.silver)
    }
    c.globalAlpha=.76
    dot(c,x+a.dx,y+a.dy,13,'#596481')
    ring(c,x+a.dx,y+a.dy,13,C.vellum,.73)
    c.restore()
  }
}

