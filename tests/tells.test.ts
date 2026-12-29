import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {rooms} from '../src/world.ts'
import {monsters,isBoss} from '../src/catalog.ts'
import {patterns,phaseCuts} from '../src/boss.ts'
import {simulateMobs,spawnMob} from '../src/foes.ts'
import {DT} from '../src/math.ts'
import type {Mob,Species} from '../src/model.ts'

function observe(g:Game,m:Mob){
  const id=m.id
  const from=m.glow
  const events=new Map<string,boolean>()
  for(let j=0;j<271;j++){
    if(m.contact)events.set('contact',m.contact===1)
    for(const q of g.shots)if(q.owner===id)events.set(q.kind,q.parryable)
    for(const q of g.zones)if(q.owner===id)events.set(q.kind,q.parryable)
    if(m.state==='attack'&&m.time>DT)break
    simulateMobs(g,DT)
  }
  assert.ok(events.size,m.kind+' '+m.act+' gave no attack')
  // A red warm-up can also produce reflectable support fire. There must
  // always be at least one non-reflectable strike behind the red warning.
  // A direct lunge previews the body itself. Delayed secondary hazards
  // (e.g. the garden's seedbeds) get their own red ground cues.
  const expected=m.contact||(Array.from(events.values()).every(Boolean)?1:2)
  assert.equal(from,expected,m.kind+' '+m.act+' '+JSON.stringify([...events]))
}
test('The initial warning matches the first attack of each regular enemy, including alternate swings',()=>{
  for(const k of Object.keys(monsters) as Species[]){
    if(isBoss(k))continue
    for(const cycle of [0,1]){
      const g=new Game()
      g.enter('breakwater',110,222);g.time=2
      const m=spawnMob(g,{kind:k,x:150,y:monsters[k].fly?173:222,id:k})
      g.mobs=[m];m.cooldown=0;m.cycle=cycle;g.p.inv=30
      simulateMobs(g,DT)
      assert.equal(m.state,'wind',k)
      observe(g,m)
    }
  }
})

test('Every boss cue agrees with the damage sources actually created by its AI',()=>{
  for(const r of rooms){
    if(!r.boss)continue
    const k=r.boss
    const all=new Set<number>()
    for(let phase=1;phase<=phaseCuts(k).length+1;phase++){
      for(let i=0;i<8;i++){
        const s=fresh();s.flags.opened=true
        const g=new Game(s)
        g.enter(r.id,170,222);g.p.inv=99
        g.beginBoss()
        const m=g.boss!
        m.x=m.origin.x=249
        m.y=m.origin.y=monsters[k].fly?149:222
        m.phase=phase
        m.hp=m.maxHP*(phase===1?.99:phase===3?.15:phaseCuts(k).length===2?.48:.31)
        m.cycle=i;m.time=1.01
        simulateMobs(g,DT)
        assert.equal(m.state,'wind',k+' '+i)
        all.add(m.act)
        observe(g,m)
      }
    }
    assert.equal(all.size,patterns[k].length,k+' missing a pattern')
  }
})

import {blocking,act} from '../src/acting.ts'
import {undertow} from '../src/undertow.ts'
import {beacons} from '../src/beacons.ts'
import {company} from '../src/company.ts'
import {bossFrames} from '../src/bossFrames.ts'
import {frames} from '../src/frames.ts'
import {empty} from '../src/controls.ts'
import {hurtMob} from '../src/combat.ts'
import {endOfDive,flightPoint,swooping} from '../src/flight.ts'
import {FLOOR} from '../src/math.ts'

test('All 54 boss moves have authored anticipation, release and grounded end cels',()=>{
  let count=0
  for(const r of rooms){
    if(!r.boss)continue
    const k=r.boss,seq=blocking[k]
    assert.equal(seq.wind.length,patterns[k].length)
    assert.equal(seq.release.length,patterns[k].length)
    count+=seq.wind.length
    for(const list of [seq.rest,seq.stride,seq.change,seq.tired,...seq.wind,...seq.release]){
      assert(list.length>=4)
      for(const key of list)assert(frames[k+key]||bossFrames[k+key]||company[k+key]||beacons[k+key]||undertow[k+key],k+' frame '+key)
    }
    assert.equal(new Set(seq.wind.map(q=>q.at(-1))).size,seq.wind.length,k+' should read independently of the icon')
    for(let i=0;i<(k==='twin'?28:18);i++){
      const key=k+i
      assert.equal((frames[key]||bossFrames[key]||beacons[key]||company[key]||undertow[key])[6],3,k+' missing full resolution cel '+i)
    }
    const [, , ,h, ,oy,d]=bossFrames[k+11]||beacons[k+11]
    assert(Math.abs(h-oy)/d<=3.1,k+' end frame should touch ground')
  }
  assert.equal(count,54)
})

test('The curve shown before takeoff is the actual center line even if the target changes sides',()=>{
  const checked=new Set<string>()
  for(const r of rooms){
    if(!r.boss)continue
    const k=r.boss
    for(const phase of [1,2])for(let i=0;i<6;i++){
      const g=new Game()
      g.enter(r.id,154,222);g.beginBoss();g.p.inv=99
      const m=g.boss!
      m.x=272;m.time=1;m.phase=phase;m.hp=m.maxHP*(phase===1?.99:.393);m.cycle=i
      simulateMobs(g,DT)
      if(!swooping(m))continue
      assert.equal(m.state,'wind')
      const saved={...m}
      g.p.x=400
      for(let j=0;j<225;j++){
        simulateMobs(g,DT)
        if(m.state==='attack'&&m.contact>0){
          const q=flightPoint(g,saved,m.time/m.next/endOfDive)
          assert(Math.hypot(q.x-m.x,q.y-(m.y-m.h*.5))<.001,k+' traveled away from intended arc')
          checked.add(k+m.act)
        }
      }
    }
  }
  assert.equal(checked.size,7)
})

test('An aerial finishing blow lands both combatants before the dialogue, with exactly one award',()=>{
  for(const r of rooms){
    if(!r.boss)continue
    const s=fresh()
    s.flags.opened=true
    const g=new Game(s)
    g.enter(r.id,180,222);g.beginBoss()
    const m=g.boss!,k=r.boss,p=g.p
    p.grounded=false;p.floor=null;p.y=53;p.vy=-210;p.dash=.1
    m.safe=0;m.contact=m.stun=m.glow=m.poison=1
    assert(hurtMob(g,m,1e6,1,'counter',true))
    assert.equal(s.bestiary[k],1)
    assert.equal(m.contact+m.stun+m.glow+m.poison,0)
    const seen=new Set<number>()
    for(let j=0;j<300&&g.victory>0;j++){
      g.step(DT,empty)
      seen.add(act(m))
    }
    assert.deepEqual([...seen],k==='lampholder'?[15,16,17,11]:[10,5,11])
    assert.equal(s.bestiary[k],1)
    assert.equal(m.y,FLOOR)
    assert(p.grounded&&p.y===FLOOR,k+' player should stand')
    assert.equal(g.boss,null)
    assert.equal(g.commands.filter(c=>c.type==='dialogue').length,1)
  }
})

import {phrased} from '../src/breath.ts'
test('Every extra step and recovery drawing is reachable, with the firing hand and the second cannon shot aligned',()=>{
  const g=new Game(fresh())
  for(const kind of Object.keys(monsters) as Species[]){
    if(isBoss(kind))continue
    const m=spawnMob(g,{id:'unit.'+kind,kind,x:120,y:222})
    const seen=new Set<number>()
    for(const anim of ['idle','walk','fly','wind','attack','recover']){
      m.anim=anim;m.state=anim;m.next=anim==='attack'&&kind==='gunner'?.396:1
      for(let j=0;j<=240;j++){
        const t=j/240
        Object.assign(m,{age:t*5,stride:t*4,time:t*m.next,vy:(t-.5)*341})
        seen.add(phrased(m)!)
      }
    }
    for(let n=8;n<12;n++)assert.ok(seen.has(n)&&undertow[kind+n],kind+n)
    m.stun=.087;assert.equal(phrased(m),kind==='dart'||kind==='lamplighter'?7:6)
    if(kind==='gunner'){
      Object.assign(m,{state:'attack',stun:0,time:.232,next:.396})
      assert.equal(phrased(m),2);m.time=.24;assert.equal(phrased(m),11)
    }
  }
  const k=spawnMob(g,{id:'first',x:217,y:222,kind:'warden'})
  Object.assign(k,{state:'wind',time:.51,next:.705,act:2})
  assert.equal(act(k),15)
  Object.assign(k,{state:'attack',time:0,next:.487})
  assert.equal(act(k),16)
  k.time=.403;assert.equal(act(k),17)
})
