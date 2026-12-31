import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh,defaults} from '../src/save.ts'
import {atk,prepareItem,weapons} from '../src/catalog.ts'
import {BrassHall} from '../src/brasshall.ts'
import {firstHand,handEdges,bout} from '../src/bout.ts'
import {heroCel,heroFrame,scarfAnchors} from '../src/cels.ts'
import {strikeStart} from '../src/timing.ts'
import {meleePower} from '../src/combat.ts'
import {Key as K,empty} from '../src/controls.ts'
import {DT} from '../src/math.ts'
import {forms} from '../src/forms.ts'
import type {Weapon} from '../src/model.ts'
const press=(buttons:number)=>({...empty,held:buttons,press:buttons})
const keys=Object.keys(firstHand) as (keyof typeof firstHand)[]
test('All sixty sword keys are visible and their registration points lie in bounds',()=>{
  const found=new Set<number>()
  for(const w of keys){
    const start=firstHand[w]
    for(let i=0;i<6;i++){
      const id=i+start
      const [,,width,h,ox,oy,scale]=bout['hero'+id]
      assert.equal(scale,3)
      const [x,y,tx,ty]=handEdges[id],s=scarfAnchors[id]
      for(const [u,v] of [[x,y],[tx,ty],[s[0],-s[1]]]){
        assert(u*scale+ox>=-1&&u*scale+ox<=width+1,w+' '+id+' x')
        assert(v*scale+oy>=-1&&v*scale+oy<=h+1,w+' '+id+' y')
      }
      assert(Math.hypot(x-tx,y-ty)>6)
    }
    for(const pose of ['cut','rise','finish','upper','counter','guard','ready']){
      for(let i=0;i<120;i++){
        for(const skill of [undefined,w] as const){
          const n=heroFrame(pose,i/120,0,w,false,skill)
          if(n<168)continue
          assert(n>=start&&n<start+6,w+' '+n)
          found.add(n)
        }
      }
    }
  }
  assert.equal(found.size,Object.keys(bout).length)
})
test('Form accents match the sound and damage tick and are readable at the slowest target cadence',()=>{
  for(const [w,name,expected] of [['needle','slash',[176,178,177]],['snips','snip',[219,219]],['baton','unsew',[197]]] as const){
    const h=new BrassHall(fresh(),defaults(),w)
    h.again()
    const g=h.g,p=g.p
    g.mobs=[];h.shots=999
    const result:number[]=[],visible=new Set<number>()
    let live=false
    for(let i=0;i<68;i++){
      g.sounds.length=0
      h.step(i?empty:press(K.skill))
      const n=heroCel(p,w)
      if(i%4===0)visible.add(n)
      if(p.swing){
        assert.equal(p.swing.fired,p.age>=strikeStart(p.pose))
        if(live&&g.sounds.some(s=>s.name===name))result.push(n)
        if(p.swing.fired)live=true
      }else if(w==='snips'&&g.sounds.some(s=>s.name===name)){
        assert(i*DT<forms[w].duration+.03)
        result.push(n)
      }
    }
    assert.deepEqual(result,expected,w)
    for(const n of expected)assert(visible.has(n),w+' '+n)
  }
})
test('An equipped second blade waits for the following stroke, even after a menu change',()=>{
  for(const w of Object.keys(weapons) as Weapon[]){
    const s=fresh(),other=w==='dirge'?'sabre':'dirge'
    s.flags.opened=true;s.weapon=w;s.inventory.push(w,other)
    prepareItem(s,other)
    const g=new Game(s),p=g.p
    g.enter('breakwater',166,222);g.mobs=[]
    g.step(DT,press(K.attack))
    const a=p.swing!
    assert.equal(a.weapon,w)
    s.weapon=other
    let ticks=0
    for(;p.swing===a&&ticks<100;ticks++){
      assert.equal(meleePower(g,a),atk(s,w))
      assert.equal(heroCel(p,s.weapon),heroFrame(p.pose,p.age,p.run,w))
      g.step(DT,empty)
    }
    assert(ticks<100)
    g.step(DT,press(K.attack))
    assert.equal(p.swing?.weapon,other)
    assert.equal(p.swing?.kind,'rise')
  }
})
