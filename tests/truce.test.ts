import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh,exportSave,importSave} from '../src/save.ts'
import {DT,FLOOR,W,sign} from '../src/math.ts'
import {Key,empty} from '../src/controls.ts'
import {world} from '../src/world.ts'
import {hurtMob} from '../src/combat.ts'
import {recollections} from '../src/remembrance.ts'
import {stance,trucePose,rapier,leaveSword} from '../src/truce.ts'

test('An off-centre finish leaves both the lift and the hilt within reach, in either order',()=>{
  for(let x=8;x<=W-8;x++){
    for(let boss=22;boss<=W-22;boss+=5){
      const p=stance(x,boss)
      const guard=p.x+p.d*20
      assert.equal(sign(x-p.x),p.d)
      assert.ok(Math.abs(x-p.x)>=48)
      assert.ok(Math.abs(378-guard)>=33&&Math.abs(378-p.x)>=33)
      assert.ok(p.x>=34&&p.x<=W-34)
      assert.ok(guard+p.d*26>=8&&guard+p.d*26<=W-8)
    }
  }
})
function duel(x=258,b=218){
  const s=fresh()
  Object.assign(s,{current:'mirror',start:{x,y:FLOOR}})
  Object.assign(s.flags,{opened:true,westBell:true,eastBell:true})
  const g=new Game(s)
  g.commands.length=0
  g.beginBoss()
  const m=g.boss!
  Object.assign(m,{safe:0,x:b,y:FLOOR})
  g.time=1
  hurtMob(g,m,9999,sign(b-x))
  assert.ok(g.victory>0&&s.flags.twin)
  assert.ok(!g.partner&&leaveSword(s))
  return {s,g,m}
}
function end(g:Game){
  let n=0
  for(;n<380&&g.victory>0;n++)g.step(DT)
  assert.ok(n<380&&g.partner)
  g.commands.length=0
  return g.partner!
}
const use={...empty,held:Key.use,press:Key.use}
test('Aerial and close-range victories hand the last pose and sword to a single noncombatant',()=>{
  const base=world.mirror.objects.find(o=>o.kind==='friend')!
  for(const [x,b] of [[258,218],[21,31],[382,362],[378,167],[348,413],[445,401],[240,238]]){
    const {s,g,m}=duel(x,b)
    m.origin.y=133
    const a=end(g)
    assert.equal(base.x,161)
    assert.notEqual(a.hilt,base)
    assert.ok(!g.boss&&g.p.grounded&&!g.fight)
    assert.equal(m.y,FLOOR)
    assert.equal(m.x,a.x)
    assert.equal(a.cel,trucePose(m.dying))
    const tip=rapier(m)
    assert.equal(tip.x,a.hilt!.x)
    assert.ok(Math.abs(tip.y-(FLOOR-2.42))<.001)
    for(const id of ['disarm','plate','unmask'])assert.equal(g.sounds.filter(e=>e.name===id).length,1)
    g.p.x=378;g.objectStep(empty)
    assert.equal(g.focus?.kind,'lift')
    g.p.x=tip.x;g.objectStep(empty)
    assert.equal(g.prompt(),'把剑还给绯')
    g.step(DT,use)
    assert.ok(s.flags.returnedSword&&!leaveSword(s))
    assert.equal(a.hilt!.x,a.x)
    assert.equal(base.x,161)
    assert.equal(g.commands.at(-1)?.type,'dialogue')
    g.commands.length=0
    for(let i=0;i<240;i++)g.step(DT)
    assert.ok(a.cel<2)
    g.p.x=378;g.objectStep(empty)
    assert.equal(g.focus?.kind,'lift')
    g.p.x=a.x;g.objectStep(use)
    assert.equal(g.prompt(),'问绯去向')
    const copy=importSave(exportSave(s),0)!
    assert.deepEqual(recollections(copy).map(o=>o.id),['palm','reed'])
    const again=new Game(copy)
    assert.notEqual(again.partner!.cel,47)
  }
})
test('A reload during the disarm sequence permits the gift. Leaving for the sluices lets Fei retrieve the blade herself',()=>{
  const {s}=duel()
  const copy=importSave(exportSave(s),0)!
  assert.ok(copy.flags.twin&&!copy.flags.returnedSword)
  assert.equal(new Game(copy).partner?.cel,47)
  assert.deepEqual(recollections(copy).map(o=>o.id),['palm'])
  for(const key of ['towerOpened','holdEast','safeHarbor']){
    copy.flags[key]=true
    assert.ok(!leaveSword(copy))
    assert.notEqual(new Game(copy).partner?.cel,47)
    delete copy.flags[key]
  }
})
