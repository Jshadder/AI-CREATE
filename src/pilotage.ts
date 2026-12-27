import type {Save,Zone,Room} from './model.ts'
import type {Game} from './game.ts'
import {world,mapAt,worldCell} from './world.ts'
import {routes,type Path,pos} from './paths.ts'
import {clamp} from './math.ts'

const byZone=new Map<Zone,string[]>()
for(const id of Object.keys(mapAt)){
  const zone=world[mapAt[id]].zone
  if(!byZone.has(zone))byZone.set(zone,[])
  byZone.get(zone)!.push(id)
}
export function areaSurvey(s:Save,zone:Zone){
  let seen=0
  const cells=byZone.get(zone)!
  for(const key of cells)if(s.map[key])seen++
  return {seen,total:cells.length}
}

export function currentCell(g:Game){
  const r=g.room,p=g.p
  return worldCell(r,clamp(p.x,1,r.w-1),clamp(p.y-14,1,r.h-1))
}
export function destination(s:Save):Room|undefined{
  return Object.hasOwn(mapAt,s.bearing)&&s.map[s.bearing]?world[mapAt[s.bearing]]:undefined
}
export function requestCourse(g:Game,cell:string){
  const s=g.s,from=currentCell(g)
  if(!g.settings.guide||cell===from||cell===s.bearing){
    if(!s.bearing)return cell===from?'你就在这里。':'航路指引已关闭。'
    s.bearing=''
    g.requestSave(.03)
    return '已收起引路灯。'
  }
  if(!Object.hasOwn(mapAt,cell)||!s.map[cell])return '先亲自走过这里，才能点亮引路灯。'
  if(!routes(s,from).query(cell))return '已绘出的路还不相通。'
  s.bearing=cell
  g.requestSave(.03)
  return '引路灯亮了。前往'+world[mapAt[cell]].name+'。'
}
export function arrive(g:Game,cell:string){
  const s=g.s
  if(!s.bearing)return
  const target=destination(s)
  if(target&&s.bearing!==cell)return
  s.bearing=''
  g.requestSave(.16)
  if(target&&g.settings.guide){
    g.sound('watch',g.p.x,.42,1.28)
    g.toast('抵达 · '+target.name,'引路灯熄灭了。','chart',1.74,'#92f4cd')
  }
}

export interface Pilotage{
  path:Path|null
  to:Room
  cue:string
  kind:'right'|'left'|'up'|'down'|'boat'|'lamp'|'lift'|'lost'
}
const cache=new WeakMap<Game,{version:number,here:string,to:string,route:Pilotage}>()
export function guidance(g:Game):Pilotage|undefined{
  if(!g.settings.guide||!g.s.bearing)return
  const to=destination(g.s)
  if(!to)return
  const from=currentCell(g),dest=g.s.bearing,old=cache.get(g)
  if(old?.here===from&&old.to===dest&&old.version===g.version)return old.route
  const path=routes(g.s,from).query(dest)
  const first=path?.steps[0]
  let kind:Pilotage['kind']='lost',cue='探寻其他通路'
  if(first){
    const [x,y]=pos(from),[a,b]=pos(first.cell)
    const side=a===x?b<y?'up':'down':a>x?'right':'left'
    kind=first.via==='inside'||first.via==='passage'?side:first.via
    const name=world[mapAt[first.cell]].name
    if(first.via==='inside'){
      cue=({up:'往上层',down:'往下层',left:'往西',right:'往东'})[side]
      if(g.room===to)cue+=' · 同室'
    }else if(first.via==='passage')cue=name
    else if(first.via==='lamp')cue='传送 · '+name
    else if(first.via==='boat')cue=g.room.id==='crown'?'在钟前回到渡船':'渡船 · '+name
    else cue=first.vehicle+' · '+name
  }
  const route={kind,path,cue,to}
  cache.set(g,{version:g.version,here:from,to:dest,route})
  return route
}
