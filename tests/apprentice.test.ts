import test from 'node:test'
import assert from 'node:assert/strict'
import {BrassHall,demonstrations} from '../src/brasshall.ts'
import {Key,empty,rememberAim,aimOf} from '../src/controls.ts'
import {Game} from '../src/game.ts'
import {rooms,world,worldCell} from '../src/world.ts'
import {arts,weapons} from '../src/catalog.ts'
import {DT,box} from '../src/math.ts'
import {hurtHero,hurtMob,doSwing,cast} from '../src/combat.ts'
import {enemyShot} from '../src/foes.ts'
import {fresh,ngPlus,exportSave,importSave,defaults} from '../src/save.ts'
import {sources,pages,haunts,learn,type Teacher,type Copy} from '../src/apprentice.ts'
import {through,updateArts,ignite,playBack,beginWork} from '../src/fieldarts.ts'
import type {Attack,Art,Weapon} from '../src/model.ts'
import {Swordbook,impressions} from '../src/swordbook.ts'

const teachers=Object.keys(sources) as Teacher[]
function actual(kind:Teacher,n=0){
  const s=fresh(),r=rooms.filter(r=>r.spawns.some(q=>q.kind===kind))[n]
  s.flags.opened=true
  const g=new Game(s);g.enter(r.id,159,222)
  const m=g.mobs.find(m=>m.kind===kind)!
  g.p.face=1;g.p.inv=0
  return {g,m,s}
}
const cut=(serial=1):Attack=>({kind:'cut',dir:1,t:.072,duration:.21,serial,accent:false,hits:new Set(),fired:true,ground:true})
test('observe in three distinct places, no rerolls, repeated spawns or fake paper entries',()=>{
  for(const k of teachers){
    const {g,m,s}=actual(k)
    const art=sources[k].art
    const places=rooms.filter(r=>r.spawns.some(q=>q.kind===k))
    assert.ok(places.length>=3,k)
    const seed=s.seed
    s.events=['study/'+k+'/invented']
    assert.equal(pages(s,k),0)
    learn(g,m,false)
    assert.equal(s.seed,seed)
    assert.equal(pages(s,k),1)
    learn(g,m,false)
    assert.equal(pages(s,k),1)
    assert.equal(g.notices.length,1)
    for(const r of places.slice(1,3)){
      g.enter(r.id,160,222)
      assert.equal(g.notices.length,0)
      g.kill(g.mobs.find(q=>q.kind===k)!)
    }
    assert.equal(pages(s,k),3)
    assert.ok(s.inventory.includes(art))
    assert.ok(g.notices[0].complete)
    assert.ok(g.sounds.find(a=>a.name==='inscribe'))
    const ore=s.ore
    learn(g,g.mobs.find(q=>q.kind===k)!,true)
    assert.equal(s.ore,ore)
    const copy=importSave(exportSave({...s,art}),1)!
    assert.equal(copy.art,art)
    assert.equal(pages(copy,k),3)
    const plus=ngPlus(s,2,'normal')
    assert.ok(plus.inventory.includes(art))
    assert.equal(pages(plus,k),0)
  }
})
test('already mastered on first contact, training copies and stray projectiles cannot grant arts',()=>{
  for(const k of teachers){
    const {g,m,s}=actual(k)
    const art=sources[k].art
    m.effigy=true;learn(g,m,true);m.effigy=false
    const def=m.spawn
    m.spawn={...m.spawn};learn(g,m,true);m.spawn=def
    assert.ok(!s.inventory.includes(art))
    g.p.parry=.1
    if(k==='gunner'){
      hurtHero(g,4,m.x,m.y,m.id,true,enemyShot(g,m,0,0,12,'page'))
      assert.ok(!s.inventory.includes(art))
      g.p.parry=.1
      hurtHero(g,4,m.x,m.y,m.id,true,enemyShot(g,m,0,0,12,'cannon'))
    }else if(k==='moth'){
      m.state='attack';m.contact=1
      hurtHero(g,5,m.x,m.y,m.id,true)
    }else if(k==='jelly'){
      m.state='wind'
      hurtMob(g,m,1,1,'art')
    }else{
      const send=(owner:string)=>enemyShot(g,m,g.p.x,g.p.y,62,'page',{owner},g.p.x+22,g.p.y-22)
      send('no-quill');doSwing(g,cut())
      assert.ok(!s.inventory.includes(art))
      send(m.id);doSwing(g,cut(2))
    }
    assert.ok(s.inventory.includes(art),k)
    assert.equal(g.notices.length,1)
    assert.ok(s.events.includes('study/'+k+'/!'))
    assert.equal(g.commands.length,0)
    assert.equal(s.art,'tide')
  }
})
test('the bestiary shows known habitat cells with unstudied places first',()=>{
  for(const k of teachers){
    const {g,m,s}=actual(k)
    s.map={}
    assert.deepEqual(haunts(s,k),[])
    learn(g,m,false)
    for(const r of rooms)for(const q of r.spawns)if(q.kind===k)s.map[worldCell(r,q.x,q.y)]=true
    const list=haunts(s,k)
    assert.ok(list.length>=3)
    assert.equal(list.at(-1)!.id,g.room.id)
    for(const q of list)assert.ok(world[q.id].spawns.some(m=>m.kind===k&&q.cell===worldCell(world[q.id],m.x,m.y)))
  }
})
test('release-facing aiming survives a freeze for all four independent input groups',()=>{
  let aim=rememberAim(0,Key.art,Key.up|Key.left)
  aim=rememberAim(aim,Key.attack,Key.right|Key.down)
  aim=rememberAim(aim,Key.parry,Key.right)
  aim=rememberAim(aim,Key.skill,Key.down)
  const f={...empty,flick:aim}
  assert.equal(aimOf(f,'spell'),Key.left|Key.up)
  assert.equal(aimOf(f,'cut'),Key.right|Key.down)
  assert.equal(aimOf(f,'guard'),Key.right)
  assert.equal(aimOf(f,'form'),Key.down)
  const {g,s}=actual('moth')
  g.enter('breakwater',161,222)
  g.mobs=[]
  s.art='salvo'
  g.freeze(.051)
  g.step(DT,{...empty,press:Key.art,flick:aim})
  for(let i=0;i<20;i++)g.step(DT)
  const w=g.works[0]
  assert.ok(w.id==='salvo'&&w.ball.vy<-210&&w.ball.vx<0)
})
test('all trial arts work from every weapon and cannot touch the player save',()=>{
  for(const song of Object.keys(arts) as Art[]){
    for(const k of Object.keys(weapons) as Weapon[]){
      const s=fresh(),hold=exportSave(s)
      const h=new BrassHall(s,defaults(),k,song)
      for(let i=0;i<demonstrations[song][1];i++)h.step()
      assert.ok(h.used,song+' '+k)
      assert.ok(h.total&&h.hits,song+' '+k)
      if(song==='stormglass')assert.equal(h.hits,12)
      if(song==='margins')assert.equal(h.g.works[0]?.id!=='margins'||h.g.works[0].left===0,true,song+' '+k)
      assert.equal(exportSave(s),hold)
      assert.equal(h.g.notices.length,0)
      h.step()
      assert.ok(!h.demo)
      h.step({...empty,press:Key.art})
      assert.ok(h.used)
    }
  }
})
test('ten spells fit into a single version-one duel including old indexes',()=>{
  const s=fresh(),book=new Swordbook(),all=Object.keys(arts) as Art[]
  all.forEach((k,i)=>book.mark(i+.38,'fork','cut',undefined,k))
  book.commit(s)
  assert.deepEqual(impressions(s).map(n=>n.art),all)
  assert.deepEqual(impressions({events:['foil1/0k00l0']}).map(n=>n.art),['mirror','squall'])
})

function range(id:Copy){
  const h=new BrassHall(fresh(),defaults(),'fork',id)
  h.again()
  const g=h.g
  g.settings.auto=false
  return g
}
function ticks(g:Game,n:number){for(let i=0;i<n;i++)updateArts(g,DT)}
test('strand checks verticals, diagonals, tangents, range and moving barriers',()=>{
  const r=box(4,5,13,9),z={x:0,y:0}
  assert.equal(through({x:4,y:0},{x:4,y:20},r),.25)
  assert.equal(through({x:17,y:4},{x:17,y:5},r),1)
  assert.equal(through(z,{x:3,y:15},r),Infinity)
  assert.equal(through({x:30,y:8},{x:10,y:8},r),.65)
  assert.equal(through({x:8,y:10},z,r),0)
  assert.equal(through(z,{x:4,y:5},r),1)
  const g=range('lampcord')
  cast(g);g.p.x=301;ticks(g,286)
  assert.deepEqual(g.mobs.map(m=>m.hitCount),[6,6])
  g.p.x=411;ticks(g,1)
  assert.ok(g.p.x-g.works[0].x<=188)
  ticks(g,5);assert.equal(g.works.length,0)
  const b=range('lampcord')
  cast(b)
  b.p.x=291
  b.list.push({...b.list[0],x:239,y:0,w:4,h:230})
  ticks(b,66)
  assert.deepEqual(b.mobs.map(m=>m.hitCount),[0,2])
})
test('a timed shell can bounce or explode immediately, once, for the advertised 75 percent',()=>{
  const g=range('salvo')
  g.p.aimY=1;cast(g);ticks(g,75)
  let w=g.works[0]
  assert.ok(w.id==='salvo'&&w.landings>=1)
  assert.equal(g.mobs[0].hitCount,0)
  ticks(g,91)
  assert.equal(g.mobs[0].hitCount,1)
  assert.equal(g.mobs[0].maxHP-g.mobs[0].hp,33)
  assert.equal(g.mobs[1].hitCount,0)
  const b=range('salvo')
  b.p.aimY=1;cast(b);ticks(b,52)
  w=b.works[0]
  const strike=box(w.x-5,w.y-5,10,10)
  ignite(b,strike);ignite(b,strike)
  assert.equal(b.mobs[0].maxHP-b.mobs[0].hp,Math.round(33*1.75))
  assert.equal(b.mobs[1].hitCount,1)
  assert.ok(w.id==='salvo'&&w.burst>0)
  ticks(b,178)
  assert.equal(b.mobs[0].hitCount,1)
  assert.equal(b.works.length,0)
})
test('a shock needs a nearby target and cannot travel through the wall or fire after leaving',()=>{
  const g=range('stormglass')
  cast(g)
  const targets=g.mobs
  g.mobs=[]
  ticks(g,262)
  const w=g.works[0]
  assert.ok(w.id==='stormglass'&&!w.pulses)
  g.mobs=targets
  g.list.push({...g.list[0],x:302,y:0,w:4,h:230})
  ticks(g,75)
  assert.deepEqual(g.mobs.map(m=>m.hitCount),[3,3,0,0])
  assert.equal(w.pulses,3)
  ticks(g,44) // leave time for the last .34s spark to vanish
  assert.equal(g.works.length,0)
  for(const name of ['margins','salvo','stormglass','lampcord'] as const)beginWork(g,name,16)
  assert.equal(g.works.length,4)
  g.enter('masts',55,222)
  assert.equal(g.works.length,0)
})
test('a manuscript never repeats itself or follows its caster after a hit',()=>{
  const g=range('margins'),r=box(170,164,153,58)
  cast(g);const w=g.works[0]
  for(let i=0;i<4;i++)playBack(g,cut(1),r)
  assert.ok(w.id==='margins'&&w.left===2&&w.cuts.length===1)
  g.p.x=57;g.s.weapon='dirge';g.s.art='tide'
  ticks(g,42)
  assert.equal(g.mobs[0].hitCount,0)
  ticks(g,2)
  assert.deepEqual(g.mobs.map(m=>m.hitCount),[1,1])
  ticks(g,625)
  playBack(g,cut(2),r)
  ticks(g,188)
  assert.equal(g.works.length,0)
  assert.equal(g.mobs[0].hitCount,2)
  assert.equal(g.mobs[1].hitCount,2)
})
