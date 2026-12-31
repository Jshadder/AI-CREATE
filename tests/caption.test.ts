import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {balanced,clearance} from '../src/caption.ts'
import {box} from '../src/math.ts'
import {danger,fireShot} from '../src/combat.ts'
import type {Ctx} from '../src/draw.ts'

test('short annotations avoid orphan glyphs, broken quotes and lost words',()=>{
  const ctx={measureText:(s:string)=>({width:s.length})} as Ctx
  for(const t of ['已经找到第二本。还有一册藏在楼上。','在「装备与能力」的奏术栏切换招式。','格返扑击。在「奏术」栏装备。','昨天在码头。\n小心那条船。']){
    const lines=balanced(ctx,t,1,12)
    assert.equal(lines.join(''),t.replaceAll('\n',''))
    assert.ok(lines.every(line=>line.length>=4&&!/^[，。；」]/.test(line)&&!line.endsWith('「')))
  }
})
test('reward overlays yield to an attack in progress, incoming shot, ally or the hero',()=>{
  const g=new Game(fresh())
  const r=box(270,47,196,44)
  assert.equal(clearance(g,r),1)
  const m=g.mobs[0]
  m.x=304;m.y=81;m.state='idle'
  assert.equal(clearance(g,r),.5)
  m.state='wind';assert.ok(clearance(g,r)<.24)
  m.dead=true;assert.equal(clearance(g,r),1)
  const q=fireShot(g,245,60,333,60,288,4,'cannon',false,'#ffaa87')
  assert.ok(clearance(g,r)<.24)
  q.fromHero=true;assert.equal(clearance(g,r),1)
  const z=danger(g,300,60,20,15,5,'shock','jelly',.8,.1,'#fff')
  assert.equal(clearance(g,r),1)
  z.age=.71;assert.ok(clearance(g,r)<.24)
  z.player=true;assert.equal(clearance(g,r),1)
  g.p.x=309;g.p.y=113
  assert.ok(clearance(g,r)<.3)
})
