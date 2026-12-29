import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Pilot} from './pilot.ts'
import {overview} from '../src/game.ts'
import {bosses,powers} from '../src/catalog.ts'
import {rooms,memories,treasures,mapAt,warpRooms} from '../src/world.ts'
import {exportSave,importSave,ngPlus} from '../src/save.ts'

const route=(name:string)=>{
  const pilot=new Pilot()
  for(const file of name.split(' ')){
    const raw=readFileSync(new URL(file+'.route',import.meta.url),'utf8')
    for(const [j,line] of raw.split('\n').entries()){
      const instruction=line.split('#')[0].trim()
      if(!instruction)continue
      try{pilot.run(instruction)}
      catch(e){throw new Error(file+'.route line '+(j+1)+'\n'+String(e))}
    }
  }
  return pilot
}
test('Fresh start, both branches, optional fights, every collectible, all endings and New Game Plus',()=>{
 const p=route('harbor garden forge reef return library silver dawn dusk finale theatre airships reprise blue school headland lanterns fold alley')
 const {s,g}=p
 for(const r of rooms)assert.ok(s.seen[r.id],'Missing room '+r.id)
 for(const k of Object.keys(mapAt))assert.ok(s.map[k],'Missing map cell '+k)
 for(const o of treasures)assert.ok(s.flags[o.id],'Unopened '+o.id)
 for(const o of memories)assert.ok(s.records.includes(o.value!),'Unread '+o.value)
 for(const a of Object.keys(powers))assert.ok(s.flags[a],'Missing power '+a)
 for(const a of Object.keys(bosses))assert.ok(s.flags[a]&&s.defeatTimes[a]>0,'Unbeaten '+a)
 assert.ok(s.flags.oath&&s.flags.paired&&s.flags.sawBoat&&s.flags.holdEast&&s.flags.holdWest&&s.flags.safeHarbor&&s.flags.ebbLift)
 assert.ok(s.flags.stageMoon&&s.flags.stageStar&&s.flags.cuesLift&&s.flags.flyLift&&s.flags.flyBridge)
 assert.ok(s.flags.featherEast&&s.flags.featherWest&&s.flags.freightLift&&s.flags.kiteLadder)
 assert.ok(s.flags.inviteLetter&&s.flags.replyLetter&&s.flags.invitation&&s.flags.encore&&s.inventory.includes('thimble'))
 assert.ok(s.flags.carp&&s.flags.chilong&&s.flags.hotValve&&s.flags.coldValve&&s.flags.bowl)
 assert.ok(s.flags.fragment1&&s.flags.fragment2&&s.flags.fragment3&&s.flags.ashHoist&&s.flags.chinaDoor)
 assert.ok(s.flags.pupil&&s.flags.concert&&s.flags.schoolDoor&&s.flags.courseGate&&s.duets===2)
 assert.ok(s.flags.wick&&s.flags.tideKey&&s.flags.petalKey&&s.flags.summitLift&&s.flags.postGate&&s.flags.flyback)
 assert.ok(s.flags.sentLamp&&s.flags.lastStroke&&s.inventory.includes('amber'))
 assert.ok(s.flags.oarSky&&s.flags.oarWest&&s.flags.oarSalt&&s.flags.gotSnips)
 assert.ok(s.flags.brassBit&&s.flags.silverBit&&s.flags.frontDoor)
 for(const k of ['spareRoom','firstSun','firstMoon','starLock','clasp','halfHour','rainStash'])assert.ok(s.flags[k],k)
 assert.ok(s.inventory.includes('snips'))
 assert.ok(s.inventory.includes('tutor')&&s.reserve.includes('tutor'))
 assert.equal(s.weapon,'bluefin')
 assert.ok(s.charms.includes('pearl'))
 assert.equal(overview(s).percent,100)
 assert.equal(p.falls,0)
 assert.equal(s.deaths,0)
 assert.equal(g.unlocked().length,warpRooms.length)
 assert.deepEqual(s.endings,['toll','tide','duet'])
 const restored=importSave(exportSave(s),1)!
 assert.equal(restored.slot,1)
 assert.deepEqual(overview(restored),overview(s))
 const next=ngPlus(restored,2,'abyss')
 assert.equal(next.plus,1)
 assert.equal(next.mode,'abyss')
 assert.equal(next.current,'breakwater')
 assert.deepEqual(next.inventory,s.inventory)
 assert.deepEqual(next.rank,s.rank)
 assert.deepEqual(next.flags,{})
 assert.equal(overview(next).percent,0)
})
test('A new save can reach both headland circuits, then leave by each shortcut on basic movement',()=>{
 const p=route('harbor firstlight lanterns fold')
 assert.equal(p.s.flags.wing,undefined)
 assert.equal(p.s.flags.thread,undefined)
 assert.equal(p.s.flags.chime,undefined)
 assert.ok(p.s.flags.wick&&p.s.flags.lampholder&&p.s.flags.sentLamp)
 assert.ok(p.s.flags.tideKey&&p.s.flags.petalKey&&p.s.flags.flyback&&p.s.flags.summitLift)
 assert.ok(p.s.flags.waterFlame&&p.s.flags.paperFlame)
 assert.ok(p.s.seen.linkWick&&p.s.inventory.includes('amber'))
 assert.equal(p.id,'lantern')
 assert.ok(p.s.flags.gotSnips&&p.s.inventory.includes('snips'))
 assert.equal(p.falls,0)
 assert.equal(p.s.deaths,0)
})
test('Foundry and reef can be cleared before gaining the double jump',()=>{
 const p=route('harbor forgefirst')
 assert.equal(p.s.flags.wing,undefined)
 assert.ok(p.s.flags.drift&&p.s.flags.plunge&&p.s.flags.thread)
 assert.ok(p.s.flags.marketLift)
 assert.equal(p.id,'atrium')
 assert.equal(p.falls,0)
})


test('Both outer districts are completable before the resonator, in reverse invitation order',()=>{
 const p=route('harbor garden forge reef return birdfirst')
 assert.equal(p.s.flags.chime,undefined)
 assert.equal(p.s.flags.westBell,undefined)
 assert.equal(p.s.flags.eastBell,undefined)
 assert.equal(p.s.flags.keeper,undefined)
 assert.ok(p.s.flags.alcyon&&p.s.flags.prima&&p.s.flags.encore)
 assert.ok(p.s.inventory.includes('thimble'))
 assert.equal(p.id,'tailor')
 assert.equal(p.falls,0)
})
test('The planetarium and the west bell both lead to the tailor without needing a needle',()=>{
 const p=route('harbor garden forge reef return library silver dawn balconies')
 assert.ok(p.s.sigils>=3&&p.s.flags.westBell&&p.s.flags.chime)
 assert.ok(!p.s.flags.stageStar&&!p.s.flags.stageMoon)
 assert.ok(p.s.flags.trace&&p.s.flags.flyBridge)
 assert.equal(p.id,'tailor')
 assert.equal(p.falls,0)
})

test('The painter, both valves and kiln boss are reachable early from the foundry, west valve first',()=>{
 const p=route('harbor forgefirst kilnearly')
 assert.equal(p.s.flags.wing,undefined)
 assert.equal(p.s.flags.chime,undefined)
 assert.ok(p.s.flags.carp&&p.s.flags.coldValve&&p.s.flags.hotValve&&p.s.flags.chilong&&p.s.flags.chinaDoor)
 assert.ok(p.s.inventory.includes('bluefin'))
 assert.equal(p.id,'sluiceway')
 assert.equal(p.falls,0)
})
test('The first lamp teaches the two lessons without gear, a boss defeat or damage',()=>{
 const p=route('startschool')
 assert.ok(p.s.flags.pupil&&p.s.flags.concert&&p.s.flags.courseGate)
 assert.equal(p.id,'lantern')
 assert.deepEqual(p.s.reserve,['tutor'])
 assert.equal(p.s.duets,2)
 assert.equal(p.s.parries,3)
 assert.equal(p.s.flags.drift,undefined)
 assert.equal(p.p.hp,100)
 assert.equal(p.falls,0)
})
