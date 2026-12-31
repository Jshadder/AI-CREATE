import {waitForGuard} from './fourth.ts'
import {stagger,breakableNow} from './balance.ts'
import {beat} from './companion.ts'
import {swooping,lockFlight,diveX,diveY,endOfDive} from './flight.ts'
import type { Game } from './game.ts'
import type { Mob, BossKind, Shot, Technique } from './model.ts'
import { W, H, FLOOR as F, clamp, sign, lerp, approach, sat, ease, TAU, smooth } from './math.ts'
import { monsters } from './catalog.ts'
import { state, signal, enemyShot, arc, closeHit, recover } from './foes.ts'
import { danger } from './combat.ts'

export interface Tell { title:string; duration:number; frame:string; red?:boolean }
const tell=(title:string,duration:number,frame='wind',red=false):Tell=>({title,duration,frame,red})
// Pattern numbers are local to an encounter. Every red tell is escapable
// without a parry and bosses never change locked trajectories mid-attack.
export const patterns:Record<BossKind,Tell[]>={
  warden:[tell('横钩',.63),tell('撞钟',.74,'raise',true),tell('回港钩',.705,'step'),tell('双钩',.56)],
  orchid:[tell('飞花',.63,'raise'),tell('荆冠',.71,'wind',true),tell('逐风',.6),tell('花葬',.82,'raise')],
  anvil:[tell('落锤',.74,'raise',true),tell('炉车',.69,'wind'),tell('倾炉',.76,'hurt'),tell('浇铸',.83,'raise',true)],
  siren:[tell('洄游',.53),tell('长歌',.79,'raise'),tell('鲸息',.73,'raise',true),tell('漩涡',.6,'wind')],
  scribe:[tell('划线',.66,'raise',true),tell('批注',.65,'wind'),tell('封存',.88,'raise',true),tell('穿页',.54,'wind')],
  twin:[tell('掠影',.465),tell('绯雨',.565,'raise'),tell('破镜',.591,'raise',true),tell('倒刺',.389)],
  keeper:[tell('长针',.525),tell('刻度',.79,'raise',true),tell('摆锤',.531),tell('回拨',.78,'raise',true),tell('零时',.895,'raise')],
  prima:[tell('起拍',.486),tell('大跳',.67,'wind',true),tell('回旋曲',.662,'raise'),tell('双人舞',.79,'step'),tell('落幕',.845,'raise',true)],
  alcyon:[tell('逐风',.648),tell('信风',.809,'step',true),tell('散羽',.565,'wind'),tell('掠地',.77,'wind',true),tell('风暴眼',.995,'raise',true)],
  lampholder:[tell('合剪',.603),tell('落烛',.78,'raise',true),tell('纸鹤',.627,'raise'),tell('缠芯',1.39,'wind',true),tell('分灯',1.06,'raise',true)],
  chilong:[tell('穿云',.67),tell('撒金',.701,'raise'),tell('起窑',1.02,'raise',true),tell('洗釉',.84,'wind',true),tell('龙门',1.15,'raise',true)],
  eclipse:[tell('落潮',.727,'raise',true),tell('凝视',.75,'wind'),tell('逐月',.71,'raise',true),tell('吞星',.82,'wind'),tell('归名',1.264,'raise',true)]
}
const decks:Record<BossKind,number[][]>={
  warden:[[0,1,2,0],[3,1,2,0,1,3]],
  orchid:[[0,2,1,0],[3,2,0,1,2]],
  anvil:[[0,1,2,1],[3,0,1,2,3,1]],
  siren:[[0,1,2,0],[3,2,0,1,0]],
  scribe:[[1,0,3,2],[2,3,0,1,3]],
  twin:[[0,3,1,0,2],[2,3,0,1,3,3]],
  keeper:[[0,2,1,0,2],[3,0,1,2,3],[4,0,3,2,1,0,3]],
  prima:[[0,1,2,0,3],[3,1,4,0,2,1,3]],
  alcyon:[[2,0,1,0,3],[1,3,2,0,4,2,3]],
  lampholder:[[0,1,2,3,0],[3,2,0,4,1,0,2,3]],
  chilong:[[0,1,2,0,3],[4,1,0,3,2,0,1]],
  eclipse:[[1,0,3,2],[2,1,3,0,2],[4,1,0,3,2,4,1]]
}
const camps:Record<BossKind,number>={warden:.48,orchid:.59,anvil:.55,siren:.48,scribe:.525,twin:.32,keeper:.423,eclipse:.54,prima:.486,alcyon:.528,chilong:.563,lampholder:.538}
const groundFoes:BossKind[]=['warden','anvil','twin','keeper','prima']
const speed=(g:Game)=>g.s.mode==='story'?1.18:g.s.mode==='abyss'?.9:1
// The notches in the encounter HUD and the actual phase checks share these.
export const phaseCuts=(k:string)=>k==='keeper'||k==='eclipse'?[.285,.627]:[.487]
export const phaseAt=(k:string,ratio:number)=>phaseCuts(k).reduce((n,v)=>n+(ratio<=v?1:0),1)
export function bossName(m:Mob){
  return patterns[m.kind as BossKind]?.[m.act]?.title||''
}
function rain(g:Game,m:Mob,centers:number[],delay:number,color:string,kind='pillar',width=36,height=164,step=0){
  for(let i=0;i<centers.length;i++){
    const x=clamp(centers[i],9,W-9)
    danger(g,x-width/2,F-height,width,height+6,m.pow,kind,m.id,delay+i*step,.202,color,false)
  }
}
function floorWave(g:Game,m:Mob,velocity:number,kind='quake',y=F-12,dy=0) {
  const c=monsters[m.kind].color
  for(const s of [-1,1])enemyShot(g,m,m.x+100*s,y+dy,velocity,kind,{radius:10,parryable:false,color:c,life:3},m.x,y)
}
function pull(g:Game,m:Mob){
  m.face=sign(g.p.x-m.x);m.aim.x=g.p.x;m.aim.y=g.p.y-17
}
function shock(g:Game,m:Mob,x=m.x){
  g.shake(4.3);g.vibrate(.42,114,'thunder');g.sound('slam',x,.92,.78)
  g.particle('wave',x,F,monsters[m.kind].color,85,.43)
  g.dust(x,F,16,134);g.burst(x,F,'#ffbf73',16,147,'chip',-Math.PI/2,3.1,288,3,.5)
}
function change(g:Game,m:Mob,b:BossKind,phase:number) {
  state(m,'change','raise',1.08);m.phase=phase;m.cycle=0;m.act=0;m.stagger=0
  m.safe=.91;m.vx=m.vy=m.push=m.contact=m.glow=m.stun=0;m.armor=3
  g.clearHit(m.id,true)
  if(b==='lampholder')g.lamps.thread=undefined
  const c=monsters[b].color
  g.ring(m.x,m.y-m.h*.5,c,113,.74)
  g.burst(m.x,m.y-m.h*.5,c,29,197,'streak',0,TAU,0,2,.65)
  g.flash(c,.22,.28);g.shake(3.7);g.freeze(.089);g.sound('phase2',m.x);g.vibrate(.54,168,'thunder')
  const text:Record<BossKind,string>={
    warden:'连环钩',orchid:'百花落尽',anvil:'炉心过载',siren:'鲸群的回声',scribe:'禁书开卷',twin:'这次，换我先出剑',
    lampholder:'另一头的名字',prima:'第二幕 · 无线之舞',alcyon:'百年逆风',chilong:'开片 · 釉水沸腾',
    keeper:phase===2?'逆时而行':'第十三响',eclipse:phase===2?'沉入夜色':'万声归一'
  }
  g.callout={text:text[b],time:1.85}
  if(b==='twin'&&g.room.id==='mirror'&&g.s.flags.sentLamp&&g.s.flags.wick){
    // For her first break-the-mirror slash, her hand still remembers
    // which side to hold out the lamp on, even in the middle of a duel.
    const x=clamp(g.p.x+g.p.face*16,39,441),y=F-76
    g.lamps.spare={kind:'votive',style:'promise',id:'lamp.fei',x,y}
    g.lamps.spareTime=5
    g.callout={text:'绯　「……当心脚下。」',time:1.65}
    g.ring(x,y,'#ffd69b',33,.46)
    g.sound('pairKnock',x,.76)
  }
}
// Use an actual turn from the encounter's rotation, including its phase,
// offsets and secondary hazards. No parallel timings live in the bestiary.
export function differentPhases(b:BossKind,index:number){
  return decks[b].filter(row=>row.includes(index)).length>1
}
export function rehearse(g:Game,m:Mob,b:BossKind,index:number,late:boolean,origin?:Technique){
  const list=decks[b]
  let phase=late?list.length-1-list.slice().reverse().findIndex(row=>row.includes(index)):list.findIndex(row=>row.includes(index))
  let turn=list[phase].indexOf(index)
  if(origin&&origin.kind===b){
    const recorded=list[origin.phase-1]
    // A long-range horizontal hook can have become a returning one.
    if(recorded?.includes(index)){
      phase=origin.phase-1
      turn=recorded[(origin.cycle-1)%recorded.length]===index?origin.cycle-1:recorded.indexOf(index)
    }
  }
  m.phase=1+phase
  m.cycle=turn
  m.hp=m.maxHP*(phase===0?.99:phase===2?.15:list.length===3?.48:.31)
  ready(g,m,b)
}
function ready(g:Game,m:Mob,b:BossKind) {
  const phase=m.phase,p=g.p
  const deck=decks[b][phase-1]
  m.act=deck[m.cycle++%deck.length]
  if(m.act===0&&b==='warden'&&Math.abs(m.x-p.x)>156)m.act=2
  const a=patterns[b][m.act]
  pull(g,m)
  signal(g,m,a.duration*speed(g),a.frame,m.act===3?2:1,!!a.red)
  m.tx=clamp(p.x,35,445);m.ty=clamp(p.y-20,m.h*.5,F-10)
  if(swooping(m))lockFlight(m)
  m.num=0
  const dt=m.next,c=monsters[b].color
  if(b==='lampholder'){
    if(m.act===1){
      // Cuts leave the neighbouring lane open, even when the player
      // is next to a wall. All channels lock at the sound of the tell.
      const xs=phase===1?[m.tx]:[m.tx,m.tx+(m.tx<240?109:-109)]
      for(let i=0;i<xs.length;i++){
        danger(g,xs[i]-21,0,42,F+1,m.pow,'shears',m.id,dt+i*.264,.176,'#ff7854')
      }
    }else if(m.act===3){
      const lamps=g.room.objects.filter(o=>o.kind==='votive')
      const target=lamps.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
      if(target){
        // She needs a lit wick to tie the knot. A lamp that has just
        // been struck is ready again for the duration of this move.
        delete g.castLights[target.id]
        g.lamps.thread={light:target,at:g.time,snared:false}
        g.sound('relight',target.x,.62)
        g.ring(target.x,target.y,'#ffdb85',34,.386)
        if(!g.s.seen.catchWings&&g.settings.hint)g.callout={text:'踏亮缠着红线的纸灯',time:dt*.78}
      }
      danger(g,0,F-54,W,55,m.pow*1.08,'wickCut',m.id,dt,.124,'#ff7245',false,false,m.face)
    }else if(m.act===4){
      danger(g,0,F-47,W,48,m.pow,'wickCut',m.id,dt,.133,'#ff754a',false,false,m.face)
      danger(g,0,0,W,F-69,m.pow,'wickCut',m.id,dt+.664,.158,'#fa6552',false,false,-m.face)
    }
  }
  if(b==='prima'){
    if(m.act===1){
      // The doll follows a pinned shadow if one is available at take-off.
      // If she has picked a mark, never retarget after the player recalls.
      if(g.trace){m.tx=clamp(g.trace.x,42,W-42);m.aim.x=m.tx}
      m.face=sign(m.tx-m.x)
      danger(g,m.tx-34,F-63,68,66,m.pow,'light',m.id,dt+.539,.168,c)
    }else if(m.act===3){
      const px=clamp(2*m.aim.x-m.x,32,448),d=sign(m.aim.x-px)
      const apparition=danger(g,px-(d<0?111:0),F-50,111,52,m.pow,'dancer',m.id,dt+.27,.21,c,true,false,d)
      apparition.line={x2:px,y2:F,width:1}
    }else if(m.act===4){
      const offset=m.aim.x%82
      const bars=Array.from({length:7},(_,i)=>offset+82*i).filter(x=>x>6&&x<W-6)
      rain(g,m,bars,dt,c,'thread',22,F,.071)
    }
  }
  if(b==='chilong'){
    if(m.act===2){
      danger(g,0,F-63,W,66,m.pow*1.07,'cinder',m.id,dt,.238,'#ff7544')
      if(phase>1)danger(g,0,F-29,W,32,m.pow,'cinder',m.id,dt+.598,.213,'#ffb54f')
    }else if(m.act===3){
      // Sweep across from the far side. Each lane has its own fuse.
      const cols=Array.from({length:6},(_,i)=>40+i*80)
      rain(g,m,m.face>0?cols:cols.reverse(),dt,'#78efff','ice',42,phase>1?184:125,.138)
    }else if(m.act===4){
      const up=F-96
      // The side pools are safe for the first crest. Then dive across
      // the centre, or drop below the descending second crest.
      danger(g,0,up,W,102,m.pow*1.12,'cinder',m.id,dt,.34,'#fc6a41')
      danger(g,0,0,W,74,m.pow,'cinder',m.id,dt+.772,.25,'#ff996a')
      g.callout={text:'跃入两侧的釉水',time:.931}
    }
  }
  if(b==='alcyon'){
    if(m.act===1){
      g.shearSign=m.face
      danger(g,0,F-55,W,18,m.pow*.95,'slashbeam',m.id,dt+.64,.17,c)
    }
    if(m.act===4){
      const lane=clamp(g.p.x,101,W-101)
      m.tx=lane
      const safe=58
      danger(g,0,0,lane-safe,F,m.pow,'storm',m.id,dt,.48,c)
      danger(g,lane+safe,0,W-lane-safe,F,m.pow,'storm',m.id,dt,.48,c)
      danger(g,lane-27,0,54,F,m.pow,'light',m.id,dt+.857,.17,c)
    }
  }
  if(b==='warden'&&m.act===1){
    g.particle('glyph',m.x+m.face*36,F-25,'#ffae69',22,dt,0,0,0,0,0,0,3)
  }
  if(b==='anvil'&&m.act===0)danger(g,m.x-61,F-67,122,69,m.pow*1.13,'smash',m.id,dt,.168,c)
  if(b==='anvil'&&m.act===1)m.tx=clamp(m.x+m.face*215,56,W-56)
  if(b==='anvil'&&m.act===3)rain(g,m,[m.tx,m.tx-82,m.tx+82,m.tx-164,m.tx+164].filter(x=>x>10&&x<470),dt,c,'eruption',38,116,.083)
  if(b==='orchid'&&m.act===1)rain(g,m,[m.tx,m.tx-111,m.tx+111].filter(x=>x>10&&x<470),dt,c,'pillar',38,117,.048)
  if(b==='siren'&&m.act===2)rain(g,m,[m.tx-160,m.tx-80,m.tx,m.tx+80,m.tx+160].filter(x=>x>12&&x<468),dt,c,'ice',34,181,.049)
  if(b==='scribe'){
    if(m.act===0){
      const yy=clamp(g.p.y-34,58,194)
      danger(g,0,yy-10,480,18,m.pow,'slashbeam',m.id,dt,.144,c)
      if(phase>1)danger(g,0,yy-91,480,16,m.pow,'slashbeam',m.id,dt+.28,.15,c)
    }
    if(m.act===2){
      const offset=m.cycle%2*43
      rain(g,m,[26,115,204,293,382,471].map(x=>x+offset).filter(x=>x<480),dt,c,'light',38,F,.028)
    }
  }
  if(b==='twin'&&m.act===2){
    const edge=m.x>p.x?68:412
    m.tx=edge
    danger(g,Math.min(edge,m.x)-12,F-45,Math.abs(m.x-edge)+24,45,m.pow,'slashbeam',m.id,dt,.145,c)
  }
  if(b==='twin'&&phase>1&&m.act===3){
    // A delayed double strikes the place where this thrust was telegraphed.
    const dir=-m.face, edge=clamp(m.aim.x-dir*67,31,W-31)
    const echo=danger(g,edge-(dir<0?113:0),F-37,113,37,m.pow*.91,'shade',m.id,dt+beat*2,.165,c,true,false,dir)
    echo.line={x2:edge,y2:F,width:1}
  }
  if(b==='keeper'&&m.act===1){
    const k=m.cycle%2*40
    rain(g,m,[32+k,115+k,198+k,281+k,364+k,447+k],dt,c,'light',28,F,.047)
  }
  if(b==='keeper'&&m.act===3){
    danger(g,0,F-26,W,26,m.pow,'smash',m.id,dt,.15,'#ff8563')
    if(phase===3)danger(g,0,F-119,W,16,m.pow,'slashbeam',m.id,dt+.43,.13,'#ffc26c')
  }
  if(b==='eclipse'){
    if(m.act===0){
      const dir=m.tx<W/2?1:-1, xs=Array.from({length:7},(_,i)=>dir===1?25+69*i:455-69*i)
      rain(g,m,xs,dt,'#ec7280','black',42,89,.167)
    }
    if(m.act===2){
      const pad=phase===3?33:27
      rain(g,m,[m.tx-168,m.tx-84,m.tx,m.tx+84,m.tx+168].filter(x=>x>0&&x<W),dt,'#f77a8c','light',pad,F,.076)
    }
    if(m.act===4){
      // Keep the bell in reach with one dash even in the corners.
      const safe=m.tx<240?Math.min(326,m.tx+199):Math.max(154,m.tx-199)
      m.tx=safe
      danger(g,0,0,safe-48,F+1,m.pow*1.42,'black',m.id,dt,.235,'#ff6e7a')
      danger(g,safe+48,0,W-safe-48,F+1,m.pow*1.42,'black',m.id,dt,.235,'#ff6e7a')
      g.particle('glyph',safe,F-22,'#aaffec',26,dt+.26,0,0,0,0,0,0,4)
      g.callout={text:'靠近白钟',time:dt-.032}
    }
  }
}
function launch(g:Game,m:Mob,b:BossKind){
  const act=m.act,hard=m.phase>1,d=m.face,c=monsters[b].color
  state(m,'attack','attack',.333)
  m.glow=0;m.contact=0;m.armor=1
  const a=Math.atan2(m.aim.y-(m.y-m.h*.5),m.aim.x-m.x)
  switch(b){
    case 'warden':
      if(act===0||act===3){
        m.vx=d*(act===0?147:186);m.next=act===0?.312:.525
        closeHit(g,m,92,42,0,.02,.175,true,'hookslash')
      } else if(act===1){
        m.anim='hurt';m.next=.54;shock(g,m,m.x+d*31)
        floorWave(g,m,hard?162:137)
        closeHit(g,m,62,58,0,0,.155,false,'axe')
      }else{
        const x=m.x+d*16,y=F-25
        const tip=clamp(m.aim.x+d*45,24,W-24),reach=Math.abs(tip-x)
        // A low, returning chain is jumpable and can be sent back for damage.
        enemyShot(g,m,tip,y,198,'anchor',{radius:9,t:clamp(reach/198,.312,1.51),aim:{x,y},life:3.36},x,y)
        if(hard)enemyShot(g,m,m.aim.x,Math.min(F-53,m.aim.y),155,'bell',{radius:7,delay:.38})
        g.sound('payOut',m.x,.74,.92)
        m.next=.487
      }
      break
    case 'orchid':
      if(act===0){
        m.anim='attack';arc(g,m,hard?7:5,a,1.4,134,'seed',{radius:5,wave:16})
      }else if(act===1){m.next=.44;m.anim='raise'}
      else if(act===2){
        m.anim='rush';m.next=.516
        m.contact=1;g.sound('lunge',m.x)
        if(hard){
          const lo=Math.min(m.x,m.tx),step=Math.abs(m.tx-m.x)*.5
          const seedbeds=[lo,lo+step,lo+step*2].filter((_,i)=>i===0||step>44||i===2&&step>22)
          if(d<0)seedbeds.reverse()
          rain(g,m,seedbeds,.789,c,'pillar',29,55,.121)
        }
      }else{
        m.anim='attack';m.next=1.24
        for(let i=0;i<9;i++){
          const x=clamp(29+54*i+(g.random()-.5)*16,16,W-16)
          const y=36+(i%3)*5
          enemyShot(g,m,x-15,F,115,'seed',{radius:6,delay:i*.112,wave:21},x,y)
          g.particle('petal',x,y,c,6,.6+i*.112,3,0,0,0,.6,3)
        }
        g.sound('rain',m.x)
      }
      break
    case 'anvil':
      if(act===0){m.anim='attack';m.next=.663;shock(g,m);floorWave(g,m,hard?191:153)
        if(hard)floorWave(g,m,115,'quake',F-11)}
      else if(act===1){m.anim='wind';m.next=.653;m.vx=d*329;m.contact=1;g.sound('gear',m.x)}
      else if(act===2){
        m.next=.71;m.anim='hurt'
        for(let i=0;i<(hard?6:4);i++){
          const q=enemyShot(g,m,m.x+d*180,F-54,10,'coal',{gravity:344,delay:i*.108,radius:8})
          q.vx=d*(93+39*i);q.vy=-170+(i%2)*13
        }
        g.sound('gun',m.x,1,.66)
      }else{shock(g,m);m.next=.62}
      break
    case 'siren':
      if(act===0){
        m.contact=1
        m.anim='rush';m.next=.655;g.sound('lunge',m.x)
        if(hard){
          // The singer's aftertone pours down into the trough behind her.
          for(let j=0;j<5;j++){
            const xx=lerp(m.x,m.tx,j/5)
            enemyShot(g,m,xx,F,131,'bubble',{delay:.244+j*.115,radius:7,wave:14},xx,41+j%2*14)
          }
        }
      }else if(act===1){
        m.next=.69;arc(g,m,hard?9:7,a,2.4,128,'chord',{wave:37,radius:6})
        g.ring(m.x,m.y-m.h*.5,c,84,.73);g.sound('siren',m.x)
      }else if(act===2){m.next=.63;m.anim='raise'}
      else{
        m.next=1.12
        arc(g,m,9,0,TAU*8/9,107,'bubble',{wave:13,radius:7,homing:.28})
        arc(g,m,9,.43,TAU*8/9,117,'bubble',{wave:11,radius:7,delay:.36,homing:.27})
        g.sound('siren',m.x)
      }
      break
    case 'scribe':
      if(act===0){m.anim='rush';g.sound('laser',m.x);m.next=hard?.78:.5}
      else if(act===1){
        m.anim='raise';m.next=.72
        arc(g,m,5,a,1.37,149,'page',{radius:7})
        if(hard)arc(g,m,4,a+.18,1.02,156,'page',{radius:7,delay:.38})
      }else if(act===2){m.anim='raise';m.next=.635;g.sound('laser',m.x)}
      else{
        m.anim='rush';m.contact=1;m.next=.42
        if(hard){
          // Both margins close, unless the dive is parried.
          const xx=clamp(m.aim.x,74,406)
          rain(g,m,[xx-61,xx+61],.681,c,'light',28,F,.071)
        }
      }
      break
    case 'twin':
      if(act===0||act===3){
        // The second tap belongs to the active echo. Scheduling it in
        // wall-clock audio would play through a pause or a successful parry.
        g.sound('knock',m.x,.75)
        m.next=act===3?.252:.4;m.vx=d*(act===0?431:297);m.contact=1
        closeHit(g,m,84,36,0,.068,.157,true,'duel')
      }else if(act===1){
        m.anim='raise';m.next=.645
        arc(g,m,5,a,1.15,176,'knife',{radius:6})
        if(hard)arc(g,m,4,a-.16,1.18,172,'knife',{delay:.34})
      }else{
        m.anim='rush';m.next=.38;m.contact=2;m.vx=(m.tx-m.x)/.31
        g.sound('phase',m.x)
      }
      break
    case 'keeper':
      if(act===0){
        m.next=.375;m.vx=d*373;m.contact=1;closeHit(g,m,104,44,0,.035,.157,true,'duel')
      }else if(act===1){m.next=.67;g.sound('laser',m.x);m.anim='raise'}
      else if(act===2){
        m.next=.785;m.vx=d*165
        closeHit(g,m,96,52,0,.032,.136,true,'duel')
        if(hard)enemyShot(g,m,m.x+d*130,F-26,201,'hand',{radius:7,delay:.394},m.x,F-26)
      }else if(act===3){m.next=.85;m.anim='raise';shock(g,m);g.sound('time',m.x)}
      else{
        m.next=1.4;m.anim='raise'
        for(let i=0;i<3;i++)arc(g,m,4,a+(i%2===1?.15:-.12),1.61,159,'hand',{delay:.37*i,radius:7})
        g.sound('clock',m.x)
      }
      break
    case 'prima':
      if(act===0||act===3){
        const velocity=clamp((Math.abs(m.aim.x-m.x)-27)/.378,92,443)
        m.vx=d*velocity;m.contact=1;m.next=.414
        closeHit(g,m,85,36,10,.023,.132,true,'duel')
        g.sound('rush',m.x,.65,1.45)
      }else if(act===1){
        m.next=.62;m.anim='step'
        m.vy=-351;m.vx=(m.tx-m.x)/.548
        g.sound('jump',m.x,.78,.82)
      }else if(act===2){
        m.next=.734;m.anim='raise'
        for(let i=0;i<(hard?3:2);i++)arc(g,m,4,a+i*.11,1.716,131+i*8,'ribbon',{delay:i*.224,wave:19,radius:6})
      }else{
        m.next=.744;m.anim='raise'
        g.sound('unsew',m.x,.94,.62)
      }
      break
    case 'lampholder':
      if(act===0){
        m.anim='rush';m.next=.604;m.contact=1
        g.sound('snip',m.x,.83,.98)
        if(hard)enemyShot(g,m,m.aim.x,m.aim.y,134,'crane',{delay:.329,radius:7,wave:19,life:2.6})
      }else if(act===2){
        m.anim='fly';m.next=.822
        arc(g,m,hard?5:4,a,1.82,149,'crane',{radius:6.8,wave:29,life:3.13})
        if(hard)arc(g,m,3,a+.26,1.34,143,'crane',{radius:6,wave:-23,delay:.375,life:3.2})
        g.sound('unsew',m.x,.69,.82)
      }else{
        if(act===3)g.lamps.thread=undefined
        m.next=act===4?.96:act===3?.69:.598;m.anim='raise'
      }
      break
    case 'chilong':
      if(act===0){
        m.anim='rush';m.next=.587;m.contact=1
        g.sound('lunge',m.x,.78,.79)
        if(hard){
          const oy=m.y-42
          for(let i=0;i<2;i++)enemyShot(g,m,m.aim.x,m.aim.y,145+i*16,'gem',{delay:.36+i*.19,radius:6},m.x,oy)
        }
      }else if(act===1){
        m.next=.822;m.anim='attack'
        for(let i=0;i<(hard?3:2);i++)arc(g,m,4,a+(i%2?-.16:.16),1.82,149+i*2,'gem',{delay:i*.239,radius:5.8,wave:i%2?16:-16})
        g.sound('rain',m.x,.69,1.23)
      }else if(act===2||act===4){
        m.anim='raise';m.next=act===4?1.13:hard?.776:.625
        g.sound('slam',m.x,.88,.76);g.shake(3.7)
        g.vibrate(.56,146,'thunder')
      }else{
        m.anim='rush';m.next=.936
        g.sound('splash',m.x,.98,.62)
        g.sound('squall',m.x,.67,.72)
      }
      break
    case 'alcyon':
      if(act===0||act===3){
        m.anim=act===3?'rush':'attack'
        m.next=act===0?.528:.728
        m.contact=act===3?2:1
        g.sound('lunge',m.x,.89,.91)
      }else if(act===1){
        g.shear=1.24;g.shearSign=d
        m.next=1.13;m.anim='fly';g.sound('castsquall',m.x,.93,.69)
        if(hard)arc(g,m,3,a+.34,1.39,131,'feather',{radius:6,delay:.3})
      }else if(act===2){
        m.next=.607;m.anim='fly'
        arc(g,m,5,a,1.845,138,'feather',{radius:7,wave:14})
        if(hard)arc(g,m,4,a+.232,1.492,157,'feather',{radius:6,wave:-16,delay:.346})
      }else{
        m.next=1.09;m.anim='fly';g.shake(4.3);g.sound('last',m.x,.94,1.39)
      }
      break
    case 'eclipse':
      if(act===0){m.next=1.396;m.anim='rush';g.sound('roll',m.x)}
      else if(act===1){
        m.next=.82;m.anim='rush';arc(g,m,7,a,1.83,131,'gem',{radius:7})
        if(hard)arc(g,m,6,a+.12,1.82,139,'gem',{radius:7,delay:.382})
      }else if(act===2){
        m.next=.882;m.anim='raise';g.sound('laser',m.x)
        if(hard){
          const side=m.aim.x>W/2?W-9:9
          for(let i=0;i<3;i++)enemyShot(g,m,W-side,F-19-i*46,159,'gem',{radius:7,delay:.18+i*.137},side,F-19-i*46)
        }
      }
      else if(act===3){
        m.next=1.164;m.anim='attack'
        for(let i=0;i<(hard?3:2);i++)arc(g,m,11,i*.32,TAU*10/11,105+i*7,'tear',{radius:6,delay:i*.315})
      }else{m.next=.813;m.anim='rush';g.flash('#ff7784',.176,.261);g.shake(4);g.sound('last',m.x)}
      break
  }
}
function follow(g:Game,m:Mob,b:BossKind) {
  const u=sat(m.time/m.next)
  if(b==='warden'&&m.act===3&&u>.61&&!m.fired || b==='keeper'&&m.act===2&&u>.51&&!m.fired){
    m.fired=1;pull(g,m);m.vx=m.face*(b==='keeper'?218:162)
    closeHit(g,m,b==='keeper'?94:81,46,0,.117,.119,true,'hookslash',.86)
    g.particle('glint',m.x+m.face*13,m.y-35,'#ffee99',8,.123)
  }
  if(b==='prima'&&m.act===1&&!m.fired&&m.time>=.539){
    m.fired=1;m.vx=0;m.anim='wind'
    g.sound('plate',m.x);g.shake(2.94)
    if(m.phase>1)floorWave(g,m,126,'wave')
  }
  if(b==='prima'&&m.act===2&&Math.floor(m.time*9)!==m.num){
    m.num=Math.floor(m.time*9);m.face*=-1
    g.burst(m.x,m.y-29,'#ffbddd',4,95,'petal')
  }
  if(b==='alcyon'&&m.phase>1&&m.act===3&&m.time>.24&&Math.abs(m.x-m.origin.x)>(m.fired+1)*99){
    m.fired++
    danger(g,m.x-13,0,26,F,m.pow*.87,'light',m.id,.64,.196,'#baffff')
  }
  if(b==='anvil'&&m.act===1&&m.phase>1){
    const i=Math.floor(u*3.8)
    if(i>m.num&&Math.abs(m.x-m.origin.x)>28){
      m.num=i
      danger(g,m.x-17,F-48,34,49,m.pow*.81,'eruption',m.id,.578,.16,'#ff9858')
      g.burst(m.x,F-4,'#ffca86',7,83,'ember',-Math.PI/2,3.1,174)
    }
  }
  if(m.contact>0&&!groundFoes.includes(b)) {
    m.x=diveX(m.origin,m,u);m.y=diveY(m.origin,m,u)
    if(u>endOfDive)m.contact=0
    if(Math.floor(m.time*39)!==m.num){
      m.num=Math.floor(m.time*39);g.burst(m.x-m.face*22,m.y-35,monsters[b].color,2,77,b==='orchid'?'petal':'glint')
    }
  }
  if(b==='twin'&&m.vx!==0||b==='keeper'&&m.vx!==0){
    if(Math.floor(m.time*32)!==m.num){
      m.num=Math.floor(m.time*32);g.particle('line',m.x,m.y-29,'#ffd3bd',36,.18,-m.face*92,0,0,0,m.face>0?Math.PI:0)
    }
  }
  if(u>=1){
    const vulnerable=b==='lampholder'&&(m.act===0||m.act===4)||b==='chilong'&&(m.act===0||m.act===4)||b==='prima'&&m.act===1||b==='alcyon'&&m.act===3||b==='eclipse'&&m.act===4||b==='warden'&&m.act===1||b==='anvil'&&m.act===0||b==='keeper'&&m.act===3
    recover(m,(camps[b]+(vulnerable?.35:0))*speed(g),vulnerable?'hurt':'idle')
  }
}
function position(g:Game,m:Mob,b:BossKind,dt:number) {
  const d=monsters[b],p=g.p,hard=m.phase>1
  const dx=p.x-m.x,dist=Math.abs(dx)
  if(Math.abs(dx)>6)m.face=sign(dx)
  let waiting=.47
  if(d.fly){
    const y=b==='lampholder'?(m.cycle%3===1?141:191):b==='chilong'?(m.cycle%3===0?183:153):b==='orchid'?147:b==='scribe'?136:b==='eclipse'?164:143
    const tx=m.origin.x>W*.5?106:374
    let hover=m.cycle%3===1?tx:clamp(m.origin.x+(dist<77?-m.face: m.face)*55,80,400)
    if(b==='lampholder')hover=m.cycle%3===1?tx:clamp(p.x-m.face*128,83,397)
    if(b==='eclipse')hover=m.cycle%3===0?240:tx
    waiting=b==='eclipse'?.725:.719
    const u=smooth(m.time/waiting)
    m.x=lerp(m.origin.x,hover,u);m.y=lerp(m.origin.y,y+Math.sin(m.age*3.6)*12,u)
    m.anim='fly';m.vx=m.vy=0
  }else{
    const approachDist=b==='twin'?132:b==='keeper'?99:80
    const dir=dist>approachDist?m.face:dist<47?-m.face:0
    const v=b==='prima'?133:b==='twin'?167:b==='keeper'?112:b==='anvil'?56:69
    waiting=b==='warden'?.68:b==='anvil'?.62:b==='keeper'?.436:.391
    if(dist>225)waiting+=.18
    if(dist<69)waiting*=.67
    m.vx=approach(m.vx,dir*v,dt*674)
    m.anim=Math.abs(m.vx)>6?'walk':'idle'
  }
  if(m.time>=waiting*(hard?.84:1))ready(g,m,b)
}
export function bossAI(g:Game,m:Mob,dt:number){
  const b=m.kind as BossKind
  if(g.fourth&&waitForGuard(g,m))return
  const phase=phaseAt(b,m.hp/m.maxHP)
  if(phase>m.phase&&m.state!=='change'){change(g,m,b,phase);return}
  if(m.state==='change'){
    if(m.time>=m.next){m.armor=0;state(m,'idle','idle')}
    return
  }
  if(b==='lampholder'&&g.lamps.thread?.snared&&m.state==='wind'){
    const o=g.lamps.thread.light
    g.lamps.thread=undefined;g.clearHit(m.id,false)
    m.stagger=0;m.armor=0
    recover(m,1.45,'hurt')
    g.s.seen.catchWings=true
    g.freeze(.087);g.shake(2.5);g.sound('unsew',m.x,.81,.79)
    g.burst(o.x,o.y,'#ffa578',11,169,'petal',-1.26,3,24)
    g.ring(m.x,m.y-35,'#fff098',56,.38)
    g.burst(m.x,m.y-35,'#ff9381',18,172,'feather',.18,6.28,123)
    g.callout={text:'红线缠上了她的翅膀',time:1.22}
    g.vibrate(.42,108,'thunder')
    return
  }
  if(breakableNow(m)){
    m.stagger=0;stagger(m,'balance');recover(m,.195,'hurt')
    g.sound('break',m.x);g.ring(m.x,m.y-m.h*.5,'#fcedbd',54,.41)
    g.pop(m.x,m.y-m.h-13,'失衡','#ffdfa5',10);g.shake(2.41)
    g.vibrate(.55,105,'thunder');g.freeze(.066)
    return
  }
  if(m.state==='idle')position(g,m,b,dt)
  else if (m.state==='wind'){
    if(m.time>=m.next)launch(g,m,b)
  }else if(m.state==='attack')follow(g,m,b)
  else if(m.state==='recover'){
    if(b==='lampholder'&&m.act===3&&m.next>1)m.y=lerp(m.origin.y,F,smooth(m.time/.32))
    m.vx=m.vy=0
    if(m.time>=m.next){m.armor=0;state(m,'idle','idle')}
  } else if(m.state!=='sleep')recover(m,.35)
}

