import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DT} from '../src/math.ts'
import {fresh,readSettings} from '../src/save.ts'
import {frames as original} from '../src/frames.ts'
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
 for(const [name,frames] of [['sprite/atlas',original],['sprite/gestures',gestures],['art/craft',pieces]] as const){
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
 for(const k of Object.keys(gestures))assert(!Object.hasOwn(original,k))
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
