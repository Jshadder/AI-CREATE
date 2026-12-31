import type {Game} from './game.ts'
import type {Mob,Save,Species} from './model.ts'
import {arts} from './catalog.ts'
import {rooms,worldCell} from './world.ts'
import {gainReward} from './save.ts'

// Learning has two routes. Excellence can be decisive on the first
// encounter. A traveller can also collect three different observations.
// Never reroll an opponent, add to ground loot or stop play for a popup.
export const sources={
  moth:{art:'lampcord',test:'在溺灯蛾扑向你的瞬间格返。',method:'格返扑击'},
  gunner:{art:'salvo',test:'格返铜炮匠射来的任意一枚炮弹。',method:'格返炮弹'},
  jelly:{art:'stormglass',test:'趁水母蓄起电环时击中它，水下也可以。',method:'打断蓄电'},
  quill:{art:'margins',test:'挥剑劈开抄写员掷出的飞页。',method:'剑断飞页'}
} as const
export type Teacher=keyof typeof sources
export type Copy=typeof sources[Teacher]['art']
export type Impression={x:number;y:number;age:number;book:Copy;complete:boolean}
export const teaches=(k:Species):k is Teacher=>Object.hasOwn(sources,k)
const stamp=(k:Teacher,where:string)=>'study/'+k+'/'+where
const locations=Object.fromEntries(Object.keys(sources).map(k=>[k,rooms.filter(r=>r.spawns.some(m=>m.kind===k))])) as Record<Teacher,typeof rooms>
export const observed=(s:Save,k:Teacher,room:string)=>s.events.includes(stamp(k,room))
export const pages=(s:Save,k:Teacher)=>locations[k].filter(r=>observed(s,k,r.id)).length
export function haunts(s:Save,k:Teacher){
  return locations[k].flatMap(r=>{
    const m=r.spawns.find(m=>m.kind===k&&s.map[worldCell(r,m.x,m.y)])
    if(!m)return []
    return [{id:r.id,label:r.name,cell:worldCell(r,m.x,m.y),done:observed(s,k,r.id)}]
  }).sort((a,b)=>Number(a.done)-Number(b.done))
}
export function learn(g:Game,m:Mob,master:boolean){
  const k=m.kind,s=g.s
  if(!teaches(k)||m.effigy||!g.room.spawns.includes(m.spawn))return
  const {art}=sources[k]
  if(s.inventory.includes(art))return
  const where=master?'!':g.room.id
  if(observed(s,k,where))return
  s.events.push(stamp(k,where))
  s.known[k]=true
  const n=master?3:pages(s,k),a=arts[art]
  if(n>=3){
    gainReward(s,art)
    g.toast('习得奏术 · '+a.name,(master?sources[k].method:'三处见闻')+'。在「奏术」栏装备。',art,4,a.color)
    g.sound('inscribe',m.x,.88)
    g.vibrate(.37,91,'chime')
    g.ring(m.x,m.y-m.h*.5,a.color,28,.43)
  }else{
    g.toast('观招 · '+a.name+'    '+n+' / 3',n===1?sources[k].test+'\n也可在三处击败它，详见异兽图鉴。':'再去一处击败它，异兽图鉴可查地点。',art,3.36,a.color)
    g.sound('rubprint',m.x,.56,n===1?.91:1.21)
  }
  g.notices.push({book:art,complete:n>=3,x:m.x,y:m.y-m.h*.5,age:0})
  g.requestSave(.12)
}
