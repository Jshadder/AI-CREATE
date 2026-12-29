import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Gallery} from '../src/gallery.ts'
import {SceneQuality} from '../src/quality.ts'
import {world} from '../src/world.ts'
import {plan,projection,viewName} from '../src/mural.ts'
import {readSettings} from '../src/save.ts'
import {previews} from '../src/folio.ts'
import {firstRooms,atTitle} from '../src/loading.ts'
import {readdirSync} from 'node:fs'
const next=()=>new Promise<void>(resolve=>setImmediate(resolve))
const cell=(id:string)=>({id,width:4,height:3})

test('A visible leaf stays in the gallery during evictions, and can be reloaded',async()=>{
 const queue:string[]=[]
 const q=new Gallery(async id=>(queue.push(id),cell(id)),26)
 q.request('A');q.request('B')
 await next()
 assert.equal(q.info.live,2)
 q.get('A');q.request('C');await next()
 assert.equal(q.get('A')?.id,'A')
 assert.equal(q.peek('B'),undefined)
 q.request('D');await next()
 assert.equal(q.get('A')?.id,'A')
 assert.equal(q.peek('C'),undefined)
 q.get('B');q.get('B');q.request('B')
 await next()
 assert.deepEqual(queue,['A','B','C','D','B'])
 assert.equal(q.info.pixels,24)
})
test('A field image takes precedence over pending pages in a rapidly scrolling list',async()=>{
 const done:(()=>void)[]=[],seen:string[]=[]
 const q=new Gallery(async id=>{
   seen.push(id);await new Promise<void>(resolve=>done.push(resolve))
   return cell(id)
 },500,2)
 q.request('0');q.request('1');q.request('0')
 q.get('3')
 for(let i=4;i<42;i++)q.request(String(i))
 assert.equal(q.info.queue,10)
 assert.equal(q.info.loading,2)
 done.shift()!();await next()
 assert.equal(seen[2],'3')
 q.get('35');q.get('34');q.get('35')
 done.shift()!();await next()
 assert.equal(seen[3],'35')
 while(done.length){done.shift()!();await next()}
 assert.equal(new Set(seen).size,seen.length)
 assert.equal(q.info.loading,0)
})
test('Decoding a damaged illustration is isolated from other pages',async()=>{
 const failures:string[]=[]
 const q=new Gallery(async id=>{
   if(id==='missing')throw Error()
   return {...cell(id),height:id==='empty'?0:4}
 },100,1,id=>failures.push(id))
 for(const id of ['empty','missing','ok'])q.get(id)
 await next()
 q.get('missing');q.request('empty');await next()
 assert.deepEqual(failures,['empty','missing'])
 assert.equal(q.peek('ok')?.id,'ok')
 assert.equal(q.info.misses,2)
})
test('All late pictures have valid previews, independently of art stream order',()=>{
 const files=['art','bg'].flatMap(dir=>readdirSync('game/assets/'+dir)
   .filter(k=>k.endsWith('.webp')).map(f=>dir+'/'+f))
 const later=files.filter(f=>!atTitle(f)&&!firstRooms.includes(f)).map(f=>f.split('/')[1].slice(0,-5))
 assert.deepEqual(later.sort(),Object.keys(previews).sort())
 const coords=new Set<string>()
 for(const [x,y,w,h] of Object.values(previews)){
  assert.ok(w>0&&h>0&&w<=348&&h<=204)
  assert.equal(coords.has(x+';'+y),false)
  coords.add(x+';'+y)
 }
})
test('Mural framing stays registered with parallax and tint, including a changed ferry',()=>{
 const tone=readSettings(null)
 for(const r of Object.values(world)){
   const name=viewName(r)
   const a=plan(r,tone,3,name)
   const b=plan(r,tone,2,name)
   assert.notEqual(a.key,b.key)
   assert.equal(a.w,b.w)
   assert.equal(a.h,b.h)
   const p=projection(r,0,0),m=projection(r,r.w-480,r.h-270)
   assert.equal(p.flip,m.flip)
   assert.ok(p.width>=480&&p.height>=270)
   assert.ok(p.px>=m.px&&p.py>=m.py)
   assert.ok(m.px+p.width>=480&&m.py+p.height>=270)
 }
 assert.notEqual(viewName(world.quayside),viewName(world.quayside,true))
})
test('Periodic extended freezes trigger adaptation at less than one quarter missed frames',()=>{
 const q=new SceneQuality(),p=readSettings(null)
 q.density(p,3)
 for(let i=0;i<150;i++)q.measure(i%5===4?.093:1/60,2,true,3)
 assert.equal(q.density(p,3),2)
 assert.equal(q.foreground(p,3,true),2)
 assert.equal(q.foreground(p,3,false),3)
})

test('Every required sprite sheet precedes deferred pictures in a partially loaded offline file',()=>{
 const files=readdirSync('game/assets/sprite').filter(name=>name.endsWith('.webp')).map(name=>'sprite/'+name)
 assert.deepEqual(files.filter(id=>!firstRooms.includes(id)),[])
 assert.equal(new Set(firstRooms).size,firstRooms.length)
})
