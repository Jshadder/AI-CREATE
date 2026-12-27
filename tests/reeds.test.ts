import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,fresh,exportSave,importSave} from '../src/save.ts'
import {Key,empty} from '../src/controls.ts'
import {Reeds} from '../src/reeds.ts'
import {Game} from '../src/game.ts'
import {DT,FLOOR as F} from '../src/math.ts'
import {beat} from '../src/companion.ts'
import {recollections} from '../src/remembrance.ts'
import {doSwing,simulateShots} from '../src/combat.ts'
import type {Attack} from '../src/model.ts'

const moves=[Key.parry,Key.dash,Key.attack]
function play(a:Reeds,lead:number,late=false,skip=1){
  let last=0,held=0
  for(let n=0;n<7200&&!a.finished;n++){
    if(n%skip===0)held=(a.wait<=lead&&(!late||a.assisted)&&a.state==='ready')?moves[a.round]:0
    a.step({held,press:held&~last,release:last&~held,axis:0})
    last=held
  }
  assert.ok(a.finished,'missed '+a.round+' at '+lead)
  assert.equal(a.g.p.hp,a.g.s.savedHP)
}
test('All three movements use live melee, parry and dash input at 120, 60, 30 and 15 Hz',()=>{
  for(const skip of [1,2,4,8])for(const lead of [.09,.14,.17]){
    const a=new Reeds(defaults())
    play(a,lead,false,skip)
    assert.ok(a.perfect)
    assert.equal(a.g.commands.length,0)
  }
})
test('Holding is optional on story and after three missed catches per movement. Manual retry is local',()=>{
  const a=new Reeds(defaults(),true)
  play(a,2)
  assert.ok(a.perfect)
  const b=new Reeds(defaults())
  for(let i=0;i<400;i++)b.step()
  assert.equal(b.round,0)
  play(b,1.41,true,2)
  assert.equal(b.resets,9)
  assert.ok(!b.perfect)
})
test('The invitation only appears after mooring. Repeat visits, replays and export do not duplicate a sword or memory',()=>{
  const g=new Game(fresh())
  g.s.flags.opened=true;g.s.flags.twin=true
  g.enter('breakwater',117,F)
  g.step(DT)
  assert.notEqual(g.focus?.style,'reed')
  g.endReeds(true)
  assert.ok(!g.s.flags.reedMatch)
  g.s.flags.safeHarbor=true
  g.time=1
  g.step(DT,{...empty,press:Key.use,held:Key.use})
  const invite=g.commands.shift()!
  assert.equal(invite.type,'dialogue')
  g.after(invite.then)
  assert.equal(g.commands.shift()?.type,'reeds')
  g.endReeds(false)
  assert.deepEqual(g.commands.map(c=>c.type),['dialogue','get'])
  g.endReeds(true)
  const s=importSave(exportSave(g.s),1)!
  assert.ok(s.flags.reedPerfect&&s.flags.reedMatch)
  assert.equal(s.inventory.filter(k=>k==='reed').length,1)
  assert.equal(recollections(s).filter(k=>k.id==='letters').length,1)
  assert.equal(recollections(s).at(-1)?.lines.at(-1)?.text,'明天。')
})
test('The stationary second thrust only follows the finisher or riposte. Swapping, moving and turning cannot move it',()=>{
  const s=fresh()
  s.flags.opened=s.flags.twin=true;s.inventory.push('reed')
  const g=new Game(s)
  g.enter('breakwater',132,F)
  for(const kind of ['cut','finish','counter'] as const)for(const dir of [-1,1]){
    s.weapon='reed';g.p.x=132
    const a={dir,kind,t:.31,duration:1,fired:false,hits:new Set(),accent:false,ground:true} as Attack
    doSwing(g,a);doSwing(g,a)
    assert.equal(g.zones.length,kind==='cut'?0:1)
    if(!g.zones.length)continue
    const r=g.zones[0]
    s.weapon='fork';g.p.face=-dir;g.p.x=332
    assert.equal(r.delay,beat)
    for(let j=0;j<29;j++)simulateShots(g,DT)
    assert.equal(r.triggered,false)
    assert.equal(r.x,dir===1?126:67)
    simulateShots(g,DT)
    assert.equal(r.triggered,true)
    for(let j=0;j<40;j++)simulateShots(g,DT)
    assert.equal(g.zones.length,0)
  }
})
