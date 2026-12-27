import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {DT,FLOOR} from '../src/math.ts'
import {act} from '../src/acting.ts'
import {beat} from '../src/companion.ts'
import {rehearse} from '../src/boss.ts'
import {Key,empty} from '../src/controls.ts'
import {simulateMobs} from '../src/foes.ts'
import {simulateShots} from '../src/combat.ts'

function start(index:number,x=213){
  const s=fresh()
  s.flags.opened=true
  Object.assign(s,{current:'mirror',start:{x,y:FLOOR}})
  const g=new Game(s)
  g.beginBoss();g.time=1;g.p.inv=30
  const m=g.boss!
  m.x=150;m.safe=0
  rehearse(g,m,'twin',index,true)
  g.sounds.length=0
  return {g,m}
}

test('The second knife fan has a second visible draw, release and sound at the end of its delay',()=>{
  const {g,m}=start(1)
  const fan:number[]=[],thrown:number[]=[]
  for(let i=0;i<134;i++){
    simulateMobs(g,DT)
    simulateShots(g,DT)
    const f=act(m)
    if(m.state==='wind'&&fan.at(-1)!==f)fan.push(f)
    if(m.state==='attack'&&thrown.at(-1)!==f)thrown.push(f)
  }
  assert.deepEqual(fan,[12,24,25])
  assert.deepEqual(thrown,[26,24,25,26,27])
  assert.equal(g.sounds.filter(a=>a.name==='shoot').length,2)
})
test('Echo response follows the physics clock at full speed or in slow motion, and stops in a menu',()=>{
  for(const slow of [0,8]){
    const {g,m}=start(3)
    g.slow=slow
    const echo=g.zones.find(z=>z.kind==='shade')!
    const taps:number[]=[]
    for(let i=0;i<395;i++){
      if(i===68){
        const age=echo.age
        g.queue({type:'pause'})
        for(let j=0;j<20;j++)g.step(DT)
        assert.equal(echo.age,age)
        g.commands.length=0
      }
      g.step(DT)
      for(const v of g.sounds.splice(0))if(v.name==='knock')taps.push(echo.age)
      if(echo.age>=echo.delay)break
    }
    assert.equal(m.phase,2)
    assert.equal(taps.length,2)
    assert.ok(Math.abs(taps[1]-taps[0]-beat)<=DT*2)
    assert.ok(Math.abs(echo.age-taps[1]-beat)<=DT)
  }
})
test('A parry erases the echo instead of releasing its delayed hit and remembers the first answer',()=>{
  const {g,m}=start(3)
  g.p.inv=0
  const hp=g.p.hp
  let parries=0
  for(let i=0;i<163;i++){
    const block=m.state==='wind'&&m.time>m.next-.068&&!parries
    g.step(DT,block?{...empty,press:Key.parry,held:Key.parry}:empty)
    if(block)parries++
  }
  assert.ok(g.s.flags.answered&&m.lastParry>0)
  assert.equal(g.p.hp,hp)
  assert.equal(g.s.parries,1)
  assert.equal(g.sounds.filter(a=>a.name==='knock').length,1)
  assert.equal(g.sounds.filter(a=>a.name==='pairKnock').length,1)
  assert.ok(!g.zones.find(z=>z.kind==='shade'&&z.life>0))
})
