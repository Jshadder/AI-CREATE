import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advanceRecord,toggleProgram,contour,nextCue} from '../src/musicbox.ts'
import {score} from '../src/audio.ts'
import {loops} from '../src/loops.ts'
import type {Stage} from '../src/ui.ts'

test('Recorded dynamics combine both channels, in stereo and mono, and reuse their bins',()=>{
  const channel=new Float32Array(86*120).fill(0)
  const other=channel.slice()
  other.fill(-.82,0,120)
  other.fill(.41,120,240)
  const mock={length:channel.length,getChannelData:(i:number)=>i?other:channel,numberOfChannels:2}
  const b=mock as AudioBuffer
  const bins=contour(b)
  assert.equal(bins.length,86)
  assert.equal(bins[0],1)
  assert.ok(bins[1]>.5&&bins[1]<.8)
  assert.ok(bins.slice(2).every(sample=>sample===0))
  assert.equal(contour(b),bins)
  assert.ok(contour({...mock,numberOfChannels:1} as AudioBuffer).every(sample=>sample===0))
})

test('Transport buttons seek exactly to movements or ten-second intervals',()=>{
  assert.equal(nextCue('promise',0,1),39.299)
  assert.equal(nextCue('promise',40,-1),39.299)
  assert.equal(nextCue('promise',39.51,-1),0)
  assert.equal(nextCue('promise',160,1),0)
  assert.equal(nextCue('solitude',29,1),68.168)
  assert.equal(nextCue('solitude',68.2,-1),28.99)
  assert.equal(nextCue('solitude',88.05,-1),68.168)
  assert.equal(nextCue('nave',11.7,1),21.7)
  assert.equal(nextCue('nave',4.5,-1),0)
  assert.ok(nextCue('nave',90,1)<loops.nave[1])
})

test('Automatic playback follows the hardware clock through a dropped frame or repeated loops',()=>{
  const id='dawn',last=Object.keys(score).indexOf(id)
  const [a,b]=loops[id]
  const calls:string[]=[]
  const top={tab:0,index:last,cache:{},full:false}
  const current={id,start:3,offset:12,listening:true,source:{loopEnd:b}}
  const ctx={currentTime:3-12+b+(b-a)*4+2}
  const mock={
    top,click(){},changed:false,
    audio:{ctx,current,elapsed:()=>a+2,anticipate(){},listenAt:(name:string)=>calls.push(name),pending:''},
    select:(n:number)=>top.index=n
  }
  const ui=mock as unknown as Stage
  const step=()=>advanceRecord(ui)
  step()
  toggleProgram(ui)
  step()
  ctx.currentTime+=b-a-2.1
  step()
  assert.deepEqual(calls,[])
  ctx.currentTime+=3.4
  top.full=true;step()
  top.full=false;mock.audio.pending=id;step()
  mock.audio.pending=''
  assert.deepEqual(calls,[])
  step();step()
  assert.equal(top.index,0)
  assert.deepEqual(calls,['overture'])
})
