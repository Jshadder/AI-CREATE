import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {Key} from '../src/controls.ts'
import {DT,hit} from '../src/math.ts'
import {fresh,exportSave,importSave} from '../src/save.ts'
import {rooms} from '../src/world.ts'
import {FIN_HEIGHT,water} from '../src/tide.ts'
import {HERO_HEIGHT,hull} from '../src/physics.ts'
import {hpMax} from '../src/catalog.ts'

function enter(id:string,x:number,y:number,carp=true) {
  const s=fresh()
  s.flags={opened:true,carp,wing:true,drift:true,thread:true,trace:true}
  s.seed=841
  const g=new Game(s)
  g.enter(id,x,y)
  g.mobs.length=0
  return g
}
function drive(g:Game,n:number,held=0,prev=0){
  for(let i=0;i<n;i++){
    const axis=+(!!(held&Key.right))- +(!!(held&Key.left))
    g.step(DT,{held,axis,press:i===0?held&~prev:0,release:i===0?prev&~held:0})
  }
}
test('Without the fish coat, the training pool stays walkable. Donning it transforms and drops the old stance',()=>{
 const g=enter('lotus',252,222,false),p=g.p
 drive(g,10)
 assert.equal(p.h,HERO_HEIGHT)
 assert.ok(!p.swim&&p.grounded)
 g.s.flags.carp=true
 drive(g,2)
 assert.equal(p.h,FIN_HEIGHT)
 assert.ok(p.swim&&!p.grounded)
 assert.equal(p.pose,'koi')
 assert.equal(p.floor,null)
 drive(g,24,Key.up|Key.right)
 assert.ok(p.vy< -130&&p.vx>130)
 const pos=p.x
 drive(g,15)
 assert.equal(p.vx,0)
 assert.equal(p.vy,0)
 assert.ok(p.x-pos<5)
})
test('A breach leaves the full aerial kit available. Moving into water again restores the fish',()=>{
 const g=enter('lotus',256,158),p=g.p
 drive(g,3)
 drive(g,18,Key.jump)
 assert.ok(!p.swim&&p.breach>0&&p.vy<-100)
 assert.equal(p.h,HERO_HEIGHT)
 drive(g,1)
 drive(g,4,Key.jump)
 assert.equal(p.wings,1)
 drive(g,3,Key.dash|Key.right)
 assert.ok(p.dash>0&&p.dashAir)
 drive(g,170)
 assert.ok(p.swim&&!p.dashAir)
 assert.equal(p.wings,0)
})
test('All fish seals can be rammed on either face and persist across a save and import',()=>{
 let count=0
 for(const r of rooms)for(const s of r.surfaces){
   if(s.breakable!=='ram')continue
   const horizontal=s.w>s.h
   const pool=r.pools!.find(a=>a.x+a.w>s.x&&a.x<s.x+s.w&&a.y+a.h>s.y&&a.y<s.y+s.h)!
   for(const side of [1,-1]){
    const y=horizontal?s.y+s.h/2+side*(s.h/2+39)+8:Math.min(pool.y+pool.h-16,s.y+s.h-9,pool.y+63)
    const x=horizontal?s.x+s.w/2:s.x+s.w/2+side*(s.w/2+39)
    const g=enter(r.id,x,y)
    const k=horizontal?(side===1?Key.up:Key.down):(side===1?Key.left:Key.right)
    drive(g,3)
    assert.ok(g.p.swim,r.id+' '+s.key+' '+side+' in the water')
    drive(g,37,k|Key.dash)
    assert.ok(g.s.flags[s.key!],r.id+' '+s.key+' '+side+' open')
    assert.ok(!g.list.find(a=>a.id===s.id)?.active)
    g.commit()
    const next=new Game(importSave(exportSave(g.s),1)!)
    assert.ok(next.s.flags[s.key!])
    next.enter(r.id,x,y)
    assert.ok(!next.list.find(a=>a.id===s.id)?.active)
    count++
   }
 }
 assert.ok(count>=16)
})
test('Standing in the canal cannot clip through the low ceiling or trigger a dry collision',()=>{
 const g=enter('claychutes',184,218)
 drive(g,3)
 drive(g,56,Key.right)
 assert.ok(g.p.swim&&g.p.x>=246&&g.p.x<=294)
 assert.ok(!g.list.some(a=>a.active&&!a.oneWay&&hit(a,hull(g.p))))
 drive(g,15,Key.up)
 assert.ok(g.p.y>=191+FIN_HEIGHT)
 drive(g,64,Key.right)
 assert.ok(g.p.x>316)
})
test('Swimming attacks use the water projectile, healing spends one flask. Recall returns to a dry foothold',()=>{
 const g=enter('lotus',127,222),p=g.p
 drive(g,4)
 drive(g,3,Key.trace)
 assert.ok(g.trace)
 drive(g,74,Key.right)
 assert.ok(p.swim)
 drive(g,2,Key.attack|Key.up)
 assert.ok(g.shots.some(a=>a.kind==='fish'&&a.fromHero&&a.vy<0))
 const count=p.vials
 p.hp=1
 drive(g,15,Key.heal)
 assert.ok(p.hp>1&&p.hp<=hpMax(g.s))
 assert.equal(p.vials,count-1)
 drive(g,2,Key.trace)
 assert.ok(!p.swim&&p.grounded&&!g.trace&&g.cut)
 assert.equal(p.x,127)
 assert.equal(p.h,HERO_HEIGHT)
 assert.equal(p.vials,count-1)
})
test('Drifting water is periodic and never changes collision shape',()=>{
 const g=enter('hangingpool',54,222)
 let n=0
 for(const p of g.room.pools!){
   if(!p.period)continue
   const a=water(p,g.s,.56)!,b=water(p,g.s,.56+p.period)!
   assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-8)
   assert.ok(a.w===p.w&&a.h===p.h)
   n++
 }
 assert.equal(n,2)
})
