import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Game} from '../src/game.ts'
import {world,rooms} from '../src/world.ts'
import {fresh,exportSave,importSave,ngPlus} from '../src/save.ts'
import {names,inscription} from '../src/names.ts'
import {talk} from '../src/story.ts'

test('Three pairs of letters match the original six objects. Clues preserve fog of war',()=>{
  const s=fresh(),items=rooms.flatMap(r=>r.objects.filter(v=>v.reward==='name').map(o=>o.id))
  assert.equal(names.length,6)
  assert.deepEqual(names.map(v=>v.key).sort(),items.sort())
  assert.equal(new Set(items).size,6)
  for(const [i,a] of names.entries()){
    assert.ok(!inscription(s,i).found)
    assert.equal(inscription(s,i).reply,'')
    assert.ok(!inscription(s,i).letter.includes(a.clue))
  }
  s.seen['zone.quay']=true
  assert.equal(inscription(s,0).letter,names[0].clue)
  s.flags[names[0].key]=true
  assert.equal(inscription(s,0).letter,names[0].front)
  assert.ok(!inscription(s,0).partner)
  s.flags[names[3].key]=true
  assert.ok(inscription(s,0).reply.includes(names[3].who))
  assert.ok(inscription(s,3).reply.includes(names[0].who))
})
test('Returning six plaques lights the window, unlocks new replies and survives save transfer',()=>{
 const s=fresh()
 s.flags.opened=true
 const g=new Game(s)
 for(const a of names){
   g.enter(a.room.id,43,222)
   const o=a.room.objects.find(v=>v.id===a.key)!
   g.take(o);g.take(o)
 }
 assert.equal(s.names,6)
 g.enter('lantern',315,222)
 const light=world.lantern.objects.find(o=>o.value==='light')!
 assert.equal(talk(s,light).then,'names')
 g.after('names')
 assert.equal(g.relitAt,g.animTime)
 const copy=importSave(exportSave(s),1)!
 assert.ok(copy.flags.restored&&copy.flags.slot3)
 assert.ok(talk(copy,light).lines.some(q=>q.text.includes('打招呼')))
 const plus=ngPlus(copy,0,'story')
 for(const [i,a] of names.entries()){
   assert.equal(inscription(copy,i).reply,a.back)
   assert.ok(!inscription(plus,i).found)
 }
})

