import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../src/save.ts'
import {Game,overview} from '../src/game.ts'
import {districts,vignette,emblems} from '../src/logbook.ts'
import {mapAt,world,worldCell,warpRooms,treasures,memories} from '../src/world.ts'
import {zones,bosses,entry} from '../src/catalog.ts'
import {journalEntries,questID} from '../src/quest.ts'

test('The district ledger reconciles with every square, beacon, treasure, reader and opponent',()=>{
  const s=fresh()
  assert.equal(districts(s).length,0)
  const g=new Game(s)
  assert.deepEqual(districts(s).map(q=>q.zone),['quay'])
  assert.equal(districts(s)[0].done,false)
  for(const id in mapAt)s.map[id]=true
  for(const a of treasures)s.flags[a.id]=true
  for(const r of warpRooms)s.flags[r.objects.find(v=>v.kind==='rest')!.id]=true
  for(const id of Object.keys(bosses))s.flags[id]=true
  s.records=memories.map(o=>o.value!)
  const all=districts(s)
  const o=overview(s)
  assert.equal(all.length,Object.keys(zones).length)
  assert.equal(all.reduce((n,v)=>n+v.area.seen,0),o.cells)
  assert.equal(all.reduce((n,v)=>n+v.loot,0),o.treasures)
  assert.equal(all.reduce((n,v)=>n+v.read,0),o.memories)
  assert.equal(all.reduce((n,v)=>n+v.lit,0),g.unlocked().length)
  assert.equal(all.reduce((n,v)=>n+v.defeated,0),o.bossTotal)
  for(const q of all){
    assert.ok(q.done&&q.focus.length>0,q.zone)
    assert.ok(q.focus.every(key=>world[mapAt[key]].zone===q.zone))
  }
})

test('A missed chest can only be targeted with the compass and a known map cell',()=>{
  const s=fresh()
  const r=world.docks,chest=r.objects.find(o=>o.reward==='name')!
  const target=worldCell(r,chest.x,chest.y-2)
  const known=worldCell(world.lantern,200,222)
  s.map[known]=true
  s.flags[world.lantern.objects.find(v=>v.kind==='rest')!.id]=true
  for(const x of treasures)if(x!==chest)s.flags[x.id]=true
  s.charms=['chart']
  assert.deepEqual(districts(s)[0].focus,[known])
  s.map[target]=true
  assert.deepEqual(districts(s)[0].focus,[target])
  assert.equal(districts(s)[0].seeking,true)
  s.charms=[]
  assert.deepEqual(districts(s)[0].focus,[known])
  s.charms=['chart']
  s.flags[chest.id]=true
  assert.deepEqual(districts(s)[0].focus,[known])
})
test('Logbook illustrations follow what the player has seen of the old friend',()=>{
  const s=fresh()
  s.flags.oath=s.flags.metLight=s.flags.carp=s.flags.inviteLetter=s.flags.meetDiver=true
  s.sigils=s.verses=1
  s.seen['zone.opera']=s.seen['zone.zephyr']=true
  const quests=journalEntries(s,s.current)
  assert.equal(quests.length,12)
  for(const row of quests){
    assert.ok(vignette(s,row))
    assert.ok(Number.isInteger(entry(emblems[questID(row)]).icon))
  }
  const twin=quests.find(q=>q[2]==='twin')!
  assert.equal(vignette(s,twin),'pledge')
  for(const [flag,artwork] of [['warden','handoff'],['sawBoat','lifeboat'],['twin','twoHands'],['safeHarbor','quayside']]){
    s.flags[flag]=true
    assert.equal(vignette(s,twin),artwork)
  }
})
