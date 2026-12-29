// A route is a guide to *visited* exits. Within a tall room the player
// still has to make the jumps. Unseen shortcuts never appear as through roads.
import {mapAt,coords,worldCell,world,warpRooms} from './world.ts'
import type {Save,Exit} from './model.ts'
import {W,H,clamp} from './math.ts'
import {owns} from './save.ts'

type Way='inside'|'passage'|'lift'|'lamp'|'boat'
export interface Link {cell:string;via:Way;needs?:string;hidden?:string;side?:Exit['side'];vehicle?:string}
export interface Path {steps:Link[];to:string;from:string;detail:string;warps:number;doors:number}
const net:Record<string,Link[]>={}
const xy:Record<string,number[]>={}
// Some locks are scenery a short way in from the doorway. Link both
// directions to the *same* flag as the physical lever, including the
// reverse approach from a shortcut. Valves, lifts and secret entrances
// already express their constraints on the exits themselves.
const locks=new Map<string,string>()
function lock(a:string,b:string,needs:string){
  locks.set(a+'>'+b,needs)
  locks.set(b+'>'+a,needs)
}
lock('vellum','racemes','petalKey')
lock('reedpool','lightsea','tideKey')
lock('windlass','runoff','westTurn')
lock('grind','mould','mouldDoor')
lock('grotto','spillway','grottoLock')
lock('bindery','hush','binding')
lock('stacks','palimpsest','wing+thread')
lock('west','skywalk','westBell')
lock('east','aerial','eastBell')
lock('planetarium','west','cover')
lock('bower','rosarium','roseSeal|chime')
lock('stilts','submerged','fallSeal|chime')
export function sideLock(id:string,e:Exit){
  return locks.get(id+'>'+e.to)||e.key
}
function floorLock(id:string,row:number,d:number) {
  const crossing=d===1?row:row-1
  if(!d)return
  if(id==='windlass'&&crossing===1)return d===1?'windlassFloor|plunge':'windlassFloor'
  if(id==='casting')return d===1?'castFloor|plunge':'castFloor'
  if(id==='balance'&&crossing===0)return 'westBell+eastBell'
  if(id==='atrium'&&crossing===0&&d<0)return 'wing|thread|sentLamp'
  if(id==='cisternKoi'||id==='cascade')return 'carp'
}
const beacons=new Map<string,string>()
for(const r of warpRooms){
  const o=r.objects.find(o=>o.kind==='rest')!
  beacons.set(worldCell(r,o.x,o.y-2),o.id)
}
for(const key of Object.keys(mapAt)){
  const [a,b]=xy[key]=key.split(',').map(Number)
  const r=world[mapAt[key]],list:Link[]=net[key]=[]
  for(const other of [coords(a-1,b),coords(a+1,b),coords(a,b-1),coords(a,b+1)]){
    if(mapAt[other]!==r.id)continue
    list.push({cell:other,via:'inside',needs:floorLock(r.id,b-r.gridY,+other.split(',')[1]-b)})
  }
  for(const e of r.exits){
    if(worldCell(r,clamp(e.x,1,r.w-1),e.y-4)!==key)continue
    const cell=worldCell(world[e.to],e.targetX,e.targetY-2)
    const style=r.objects.find(o=>o.kind==='lift'&&o.to===e.to)?.style
    const vehicle=style==='stairs'?'楼梯':style==='mirror'?'镜梯':'升降笼'
    list.push({cell,vehicle,via:e.side==='left'||e.side==='right'?'passage':'lift',side:e.side,hidden:e.hidden,needs:sideLock(r.id,e)})
  }
  for(const o of r.objects){
    if(o.kind!=='portal'||!o.to||worldCell(r,o.x,o.y-2)!==key)continue
    const port=world[o.to],boat=port.objects.find(o=>o.kind==='portal'&&o.style==='boat')
    if(boat)list.push({cell:worldCell(port,boat.x,boat.y-2),via:'boat',needs:'keeper'})
  }
  if(beacons.has(key))for(const cell of beacons.keys())if(cell!==key)list.push({cell,via:'lamp',needs:beacons.get(cell)})
}
const cost={inside:1,passage:1.35,lift:1.8,lamp:3.65,boat:2.55}
export function routes(s:Save,from:string){
  const amount=new Map<string,number>([[from,0]])
  const parent=new Map<string,{p:string,step:Link}>()
  const queue=[from]
  if(net[from]&&s.map[from])while(queue.length){
    // Small static graph. Edges are weighted so walking next door takes
    // priority over performing two lamp animations and a menu selection.
    let i=0
    for(let j=1;j<queue.length;j++)if(amount.get(queue[j])!<amount.get(queue[i])!)i=j
    const cur=queue[i]
    queue[i]=queue[queue.length-1];queue.pop()
    for(const step of net[cur]){
      const cell=step.cell
      if(!s.map[cell]||!owns(s,step.hidden)||!owns(s,step.needs)||step.via==='lamp'&&!s.flags[beacons.get(cur)!])continue
      const d=amount.get(cur)!+cost[step.via]
      if(d<(amount.get(cell)??Infinity)){
        parent.set(cell,{p:cur,step})
        if(!amount.has(cell))queue.push(cell)
        amount.set(cell,d)
      }
    }
  }
  const query=(to:string):Path|null=>{
    if(!parent.has(to))return null
    let current=to
    const steps:Link[]=[]
    while(current!==from){
      const v=parent.get(current)!
      steps.unshift(v.step)
      current=v.p
    }
    const warps=steps.filter(q=>q.via==='lamp').length
    const doors=steps.filter(q=>q.via!=='inside').length
    const first=steps.find(q=>q.via!=='inside')??steps[0]
    const next=world[mapAt[first.cell]]
    const detail=first.via==='boat'?(mapAt[from]==='crown'?'在钟前选「回到渡船」':'乘船至'+next.name):first.via==='lamp'?'传送至'+next.name:first.via==='lift'?first.vehicle+'至'+next.name:first.via==='passage'?(first.side==='right'?'东行至':'西行至')+next.name:'同一房间'
    return {from,to,steps,detail,warps,doors}
  }
  const nearest=(cells:string[],rooms:string[])=>{
    let pick='',best=Infinity
    for(const [cell,d] of amount){
      if((cells.includes(cell)||rooms.includes(mapAt[cell]))&&d<best){pick=cell;best=d}
    }
    return pick||cells.find(c=>s.map[c])||Object.keys(s.map).find(c=>s.map[c]&&rooms.includes(mapAt[c]))||from
  }
  return {query,nearest}
}
export const pos=(cell:string)=>xy[cell]

