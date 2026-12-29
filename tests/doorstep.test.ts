import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Pilot,seed} from './pilot.ts'
import {fresh,importSave,exportSave} from '../src/save.ts'
import {recollections} from '../src/remembrance.ts'
import {Key as K} from '../src/controls.ts'
import {duration} from '../src/duet.ts'
import {answer,beat,companionStep} from '../src/companion.ts'
import {DT} from '../src/math.ts'
import {mapMarks,selectQuest,journalEntries,questID,activeQuest} from '../src/quest.ts'
import {detail} from '../src/loadout.ts'
import {weapons,atk} from '../src/catalog.ts'
import type {Weapon} from '../src/model.ts'

function pilot(id:string,x:number,story=false){
  const s=fresh(1,story?'story':'normal')
  Object.assign(s,{current:id,seed,start:{x,y:222}})
  Object.assign(s.flags,{opened:true,oath:true,keeper:true,twin:true,safeHarbor:true,drift:true})
  return new Pilot(s)
}

test('East pocket first with the shipped controls. Enter, leave through the lower lift, resume and find the other half',()=>{
  const p=pilot('lowbell',405),s=p.s
  const q=journalEntries(s,p.id).find(q=>questID(q)==='doorstep')!
  assert.ok(q)
  selectQuest(s,q)
  assert.deepEqual(mapMarks(s,p.id).targets,['lowbell'])
  p.run('@lockshop w213 @friend !spareRoom')
  assert.deepEqual(mapMarks(s,p.id).targets,['swallows','needleStreet'])
  p.run('R :needleStreet pass walk147 pass w362 x15 !firstMoon R')
  p.run(':shutters w147 pass walk225 hop334 walk367 stab367 pass w228 j327 w346 x13 !halfHour R')
  p.run(':ironKey w350 @silverBit !silverBit')
  assert.deepEqual(mapMarks(s,p.id).targets,['swallows','brassKey'])
  p.run('L :shutters w340 j238 L :needleStreet L :lockshop w350 @inside :inside w244 @friend')
  assert.ok(!s.flags.frontDoor)
  const a=new Pilot(importSave(exportSave(s),0)!)
  a.run('w98 @lockshop L :swallows pass walk129 x !firstSun pass L')
  a.run(':chainwalk w304 pass walk399 hop290 walk130 x !starLock pass L')
  a.run(':glassSteps pass walk330 pass w401 j294 w158 pass hop229 walk115 x pass w132 x-10 !clasp L')
  a.run(':brassKey w180 @brassBit !brassBit R')
  assert.deepEqual(mapMarks(a.s,a.id).targets,['inside'])
  a.run(':glassSteps w307 j414 R R R :lockshop w350 @inside w243 @friend !frontDoor')
  const b=importSave(exportSave(a.s),0)!
  assert.deepEqual(recollections(b).map(v=>v.id),['showing','insideOut'])
  assert.ok(!activeQuest(b,b.current))
  assert.equal(a.falls+p.falls+a.hits+p.hits,0)
  assert.ok(b.flags.frontDoor)
  assert.equal(b.savedMP,68)
  assert.deepEqual(b.endings,[])
})

test('Both high entrances respect the existing voyage. A cleared gate holds on return',()=>{
  const p=pilot('lowbell',405)
  p.s.flags.safeHarbor=false
  p.interact('lockshop')
  assert.equal(p.id,'lowbell')
  p.s.flags.safeHarbor=true;p.run('@lockshop :lockshop w353 @inside')
  assert.equal(p.id,'lockshop')
  p.g.enter('undertow',241,222)
  p.interact('brassKey')
  assert.equal(p.id,'undertow')
  p.g.enter('needleStreet',21,222)
  p.run('b179')
  assert.equal(p.id,'needleStreet')
  assert.ok(p.x<235)
  p.run('pass walk147 pass w362 x13 !firstMoon')
  const a=new Pilot(importSave(exportSave(p.s),0)!)
  assert.equal(a.g.duo!.bars[0].wall.active,false)
  a.run('R :shutters')
  assert.equal(a.s.deaths,0)
})

test('A switch cannot spend magic, carry a cast into a doorway, or lose a buffered swing to hit stop',()=>{
  for(const side of [false,true]){
    const p=pilot('swallows',137)
    const v=p.p.mp
    if(side)p.run('pass')
    p.g.freeze(.061)
    p.tap(K.art)
    p.tap(K.attack|K.left)
    p.idle(7)
    const d=p.g.duo!
    assert.equal(d.top,!side)
    if(side)assert.ok(p.p.swing)
    else assert.ok(d.strike)
    assert.equal(p.p.mp,v)
    assert.equal(p.p.spellBuffer+p.p.spell,0)
  }
})

test('Two independent latches cannot crush an actor. They hold after the other crosses and both actors can backtrack',()=>{
  const p=pilot('glassSteps',462)
  p.s.flags.starLock=true
  p.run('pass walk330 pass w398 j296 w257 pass')
  const bars=p.g.duo!.bars
  assert.equal(bars[0].wall.active,false)
  p.frame(K.right,35)
  assert.equal(bars[0].plate,false)
  assert.equal(bars[0].wall.active,false)
  p.run('pass w159 pass')
  assert.equal(bars[0].pinned,true)
  p.run('walk326 hop231 walk108 pass')
  assert.ok(bars[1].pinned)
  p.run('w302 j408 R :chainwalk')
  assert.ok(!p.s.flags.clasp)
})

test('The first sword starts a timer once only. Pausing consumes no response time and missing three relaxes the limit',()=>{
  const p=pilot('shutters',345)
  const d=p.g.duo!
  assert.equal(duration(p.g,d),3.8)
  for(let k=1;k<=3;k++){
    p.run('w347 x11 i20')
    assert.ok(d.lower)
    const t=d.elapsed
    p.press(K.menu)
    assert.equal(p.menu,'pause')
    assert.equal(d.elapsed,t)
    p.idle(451)
    assert.equal(d.misses,k)
    assert.ok(!d.lower&&!d.upper)
  }
  assert.equal(duration(p.g,d),Infinity)
  const e=pilot('shutters',345,true)
  e.run('x15 i500')
  assert.ok(e.g.duo!.lower)
  assert.equal(e.g.duo!.misses,0)
})

test('Every equipped blade can strike the low gong. Spells and traces never fill in the other role',()=>{
  for(const k of Object.keys(weapons) as Weapon[]){
    const p=pilot('needleStreet',364)
    p.s.flags.trace=true
    p.s.weapon=k
    p.tap(K.trace)
    assert.ok(!p.g.trace)
    p.run('x13 !firstMoon')
    assert.ok(p.g.duo!.lower,k)
  }
})

test('The spare key and the watch are both required for a single follow-up to a normal finisher',()=>{
  for(const equipped of [true,false])for(const earned of [true,false]){
    const p=pilot('breakwater',376),{s,g}=p
    const m=g.mobs[0]
    s.flags.frontDoor=earned
    s.inventory.push('moon')
    if(equipped)s.charms.push('moon')
    assert.equal(detail(s,'moon').includes('第三剑'),earned)
    p.frame(K.attack,2)
    assert.equal(g.p.swing?.kind,'cut')
    answer(g,m,'sword')
    assert.ok(!g.partner?.strike)
    g.p.swing!.kind='finish'
    answer(g,m,'sword')
    assert.equal(!!g.partner?.strike,earned&&equipped)
    if(!earned||!equipped)continue
    const pair=g.partner!
    assert.equal(pair.strike!.power,Math.round(atk(s)*1.08))
    const hp=m.hp
    for(let j=0;j<Math.floor(beat/DT);j++)companionStep(g,DT)
    assert.equal(m.hp,hp)
    companionStep(g,DT)
    assert.ok(m.hp<hp)
    assert.ok(pair.cool>1.9)
    for(let j=0;j<99;j++)companionStep(g,DT)
    const remaining=m.hp
    answer(g,m,'parry')
    assert.equal(pair.strike,null)
    assert.equal(m.hp,remaining)
  }
})
