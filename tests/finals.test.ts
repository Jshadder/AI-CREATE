import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,importSave,exportSave,ngPlus} from '../src/save.ts'
import {keepsake,endingsSeen,recordCoda} from '../src/finals.ts'
import {Game} from '../src/game.ts'

test('Outcomes freeze the correct postscript, support several visits and never count twice',()=>{
  const s=fresh()
  s.current='heart';s.flags.twin=s.flags.eclipse=s.flags.restored=true;s.verses=4
  const g=new Game(s)
  g.ending('toll')
  assert.equal(endingsSeen(s).length,0)
  g.ending('tide');g.ending('duet')
  assert.equal(keepsake('duet',s),'wait')
  s.flags.safeHarbor=true
  g.ending('duet');g.ending('tide')
  s.flags.meal=true
  g.ending('duet');g.ending('duet')
  s.flags.bowl=true
  g.ending('duet');g.ending('tide')
  assert.deepEqual(s.endings,['tide','duet'])
  const list=endingsSeen(s)
  assert.deepEqual(list.map(i=>i.version),['wait','safe','wait','safe','meal','bowl'])
  assert.equal(list[0].art,'lifeboat')
  assert.equal(list[1].art,'quayside')
  assert.equal(list[2].extra?.knock,'knock')
  assert(list[4].extra?.line.includes('轮到鱼'))
  assert(list[5].extra?.line.includes('青芥'))
  const old=importSave(exportSave(s),1)!
  assert.deepEqual(endingsSeen(old),list)
  const next=ngPlus(old,2,'normal')
  assert.deepEqual(next.flags,{})
  assert.deepEqual(endingsSeen(next),list)
})
test('Original saves have no inferred ending variation even if the ferry has since been found',()=>{
  const s=fresh()
  s.endings=['toll']
  s.flags.twin=true;s.flags.safeHarbor=true
  assert.equal(endingsSeen(s)[0].extra,undefined)
  recordCoda(s,'toll')
  assert.deepEqual(endingsSeen(s).map(o=>o.version),['alone','safe'])
  assert.equal(endingsSeen(s)[1].extra?.bg,'oneBowl')
  s.events.push('coda/toll/__proto__','coda/toll/meal','coda/toll/safe','coda/duet/wait')
  s.endings.push('unseen','constructor')
  const old=importSave(exportSave(s),1)!
  assert.equal(old.endings.length,1)
  assert.equal(endingsSeen(old).length,2)
})
