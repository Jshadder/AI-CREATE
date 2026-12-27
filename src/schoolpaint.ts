import type {Game} from './game.ts'
import type {ObjectDef} from './model.ts'
import type {Stage} from './ui.ts'
import type {Ctx} from './draw.ts'
import {C,keyText,text,rule} from './letter.ts'
import {R,rect,stroke,diamond,dot,line,ln,star,icon,sprite,ellipse,glow,ring,gradient,polygon} from './draw.ts'
import {onTime} from './cadence.ts'
import {W,mod,sat,TAU} from './math.ts'
export function workshopProp(c:Ctx,g:Game,o:ObjectDef,t:number){
  const {x,y}=o
  const brass=o.style==='return',a=g.lesson,done=g.s.flags[brass?'pupil':'concert']
  const col=done?'#adffdd':'#ffdea5',hot=a&&a.blink>0
  const bronze='#ca883b',ink='#120e22',blue='#408591'
  if(o.kind==='drill'){
    ellipse(c,x,y-2,24,3,'#060b1bcd')
    rect(c,x-20,y-3,40,2,bronze)
    for(let d of [-1,1]){
      diamond(c,x+18*d,y-2,3.5,'#6e3b24',col,1,.51)
      line(c,x+10*d,y-3,x+6*d,y-6,bronze)
      line(c,x+10*d,y-3,x+6*d,y,col)
    }
    rect(c,x-4,y-4,8,3,col)
    glow(c,x,y-3,29,col,.38)
    if(!a){
      const sy=y-23+3*Math.sin(t*3.17)
      glow(c,x,sy,26,col,.53)
      diamond(c,x,sy,13,ink,bronze,.82)
      diamond(c,x,sy,11,'#30263a',col,.69)
      icon(c,brass?6:44,x,sy,12)
      star(c,x,sy-15,3.35,col,t)
    }
    return
  }
  ellipse(c,x,y,27,4,ink)
  for(const d of [-1,1]){
    rect(c,x+19*d-3,y-57,7,56,ink)
    rect(c,x+19*d-2,y-55,4,52,'#713b29')
    rect(c,x+19*d-2,y-52,1,49,bronze)
    for(let i=0;i<3;i++)rect(c,x+19*d-3,y-51+i*23,7,2,bronze)
    rect(c,x+19*d-5,y-5,10,5,ink)
    rect(c,x+19*d-4,y-4,8,2,bronze)
    polygon(c,[x+19*d,y-61,x+25*d,y-67,x+22*d,y-59,x+13*d,y-52],'#a26426','#e89646',1)
  }
  rect(c,x-27,y-59,54,7,ink)
  rect(c,x-26,y-58,52,4,'#a54e31')
  rect(c,x-27,y-59,54,1,'#eeb471')
  for(let i=-2;i<=2;i++)diamond(c,x+i*10,y-56,1.65,col)
  for(let i=0;i<12;i+=3){rect(c,x-1,y-53+i,2,2,bronze)}
  sprite(c,'objects3',x+(hot?Math.sin(t*41)*2:0),y-6,1,.98)
  if(brass){
    sprite(c,'cat',x,y-59,1,1)
    line(c,x-8,y-62,x-15,y-60+2*Math.sin(t*4),'#0d0c1c')
    if(hot)star(c,x+10,y-76,5,col)
    rect(c,x-11,y-28,21,10,ink)
    rect(c,x-12,y-27,22,6,bronze)
    ellipse(c,x-9,y-24,5,7,col);ellipse(c,x-9,y-24,4,5,ink)
    if(a&&a.next-a.age<.38)glow(c,x-10,y-24,26,col,.82)
  }else{
    for(const d of [-1,1]){
      const sx=x+d*22,sy=y-42
      for(let j=0;j<13;j++)rect(c,sx,sy+j,3,15,blue)
      diamond(c,sx+1,sy+13,3,col)
      diamond(c,sx+1,sy+26,3,bronze)
    }
  }
  if(hot){
    glow(c,x,y-25,36,'#ffb628',a.blink*1.3)
    star(c,x,y-26,9.4,col,t)
  }
}
export function beatCue(c:Ctx,g:Game,t:number){
  if(!onTime(g))return
  const p=g.p,d=p.face,x=p.x+d*(p.crouch?28:23),y=p.y-(p.crouch?12:27)
  const v=sat((g.rhythmEnd-g.time)/.18)
  ring(c,x,y,5+v*8,'#ffe786',.98)
  glow(c,x,y,22,'#ffc041',.62)
  star(c,x,y,9.64,'#fff6bd',t*1.42,.16)
  star(c,x,y,5.42,'#ffffff',t*1.42+.84,.13)
}
export function practiceHelp(ui:Stage){
  const {g,view:c,pad}=ui,a=g.lesson
  if(!a)return
  const guard=a.drill==='return',goal=guard?3:2
  const tick=g.shots.find(q=>q.owner==='school.lesson'&&!q.fromHero)
  const now=guard?!!tick&&tick.x-g.p.x<65&&tick.x>g.p.x+9:onTime(g)
  const hint=a.tip>0?a.text:guard?'等金珠进入框内，按 {parry} 格返。':'向右按 {attack} 击钟，金光亮起时按 {swap} 换装。'
  c.save()
  const col=now?'#fff6ae':C.silver
  rect(c,96,47,288,40,gradient(c,96,47,384,47,'#040c1900','#070b1aed','#090c1af5','#070b1aed','#060c1b00'))
  rule(c,150,48,180,C.edge)
  text(c,guard?['格返 · 慢板','格返 · 行板','格返 · 快板'][a.score]:'二重奏 · 合鸣',218,59.5,9.22,C.gold,'center',104)
  const n=guard?3:2
  for(let i=0;i<n;i++){
    const x=259+i*13
    if(i<a.score)glow(c,x,59,11,C.gold,.47)
    diamond(c,x,59,4.38,i<a.score?'#fff68c':'#0c1730',C.gold,.77,1.14)
  }
  keyText(c,hint,pad,240,75,8.8,col,'center',278)
  if(guard){
    const dir=g.p.face,x=g.p.x+19,y=g.p.y-34
    stroke(c,x,y,43,23,now?'#fff9bc':'#edc485',.88)
    rect(c,x,y,43,23,now?'#ffe58053':'#e8b97125')
    if(now)star(c,x+21,y-5,6,col)
  }
  rect(c,151,239,178,19,'#050b1cba')
  keyText(c,'{use} 停止练习    ·    也可直接离开',pad,240,248.4,7.86,C.sub,'center',169)
  c.restore()
}

