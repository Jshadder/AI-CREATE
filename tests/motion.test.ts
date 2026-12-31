import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DT} from '../src/math.ts'
import {fresh,readSettings} from '../src/save.ts'
import {frames as original} from '../src/frames.ts'
import {bossFrames} from '../src/bossFrames.ts'
import {bout} from '../src/bout.ts'
import {undertow} from '../src/undertow.ts'
import {beacons} from '../src/beacons.ts'
import {bestiary} from '../src/bestiary.ts'
import {company} from '../src/company.ts'
import {gestures} from '../src/gestures.ts'
import {heroFrame,bladePoints,scarfAnchors} from '../src/cels.ts'
import {Key,empty} from '../src/controls.ts'
import {Game} from '../src/game.ts'
import {Ribbon} from '../src/ribbon.ts'
import {sip} from '../src/timing.ts'
import {SceneQuality} from '../src/quality.ts'
import {pieces} from '../src/engraving.ts'

function textureSize(name:string){
  const data=readFileSync('game/assets/'+name+'.webp')
  const k=data.indexOf('VP8L')
  assert(k!==-1)
  const word=data.readUInt32LE(k+9)
  return [(word&16383)+1,((word>>>14)&16383)+1]
}

test('Every sprite and platform source rectangle fits its shipped WebP page',()=>{
 for(const [name,frames] of [['sprite/atlas',original],['sprite/gestures',gestures],['sprite/company',company],['sprite/bestiary',bestiary],['sprite/beacons',beacons],['sprite/undertow',undertow],['sprite/bout',bout],['sprite/bossFrames',bossFrames],['art/craft',pieces]] as const){
    const [w,h]=textureSize(name)
    for(const [key,f] of Object.entries(frames)){
      const [x,y,sw,sh]=f
      assert(x>=0&&y>=0&&sw>0&&sh>0&&x+sw<=w&&y+sh<=h,name+' '+key)
      if(key.startsWith('hero')){
        const i=Number(key.slice(4))
        assert(scarfAnchors[i],key+' missing silk attachment')
        if(i>=56)assert(bladePoints[i],key+' missing rapier point')
      }
    }
 }
 for(const k of Object.keys({...gestures,...bestiary,...bossFrames,...company,...beacons,...undertow,...bout}))assert(!Object.hasOwn(original,k))
})

test('Bottle touches the mouth before healing and lowers after it',()=>{
 const s=fresh();s.flags.opened=true
 const g=new Game(s),p=g.p
 g.enter('breakwater',144,222)
 p.hp=25
 const before=p.vials
 const order=new Set<number>()
 let first=-1
 for(let i=0;i<64;i++){
   g.step(DT,i?empty:{...empty,held:Key.heal,press:Key.heal})
   if(p.pose==='drink')order.add(heroFrame(p.pose,p.age,0))
   if(p.hp>25&&first<0){
     first=i
     assert.equal(heroFrame(p.pose,p.age,0),58)
     assert.equal(p.vials,before-1)
   }
 }
 assert(Math.abs(first*DT-sip.swallow)<DT)
 assert.deepEqual([...order],[56,57,58,59])
})

test('Dash, parry, short jump and full jump respond on the input tick',()=>{
 const peaks:number[]=[]
 for(const [k,release] of [['dash',1],['parry',1],['jump',1],['jump',82]] as const){
   const s=fresh();s.flags.opened=true
   const g=new Game(s),p=g.p
   g.enter('breakwater',144,222)
   const tap=Key[k]
   g.step(DT,{...empty,held:tap,press:tap})
   assert.equal(p.pose,k==='parry'?'guard':k)
   if(k==='parry')assert(p.parry>0)
   if(k==='dash')assert(p.inv>0&&p.dash>0)
   if(k==='jump'){
     assert(p.vy<0)
     let peak=p.y
     const order=new Set<number>()
     for(let i=1;i<149;i++){
       const held=i<release?tap:0
       g.step(DT,{...empty,held,release:i===release?tap:0})
       if(!p.grounded)order.add(heroFrame(p.pose,p.age,p.run))
       peak=Math.min(peak,p.y)
     }
     assert(p.grounded)
     assert(order.has(65)&&order.has(68))
     peaks.push(peak)
   }
 }
 assert(peaks[0]>peaks[1]+30,'Early release must shorten the jump')
})

test('Cloth segment lengths remain bounded across reversals and big room transitions',()=>{
 const rig=new Ribbon()
 let t=0
 for(let i=0;i<600;i++){
   const direction=i%55>21?-1:1
   t+=1/[30,60,90,120,144][i%5]
   const x=i%170>75?i*.7:i-184
   rig.tick(x,140+Math.sin(t*7)*18,direction,i%18===0?554:172,300*Math.cos(t*19),22+i%8,t,String(Math.floor(i/115)),1)
   for(const a of rig.parts){
     for(let j=1;j<a.length;j++){
       const b=a[j],c=a[j-1]
       assert(Number.isFinite(b.x+b.y))
       assert(Math.hypot(b.x-c.x,b.y-c.y)<3.83)
     }
   }
 }
})

test('Frame budgeting ignores a slow monitor and one-off loads, then recovers with headroom',()=>{
 const q=new SceneQuality(),p=readSettings(null)
 assert.equal(q.density(p,3),3)
 for(let i=0;i<100;i++)q.measure(1/30,2,true,3)
 for(let i=0;i<100;i++)q.measure(1/27,19,false,3)
 q.measure(.304,154,true,3)
 assert.equal(q.density(p,3),3)
 for(let i=0;i<130;i++)q.measure(1/37,18,true,3)
 assert.equal(q.density(p,3),2)
 for(let i=0;i<1720;i++)q.measure(1/60,4,true,3)
 assert.equal(q.density(p,3),3)
 assert.equal(q.density(readSettings({quality:'smooth'}),3),2)
 assert.equal(q.density(readSettings({quality:'high'}),2),3)
 assert.equal(q.density(readSettings({light:true}),4),1)
 assert.equal(readSettings({quality:'512'}).quality,'auto')
})

import {weapons} from '../src/catalog.ts'
import {strikeBox} from '../src/combat.ts'
import {strikeStart} from '../src/timing.ts'
import {orbit} from '../src/swordwind.ts'
import type {Weapon,Attack} from '../src/model.ts'

test('All weapons show their first active pose on the actual attack tick',()=>{
 for(const weapon of Object.keys(weapons) as Weapon[]){
   for(const [kind,axis] of [['cut',0],['low',Key.down],['upper',Key.up]] as const){
     const s=fresh();s.flags.opened=true;s.weapon=weapon
     const g=new Game(s),p=g.p
     g.enter('breakwater',110,222)
     const bits=axis|Key.attack
     const wind=heroFrame(kind,0,0,weapon)
     let active=false
     for(let i=0;i<38;i++){
       g.step(DT,{...empty,held:bits,press:i?0:bits})
       assert.equal(p.pose,kind)
       const cel=heroFrame(p.pose,p.age,0,weapon)
       if(p.swing?.fired){
         assert(p.age>=strikeStart(kind))
         assert.notEqual(cel,wind,weapon+' '+kind)
         active=true
         break
       }
       assert.equal(cel,wind)
     }
     assert(active)
   }
 }
})

test('Drawn sweep radii reach the physical striking edge of every weapon',()=>{
 const p=new Game().p
 for(const {reach} of Object.values(weapons)){
   for(const kind of ['cut','low','finish','upper','rise','counter'] as const){
     const o=orbit(kind,reach)
     for(const dir of [1,-1]){
       const r=strikeBox(p,{kind,dir} as Attack,reach)
       const error=kind==='upper'?p.y+o.cy-o.ry-r.y:
         p.x+(o.cx+o.rx)*dir-r.x-(dir===1?r.w:0)
       assert(Math.abs(error)<1.3,kind+' differs by '+error)
     }
   }
 }
})

test('Plunge plants the blade and its heel recovery yields immediately to jumping',()=>{
 const s=fresh();s.flags.opened=s.flags.plunge=true
 const g=new Game(s),p=g.p
 g.enter('breakwater',110,222)
 const poses=new Set<number>()
 for(let i=0;i<130;i++){
   const bits=i<40?Key.jump:i<56?Key.down|Key.attack:0
   g.step(DT,{...empty,held:bits,press:i===0||i===40?bits:0})
   poses.add(heroFrame(p.pose,p.age,0,s.weapon,!p.grounded))
   if(p.pose==='slam')break
 }
 for(const n of [92,93,94,95])assert(poses.has(n),'Missing frame '+n)
 g.step(DT,{...empty,held:Key.jump,press:Key.jump})
 for(let i=0;i<18&&g.timeStop>0;i++)g.step(DT,{...empty,held:Key.jump})
 g.step(DT,{...empty,held:Key.jump})
 assert.equal(p.pose,'jump')
 assert(p.vy<0)
})

test('Deferred raster pressure steps down scenery first while pages stay sharp',()=>{
 const q=new SceneQuality(),p=readSettings(null)
 q.density(p,4)
 for(let i=0;i<180;i++)q.measure(1/30+Math.sin(i)*.00064,3,true,4)
 assert.equal(q.density(p,4),3)
 assert.equal(q.foreground(p,4,true),4)
 q.reset()
 const drop=(n:number)=>{for(let i=0;i<n;i++)q.measure(i%3===0?1/60:1/30,3,true,4)}
 drop(94)
 assert.equal(q.density(p,4),2)
 assert.equal(q.foreground(p,4,true),3)
 drop(200)
 assert.equal(q.density(p,4),2)
 assert.equal(q.foreground(p,4,true),2)
 assert.equal(q.foreground(p,4,false),4)
 for(let i=0;i<3150;i++)q.measure(1/60,3,true,4)
 assert.equal(q.density(p,4),3)
 assert.equal(q.foreground(p,4,true),4)
 assert.equal(q.foreground({...p,quality:'high'},4,true),4)
 assert.equal(q.foreground({...p,quality:'smooth'},4,true),2)
 assert.equal(q.foreground({...p,light:true},4,true),2)
})

import {grip} from '../src/tether.ts'
test('Star latch registers each grip to the moving hand and keeps the release jump',()=>{
  const s=fresh()
  s.flags.opened=s.flags.thread=true
  const g=new Game(s)
  g.enter('docks',260,222)
  g.mobs=[]
  const poses=new Set<number>()
  let latch=-1
  for(let i=0;i<49;i++){
    g.step(DT,{...empty,held:i<5?Key.hook:0,press:i===0?Key.hook:0})
    const p=g.p
    if(!p.hook)break
    const n=heroFrame(p.pose,p.age,p.run,s.weapon,true)
    poses.add(n)
    if(g.sounds.some(q=>q.name==='watch')&&latch<0)latch=i+1
    assert.ok(grip[n])
    assert.ok(grip[n][1]<-35)
  }
  assert.equal(latch,5)
  assert.deepEqual([...poses],[132,133,134,135])
  assert.equal(g.p.hook,null)
  assert.equal(g.p.vy,-231)
  assert.equal(g.p.wings,0)
  assert.equal(g.p.dashAir,false)
})
test('Air casting unfolds over the same four casting beats as ground casting',()=>{
  const s=fresh();s.flags.opened=true
  const g=new Game(s)
  const cels=new Set<number>()
  for(let i=0;i<61;i++){
    const bits=i<23?Key.jump:i===23?Key.art:0
    g.step(DT,{...empty,held:bits,press:i===0||i===23?bits:0})
    if(g.p.pose==='cast'){
      assert(!g.p.grounded)
      const n=heroFrame('cast',g.p.age,0,s.weapon,true)
      assert.equal(n,heroFrame('cast',g.p.age,0,s.weapon,false)+68)
      cels.add(n)
    }
  }
  assert.deepEqual([...cels],[128,129,130,131])
})

test('Dirge sweeps low, uses a distinct aerial strike, and sparks once only at an actual floor',()=>{
  for(const [x,contact] of [[134,true],[335,false]] as const){
    const s=fresh()
    s.flags.opened=true;s.weapon='dirge'
    const g=new Game(s)
    g.enter('breakwater',x,222)
    g.mobs=[]
    for(let i=0;i<46;i++)g.step(DT,{...empty,press:i?0:Key.attack,held:Key.attack})
    assert.equal(g.sounds.filter(t=>t.name==='hit.iron').length,contact?1:0)
  }
  assert.equal(heroFrame('cut',.25,0,'dirge',true),143)
  assert.equal(heroFrame('low',.36,0,'dirge'),140)
  assert.equal(heroFrame('upper',.52,0,'dirge'),141)
})

test('Periodic long raster stalls no longer blind the quality meter',()=>{
 const q=new SceneQuality(),p=readSettings(null)
 q.density(p,3)
 for(let i=0;i<164;i++)q.measure(i%11===10?.122:1/60,2,true,3)
 assert.equal(q.density(p,3),3)
 for(let i=0;i<150;i++)q.measure(i%11===10?.119:i%2===0?1/60:1/30,3,true,3)
 assert.equal(q.density(p,3),2)
 assert.equal(q.foreground(p,3,true),2)
 assert.equal(q.foreground(p,3,false),3)
 for(let i=0;i<2100;i++)q.measure(1/60,4,true,3)
 assert.equal(q.foreground(p,3,true),3)
 assert.equal(q.density(p,3),3)
})

