import test from 'node:test'
import assert from 'node:assert/strict'
import {BrassHall} from '../src/brasshall.ts'
import {Game} from '../src/game.ts'
import {fresh,defaults} from '../src/save.ts'
import {hurtHero} from '../src/combat.ts'
import {Key as K,empty} from '../src/controls.ts'
import {DT} from '../src/math.ts'
import {forms} from '../src/forms.ts'

function hit(pool=false){
  const s=fresh()
  s.flags={opened:true,wing:true,carp:true,drift:true}
  const g=new Game(s),p=g.p
  g.enter(pool?'lotus':'breakwater',pool?252:145,222)
  g.mobs=[]
  for(let i=0;i<70;i++)g.step(DT,empty)
  p.inv=0
  p.jumpBuffer=p.swingBuffer=.1
  assert(hurtHero(g,4,p.x+9,p.y-9,'test'))
  assert.equal(p.jumpBuffer+p.swingBuffer,0)
  assert.equal(p.swim,pool)
  return g
}
const action=(press:number)=>({...empty,held:press,press})
function recover(g:Game,seq:number[]){
  let i=0
  while(i<55&&g.p.hurt>0){
    assert(!g.p.swing&&!g.p.dash&&!g.p.parry&&!g.p.rush&&!g.p.spell&&!g.p.drink)
    g.step(DT,action(seq[i++]||0))
  }
  assert.equal(g.p.hurt,0)
  assert.equal(i,31)
}

test('A fresh tap in hit stop, early recoil or late recoil executes on the first actionable step',()=>{
  for(const offset of [0,6,9,13,27,30]){
    for(const [key,pose] of [[K.attack,'cut'],[K.dash,'dash'],[K.skill,'rise'],[K.heal,'drink'],[K.parry,'guard'],[K.art,'cast']] as const){
      const g=hit()
      recover(g,[...Array(offset).fill(0),key])
      assert.equal(g.p.pose,pose,pose+' at '+offset+' found '+g.p.pose)
      if(key===K.skill)assert.equal(g.p.swing?.skill,'fork')
    }
  }
})
test('The later recovery decision wins across freeze boundaries without spending on the old one',()=>{
  for(const offset of [2,9,17,30]){
    for(const [first,last,pose] of [[K.skill,K.dash,'dash'],[K.heal,K.parry,'guard'],[K.parry,K.attack,'cut'],[K.dash,K.art,'cast']] as const){
      const g=hit(),v=g.p.vials
      recover(g,[first,...Array(offset-1).fill(0),last])
      assert.equal(g.p.pose,pose)
      assert.equal(g.p.formBuffer+g.p.drinkBuffer+g.p.dashBuffer+g.p.parryBuffer,0)
      const n=g.p.swingCount
      for(let i=0;i<87;i++)g.step(DT,empty)
      assert.equal(g.p.vials,v)
      assert.equal(g.p.formCD,0)
      assert.equal(g.p.swingCount,n)
    }
  }
})
test('Fish recovery honours the new rush or shot without inheriting the previous cast',()=>{
  for(const key of [K.dash,K.attack]){
    const g=hit(true)
    recover(g,[key])
    assert(g.p.swim)
    assert.equal(g.p.rush>0,key===K.dash)
    assert.equal(g.shots.some(q=>q.kind==='fish'),key===K.attack)
  }
})
test('Scissors practice accepts a form during the second knife impact and plays it once',()=>{
  const s=fresh()
  s.inventory.push('snips')
  const h=new BrassHall(s,defaults(),'snips')
  for(let i=0;i<320&&h.demo;i++)h.step()
  assert(!h.demo)
  for(let i=0;i<326;i++)h.step()
  const g=h.g
  assert(g.timeStop&&g.p.hurt)
  const mp=g.p.mp
  h.step(action(K.skill))
  for(let i=0;i<54;i++)h.step()
  assert(h.used)
  assert.equal(g.p.swingCount,1)
  assert.equal(g.p.mp,mp-forms.snips.mp)
})
