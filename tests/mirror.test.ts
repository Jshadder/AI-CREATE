import {test} from 'node:test'
import assert from 'node:assert/strict'
import {monsters,isBoss} from '../src/catalog.ts'
import {defaults,fresh} from '../src/save.ts'
import {Key,empty} from '../src/controls.ts'
import {differentPhases,patterns} from '../src/boss.ts'
import {moveTitles,Rehearsal} from '../src/rehearsal.ts'
import type {Choice} from '../src/rehearsal.ts'
import type {Species} from '../src/model.ts'
import {DT} from '../src/math.ts'

const choices:Choice[]=[]
for(const kind of Object.keys(monsters) as Species[]){
  moveTitles(kind).forEach((_,move)=>{
    choices.push({kind,move,late:false})
    if(isBoss(kind)&&differentPhases(kind,move))choices.push({kind,move,late:true})
  })
}
const press=(bits:number)=>({...empty,held:bits,press:bits})

test('The mirror ensemble plays one complete, authentic turn in every available phase',()=>{
  assert.equal(choices.filter(q=>!q.late).length,74)
  const opt=defaults()
  opt.particles=0
  const s=fresh()
  s.seed=1337
  const check=JSON.stringify(s)
  for(const choice of choices){
    const {kind,move,late}=choice,id=kind+move+(late?'+':'')
    const r=new Rehearsal(s,opt,choice),g=r.g,m=r.enemy
    assert.equal(m.state,'wind',id)
    assert.equal(m.act,move,id)
    if(late)assert(m.phase>1,id)
    if(isBoss(kind))assert.equal(m.glow,patterns[kind][move].red?2:1)
    let writes=0
    g.onSave=()=>{writes++;return true}
    let guard=980
    while(!r.result&&--guard)r.step()
    assert(r.result,id)
    assert.equal(g.commands.length,0,id)
    assert.equal(writes,0)
    assert(!g.zones.some(q=>!q.player&&!q.triggered&&q.age<q.delay+q.life),id)
    assert(!g.shots.some(q=>!q.fromHero&&q.life>q.age),id)
    assert(r.launched,id)
    assert.equal(g.partner,null)
    assert.equal(g.travel,null)
    assert.equal(r.streak,0,'no credit for idle')
    assert.equal(JSON.stringify(s),check)
  }
})

test('The timing advice comes from the parry and contact windows, never a guessed countdown',()=>{
  function attempt(at:number,k:Species='warden',move=0){
    const r=new Rehearsal(fresh(),defaults(),{kind:k,move,late:false})
    let guard=1130,used=false
    while(--guard&&!r.result){
      if(!used&&r.elapsed>=at){r.step(press(Key.parry));used=true}
      else r.step()
    }
    assert(r.result)
    return r
  }
  const caught=attempt(.55)
  assert.equal(caught.result?.kind,'parry')
  assert.equal(caught.streak,1)
  assert.equal(caught.g.s.parries,1)
  assert.match(attempt(.23).result!.line,/收早/)
  assert.match(attempt(.71).result!.line,/按晚/)
  assert.match(attempt(.72,'warden',1).result!.line,/红招/)
  for(let i=0;i<2/DT;i++)caught.step()
  assert.equal(caught.round,2)
  assert.equal(caught.g.s.parries,0)
  assert.equal(caught.streak,1)
  caught.step(press(Key.map));caught.step(press(Key.heal))
  assert(caught.slow)
  assert.equal(caught.round,3)
})

test('Mirror practice borrows equipment without borrowing identity, consumables or rewards',()=>{
  const s=fresh(2,'abyss',2)
  s.level=23;s.flags.wing=s.flags.trace=s.flags.carp=true
  s.parries=7;s.seconds=189;s.inventory.push('coral','moon')
  s.weapon='coral';s.rank.coral=2;s.charms=['moon']
  s.savedVials=0;s.savedHP=1;s.seed=1544;s.reserve=['fork','tide']
  const check=JSON.stringify(s)
  for(const kind of ['crab','warden','twin','chilong'] as const){
    const r=new Rehearsal(s,defaults(),{kind,move:0,late:true})
    assert.equal(r.g.s.weapon,'coral')
    assert.equal(r.g.s.rank.coral,2)
    assert.equal(r.g.s.mode,'abyss')
    assert.equal(r.g.s.plus,2)
    assert(r.g.p.hp>1)
    assert.equal(Boolean(r.g.room.pools?.length),kind==='chilong')
    for(let i=0;i<1470;i++)r.step(i===17?press(Key.swap):i%73===0?press(Key.art):press(Key.attack))
    assert(r.round>=3)
    assert(!r.g.victory)
    assert.equal(JSON.stringify(s),check)
  }
})

import {fireShot,danger,simulateShots,hurtHero} from '../src/combat.ts'
import {Game} from '../src/game.ts'
import {counsel} from '../src/coach.ts'

test('Projectiles and traps remember the move at release through a later move and through a rematch',()=>{
  for(const projectile of [false,true]){
    const s=fresh();s.flags.opened=true
    const g=new Game(s)
    g.enter('mirror',163,222)
    g.beginBoss()
    const m=g.boss!
    m.act=projectile?1:3;m.phase=2;m.cycle=projectile?4:2
    const atRelease={kind:m.kind,move:m.act,phase:m.phase,cycle:m.cycle}
    const p=g.p
    p.inv=0;p.hp=1
    if(projectile)fireShot(g,p.x,p.y-17,p.x+1,p.y,54,23,'knife',false,'#ffc887',{owner:m.id})
    else danger(g,p.x-18,p.y-35,55,45,26,'shade',m.id,0,.15,'#ffc886',true)
    m.act=0;m.cycle++
    simulateShots(g,DT)
    assert(g.dead>0)
    assert.deepEqual(g.lastStrike,atRelease)
    const r=new Rehearsal(s,g.settings,{kind:'twin',move:atRelease.move,late:true,origin:atRelease})
    assert.equal(r.enemy.act,atRelease.move)
    assert.equal(r.enemy.phase,atRelease.phase)
    assert.equal(r.enemy.cycle,atRelease.cycle)
    assert.equal(typeof counsel(atRelease),'string')
    g.enter('mirror',183,222)
    assert.equal(g.lastStrike,undefined)
    g.lastStrike=atRelease
    g.p.inv=0
    hurtHero(g,11,0,0,'pit',false,undefined,true)
    assert.equal(g.lastStrike,undefined)
  }
})
test('Every castle encounter has a localized correction, with room for at most three lines',()=>{
  for(const {kind,move,late} of choices){
    const tip=counsel({kind,move,phase:late?2:1,cycle:1})
    assert(tip.length>9&&tip.length<64,kind+move+' '+tip)
  }
})
