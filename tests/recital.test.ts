import test from 'node:test'
import assert from 'node:assert/strict'
import {Recital,RecitalGame,readMark,record,available,remembered,kits,rounds,order,stopwatch,rating} from '../src/recital.ts'
import type {Marks} from '../src/recital.ts'
import {play} from '../tools/recital.ts'
import {fresh,defaults,Book} from '../src/save.ts'
import {mpMax,hpMax,flaskMax,powers} from '../src/catalog.ts'
const mark=(ticks:number,injuries:number,won=true):Marks=>({ticks,injuries,won,health:28,vials:0,chain:3,guards:1})
test('Theatre admits only defeated bosses, including inherited bestiary entries',()=>{
 const a=fresh(1),b=fresh(2)
 assert.deepEqual(remembered([null,a,b]),[])
 a.bestiary.siren=2;b.flags.warden=true
 const s=remembered([null,a,b])
 assert.deepEqual(s,['warden','siren'])
 assert.ok(available(['warden'],s))
 assert.ok(!available(rounds[0].list,s))
 assert.equal(stopwatch(120*63+1),'01:03.01')
 assert.equal(stopwatch(7199),'00:59.99')
 assert.equal(stopwatch(7200),'01:00.00')
})
test('Carry over, rest and failure implement the stated rules',()=>{
 const r=new Recital(1,rounds.length-1,1,'normal')
 let f=r.prepare()
 assert.equal(f.savedHP,hpMax(f))
 for(const k of Object.keys(powers))assert.ok(f.flags[k])
 assert.equal(f.savedVials,flaskMax(f))
 for(let i=1;i<5;i++){
   r.results.push(mark(20,3))
   f=r.prepare()
   assert.equal(f.savedHP,28+Math.round(.3*hpMax(f)))
   assert.equal(f.savedMP,mpMax(f))
   assert.equal(f.savedVials,i===3?1:0)
 }
 const g=new RecitalGame(r,defaults())
 g.onSave=()=>{throw Error('main save called')}
 g.die();g.die()
 assert.equal(r.results.length,5)
 assert.ok(r.done&&!r.complete&&!r.total.won)
 assert.throws(()=>r.prepare())
 assert.ok(!r.restart().done)
})
test('Personal bests are idempotent, separate by difficulty, and never write a file',()=>{
 const data=new Map<string,string>()
 const b=new Book({getItem:k=>data.get(k)||null,setItem:(k,v)=>{data.set(k,v)},removeItem:k=>{data.delete(k)}})
 const s=fresh(0);b.save(s);b.save(s)
 const before=[...data.values()]
 const round=(kit:number,m:Marks)=>{
   const r=new Recital(0,0,kit,'normal')
   r.results.push(m)
   record(b,r);record(b,r)
   return r.key
 }
 const key=round(0,mark(88,0,false))
 assert.equal(readMark(b,key),null)
 round(2,mark(160,0));round(1,mark(125,4));round(3,mark(170,3))
 assert.equal(rating(mark(20,0)),3);assert.equal(rating(mark(20,20),10),2);assert.equal(rating(mark(20,21),10),1)
 assert.deepEqual(readMark(b,key),{grade:3,hits:0,time:125,kit:1,wins:3})
 assert.equal(readMark(b,new Recital(0,0,1,'story').key),null)
 assert.deepEqual([...data.values()].slice(0,2),before)
 b.write('recital.'+key,{time:-1,wins:9})
 assert.equal(readMark(b,key),null)
})
test('Each kit can clear all eleven normal fights in sequence with legal inputs',()=>{
 for(let i=0;i<kits.length;i++){
   const r=new Recital(1,rounds.length-1,i,'normal')
   const summary=play(r)
   assert.deepEqual(summary.map(f=>f.k),order)
   assert.ok(r.complete,kits[i].name)
   assert.ok(summary.every(x=>x.rem>0&&x.ok&&x.duration>=120*4))
 }
})
