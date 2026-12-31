import type {Game} from './game.ts'
import type {Attack,Mob,Shot,Weapon,ZoneHit} from './model.ts'
import {atk,weapons} from './catalog.ts'
import {beat} from './companion.ts'
import {clamp,sign,box,hit,TAU} from './math.ts'
import {floorAt,hull} from './physics.ts'
import {danger,fireShot} from './combat.ts'
import {steps,shears,stitches} from './swordplay.ts'
import {forms} from './forms.ts'

// The cost is committed on the first active frame. Cancelling wind-up
// with a roll, or being interrupted before a blade leaves, costs nothing.
export function perform(g:Game,a:Attack,k:Weapon){
  const p=g.p,x=p.x,y=p.y-21,d=a.dir,w=weapons[k],f=forms[k],power=atk(g.s,k)
  g.s.seen.form=true
  p.formCD=f.cd;p.formSource=k;p.regen=0;p.mp=Math.max(0,p.mp-f.mp)
  g.sound(f.cue,x,.56,k==='fork'?1.13:k==='dirge'?.76:1.04)
  g.vibrate(k==='dirge'||k==='sabre'?.37:.167,49)
  const mark=(kind:string,X:number,Y:number,width:number,height:number,mult:number,at:number,life:number,dir=d,color=w.color)=>{
    const r=danger(g,X,Y,width,height,Math.round(power*mult),kind,'form',at,life,color,false,true,dir)
    // Zero-power marks are ornamental. Their collision is handled by
    // the swing itself, which already has its own one-hit list.
    if(!mult)r.triggered=true
    return r
  }
  switch(k){
    case 'fork':{
      mark('fork',x-68,y-68,136,136,0,0,.41)
      const dist=(q:Shot)=>Math.hypot(q.x-x,q.y-y)
      const near=g.shots.filter(q=>!q.fromHero&&q.delay<=0&&q.life>0&&q.parryable&&dist(q)<=68+q.radius)
        .sort((a,b)=>dist(a)-dist(b)).slice(0,3)
      for(const q of near){
        const source=g.mobs.find(m=>m.id===q.owner&&!m.dead)
        const angle=source?Math.atan2(source.y-source.h*.53-q.y,source.x-q.x):Math.atan2(-q.vy,-q.vx)
        q.reflected=q.kind;q.kind='reflect';q.fromHero=true;q.owner='form'
        q.vx=Math.cos(angle)*294;q.vy=Math.sin(angle)*294;q.gravity=q.wave=0;q.homing=3.7
        q.color='#ffebb0';q.radius+=1.75;q.hit.clear();q.age=0;q.life=1.24;q.pierce=1
        q.dmg=Math.round(Math.max(power*.91,q.dmg*1.32))
        g.burst(q.x,q.y,'#fff4c3',5,76,'streak')
      }
      if(near.length)g.sound('parry',x,.62,1.3)
      break
    }
    case 'needle':
      for(let j=0;j<3;j++){
        const width=[76,88,102][j]
        mark('needle',x+(d===1?3:-3-width),y+[-11,3,-5][j]-4,width,9,j===2?.57:.43,stitches[j],.149)
      }
      break
    case 'sabre':
      mark('sabre',x+(d===1?-8:-69),y-28,77,50,0,0,.345)
      break
    case 'dirge':{
      const base=floorAt(g.list,x,p.y-3,34)
      if(!base){g.burst(x+32*d,y,w.color,11,97,'ember');break}
      // Walk the platform contour in small steps. A broad pillar must
      // never silently bridge a pit, a bulkhead or a staircase.
      let height=base.y
      outer: for(let j=0;j<3;j++){
        const px=x+d*(24+29*j)
        for(let i=0;i<6;i++){
          const step=px-(5-i)*d*4.9
          const floor=floorAt(g.list,step,height-4,9)
          if(!floor||g.list.some(a=>a.active&&!a.oneWay&&a.x<step&&a.x+a.w>step&&height-9>a.y&&height-9<a.y+a.h))break outer
          height=floor.y
        }
        mark('cinder',px-14.5,height-33,29,33,.43,.076*j,.291)
        mark('kiln',px-14.5,height-46,29,46,.68,.71-.091*j,.303)
      }
      break
    }
    case 'coral':
      mark('coral',x+d*22-30,p.y-54,60,54,0,0,.49)
      break
    case 'baton':
      for(const i of [-1,1]){
        const sx=i>0?x-3:x-72
        mark('dance',sx,y-23,75,46,i===d?.39:.9,steps[0],.213,i)
        mark('encore',sx,y-20,75,40,.72,steps[1],.23,-i,'#c5a3ff')
      }
      break
    case 'bluefin':{
      const prey=g.mobs.filter(m=>!m.dead&&m.hp>0&&m.y-m.h*.5<y-18&&Math.hypot(m.x-x,m.y-y)<181)
        .sort((a,b)=>a.y-b.y)
      for(let j=0;j<3;j++){
        const target=prey[j%Math.max(1,prey.length)]
        const tx=target?.x??x+d*(j-1)*72,ty=target?target.y-target.h*.5:y-64
        fireShot(g,x+(j-1)*13,y+8,tx,ty,212,Math.round(power*.54),'fish',true,['#ffb487','#7dcefd','#fff1b5'][j],
          {owner:'form',radius:6.2,homing:8.29,life:1.21,delay:j*.091,prey:target?.id})
      }
      g.burst(x,y,'#c3ffff',11,110,'bubble',-Math.PI/2,2.17,72,2.35,.34)
      break
    }
    case 'reed':{
      const r=mark('oath',x,y,79,31,1.32,beat,.23)
      r.line={x2:x+79*d,y2:y,width:15}
      break
    }
    case 'snips':{
      const prey=g.nearest(x,y,128,d)
      const cx=prey?.x??x+d*62,cy=prey?prey.y-prey.h*.52:y
      for(const j of [-1,1]){
        const r=mark('snips',cx-d*38,cy+j*27,76,54,j<0?.79:.94,shears[j<0?0:1],.236,d,j<0?'#7dfadc':'#ffca69')
        r.line={x2:cx+d*38,y2:cy-j*27,width:7}
      }
      break
    }
    case 'glass':
      fireShot(g,x,y,x+d*100,y,376,Math.round(power*.77),'echo',true,w.color,
        {owner:'form',radius:12.8,pierce:24,life:1.62,catchBack:true})
      break
  }
}
export function flourish(g:Game,a:Attack,m:Mob,poisoned:boolean){
  if(a.skill==='coral'&&!a.nourished){
    a.nourished=true
    const n=g.mend(poisoned?8:4)
    if(n)g.burst(g.p.x,g.p.y-9,'#e9ffc9',n*2,58,'petal',-Math.PI*.5,1.4,-68,2.13,.63)
  }
  if(a.skill==='sabre'&&!m.dead){
    if(m.boss&&m.state!=='change'&&!m.stun)m.stagger=Math.min(1,m.stagger+.122)
    if(!m.boss){m.armor=0;m.stun=Math.max(m.stun,.49)}
    g.burst(m.x,m.y-m.h*.5,'#ffcb65',11,172,'chip',0,TAU,342,1.36,.369)
  }
}
export function returnEdge(g:Game,q:Shot){
  if(!q.t&&(q.age>.397||q.x<9||q.x>g.room.w-9)){
    q.hit.clear();q.t=1
    g.ring(q.x,q.y,q.color,19,.21)
    g.sound('glass',q.x,.49,1.47)
  }
  if(!q.t)return
  const x=g.p.x-q.x,y=g.p.y-21-q.y,length=Math.hypot(x,y)
  if(length<9){q.life=0;g.particle('glint',q.x,q.y,'#ebfffa',6,.183);return}
  q.vx=419*x/length;q.vy=419*y/length
}
export function follow(g:Game,r:ZoneHit){
  const q=r.line!
  const dx=g.p.x-r.x
  // A standing thrust reaches ahead. Dashing or turning rewrites the
  // line up to the moment that the returning blade arrives.
  const d=Math.abs(dx)>9?sign(dx):g.p.face
  r.dir=d
  q.x2=r.x+d*clamp(Math.abs(dx)+59,78,170)
  q.y2=r.y+clamp(g.p.y-21-r.y,-79,79)
}
export function formHit(m:Mob,r:ZoneHit){
  if(r.kind!=='oath'&&r.kind!=='snips')return hit(hull(m),r)
  const q=r.line!,dx=q.x2-r.x,dy=q.y2-r.y
  const b=hull(m)
  if(!hit(b,box(Math.min(r.x,q.x2)-q.width,Math.min(r.y,q.y2)-q.width,
    Math.abs(dx)+q.width*2,Math.abs(dy)+q.width*2)))return false
  const t=clamp((m.x-r.x)/dx,0,1)
  return Math.abs(r.y+t*dy-b.y-b.h/2)<b.h/2+q.width+Math.abs(dy/dx)*b.w*.5
}
export function answerForm(g:Game,r:ZoneHit){
  const x=r.x+r.w*.5,y=r.y+r.h*.5
  switch(r.kind){
    case 'snips':{
      const tip=r.line!,second=tip.y2<r.y
      g.sound('snip',tip.x2,.51,second?1.36:1.08)
      g.burst((tip.x2+r.x)/2,(tip.y2+r.y)/2,r.color,6,113,'streak',Math.atan2(tip.y2-r.y,tip.x2-r.x),.89,54,1.13,.214)
      if(second)g.vibrate(.18,37)
      break
    }
    case 'oath':
      g.sound('slash',r.x,.81,1.22)
      g.burst(r.line!.x2,r.line!.y2,'#ffb09e',9,89,'petal',-1.47,TAU,42,1.8,.34)
      break
    case 'needle':g.sound('slash',x,.36,r.w*.015);break
    case 'cinder':case 'kiln':
      g.sound('burst',x,.375,r.kind==='kiln'?.829:1.22)
      g.burst(x,y,'#ff9241',6,81,'ember',-1.57,1.83,59,2,.38);break
    case 'encore':if(r.dir>0)g.sound('unsew',x,.59,1.37);break
  }
}
