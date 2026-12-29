import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {hurtHero,hurtMob,fireShot} from '../src/combat.ts'
import {simulateMobs} from '../src/foes.ts'
import {advantage,againstArmour,breakableNow} from '../src/balance.ts'
import {DT} from '../src/math.ts'

function open(){
  const s=fresh()
  s.seed=1824
  const g=new Game(s)
  g.enter('customs',105,222)
  const b=g.boss!
  g.fight=true
  g.p.inv=100
  Object.assign(b,{state:'wind',time:.051,next:.745,safe:0,glow:1,armor:1,stagger:.96})
  return {g,b,p:g.p}
}
test('Gold progress survives an armoured windup. The blue punish lasts the real damage bonus',()=>{
  const {g,b}=open()
  hurtMob(g,b,11,1,'sword',true)
  assert.ok(againstArmour(b))
  for(let j=0;j<22;j++)simulateMobs(g,DT)
  assert.equal(b.stagger,1)
  assert.equal(advantage(b),0)
  b.armor=0
  assert.ok(breakableNow(b))
  simulateMobs(g,DT)
  assert.equal(b.stagger,0)
  assert.equal(b.stunnedBy,'balance')
  assert.equal(advantage(b),1)
  const hp=b.hp
  hurtMob(g,b,100,1,'sword')
  assert.equal(hp-b.hp,128)
  for(let j=0;j<91;j++)simulateMobs(g,DT)
  assert.ok(advantage(b)>0&&advantage(b)<.02)
  simulateMobs(g,DT)
  assert.equal(advantage(b),0)
  const next=b.hp
  hurtMob(g,b,100,1,'sword')
  assert.equal(next-b.hp,100)
})
test('A close parry has a shorter opening and retains accrued poise damage',()=>{
  const {g,b,p}=open()
  p.parry=.15
  hurtHero(g,15,b.x,b.y,b.id,true)
  assert.equal(b.stunnedBy,'parry')
  assert.equal(b.stagger,.96)
  assert.equal(advantage(b),1)
  for(let j=0;j<22;j++)simulateMobs(g,DT)
  assert.ok(advantage(b)>.49&&advantage(b)<.51)
  for(let j=0;j<23;j++)simulateMobs(g,DT)
  assert.equal(advantage(b),0)
  assert.ok(b.stagger>.90)
})
test('Reflecting a ranged attack does not show a free strike on an active foe',()=>{
  const {g,b,p}=open()
  p.parry=.15
  const shot=fireShot(g,b.x,b.y-17,p.x,p.y-17,190,10,'orb',false,'#fa9',{owner:b.id})
  hurtHero(g,15,b.x,b.y,b.id,true,shot)
  assert.equal(p.parry,0)
  assert.ok(shot.fromHero)
  assert.equal(advantage(b),0)
  assert.equal(b.state,'wind')
})
