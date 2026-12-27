import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {DT} from '../src/math.ts'
import {Key,samplePad,bindings,defaultControls,rebind} from '../src/controls.ts'
import {fresh,exportSave,importSave,ngPlus} from '../src/save.ts'
import {prepareItem,exchangeItems,equip} from '../src/catalog.ts'
import {journalEntries,selectQuest,activeQuest,objectives,mapMarks} from '../src/quest.ts'
import {routes} from '../src/paths.ts'
import {mapAt,rooms,world,coords,worldCell} from '../src/world.ts'

const cell=(id:string)=>coords(world[id].gridX,world[id].gridY)
const charted=()=>{
 const s=fresh()
 for(const c of Object.keys(mapAt))s.map[c]=true
 for(const r of rooms)s.seen[r.id]=true
 return s
}
test('Routing uses visited cells, usable gates and pairs of activated lights only',()=>{
 const s=fresh()
 const a=cell('atelier'),b=cell('sagger')
 s.map[a]=s.map[b]=true
 assert.equal(routes(s,a).query(b),null)
 s.flags.hotValve=true
 assert.equal(routes(s,a).query(b),null)
 s.flags.coldValve=true
 assert.equal(routes(s,a).query(b)?.steps[0].via,'lift')
 const c=cell('lantern')
 s.map[c]=true
 s.flags['rest.lantern']=true
 assert.equal(routes(s,c).query(b),null)
 s.flags['rest.atelier']=true
 const path=routes(s,c).query(b)!
 assert.equal(path.warps,1)
 assert.deepEqual(path.steps.map(o=>o.via),['lamp','lift'])
 delete s.map[a]
 assert.equal(routes(s,c).query(b),null)
})
test('A tracked collectible focuses a visited location only. Completing it returns to the main story',()=>{
 const s=charted(),here='lantern'
 s.names=4
 const q=journalEntries(s,here).find(e=>e[2]==='light')!
 selectQuest(s,q)
 assert.equal(s.tracking,'light')
 const marks=mapMarks(s,here)
 assert.equal(marks.cells.length,6)
 assert.ok(marks.cells.includes(worldCell(world.pawl,635,107)))
 assert.ok(marks.targets.length===0)
 assert.ok(objectives(s,here)[0]===q[0])
 const parsed=importSave(exportSave(s),1)!
 assert.equal(parsed.tracking,'light')
 parsed.map={}
 assert.deepEqual(mapMarks(parsed,here).cells,[])
 parsed.names=6
 assert.ok(mapMarks(parsed,here).targets.includes(here))
 parsed.flags.restored=true
 assert.ok(!activeQuest(parsed,here))
 assert.ok(mapMarks(parsed,here).targets.includes('customs'))
 assert.equal(ngPlus(parsed,2,'normal').tracking,'')
})
test('The two porcelain commissions advance independently of quest list order',()=>{
 const s=charted()
 s.flags.carp=true
 const q=journalEntries(s,'atelier')
 const valves=q.find(o=>o[0]==='最后一窑')!,ceramics=q.find(o=>o[0]==='碗底游鱼')!
 selectQuest(s,valves)
 assert.deepEqual(mapMarks(s,'atelier').targets,['hotvalve','coldvalve'])
 s.flags.coldValve=true;s.flags.metLight=true
 assert.deepEqual(mapMarks(s,'atelier').targets,['hotvalve'])
 selectQuest(s,ceramics)
 assert.equal(mapMarks(s,'atelier').cells.length,3)
 s.flags.fragment3=true
 assert.deepEqual(mapMarks(s,'atelier').targets,['atelier'])
 selectQuest(s,ceramics)
 assert.equal(s.tracking,'')
})
test('The reserve contains one owned weapon and art each, survives round-trip and follows manual equip',()=>{
 const s=fresh()
 assert.equal(prepareItem(s,'fork'),false)
 assert.equal(prepareItem(s,'needle'),false)
 s.inventory.push('needle','glass','squall','seal')
 assert.equal(prepareItem(s,'seal'),false)
 assert.ok(prepareItem(s,'needle')&&prepareItem(s,'squall')&&prepareItem(s,'glass'))
 assert.deepEqual(s.reserve,['glass','squall'])
 assert.ok(exchangeItems(s))
 assert.equal(s.weapon,'glass')
 assert.equal(s.art,'squall')
 assert.ok(equip(s,'fork'))
 assert.deepEqual(s.reserve,['glass','tide'])
 // Misspelled, invalid and duplicated entries in an older manual backup.
 s.reserve.push('needle','fork','ember','seal','squall')
 const parsed=importSave(exportSave(s),1)!
 assert.deepEqual(parsed.reserve,['glass','tide'])
 assert.deepEqual(ngPlus(parsed,0,'abyss').reserve,parsed.reserve)
 assert.ok(prepareItem(parsed,'tide'))
 assert.deepEqual(parsed.reserve,['glass'])
})
test('A right-stick flick has hysteresis and can be exchanged for the attack button',()=>{
 const p=defaultControls(),table=bindings(p).pad
 const sensor={id:'pad',index:0,buttons:[],axes:[0,0,0,0]}
 function sample(x:number,last:number,keys=table){sensor.axes[2]=x;return samplePad(sensor,keys,.18,last).bits}
 assert.equal(sample(.6,0),0)
 assert.equal(sample(.83,0),Key.swap)
 assert.equal(sample(.46,Key.swap),Key.swap)
 assert.equal(sample(.2,Key.swap),0)
 rebind(p,'swap','2',true)
 assert.equal(sample(-.85,0,bindings(p).pad),Key.attack)
 assert.ok(bindings(p).pad[2]&Key.swap)
})
test('Switch is buffered through the active sword frame, does not recharge spells or skip to another strike',()=>{
 const s=fresh()
 s.flags.opened=true
 s.inventory.push('dirge','petal')
 prepareItem(s,'dirge');prepareItem(s,'petal')
 const g=new Game(s)
 function tick(held=0,press=0){g.step(DT,{axis:0,held,press,release:0})}
 tick(Key.attack,Key.attack)
 const a=g.p.swing
 assert.ok(a)
 g.p.spellCD=1.55
 tick(Key.swap,Key.swap)
 assert.equal(s.weapon,'fork')
 assert.equal(a,g.p.swing)
 for(let n=0;n<80&&s.weapon==='fork';n++)tick(Key.attack)
 assert.equal(s.weapon,'dirge')
 assert.equal(s.art,'petal')
 assert.ok(g.p.spellCD>0)
 assert.equal(a,g.p.swing)
 assert.ok(a.t>a.duration*.69&&a.fired)
})

test('The landing, return ferry and one-way choice do not suggest pre-bell or reverse travel',()=>{
 const s=fresh()
 const shore=cell('breakwater'),deep=cell('undertow'),top=cell('crown')
 for(const a of [shore,deep,top])s.map[a]=true
 assert.equal(routes(s,shore).query(deep),null)
 s.flags.keeper=true
 const p=routes(s,shore).query(deep)!
 assert.equal(p.steps[0].via,'boat')
 assert.match(p.detail,/乘船/)
 assert.equal(routes(s,deep).query(shore)?.steps[0].via,'boat')
 assert.equal(routes(s,shore).query(top),null)
 assert.equal(routes(s,top).query(deep)?.doors,2)
 delete s.map[deep]
 assert.equal(routes(s,shore).query(deep),null)
})
test('A seen shortcut is not necessarily unlocked, and a solid gold floor can only be broken from above',()=>{
 const s=fresh()
 const mid=worldCell(world.windlass,222,480),below=worldCell(world.windlass,210,755),pipe=worldCell(world.runoff,921,216)
 const crown=cell('balance'),counter=worldCell(world.balance,230,481)
 for(const a of [mid,below,pipe,crown,counter])s.map[a]=true
 assert.equal(routes(s,mid).query(below),null)
 assert.equal(routes(s,mid).query(pipe),null)
 s.flags.plunge=s.flags.westTurn=true
 assert.equal(routes(s,mid).query(below)?.steps.length,1)
 assert.equal(routes(s,mid).query(pipe)?.steps.length,1)
 assert.equal(routes(s,below).query(mid),null)
 s.flags.windlassFloor=true
 assert.equal(routes(s,below).query(mid)?.steps.length,1)
 assert.equal(routes(s,crown).query(counter),null)
 s.flags.eastBell=s.flags.westBell=true
 assert.equal(routes(s,crown).query(counter)?.steps.length,1)
})
test('The optional lessons are discoverable at the first lamp and retire after both classes',()=>{
 const s=fresh()
 const here='lantern'
 assert.equal(journalEntries(s,here).length,1)
 s.flags['rest.lantern']=true
 const q=journalEntries(s,here).find(e=>e[2]==='cat')!
 selectQuest(s,q)
 assert.deepEqual(mapMarks(s,here).targets,['lantern'])
 s.seen.school=true
 assert.deepEqual(mapMarks(s,here).targets,['school'])
 s.seen.solfege=s.flags.pupil=true
 assert.deepEqual(mapMarks(s,here).targets,['solfege'])
 s.flags.concert=true
 assert.equal(activeQuest(s,here),undefined)
 assert.ok(journalEntries(s,here).find(e=>e[2]==='cat')![4])
})

