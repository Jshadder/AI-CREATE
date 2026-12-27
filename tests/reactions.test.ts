import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh,defaults} from '../src/save.ts'
import {hurtMob} from '../src/combat.ts'
import {spawnMob,simulateMobs} from '../src/foes.ts'
import {restingPose,surface} from '../src/remains.ts'
import {monsters,isBoss} from '../src/catalog.ts'
import {DT} from '../src/math.ts'
import type {Species} from '../src/model.ts'

function encounter(kind:Species,damage=true){
  const s=fresh()
  s.flags.opened=true
  s.seed=1192
  const g=new Game(s,{...defaults(),damage})
  g.enter('breakwater',122,222)
  const m=spawnMob(g,{id:'sample'+kind,kind,x:145,y:monsters[kind].fly?194:222,dir:-1})
  g.mobs=[m]
  return {g,m}
}

test('Turning off damage numbers preserves drop rolls and the next enemy action',()=>{
  const attempt=(damage:boolean)=>{
    const {g,m}=encounter('pike',damage)
    hurtMob(g,m,3,1)
    hurtMob(g,m,1200,1,'counter',true)
    assert.equal(g.pops.some(p=>/^[0-9]+$/.test(p.text)),damage)
    const second=spawnMob(g,{id:'after',x:159,y:222,kind:'crab',dir:-1})
    g.mobs.push(second)
    g.p.inv=3
    for(let i=0;i<220;i++)simulateMobs(g,DT)
    return {loot:g.drops,random:g.random(),x:second.x,next:second.next,cycle:second.cycle,cooldown:second.cooldown}
  }
  assert.deepEqual(attempt(true),attempt(false))
})

test('All regular foes lose their harmful body and drop loot before dissolving',()=>{
  const types=Object.keys(monsters) as Species[]
  for(const k of types.filter(k=>!isBoss(k))){
    const {g,m}=encounter(k)
    assert(surface[k],k)
    assert(hurtMob(g,m,1200,1,'counter',true))
    assert.equal(m.dead,true)
    assert.equal(g.s.bestiary[k],1)
    assert.equal(g.remains.length,1)
    assert(g.drops.some(d=>d.kind==='coin'))
    assert.equal(hurtMob(g,m,1200,1),false)
    const hp=g.p.hp
    g.p.inv=0
    g.p.x=m.x
    const frames=new Set<number>()
    let previous=0
    for(let i=0;i<163;i++){
      simulateMobs(g,DT)
      const q=g.remains[0]
      if(!q)break
      const a=restingPose(q)
      assert(a.ash>=previous&&a.ash<=1)
      previous=a.ash
      frames.add(a.frame)
      assert(Number.isFinite(a.x+a.y))
      g.updateFx(DT)
    }
    assert.deepEqual([...frames],[6,7],k)
    assert(previous>.95)
    assert.equal(g.p.hp,hp)
    assert.equal(g.remains.length,0)
    assert.equal(g.s.bestiary[k],1)
  }
})

test('An area transition discards unfinished effects',()=>{
  const {g,m}=encounter('moth')
  hurtMob(g,m,1200,1,'counter',true)
  g.updateFx(.15)
  assert(g.remains.length)
  g.enter('breakwater',130,222)
  assert.equal(g.remains.length,0)
})
