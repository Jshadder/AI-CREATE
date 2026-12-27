import test from 'node:test'
import assert from 'node:assert/strict'
import {Key} from '../src/controls.ts'
import {DT} from '../src/math.ts'
import {fresh} from '../src/save.ts'
import {prepareItem,weapons} from '../src/catalog.ts'
import {Game} from '../src/game.ts'
import {startLesson,onTime} from '../src/cadence.ts'
import type {Weapon} from '../src/model.ts'

const game=(k:Weapon,id='solfege')=>{
  const s=fresh()
  s.flags.opened=true
  s.inventory.push(...(Object.keys(weapons).filter(a=>a!=='fork') as Weapon[]))
  s.weapon=k==='fork'?'needle':'fork'
  prepareItem(s,k)
  const g=new Game(s)
  g.enter(id,id==='solfege'?247:201,222)
  return g
}
const tap=(g:Game,k:number)=>g.step(DT,{axis:0,held:k,press:k,release:0})
function run(g:Game,steps:number){
  for(let i=0;i<steps;i++)g.step(DT)
}
test('Each of the ten blades has a call-and-response effect. The timing applies once per actual sword hit',()=>{
  for(const k of Object.keys(weapons) as Weapon[]){
    const g=game(k),s=g.s,p=g.p
    startLesson(g,'together')
    p.mp=4
    tap(g,Key.attack)
    for(let j=0;j<60&&!onTime(g);j++)run(g,1)
    assert.ok(onTime(g),k)
    tap(g,Key.swap)
    run(g,8)
    assert.equal(s.weapon,k)
    assert.equal(s.duets,1)
    assert.equal(g.lesson?.score,1)
    assert.ok(!onTime(g))
    if(k==='fork')assert.ok(p.mp>4)
    if(k==='needle'||k==='glass')assert.equal(g.shots.length,3)
    if(k==='bluefin')assert.equal(g.shots.length,2)
    if(k==='dirge')assert.equal(g.zones.length,2)
    if(k==='reed')assert.deepEqual(g.zones.map(r=>r.dir),[-1,1])
    if(k==='tutor')assert.ok(p.parry>0)
    tap(g,Key.swap)
    run(g,120)
    assert.equal(s.duets,1)
    assert.equal(g.lesson?.score,1)
  }
})
test('An early exchange, a whiff, an expired response and an inactive gong only swap gear',()=>{
  for(const way of ['early','late','empty','inactive']){
    const g=game('glass')
    if(way!=='inactive')startLesson(g,'together')
    if(way==='empty')g.p.face=-1
    tap(g,Key.attack)
    run(g,way==='early'?7:way==='late'?65:20)
    tap(g,Key.swap)
    run(g,31)
    assert.equal(g.s.weapon,'glass')
    assert.equal(g.s.duets,0)
  }
})
test('Missed training projectiles cannot injure or heal the player and stop when leaving the room',()=>{
 const g=game('sabre','school')
 g.p.hp=26
 startLesson(g,'return')
 run(g,1320)
 assert.equal(g.p.hp,26)
 assert.equal(g.s.parries,0)
 assert.equal(g.lesson?.score,0)
 assert.equal(g.hitsTaken,0)
 assert.equal(g.s.flags.pupil,undefined)
 g.enter('lantern',42,222)
 assert.equal(g.lesson,null)
 assert.equal(g.shots.length,0)
})
test('Real melee contacts start the same glow window outside the school',()=>{
 const g=game('glass','breakwater')
 g.enter('breakwater',513,222)
 tap(g,Key.attack)
 for(let j=0;j<77&&!onTime(g);j++)run(g,1)
 assert.ok(onTime(g))
 tap(g,Key.swap)
 run(g,16)
 assert.equal(g.s.weapon,'glass')
 assert.equal(g.s.duets,1)
})

