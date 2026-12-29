import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Etude,demonstration,studies} from '../src/etude.ts'
import {Key} from '../src/controls.ts'
import {defaults} from '../src/save.ts'
import {powers} from '../src/catalog.ts'
import {world} from '../src/world.ts'
import type {Ability} from '../src/model.ts'

const ids=Object.keys(powers) as Ability[]
function down(mask=0,previous=0){
  return {press:mask&~previous,held:mask,release:previous&~mask,axis:mask&Key.right?1:0}
}
test('All demonstrations solve in the same physics as the playable lesson',()=>{
  assert.deepEqual(Object.keys(studies),ids)
  for(const id of ids){
    const settings=defaults()
    const r=new Etude(id,settings),other=new Etude(id,settings)
    assert(!world[r.room.id])
    assert(!r.room.exits.length&&r.slow)
    other.again()
    let last=0
    for(let i=0;i<430&&!r.solved;i++){
      const mask=demonstration(id,i)
      r.step()
      other.step(down(mask,last))
      last=mask
      assert.deepEqual([r.g.p.x,r.g.p.y,r.solved],[other.g.p.x,other.g.p.y,other.solved],id+' frame '+i)
      assert.equal(r.g.controller,null)
    }
    assert.ok(r.solved&&other.solved&&r.demo&&!other.demo,id)
    const pos=studies[id].start
    for(let i=0;i<112;i++){r.step();other.step()}
    assert(!r.demo&&!r.solved&&other.solved,id+' handoff')
    assert.deepEqual([r.g.p.x,r.g.p.y],pos)
    assert.deepEqual(settings,defaults())
    assert(!r.g.s.flags['lesson.solved'])
  }
})
test('Landing, breaking seals and crossing veils require an actual action',()=>{
  const omit:Record<Ability,number>={drift:Key.dash,wing:Key.jump,plunge:Key.attack,thread:Key.hook,trace:Key.trace,carp:Key.dash,wick:Key.attack,chime:Key.art}
  for(const id of ids){
    const r=new Etude(id,defaults())
    r.again()
    let last=0
    for(let i=0;i<416;i++){
      const mask=demonstration(id,i)&~(id==='wing'&&i<120?0:omit[id])
      r.step(down(mask,last))
      assert(!r.solved,id+' frame '+i)
      last=mask
    }
    r.step(down(Key.map))
    assert(r.demo&&!r.solved)
    for(let i=0;i<92;i++)r.step()
    r.step(down(Key.jump))
    assert(!r.demo&&!r.solved&&r.g.p.vy<0,id+' immediately jump on takeover')
    r.step(down(Key.heal))
    assert(!r.demo&&!r.solved&&r.tick===0)
    assert.deepEqual([r.g.p.x,r.g.p.y],studies[id].start)
  }
})
