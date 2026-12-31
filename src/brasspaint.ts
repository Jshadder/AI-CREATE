import {BrassHall,demonstrations} from './brasshall.ts'
import {forms,formReady} from './forms.ts'
import {hpMax,weapons,arts,cost} from './catalog.ts'
import type {Weapon,Art} from './model.ts'
import type {Stage} from './ui.ts'
import {C,brush,keyText,text} from './letter.ts'
import {icon,rect,gradient,ln,star,ring,glow} from './draw.ts'
import {jewel} from './bookwork.ts'
import {sat,TAU} from './math.ts'

export function tryBlade(ui:Stage,k:Weapon){
  if(!ui.s.inventory.includes(k)&&!(ui.top.view==='shop'&&k==='needle'))return
  ui.push('brass',{brass:new BrassHall(ui.s,ui.settings,k)})
  ui.click('sew')
}
export function trySong(ui:Stage,k:Art){
  ui.push('brass',{brass:new BrassHall(ui.s,ui.settings,ui.s.weapon,k)})
  ui.click('sew')
}
export function practiceSword(ui:Stage){
  const {view:c,pad,t}=ui,s=ui.top.brass!,p=s.g.p
  const song=s.art,cd=song?p.spellCD:p.formCD
  const w=song?arts[song]:weapons[s.weapon]
  const f=song?{...arts[song],mp:cost(s.g.s,song),lesson:demonstrations[song][0]}:forms[s.weapon]
  const ready=song?!cd&&p.mp>=f.mp:formReady(s.weapon,p.mp,p.formCD)
  const touch=ui.mobile&&pad.device!=='pad'
  const alpha=sat((p.y-46)/69)
  c.save()
  c.globalAlpha=.29+.71*alpha
  rect(c,0,0,480,69,gradient(c,0,0,0,69,'#070615ff','#0b0a1bea','#070d2298','#02081b00'))
  jewel(c,'sword',23,21,25,16)
  brush(c,song?'试奏台':'试剑台',41,18.9,13.84,C.vellum)
  text(c,s.demo?'招式示范   × ½':'自由练习',41,34.7,7.82,s.demo?C.gold:C.mint)
  brush(c,song?w.name:w.name+'  ·  '+f.name,240,18,15.08,w.color,'center',157,.96)
  const delta=(w.name.length+(song?0:3))*7.8+25
  for(const d of [-1,1])jewel(c,'plume',240+d*delta,18,29,9,.94,-d)
  text(c,f.lesson,240,39,8.93,C.white,'center',265,.72)
  text(c,s.hits+' 击',394,17.3,8.75,C.silver,'right',35)
  text(c,s.total,444,16.2,13.5,s.hits?C.vellum:C.silver,'right',44,.89)
  if(song==='hymn'||!song&&s.weapon==='coral')text(c,'生命  '+p.hp+' / '+hpMax(s.g.s),444,33.6,8.39,C.mint,'right',77)
  else text(c,s.demo?'累计伤害':'本次最高  '+s.best,444,33.6,8.2,C.sub,'right',80)
  c.restore()
  const offset=touch?88:0
  rect(c,0,228,480,42,gradient(c,0,228,0,268,'#03071200','#030616e9','#030719ff'))
  const x=26+offset,y=249,lit=s.tick-s.actionAt<37
  ring(c,x,y,12.31,'#725b3f',.67)
  ring(c,x,y,12.3,w.color,1.19,-Math.PI*.5,-Math.PI*.5+TAU*(1-sat(cd/f.cd)))
  if(lit)glow(c,x,y,21,w.color,.57)
  icon(c,song||s.weapon,x,y,18,ready||lit?1:.54)
  if(ready)star(c,x+9,y-9,3,w.color,t*2.5)
  keyText(c,(song?'{art}  ':'{skill}  ')+f.name,pad,x+20,y-5,8.91,lit?C.vellum:w.color,'left',88,true,'field')
  text(c,'共鸣  '+f.mp,x+20,y+8,7.96,C.silver)
  const mid=touch?251:212
  if(!touch)ln(c,139,239,139,260,'#a58a67a1',.48)
  text(c,s.demo?'任意战斗动作可接手':cd>0?(song?'间隔  ':'收剑  ')+cd.toFixed(1)+' 秒':s.used?song?'可以再次施放':'可以再次出剑':'在这里尽管出招',mid,y-5,8.51,ready?C.vellum:C.silver,'center',127)
  text(c,'练习不影响旅程记录',mid,y+8,7.66,C.sub,'center')
  if(!touch)keyText(c,'{heal} 重试    {map} 示范    {menu} 返回',pad,463,250,8.37,C.vellum,'right',172,true,'field')
}
