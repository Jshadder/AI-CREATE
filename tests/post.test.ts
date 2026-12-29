import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh,parseSave,ngPlus} from '../src/save.ts'
import {DT} from '../src/math.ts'
import {Key,empty} from '../src/controls.ts'
import {journalEntries,activeQuest,selectQuest,questClue} from '../src/quest.ts'
import {readParcel,slips,unmoored,remaining} from '../src/correspondence.ts'
import {lampOn,canReachLamp,useWick,lampsStep} from '../src/wick.ts'
import {recollections} from '../src/remembrance.ts'
import {world} from '../src/world.ts'

function start(sent=true){
  const s=fresh()
  s.flags={opened:true,wick:true,sentLamp:sent,drift:true}
  return new Game(s)
}
function interact(g:Game){
  g.enter('lantern',279,222)
  for(let i=0;i<30;i++)g.step(DT)
  g.step(DT,{...empty,press:Key.use,held:Key.use})
  const m=g.commands.shift()
  assert.ok(m?.type==='dialogue')
  g.after(m.then)
  return m
}
test('Mail stays invisible until launch. Repeating one light or touching ground loses the chain',()=>{
  const g=start(false),s=g.s
  assert.ok(!journalEntries(s,'skypond').some(q=>q[2]==='postcard'))
  assert.equal(g.visible(world.lantern.objects.find(o=>o.style==='dock')!),false)
  for(const stamp of slips){
    const {room,flag,size}=stamp
    g.turnOn('sentLamp');g.enter(room,77,222)
    const fixtures=g.room.objects.filter(o=>o.style==='post')
    assert.equal(fixtures.length,size)
    const swing=(i:number)=>{
      const o=fixtures[i]
      Object.assign(g.p,{x:o.x-14,y:o.y+16,floor:null,grounded:false,vy:122})
      g.lamps.input=.14;g.lamps.cooldown=0
      g.castLights[o.id]=0
      if(!g.s.flags.sentLamp)assert.ok(!g.visible(o)&&!lampOn(g,o)&&!canReachLamp(g,o))
      useWick(g,{...empty,axis:1})
    }
    delete s.flags.sentLamp
    swing(0)
    assert.equal(g.lamps.hits,0);g.turnOn('sentLamp')
    for(let i=0;i<size+1;i++)swing(0)
    assert.equal(g.lamps.post.size,1);assert.ok(!s.flags[flag])
    g.p.grounded=true;lampsStep(g,empty,DT)
    assert.equal(g.lamps.post.size,0)
    for(let i=size-1;i>0;i--)swing(i)
    assert.ok(!s.flags[flag])
    swing(0)
    assert.ok(s.flags[flag])
  }
})
test('Any order converges on the harbour. The gift can never be collected twice in a cycle',()=>{
  for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,1,0],[2,0,1]]){
    const g=start(),s=g.s
    const q=journalEntries(s,'skypond').find(q=>q[2]==='postcard')!
    selectQuest(s,q)
    assert.ok(activeQuest(s,'skypond')&&!q[4])
    for(const i of order){
      assert.deepEqual(questClue(s,q).targets,unmoored(s).map(p=>p.room))
      assert.equal(interact(g).then,undefined)
      assert.ok(!s.inventory.includes('snips'))
      g.turnOn(slips[i].flag)
    }
    assert.deepEqual(remaining(s),['lantern'])
    g.turnOn('parted')
    const letter=interact(g)
    assert.equal(letter.then,'snips')
    assert.equal(letter.lines.some(l=>l.face==='fei'),false)
    assert.equal(g.commands.shift()?.type,'get')
    assert.deepEqual(remaining(s),[]);assert.ok(!activeQuest(s,'lantern'))
    assert.equal(s.inventory.includes('snips'),true)
    const ore=s.ore
    g.after('snips');interact(g)
    assert.equal(s.ore,ore)
    g.turnOn('twin');g.turnOn('safeHarbor')
    assert.notDeepEqual(letter.lines,readParcel(s))
    assert.deepEqual(recollections(parseSave(JSON.parse(JSON.stringify(s)),0)!)[0].lines,letter.lines)
    const next=ngPlus(s,1,'normal')
    Object.assign(next.flags,s.flags,{gotSnips:false})
    const again=new Game(next)
    const was=next.ore
    interact(again)
    assert.equal(next.ore,was+1)
    assert.equal(next.inventory.filter(k=>k==='snips').length,1)
  }
})

