import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DT} from '../src/math.ts'
import {Game} from '../src/game.ts'
import {fresh,ngPlus} from '../src/save.ts'
import {recollections,keep} from '../src/remembrance.ts'
import {Key,empty} from '../src/controls.ts'
import {journalEntries,questClue,activeQuest,selectQuest} from '../src/quest.ts'
import {promisedLight} from '../src/quest.ts'
import {theDuel} from '../src/vows.ts'
import {answer} from '../src/companion.ts'
import {useWick} from '../src/wick.ts'
import type {Line} from '../src/model.ts'

function first(apart=false){
  const s=fresh()
  s.current=apart?'undersill':'waylight';s.start={x:316,y:222}
  s.flags={opened:true,drift:true,parted:apart,twin:apart}
  return new Game(s)
}
function ticks(g:Game,n=40){
  for(let i=0;i<n;i++)g.step(DT)
}
function use(g:Game,k:number=Key.use){
  g.step(DT,{...empty,press:k,held:k})
}
function read(g:Game,then?:string){
  const m=g.commands.shift()
  assert.ok(m&&m.type==='dialogue');assert.equal(m.then,then)
  g.after(then)
  return m.lines
}
function atTop(g:Game){
  g.turnOn('wick');g.turnOn('lampholder')
  g.enter('skypond',492,222)
  ticks(g);use(g)
  return read(g,'raiseLamp')
}
test('Water window on either floor teaches Wick once and remembers whether the friend was seen',()=>{
  for(const apart of [true,false]){
    const g=first(apart)
    ticks(g);use(g,Key.up)
    const lines=read(g,'wick')
    assert.equal(lines.some(l=>l.face==='fei'),!apart)
    assert.deepEqual(g.commands.shift(),{type:'get',key:'wick'})
    assert.ok(g.s.flags.wick)
    g.turnOn('safeHarbor');g.turnOn('twin')
    g.enter(apart?'waylight':'undersill',322,222)
    ticks(g);use(g)
    assert.ok(read(g)[0].text.includes('归信池'))
    assert.equal(g.commands.length,0)
    const saved=recollections(g.s)
    assert.equal(saved.length,1)
    assert.deepEqual(saved[0].lines,lines)
  }
})
test('The final stroke is timed by the player, needs a fresh input, and both choices persist',()=>{
  for(const apart of [true,false])for(const patient of [true,false]){
    const g=first(apart),s=g.s
    const top=atTop(g)
    use(g);ticks(g)
    assert.equal(g.lamps.sending?.released,-1)
    if(patient)ticks(g,200)
    assert.equal(g.lamps.sending?.ready,patient)
    use(g,Key.up)
    assert.ok(s.flags.sentLamp)
    assert.equal(!!s.flags.lastStroke,patient)
    const saved=JSON.parse(JSON.stringify(s))
    assert.equal(recollections(saved).length,2)
    ticks(g,420)
    const after=read(g)
    assert.equal(after.some((l:Line)=>l.text.includes('尾巴')||l.text.includes('松早')), !patient)
    Object.assign(s.flags,{parted:true,twin:true,safeHarbor:true})
    assert.deepEqual(recollections(s).map(l=>l.lines),[top,after])
    // The gift can be sent again for its animation but is never farmable.
    use(g);ticks(g,patient?40:250);use(g);ticks(g,320)
    assert.ok(!g.lamps.sending)
    assert.equal(g.commands.length,0)
    assert.equal(!!s.flags.lastStroke,patient)
    assert.equal(recollections(s).length,2)
    assert.equal(recollections(ngPlus(s,1,'normal')).length,0)
  }
})
test('Walking away from the lamp cannot trigger completion or duplicate a recollection',()=>{
  const g=first()
  atTop(g);ticks(g,93)
  g.p.x=561;ticks(g)
  assert.ok(!g.lamps.sending&&!g.s.flags.sentLamp)
  g.p.x=505;ticks(g);use(g);read(g,'raiseLamp')
  ticks(g,204);use(g);ticks(g,321);read(g)
  assert.deepEqual(recollections(g.s).map(l=>l.id),['twoNames','flyaway'])
})
test('The headland journal points to the unfinished half, then the summit, then to the lamp',()=>{
  const g=first(),s=g.s
  const q=journalEntries(s,s.current).find(q=>q[2]==='fei')!
  selectQuest(s,q)
  const where=()=>questClue(s,activeQuest(s,s.current)!).targets
  assert.deepEqual(where(),['waylight','undersill'])
  g.turnOn('wick')
  assert.deepEqual(where(),['vellum','reedpool'])
  g.turnOn('paperFlame');assert.deepEqual(where(),['reedpool'])
  s.flags.paperFlame=false;g.turnOn('waterFlame')
  assert.deepEqual(where(),['vellum'])
  g.turnOn('paperFlame');assert.deepEqual(where(),['lamproom','iris'])
  g.turnOn('lampholder');assert.deepEqual(where(),['skypond'])
  g.turnOn('sentLamp')
  assert.ok(!activeQuest(s,s.current))
  assert.deepEqual(promisedLight(s)[2],[])
})
test('Changing the order of duel and lamp keeps the actual encounter and the phase-two rescue',()=>{
  for(const early of [false,true]){
    const g=first(),s=g.s
    if(early){g.turnOn('sentLamp');g.turnOn('wick')}
    g.enter('mirror',100,222)
    ticks(g,70)
    const seen=read(g,'fight')
    assert.equal(seen.some(l=>l.art==='flyaway'),early)
    const b=g.boss!
    b.hp=Math.floor(b.maxHP*.33)
    ticks(g,70)
    assert.equal(!!g.lamps.spare,early)
    if(early){
      const l=g.lamps.spare!
      assert.equal(l.style,'promise')
      Object.assign(g.p,{x:l.x,y:l.y+15,grounded:false,vy:91})
      g.lamps.input=.10
      useWick(g,empty)
      assert.ok(g.p.vy<0&&s.flags.helpFromFei)
      assert.ok(!g.lamps.spare)
      b.safe=0;answer(g,b,'parry')
      assert.match(g.callout.text,/灯还亮/)
    }else g.turnOn('sentLamp')
    keep(s,'duel')
    assert.deepEqual(recollections(s).find(l=>l.id==='duel')?.lines,seen)
    assert.ok(theDuel(s).some(l=>l.art==='flyaway'))
  }
})

import {staging,lanternLens} from '../src/sending.ts'
test('During release both people have separate poses. The focus pull never moves or locks the player',()=>{
  for(const side of [-1,1])for(const apart of [false,true])for(const light of [false,true]){
    const g=first(apart)
    g.settings.light=light
    const s=g.s
    s.flags.wick=s.flags.lampholder=true
    const x=507-side*27
    g.enter('skypond',x,222);ticks(g);use(g);read(g,'raiseLamp')
    const a=new Set<number>(),b=new Set<number>()
    let close=false
    for(let i=0;i<441;i++){
      if(i===203)use(g,Key.up)
      const v=staging(g)!
      assert.equal(v.side,side)
      assert(v.holding);assert.equal(g.p.x,x)
      assert.equal(v.absent,apart)
      a.add(v.pose);b.add(v.friend)
      const lens=lanternLens(g,g.camera.x)
      if(lens){
        close=true
        assert(!light)
        assert(lens.scale>1&&lens.scale<=1.92)
        assert(lens.y<=0&&lens.x<=0)
        assert(lens.scale*480+lens.x>=479.999&&lens.scale*270+lens.y>=269.999)
      }
      ticks(g,1)
    }
    assert.equal(close,!light)
    assert.equal(a.size,8);assert.equal(b.size,8)
    g.step(DT,{...empty,press:Key.jump,held:Key.jump})
    assert(g.p.vy<0&&!staging(g)!.holding)
  }
})
