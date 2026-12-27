import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sendPulse,stopPulse,support,weights,balances,type Pulse} from '../src/haptics.ts'
import {defaults,readSettings} from '../src/save.ts'

const p:Pulse={strength:.61,ms:111,impact:'parry'}
test('Edge contact and stagger have different motor balances even in the gentle profile',()=>{
  for(const soft of [false,true]){
    const edge=weights({...p,impact:'blade'},soft)
    const stagger=weights({...p,impact:'heavy'},soft)
    assert(edge.weakMagnitude>edge.strongMagnitude*3)
    assert(stagger.strongMagnitude>stagger.weakMagnitude*1.6)
    assert(soft?stagger.strongMagnitude<.30:stagger.strongMagnitude>.60)
    for(const impact of Object.keys(balances) as Pulse['impact'][]){
      const w=weights({impact,ms:2e3,strength:2},soft)
      assert(w.weakMagnitude<=1&&w.strongMagnitude<=1&&w.duration===255)
    }
  }
  assert.equal(defaults().softRumble,false)
  assert.equal(readSettings({softRumble:true}).softRumble,true)
  assert.equal(readSettings({vibration:false}).vibration,false)
})
test('Dual and legacy APIs issue only one command, including stop',async()=>{
  const log:unknown[]=[]
  const dual={playEffect:(k:string,v:unknown)=>{log.push([k,v]);return Promise.resolve('complete')},reset:()=>log.push('reset')}
  const single={pulse:(v:number,d:number)=>{log.push([v,d]);return true}}
  const fake=(v:unknown)=>({connected:true,vibrationActuator:v,hapticActuators:[single]} as unknown as Gamepad)
  const pad=fake(dual)
  assert.equal(support(pad),'dual')
  assert.equal(await sendPulse(pad,p),'complete')
  stopPulse(pad)
  assert.deepEqual(log,[['dual-rumble',weights(p)],'reset'])
  const legacy=fake(undefined)
  assert.equal(support(legacy),'pulse')
  assert.equal(await sendPulse(legacy,p),'complete')
  stopPulse(legacy)
  assert.deepEqual(log.slice(2),[[.61,111],[0,0]])
})
test('A missing controller or a rejected effect does not interrupt play',async()=>{
  assert.equal(await sendPulse(null,p),'missing')
  assert.equal(await sendPulse({connected:true} as Gamepad,p),'missing')
  const fake=(playEffect:()=>unknown)=>({connected:true,vibrationActuator:{playEffect}} as unknown as Gamepad)
  assert.equal(await sendPulse(fake(()=>Promise.reject(Error('removed'))),p),'error')
  assert.equal(await sendPulse(fake(()=>{throw Error('gone')}),p),'error')
  assert.equal(await sendPulse(fake(()=>'preempted'),p),'interrupted')
  assert.equal(support({connected:true,get vibrationActuator(){throw Error('off')}} as unknown as Gamepad),'none')
})
