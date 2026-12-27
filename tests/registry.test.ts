import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Book,exportSave,importSave,parseSave,fresh,ngPlus,PREFIX} from '../src/save.ts'
import {savedOn} from '../src/registry.ts'
const shelf=()=>{
  const map=new Map<string,string>()
  const store={block:'',setItem(k:string,v:string){
    if(k===PREFIX+store.block)throw Error('storage full')
    map.set(k,v)
  },getItem:(k:string)=>map.get(k)||null, removeItem:(k:string)=>{map.delete(k)}}
  return {book:new Book(store),map,store}
}
test('A deliberate replacement has a separate leaf surviving autosaves, reloads and starting NG+',()=>{
  const {book,map,store}=shelf(),a=fresh(0)
  a.current='mirror';a.seconds=6321.3;a.level=15;a.flags.safeHarbor=true;a.endings=['duet']
  a.events=['nocturne/5/7','coda/duet/meal']
  book.save(a)
  assert.equal(book.leaf(0),null)
  assert.ok(book.preserve(0))
  const b=ngPlus(a,0,'abyss')
  for(let n=1;n<=14;n++){b.coins=n;book.save(b)}
  const loaded=new Book(store)
  assert.deepEqual(loaded.leaf(0),a)
  assert.equal(loaded.get(0)?.coins,14)
  // A damaged primary slot can recover from its rotating backup.
  map.set(PREFIX+'slot0',JSON.stringify({...b,current:'nonexistent'}))
  assert.equal(loaded.get(0)?.coins,13)
  const old=loaded.leaf(0)!
  assert.ok(loaded.preserve(0))
  loaded.save(old)
  assert.equal(loaded.get(0)?.current,'mirror')
  assert.equal(loaded.get(0)?.flags.safeHarbor,true)
  assert.equal(loaded.leaf(0)?.coins,13)
  assert.equal(loaded.leaf(0)?.mode,'abyss')
  loaded.save(fresh(1))
  assert.ok(loaded.erase(0))
  assert.deepEqual([...map.keys()],[PREFIX+'slot1'])
  assert.equal(loaded.leaf(0),null)
  assert.equal(new Book(store).get(0),null)
})
test('Running out of space never drops an existing leaf or makes a failed autosave look persistent',()=>{
  const {book,map,store}=shelf(),s=fresh(1)
  s.coins=8;book.save(s);book.preserve(1)
  s.coins=9;book.save(s)
  store.block='leaf1'
  const before=[...map.entries()]
  assert.equal(book.preserve(1),false)
  assert.deepEqual([...map.entries()],before)
  assert.equal(book.leaf(1)?.coins,8)
  store.block='slot1'
  s.coins=10
  assert.equal(book.save(s),false)
  assert.equal(book.get(1)?.coins,10)
  assert.equal(new Book(store).get(1)?.coins,9)
  assert.equal(book.settings(book.prefs()),true)
  assert.equal(book.writable,false)
  store.block=''
  assert.equal(book.save(s),true)
  assert.equal(book.writable,true)
  assert.equal(new Book(store).get(1)?.coins,10)
})
test('Exports round trip with a local date. Invalid rooms, dates and high-cost cosmetic fields cannot derail a menu',()=>{
  const s=fresh(1)
  s.date=new Date(2026,11,27,9,4,5).getTime()
  assert.equal(savedOn(s),'2026.12.27   09:04')
  assert.deepEqual(importSave(exportSave(s),1),s)
  for(const k of ['current','rest'])for(const id of ['','toString','unknown']){
    assert.equal(importSave(exportSave({...s,[k]:id}),0),null)
  }
  const q=parseSave({...s,date:1e29,rank:{fork:99},pins:{'1,1':99,'2,2':2},vials:1e30,defeatTimes:{twin:true}},0)!
  assert.equal(savedOn(q),'时间未知')
  assert.equal(q.rank.fork,3)
  assert.equal(q.vials,20)
  assert.deepEqual(q.pins,{'2,2':2})
  assert.deepEqual(q.defeatTimes,{})
})
