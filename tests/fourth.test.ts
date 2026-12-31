import test from 'node:test'
import assert from 'node:assert/strict'
import {Pilot} from './pilot.ts'
import {Key} from '../src/controls.ts'
import {importSave,exportSave,fresh,ngPlus} from '../src/save.ts'
import {hand} from '../src/fourth.ts'
import {recollections} from '../src/remembrance.ts'
import {world} from '../src/world.ts'
import {surveyed} from '../src/section.ts'
import {Game} from '../src/game.ts'
import {DT} from '../src/math.ts'
import {hurtMob} from '../src/combat.ts'

const event='glass/210/20'
function make(id='mirrorhall',x=204,cipher=true){
 const s=fresh()
 s.flags.opened=true
 s.level=7;s.savedHP=98
 Object.assign(s,{current:id,start:{x,y:222}})
 Object.assign(s.flags,{oath:true,drift:true,wing:true,thread:true})
 if(cipher){s.flags.cipher=true;s.events=[event]}
 return new Pilot(s)
}
test('Notes come from the live blade even when auto-attack is off and only the first three count',()=>{
 const p=make('mirrorhall',203,false)
 p.g.settings.auto=false
 p.interact('threeTaps')
 p.press(Key.up|Key.attack,2);p.idle(61)
 p.press(Key.attack,2);p.idle(18)
 p.press(Key.down|Key.attack,2);p.idle(20)
 assert.deepEqual(p.g.fourth?.notes,[2,1,0])
 assert.deepEqual(p.g.fourth?.gaps,[2,0])
 p.press(Key.attack,2);p.idle(16)
 assert.equal(hand(p.s),undefined)
 p.fourth()
 assert.deepEqual(hand(p.s),{notes:[2,1,0],gaps:[2,0]})
 assert.equal(p.hits,0)
 assert.equal(p.s.parries,0)
 const s=importSave(exportSave(p.s),0)!
 assert.deepEqual(hand(s),hand(p.s))
 assert.equal(hand(ngPlus(s,1,'normal')),undefined)
 assert.deepEqual(recollections(s).map(q=>q.id),['glass'])
 p.run('R :sunroom L :mirrorhall w52 @atrium :atrium')
 assert.equal(p.y,492)
 assert.equal(p.falls,0)
})
test('Walking away mid-lesson cancels the replacement. A successful rewrite leaves a single take',()=>{
 const p=make()
 p.interact('threeTaps')
 p.press(Key.attack);p.idle(21)
 assert.deepEqual(p.g.fourth?.notes,[1])
 p.walk(78)
 assert.equal(p.g.fourth,undefined)
 assert.equal(hand(p.s)?.notes.join(''),'210')
 p.walk(206)
 p.interact('threeTaps')
 p.g.settings.auto=true
 p.frame(Key.down|Key.attack,85);p.idle(8)
 assert.deepEqual(p.g.fourth?.notes,[0,0,0])
 p.fourth()
 assert.equal(hand(p.s)?.notes.join(''),'000')
 assert.equal(p.s.events.filter(x=>x.startsWith('glass/')).length,1)
 assert.deepEqual(recollections(p.s).map(q=>q.id),['glass'])
})
test('A missed catch can be retried using held guard. The back door still needs both the thread and lesson',()=>{
 const p=make('mirrorhall',204,false)
 delete p.s.flags.thread
 p.s.flags.safeHarbor=p.s.flags.twin=true
 const port=()=>surveyed(p.s,world.mirrorhall).find(o=>o.to==='sunroom')
 assert.equal(port()?.open,false)
 p.interact('threeTaps')
 for(let i=0;i<3;i++)p.run('x2 i35')
 p.until(()=>p.g.fourth?.misses===2,0,458)
 assert.ok(!p.s.flags.cipher)
 assert.ok(recollections(p.s)[0].lines.at(-1)?.text.includes('擦玻璃'))
 p.until(()=>p.s.flags.cipher,Key.parry,240)
 assert.ok(p.s.flags.cipher)
 assert.equal(p.damage,0)
 assert.equal(port()?.open,false)
 p.s.flags.thread=true
 assert.equal(port()?.open,true)
})
test('All 243 signatures call back from the masked side at their original registers and three supported interval lengths',()=>{
 for(let i=0;i<243;i++){
   const [l,m,h,j,k]=i.toString(3).padStart(5,'0').split('').map(Number)
   const s=fresh()
   Object.assign(s,{current:'mirror',start:{x:414,y:222}})
   s.flags.cipher=s.flags.opened=true
   s.events=['glass/'+[l,m,h].join('')+'/'+j+k]
   const g=new Game(s)
   g.settings.particles=0
   g.beginBoss()
   const out=[],at=[]
   for(let t=0;t<340&&g.fourth;t++){
     const a=g.fourth,count=a.count
     g.step(DT)
     if(a.count!==count){out.push(a.notes[a.count-1]);at.push(g.time)}
   }
   assert.deepEqual(out,[l,m,h])
   for(const [n,d] of [j,k].entries())assert.ok(Math.abs(at[n+1]-at[n]-[.36,.492,.637][d])<.009)
   assert.ok(g.fight&&!g.fourth)
   assert.ok(!s.flags.mercyBeat)
   for(let f=0;f<86&&g.boss?.state==='idle';f++)g.step(DT)
   assert.equal(g.boss?.state,'wind')
 }
})
test('Striking early interrupts the greeting, and an ordinary duel or corrupt event never waits',()=>{
 const p=make('mirror',394)
 p.idle(39)
 assert.ok(p.g.fourth)
 const prev=p.boss!.hp
 assert.ok(hurtMob(p.g,p.boss!,5,-1))
 assert.equal(p.g.fourth,undefined)
 assert.ok(p.boss!.hp<prev)
 const s=make('mirror',406,false)
 s.idle(36)
 assert.equal(s.g.fourth,undefined)
 assert.ok(!recollections(s.s)[0].lines.some(l=>l.art==='threeTaps'))
 for(const bad of ['glass/012/4','glass/112/00/x','glass/../00','glass/332/12','glass/1000/10']){
   const f=make('mirror',410)
   f.s.events=[bad]
   f.idle(37)
   assert.equal(f.g.fourth,undefined)
   assert.equal(hand(f.s),undefined)
 }
})
test('The parley pauses on one good response, preserves both health bars, and never gives a free parry',()=>{
 const p=make('mirror',421)
 p.s.inventory.push('familiar');p.s.charms=['familiar']
 p.idle(22)
 const before=p.boss!.hp
 p.fourth()
 assert.equal(p.hits,0)
 assert.equal(p.s.parries,0)
 assert.equal(p.boss!.hp,before)
 assert.equal(p.boss?.state,'recover')
 assert.equal(p.s.flags.mercyBeat,true)
 assert.ok(!p.s.flags.answered)
 assert.ok(p.p.counter>0)
 p.g.grantVictory('twin')
 const q=importSave(exportSave(p.s),2)!
 delete q.flags.mercyBeat
 delete q.flags.cipher
 const [duel,palm]=recollections(q)
 assert.ok(duel.lines.some(l=>l.text.includes('隔窗')))
 assert.ok(palm.lines.some(l=>l.text.includes('留一拍')))
})
