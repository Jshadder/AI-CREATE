import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,overview} from '../src/game.ts'
import {DT,W,H,FLOOR,hit} from '../src/math.ts'
import {Key,empty,bindings,defaultControls,samplePad,layout,shown,rebind} from '../src/controls.ts'
import {rooms,world,coords,mapAt,regionCells,treasures} from '../src/world.ts'
import {fresh,defaults,Book,exportSave,importSave} from '../src/save.ts'
import {bosses,powers,monsters} from '../src/catalog.ts'
import {standing,hull} from '../src/physics.ts'
function create(){const s=fresh();s.flags.opened=true;s.seed=12075;return new Game(s)}
function drive(g:Game,n:number,held:number,prev=0) {
  for(let i=0;i<n;i++){
    const c=g.commands.shift()
    if(c){if(c.type==='death')return; if('then' in c)g.after(c.then)}
    const axis=+(!!(held&Key.right))- +(!!(held&Key.left))
    g.step(DT,{held,press:i===0?held&~prev:0,release:i===0?prev&~held:0,axis})
  }
}
test('Every room runs in the fixed time-step simulator',()=>{
 for(const r of rooms){
   const g=create()
   const {x,y}=g.fallback(r)
   g.enter(r.id,x,y)
   drive(g,610,0)
   assert.ok(Number.isFinite(g.p.x+g.p.y+g.p.vx+g.p.vy+g.p.hp),r.id)
   for(const m of g.mobs) assert.ok(Number.isFinite(m.x+m.y+m.vx+m.vy),m.id)
 }
})
test('Room edges are reciprocal and supported',()=>{
 for(const r of rooms)for(const e of r.exits){
   const dst=world[e.to]
   const back=dst.exits.find(o=>o.to===r.id && o.y===e.targetY)
   assert.ok(back,r.id+' -> '+e.to)
   const p=dst.surfaces.find(p=>p.x<=e.targetX&&p.x+p.w>=e.targetX&&p.y===e.targetY)
   assert.ok(p,'target floor '+r.id+' -> '+e.to)
   const gridY=r.gridY+Math.floor(e.y/H)
   if(e.side==='left'||e.side==='right')assert.equal(gridY,dst.gridY+Math.floor(e.targetY/H))
 }
})
test('All map cells are unique and all rooms/flags defined',()=>{
 const count=rooms.reduce((a,r)=>a+r.w*r.h/W/H,0)
 assert.equal(count,Object.keys(mapAt).length)
 const ids=new Set<string>()
 for(const r of rooms){
   for(const o of [...r.objects,...r.surfaces,...r.spawns]){
     assert.ok(!ids.has(o.id),o.id);ids.add(o.id)
     assert.ok(o.x>=0&&o.x<=r.w&&o.y>=0&&o.y<=r.h,o.id)
   }
   for(const a of r.spawns)assert.ok(monsters[a.kind])
 }
 assert.equal(treasures.filter(o=>o.reward==='sigil').length,3)
 assert.equal(treasures.filter(o=>o.reward==='name').length,6)
 assert.equal(treasures.filter(o=>o.reward==='verse').length,4)
})
test('The opening gap is passable; walking off an edge is recoverable',()=>{
 const g=create()
 drive(g,176,Key.right)
 assert.ok(g.p.x>317&&g.p.x<357)
 drive(g,82,Key.right|Key.jump)
 drive(g,18,Key.right,Key.right|Key.jump)
 assert.ok(g.p.x>=460&&g.p.y<=222)
 const fall=create()
 drive(fall,208,Key.right)
 drive(fall,166,0)
 assert.equal(fall.p.grounded,true)
 assert.ok(fall.p.x<=361&&fall.p.hp<100)
})
test('Character actions are registered on first step, variable jump, coyote window',()=>{
 const g=create()
 drive(g,1,Key.right)
 assert.ok(g.p.vx>0)
 drive(g,1,Key.jump)
 assert.ok(g.p.vy<-370)
 drive(g,35,0,Key.jump)
 const a=g.p.y
 const h=create()
 drive(h,36,Key.jump)
 assert.ok(h.p.y+20<a)
 const c=create()
 c.p.x=361
 drive(c,10,Key.right)
 assert.ok(!c.p.grounded&&c.p.jumpGrace>0)
 drive(c,1,Key.jump|Key.right)
 assert.ok(c.p.vy<0)
})
test('Jump pressed just before landing is consumed at touchdown',()=>{
 const g=create()
 g.p.y=210;g.p.vy=185;g.p.air=1;g.p.floor=null;g.p.grounded=false
 drive(g,12,Key.jump)
 assert.ok(g.p.vy<-320)
})
test('Gamepad dead zone, diagonal input, face button profiles and remap',()=>{
 const prefs=defaultControls()
 const table=bindings(prefs)
 const b=Array.from({length:17},()=>({pressed:false,value:0}))
 const fake={index:0,id:'xbox',buttons:b,axes:[.154,.17]}
 assert.equal(samplePad(fake,table.pad,prefs.dead,0).bits,0)
 b[0].pressed=true;b[2].pressed=true;fake.axes=[.77,-.71]
 let x=samplePad(fake,table.pad,prefs.dead,0)
 assert.ok((x.bits&Key.jump)&&(x.bits&Key.attack)&&(x.bits&Key.up)&&(x.bits&Key.right))
 assert.equal(shown(prefs,'pad','DualSense', 'attack'),'□')
 assert.equal(shown(prefs,'pad','Xbox', 'attack'),'X')
 rebind(prefs,'jump','2',true)
 assert.equal(shown(prefs,'pad','DualSense','attack'),'×')
})
test('Local data can be moved to a second slot, with corrupt-record recovery',()=>{
 const memory=new Map<string,string>()
 const book=new Book({getItem:k=>memory.get(k)||null,setItem:(k,v)=>{memory.set(k,v)},removeItem:k=>{memory.delete(k)}})
 const a=fresh(1);a.inventory.push('seal');a.rank.fork=1;a.flags.wing=true
 assert.equal(book.save(a),true)
 const b=importSave(exportSave(a),2)!
 assert.ok(b.flags.wing&&b.inventory.includes('seal')&&b.slot===2&&b.rank.fork===1)
 a.coins=109;book.save(a);assert.equal(book.get(1)?.coins,109)
 book.write('slot1',{broken:true});assert.equal(book.get(1)?.coins,0)
 assert.equal(importSave('broken',0),null)
})
