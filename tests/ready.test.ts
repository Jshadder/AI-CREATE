import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Key as K,empty} from '../src/controls.ts'
import {DT} from '../src/math.ts'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {dashStock,dashWait,rushWait,canDash,canFeint,FEI_STEP,KOI_SHOT} from '../src/ready.ts'
import {Vitals} from '../src/vitals.ts'
import {stableFooting} from '../src/weave.ts'

function setup(room='breakwater',x=106,y=222){
  const s=fresh()
  s.seed=871
  s.flags={opened:true,drift:true,carp:true,trace:true,wing:true,spareRoom:true}
  s.charms=['lark','kite']
  const g=new Game(s),v=new Vitals()
  g.enter(room,x,y)
  g.mobs.length=0
  v.init(g)
  function step(n=1,press=0,held=press){
    for(let j=0;j<n;j++){
      g.step(DT,{...empty,press:j===0?press:0,held})
      v.update(g,DT)
    }
  }
  step(3)
  return {s:g.s,p:g.p,g,v,step}
}

test('Kite and lark share the live air stock, lockout, empty slot and landing ticks with the dial',()=>{
  const {s,p,step,v}=setup()
  assert.equal(dashStock(s,p),2)
  assert.ok(canDash(s,p)&&stableFooting(p))
  step(28,K.jump)
  assert.ok(!stableFooting(p))
  step(1,K.dash,K.jump)
  assert.equal(dashStock(s,p),1)
  assert.equal(v.evade.full,dashWait(s))
  assert.equal(p.dashCooldown,v.evade.left)
  assert.equal(v.evade.ratio,0)
  assert.ok(!v.evade.spent&&!canDash(s,p))
  step(32,0,K.jump)
  assert.ok(!canDash(s,p)&&v.evade.ratio>.95)
  step(1,0,K.jump)
  assert.ok(canDash(s,p)&&v.evade.ratio===1&&v.evade.readyAge===0)
  step(1,K.dash)
  assert.equal(dashStock(s,p),0)
  assert.ok(v.evade.spent)
  step(35)
  assert.ok(!p.grounded&&p.dashCooldown===0&&!canDash(s,p))
  assert.ok(v.evade.spent)
  step(1,K.dash)
  assert.equal(p.dash,0)
  let limit=90
  while(!p.grounded&&limit-->0)step()
  assert.ok(p.grounded&&canDash(s,p))
  assert.equal(v.evade.readyAge,0)
  assert.equal(dashStock(s,p),2)
})
test('First boots obey edge grace. No air dash is issued before learning drift',()=>{
  const {s,p}=setup()
  s.flags.drift=false
  s.charms=[]
  assert.equal(dashWait(s),.448)
  p.grounded=false
  p.jumpGrace=.04
  assert.ok(canDash(s,p))
  p.jumpGrace=0
  assert.equal(dashStock(s,p),0)
  s.flags.drift=true
  assert.ok(canDash(s,p))
  p.dashAir=true
  assert.ok(!canDash(s,p))
  s.charms=['lark']
  assert.ok(canDash(s,p))
  p.dodge=1
  assert.ok(!canDash(s,p))
})
test('The rim only shows the open parry window. Its recovery continues separately',()=>{
  const {s,p,v,step}=setup()
  s.charms=['seal']
  step(1,K.parry)
  assert.equal(v.window.full,.255)
  assert.equal(v.guard.full,.438)
  step(31)
  assert.ok(!p.parry&&!v.window.left&&v.guard.left>0)
  step(21)
  assert.ok(v.guard.ratio<1)
  step()
  assert.equal(v.guard.readyAge,0)
  assert.equal(v.guard.ratio,1)
  assert.equal(p.parryCD,0)
  s.weapon='tutor'
  step(1,K.skill)
  assert.equal(v.window.full,.5)
  assert.equal(v.guard.full,.74)
})
test('Swimming uses the porcelain acceleration and shot waits. Leaving the pool starts without a false ready flash',()=>{
  const {g,p,s,v,step}=setup('lotus',252,204)
  assert.ok(p.swim)
  step(1,K.attack)
  assert.equal(p.attackCD,KOI_SHOT)
  step(1,K.dash)
  assert.equal(v.actor,'carp')
  assert.equal(v.evade.left,rushWait(s))
  assert.equal(p.dashCooldown,0)
  assert.equal(p.rushCD,v.evade.left)
  g.enter('breakwater',106,222)
  step()
  assert.equal(v.actor,'hero')
  assert.ok(!v.evade.left&&v.evade.readyAge>5)
})
test('The same action buttons drive separate cooldowns on the upper street. A switch is not a fresh charge',()=>{
  const {g,p,v,step}=setup('shutters',147)
  const d=g.duo!
  step(1,K.art)
  assert.ok(d.top&&v.actor==='fei'&&canFeint(d.fei))
  step(1,K.dash)
  assert.ok(!canFeint(d.fei))
  assert.equal(v.evade.left,FEI_STEP)
  assert.equal(p.dashCooldown,0)
  step(1,K.art)
  assert.equal(v.actor,'hero')
  assert.ok(!v.evade.left&&v.evade.readyAge>5)
  step(1,K.art)
  assert.equal(v.evade.left,d.fei.dashCooldown)
  assert.equal(v.evade.full,FEI_STEP)
  step(42)
  assert.ok(canFeint(d.fei)&&!v.evade.left)
})
