import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {Key as K,empty,Input,defaultControls} from '../src/controls.ts'
import {DT} from '../src/math.ts'
import {LOW} from '../src/physics.ts'
import {hurtHero} from '../src/combat.ts'

function game(){
 const s=fresh()
 s.flags={opened:true,drift:true,plunge:true}
 const g=new Game(s)
 g.settings.auto=false
 g.enter('breakwater',159,222)
 g.mobs=[]
 for(let i=0;i<45;i++)g.step(DT)
 g.p.inv=0
 return g
}
const btn=(n:number)=>({...empty,press:n,held:n,axis:Number(!!(n&K.right))-Number(!!(n&K.left))})
const skip=(g:Game,n:number)=>{while(n-->0)g.step(DT)}
test('A flick for the next stroke lasts through recovery, never into a third strike',()=>{
 for(const d of [K.up,K.down]){
   const g=game()
   g.step(DT,btn(K.attack))
   skip(g,19)
   g.step(DT,btn(K.attack|d|K.left))
   skip(g,14)
   assert.equal(g.p.swing?.kind,d===K.up?'upper':'low')
   assert.equal(g.p.swing?.dir,-1)
   if(d===K.down)assert.equal(g.p.h,LOW)
   skip(g,60)
   g.step(DT,btn(K.attack|K.right))
   assert.equal(g.p.swing?.kind,'cut')
   assert.equal(g.p.swing?.dir,1)
 }
})
test('A new held direction can redirect a buffered stroke, a stale down tap cannot spend a plunge after takeoff',()=>{
 const g=game()
 g.step(DT,btn(K.attack));skip(g,16)
 g.step(DT,btn(K.attack|K.up|K.left))
 for(let j=0;j<16;j++)g.step(DT,{...btn(K.right|K.down),press:0})
 assert.equal(g.p.swing?.dir,1)
 assert.equal(g.p.swing?.kind,'low')
 skip(g,65)
 g.step(DT,btn(K.attack));skip(g,15)
 g.step(DT,btn(K.attack|K.down))
 g.step(DT,btn(K.jump))
 skip(g,15)
 assert.ok(!g.p.grounded)
 assert.ok(g.p.swing)
 assert.notEqual(g.p.swing.kind,'dive')
 assert.equal(g.p.dive,0)
})
test('Short facing changes survive recoil, hit stop and travel without steering movement or the camera',()=>{
 for(const action of [K.attack,K.dash,K.parry]){
   const g=game()
   assert.ok(hurtHero(g,2,g.p.x-47,g.p.y-22,'test'))
   g.step(DT,btn(K.left|K.up|action));skip(g,31)
   assert.equal(g.p.face,-1)
   assert.equal(g.p.aimY,0)
   assert.equal(g.p.idleLook,0)
   if(action===K.dash)assert.equal(g.p.dashFace,-1)
   if(action===K.attack)assert.equal(g.p.swing?.kind,'upper')
   if(action===K.parry)assert.ok(g.p.parry>0)
 }
 const a=game()
 a.cross('masts',22,222,1)
 a.step(DT,btn(K.up|K.attack))
 skip(a,20)
 assert.equal(a.room.id,'masts')
 assert.equal(a.p.swing?.kind,'upper')
})
test('A newer defensive tap in the same freeze wins with its own facing',()=>{
 const g=game()
 g.freeze(.07)
 g.step(DT,btn(K.parry|K.left));g.step(DT,empty)
 g.step(DT,btn(K.dash|K.right));skip(g,11)
 assert.ok(g.p.dash>0&&g.p.dashFace>0)
 assert.equal(g.p.parry,0)
})
test('Key, touch and controller presses released within one update leave no stuck movement',()=>{
 // Exercise the real collector without browser listeners.
 const i=Object.assign(Object.create(Input.prototype),{prefs:defaultControls(),held:0,keyBits:0,touchBits:0,padBits:0,axis:0,edges:0,ends:0}) as Input
 for(const field of ['touchBits','padBits','keyBits'] as const){
   const g=game()
   i[field]=K.left|K.up;i.collect()
   i[field]|=K.attack;i.collect()
   i[field]=0;i.collect()
   const f=i.frame()
   assert.equal(f.axis,0);assert.equal(f.held,0)
   g.step(DT,f)
   assert.equal(g.p.swing?.kind,'upper')
   assert.equal(g.p.face,-1)
   skip(g,52)
   g.step(DT,btn(K.attack))
   assert.equal(g.p.swing?.kind,'cut')
 }
})
