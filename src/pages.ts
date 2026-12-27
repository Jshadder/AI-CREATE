import type {Stage} from './ui.ts'
import {C,text,wrap,measure,brush,rule,keyText} from './letter.ts'
import {type Ctx,images,rect,stroke,gradient,diamond,ln} from './draw.ts'
import {fillet} from './bookwork.ts'

type Face='body'|'diary'
type Align='left'|'center'
interface Line {content:string;from:number;width:number}
interface Typeset {rows:Line[];size:number}
const cache=new Map<string,Typeset>()
// Work out the full page before the first glyph appears. A centred line
// must not jump left on every character, including a closing punctuation
// mark or a word kept together at the right margin.
export function compose(c:Ctx,source:string,width:number,size:number,lines:number,face:Face){
  const tag=[width,size,lines,face,source].join('|')
  const found=cache.get(tag)
  if(found)return found
  let rows=wrap(c,source,size,width,face)
  while(rows.length>lines&&size>6.64){
    size-=.24
    rows=wrap(c,source,size,width,face)
  }
  let from=0
  const result={size,rows:rows.map(content=>{
    const start=content.length?Math.max(from,source.indexOf(content,from)):from
    from=start+content.length
    if(source[from]==='\n')from++
    return {content,from:start,width:measure(c,content,size,face)}
  })}
  if(cache.size>=388)cache.clear()
  cache.set(tag,result)
  return result
}
export function reveal(c:Ctx,story:string,n:number,x:number,y:number,w:number,font:number,h:number,limit:number,col:string,align:Align='left',face:Face='body',border=.4){
  const {size,rows}=compose(c,story,w,font,limit,face)
  const gap=Math.min(h,h*limit/rows.length)
  for(let i=0;i<rows.length;i++){
    const r=rows[i]
    if(r.from>=n)break
    const s=r.content.slice(0,n-r.from)
    const ox=align==='left'?x:x-r.width/2
    text(c,s,ox,y+i*gap,size,col,'left',w+size,border,face)
  }
}
export function leaf(c:Ctx,x:number,y:number,w:number,h:number,side=true){
  for(let i=2;i>0;i--){
    rect(c,x-1.55*i,y+.98*i,w,h,'#886445')
    stroke(c,x-1.55*i,y+.98*i,w,h,'#171126',.88)
  }
  c.save()
  c.imageSmoothingEnabled=true
  c.drawImage(images.paper,x,y,w,h)
  rect(c,x,y,w,h,gradient(c,x,y,x+w*.26,y+h,'#5938202b','#cb80451f','#d7b47a28','#e8b4752b'))
  fillet(c,x,y,w,h,'#ae8052')
  if(side){
    const dist=h/7
    for(let i=1;i<7;i++){
      const yy=y+i*dist
      diamond(c,x+6,yy,1.87,'#6f401e','#f6c686',.61,1.14)
      ln(c,x-6,yy,x+6,yy,'#4e281b',1.95)
      ln(c,x-6,yy-.27,x+6,yy-.27,'#ebc67d',.78)
    }
  }
  c.restore()
}
export function pageTitle(c:Ctx,what:string,x:number,y:number,w:number,where=''){
  const left=x+37,right=x+w-19
  brush(c,what,left,y+21,14.45,'#652c23','left',right-left-(where?71:0),.49,0)
  if(where)text(c,where,right,y+22,8.06,'#6a3926','right',66)
  rule(c,x+14,y+34,w-25,'#975c36',true)
}
// In dialogue, only the skip label owns the skip action. Touching the
// adjacent “continue” prompt must never skip an entire conversation.
export function reader(ui:Stage,skip:()=>void,cinema=false,illustrated=false){
  const {view:c,top:p}=ui
  const prev=()=>{
    if(!p.step)return
    p.age=1;p.step--;p.full=true;p.cache.knocked=p.step+1
    ui.click('page');ui.changed=true
  }
  const last=ui.onAccept
  const restore=()=>{
    p.cache.hide=1-(p.cache.hide||0);ui.click('cursor');ui.changed=true
  }
  if(cinema||illustrated)ui.onMap=restore
  if(p.cache.hide){
    ui.onAccept=ui.onMenu=ui.onMore=ui.onBack=ui.onAlt=restore
    return
  }
  const rewind=p.step>0
  if(cinema||illustrated){
    const str='{map} 隐藏文字'
    const w=keyText(c,str,ui.pad,0,0,7.29,C.silver,'left',85,false)
    rect(c,0,0,w+26,26,gradient(c,0,0,w+26,0,'#020419ec','#02071ac7','#02071a00'))
    keyText(c,str,ui.pad,11,13.1,7.29,C.silver,'left',85)
    ui.hit(0,0,w+20,27,restore)
  }
  const box=cinema?(rewind?154:90):rewind?207:145
  rect(c,480-box-20,0,box+20,26,gradient(c,460-box,0,456,0,'#02071a00','#03071acc','#02071ad9'))
  const layer=(str:string,x:number,max:number,h:()=>void)=>{
    const width=keyText(c,str,ui.pad,x,13.1,7.46,C.silver,'right',max)
    ui.hit(x-width-5,0,width+12,27,h)
    return x-width-13
  }
  let right=layer('{menu} '+(p.memory||p.screening||p.guardian?'返回':'跳过'),469,78,skip)
  if(!cinema&&last)right=layer('{ok} 继续',right,68,last)
  if(rewind)layer(cinema?'{prev} 上一页':'{prev} 上一句',right,71,prev)
  ui.onTab=d=>d<0?prev():last?.()
  if(p.memory||p.guardian)ui.onX=ui.onTab
}
export function cue(ui:Stage,content:string,speed:number,delay=.05):[number,boolean]{
  const p=ui.top
  const n=p.full||ui.settings.texts>=2.98?content.length:Math.max(0,Math.ceil((p.age-delay)*speed*ui.settings.texts))
  return [n,n>=content.length]
}
