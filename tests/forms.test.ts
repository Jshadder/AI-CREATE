import test from 'node:test'
import assert from 'node:assert/strict'
import {BrassHall,sampleAt} from '../src/brasshall.ts'
import {forms} from '../src/forms.ts'
import {weapons,mpMax} from '../src/catalog.ts'
import {DT} from '../src/math.ts'
import {fresh,defaults} from '../src/save.ts'
import {Game} from '../src/game.ts'
import {fireShot,simulateShots,hurtHero,doSwing} from '../src/combat.ts'
import {defaultControls,bindings,samplePad,Key,empty,rebind,type Frame} from '../src/controls.ts'
import type {Weapon} from '../src/model.ts'

const frame=(held=0,axis=0):Frame=>({held,press:held,release:0,axis})
function testArena(k:Weapon){
  const s=fresh()
  s.flags.opened=true;s.weapon=k
  const h=new BrassHall(s,defaults(),k)
  h.again()
  h.g.mobs.length=0
  return h.g
}
function run(g:Game,n=16,f=empty){
  for(let i=0;i<n;i++)g.step(DT,f)
}

test('Every blade has a real demonstration, an interrupted demonstration and a retry in a separate save',()=>{
  const s=fresh(),prefs=defaults()
  const list=Object.keys(weapons) as Weapon[]
  s.inventory.push(...list.slice(1))
  s.savedHP=29;s.savedMP=2;s.reserve=['glass']
  const before=JSON.stringify(s)
  for(const k of list){
    const h=new BrassHall(s,prefs,k)
    const g=h.g
    let max=0
    for(let i=0;i<320&&h.demo;i++){
      h.step()
      max=Math.max(max,g.shots.filter(x=>x.fromHero&&x.reflected).length)
      assert.equal(g.controller,null)
    }
    assert.equal(h.demo,false)
    assert.ok(g.mobs.every(m=>m.hitCount>0),k+' missed')
    if(k==='fork'){assert.equal(max,3);assert.equal(g.mobs[0].hitCount,3)}
    if(k==='sabre')assert.equal(g.mobs[0].armor,0)
    if(k==='tutor')assert.equal(g.s.parries,1)
    if(k==='coral')assert.equal(g.p.hp,83)
    if(k==='reed')assert.equal(g.mobs[1].hitCount,1)
    if(k==='glass')assert.equal(g.mobs[0].hitCount,2)
    assert.equal(h.best,0)
    h.step(frame(Key.map))
    for(let i=0;i<sampleAt[k]-6;i++)h.step()
    h.step(frame(Key.skill))
    for(let i=0;i<21;i++)h.step()
    assert.ok(h.used&&!h.demo,k+' takeover failed')
    h.step(frame(Key.heal))
    assert.ok(!h.used&&!h.demo)
    assert.equal(h.g.p.mp,mpMax(s))
    assert.equal(JSON.stringify(s),before)
  }
})

test('Forms pay once, only on release, and never repeat on a held button',()=>{
  for(const k of Object.keys(weapons) as Weapon[]){
    const g=testArena(k),p=g.p,price=forms[k].mp,mp=p.mp
    p.mp=price-1
    g.step(DT,frame(Key.skill))
    assert.equal(p.mp,price-1)
    assert.ok(!p.formCD&&!p.swing&&!p.parry,k)
    p.mp=mp
    g.step(DT,frame(Key.skill))
    if(k!=='tutor')assert.equal(p.mp,mp)
    run(g,20)
    assert.equal(p.mp,mp-price)
    assert.ok(p.formCD>0)
    run(g,30)
    g.step(DT,frame(Key.skill))
    assert.equal(p.mp,mp-price)
    run(g,168,{...empty,held:Key.skill})
    assert.equal(p.formCD,0)
    assert.ok(p.mp>mp-price&&!p.swing&&!p.parry,k)
  }
  const g=testArena('dirge')
  g.step(DT,frame(Key.skill))
  hurtHero(g,6,g.p.x+1,g.p.y,'stair',false,undefined,true)
  run(g,15)
  assert.equal(g.p.formCD,0)
  assert.equal(g.p.mp,mpMax(g.s))
})

test('Return blade has two hit passes and is caught by a moving player',()=>{
  const g=testArena('glass')
  g.step(DT,frame(Key.skill))
  run(g,32)
  assert.equal(g.shots.length,1)
  const q=g.shots[0]
  q.hit.add('first')
  g.p.y-=51
  for(let i=0;i<38;i++)simulateShots(g,DT)
  assert.ok(q.vx<0&&q.vy<0)
  assert.ok(!q.hit.has('first'))
  for(let i=0;i<80;i++)simulateShots(g,DT)
  assert.equal(g.shots.length,0)
})

test('Parry field excludes delayed and red attacks, and is capped at three targets',()=>{
  const g=testArena('fork'),p=g.p
  function add(x:number,parryable=true,delay=0){
    return fireShot(g,p.x+x,p.y-21,p.x,p.y,1,3,'orb',false,'#ffe789',{parryable,delay})
  }
  const none=[add(28,false),add(40,true,1),add(104),add(61)]
  const active=[add(-33),add(39),add(-57)]
  g.step(DT,frame(Key.skill));run(g,9)
  assert.ok(none.every(q=>!q.fromHero))
  assert.ok(active.every(q=>q.fromHero&&q.owner==='form'&&q.reflected==='orb'))
})

test('New sword effects cannot reach remote switches, and furnace embers stop at a pit',()=>{
  const g=testArena('dirge')
  g.list[0].w=g.p.x+38
  g.step(DT,frame(Key.skill));run(g,16)
  assert.equal(g.zones.filter(r=>r.kind==='kiln').length,1)
  const h=testArena('glass')
  const bell={kind:'bell' as const,x:h.p.x+110,y:h.p.y-20,id:'hit.bell',style:'silver'}
  h.room={...h.room,objects:[bell]}
  let struck=0
  h.ringBell=()=>{struck++}
  h.step(DT,frame(Key.skill));run(h,158)
  assert.equal(struck,0)
})

test('An upward flick latches through diagonals until neutral, including after remapping',()=>{
  const prefs=defaultControls()
  const raw={axes:[0,0,0,0],id:'wired',index:0,buttons:[]}
  const sample=(x:number,y:number,last=0)=>{
    raw.axes[2]=x;raw.axes[3]=y
    return samplePad(raw,bindings(prefs).pad,.21,last)
  }
  assert.equal(sample(0,-.9).bits,Key.skill)
  assert.equal(sample(.91,-.91).bits,0)
  assert.equal(sample(.78,-.88,Key.skill).bits,Key.skill)
  assert.equal(sample(-.99,.2,Key.skill).bits,Key.skill)
  assert.equal(sample(.03,-.28,Key.skill).bits,0)
  assert.equal(sample(.97,.15).bits,Key.swap)
  assert.equal(sample(.01,-.98,Key.swap).bits,Key.swap)
  assert.equal(sample(0,.9).bits,0)
  rebind(prefs,'skill','2',true)
  assert.equal(sample(.03,-.96).bits,Key.attack)
  assert.equal(sample(.03,-.96).raw,1<<29)
  assert.ok(bindings(prefs).pad[2]&Key.skill)
})

test('Scissors catch gold rings on either side without cutting red, friendly or unannounced shots',()=>{
  for(const d of [-1,1]){
    const g=testArena('snips'),p=g.p
    p.mp=10;p.face=d
    const throwOne=(friendly=false,parryable=true,delay=0)=>
      fireShot(g,p.x+32*d,p.y-16,p.x,p.y-16,0,9,'knife',friendly,'#fff1aa',{parryable,delay})
    const gold=[throwOne(),throwOne(),throwOne()]
    const red=throwOne(false,false),mine=throwOne(true),forthcoming=throwOne(false,true,.35)
    g.step(DT,frame(Key.attack))
    const a=p.swing!
    a.t=a.duration*.44
    doSwing(g,a)
    assert.ok(gold.every(r=>r.life<=0))
    assert.equal(p.mp,16)
    const late=throwOne()
    doSwing(g,a)
    assert.ok(!late.life&&p.mp===16)
    assert.ok([red,mine,forthcoming].every(r=>r.life>0))
  }
})
