import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Rehearsal} from '../src/rehearsal.ts'
import {fresh,defaults} from '../src/save.ts'
import {Key} from '../src/controls.ts'
import type {Difficulty,Species} from '../src/model.ts'
import {breakable} from '../src/splinters.ts'
import {DT} from '../src/math.ts'

function turn(kind:Species,move:number,mode:Difficulty='normal',late=false){
  const s=fresh(0,mode)
  s.seed=493
  const r=new Rehearsal(s,defaults(),{kind,move,late})
  r.ready=0
  return r
}
function play(r:Rehearsal,fn:(n:number)=>number){
  let prev=0,canCut=false
  const seen=new Set<string>()
  for(let n=0;n<961&&!r.result;n++){
    const held=fn(n)
    r.step({held,press:held&~prev,release:prev&~held,axis:(held&Key.left?-1:0)+(held&Key.right?1:0)})
    prev=held
    for(const q of r.g.shots){
      seen.add(q.kind)
      if(q.delay<=0&&breakable(q))canCut=true
    }
    for(const z of r.g.zones)seen.add(z.kind)
  }
  assert(r.result)
  return {kind:r.result.kind,seen,canCut}
}

test('A single jump can invert the silk snare even on a late cue, on both turns in every difficulty',()=>{
  for(const mode of ['story','normal','abyss'] as const)for(const late of [true,false]){
    for(const delay of [0,.27,.67,.96]){
      const r=turn('lampholder',3,mode,late),g=r.g
      const watch=Math.ceil(delay/DT)
      assert.equal(g.lamps.thread?.light.x,148)
      assert(!g.s.flags.wing&&!g.s.flags.thread)
      const a=play(r,n=>n>=watch&&n<watch+33?Key.jump|Key.left|Key.attack:0)
      assert.equal(a.kind,'interrupt')
      assert.equal(g.s.seen.catchWings,true)
      assert.equal(g.hitsTaken,0)
      assert.equal(g.lamps.hits,1)
      assert.equal(g.lamps.thread,undefined)
      assert.equal(r.enemy.state,'recover')
      assert.equal(r.enemy.armor,0)
      assert(r.enemy.next>=1.4)
      assert(!g.zones.some(z=>z.life>0))
    }
  }
})

test('Both red cuts can be dodged without the snare, and cannot be reflected on the ground',()=>{
  for(const move of [3,4])for(const mode of ['story','normal','abyss'] as const){
    const miss=turn('lampholder',move,mode)
    const cue=miss.enemy.next
    assert.equal(play(miss,n=>n===Math.round((cue-.06)/DT)?Key.parry:0).kind,'hit')
    assert(miss.red&&!miss.g.s.parries)
    for(const ahead of [.222,.3,.434]){
      const r=turn('lampholder',move,mode)
      const start=Math.floor((r.enemy.next-ahead)/DT)
      assert.equal(play(r,n=>n>=start&&n<start+63?Key.jump:0).kind,'avoid')
      assert.equal(r.g.lamps.hits,0)
    }
  }
})

test('A golden blade can be parried, and the two vertical cuts stay on their original lanes',()=>{
  const r=turn('lampholder',0)
  assert.equal(play(r,n=>n===98?Key.parry:0).kind,'parry')
  const late=turn('lampholder',1,'normal',true)
  assert.equal(late.g.zones.length,2)
  const xs=late.g.zones.map(z=>z.x+z.w/2)
  assert.deepEqual(xs,[189,298])
  assert.equal(play(late,n=>n<74?Key.left:0).kind,'avoid')
})

test('Deflect the crook to douse the floor, or retreat from the mark before it ignites',()=>{
  const hit=turn('lamplighter',0)
  const dodge=play(hit,n=>n>43&&n<154?Key.jump:0)
  assert.equal(dodge.kind,'hit')
  assert(hit.hitAt>1.2&&hit.red&&dodge.seen.has('fire'))
  const block=play(turn('lamplighter',0),n=>n===60?Key.parry:0)
  assert.equal(block.kind,'parry')
  assert(!block.seen.has('fire'))
  assert.equal(play(turn('lamplighter',0),n=>n>43&&n<154?Key.left:0).kind,'avoid')
})

test('Only a missed swallow dive leaves a cuttable page, never a hit or a successful parry',()=>{
  const idle=play(turn('dart',0),()=>0)
  assert.equal(idle.kind,'hit')
  assert(!idle.seen.has('page'))
  const block=play(turn('dart',0),n=>n===94?Key.parry:0)
  assert.equal(block.kind,'parry')
  assert(!block.seen.has('page'))
  const dodge=play(turn('dart',0),n=>n>43&&n<154?Key.left:0)
  assert.equal(dodge.kind,'avoid')
  assert(dodge.canCut&&dodge.seen.has('page'))
})
