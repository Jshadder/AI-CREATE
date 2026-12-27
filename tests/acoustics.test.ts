import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {rooms} from '../src/world.ts'
import {surface} from '../src/remains.ts'
import {decodeSamples,baseCue,mixTake,layeredEffects,footing} from '../src/acoustics.ts'
import {makeWave} from '../src/foley.ts'
import {samples} from '../src/samples.ts'

const bytes=Uint8Array.from(readFileSync('game/assets/fx/field.wav'))
const pcm=decodeSamples(bytes.buffer)
test('All samples are bounded, quickly audible, and have no shared endpoints',()=>{
  let end=0
  for(const [k,[a,b]] of Object.entries(samples)){
    assert.equal(a,end)
    let audible=-1
    for(let i=a;i<b-24;i+=24){
      let sum=0
      for(let j=i;j<i+24;j++)sum+=pcm[j]**2
      if(Math.sqrt(sum/24)/32768>.018){audible=(i-a)/24;break}
    }
    assert.ok(audible>=0&&audible<20,k+' @ '+audible)
    assert.equal(pcm[a],0)
    assert.equal(pcm[b-1],0)
    end=b
  }
  assert.equal(end,pcm.length)
  assert.throws(()=>decodeSamples(bytes.slice(0,-2).buffer))
  const wrong=bytes.slice()
  wrong[24]=24
  assert.throws(()=>decodeSamples(wrong.buffer))
})
test('The original transient remains available without the pack and is never modified by a mix',()=>{
  const cache=new Map<string,Float32Array>()
  for(const id of layeredEffects){
    const key=baseCue(id)
    if(!cache.has(key))cache.set(key,makeWave(key))
    const dry=cache.get(key)!,before=dry.slice()
    const out=mixTake(id,dry,pcm)
    assert.ok(out.length>=dry.length)
    assert.equal(mixTake(id,dry),dry)
    assert.deepEqual(before,dry)
    assert.ok(out.every(x=>Number.isFinite(x)&&Math.abs(x)<=.841),id)
    assert.ok(out.subarray(0,24*21).some(x=>Math.abs(x)>.024),id)
    assert.notDeepEqual(dry,out)
  }
  const dry=makeWave('cat')
  assert.equal(mixTake('cat',dry,pcm),dry)
})
test('Material recognition is independent of pitch variation',()=>{
  const materials=new Set(Object.values(surface))
  assert.equal(materials.size,8)
  for(const action of ['hit','critical','crush','die']){
    const dry=makeWave(action)
    const mixes=Array.from(materials,k=>mixTake(action+'.'+k,dry,pcm))
    for(const a of mixes)for(const b of mixes)if(a!==b)assert.notDeepEqual(a,b)
  }
  const blank=new Float32Array(24000)
  const x=mixTake('threeKnocks',blank,pcm)
  const onset=[0,.246,.59].map(v=>Math.round(v*24000))
  for(const i of onset){
    assert.ok(x.subarray(i,i+480).some(v=>Math.abs(v)>.08))
    if(i)assert.ok(x.subarray(i-900,i).every(v=>v===0))
  }
})
test('Every breakable has a matched impact, immediate passage and no second burst on revisiting',()=>{
  const s=fresh()
  Object.assign(s.flags,{opened:true,chime:true,carp:true,plunge:true})
  const g=new Game(s)
  const found=new Set<string>()
  for(const r of rooms){
    const floors=new Set(r.surfaces.map(p=>footing(r.zone,{...p} as any)))
    for(const f of floors)for(const k of ['step','land'])assert.ok(layeredEffects.includes(k+'.'+f))
    if(!r.surfaces.some(p=>p.breakable))continue
    g.enter(r.id,90,196)
    for(const p of g.list.filter(p=>p.breakable)){
      assert.equal(p.active,true)
      assert.ok(g.openSurface(p))
      assert.ok(p.rupture)
      assert.equal(p.switchedAt,g.time)
      assert.equal(p.active,false)
      assert.equal(g.openSurface(p),false)
      const name=g.sounds.at(-1)?.name
      assert.ok(name?.startsWith('break.')&&layeredEffects.includes(name))
      found.add(name!)
    }
    g.enter(r.id,90,196)
    for(const p of g.list.filter(p=>p.breakable)){
      assert.equal(p.active,false)
      assert.equal(p.rupture,undefined)
    }
  }
  assert.equal(found.size,4)
})

test('A solved mechanism dismisses its lesson, including on an old save with no seen marker',()=>{
  for(const [room,x,y,key] of [
    ['casting',207,222,'castFloor'],['east',161,492,'eastBell'],
    ['west',302,492,'westBell'],['longcanal',105,222,'chan1']
  ] as const){
    const s=fresh()
    Object.assign(s.flags,{opened:true,carp:true,plunge:true,chime:true})
    const g=new Game(s)
    g.enter(room,x,y)
    g.mobs=[]
    for(let i=0;i<26;i++)g.step(1/120)
    assert.ok(g.tip.time>0,room+' instructions')
    g.turnOn(key)
    assert.equal(g.tip.time,0,room)
    s.seen={}
    g.enter(room,x,y)
    for(let i=0;i<32;i++)g.step(1/120)
    assert.equal(g.tip.time,0,room+' old save')
  }
})
