import {letterLight} from './correspondence.ts'
import type {Sending} from './sending.ts'
import type {Game} from './game.ts'
import type {ObjectDef,Platform} from './model.ts'
import type {Frame} from './controls.ts'
import {holding,tapped} from './controls.ts'
import {owns} from './save.ts'
import {has} from './catalog.ts'
import {clamp,sign,TAU} from './math.ts'
import {G_UP} from './physics.ts'
import {beat} from './companion.ts'

// A light is a contact for the flat of the blade. Neither its visual bob
// nor an equipped weapon's reach is part of the test. Even the little
// training dagger can cross the same spaces as a greatsword.
export const rekindle=.97
type Reply={at:number;from:ObjectDef;to:ObjectDef}
export class Lamplights{
  cooldown=0
  lift=0
  input=0
  previous=''
  hits=0
  last=-50
  flight=0
  post=new Set<string>()
  replies:Reply[]=[]
  spare?:ObjectDef
  spareTime=0
  afterguard=0
  sending?:Sending
  thread?:{light:ObjectDef;at:number;snared:boolean}
}
export function lampOn(g:Game,o:ObjectDef){
  if(!g.s.flags.wick||g.castLights[o.id]>0||!owns(g.s,o.hidden))return false
  if(o.style==='next')return !!(o.require&&(g.pulses[o.require]>0||g.s.flags[o.require]))
  return owns(g.s,o.require)
}
// A short contact segment must not pass through a sealed door. Thin
// platforms, like a sword stroke through their boards, are transparent.
function crosses(p:Platform,x:number,y:number,dx:number,dy:number){
  if(!p.active||p.oneWay)return false
  if(p.x>Math.max(x,x+dx)||p.x+p.w<Math.min(x,x+dx)||
     p.y>Math.max(y,y+dy)||p.y+p.h<Math.min(y,y+dy))return false
  const sx=dx||.0001,sy=dy||.0001
  const a=(p.x-x)/sx,b=(p.x+p.w-x)/sx,c=(p.y-y)/sy,d=(p.y+p.h-y)/sy
  return Math.max(0,Math.min(a,b),Math.min(c,d))<Math.min(1,Math.max(a,b),Math.max(c,d))
}
export function canReachLamp(g:Game,o:ObjectDef,axis=g.fLast.axis){
  const p=g.p,dx=o.x-p.x,dy=o.y-(p.y-16)
  if(p.grounded||p.swim||p.hurt>0||p.dive||p.drink||p.hook||p.spell||p.dash||
     p.parry||p.swing?.skill||p.swing?.kind==='fall'||g.lamps.cooldown>0)return false
  const behind=(axis?sign(axis):p.face)*dx
  if(behind< -20||behind>47||dy< -34||dy>33||Math.abs(dx)+Math.abs(dy)>66)return false
  if(!lampOn(g,o))return false
  for(const a of g.list)if(crosses(a,p.x,p.y-16,dx,dy))return false
  return true
}
function answerLight(g:Game,a:Reply){
  const o=a.to
  if(o.require)g.pulses[o.require]=4.6
  g.pulses[o.id+'.arrive']=.54
  g.sound('relight',o.x,.87)
  g.burst(o.x,o.y,'#ffe7aa',8,75,'petal',-1.52,2.1,76,1.02,.48)
  g.ring(o.x,o.y,'#fff2cd',23,.32)
  g.vibrate(.136,31,'step')
}
export function lampsStep(g:Game,f:Frame,dt:number){
  const a=g.lamps,p=g.p
  a.input=Math.max(0,a.input-dt)
  if(tapped(f,'attack')&&!holding(f,'down')&&(!p.grounded||tapped(f,'jump')))a.input=.168
  a.cooldown=Math.max(0,a.cooldown-dt)
  a.afterguard=Math.max(0,a.afterguard-dt)
  if(a.spare&&(a.spareTime-=dt)<=0)a.spare=undefined
  for(let i=a.replies.length-1;i>=0;i--){
    const h=a.replies[i]
    if(g.time<h.at)continue
    answerLight(g,h);a.replies.splice(i,1)
  }
  if(p.grounded||p.hurt||p.swim||p.hook||p.dash||p.dive||p.vy>=0){
    a.lift=0
    if(p.grounded){a.flight=0;a.input=0;a.post.clear()}
  }else{
    a.lift=Math.max(0,a.lift-dt)
    if(a.lift>0)p.cutJump=false
  }
}
export function useWick(g:Game,f:Frame){
  const a=g.lamps,p=g.p
  if(!g.s.flags.wick||p.grounded||a.cooldown||holding(f,'down')||
     !a.input&&!(g.settings.auto&&holding(f,'attack')))return
  let target:ObjectDef|undefined,best=Infinity
  for(const o of g.room.objects){
    if(o.kind!=='votive'||!canReachLamp(g,o,f.axis))continue
    const score=Math.hypot(o.x-p.x,o.y-p.y+16)
    if(score<best){target=o;best=score}
  }
  if(a.spare&&canReachLamp(g,a.spare,f.axis)&&!target)target=a.spare
  if(!target)return
  const o=target,x=o.x,y=o.y
  // Reuse the intended sword input; do not add a second swing, cancel a
  // paid form, or leave a buffered jump to consume the new air charge.
  if(!p.swing||p.swing.ground){
    p.swing={kind:'rise',duration:.251,t:.069,serial:++p.swingCount,accent:false,
      hits:new Set(),fired:false,dir:p.face,ground:false}
  }else if(p.swing.kind==='cut'||p.swing.kind==='rise'){
    p.swing.t=Math.max(p.swing.t,p.swing.duration*.27)
  }
  p.swingBuffer=p.jumpBuffer=p.jumpGrace=p.dropThrough=p.wings=p.dodge=p.land=0
  p.cutJump=false;p.dashAir=false;p.lastHook='';p.dashCooldown=Math.min(.059,p.dashCooldown)
  // A low hit needs more impulse to put the same platform in reach.
  // The useful rise is measured from the light. Near the room ceiling
  // shorten it so the leap keeps an apex and the scarf stays in view.
  const rise=Math.min(Math.max(0,p.y-49),clamp(p.y-y+90,99,136))
  p.vy=-Math.sqrt(2*G_UP*rise);p.vx=f.axis?clamp(p.vx+48*f.axis,-216,216):p.vx*.78
  p.air=0;p.floor=null;p.grounded=false
  a.input=0;a.lift=.57;a.cooldown=.175;a.last=g.time;a.previous=o.id
  a.hits++;a.flight++
  if(a.thread&&a.thread.light===o)a.thread.snared=true
  g.s.seen.firstWick=true
  if(a.flight>=2)g.s.seen.linkWick=true
  if(o===a.spare){
    a.spare=undefined
    if(o.style==='promise'){
      g.turnOn('helpFromFei')
      g.callout={text:'弥洛　「……接住了。」',time:1.13}
    }
  }
  else g.castLights[o.id]=rekindle
  g.sound('wick',x,.83,[1,1.105,1.248,1.33][Math.min(3,a.flight-1)])
  g.vibrate(.32,49,'chime')
  g.ring(x,y,'#fff3b0',31,.31,1.6)
  g.burst(x,y,'#ffb454',11,129,'petal',Math.PI*.5,2.91,123,1.76,.56)
  g.particle('glint',x,y,'#fff7d6',10,.21)
  if(o.style==='post')letterLight(g,o)
  else if(o.style==='call'){
    const to=g.room.objects.find(v=>v.kind==='votive'&&v.require===o.value)
    if(to)a.replies.push({from:o,to,at:g.time+beat})
  }else if(o.value&&!g.s.flags[o.value]){
    g.turnOn(o.value)
    g.sound('pairKnock',x,.68)
    if(o.style==='paper'||o.style==='water'){
      const both=g.s.flags.waterFlame&&g.s.flags.paperFlame
      g.toast(o.style==='paper'?'纸灯点亮':'水灯点亮',both?'两点火已齐，百叶灯塔顶层的西门开了。':
        o.style==='paper'?'吊笼已经落下。还要去归信池，点亮水灯。':'小舟已经升起。还要去纸坊，点亮纸灯。','wick',3.38,'#ffd89c')
    }else if(o.value==='tideKey'||o.value==='petalKey'){
      g.callout={text:'西侧的灯门打开了',time:1.37}
      g.vibrate(.234,81,'step')
    }
  }
}

// A single mobile light on a perfect guard. Only when the matching
// brooch is equipped. No projectile, guard, contact or pickup collider.
export function kindle(g:Game){
  if(!g.s.flags.wick||!has(g.s,'amber')||g.lamps.afterguard>0)return
  const p=g.p,x=clamp(p.x+p.face*32,22,g.room.w-22),y=clamp(p.y-60,56,g.room.h-25)
  if(g.list.some(s=>crosses(s,p.x,p.y-16,x-p.x,y-p.y+16)))return
  g.lamps.spare={kind:'votive',x,y,id:'lamp.after',style:'guard'}
  g.lamps.spareTime=3.6
  g.lamps.afterguard=2.71
  g.sound('relight',x,.77)
}
