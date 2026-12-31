import {haunts,observed,pages,sources,type Teacher} from './apprentice.ts'
import type {Stage} from './ui.ts'
import {arts,monsters} from './catalog.ts'
import {mod} from './math.ts'
import {C,keyText,brush,text,paragraph,rule} from './letter.ts'
import {panel} from './letter.ts'
import {jewel,fillet} from './bookwork.ts'
import {diamond,gradient,rect,polygon} from './draw.ts'
import {relic} from './regalia.ts'
import {trySong} from './brasspaint.ts'

export function studyLeaf(ui:Stage,k:Teacher){
  const {s,view:c,top:p}=ui
  const {art,method,test}=sources[k],a=arts[art],known=s.inventory.includes(art)
  const fieldNotes=haunts(s,k),pos=mod(p.cache['place.'+k]||0,fieldNotes.length||1)
  const at=fieldNotes[pos],n=pages(s,k)
  const back=()=>{p.key='';p.age=0;ui.click('page')}
  ui.onBack=()=>{p.key='';p.age=0}
  ui.onMore=back
  ui.onAccept=()=>trySong(ui,art)
  rect(c,214,76,246,62,gradient(c,217,78,440,138,a.color+'23','#18284b15','#070d2100'))
  jewel(c,'plume',435,95,24,8,.68)
  relic(ui,251,108,art,53,p.age<.67?p.age:-1)
  brush(c,a.name,289,94,15.3,a.color)
  text(c,known?'习得  ·  '+(observed(s,k,'!')?method:'三处见闻'):'观招  ·  '+monsters[k].name,289,114,8.79,known?C.mint:C.vellum,'left',154)
  rule(c,221,135,232,C.edge)
  paragraph(c,a.detail,221,146,231,8.58,C.vellum,11.09,2)
  text(c,test,221,174,8.58,C.gold,'left',223)
  text(c,'或在三处击败它   '+n+' / 3',221,188,8.45,C.silver)
  for(let i=0;i<3;i++)diamond(c,418+12*i,188,3.39,i<n?C.mint:'#061630',i<n?C.vellum:C.edge,.72,1.24)
  rule(c,221,200,232,C.edge)
  if(at){
    const choose=(d:number)=>{
      p.cache['place.'+k]=mod(pos+d,fieldNotes.length)
      ui.click('cursor')
    }
    if(fieldNotes.length>1){
      ui.onX=choose
      for(const d of [-1,1]){
        const x=285+d*61
        polygon(c,[x+3*d,218,x-2*d,215,x-2*d,221],C.gold)
        ui.hit(x-10,204,20,28,()=>choose(d))
      }
    }else ui.onX=()=>{}
    text(c,(at.done?'◆  ':'')+at.label,285,213,8.4,at.done?C.mint:C.vellum,'center',98)
    keyText(c,'{map} 地图   '+(pos+1)+' / '+fieldNotes.length,ui.pad,285,226,7.26,C.gold,'center',98)
    ui.onMap=()=>{
      const [x,y]=at.cell.split(',').map(Number)
      ui.push('map',{x,y});ui.click('page')
    }
    ui.hit(235,202,100,32,ui.onMap)
  }else{
    text(c,'尚未踏足它的栖地',285,218,8.24,C.sub,'center',128)
    ui.onX=()=>{}
  }
  rect(c,363,209,89,18,gradient(c,363,209,363,227,'#983446','#52132c'))
  fillet(c,363,209,89,18)
  keyText(c,'{ok} 试奏台',ui.pad,407.5,218,8.45,C.vellum,'center',80)
  ui.hit(358,204,99,28,()=>ui.accept())
  const tab=ui.onTab
  ui.onTab=d=>{p.key='';tab?.(d)}
  ui.foot('{ok} 试奏    {back} 返回图鉴',fieldNotes.length>1?'{left} {right} 已知栖地':'观招    '+monsters[k].name)
}
