import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms,world,mapAt} from '../src/world.ts'
import {fresh,readSettings} from '../src/save.ts'
import {surveyed} from '../src/section.ts'
import {routes} from '../src/paths.ts'

test('Every exit shown on each of the complete room diagrams has a corresponding map cell',()=>{
  const s=fresh()
  for(const k of Object.keys(mapAt))s.map[k]=true
  s.flags.keeper=true
  s.flags.twin=true // The hidden counterweights are visible only after the mirror duel.
  for(const r of rooms){
    const exits=surveyed(s,r)
    assert.equal(exits.length,r.exits.length+r.objects.filter(o=>o.kind==='portal').length,r.name)
    for(const link of exits){
      assert.equal(mapAt[link.cell],r.id)
      assert.ok(link.known)
      assert.equal(mapAt[link.target],link.to)
      if(link.open)assert.ok(routes(s,link.cell).query(link.target),r.id+' -> '+link.to)
    }
  }
})
test('A recorded cell does not reveal either counterweight before the duel',()=>{
  const s=fresh()
  for(const k of Object.keys(mapAt))s.map[k]=true
  for(const [id,to] of [['breakwater','oldstairs'],['mirror','meridian']]){
    const find=()=>surveyed(s,world[id]).find(p=>p.to===to)
    s.flags.twin=false
    assert.equal(find(),undefined)
    s.flags.twin=true
    assert.ok(find()?.known)
    assert.equal(find()?.open,false)
    s.flags.ebbLift=s.flags.westBell=s.flags.eastBell=true
    assert.ok(find()?.open)
    delete s.flags.ebbLift;delete s.flags.westBell;delete s.flags.eastBell
  }
})
test('Fog of war reveals only explored floors. A secret on the far side stays hidden',()=>{
  const s=fresh()
  const r=world.stacks
  assert.deepEqual(surveyed(s,r),[])
  s.map['4,5']=true
  const v=surveyed(s,r)
  assert.ok(v.length>0)
  assert.ok(v.every(a=>a.cell==='4,5'&&!a.known))
  assert.ok(!v.some(q=>q.to==='school'))
  s.map['3,5']=true
  const school=surveyed(s,r).find(q=>q.to==='school')!
  assert.ok(school.known&&!school.open)
  s.flags.schoolDoor=true
  assert.ok(surveyed(s,r).find(q=>q.to==='school')?.open)
})
test('The optional lighter scene renderer persists without changing any gameplay options',()=>{
 const prefs=readSettings(null)
 assert.equal(prefs.light,false)
 assert.deepEqual(readSettings({light:true}),{...prefs,light:true})
})

