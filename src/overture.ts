import type {Stage} from './ui.ts'
import type {BossKind} from './model.ts'
import {type Ctx,images,ellipse,dot,gradient,glow,ln,rect,ring,star,clipRect} from './draw.ts'
import {clamp,sat,smooth,TAU,mod} from './math.ts'
import {C,brush,keyText} from './letter.ts'
import {fillet,corners,jewel,glint} from './bookwork.ts'
import {intros} from './story.ts'
import {recollections} from './remembrance.ts'

type Portrait=Exclude<BossKind,'twin'>
interface Scene {file:string;row:number;point:[number,number];tone:string;cue:string}
const scenes:Record<Portrait,Scene>={
  warden:{file:'A',row:0,point:[.311,.471],tone:'#ffca77',cue:'hit.bronze'},
  orchid:{file:'A',row:1,point:[.302,.451],tone:'#ffc1ac',cue:'page'},
  anvil:{file:'B',row:0,point:[.179,.769],tone:'#ff9c52',cue:'forge'},
  siren:{file:'B',row:1,point:[.171,.707],tone:'#8efaff',cue:'chord'},
  scribe:{file:'C',row:0,point:[.41,.802],tone:'#efadff',cue:'page'},
  keeper:{file:'C',row:1,point:[.152,.394],tone:'#ffe485',cue:'watch'},
  prima:{file:'D',row:0,point:[.326,.39],tone:'#ffe6ac',cue:'sew'},
  alcyon:{file:'D',row:1,point:[.61,.807],tone:'#ffdab3',cue:'unsew'},
  lampholder:{file:'trimmer',row:0,point:[.204,.532],tone:'#ffb662',cue:'snip'},
  chilong:{file:'E',row:0,point:[.303,.657],tone:'#fcb177',cue:'glass'},
  eclipse:{file:'E',row:1,point:[.14,.172],tone:'#fff6ad',cue:'time'}
}

// The silvering is shown only at the first speech by the guardian.
// Keeper's prologue and Fei's interactive duel keep their own cuts.
export function plateFor(ui:Stage):Portrait|undefined{
  const p=ui.top
  const k=p.guardian||(p.then==='fight'?ui.g.boss?.kind:undefined)
  if(!k||k==='twin'||!Object.hasOwn(scenes,k))return
  const first=p.lines.findIndex(l=>l.face===(k==='eclipse'?'sea':k))
  if(p.step===first||p.guardian&&p.step>=first)return k as Portrait
}

function atmosphere(c:Ctx,k:Portrait,a:Scene,t:number,intensity:number){
  const {tone,point}=a,x=point[0]*480,y=point[1]*158
  const q=.51-.46*Math.cos(3.71*t)
  glow(c,x,y,18+4*q,tone,.32+.32*q)
  if(k==='eclipse')ring(c,x,y,19.56+q,'#ffdc8b8b',.55)
  else star(c,x,y,1.86+3.97*q,'#ffe9b6',.45+t*.49,.1)
  const weather=k==='warden'||k==='orchid',silk=k==='prima',high=k==='alcyon'
  const n=Math.floor((weather?67:high?29:41)*intensity)
  for(let i=0;i<n;i++){
    const v=mod(i*.3893,1)
    const speed=(weather?1.13:high?.32:k==='anvil'?.63:.116)*(.56+.68*v)
    const u=mod(t*speed+i*.642,1)
    const xx=mod((weather?-.15:high?-1:.026)*u*480+153.765*i+9*Math.sin(t*.7+i),492)-6
    const yy=weather?158*u:high?40+113*mod(i*.4872,1)+16*Math.sin(4*u):158*(1-u)
    c.globalAlpha=.57*Math.sin(Math.PI*u)*(.57+.43*Math.cos(t*1.07+i))
    if(weather)ln(c,xx,yy,xx-2.47,yy+6.2+v*2.5,'#e3f3ff',.72)
    else if(high)ln(c,xx,yy,xx+15.4*v,yy-1.47,'#f7efce',.63)
    else if(k==='siren'){
      ring(c,xx,yy,1+v*1.5,'#aae9ff',.36)
      dot(c,xx-v,yy-1,.49,'#f2ffff')
    }else if(silk&&i%3===0)ellipse(c,xx,158-yy,1.55+v,1.26,'#ff9192',4*t+i)
    else if(i%7===1)star(c,xx,yy,1.3+v,tone,t+v)
    else dot(c,xx,yy,.45+v*.56,tone)
  }
  c.globalAlpha=1
}
export function openingPlate(ui:Stage,k:Portrait){
  const {view:c,top:p,t}=ui,a=scenes[k],image=images[k==='lampholder'?a.file:'keepers'+a.file]
  if(!image)return
  const hide=p.cache.hide
  const y=hide?56:25,h=158
  rect(c,0,0,480,270,gradient(c,0,0,0,270,'#08071beb','#07071cf5','#05081bfc'))
  c.save();clipRect(c,0,y,480,h)
  const sh=image.height*(k==='lampholder'?1:.5)
  c.imageSmoothingEnabled=true
  c.drawImage(image,0,sh*a.row+3,image.width,sh-6,0,y,480,h)
  c.translate(0,y)
  if(!ui.settings.light&&!hide&&ui.settings.particles)atmosphere(c,k,a,t,ui.settings.particles)
  if(!hide&&(!p.guardian||p.step===0)&&!p.full&&!ui.settings.light){
    c.globalAlpha=(1-smooth(p.age*4.3))*.65
    rect(c,0,0,480,h,'#070b1f')
  }
  c.restore()
  for(const z of [y,y+h]){
    ln(c,0,z,480,z,C.rim,.73)
    if(!hide)jewel(c,'mercy',240,z,95,7)
  }
  if(!hide&&!ui.settings.light)glint(c,12,y+h,456,t*.73)
  if(p.cache.announced!==1){
    p.cache.announced=1
    ui.audio.play(a.cue,.54)
  }
}

export function encounter(ui:Stage,k:BossKind){
  const {view:c,s,pad,top:p}=ui
  const memory=k==='twin'?recollections(s).find(v=>v.id==='duel'):undefined
  if(!memory&&k==='twin')return
  if(!memory&&!s.seen['boss.'+k]&&!s.bestiary[k])return
  const open=()=>{
    if(ui.top!==p)return
    if(memory)ui.push('dialogue',{lines:memory.lines,memory})
    else ui.push('dialogue',{guardian:k,lines:intros[k]})
    ui.click('page')
  }
  ui.onPage=open
  const label=pad.device==='touch'?'回看初见':pad.device==='pad'?'{attack} 初见':'{parry} 初见'
  rect(c,282,149,31,11,'#040715d4')
  fillet(c,279,147,35,13)
  keyText(c,label,pad,296.5,153.52,6.93,C.vellum,'center',32,true,'menu')
  ui.hit(215,78,104,86,open)
}
