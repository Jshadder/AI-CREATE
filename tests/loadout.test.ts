import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../src/save.ts'
import {bladeStats,songStats,tuning,stock,replaceCharm,detail} from '../src/loadout.ts'
import {cost,atk,mpMax,hpMax,critRate,storeItems,arts,weapons} from '../src/catalog.ts'
import {Game} from '../src/game.ts'
import type {Weapon,Art} from '../src/model.ts'

test('Equipment comparisons are pure and use the same numbers as attacks, including charms and tuning',()=>{
  const s=fresh()
  s.level=19;s.shards=8;s.rank.dirge=2;s.soul=4;s.charms=['eye','clapper']
  const keep=structuredClone(s)
  for(const w of Object.keys(weapons) as Weapon[]){
    const [damage,chance,fast,span,earn,rank]=bladeStats(s,w)
    assert.equal(damage.value,atk(s,w))
    assert.equal(damage.before,atk(s))
    assert.equal(chance.value,critRate(s,w))
    assert.equal(fast.value,Math.round(weapons[w].speed*100))
    assert.equal(span.value,weapons[w].reach)
    assert.equal(earn.value,weapons[w].gain)
    assert.equal(rank.value,s.rank[w]||0)
  }
  for(const a of Object.keys(arts) as Art[]){
    const [power,fee,cd,casts]=songStats(s,a)
    assert.equal(fee.value,cost(s,a))
    assert.equal(cd.value,arts[a].cd)
    assert.equal(casts.value,Math.floor(mpMax(s)/fee.value))
    if(fee.value>fee.before)assert.equal(fee.benefit,-1)
    if(fee.value<fee.before)assert.equal(fee.benefit,1)
  }
  assert.deepEqual(s,keep)
})
test('The last coin and piece of ore buy just the advertised strength, with no charge at rank 3',()=>{
  const g=new Game(fresh()),s=g.s
  for(let rank=0;rank<3;rank++){
    const q=tuning(s,'fork')
    assert.equal(q.ready,false)
    s.coins=q.price-1;s.ore=q.ore-1
    assert.equal(tuning(s,'fork').short,'1 枚银铢、1 块星铁')
    assert.equal(g.forge('fork'),false)
    s.coins++
    assert.equal(tuning(s,'fork').short,'1 块星铁')
    assert.equal(g.forge('fork'),false)
    s.ore++
    assert.equal(tuning(s,'fork').ready,true)
    assert.ok(g.forge('fork'))
    assert.equal(s.coins+s.ore,0)
    assert.equal(atk(s),q.future)
  }
  s.coins=250;s.ore=4
  assert.equal(tuning(s,'fork').max,true)
  assert.equal(g.forge('fork'),false)
  assert.equal(s.coins,250)
  assert.equal(s.ore,4)
})
test('Stock, sold items, repeatable ore, and gates agree with the trade itself',()=>{
  const g=new Game(fresh()),s=g.s
  for(let i=0;i<storeItems.length;i++){
    const item=storeItems[i]
    s.coins=item.price
    if(item.gate){
      delete s.flags[item.gate]
      assert.equal(stock(s,i),null)
      assert.equal(g.buy(i),false)
      s.flags[item.gate]=true
    }
    s.coins--
    assert.equal(stock(s,i)?.short,1)
    assert.equal(g.buy(i),false)
    s.coins++
    assert.ok(g.buy(i))
    assert.equal(s.coins,0)
    assert.equal(stock(s,i)?.sold,item.id!=='ore')
    s.coins=item.price
    assert.equal(g.buy(i),item.id==='ore')
    assert.equal(s.coins,item.id==='ore'?0:item.price)
  }
})
test('Replacing a life charm clamps the saved value and cannot duplicate or create charms',()=>{
  const s=fresh()
  s.inventory.push('ruby','eye','moon')
  s.charms=['eye','ruby'];s.savedHP=hpMax(s)
  assert.equal(s.savedHP,130)
  assert.equal(replaceCharm(s,'eye',1),false)
  assert.equal(replaceCharm(s,'ash',1),false)
  assert.equal(replaceCharm(s,'moon',2),false)
  assert.equal(replaceCharm(s,'moon',1),true)
  assert.deepEqual(s.charms,['eye','moon'])
  assert.equal(s.savedHP,100)
  assert.ok(!detail(s,'moon').includes('绯'))
  s.flags.safeHarbor=true
  assert.ok(detail(s,'moon').includes('绯'))
})
