import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {frameSize,rate,scoreIndex} from '../src/mpeg.ts'
import {loops} from '../src/loops.ts'
import {score} from '../src/audio.ts'
import type {Music} from '../src/model.ts'

test('The 23 stereo masters have complete frames and enough samples for every calibrated loop',()=>{
  const ids=Object.keys(score) as Music[]
  assert.equal(ids.length,23)
  for(const id of ids){
    const bytes=readFileSync('game/assets/snd/'+id+'.mp3')
    const idx=scoreIndex(bytes)
    assert.ok(idx,id)
    assert.equal(idx.edge.length,idx.count+1)
    assert.equal(idx.edge.at(-1),bytes.byteLength)
    assert.equal(idx.trim,1105)
    assert.ok(idx.samples>=(loops[id][1]+.18)*rate,id)
    assert.ok(idx.count*frameSize>=idx.trim+idx.samples)
    for(let i=1;i<idx.edge.length;i++)
      assert.ok(idx.edge[i]>idx.edge[i-1]&&idx.edge[i]-idx.edge[i-1]<=960)
  }
})
test('A truncated tag, unsupported layout, gap or trailing payload uses the native file decoder',()=>{
  const b=readFileSync('game/assets/snd/promise.mp3')
  const {edge,samples}=scoreIndex(b)!
  assert.equal(samples,162*rate)
  for(let i=0;i<320;i++)assert.equal(scoreIndex(b.subarray(0,i)),undefined)
  assert.equal(scoreIndex(b.subarray(0,-1)),undefined)
  assert.equal(scoreIndex(Buffer.concat([b,Buffer.from([0])])),undefined)
  for(const k of [0,6,edge[12],edge[55]+1,edge[20]+2,edge[38]+3]){
    const v=Uint8Array.from(b)
    v[k]=k===6||k===edge[38]+3?255:0
    assert.equal(scoreIndex(v),undefined)
  }
})
