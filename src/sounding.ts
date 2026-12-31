import {worldCell,coords,isTreasure} from './world.ts'
import {owns} from './save.ts'
import {has} from './catalog.ts'
import {surveyed} from './section.ts'
import {guidance} from './pilotage.ts'
import type {Room,Save,Hero} from './model.ts'
import type {Game} from './game.ts'
import {W,H,clamp} from './math.ts'

// One dial is 76 x 30. A long bridge can be read in a single glance.
// In a shaft the dial scrolls vertically, leaving the next landing in
// view. No independent knowledge of the room or its locks lives here.
export function dialBounds(r:Room){
  const w=Math.min(64,r.w*.111),h=22*r.h/H
  const kx=w/r.w,ky=h/r.h
  return {w,h,kx,ky,pad:6+(64-w)*.5}
}
export type Bounds=ReturnType<typeof dialBounds>
export function dialScroll(b:Bounds,actor:Hero){
  return clamp((actor.y-actor.h*.5)*b.ky-11,0,Math.max(0,b.h-22))
}
export function sightlines(s:Save,r:Room){
  const tiles:{x:number,y:number,id:string,lit:boolean}[]=[]
  for(let y=0;y<r.h;y+=H)for(let x=0;x<r.w;x+=W){
    const id=coords(r.gridX+x/W,r.gridY+y/H)
    tiles.push({x,y,id,lit:!!s.map[id]})
  }
  return tiles
}
export function dialSigns(g:Game){
  const {room:r,s}=g,full=has(s,'chart')
  const course=guidance(g)?.path?.steps[0]
  const ports=surveyed(s,r).map(v=>({...v,light:v.target===course?.cell}))
  // The boat and stairs are already represented by the corresponding
  // surveyed port. Treasure hints still require the chart accessory.
  const signs=r.objects.filter(o=>{
    if(!s.map[worldCell(r,o.x,o.y-2)]||!owns(s,o.hidden))return false
    return o.kind==='rest'||o.kind==='save'||o.kind==='npc'&&o.value==='smith'||
      full&&isTreasure(o.kind)&&!s.flags[o.id]
  }).map(o=>({x:o.x,y:o.y,id:o.id,
    kind:o.kind==='npc'?'shop':o.kind==='rest'?'rest':o.kind==='save'?'save':'treasure',
    on:!!s.flags[o.id],light:o.kind==='rest'&&course?.via==='lamp'}))
  return {ports,signs,tiles:sightlines(s,r),next:course?.via==='inside'?course.cell:''}
}
