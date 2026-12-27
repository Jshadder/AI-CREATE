import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Center} from '../src/padcheck.ts'
import {Key,defaultControls,bindings,samplePad,layout} from '../src/controls.ts'

test('Calibration ignores the release and actually clears the game’s hysteresis after a hard push',()=>{
  for(let i=0;i<37;i++){
    const p={index:0,id:'Standard',buttons:[],axes:[.935,.61,.1,0]}
    const table=bindings(defaultControls()).pad
    const c=new Center()
    for(let n=0;n<17;n++)c.frame(p,1/60)
    p.axes=[i/100,.06,.83,-.15]
    for(let n=0;n<117;n++)c.frame(p,1/60)
    assert.ok(c.finished&&!c.failed)
    assert.equal(c.x,i/100)
    p.axes[2]=-.16
    assert.equal(samplePad(p,table,c.suggestion,Key.right|Key.swap).bits,0)
    p.axes[0]=1
    assert.equal(samplePad(p,table,c.suggestion,0).axis,1)
  }
})
test('A held stick or a switched tab cannot yield a misleading calibration',()=>{
  const c=new Center()
  for(let n=0;n<6;n++)c.frame({index:0,id:'test',buttons:[],axes:[0,0]},2.8)
  assert.equal(c.finished,false)
  for(let n=0;n<110;n++)c.frame({index:0,id:'test',buttons:[],axes:[-.64,0]},1/60)
  assert.ok(c.finished&&c.failed)
})
test('Specific device identifiers take precedence over a generic wireless controller string',()=>{
  for(const [id,glyph] of [
    ['Nintendo Switch Pro Wireless Controller (057e)','switch'],
    ['Xbox Wireless Controller (045e)','xbox'],
    ['Sony Wireless Controller (054c)','ps'],
    ['Xbox 360 Controller','xbox'],
    ['Wireless Controller','ps']
  ]){
    assert.equal(layout(id,'auto'),glyph)
    assert.equal(layout(id,'switch'),'switch')
  }
})

