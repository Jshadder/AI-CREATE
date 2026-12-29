import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DT} from '../src/math.ts'
import {Key,empty} from '../src/controls.ts'
import {defaults} from '../src/save.ts'
import {weapons} from '../src/catalog.ts'
import type {Weapon,ObjectDef} from '../src/model.ts'
import {Etude} from '../src/etude.ts'
import {canReachLamp,kindle,lampsStep,lampOn,useWick} from '../src/wick.ts'

function field(){
  const e=new Etude('wick',defaults())
  e.again()
  return e.g
}
const f={...empty,axis:1,press:Key.attack,held:Key.attack|Key.right}
function touch(){
  const g=field(),p=g.p
  Object.assign(p,{x:187,y:141,floor:null,grounded:false,vy:165,dashAir:true,wings:1})
  return {g,p,a:g.lamps,light:g.room.objects[0]}
}
test('Wick launch is buffered and independent of blade size, speed and turbo',()=>{
  for(const k of Object.keys(weapons) as Weapon[]){
    for(const t of [32,44,53,68]){
      const g=field(),p=g.p
      g.settings.auto=false;g.s.inventory.push(k);g.s.weapon=k
      let prev=0
      for(let i=0;i<171;i++){
        const held=(i<139?Key.right:0)|(i<51?Key.jump:0)|(i===t?Key.attack:0)
        g.step(DT,{held,press:held&~prev,release:prev&~held,axis:i<139?1:0})
        prev=held
      }
      assert.equal(g.lamps.hits,1,k+' @'+t)
      assert.equal(p.floor?.kind,'ledge',k+' @'+t)
    }
    const g=field()
    g.s.weapon=k
    for(let i=0;i<171;i++){
      const held=Key.attack|(i<139?Key.right:0)|(i<51?Key.jump:0)
      g.step(DT,{held,press:i===0?held:0,release:i===51?Key.jump:0,axis:i<139?1:0})
    }
    assert.equal(g.lamps.hits,1)
    assert.equal(g.p.floor?.kind,'ledge')
  }
})
test('An airborne strike preserves the direction and renews charges once per light',()=>{
  const {g,p,light,a}=touch()
  g.step(DT,f)
  assert.ok(p.vy< -410&&p.vx>0&&!p.wings&&!p.dashAir)
  assert.equal(a.hits,1)
  assert(!lampOn(g,light))
  assert.equal(a.previous,light.id)
  for(let i=0;i<15;i++)g.step(DT)
  assert.ok(p.vy< -300)
  for(let i=0;i<122;i++)g.step(DT)
  assert.equal(a.hits,1)
  assert(lampOn(g,light))
  g.enter('breakwater',93,222)
  assert.equal(g.lamps.hits,0)
  assert(!g.lamps.spare&&g.lamps.replies.length===0)
})
test('No light strike from solid ground, behind a door, in a dive, via a spell or without the ability',()=>{
  const {g,p,light}=touch()
  assert(canReachLamp(g,light,1))
  g.list.push({...g.list[0],x:203,y:0,w:9,h:213})
  assert(!canReachLamp(g,light,1))
  g.list.at(-1)!.active=false
  assert(canReachLamp(g,light,1))
  assert(!canReachLamp(g,light,-1))
  for(const patch of [{dive:1},{spell:.4},{grounded:true},{swim:true},{drink:.2},{hurt:.2},{hook:{}},{dash:.12},{parry:.1}]){
    const orig={...p}
    Object.assign(p,patch)
    assert(!canReachLamp(g,light))
    Object.assign(p,orig)
  }
  lampsStep(g,f,DT)
  useWick(g,{...f,held:f.held|Key.down})
  assert.equal(g.lamps.hits,0)
  g.s.flags.wick=false
  assert(!canReachLamp(g,light))
})
test('Two ends of a crossing answer in time, then reset without changing save flags',()=>{
  const {g,p,a,light}=touch()
  light.style='call';light.value='paper'
  const next:ObjectDef={id:'second',kind:'votive',x:318,y:121,style:'next',require:'paper'}
  g.room.objects.push(next)
  assert(!lampOn(g,next))
  g.step(DT,f)
  assert.equal(a.replies.length,1)
  for(let i=0;i<29;i++)g.step(DT)
  assert(!lampOn(g,next))
  g.step(DT)
  assert(lampOn(g,next)&&!g.s.flags.paper)
  assert(!a.replies.length)
  for(let i=0;i<590;i++)g.step(DT)
  assert(!lampOn(g,next))
})
test('Only the brooch can call a transient light, with an independent recovery',()=>{
  const g=field()
  kindle(g)
  assert(!g.lamps.spare)
  g.s.charms=['amber']
  kindle(g)
  assert(g.lamps.spare&&g.lamps.spareTime>3)
  const old=g.lamps.spare
  for(let i=0;i<120;i++)g.step(DT)
  kindle(g);assert.equal(g.lamps.spare,old)
  for(let i=0;i<350;i++)g.step(DT)
  assert.equal(g.lamps.spare,undefined)
  kindle(g);assert.notEqual(g.lamps.spare,old)
})
