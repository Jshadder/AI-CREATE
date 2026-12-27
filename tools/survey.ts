// Compact overview for inspecting jumps, forks and links without a minimap.
import { world,rooms,regionCells } from '../src/world.ts'
const list=process.argv.slice(2)
for(const room of rooms){
 const r=room
 if(!list.length)console.log(r.id,r.zone,r.gridX+','+r.gridY,r.w/480+'x'+r.h/270,(r.boss||''),r.objects.filter(o=>o.kind==='rest'||o.kind==='portal'||o.kind==='relic'||o.kind==='memory'||o.kind==='npc'||o.kind==='chest').map(o=>o.reward||o.value||o.kind).join(' '))
 else if(list.some(k=>k===r.zone||k===r.id)){
   const p=(o:{x:number;y:number})=>o.x+','+o.y
   console.log(r.id,r.w+'x'+r.h,r.gridX+'x'+r.gridY,r.exits.map(e=>e.to+'['+e.side[0]+e.y+']'+(e.key?'!'+e.key:'')).join(' '))
   console.log(' ',r.surfaces.map(s=>(s.kind==='ledge'?'':s.kind[0].toUpperCase())+s.x+'-'+(s.x+s.w)+':'+s.y+(s.key?'!'+s.key:s.period?'~'+s.dx+','+s.dy+'/'+s.period:'')).join(' '))
   console.log(' ',r.objects.filter(o=>!['hint','lamp','sign'].includes(o.kind)).map(o=>o.kind+(o.reward||o.value||o.to?'.'+(o.reward||o.value||o.to):'')+'@'+p(o)+(o.require?'!'+o.require:'')).join(' '), r.spawns.map(m=>m.kind+'@'+p(m)).join(' '),r.hazards.map(o=>o.kind+'@'+p(o)+'+'+o.w).join(' '))
 }
}
