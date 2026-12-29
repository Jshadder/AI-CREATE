import {test} from 'node:test'
import assert from 'node:assert/strict'
import {OtherHand} from '../src/otherhand.ts'
import {Swordbook,impressions,replies} from '../src/swordbook.ts'
import {defaults,fresh,parseSave} from '../src/save.ts'
import {Key,empty} from '../src/controls.ts'
import {Game} from '../src/game.ts'
import {DT} from '../src/math.ts'
import type {Save,Attack,Weapon} from '../src/model.ts'

const tap=(k:number)=>({held:k,press:k,release:0,axis:0})
function start(s:Save){
  const r=new OtherHand(s,defaults())
  for(let n=0;n<30;n++)r.step()
  r.forward(true)
  return r
}
test('The duel records actual weapon and action choices, never losing them on export',()=>{
  const s=fresh();s.flags.opened=true;s.start={x:354,y:222};s.current='mirror'
  s.weapon='needle';s.inventory.push('needle')
  const g=new Game(s,defaults())
  g.beginBoss();g.step(DT,tap(Key.attack))
  assert.equal(impressions(s).length,0)
  g.grantVictory('twin')
  const saved=parseSave(JSON.parse(JSON.stringify(s)),0)!
  const a=impressions(saved)
  assert.equal(a.length,1)
  assert.equal(a[0].kind,'cut')
  assert.equal(a[0].weapon,'needle')
  assert.equal(start(saved).own,true)
})
test('A bounded swordbook rejects broken records and retains the closing tempo',()=>{
  const s=fresh(),a=new Swordbook()
  for(let i=0;i<29;i++)a.mark(.45*i,'needle','rise')
  a.mark(.45*29,'dirge','finish','dirge')
  a.mark(.45*30,'sabre','cut',undefined,'petal')
  a.commit(s)
  const b=impressions(s)
  assert.equal(b.length,24)
  assert.equal(b.at(-1)?.delay,.45)
  assert.equal(b.at(-1)?.art,'petal')
  assert.equal(b.at(-2)?.skill,'dirge')
  for(const code of ['foil1/90a0','foil1/111zz0','foil1/4500a/','foil1/999'.repeat(290)]){
    assert.equal(impressions({events:[code]}).length,0)
  }
})
test('Six timed parries, three different answers. No campaign HP, elapsed time or equipment is borrowed',()=>{
  const s=fresh(),old=JSON.stringify(s)
  let writes=0
  for(const [i,k] of [Key.parry,Key.dash,0,0].entries()){
    const r=start(s)
    r.record=()=>{writes++}
    assert.equal(r.own,false)
    for(let n=0;r.result<0&&n<5200;n++){
      const input=r.last?k:r.wait<.118&&r.wait>0?Key.parry:0
      r.step(input?tap(input):empty)
    }
    assert.equal(r.result,Math.min(i,2),[i,r.index,r.errors,r.wait,r.text].join('/'))
    assert.equal(r.errors,0)
    assert.equal(r.g.s.parries,6)
    assert.equal(r.turns,7)
    for(let n=0;n<30;n++)r.step()
    r.forward(true)
    assert.equal(r.finished,true)
    assert.equal(writes,Math.min(3,i+1))
    assert.equal(JSON.stringify({...s,events:[]}),old)
  }
  assert.deepEqual(replies(parseSave(s,0)!),[true,true,true])
})
test('All recorded sword families allow an assisted answer and can restart',()=>{
  const kinds:Attack['kind'][]=['cut','rise','upper','low','finish','counter','fall','dive']
  const steel:Weapon[]=['fork','needle','sabre','dirge','baton','coral','bluefin','reed','glass','tutor']
  for(const [i,weapon] of steel.entries()){
    const s=fresh(),a=new Swordbook()
    for(let k=0;k<7;k++)a.mark(.26*k,weapon,kinds[(k+i)%kinds.length])
    a.commit(s)
    const r=start(s)
    for(let n=0;n<800&&!r.errors;n++)r.step()
    assert.equal(r.errors,1,weapon)
    r.step(tap(Key.map))
    assert.equal(r.errors,0)
    for(let n=0;n<6500&&r.result<0;n++)r.step({held:Key.parry,press:0,release:0,axis:0})
    assert.equal(r.result,0,[weapon,r.index,r.errors,r.text].join('/'))
    assert.equal(r.errors,3)
  }
})
test('A tap at the first hint is held until contact and the last tap wins',()=>{
  for(const [keys,answer] of [[[Key.dash],1],[[Key.parry],0],[[Key.dash,Key.parry,Key.attack],2]] as [number[],number][]){
    const r=start(fresh())
    for(let n=0;!r.last&&n<4900;n++)r.step(r.wait>0&&r.wait<.12?tap(Key.parry):empty)
    assert.equal(r.last,true)
    for(const k of keys){r.step(tap(k));r.step(empty)}
    assert.equal(r.picked,answer)
    for(let n=0;n<461;n++)r.step()
    assert.equal(r.result,answer)
  }
})

test('The eleventh weapon fits a three-character stamp without changing old steel indices',()=>{
  const old=impressions({events:['foil1/90a52c']})
  assert.deepEqual(old.map(k=>k.weapon),['reed','glass'])
  const s=fresh(),book=new Swordbook()
  book.mark(1,'snips','rise','snips');book.mark(1.4,'reed','finish')
  book.commit(s)
  const next=parseSave(JSON.parse(JSON.stringify(s)),0)!
  assert.equal(next.events.find(k=>k.startsWith('foil1/')),'foil1/a9c928')
  const strokes=impressions(next)
  assert.deepEqual(strokes.map(k=>k.weapon),['snips','reed'])
  assert.equal(strokes[0].skill,'snips')
  assert.equal(strokes[1].delay,.4)
})
