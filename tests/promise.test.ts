import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Pilot,seed} from './pilot.ts'
import {fresh,defaults,importSave,exportSave} from '../src/save.ts'
import {hpMax,mpMax,flaskMax} from '../src/catalog.ts'
import {Key} from '../src/controls.ts'
import {companionStep,answer,beat} from '../src/companion.ts'
import {keep,recollections} from '../src/remembrance.ts'
import {postscript,homeward,lastGuard,theDuel} from '../src/vows.ts'
import {Recital,RecitalGame} from '../src/recital.ts'
import {journalEntries,selectQuest,mapMarks,activeQuest} from '../src/quest.ts'
import {world} from '../src/world.ts'
import {DT} from '../src/math.ts'

function pilot(id:string,x:number,flags:Record<string,boolean>={},story=false){
  const s=fresh(1,story?'story':'normal')
  Object.assign(s,{current:id,seed,start:{x,y:222},health:6,vials:3,level:14,soul:4})
  Object.assign(s.flags,{opened:true,oath:true,wing:true,drift:true,plunge:true,thread:true,chime:true},flags)
  s.savedMP=mpMax(s);s.savedHP=hpMax(s);s.savedVials=flaskMax(s)
  return new Pilot(s)
}
test('A first encounter from the tower is a two-way journey with an actual locked western door',()=>{
  const p=pilot('meridian',221,{westBell:true,eastBell:true})
  const talks:string[]=[]
  p.onCommand=c=>{if(c.type==='dialogue')talks.push(...c.lines.map(l=>l.text))}
  p.frame(Key.left,104)
  assert.equal(p.id,'meridian')
  assert.ok(p.x>43&&p.x<55)
  p.run('w291 @mirror :mirror')
  assert.ok(!p.g.visible(world.mirror.objects.find(o=>o.to==='meridian')!))
  p.run('boss !twin w378 @meridian :meridian L :chamber boss !keeper')
  assert.ok(p.s.inventory.includes('moon'))
  assert.ok(talks.some(t=>t.includes('十二个孩子')))
  assert.ok(talks.some(t=>t.includes('用剑卡住')))
  assert.ok(p.s.flags.towerOpened)
  assert.ok(!p.s.flags.safeHarbor)
  assert.equal(p.falls,0)
  assert.equal(postscript('tide',p.s)?.bg,'lifeboat')
  p.run('R :meridian w291 @mirror :mirror L :ruin L :tideglass w836 @bell answer w455 @bell j455 answer v L :quayside w282 @lever !safeHarbor')
  const views=recollections(importSave(exportSave(p.s),0)!)
  assert.deepEqual(views.map(v=>v.id),['duel','palm','crown','twelve'])
  assert.ok(views[0].lines[0].text.includes('十二个孩子'))
  assert.ok(views[2].lines.some(l=>l.text.includes('卡住')))
  assert.ok(views[3].lines.some(l=>l.text.includes('上岸')))
  assert.ok(views.flatMap(v=>v.lines).every(l=>talks.includes(l.text)))
  assert.equal(postscript('tide',p.s)?.bg,'quayside')
  assert.equal(postscript('duet',p.s)?.bg,'breakfastWindow')
  assert.equal(p.falls,0)
})
test('A pre-existing save past the tower remains valid before its optional mirror fight',()=>{
  const p=pilot('meridian',80,{westBell:true,eastBell:true,keeper:true})
  const prev=importSave(exportSave(p.s),2)!
  delete prev.flags.oath
  const q=new Pilot(prev)
  q.run('L :chamber R :meridian')
  assert.ok(!prev.flags.twin)
  assert.equal(postscript('duet',prev),undefined)
  assert.ok(!q.g.partner)
  assert.ok(lastGuard(prev).some(l=>l.text.includes('回钟楼')))
  assert.ok(theDuel(prev).some(l=>l.text.includes('十二个孩子')))
})
test('Missed replies never damage the player. Holding guard becomes available after three misses',()=>{
  const p=pilot('tideglass',836,{twin:true})
  for(let i=0;i<3;i++){
    p.interact('bell')
    p.frame(Key.parry,177)
    p.idle()
    assert.equal(p.g.lockScore,null)
    assert.equal(p.g.lockMisses,i+1)
    assert.ok(!p.s.flags.holdEast)
  }
  p.interact('bell')
  p.frame(Key.parry,233)
  assert.ok(p.s.flags.holdEast)
  assert.ok(!p.s.flags.holdWest)
  assert.equal(p.g.lockMisses,0)
  assert.equal(p.s.parries,1)
  assert.equal(p.hits,0)
  assert.equal(p.damage,0)
  const resumed=new Pilot(importSave(exportSave(p.s),0)!)
  resumed.run('w455 @bell i164')
  assert.ok(!resumed.s.flags.holdWest)
  assert.ok(resumed.g.camera.x<=102)
  resumed.run('@bell j452 answer !holdWest')
  assert.equal(resumed.hits+resumed.falls,0)
  assert.equal(resumed.s.parries,2)
})
test('Story mode supports holding the button from the start, including the raised platform',()=>{
  const p=pilot('tideglass',859,{twin:true},true)
  p.interact('bell')
  p.frame(Key.parry,224)
  p.run('!holdEast w472 @bell j472')
  p.frame(Key.parry,224)
  assert.ok(p.s.flags.holdWest)
  assert.equal(p.hits+p.falls,0)
})
test('Only the equipped watch summons a single follow-up on a guard, and never during the recital',()=>{
  const p=pilot('breakwater',376,{twin:true,safeHarbor:true})
  const {g,s}=p,m=g.mobs[0]
  s.inventory.push('moon')
  assert.ok(m&&Math.abs(m.x-g.p.x)<216)
  answer(g,m,'parry')
  assert.equal(g.partner,null)
  s.charms.push('moon')
  answer(g,m,'sword')
  assert.ok(!g.partner?.strike)
  answer(g,m,'parry')
  const pair=g.partner!
  assert.equal(pair.mode,'charm')
  const hp=m.hp
  const t=Math.floor(beat/DT)
  for(let i=0;i<t;i++)companionStep(g,DT)
  assert.equal(m.hp,hp)
  companionStep(g,DT)
  assert.ok(m.hp<hp)
  const after=m.hp
  for(let i=0;i<120;i++)companionStep(g,DT)
  answer(g,m,'parry')
  assert.equal(pair.strike,null)
  assert.equal(m.hp,after)
  const trial=new RecitalGame(new Recital(0,0,3,'normal'),defaults())
  answer(trial,trial.boss!,'parry')
  assert.equal(trial.partner,null)
})
test('Her journal entry can be tracked through early meetings, separation, the two gates and late settlement',()=>{
  const p=new Pilot(),s=p.s
  const q=journalEntries(s,p.id).find(q=>q[2]==='twin')!
  assert.ok(q)
  selectQuest(s,q)
  const targets=()=>mapMarks(s,p.id).targets
  assert.deepEqual(targets(),['lantern'])
  s.flags.meal=true
  assert.deepEqual(targets(),['customs'])
  s.flags.warden=true
  assert.deepEqual(targets(),['furnace'])
  s.flags.plunge=true
  assert.deepEqual(targets(),['haven'])
  s.flags.sawBoat=true
  assert.deepEqual(targets(),['choir'])
  s.flags.thread=true
  assert.ok(targets().includes('fossil'))
  s.flags.twin=s.seen.tideglass=true
  assert.deepEqual(targets(),['tideglass'])
  s.flags.holdWest=s.flags.holdEast=true
  assert.deepEqual(targets(),['quayside'])
  s.flags.safeHarbor=s.flags.eclipse=true
  assert.ok(!activeQuest(s,p.id))
  assert.ok(homeward(s).at(-1)?.text.includes('靠窗'))
  assert.ok(postscript('duet',s)?.line.includes('鱼'))
  assert.equal(postscript('toll',s)?.knock,'pairKnock')
})

test('The diary remembers the version first heard and visits cannot forge an unseen episode',()=>{
  const s=fresh()
  s.seen.mirror=s.seen.haven=true
  assert.deepEqual(recollections(s),[])
  keep(s,'first');keep(s,'first')
  s.flags.meal=true
  keep(s,'lunch')
  s.flags.sawBoat=s.flags.parted=true
  keep(s,'duel')
  s.flags.twin=s.flags.answered=true
  keep(s,'palm')
  s.flags.westBell=s.flags.eastBell=s.flags.eclipse=s.flags.safeHarbor=true
  keep(s,'twelve')
  keep(s,'palm')
  const list=recollections(s)
  assert.deepEqual(list.map(v=>v.id),['first','lunch','duel','palm','twelve'])
  assert.ok(list[2].lines[0].text.includes('十岁'))
  assert.ok(list[3].lines[0].text.includes('第二下'))
  assert.ok(list[3].lines.some(l=>l.text.includes('等两座副钟')))
  assert.ok(list[4].lines.at(-1)?.text.includes('靠窗'))
  s.events.push('not-an-event','watch/toString/4','watch/boat/999')
  assert.deepEqual(recollections(s),list)
})
