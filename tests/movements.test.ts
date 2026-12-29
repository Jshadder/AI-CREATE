import {test} from 'node:test'
import assert from 'node:assert/strict'
import {region,moments,concert,startAt,joinLoop} from '../src/movements.ts'
import {loops} from '../src/loops.ts'
import {Game,battleTheme} from '../src/game.ts'
import {fresh} from '../src/save.ts'

test('The three dramatic entrances use parts of one concert recording, without a second decode',()=>{
  const s=fresh()
  s.flags.opened=true
  const g=new Game(s)
  assert.equal(g.music(),'promise')
  assert.equal(concert(g),'friendship')
  g.enter('masts',76,222)
  assert.equal(g.music(),'quay')
  g.enter('lantern',62,222)
  assert.equal(g.music(),'promise')
  s.flags.warden=true
  g.enter('mirror',448,222)
  assert.equal(g.music(),'promise')
  assert.equal(concert(g),'friendship')
  g.beginBoss()
  assert.equal(g.music(),'promise')
  assert.equal(concert(g),'rival')
  g.onBossFall(g.boss!)
  assert.equal(concert(g),'window')
  assert.equal(battleTheme('prima'),'masque')
  assert.equal(battleTheme('twin'),'promise')
  g.enter('quayside',304,222)
  assert.equal(concert(g),'friendship')
  Object.assign(s.flags,{holdEast:true,holdWest:true})
  g.activateLever(g.room.objects.find(o=>o.kind==='lever')!)
  assert.equal(concert(g),'window')
  assert.equal(g.music(),'promise')
  assert.ok(moments.friendship[1]<moments.rival[0])
  assert.ok(moments.rival[1]<moments.window[0])
  assert.ok(loops.promise[1]>moments.window[1])
  assert.equal(startAt('promise','full'),0)
  assert.equal(startAt('promise','rival'),moments.rival[0])
  assert.equal(region('duel','friendship'),loops.duel)
})
test('A sample-rate change preserves the waveform and its first derivative across the joint',()=>{
  for(const hz of [22050,32000,44100,48000,88200,96000]){
    const buf=Float32Array.from({length:hz*2},(_,i)=>.35*Math.sin(i*.063)+.235*Math.cos(i*.077))
    const a=.7539,b=1.87512,A=Math.round(hz*a),B=Math.round(hz*b)
    const before=buf.slice()
    joinLoop(buf,hz,a,b)
    assert.equal(buf[B-1],buf[A-1])
    assert.ok(Math.abs(buf[B-2]-buf[A-2])<.00004)
    assert.deepEqual(buf.slice(0,B-Math.ceil(hz*.017)),before.slice(0,B-Math.ceil(hz*.017)))
    assert.deepEqual(buf.slice(B),before.slice(B))
    assert.ok(buf.every(Number.isFinite))
  }
})

import {nocturne,fadeTime,type Nocturne} from '../src/movements.ts'
test('Four branches of the watch memory start at the correct attacks and have independent loop tails',()=>{
  let last=0
  for(const piece of Object.keys(nocturne) as Nocturne[]){
    const [inlet,outlet]=nocturne[piece]
    assert.equal(region('solitude',piece),nocturne[piece])
    assert.equal(startAt('solitude',piece),inlet)
    assert(inlet>last&&outlet-inlet>18&&outlet<loops.solitude[1])
    last=outlet
    assert.equal(startAt('promise',piece),0)
  }
  assert.equal(region('solitude','rival'),loops.solitude)
  assert.equal(startAt('solitude','full'),0)
  assert(fadeTime('solitude','still','solitude')<.3)
})

test('A repeat duel or recital has a single downbeat even before the arena locks',()=>{
  const s=fresh()
  s.flags.opened=true
  const g=new Game(s)
  for(const id of ['heart','mirror']){
    g.enter(id,211,222)
    const foe=g.boss!
    assert.ok(foe)
    assert.ok(!g.battleCue())
    s.seen['boss.'+foe.kind]=true
    g.enter(id,211,222)
    assert.equal(g.fight,false)
    assert.ok(g.battleCue())
    const first=concert(g)
    const tune=g.music()
    if(id==='mirror')assert.equal(first,'rival')
    assert.equal(tune,battleTheme(foe.kind))
    g.beginBoss()
    assert.equal(g.music(),tune)
    assert.equal(concert(g),first)
    g.onBossFall(g.boss!)
    assert.ok(!g.battleCue())
  }
})
