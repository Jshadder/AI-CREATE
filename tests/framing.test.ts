import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {DT,H,W} from '../src/math.ts'
import {Key as K,empty} from '../src/controls.ts'
import {fresh} from '../src/save.ts'

function stage(id='atrium',x=66,y=222){
  const s=fresh();s.flags.opened=true
  const g=new Game(s)
  g.enter(id,x,y);g.mobs=[];g.commands=[]
  return g
}

test('Full leaps and clipped hops on a single shelf keep the horizon still',()=>{
  for(const hold of [1,15,31,65,98]){
    const g=stage('atrium',72,492)
    const origin=g.camera.y
    for(let i=0;i<178;i++){
      g.step(DT,{held:i<hold?K.jump:0,press:i?0:K.jump,release:i===hold?K.jump:0,axis:0})
      if(!i)assert(g.p.vy<0)
      assert(Math.abs(g.camera.y-origin)<.16,'moved by '+(g.camera.y-origin)+' while holding '+hold)
    }
    assert(g.p.grounded&&g.p.y===492)
  }
})

test('Atrium drop shows the next platform early without swinging past the landing',()=>{
  const g=stage(),c=g.camera
  assert(g.p.grounded&&g.p.floor?.oneWay)
  let visible=0,land=-1
  for(let i=0;i<158;i++){
    g.step(DT,i===0?{...empty,held:K.down|K.jump,press:K.down|K.jump}:empty)
    assert(c.y<=305)
    if(!g.p.grounded&&492-c.y<=H-14)visible+=DT
    if(g.p.grounded&&land<0)land=i
    assert(Math.abs(c.y-c.oldY)<4.7)
  }
  assert(land>0&&visible>=.219,'only '+visible+' seconds to read landing')
  assert.equal(g.p.y,492)
  assert(Math.abs(c.y-302)<.1)
})

test('The view anticipates a staircase crest and stays inside the room when looking',()=>{
  const g=stage('atrium',333,301),p=g.p,c=g.camera
  for(let i=0;i<128;i++){
    g.step(DT,{...empty,held:K.jump,press:i?0:K.jump,axis:i>22?.72:0})
    if(p.grounded)break
  }
  assert.equal(p.y,222)
  assert(c.y-32<50,'staircase lag '+(c.y-32))
  for(let i=0;i<129;i++)c.update(p,g.room,DT,-1,g.list)
  assert(c.y>=0&&c.y<10)
  assert.equal(H+c.y-p.y,56)
  for(let i=0;i<129;i++)c.update(p,g.room,DT,1,g.list)
  assert(c.y>92&&c.y<99)
})

test('Swimming keeps both directions readable and a cut resets both tracking axes',()=>{
  const g=stage('atrium',64,417),p=g.p,c=g.camera
  p.grounded=false;p.vy=153;p.swim=true
  for(let i=0;i<74;i++){
    p.y+=p.vy*DT
    c.update(p,g.room,DT,0)
  }
  assert(H-(p.y-c.y)>125)
  p.vy=-153
  for(let i=0;i<74;i++){
    p.y+=p.vy*DT
    c.update(p,g.room,DT,0)
  }
  assert(p.y-c.y>149)
  g.enter('breakwater',942,222,-1)
  assert.equal(c.y,0);assert.equal(c.x,g.room.w-W)
  assert.equal(c.x,c.oldX);assert.equal(c.y,c.oldY)
  assert.equal(c.float,0)
})

test('Abrupt dash reversals retain the hero and do not snap the opposite side into view',()=>{
  const g=stage('masts',431,222),p=g.p,c=g.camera
  for(let i=0;i<510;i++){
    p.face=i%60<30?1:-1
    p.vx=474*p.face;p.x+=p.vx*DT
    c.update(p,g.room,DT,0)
    assert(c.x>=0&&c.x<=g.room.w-W)
    assert(Math.abs(c.x-c.oldX)<5)
    assert(p.x-c.x>=142&&p.x-c.x<=W-142)
  }
})
