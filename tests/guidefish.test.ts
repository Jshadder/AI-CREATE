import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {DT} from '../src/math.ts'
import {Key,empty} from '../src/controls.ts'
import {fireShot,simulateShots} from '../src/combat.ts'
import {pilotStep} from '../src/lanternfish.ts'
import {fresh} from '../src/save.ts'

function start(id:string,x:number,y=222){
  const s=fresh()
  s.flags.opened=true
  s.inventory.push('familiar')
  s.charms=['familiar']
  const g=new Game(s)
  g.enter(id,x,y,-1)
  g.mobs=[]
  return g
}
test('Pilot reports every intact sword wall twice, then waits for the player',()=>{
  for(const [room,x,y] of [['ballastCache',438,222],['wardrobe',257,222],['cabinet',279,222],['folios',801,222]] as const){
    const g=start(room,x,y)
    const wall=g.list.find(a=>a.active&&a.breakable==='blade')!
    const taps:number[]=[]
    for(let i=0;i<360;i++){
      g.step(DT,empty)
      if(g.sounds.some(q=>q.name==='knock'))taps.push(i)
      g.sounds.length=0
    }
    assert.equal(g.pilot!.knocked,wall.id,room)
    assert.equal(taps.length,2,room)
    assert.ok(taps[1]-taps[0]>=26)
    assert(!g.s.flags[wall.key!])
    assert.equal(wall.active,true)
    g.p.x=x>wall.x?wall.x+wall.w+21:wall.x-21
    g.p.face=x>wall.x?-1:1
    for(let i=0;i<18;i++)g.step(DT,{...empty,press:i?0:Key.attack,held:Key.attack})
    assert.equal(g.s.flags[wall.key!],true,room)
    g.s.charms=[]
    g.step(DT,empty)
    assert.equal(g.pilot,null)
  }
})
test('A homing shot cannot play chimes, pull switches, break lamps or reveal shortcuts',()=>{
  for(const id of ['ballastCache','east']){
    const g=start(id,437)
    const flags={...g.s.flags}
    for(const o of g.room.objects){
      if(o.kind==='lamp'||o.kind==='lever'||o.kind==='bell')fireShot(g,o.x,o.y-10,o.x+3,o.y,184,16,'fish',true,'#def',{owner:'pilot'})
    }
    fireShot(g,362,180,300,180,184,16,'fish',true,'#def',{owner:'pilot'})
    simulateShots(g,DT)
    assert.deepEqual(g.s.flags,flags)
    assert.deepEqual(g.pulses,{})
    assert.equal(g.broken.size,0)
  }
})
test('Pilot aims around sleeping bosses, never through stone, and fires from its mouth after a visible windup',()=>{
  const g=start('ballastCache',415)
  g.settings.hint=false
  const other=new Game()
  other.enter('masts',400,222)
  const m=other.mobs[0]
  m.y=202;m.x=315
  g.mobs=[m]
  for(let i=0;i<178;i++)pilotStep(g,DT)
  assert.equal(g.info.time,0)
  assert.equal(g.shots.length,0)
  m.boss=true;m.state='sleep';m.x=397
  for(let i=0;i<120;i++)pilotStep(g,DT)
  assert.equal(g.shots.length,0)
  m.boss=false
  for(let i=0;i<16;i++)pilotStep(g,DT)
  assert.equal(g.shots.length,0)
  assert.ok(g.pilot!.wind>.1)
  pilotStep(g,DT)
  assert.equal(g.shots.length,1)
  const q=g.shots[0],f=g.pilot!
  assert.equal(q.owner,'pilot')
  assert.ok(Math.abs(q.y-f.y)<11&&Math.abs(q.x-f.x)<13)
  assert.equal(g.p.echoCD,1.42)
  g.enter('docks',123,222)
  assert.equal(g.pilot,null)
})
