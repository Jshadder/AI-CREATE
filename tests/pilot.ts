// All movement and combat are performed through the input buttons consumed by
// the retail game. Decisions from a menu call the same methods as its UI.
import {Reeds} from '../src/reeds.ts'
import {Game,overview} from '../src/game.ts'
import {DT,clamp,sat,sign,sq,dist2,timeText} from '../src/math.ts'
import {Key} from '../src/controls.ts'
import {hero,hookTarget} from '../src/player.ts'
import {hull,core,standing,floorAt} from '../src/physics.ts'
import {world,rooms,coords,treasures,memories} from '../src/world.ts'
import {fresh,defaults} from '../src/save.ts'
import {weapons,arts,hpMax,mpMax,atk,monsters,cost,equip,entry,storeItems,has} from '../src/catalog.ts'
import type {Mob,Save,Room,Species,BossKind,Command,Gear,Difficulty} from '../src/model.ts'
type Op={k:number|string,n:number}
const none=0,K=Key,right=K.right,left=K.left
const horizontal=(dir:number)=>dir>.01?right:dir<-.01?left:0
const r=Math.round
export const seed=58341
export class Pilot {
  g:Game
  tick=0
  held=0
  notes:string[]=[]
  route:string[]=[]
  moves:Op[]=[]
  command?:Command
  menu=''
  damage=0
  hits=0
  falls=0
  recent:string[]=[]
  guard=0
  kill=0
  waitFor=''
  strict=true
  verbose=false
  target=''
  pattern='auto'
  current=''
  onStep?:(g:Game,t:number)=>void
  onCommand?:(c:Command,g:Game)=>void
  onRoom?:(g:Game,t:number)=>void
  constructor(save?:Save,mode:Difficulty='normal'){
    const s=save||fresh(0,mode)
    if(!save){s.seed=seed;s.flags.opened=true}
    this.g=new Game(s,defaults())
    this.g.settings.particles=.19
    this.room()
  }
  get p(){return this.g.p}
  get s(){return this.g.s}
  get id(){return this.g.room.id}
  get w(){return this.g.room.w}
  get x(){return this.p.x}
  get y(){return this.p.y}
  get boss(){return this.g.boss}
  summary(){
    const p=this.p,s=this.s
    return [this.id,'@'+r(p.x)+','+r(p.y),p.pose,'hp'+p.hp+'/'+hpMax(s),'mp'+r(p.mp),'v'+p.vials,'Lv'+s.level,'coin'+s.coins,'x'+r(s.xp),'f'+this.falls,'K'+s.kills,'t'+timeText(this.tick/120)].join(' ')
  }
  room(){
    this.menu=''
    this.route.push(this.id)
    this.notes.push(this.summary())
    if(this.verbose)console.log('   -',this.summary())
    this.onRoom?.(this.g,this.tick)
  }
  stepLog(k:string|number,n=1){
    const last=this.moves.at(-1)
    if(last&&typeof k==='number'&&last.k===k)last.n+=n
    else this.moves.push({k,n})
  }
  fail(msg:string):never{
    const g=this.g
    throw Error(msg+' ['+this.current+'] '+this.summary()+
      '\n  '+this.route.slice(-7).join(' > ')+
      '\n  '+this.recent.slice(-14).join(' ')+
      '\n  Enemies '+g.mobs.filter(m=>!m.dead).map(m=>m.kind+'#'+m.hp+' @'+r(m.x)+','+r(m.y)+' '+m.state).join(' / ')+
      '\n  Focus '+(g.focus?.id||'')+' '+g.info.text+' '+g.tip.text)
  }
  receive(){
    const g=this.g
    let n=0
    while(g.commands.length){
      const c=g.commands.shift()!
      this.onCommand?.(c,g)
      this.command=c
      if(c.type==='dialogue'||c.type==='get')g.after(c.then)
      else if(c.type==='death')this.fail('Defeated')
      else this.menu=c.type
      if(++n>24)this.fail('Infinite command loop')
    }
  }
  press(bits:number,ticks=1){
    if(ticks<=0)return
    const g=this.g,p=this.p
    const axis=+!!(bits&right)- +!!(bits&left)
    this.stepLog(bits,ticks)
    for(let i=0;i<ticks;i++){
      const prev=this.held
      const hp=p.hp,room=this.id,fall=g.respawnTimer
      g.step(DT,{held:bits,press:bits&~prev,release:prev&~bits,axis})
      this.held=bits;this.tick++
      this.receive()
      if(this.id!==room)this.room()
      if(p.hp<hp){this.hits++;this.damage+=hp-p.hp}
      if(!fall&&g.respawnTimer>0){this.falls++;if(this.strict)this.fail('Fall')}
      this.onStep?.(g,this.tick)
      if(g.dead>0&&this.strict)this.fail('Died')
      if(!Number.isFinite(p.x+p.y+p.hp))this.fail('Non-finite state')
      if(this.tick>1200000)this.fail('Unexpectedly long route')
      g.sounds.length=0;g.controller=null
    }
  }
  frame(bits=0,count=1){this.press(bits,count*2)}
  until(condition:()=>boolean,bits:number|(()=>number)=0,max=180,reason='Timeout'){
    for(let i=0;i<max;i++){
      if(condition())return
      this.frame(typeof bits==='number'?bits:bits())
    }
    if(!condition())this.fail(reason)
  }
  idle(n=3){this.frame(0,n)}
  ready(){
    this.until(()=>!this.p.hurt&&!this.p.dash&&!this.p.drink&&!this.p.hook&&!this.g.timeStop&&!this.g.travel&&!this.g.respawnTimer,0,200,'Not ready')
  }
  tap(bits:number,dur=1) {
    if(this.held&bits)this.idle(1)
    this.frame(bits,dur);this.idle(1)
  }
  fourth(){
    const g=this.g
    this.until(()=>!!g.fourth&&g.fourth.count===3&&g.fourth.next-g.time<.042,0,405,'No call from Fei')
    this.press(K.parry)
    this.idle(35)
  }
  interact(expected?:string){
    const g=this.g,p=this.p
    this.menu='';this.ready()
    this.until(()=>p.grounded&&!p.swing&&!p.spell&&!p.parry&&g.time>.13,0,130,'Cannot interact')
    this.idle(1)
    if(!g.focus||expected&&![g.focus.value,g.focus.kind,g.focus.to,g.focus.id,g.focus.reward].includes(expected))this.fail('Expected interaction '+expected+' found '+(g.focus?.kind||'none'))
    this.press(K.use)
    if(!this.menu){this.press(K.use);this.idle(1)}
    else this.held=0
    if(g.travel)this.ready()
  }
  runIn(target:number){
    const p=this.p,d=target-p.x
    const brake=p.vx*Math.abs(p.vx)/(p.grounded?6540:2360)
    if(Math.abs(d)<1.54)return 0
    if(Math.abs(d)<Math.abs(brake)+1&&brake*d>0)return 0
    return horizontal(d)
  }
  // Walk or move in midair towards a landing mark. Without attack no
  // unsolicited sword lunge can carry us over the edge before take-off.
  walk(target:number,attack=false){
    const p=this.p,id=this.id,g=this.g
    const extra=Math.abs(target-p.x)/2.42
    for(let i=0;i<390+extra;i++){
      if(id!==this.id||g.travel)return
      if(Math.abs(target-this.x)<=2.68&&Math.abs(p.vx)<15&&p.grounded&&!p.hurt&&!p.dash&&!g.timeStop)return
      let bits=this.runIn(target)
      if(attack&&Math.abs(target-this.x)>18){
        const m=g.nearest(this.x,this.y-19,67,sign(target-this.x))
        if(m&&Math.abs(m.y-this.y)<53)bits|=K.attack
      }
      this.frame(bits)
    }
    this.fail('Cannot reach x='+target)
  }
  exit(d:number,attack=true){
    const g=this.g,p=this.p,id=this.id
    const lim=Math.abs((d>0?this.w:0)-p.x)/1.9+300
    const k=horizontal(d)
    for(let i=0;i<lim&&!g.travel;i++){
      const m=attack&&g.nearest(p.x,p.y-20,60,d)
      this.frame(k|(m&&Math.abs(m.y-p.y)<47?K.attack:0))
    }
    if(!g.travel)this.fail('Missing '+(d>0?'east':'west')+' exit')
    this.ready()
    if(this.id===id)this.fail('Room transition failed')
    this.idle(2)
  }
  land(target=this.x,directionOnly=false,frames=159) {
    const g=this.g,p=g.p,id=this.id
    this.until(()=>p.grounded&&!p.hurt&&!p.dash&&!p.hook&&!p.drink&&!g.timeStop||g.travel!==null||id!==this.id,
      ()=>directionOnly?horizontal(target-p.x):this.runIn(target),frames,'Landing')
    if(g.travel)this.ready()
  }
  // Times are frames on a standard 60 Hz pad. A short release is required
  // before the second jump. 'H' is a jump then an air dash then a jump.
  // A fourth argument lets a route turn after its second wick. As with
  // other hops this only changes what the stick is aiming for.
  jump(target:number,style='j',late=0,hold=0,waypoint=0){
    const g=this.g,p=this.p,id=this.id
    this.ready()
    if(!p.grounded&&p.jumpGrace<=0)this.land()
    const jump2=style==='J'||style==='H'||style==='D'
    const dash=style==='d'||style==='D'||style==='H'
    if(dash&&p.dashCooldown>0)this.until(()=>p.dashCooldown<=0)
    if(this.held&K.jump)this.idle(1)
    if(dash&&!g.s.flags.drift)this.fail('Missing drift')
    if(jump2&&!g.s.flags.wing)this.fail('Missing wing')
    let start=g.time,again=false,dashed=false
    const first=late||(style==='J'?26:style==='d'?23:style==='H'?22:32)
    const second=style==='H'?first+13:style==='D'?first+23:first
    for(let i=0;i<(style==='W'?321:181);i++){
      const t=Math.round((g.time-start)*60)
      if(id!==this.id||g.travel)break
      if(i>5&&p.grounded&&!p.hurt&&!p.dash&&!p.hook&&!g.timeStop)break
      let k=this.runIn(waypoint&&style==='W'&&g.lamps.flight<2?waypoint:target)
      if(hold===0||t<hold)k|=K.jump
      if(style==='W'&&t>=late)k|=K.attack
      if(jump2){
        const f=style==='D'?first:second
        if(t>=f-2&&t<f)k&=~K.jump
        if(t>=f){again=true;k|=K.jump}
      }
      if(dash&&!dashed&&t>=(style==='D'?second:first)){
        dashed=true;k|=K.dash
      }
      this.frame(k)
    }
    if(g.travel){this.ready();return}
    if(!p.grounded)this.fail('Jump incomplete')
  }
  dodge(d:number){
    const g=this.g
    this.ready()
    this.until(()=>!this.p.dashCooldown)
    if(this.held&K.dash)this.idle(1)
    this.frame(horizontal(d)|K.dash)
    this.until(()=>!this.p.dash, horizontal(d))
    this.land()
  }
  drop(){
    const p=this.p
    this.ready()
    if(!p.floor?.oneWay)this.fail('Not on a ledge')
    if(this.held&K.jump)this.idle(1)
    this.frame(K.jump|K.down,3)
    this.land(this.x)
  }
  slam(){
    this.ready()
    if(this.held&K.jump)this.idle(1)
    this.frame(K.jump,9)
    this.frame(K.down|K.attack,3)
    this.until(()=>this.p.grounded&&!this.p.dive&&!this.g.timeStop,0,164,'Slam incomplete')
    this.idle(2)
  }
  cast(d:number,up=false){
    const g=this.g,p=g.p
    this.ready()
    this.until(()=>p.mp>=cost(this.s)&&!p.spellCD&&!p.swing&&!p.spell&&!p.parry&&p.grounded,0,600,'No spell')
    this.frame(horizontal(d)|K.art|(up?K.up:0))
    this.idle(23)
  }
  hook(d:number,target:number,chain=false){
    const g=this.g,p=g.p
    if(!this.s.flags.thread)this.fail('Missing hook')
    if(this.held&K.hook)this.idle(1)
    this.until(()=>p.hookCD<=0,horizontal(d),44,'Hook away')
    const to=hookTarget(g,d)
    if(!to)this.fail('No ring in range')
    this.frame(horizontal(d)|K.hook)
    this.until(()=>!p.hook,horizontal(d),50,'Tether')
    if(!chain)this.land(target)
  }
  drink(){
    this.ready()
    if(!this.p.vials||this.p.hp>=hpMax(this.s))return
    this.until(()=>!this.p.drinkCD&&!this.p.swing&&!this.p.spell&&!this.p.parry)
    this.frame(K.heal,2);this.ready()
  }
  equip(id:Gear) {
    if(!equip(this.s,id))this.fail('Cannot equip '+id)
    this.stepLog('equip.'+id)
    this.p.hp=Math.min(this.p.hp,hpMax(this.s))
  }
  warp(dest:string) {
    if(this.menu!=='travel'||!this.g.warp(dest))this.fail('Warp unavailable '+dest)
    this.stepLog('warp.'+dest)
    this.menu=''
    this.ready()
  }
  store(item:string,forge=false){
    if(this.menu!=='shop')this.fail('Not in the shop')
    let ok=forge?this.g.forge(item as any):this.g.buy(storeItems.findIndex(r=>r.id===item))
    if(!ok)this.fail('Cannot buy/forge '+item)
    this.stepLog((forge?'forge.':'buy.')+item)
  }
  choice(id:string){
    const c=this.command
    if(this.menu!=='final'||c?.type!=='final'||!this.g.finales(c.key==='duetChoice').includes(id))this.fail('Unavailable ending '+id)
    this.menu=''
    this.g.ending(id);this.stepLog('choice.'+id)
    if(id==='ferry'){
      if(!this.g.travel)this.fail('Ferry unavailable')
      this.ready()
    }else{
      this.receive()
      if(!this.s.endings.includes(id)||this.command?.type!=='scene')this.fail('Missing ending '+id)
      this.menu='' // Continue exploring after the credits
    }
  }
  // Steer with real D-pad directions. No edits to water/hero state.
  swim(x:number,y:number,attack=false){
    const p=this.p,room=this.id
    const aim=(dist:number,v:number,neg:number,pos:number)=>{
      if(Math.abs(dist)<1.53||dist*v>0&&Math.abs(dist)<v*v/5460+1.08)return 0
      return dist>0?pos:neg
    }
    for(let j=0;j<430;j++){
      if(room!==this.id||this.g.travel)return
      const dx=x-p.x,dy=y-p.y
      if(Math.abs(dx)<3&&Math.abs(dy)<3&&Math.hypot(p.vx,p.vy)<19&&!p.hurt&&!p.rush)return
      let bits=p.swim?aim(dx,p.vx,K.left,K.right)|aim(dy,p.vy,K.up,K.down):this.runIn(x)
      if(attack&&p.swim)bits|=K.attack
      this.frame(bits)
    }
    this.fail('Cannot swim to '+x+','+y)
  }
  waterKick(d:number,u:number){
    const p=this.p
    this.until(()=>!p.rushCD&&!p.hurt&&!(this.held&K.dash),0,80,'Ram unavailable')
    const bits=horizontal(d)|(u>0?K.down:u<0?K.up:0)
    if(!p.swim)this.fail('Not in pool')
    this.frame(bits|K.dash)
    this.until(()=>!p.rush,bits,41,'Ram incomplete')
  }
  respond(){
    const g=this.g
    if(!g.lockScore)this.fail('The bell did not receive a reply')
    this.until(()=>{
      const a=g.lockScore
      return !!a&&a.age>a.turn&&this.p.x-a.x<30
    },0,190,'No flash at the bell')
    this.tap(K.parry)
    this.until(()=>!g.lockScore,0,180,'No answer')
    this.ready()
  }
  learn(){
    this.interact('drill')
    const g=this.g,guard=g.lesson?.drill==='return'
    if(!g.lesson)this.fail('Practice did not start')
    for(let j=0;j<1150&&g.lesson;j++){
      let bits=0
      if(guard){
        const q=g.shots.find(o=>o.owner==='school.lesson'&&!o.fromHero&&o.life>0)
        if(q&&q.x-this.x<43&&q.x>this.x&&!this.p.parry&&this.p.parryCD<=0)bits=K.parry
      }else{
        const a=this.p.swing
        if(a&&a.t>a.duration*.61&&a.t<a.duration*.91&&g.time<g.rhythmEnd&&g.time>=g.rhythmNext&&!g.swapBuffer)bits=K.swap
        if(!a&&g.time>=g.rhythmNext&&this.p.parry===0)bits=K.attack
      }
      this.frame(bits)
    }
    this.ready();this.idle(3)
    if(g.lesson||!this.s.flags[guard?'pupil':'concert'])this.fail('Practice not cleared')
  }
  returnSword(){
    const hilt=this.g.partner?.hilt
    if(!hilt)this.fail('Missing sword')
    if(Math.abs(this.x-hilt.x)>32)this.walk(hilt.x)
    this.interact('friend')
    if(!this.s.flags.returnedSword)this.fail('Sword not returned')
  }
  reeds(){
    if(this.menu!=='reeds')this.fail('Missing invitation')
    const a=new Reeds(this.g.settings,this.s.mode==='story')
    let held=0
    // Record the drill inputs just like the main route. The time spent
    // here is not added to the journey or the world AI clock.
    for(let i=0;i<2600&&!a.finished;i++){
      const bits=a.wait<.143&&a.wait>.057?[K.parry,K.dash,K.attack][a.round]:0
      a.step({axis:0,press:bits&~held,release:held&~bits,held:bits})
      this.stepLog(bits)
      held=bits
    }
    if(!a.finished||!a.perfect)this.fail('Missed a movement')
    this.g.endReeds(a.perfect)
    this.menu=''
    this.receive()
    this.held=0
  }
  // The game still exposes Miro as the camera target while Fei acts.
  // Steer with the same acceleration-aware braking as ordinary walking.
  swapPerson(){
    const d=this.g.duo
    if(!d)this.fail('No gate in this room')
    const side=d.top
    this.tap(K.art)
    this.until(()=>side!==d.top,0,25,'Control did not pass to partner')
  }
  friendAt(x:number,hop=false,stab=false){
    const g=this.g,d=g.duo
    if(!d?.top)this.fail('First pass control to Fei')
    const a=d.fei
    if(hop&&this.held&K.jump)this.idle(1)
    for(let j=0;j<270;j++){
      if((!hop||j>4)&&Math.abs(a.x-x)<2.7&&Math.abs(a.vx)<15&&a.grounded&&!a.dash&&!g.timeStop){
        if(hop)this.idle(1)
        return
      }
      const brake=a.vx*Math.abs(a.vx)/(a.grounded?6540:2360),dist=x-a.x
      let bits=Math.abs(dist)<1.54||brake*dist>0&&Math.abs(dist)<Math.abs(brake)+1?0:horizontal(dist)
      if(hop)bits|=K.jump
      if(stab&&j===7)bits|=K.attack
      this.frame(bits)
    }
    this.fail('Fei at '+r(a.x)+','+r(a.y)+' wanted '+x)
  }
  run(ops:string){
    for(const token of ops.trim().split(/\s+/).filter(Boolean)){
      const m=token.match(/^(\D+?)(-?[0-9]+)?(?:,([0-9]+))?(?:,([0-9]+))?(?:,([0-9]+))?$/)
      const [k,number,more,hold,waypoint]=m?m.slice(1):[token]
      const n=Number(number)||0
      this.current=token
      this.recent.push(token+':'+r(this.x)+','+r(this.y))
      if(process.env.TRACE===this.id||process.env.TRACE==='all')console.log(token.padStart(12),this.summary())
      if(token.startsWith(':')){
        if(this.id!==token.slice(1))this.fail('Expected room '+token.slice(1))
      }else if(token.startsWith('!')){
        if(!this.s.flags[token.slice(1)])this.fail('Missing flag '+token.slice(1))
      }else if(token.startsWith('@')){
        this.interact(token.slice(1)||undefined)
      }else if(token.startsWith('wear.'))this.equip(token.slice(5) as Gear)
      else if(token.startsWith('warp.'))this.warp(token.slice(5))
      else if(token.startsWith('buy.'))this.store(token.slice(4))
      else if(token.startsWith('choice.'))this.choice(token.slice(7))
      else if(token.startsWith('tune.'))this.store(token.slice(5),true)
      else switch(k){
        case 'w':case 'm':this.walk(n,false);break
        case 'a':this.walk(n,true);break
        case 'pass':this.swapPerson();break
        case 'walk':case 'hop':case 'stab':this.friendAt(n,k!=='walk',k==='stab');break
        case 'practice':this.learn();break
        case 'answer':this.respond();break
        case 'cipher':{
          this.press(K.up|K.attack);this.idle(73)
          this.press(K.attack);this.idle(36)
          this.press(K.down|K.attack);this.idle(21)
          this.fourth()
          break
        }
        case 'fourth':this.fourth();break
        case 'sword':this.returnSword();break
        case 'reeds':this.reeds();break
        case 'R':this.exit(1);break
        case 'L':this.exit(-1);break
        case 'r':this.exit(1,false);break
        case 'l':this.exit(-1,false);break
        case 'v':this.drop();break
        case 'P':this.slam();break
        case 'i':this.idle(n||5);break
        case 'g':this.dodge(n);break
        case 'x':this.frame(K.attack|(n>0?K.right:n<0?K.left:0),Math.abs(n)||18);this.idle(1);break
        case 'b':this.frame(horizontal(n),Math.abs(n));break
        case 'z':this.cast(n,false);break
        case 'y':this.cast(n,true);break
        case 'h':case 'u':this.hook(sign(n),Math.abs(n),k==='u');break
        case 'W':case 'j':case 'J':case 'H':case 'D':case 'd':
          this.jump(n,k,Number(more)||0,Number(hold)||0,Number(waypoint)||0);break
        case 'pin':case 'recall':{
          this.ready()
          const g=this.g
          this.until(()=>g.needleCool<=0)
          this.tap(K.trace)
          if(!!g.trace!==(k==='pin'))this.fail('Could not '+k)
          break
        }
        case 's':case 'sw':this.swim(n,Number(more),k==='sw');break
        case 'fin':this.waterKick(n,0);break
        case 'oar':this.waterKick(0,n);break
        case 'dr':this.frame((n>0?K.down:K.up),Math.abs(n));break
        case 'sail':{
          this.ready()
          if(this.held&K.jump)this.idle(1)
          this.frame(K.jump,Number(more)||58)
          this.until(()=>this.p.grounded||!!this.g.travel,()=>this.runIn(n)|K.jump,165,'Wind falloff')
          this.idle(1)
          break
        }
        case 'heal':this.drink();break
        case 'boss':this.fight();break
        case 'debug':console.log(this.summary(),this.p.floor?.id,this.g.focus);break
        case 'skip':this.menu='';break
        default:this.fail('Unknown operation '+token)
      }
    }
    return this
  }
  fight(){
    const g=this.g,p=g.p,m=this.boss
    if(!m)this.fail('Missing boss')
    const begin=this.tick,dmg=this.damage
    this.until(()=>g.fight,0,38,'Battle start')
    this.guard=0
    for(let i=0;i<9000&&!g.victory&&g.fight;i++){
      const bits=this.battle(m,i)
      this.frame(bits)
    }
    if(!g.victory)this.fail('Boss not defeated')
    const sec=((this.tick-begin)/120).toFixed(1)
    if(this.verbose)console.log('BOSS',m.kind,sec,'sec, damage',this.damage-dmg,'hp remaining',p.hp,'Lv'+this.s.level,this.s.weapon)
    for(let j=0;g.victory>0&&j<364;j++)this.press(0)
    if(g.victory>0)this.fail('Victory timed out')
    if(!this.menu)this.idle(3)
  }
  battle(m:Mob,i:number){
    const g=this.g,s=g.s,p=this.p
    if(g.timeStop>0)return this.held
    const dx=m.x-p.x,dy=p.y-m.y,dist=Math.abs(dx)
    const dir=sign(dx),h=horizontal(dir)
    const fly=monsters[m.kind].fly
    const w=weapons[s.weapon],reach=w.reach+m.w/2, close=dist<=reach-12
    let button=dist>reach-21||p.face!==dir?h:0
    const danger=m.state==='wind'&&m.next-m.time<.09
    const adjust=!['basic','heal','cast'].includes(this.pattern)
    if(this.guard>0)this.guard--
    if(adjust&&s.weapon==='dirge'&&m.kind==='chilong'&&!p.hurt&&!p.drink){
      // The hook-shaped dive reaches the far edge of the raised guard
      // after the first contact cue. Hold the riposte for the actual dive.
      if(m.act===0&&dist<122&&m.glow===1&&m.state==='wind'&&m.next-m.time<.103)return h
      if(m.act===0&&m.state==='attack'&&m.contact===1&&dist<81&&p.parryCD<=0)return h|K.parry
      // A single dash ends inside the 0.34s crest. Save the second jump
      // until the first has peaked, keeping dry above the fire line.
      if(m.act===4||m.act===2){
        const flame=g.zones.find(z=>z.owner===m.id&&z.kind==='cinder'&&z.h>44&&z.life>0&&!z.triggered)
        if(flame&&flame.delay<.297&&flame.y>0){
          if(p.grounded||p.vy>=16&&!p.wings)return this.held&K.jump?h:h|K.jump
          return h|(this.held&K.jump)|(close&&dy> -22?K.attack:0)
        }
      }
    }
    if(adjust&&p.hurt<=0&&!p.drink&&!p.dash){
      const intercept=g.shots.some(q=>!q.fromHero&&q.parryable&&q.delay<=0&&Math.abs(q.x-p.x+q.vx*.036)<21&&Math.abs(q.y-p.y+21+q.vy*.036)<24)
      if(p.parryCD<=0&&!(this.held&K.parry)&&(intercept||danger&&m.glow===1&&dist<121)){
        return h|K.parry
      }
      const hazard=g.zones.some(z=>!z.player&&!z.parryable&&!z.triggered&&z.age>=z.delay-.14&&p.x>z.x-4&&p.x<z.x+z.w+4&&p.y>z.y&&p.y<z.y+z.h+42)
      if((hazard||danger&&m.glow===2&&dist<102)&&p.inv<=0&&!p.dashCooldown&&(p.grounded||s.flags.drift&&!p.dashAir)){
        const go=p.x<100?1:p.x>380?-1:dir
        return K.dash|horizontal(go)
      }
    }
    if(p.hp<hpMax(s)*.42&&p.vials&&!p.swing&&!p.drinkCD&&!p.drink&&!(this.held&K.heal)){
      if(adjust||this.pattern==='heal')return K.heal
    }
    if(fly&&dy>42){
      if(p.grounded&&dist<124&&!p.drink&&!(this.held&K.jump))button|=K.jump
      if(this.held&K.jump&&!p.grounded)button|=K.jump
    }
    if(dy>40&&dist<35&&dy<64)button|=K.up
    if(dy>55&&fly&&p.vy>=0&&!p.grounded&&!p.wings&&s.flags.wing&&dist<77){
      if(this.held&K.jump)button&=~K.jump
      else button|=K.jump
    }
    // The ember columns are at 25, 60, 95, 130 and 165 px. Use the spell
    // where a large grounded target can touch several of them, and keep
    // the sword's riposte when there is already an opening.
    const furnace=s.art==='ember'&&p.counter<=0&&dy<69&&dist>=36&&dist<=153&&p.face===dir
    if(this.pattern==='magic'||this.pattern==='cast'||adjust&&(s.art==='ember'?furnace:!close&&dist>reach+40||fly&&dy>54&&dist>93)){
      if(p.mp>=cost(s)&&!p.spellCD&&!p.swing&&!p.drink&&!(this.held&K.art)&&m.state!=='change')return h|K.art|(dy>86&&dist<133?K.up:0)
    }
    if(p.counter>0&&dist<reach+28)return h|K.attack
    if((close&&dy<51&&dy> -m.h-7||dist<35&&dy>34&&dy<73)&&!p.drink&&m.safe<=.048)button|=K.attack
    return button
  }
}

