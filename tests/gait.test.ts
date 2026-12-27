import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {Key,empty} from '../src/controls.ts'
import {heroFrame} from '../src/cels.ts'
import {DT} from '../src/math.ts'
import {fresh} from '../src/save.ts'

function demo(safe=false){
  const s=fresh()
  Object.assign(s.flags,{opened:true,safeHarbor:safe,drift:true,twin:true})
  s.inventory.push('moon')
  return new Game(s)
}
const axis=(x:number)=>({...empty,held:x<0?Key.left:Key.right,axis:x})
test('Distance-based analog steps align with the exact same heels on three different strides',()=>{
 for(const value of [.42,.67,1]){
   const g=demo(),p=g.p
   const sounds:number[]=[],distance:number[]=[]
   for(let i=0;i<164;i++){
     g.step(DT,axis(value))
     if(g.sounds.some(a=>a.name.startsWith('step.'))){
       sounds.push(heroFrame(p.pose,p.age,p.run))
       distance.push(p.x)
     }
     g.sounds.length=0
   }
   const walking=value<.6
   assert(sounds.length>3)
   for(let i=0;i<sounds.length;i++){
     assert.equal(sounds[i],(walking?96:22)+(i%2)*4)
     if(i>0)assert(Math.abs(distance[i]-distance[i-1]-(walking?23:30.2))<1.6)
   }
 }
})
test('Reversal and braking yield immediately to direct input',()=>{
 for(const sign of [-1,0])for(const [press,pose] of [[Key.jump,'jump'],[Key.attack,'cut'],[Key.parry,'guard'],[Key.dash,'dash']] as const){
   const g=demo()
   for(let i=0;i<36;i++)g.step(DT,axis(1))
   g.step(DT,sign?axis(sign):empty)
   assert.equal(g.p.pose,sign?'pivot':'stop')
   g.step(DT,{...empty,press,held:press})
   assert.equal(g.p.pose,pose)
 }
})
test('Only the recovered watch tells the ferry story. Its reply never touches the save or delays a jump',()=>{
 for(const hasWatch of [false,true])for(const safe of [false,true]){
   const g=demo(safe),p=g.p,heard:string[]=[],frames=new Set<number>()
   if(!hasWatch)g.s.inventory.pop()
   const flags=JSON.stringify(g.s.flags)
   for(let i=0;i<1800;i++){
     g.step(DT)
     if(p.pose==='listen')frames.add(heroFrame(p.pose,p.age,p.run))
     for(const sound of g.sounds)if(/knock/i.test(sound.name))heard.push(sound.name)
     g.sounds.length=0
   }
   assert.equal(JSON.stringify(g.s.flags),flags)
   assert.deepEqual(heard,hasWatch?[safe?'pairKnock':'knock']:[])
   assert.equal(frames.size,hasWatch?8:0)
 }
 const g=demo()
 for(let i=0;i<959;i++)g.step(DT)
 assert.equal(g.p.pose,'listen')
 g.step(DT,{...empty,press:Key.jump,held:Key.jump})
 assert.equal(g.p.pose,'jump')
 assert(g.p.vy<0)
})

import {hurtHero} from '../src/combat.ts'
test('Only gravity continues after an aerial defeat. Kneel exactly on the platform, record the defeat just once',()=>{
 for(const y of [222,152]){
   const g=demo(),p=g.p
   p.inv=0;p.y=y;p.hp=1
   if(y<222){p.grounded=false;p.floor=null}
   const writes:number[]=[]
   g.onSave=s=>{writes.push(s.deaths);return true}
   assert(hurtHero(g,20,180,y,'pit'))
   const cels=new Set<number>()
   for(let i=0;i<191;i++){
     g.step(DT)
     cels.add(heroFrame(p.pose,p.age,0))
   }
   assert(cels.has(121)&&cels.has(124)&&cels.has(125)&&cels.has(126)&&cels.has(127))
   assert.equal(p.y,222)
   assert.deepEqual(writes,[1])
   assert.equal(g.s.deaths,1)
   assert.deepEqual(g.commands,[{type:'death'}])
   assert.equal(g.s.seconds,0)
 }
})
