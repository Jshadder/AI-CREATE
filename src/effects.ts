import type {Material} from './remains.ts'
import type { Remains,Afterimage,AudioEvent,FxKind,Hero,Msg,Particle,Pop,Settings } from './model.ts'
import { W,H,TAU,clamp,lerp,sat,sign,rnd,DT } from './math.ts'
import { Camera } from './physics.ts'

export type TouchKind='hit'|'counter'|'block'|'critical'|'magic'|'parry'|'duet'
export interface Contact{
  x:number;y:number;dir:number;age:number;life:number;type:TouchKind
  material:Material;color:string;strong:boolean
}

const rand=Math.random
export class Effects {
  fx:Particle[]=[]
  trail:Afterimage[]=[]
  remains:Remains[]=[]
  contacts:Contact[]=[]
  wakes:{x:number;y:number;age:number;power:number;direction:number}[]=[]
  ripple(x:number,y:number,power=1,direction=0){
    if(this.wakes.length>=5)this.wakes.shift()
    this.wakes.push({x,y,age:0,power,direction})
  }
  pops:Pop[]=[]
  sounds:AudioEvent[]=[]
  toasts:Msg[]=[]
  camera=new Camera()
  controller:{strength:number,ms:number}|null=null
  screen={color:'#eebb99',t:0,duration:0,alpha:0}
  timeStop=0
  slow=0
  red=0
  saveFlash=0
  settings:Settings
  private recycled: Particle[]=[]
  constructor(settings:Settings){this.settings=settings}
  clearEffects(){
    this.wakes.length=0
    this.pops.length=0
    this.trail.length=0
    this.remains.length=0
    this.contacts.length=0
    this.fx.length=0
    this.timeStop=this.slow=this.screen.t=this.red=0
    this.camera.shock=0
  }
  vibrate(strength:number,ms:number){
    if (!this.settings.vibration)return
    if(!this.controller||this.controller.strength<strength)this.controller={strength,ms}
  }
  flash(color:string,alpha=.28,duration=.13) {
    if(this.screen.t>0&&this.screen.alpha*this.screen.t/this.screen.duration>alpha)return
    this.screen={color,t:duration,duration,alpha:alpha*this.settings.flash}
  }
  freeze(seconds:number){this.timeStop=Math.max(this.timeStop,seconds)}
  shake(n:number){this.camera.bump(n,this.settings.shake)}
  pop(x:number,y:number,text:string,color='#fff2ce',size=9,vx=0,life=.72) {
    if(this.pops.length>=48)this.pops.shift()
    if(/^(?:◆ )?\d+$/.test(text)){
      // Cross-stagger adjacent numbers, especially poison and the notes
      // of a multi-hit art. Don't change the RNG sequence of the fight.
      let hits=0
      for(const n of this.pops)if(n.age<.29&&Math.abs(n.x-x)<19&&Math.abs(n.y-y)<31)hits++
      x+=hits?((hits%2?1:-1)*Math.min(19,hits*7)):0
      y-=11+(hits%3)*5
      vx+=(hits%2?10:-1)
    }
    if(text[0]==='−')y-=9
    this.pops.push({x,y,text,color,size,age:0,life,vx,vy:-27})
  }
  gainNumber(x:number,y:number,value:number,kind:'hp'|'mp',large=false){
    const old=this.pops.find(n=>n.icon===kind&&n.age<.245)
    if(old){
      old.text='+'+(Number(old.text)+value)
      old.x=x;old.y=Math.min(old.y+4,y);old.age=.035
      old.size=Math.max(old.size,large?10.5:8.76)
      return
    }
    this.pop(x,y,'+'+value,kind==='hp'?'#91ffbd':'#96dbff',large?10.8:8.21,kind==='hp'?-11:18,large?.86:.69)
    this.pops[this.pops.length-1].icon=kind
  }
  sound(name:string,x?:number,vol=1,pitch=1) {
    if(this.sounds.length>38)return
    const pan=x==null?0:clamp((x-this.camera.x-W*.5)/(W*.55),-.86,.86)
    this.sounds.push({name,pan,vol,pitch,x})
  }
  toast(title:string,desc='',icon='',life=2.25,tone?:string){
    if(this.toasts.some(t=>t.title===title&&t.age<.15))return
    if(this.toasts.length>=4)this.toasts.shift()
    this.toasts.push({title,desc,icon,age:0,life,tone})
  }
  particle(kind:FxKind,x:number,y:number,color:string,size:number,life:number,vx=0,vy=0,g=0,drag=0,angle=0,spin=0,variant=0,under=false){
    if(this.fx.length>=420 || (x<this.camera.x-100||x>this.camera.x+W+100||y<this.camera.y-140||y>this.camera.y+H+100))return
    const p=this.recycled.pop() || {} as Particle
    p.kind=kind;p.x=x;p.y=y;p.color=color;p.size=size;p.life=life;p.vx=vx;p.vy=vy;p.g=g;p.drag=drag;p.angle=angle;p.spin=spin
    p.variant=variant;p.under=under;p.age=0
    this.fx.push(p)
  }
  burst(x:number,y:number,color:string,n=10,speed=95,kind:FxKind='star',direction=-Math.PI/2,spread=TAU,gravity=115,size=2,life=.36,under=false){
    const count=Math.round(n*this.settings.particles*(this.settings.light?.45:1))
    for(let i=0;i<count;i++){
      const a=direction+(rand()-.5)*spread
      const v=speed*(.28+rand()*.94)
      const l=life*(.5+rand()*.81)
      this.particle(kind,x+rand()*3-1.5,y+rand()*4-2,color,size*(.5+rand()*.8),l,Math.cos(a)*v,Math.sin(a)*v,gravity,kind==='streak'?3:.88,a,(rand()-.5)*12,i%4,under)
    }
  }
  ring(x:number,y:number,color:string,size=23,life=.32,variant=0) {
    this.particle('ring',x,y,color,size,life,0,0,0,0,0,0,variant)
  }
  dust(x:number,y:number,n:number,v:number,dir=0,color='#cfcecd'){
    const count=Math.round(n*this.settings.particles*(this.settings.light?.45:1))
    for(let i=0;i<count;i++){
      const dx=v*(dir?dir*(.25+rand()*.95):(rand()-.5)*1.65)
      this.particle('dust',x+(rand()-.5)*9,y-2,color,2+rand()*4,.14+rand()*.19,dx,-6-rand()*23,-22,4,0,0,i%3,true)
    }
  }
  ghost(p:Hero,color:string,life=.17) {
    this.trail.push({x:p.x,y:p.y,pose:p.pose,frame:p.age,face:p.face,life,age:0,color,hold:p.run})
  }
  impact(x:number,y:number,dir:number,color:string,strong=false,material:Material='iron',type:TouchKind='hit'){
    if(this.contacts.length>=22)this.contacts.shift()
    const life=type==='parry'?.282:type==='block'?.24:strong?.22:.168
    this.contacts.push({x,y,dir,color,strong,material,type,life,age:0})
    const a=dir>0?-.39:Math.PI+.39
    this.burst(x,y,color,strong?6:3,strong?169:137,'streak',a,1.9,173,1.05,.178)
    this.burst(x,y,'#fff6c8',strong?4:2,81,'glint',a,4.31,143,1.19,.296)
  }
  updateFx(dt:number){
    this.screen.t=Math.max(0,this.screen.t-dt)
    this.red=Math.max(0,this.red-dt)
    for(let j=this.wakes.length-1;j>=0;j--)if((this.wakes[j].age+=dt)>.76)this.wakes.splice(j,1)
    this.saveFlash=Math.max(0,this.saveFlash-dt)
    for(let i=this.pops.length-1;i>=0;i--){
      const p=this.pops[i]
      p.age+=dt;p.y+=p.vy*dt;p.x+=p.vx*dt;p.vx*=1-dt*3;p.vy+=dt*26
      if(p.age>=p.life)this.pops.splice(i,1)
    }
    for(let i=this.fx.length-1;i>=0;i--){
      const p=this.fx[i]
      p.age+=dt
      if(p.age>=p.life){
        const last=this.fx.pop()!
        if(i<this.fx.length)this.fx[i]=last
        this.recycled.push(p)
        continue
      }
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt
      if(p.drag){const f=1-p.drag*dt;p.vx*=f;p.vy*=f}
      p.vy+=p.g*dt
    }
    for(let i=this.contacts.length-1;i>=0;i--)if((this.contacts[i].age+=dt)>=this.contacts[i].life)this.contacts.splice(i,1)
    for(let i=this.remains.length-1;i>=0;i--)if((this.remains[i].age+=dt)>=this.remains[i].life)this.remains.splice(i,1)
    for(let i=this.trail.length-1;i>=0;i--)if((this.trail[i].age+=dt)>=this.trail[i].life)this.trail.splice(i,1)
    for(let i=this.toasts.length-1;i>=0;i--)if((this.toasts[i].age+=dt)>=this.toasts[i].life)this.toasts.splice(i,1)
  }
}

