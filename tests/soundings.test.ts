import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh,readSettings} from '../src/save.ts'
import {dialBounds,dialScroll,dialSigns} from '../src/sounding.ts'
import {surveyed} from '../src/section.ts'
import {rooms,worldCell,mapAt} from '../src/world.ts'
import {requestCourse} from '../src/pilotage.ts'
import {W,H} from '../src/math.ts'

test('The local dial uses visited geometry and the same surveyed ports in every room',()=>{
 const s=fresh()
 s.flags.opened=true
 const g=new Game(s)
 for(const r of rooms){
   g.enter(r.id,120,r.h-48)
   s.map={}
   const b=dialBounds(r)
   assert.equal(b.pad*2+b.w,76)
   for(let y=0;y<r.h;y+=H)for(let x=0;x<r.w;x+=W){
     const id=worldCell(r,x+13,y+67)
     s.map[id]=true
     const {tiles,ports,signs}=dialSigns(g)
     assert.equal(tiles.length,r.w*r.h/(W*H))
     assert.equal(tiles.filter(v=>v.lit).length,1)
     assert.equal(tiles.find(v=>v.lit)?.id,id)
     assert(ports.every(q=>q.cell===id))
     assert.deepEqual(ports.map(({light,...d})=>d),surveyed(s,r))
     assert(signs.every(o=>worldCell(r,o.x,o.y-2)===id&&o.kind!=='treasure'))
     delete s.map[id]
   }
   for(let i=30;i<r.h;i+=11){
     g.p.y=i
     const y=(g.p.y-g.p.h*.5)*b.ky-dialScroll(b,g.p)
     assert(y>=0&&y<22)
   }
 }
})
test('The survey hides an unseen passage, an unopened lift and an unearned treasure hint',()=>{
 const s=fresh();s.flags.opened=true
 const g=new Game(s)
 g.enter('school',168,222)
 assert(!dialSigns(g).ports.some(a=>a.to==='stacks'))
 g.enter('breakwater',116,222)
 assert(!dialSigns(g).ports.some(a=>a.to==='oldstairs'))
 s.flags.twin=true
 assert.equal(dialSigns(g).ports.find(a=>a.to==='oldstairs')?.open,false)
 s.flags.ebbLift=true
 assert.equal(dialSigns(g).ports.find(a=>a.to==='oldstairs')?.open,true)
 g.enter('masts',787,222)
 assert(!dialSigns(g).signs.some(o=>o.kind==='treasure'))
 s.charms.push('chart')
 const o=dialSigns(g).signs.find(a=>a.kind==='treasure')!
 assert.ok(o)
 s.flags[o.id]=true
 assert(!dialSigns(g).signs.some(a=>a.id===o.id))
})
test('Courses illuminate the next legal room or platform and update when guidance changes',()=>{
 const s=fresh();s.flags.opened=true
 const g=new Game(s)
 g.enter('breakwater',127,222)
 for(const cell of Object.keys(mapAt))s.map[cell]=true
 requestCourse(g,'4,6')
 assert.equal(dialSigns(g).next,'1,6')
 g.p.x=722
 assert.deepEqual(dialSigns(g).ports.filter(p=>p.light).map(p=>p.to),['masts'])
 g.settings.guide=false
 assert(!dialSigns(g).ports.some(p=>p.light))
 assert(!readSettings({minimap:false}).minimap)
 assert.equal(readSettings({soundings:false}).soundings,false)
 assert.equal(readSettings({soundings:'yes'}).soundings,true)
})

test('Every locked port has a local hint from its gate and clears it once accessible',()=>{
  const s=fresh()
  for(const cell of Object.keys(mapAt))s.map[cell]=true
  for(const r of rooms)for(const e of r.exits)if(e.hidden)s.flags[e.hidden]=true
  const ports=rooms.flatMap(r=>surveyed(s,r))
  const locked=ports.filter(p=>!p.open)
  assert.ok(locked.length>=115)
  for(const p of ports)assert.equal(Boolean(p.hint),!p.open,p.to+' @ '+p.target)
  const a=rooms.find(r=>r.id==='stacks')!
  const exit=()=>surveyed(s,a).find(e=>e.to==='palimpsest')
  assert.match(exit()!.hint!,/盐羽/)
  s.flags.wing=true
  assert.ok(exit()!.hint)
  s.flags.thread=true
  assert.equal(exit()!.hint,undefined)
  assert.equal(exit()!.open,true)
})
