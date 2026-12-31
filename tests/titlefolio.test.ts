import test from 'node:test'
import assert from 'node:assert/strict'
import {furthestPlate,titleTaps} from '../src/titlefolio.ts'
import {fresh,ngPlus} from '../src/save.ts'

test('the title only anticipates scenes already lived through on this journey',()=>{
  const s=fresh()
  assert.equal(furthestPlate(),0)
  Object.assign(s.flags,{warden:true,sawBoat:true})
  assert.equal(furthestPlate(s),0)
  s.flags.parted=true
  assert.equal(furthestPlate(s),1)
  delete s.flags.parted
  s.flags.twin=true
  assert.equal(furthestPlate(s),1)
  s.flags.safeHarbor=true
  assert.equal(furthestPlate(s),2)
  assert.equal(furthestPlate(ngPlus(s,1,'normal')),0)
})
test('jewels echo the practiced pattern, then the response, without writing to the save',()=>{
  const s=fresh()
  s.events=['glass/120/20']
  assert.deepEqual(titleTaps(s),[])
  s.flags.cipher=true
  const seq=[{at:0,n:1},{at:.637,n:2},{at:.637+.36,n:0}]
  assert.deepEqual(titleTaps(s),seq)
  s.flags.mercyBeat=true
  const old=JSON.stringify(s)
  assert.deepEqual(titleTaps(s),[...seq,{at:.637+.36+.492,n:3}])
  assert.equal(JSON.stringify(s),old)
  s.events=['glass/312/20']
  assert.deepEqual(titleTaps(s),[])
})
