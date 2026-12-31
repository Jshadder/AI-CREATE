import {type Fourth,pane,foilX,noteY,ink,assistance,lastGap} from './fourth.ts'
import type {Game} from './game.ts'
import type {Stage} from './ui.ts'
import {type Ctx,diamond,rect,ln,ring,ellipse,figure,gradient,dot,glow,star,sprite,polygon,snap} from './draw.ts'
import {keyText,C,rule} from './letter.ts'
import {setting} from './metal.ts'
import {sat,mod,smooth} from './math.ts'

const seq=(g:Game,a:Fourth)=>g.time-a.last
// Contact is the third drawing of five. Both sides start lifting the foil
// two frames before the tap, including on fast/slow mixed calls.
export function tapCel(g:Game,a:Fourth){
  const d=a.next-g.time
  const i=a.count<3&&d<.143?a.count:a.count-1
  const age=i===a.count?-d:seq(g,a)
  if(a.done)return 67
  if(i<0||age>=.223||a.late&&a.count===0&&d>=.143)return a.duel?12:Math.sin(g.animTime*3.4)>.2?0:1
  const step=age<-.07?0:age<0?1:age<.09?2:age<.138?1:3
  return (a.duel?28:56)+(2-a.notes[i])*4+step
}
export function oldGlass(c:Ctx,g:Game,t:number){
  const a=g.fourth,y=222,p=g.p
  // A second point of light on the other side of a narrow condensation line.
  c.save()
  ln(c,pane,19,pane,222,gradient(c,0,20,0,222,'#ffdca300','#fff1c288','#ffefdfa8','#f9daac74'),.74)
  for(let j=0;j<14;j++){
    const u=mod(j*.271+t*(.09+(j%4)*.012),1)
    const x=pane+(j%2?1.53:-1.67),y=48+u*165
    dot(c,x,y,(j%3+2)*.156,'#fff7dcbc')
    ln(c,x,y-4,x,y,gradient(c,x,y-4,x,y,'#eeecff00','#ffedb9ad'),.33)
  }
  const low=!a&&Math.abs(p.x-205)>83
  // Follow the different lunge lengths instead of sliding the blade
  // sideways through the bright seam. The travel ends *before* contact.
  const d=a?a.next-g.time:0,age=a?seq(g,a):0
  const level=a?.notes[a.count===3||d>.184?a.count-1:a.count]
  const reach=level===undefined||!a||a.done?37:37+(foilX(level)-37)*(
    a.count<3&&d<=.184?smooth((.184-d)/.169):1-smooth((age-.09)/.093))
  const x=snap(a?pane+(p.x>pane?-reach:reach):277)
  const f=x>pane?-1:1
  const opacity=a?.92:(g.s.flags.safeHarbor?.81:.34)+.14*Math.sin(t*2.6)
  if(a||!low||g.s.flags.cipher||g.s.flags.safeHarbor){
    const cel=a?tapCel(g,a):Math.sin(t*3.69)>.1?0:1
    const name='fei'+cel
    ellipse(c,x,y,12,1.62,'#0207189e')
    glow(c,x,y-28,48,'#f5608c',opacity*.38)
    c.save()
    c.globalAlpha*=(Math.abs(p.x-x)<18?.33:1)*opacity
    if(g.s.flags.safeHarbor)figure(c,name,x,y,f,1,.268)
    else{
      sprite(c,name,x,y,f,1,undefined,.79)
      sprite(c,name,x,y,f,1,'#b4f8ff',.17)
      const shine=y-68+mod(t*.54,1)*73
      c.save();c.beginPath();c.rect(x-43,shine,86,2.34);c.clip()
      sprite(c,name,x+1,y,f,1,'#c5ffff',.65)
      c.restore()
    }
    c.restore()
  }
  if(!a){
    const lit=g.s.flags.cipher
    const col=lit?'#a4fbeb':'#ffd491'
    const X=205,Y=174+Math.sin(t*2.3)
    const pulse=mod(t*1.72,5.2)
    glow(c,X,Y,16,col,.5)
    diamond(c,X,Y,3.51,'#2a152c',col,.69,1.58)
    star(c,X,Y,2.3,'#fffed2',.03)
    if(pulse<3)ring(c,X,Y,5+8*mod(pulse,1),col+'9f',.69)
  }else if(!a.done&&(a.notes.length<3||!a.count&&a.next-g.time>.3)){
    for(let i=0;i<3;i++){
      const n=a.notes[a.notes.length-1],y=noteY(i)
      const u=n===i?sat(1-seq(g,a)*3.6):0
      glow(c,pane,y,10,ink[i],.39+.53*u)
      diamond(c,pane,y,2+u*1.4,u>0?ink[i]:'#101c2f',ink[i],.68,1.42)
    }
  }
  c.restore()
}
function jewels(c:Ctx,g:Game,a:Fourth,y:number){
  const now=g.time,keep=a.count===3&&a.next-now<lastGap&&!a.done
  const echo=a.count>0||a.notes.length===3&&now-a.last>.4
  const x=240-37.5
  const alpha=a.duel?sat(g.fightTime*6):1
  c.save();c.globalAlpha*=alpha
  const back=gradient(c,x-38,0,x+115,0,'#0a0e2000','#0b0e22ed','#0b101fee','#0e1021e3','#0e102000')
  rect(c,x-38,y-19,151,38,back)
  for(let j=-1;j<=1;j++)ln(c,x-17,y+j*6,x+92,y+j*6,gradient(c,x-17,0,x+92,0,'#91765300','#ffe6a7ac','#e1b484b6','#e9a35c00'),.48)
  for(let i=0;i<4;i++){
    const X=x+i*25,d=i===3
    const n=d?3:a.notes[i],done=d?!!a.done:i<(echo?a.count:a.notes.length)
    const Y=y+(d||n===undefined?0:(1-n)*6)
    const col=d?a.done?'#b8ffd1':C.gold:n===undefined?'#aa9172':ink[n]
    const lit=!d&&i===(echo?a.count:a.notes.length)-1?sat(1-seq(g,a)*4.6):0
    if(d){
      const k=keep?sat(1-(a.next-now)/lastGap):0
      const flash=k===1||done
      if(keep||done){
        glow(c,X,Y,12+k*9,col,.47+k*.29)
        ring(c,X,Y,7.65+(1-k)*14,flash?'#fffbe7':col,1)
      }
      ring(c,X,Y,6.13,'#04081d',2.63)
      ring(c,X,Y,6.41,flash?'#ffffc6':'#ddb582',.65)
      setting(c,X,Y,3.66,done?'#cbffe4':flash?'#ffdf60':'#ab805c',1.18)
      if(flash)star(c,X,Y,7.37,'#fffde5',now*6)
    }else{
      const r=4.5+lit
      if(done)glow(c,X,Y,14,col,.36+.55*lit)
      diamond(c,X,Y,r+1.23,'#04081b',done?C.gold:'#9c805c',.55,1.21)
      diamond(c,X,Y,r-.42,done?col:'#15162a',col,.69,1.23)
      if(done)star(c,X,Y,r*.8,'#fff9eb',.22)
      if(lit)ring(c,X,Y,r+9*(1-lit),col,.86*lit)
      if(i<2&&a.gaps[i]!==undefined){
        for(let j=0;j<=a.gaps[i];j++)dot(c,X+12.5+(j-.5*a.gaps[i])*2.6,y,1.02,col)
      }
      if(n!==undefined&&i===a.count&&echo)polygon(c,[X-2.6,Y-11,X+2.6,Y-11,X,Y-8.2],C.vellum)
    }
  }
  c.restore()
}
export function glassStaff(ui:Stage){
  const {g,pad,view:c}=ui,a=g.fourth
  if(!a)return
  const ask=a.notes.length<3
  jewels(c,g,a,a.duel?44:96)
  if(a.done)return
  const wait=assistance(g,a)
  const cue=ask?'{attack} 敲三下   ·   可配合 {up} 或 {down} 改变剑位':
   a.late&&a.count===0?'再听一遍   ·   '+(wait?'按住 {parry} 等金环合拢':'第四拍按 {parry}'):
    a.duel&&!g.settings.hint?'':(wait?'按住 {parry}  等绯的第四拍':'金环合拢时按 {parry}   ·   接第四拍')
  if(!cue)return
  const y=a.duel?72:248
  const size=a.duel?8:8.65
  const w=keyText(c,cue,pad,0,0,size,C.vellum,'center',301,false,'field')+31
  const left=240-w*.5
  rect(c,left-20,y-11,w+40,22,gradient(c,left-20,0,left+w+20,0,'#0a081700','#060a1bed','#0a1020f4','#070c1bef','#09091800'))
  if(!a.duel){rule(c,left,y-11,w);rule(c,left,y+11,w,C.edge)}
  keyText(c,cue,pad,240,y,size,C.vellum,'center',301,true,'field')
}
