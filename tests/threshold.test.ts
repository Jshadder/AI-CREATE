import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {DT,W} from '../src/math.ts'
import {Key as K,empty} from '../src/controls.ts'
import {fresh} from '../src/save.ts'
import {cover,doorPan} from '../src/passage.ts'
import {RUN} from '../src/physics.ts'

function stage(){
  const s=fresh();s.flags.opened=true;s.flags.drift=true
  const g=new Game(s)
  g.enter('breakwater',941,222);g.mobs=[];g.commands=[]
  g.exitCool=0
  return g
}
const dir=(axis=1,press=0)=>({axis,held:(axis>0?K.right:axis<0?K.left:0)|press,press,release:0})

test('Running and analog footsteps survive both halves of an actual right and left door',()=>{
  for(const axis of [1,-1,.48,-.48]){
    const g=stage(),p=g.p,walk=Math.abs(axis)<.6
    if(axis<0)g.enter('masts',22,222,-1)
    g.exitCool=0
    for(let tick=0;tick<66&&!g.travel;tick++)g.step(DT,dir(axis))
    const t=g.travel!
    assert(t)
    const initial=p.run
    let ticks=0
    while(g.travel&&ticks<25){
      g.step(DT,dir(axis));ticks++
      assert.equal(p.pose,walk?'walk':'run')
      const phase=(initial+ticks*DT*RUN*Math.abs(axis)/(walk?46:60.4))%1
      assert(Math.abs(p.run-phase)<.0001)
      if(t.done)assert.equal(p.x,axis>0?18:g.room.w-18)
    }
    assert.equal(ticks,17)
    assert.equal(g.room.id,axis>0?'masts':'breakwater')
    assert.equal(p.vx,RUN*axis)
    const x=p.x
    g.step(DT,dir(axis))
    assert(Math.abs(p.x-x-RUN*axis*DT)<.001)
    assert.equal(p.pose,walk?'walk':'run')
  }
})

test('Quick taps from the first to the last crossing tick are delivered exactly once',()=>{
  for(const press of [K.jump,K.dash,K.parry,K.attack,K.menu,K.map]){
    for(const at of [0,1,5,8,9,12,16]){
      const g=stage()
      g.cross('masts',18,222,1)
      for(let k=0;k<17;k++)g.step(DT,{...empty,press:k===at?press:0,held:k===at?press:0,release:k===at+1?press:0})
      assert(!g.travel)
      g.step(DT,{...empty,release:at===16?press:0})
      if(press===K.menu||press===K.map){
        assert.equal(g.commands[0]?.type,press===K.menu?'pause':'map')
        g.commands=[]
      }else{
        const pose=press===K.jump?'jump':press===K.dash?'dash':press===K.parry?'guard':'cut'
        assert.equal(g.p.pose,pose)
      }
      assert(g.fLast.press&press)
      g.step(DT,empty)
      assert.equal(g.fLast.press&press,0)
    }
  }
})

test('A dash or jump pressed on the final step out of the old room is still an action',()=>{
  for(const key of [K.dash,K.jump]){
    const g=stage(),p=g.p
    p.x=g.room.w-8.4;p.vx=RUN
    g.step(DT,dir(1,key))
    assert(g.travel)
    for(let k=0;k<19&&g.travel;k++)g.step(DT,dir())
    g.step(DT,dir())
    assert.equal(p.pose,key===K.dash?'dash':'jump')
  }
})

test('Hit stop and travel honor the last conflicting defense while retaining compatible presses',()=>{
  for(const stop of [false,true]){
    for(const [first,second] of [[K.dash,K.parry],[K.parry,K.dash],[K.hook,K.dash],[K.jump,K.attack]]){
      const g=stage(),p=g.p
      g.s.flags.thread=true
      if(stop)g.timeStop=.041
      else g.cross('masts',18,222,1)
      g.step(DT,dir(1,first))
      g.step(DT,dir(1,second))
      for(let i=0;i<25&&(g.travel||g.timeStop);i++)g.step(DT,empty)
      g.step(DT,empty)
      if(second===K.attack){
        assert(p.swing&&!p.grounded&&p.vy<0&&!p.swing.ground)
      }else{
        assert.equal(p.pose,second===K.dash?'dash':'guard')
        assert.equal(g.fLast.press&first,0)
      }
    }
  }
})

test('The left and right door cuts are opaque at 30, 60 and 120Hz and can be played motionless',()=>{
  for(const direction of [-1,1])for(const ticks of [17,19]){
    const g=stage()
    g.cross('masts',18,222,direction)
    const t=g.travel!
    t.duration=ticks*DT
    for(const hz of [30,60,120]){
      let maxCover=0
      for(let i=0;i<hz*t.duration;i++){
        t.t=i/hz
        t.done=t.t>=t.duration/2
        const v=doorPan(g)
        assert(Math.abs(v)<W*.04)
        assert(t.done?v*direction<=0:v*direction>=0)
        maxCover=Math.max(maxCover,cover(t.t/t.duration,true))
      }
      assert.equal(maxCover,1)
    }
    g.settings.shake=0
    assert.equal(doorPan(g),0)
  }
})
test('A warp confirmation is consumed and a late tap at the destination is still live',()=>{
  const g=stage()
  g.s.flags['rest.lantern']=true
  assert(g.warp('lantern'))
  g.step(DT,dir(0,K.jump|K.ok))
  while(g.travel)g.step(DT,empty)
  g.step(DT,empty)
  assert(g.p.grounded)
  g.cross('breakwater',146,222,1,'lift')
  let sent=false
  while(g.travel){
    const near=g.travel.t>g.travel.duration-.09
    g.step(DT,dir(0,near&&!sent?K.jump:0))
    if(near)sent=true
  }
  g.step(DT,empty)
  assert(g.p.vy<0)
})
