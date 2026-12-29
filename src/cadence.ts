// A successful sword hit starts a short call-and-response window. Failure
// still changes loadout. The extra attack belongs to the blade coming IN.
import type {Game} from './game.ts'
import type {ObjectDef,Weapon,Shot} from './model.ts'
import {atk,mpMax,hpMax,prepareItem,weapons,kindOf} from './catalog.ts'
import {clamp,box,TAU,sign,hit} from './math.ts'
import {danger,fireShot,hurtMob} from './combat.ts'
import {hull} from './physics.ts'

export interface Lesson {
  drill:string
  age:number
  next:number
  score:number
  blink:number
  text:string
  tip:number
}
export const answer:Record<Weapon,[string,string]>={
  fork:['起调','获得共鸣并向周围放出声波。'],
  tutor:['守拍','护住身前，可格返迎面而来的攻击。'],
  needle:['穿针','沿前方连续射出三枚银针。'],
  sabre:['断潮','挥出宽阔的破甲剑弧。'],
  dirge:['烧弦','两道炉火从地面接连升起。'],
  coral:['蔷薇雨','以毒刺缠住近处敌人。'],
  baton:['二人舞','留影处同时出现一道环刃。'],
  bluefin:['并蒂','唤出两条追逐敌人的游鱼。'],
  reed:['交枝','两剑从左右合击最近的敌人。'],
  snips:['折纸','纸鹤一双，旋向空中后追击敌人。'],
  glass:['破晓','让一簇玻璃碎片从上空落下。']
}
export const onTime=(g:Game)=>g.time>=g.rhythmOpen&&g.time<g.rhythmEnd&&g.time>=g.rhythmNext
export function noteHit(g:Game){
  const a=g.p.swing
  if(!a||a.kind==='dive'||a.kind==='fall'||!g.s.reserve.length)return
  g.rhythmOpen=g.time+Math.max(0,a.duration*.5-a.t)
  g.rhythmEnd=g.time+a.duration-a.t+.072
}
function pulse(g:Game,x:number,y:number,r:number,n:number,c:string,poison=false){
  g.ring(x,y,c,r,.23,2)
  g.ring(x,y,'#ffeabc',r*.64,.24,1)
  for(const m of g.mobs){
    if(m.dead||Math.hypot(x-m.x,y-m.y+m.h*.5)>r+m.w*.46)continue
    if(hurtMob(g,m,n,sign(m.x-x),'duet',true)&&poison){
      m.poison=3.1;m.dot=.42
    }
  }
}
export function harmonise(g:Game){
  g.rhythmEnd=0;g.rhythmNext=g.time+.64
  const s=g.s,p=g.p,x=p.x,y=p.y-21,d=p.face,key=s.weapon
  const col=weapons[key].color,v=atk(g.s)
  const bonus=(k:number)=>Math.round(k*v)
  g.ring(x,y,col,44,.33)
  g.burst(x,y,'#ffedbc',11,126,'note',Math.PI,TAU,88,2.12,.33)
  g.impact(x+16*d,y,d,col,true)
  g.sound('chord',x,.83,1.21)
  g.vibrate(.37,72)
  g.pop(x,y-37,'合鸣 · '+answer[key][0],col,10.22,d*6,.76)
  s.duets++
  switch(key){
    case 'fork':
      pulse(g,x,y,61,bonus(1),col)
      p.mp=Math.min(mpMax(s),p.mp+14)
      break
    case 'tutor':
      p.parry=Math.max(p.parry,.244);p.parryCD=Math.max(p.parryCD,.24)
      g.ring(x+12*d,y,col,22,.24)
      break
    case 'needle':
      for(let i=-1;i<=1;i++){
        const yy=y+i*7
        fireShot(g,x,yy,x+81*d,y-i*6,470,bonus(.51),'echo',true,col,{pierce:2,delay:.044*(i+1),life:.57,radius:4})
      }
      break
    case 'sabre':{
      g.particle('swipe',x,y,col,78,.29,20*d,0,0,0,d,0,2)
      const b=box(d===1?x-10:x-91,y-32,101,66)
      for(const m of g.mobs)if(!m.dead&&hit(hull(m),b))hurtMob(g,m,bonus(1.68),d,'duet',true)
      break
    }
    case 'dirge':
      for(let i=0;i<2;i++)danger(g,x-23+d*(18+i*41),p.y-69,46,74,bonus(.84),'fire','hero',i*.088,.22,col,false,true)
      break
    case 'coral':
      g.burst(x,y,'#f88fb0',23,131,'petal',0,TAU,66,2.75,.47)
      pulse(g,x,y,78,bonus(.74),col,true)
      break
    case 'baton':
      pulse(g,x,y,63,bonus(1.04),col)
      if(g.trace)pulse(g,g.trace.x,g.trace.y-20,76,bonus(1.31),col)
      break
    case 'bluefin':
      for(const j of [-1,1])fireShot(g,x,y,x+d*52,y+j*32,232,bonus(.72),'fish',true,j<0?col:'#ffa667',{homing:8,radius:6,life:1.41})
      break
    case 'reed':{
      const target=g.nearest(x,y,160)
      const cx=target?.x??x+d*51,cy=target?target.y-target.h*.5:y
      for(const dir of [-1,1])danger(g,cx+(dir===1?-52:-20),cy-18,72,36,bonus(.82),'reed','hero',dir===d?.132:.206,.218,dir===d?col:'#ffad88',false,true,dir)
      break
    }
    case 'snips':
      for(const j of [-1,1])fireShot(g,x,y,x+j*d*51,y-69,211,bonus(.78),'fold',true,col,{homing:6.6,radius:6.7,life:1.19})
      g.sound('snip',x,.5,1.41);break
    case 'glass':{
      const focus=g.nearest(x,y,226)?.x||x+d*54
      for(let j=-1;j<=1;j++)fireShot(g,focus-32+j*17,y-144,focus+j*13,y+3,397,bonus(.55),'meteor',true,col,{delay:(j+1)*.042,homing:1.4,life:.53,radius:8})
      break
    }
  }
  if(g.lesson?.drill==='together')scoreLesson(g)
}
const trainer='school.lesson'
export function talkLesson(g:Game,o:ObjectDef){
  if(g.lesson){
    stopLesson(g);g.sound('cancel')
    return
  }
  const key=o.style!,guard=key==='return'
  if(!guard&&!g.s.reserve.length){
    const weapon=g.s.inventory.find(v=>kindOf(v)==='weapon'&&v!==g.s.weapon)
    if(!weapon){
      g.queue({type:'dialogue',lines:[{who:'二重奏室',face:'sign',text:'要有两把剑才好练习合鸣。隔壁有把听潮匕。格返三颗金珠，它就归你了。'}]})
      return
    }
    prepareItem(g.s,weapon)
    g.commit()
  }
  const who=guard?'铜管上的铭文':'木架上的小字'
  const text=guard?'站在原地。等金珠进入脚前的金框，按下格返。接住三颗，就能取走听潮匕。漏接不会受伤。':'站在脚印上，向右挥剑击钟。看见金光立刻换装。合鸣两次，便算出师。'
  const more=guard?'依次是慢板、行板、快板。别碰钟上的小猫。':'每把剑的回声都不一样。要听它们说完，不要抢话。'
  g.queue({type:'dialogue',lines:[{who,face:'sign',text},{who,face:'sign',text:more}],then:'practice.'+key})
}
export function startLesson(g:Game,key:string){
  const o=g.room.objects.find(o=>o.kind==='drill')
  if(!o)return
  g.p.face=1
  g.p.x=o.x;g.p.vx=0
  g.lesson={drill:key,age:0,next:1.27,score:0,blink:0,text:'',tip:0}
  g.sound('bell',o.x,.7,1.18)
  g.roomTitle=g.info.time=g.tip.time=0
  g.rhythmNext=g.rhythmEnd=g.swapTimer=0
}
function stopLesson(g:Game){
  g.lesson=null
  for(const q of g.shots)if(q.owner===trainer)q.life=0
}
function scoreLesson(g:Game){
  const lesson=g.lesson
  if(!lesson)return
  lesson.score++;lesson.blink=.5
  lesson.tip=.87;lesson.text='漂亮！'
  lesson.next=lesson.age+1.23
  const guard=lesson.drill==='return'
  if(lesson.score<(guard?3:2))return
  const s=g.s,flag=guard?'pupil':'concert'
  stopLesson(g)
  g.sound('bell',g.p.x,.86,1.08);g.ring(g.p.x,192,'#fff6b9',59,.34)
  if(!s.flags[flag]){
    g.turnOn(flag)
    if(guard){
      g.claim('tutor')
      if(s.weapon!=='tutor'&&!s.reserve.some(k=>kindOf(k)==='weapon'))prepareItem(s,'tutor')
    }else{
      g.claim('ore',1,false);g.claim('coin',80,false)
      g.queue({type:'dialogue',lines:[
        {who:'一行新出现的字',text:'弥洛，你总爱抢在我前头。今天倒是第一次等我弹完。',face:'paper'},
        {who:'弥洛',text:'洛笙……原来是你把我的名字刻歪了。',face:'hero',side:1}
      ]})
    }
    g.commit(true)
  }else g.advice('练习结束。两个人的节拍，终于合在了一起。',2)
}
export function lessonDeflect(g:Game,source:string){
  if(source===trainer&&g.lesson?.drill==='return')scoreLesson(g)
}
export function practiceMiss(g:Game,source:string,x:number,y:number){
  if(source!==trainer)return false
  const a=g.lesson
  if(!a)return true
  a.tip=.91
  a.text=g.p.parryCD>0?'早了一点，等它再靠近些。':'晚了一点，下次稍早些。'
  g.burst(x,y,'#f9cb85',6,57,'chip',0,TAU,134,1.4,.27)
  g.sound('empty',x,.43,1.22)
  a.next=a.age+1.1
  return true
}
export function hitGong(g:Game){
  const a=g.lesson
  if(!a||a.drill!=='together')return
  noteHit(g)
  g.ring(278,198,'#ffdf80',25,.34)
  g.sound('bell',278,.63,1.24)
  a.blink=.31
}
export function lessonStep(g:Game,dt:number){
  const a=g.lesson
  if(!a)return
  a.age+=dt;a.blink=Math.max(0,a.blink-dt);a.tip=Math.max(0,a.tip-dt)
  const guard=a.drill==='return'
  if(Math.abs(g.p.x-(guard?201:247))>76){
    stopLesson(g);g.advice('已离开练习区。');return
  }
  if(guard&&a.age>=a.next){
    const v=[129,168,219][a.score]||150
    fireShot(g,377,198,177,198,v,0,'gem',false,'#ffcb4a',{owner:trainer,life:2.48,radius:6.4})
    g.sound('bell',377,.64,.92+.11*a.score)
    g.ring(377,198,'#ffa631',28,.29)
    a.next=a.age+2.21
  }
}

