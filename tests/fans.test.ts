import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {rooms} from '../src/world.ts'
import {rehearse} from '../src/boss.ts'
import {simulateMobs} from '../src/foes.ts'
import {simulateShots} from '../src/combat.ts'
import {casting,releasePoint} from '../src/casting.ts'
import {cues} from '../src/soundframes.ts'
import {act} from '../src/acting.ts'
import {DT} from '../src/math.ts'
import type {BossKind} from '../src/model.ts'

const casts:[BossKind,number,string,number,number][]=[
  ['orchid',0,'seed',1,1],['siren',1,'chord',1,1],['siren',3,'bubble',2,2],
  ['scribe',1,'page',1,2],['keeper',4,'hand',3,3],['twin',1,'knife',1,2],
  ['prima',2,'ribbon',2,3],['lampholder',2,'crane',1,2],['chilong',1,'gem',2,3],
  ['alcyon',2,'feather',1,2],['eclipse',1,'gem',1,2],['eclipse',3,'tear',2,3]
]
function make(kind:BossKind,i:number,late:boolean,dir:number){
  const g=new Game(fresh())
  g.enter(rooms.find(r=>r.boss===kind)!.id,240+dir*119,222)
  g.beginBoss();g.p.inv=10;g.time=2
  const m=g.boss!
  m.x=m.origin.x=240
  if(m.y!==222)m.y=m.origin.y=153
  rehearse(g,m,kind,i,late)
  return {m,g}
}

test('Each aimed burst starts from its measured pose with one cue, including all repeats',()=>{
  for(const [name,id,shot,early,late] of casts)for(const dir of [-1,1])for(const hard of [false,true])for(const dt of [DT,DT*.42]){
    const {m,g}=make(name,id,hard,dir)
    const c=casting(m,shot)
    assert(cues[c.voice],c.voice)
    const desc=name+' '+shot+' '+(hard?'late':'early')
    const p=releasePoint(m,c)
    assert.equal(p.x,240+dir*c.front,desc)
    let fired=0,separate=0,last=-1
    for(let i=0;i<1150;i++){
      simulateMobs(g,dt)
      const batch=g.shots.filter(q=>q.kind===shot&&q.age===0&&q.delay<=dt)
      if(batch.length&&i>last+1){
        fired++
        assert.equal(m.state,'attack',desc)
        assert.equal(act(m),c.cel,desc+' at '+m.time)
        assert(batch.every(q=>q.x===p.x&&q.y===p.y),desc)
        if(fired>1){
          assert.equal(batch.filter(q=>q.volley).length,1,desc)
          assert.equal(batch.filter(q=>q.volley===false).length,batch.length-1,desc)
        }
      }
      if(batch.length)last=i
      simulateShots(g,dt)
      separate+=g.sounds.splice(0).filter(q=>q.name===c.voice).length
      if(m.state==='recover')break
    }
    assert.equal(fired,hard?late:early,desc)
    assert.equal(separate,fired,desc)
  }
})

test('A fan never jumps across a close target or reacquires after wind-up',()=>{
  for(const [kind,id,shot] of casts)for(const d of [-1,1]){
    const {m,g}=make(kind,id,true,d)
    for(const dist of [0,7,20,35,43,76,150]){
      m.aim.x=m.x+d*dist
      const c=casting(m,shot)
      const x=releasePoint(m,c).x
      assert((x-m.x)*d>=0)
      assert((x-m.x)*d<=Math.max(0,dist-37))
      g.p.x=240-d*72
      assert.equal(releasePoint(m,c).x,x)
    }
  }
})
