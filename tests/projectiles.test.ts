import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {DT} from '../src/math.ts'
import {fireShot,doSwing,simulateShots} from '../src/combat.ts'
import {squallStep} from '../src/weave.ts'
import {glyph,halfIndex,breakable} from '../src/splinters.ts'
import {missiles} from '../src/shotFrames.ts'
import {layeredEffects} from '../src/acoustics.ts'
import type {Attack} from '../src/model.ts'

const sword=():Attack=>({kind:'cut',dir:1,t:.06,duration:.21,serial:1,accent:false,hits:new Set(),fired:true,ground:true})
function field(){
  const s=fresh();s.flags.opened=true
  const g=new Game(s)
  g.enter('breakwater',174,222)
  g.p.face=1;g.p.inv=0;g.clearEffects()
  return g
}
const shot=(g:Game,k:string,offset=20)=>fireShot(g,g.p.x+offset,g.p.y-22,g.p.x-16,g.p.y-22,165,17,k,false,'#d7b7ff')

test('The two rear notches mark exactly the projectiles a single sword stroke destroys',()=>{
  for(const kind of [...Object.keys(missiles),'ice','wave','meteor','ribbon']){
    const g=field(),q=shot(g,kind)
    const can=kind==='page'||kind==='seed'||kind==='chord'
    assert.equal(breakable(q),can,kind)
    const keep=shot(g,kind),frozen=shot(g,kind)
    keep.fromHero=true;frozen.delay=.15
    assert.equal(breakable(keep),false)
    const a=sword();doSwing(g,a);doSwing(g,a)
    assert.equal(q.life===0,can,kind)
    assert(keep.life>0&&frozen.life>0)
    const bits=g.fx.filter(f=>f.kind==='half')
    if(!can){assert.equal(bits.length,0);continue}
    assert.equal(bits.length,2)
    assert.equal(halfIndex(bits[0].variant),kind)
    assert.equal(halfIndex(bits[1].variant),kind)
    assert.equal(bits[0].variant+1,bits[1].variant)
    assert(g.fx.some(f=>f.kind===(kind==='seed'?'petal':kind==='page'?'scrap':'note')))
    assert.equal(g.sounds.filter(f=>f.name==='break.'+kind).length,1)
    assert(layeredEffects.includes('break.'+kind))
    for(let i=0;i<120;i++)g.updateFx(DT)
    assert.equal(g.fx.length,0)
  }
})

test('A true parry preserves the bosses’ projectile silhouette, turns it around and cannot cut it a second time',()=>{
  for(const kind of ['anchor','knife','page','seed','chord','coal','hand']){
    const g=field(),q=shot(g,kind,15)
    if(kind==='chord')q.origin={kind:'siren',move:1,phase:2,cycle:2}
    const id=glyph(q)
    if(kind==='chord')assert.equal(id,'conch')
    const hp=g.p.hp
    g.p.parry=.11
    simulateShots(g,DT)
    assert(q.fromHero&&q.vx>0)
    assert.equal(q.kind,'reflect')
    assert.equal(q.reflected,kind)
    assert.equal(glyph(q),id)
    assert.equal(g.p.hp,hp)
    assert.equal(g.s.parries,1)
    doSwing(g,sword())
    assert(q.life>0)
  }
})

test('Wind shield, delayed shots and low detail preserve the combat rules',()=>{
  for(const light of [true,false]){
    const g=field()
    g.settings.light=light
    const hook=shot(g,'anchor'),leaf=shot(g,'seed'),page=shot(g,'page')
    page.delay=.21
    g.windShield=.9;squallStep(g,DT)
    assert(hook.life>0&&page.life>0)
    assert.equal(leaf.life,0)
    assert.equal(g.fx.filter(f=>f.kind==='half').length,light?0:2)
    g.settings.particles=0;g.clearEffects()
    page.delay=0;doSwing(g,sword())
    assert.equal(page.life,0);assert.equal(g.fx.length,0)
  }
})

import {cast} from '../src/combat.ts'
import {ariaSprite,badges} from '../src/aria.ts'
import {scholia} from '../src/scholia.ts'
import {company} from '../src/company.ts'
import {arts,cost} from '../src/catalog.ts'
import type {Art} from '../src/model.ts'
test('Ten distinct spell emblems follow the player, without borrowing enemy return effects or RNG',()=>{
  const seen=new Set<number>()
  for(const key of Object.keys(arts) as Art[]){
    const g=field()
    g.s.art=key
    const mp=g.p.mp,seed=g.s.seed
    cast(g)
    const f=g.fx.find(p=>p.kind==='seal')!
    seen.add(f.variant)
    assert.equal(f.variant,badges[key])
    assert.ok(company['sigil'+f.variant]||scholia['sigil'+f.variant])
    assert.ok(f.under)
    assert.ok(layeredEffects.includes('cast'+key))
    assert.equal(g.p.mp,mp-cost(g.s))
    assert.equal(g.p.spellCD,arts[key].cd)
    assert.equal(g.s.seed,seed)
    for(const q of g.shots){
      assert.ok(company['aria'+ariaSprite(q)],key)
      assert.equal(ariaSprite({...q,fromHero:false}),-1)
      assert.equal(ariaSprite({...q,reflected:q.kind}),-1)
    }
  }
  assert.equal(seen.size,10)
})
