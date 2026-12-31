import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {Key,empty} from '../src/controls.ts'
import {heroCel,heroFrame,bladePoints,scarfAnchors} from '../src/cels.ts'
import {strides} from '../src/stride.ts'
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
     assert.equal(sounds[i],walking?96+(i%2)*4:228+(i%2)*6)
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

test('The rising heel and braced shoulder lead each stride through twelve drawings without changing ground speed',()=>{
 const runs:number[][]=[]
 for(const weapon of ['fork','dirge'] as const){
   const g=demo(),p=g.p,poses=new Set<number>(),x:number[]=[]
   g.s.weapon=weapon
   const first=weapon==='dirge'?240:228
   for(let i=0;i<132;i++){
     g.step(DT,axis(.87))
     if(p.pose!=='run')continue
     const n=heroCel(p,weapon)
     x.push(p.x)
     poses.add(n)
     if(g.sounds.some(v=>v.name.startsWith('step.')))assert([first,first+6].includes(n))
     g.sounds.length=0
   }
   runs.push(x)
   assert.equal(poses.size,12)
   assert.equal(Math.min(...poses),first)
   assert.equal(Math.max(...poses),first+11)
 }
 assert.deepEqual(runs[0],runs[1])
})

test('Guard, steel, hem and ribbon registrations stay on the new actor sheets',()=>{
  for(const [id,[,,w,h,x,y,m]] of Object.entries(strides)){
    const n=Number(id.substring(4)),a=scarfAnchors[n]
    assert.equal(m,3)
    const edge=bladePoints[n]
    for(const [u,v] of [[edge[0],edge[1]],[edge[2],edge[3]],[a[0],-a[1]]]){
      assert(u*m+x>=-1&&u*m+x<=w+1,id+' x')
      assert(v*m+y>=-1&&v*m+y<=h+1,id+' y')
    }
    if(n<252){
      assert(edge[2]<edge[0]-9,id+' trailing steel')
      assert.equal(edge[3]<edge[1],n>=240,id+' shoulder or hip')
      if(!((n-228)%6))assert.equal(h,y,id+' anchored heel')
    }
  }
})

test('Swapping an equipped blade cannot redraw a departing dash afterimage',()=>{
  const g=demo(),p=g.p
  g.s.weapon='dirge'
  g.s.inventory.push('dirge')
  for(let i=0;i<7;i++)g.step(DT,axis(1))
  g.step(DT,{...axis(1),held:Key.dash|Key.right,press:Key.dash})
  for(let i=0;i<10;i++)g.step(DT,axis(1))
  const past=g.trail.map(q=>q.cel)
  assert.ok(past.some(n=>n===261))
  g.s.weapon='fork'
  assert.equal(p.pose,'dash')
  assert.equal(heroCel(p,g.s.weapon),78)
  assert.deepEqual(g.trail.map(q=>q.cel),past)
})
