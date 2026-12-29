import type {Game} from './game.ts'
import type {Hero} from './model.ts'
import {footing} from './acoustics.ts'
import {listen} from './timing.ts'

// These states are visual only. A blade, jump, dash, or reverse never
// waits for a foot, sword or scarf to finish its arc.
export function groundPose(g:Game,axis:number,dt:number){
  const p=g.p,old=p.pose,speed=Math.abs(p.vx),strength=Math.abs(axis)
  if(axis){
    if((old==='run'||old==='walk')&&p.vx*axis<-32&&p.face*axis>0){
      if(p.foot<.087)g.sound('step.cloth',p.x,.27,.73)
      g.dust(p.x-p.face*6,p.y,3,31,-p.face)
      return 'pivot'
    }
    if(old==='pivot'&&p.age<.103&&p.vx*axis>=-158)return 'pivot'
    if(speed>16)return strength<(old==='walk'?.69:.61)?'walk':'run'
  }else{
    if(old==='run'&&speed>98){
      if(p.foot<.087)g.sound('step.cloth',p.x,.31,.84)
      g.dust(p.x+p.face*8,p.y,3,33,-p.face)
      return 'stop'
    }
    if(old==='stop'&&p.age<.137)return 'stop'
  }
  if(p.land>0)return 'land'
  if(p.chainTime>0||p.streak>0)return 'ready'
  if(p.idleLook<-.18)return 'look'
  if(!g.fight&&!g.boss&&!axis&&g.s.flags.twin&&g.s.inventory.includes('moon')){
    if(old==='listen'){
      if(p.age<listen.tap&&p.age+dt>=listen.tap){
        g.sound(g.s.flags.safeHarbor?'pairKnock':'knock',p.x,.51)
      }
      if(p.age<listen.end)return 'listen'
    }
    if(p.idle>=listen.after&&(!g.calls.listen||g.time>=g.calls.listen)){
      g.calls.listen=g.time+47
      return 'listen'
    }
  }
  return 'stand'
}
// The forward heel and the trailing toe meet the surface on these cels.
// Integrate actual distance, so short analog strides start and stop their
// footsteps with the same timing at any output frame rate.
export function advanceStep(phase:number,walk:boolean,distance:number){
  return (phase+distance/(walk?46:60.4))%1
}
export function stride(g:Game,p:Hero,old:string,dt:number){
  const walk=p.pose==='walk'
  if(!walk&&p.pose!=='run'){
    if(p.pose!=='dash')p.run=0
    return
  }
  const was=old==='run'||old==='walk'
  const phase=p.run
  p.run=advanceStep(phase,walk,dt*Math.abs(p.vx))
  const heel=walk?0:.057
  const a=Math.floor((phase-heel)*2),b=Math.floor((p.run-heel)*2)
  if((a!==b&&p.run>=phase||p.run<phase&&walk||!was&&walk)&&p.foot<=0){
    p.foot=walk?.132:.093
    const d=p.face,near=p.run<.5
    if(!walk)g.dust(p.x-d*6,p.y,2,29,-d)
    g.sound('step.'+footing(g.room.zone,p.floor),p.x+d*(near?4:-3),walk?.21:.29,(near?1.016:.939)+Math.random()*.048)
  }
}
