// Reading a district can pan the chart to a known landing, without
// moving the player. Unvisited cells never supply a target. The same
// compass that shows unclaimed chests on the chart changes the landing.
import type {Save,Zone,BossKind} from './model.ts'
import {zones,has} from './catalog.ts'
import {areaSurvey} from './pilotage.ts'
import {mapAt,rooms,world,worldCell,isTreasure} from './world.ts'
import {questID,type Quest} from './quest.ts'

const index=(Object.keys(zones) as Zone[]).map(zone=>{
  const subset=rooms.filter(r=>r.zone===zone)
  const cells=Object.keys(mapAt).filter(a=>world[mapAt[a]].zone===zone)
  const entries=subset.flatMap(r=>r.objects.map(o=>({o,cell:worldCell(r,o.x,o.y-2)})))
  return {zone,cells,
    lamps:entries.filter(v=>v.o.kind==='rest'),
    loot:entries.filter(v=>isTreasure(v.o.kind)),
    papers:entries.filter(v=>v.o.kind==='memory'),
    bosses:subset.map(r=>r.boss).filter((k):k is BossKind=>!!k)}
})
export function districts(s:Save){
  const compass=has(s,'chart')
  return index.map(({zone,cells,lamps,loot,papers,bosses})=>{
    const area=areaSurvey(s,zone)
    const lit=lamps.filter(v=>s.flags[v.o.id])
    const lost=loot.filter(v=>!s.flags[v.o.id])
    const collected=papers.filter(v=>s.records.includes(v.o.value!))
    const clear=bosses.filter(k=>s.flags[k])
    const done=area.seen===area.total&&lit.length===lamps.length&&!lost.length&&collected.length===papers.length&&clear.length===bosses.length
    const known=cells.filter(key=>s.map[key])
    const chests=compass?lost.filter(v=>s.map[v.cell]).map(v=>v.cell):[]
    const beacons=lit.filter(v=>s.map[v.cell]).map(v=>v.cell)
    const focus=chests.length?chests:beacons.length?beacons:known
    return {zone,area,done,focus,seeking:!!chests.length,
      lit:lit.length,lamps:lamps.length,loot:loot.length-lost.length,total:loot.length,
      read:collected.length,papers:papers.length,defeated:clear.length,bosses:bosses.length}
  }).filter(a=>a.area.seen>0)
}
export type District=ReturnType<typeof districts>[number]
export const emblems:Record<string,string>={
  hero:'fork',light:'name',diver:'scale',child:'verse',ink:'sigil',cat:'tutor',
  stitch:'trace',post:'squall',painter:'bluefin',bowl:'pottery',prima:'letter',twin:'moon',doorstep:'key',fei:'wick',postcard:'postcard'
}
const views:Record<string,string>={
  hero:'prologue',light:'lanterns',diver:'whalesong',child:'cove',ink:'library',cat:'quay',stitch:'opera',
  postcard:'foldedPost',post:'aviary',painter:'porcelain',bowl:'palace',prima:'enpointe'
}
export function vignette(s:Save,q:Quest){
  const id=questID(q),f=s.flags
  if(id==='hero')return f['ending.duet']?'dawn':f.keeper?'deep':f.chime?'tower':f.thread&&f.wing?'library':f.plunge&&!f.thread?'reef':f.wing?'foundry':f.drift?'nave':'sisters'
  if(id==='doorstep')return f.frontDoor?'firstHome':f.spareRoom?'roseSt':'locksmith'
  if(id==='fei')return f.sentLamp?'flyaway':f.wick?'twoNames':'paperInn'
  if(id==='twin')return f.safeHarbor?'quayside':f.twin?'twoHands':f.parted||f.sawBoat?'lifeboat':f.warden?'handoff':'pledge'
  return views[id]
}
