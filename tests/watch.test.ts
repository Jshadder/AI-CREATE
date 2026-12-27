import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Key as K} from '../src/controls.ts'
import {NightWatch,readWatch} from '../src/nightwatch.ts'
import {world} from '../src/world.ts'
import {Game} from '../src/game.ts'
import {companionStep,answer} from '../src/companion.ts'
import {defaults,fresh,exportSave,importSave,ngPlus} from '../src/save.ts'
import type {Difficulty} from '../src/model.ts'
import {DT} from '../src/math.ts'

const moves:Record<string,number>={l:K.left,r:K.right,j:K.jump,d:K.dash,s:K.attack,a:K.art,m:K.map,u:K.use,h:K.heal}
function pilot(w:NightWatch){
  let last=0
  function input(held=0){
    w.step({held,press:held&~last,release:last&~held,axis:held&K.left?-1:held&K.right?1:0})
    w.g.sounds=[]
    last=held
  }
  function play(line:string){
    for(const a of line.split(/ +/)){
      let mask=0
      for(const c of a)mask|=moves[c]||0
      const n=Number(a.match(/[0-9]+/)?.[0]||1)
      for(let i=0;i<n;i++)input(mask)
    }
  }
  function edge(){
    for(let i=0;i<171;i++){
      const room=w.place
      input(room==='under'?K.right:K.left)
      if(w.place!==room){input();return}
    }
    assert.fail('No exit reached at '+w.place+' x='+w.g.p.x)
  }
  function cross(){
    // Respond to the current bodies. No hidden damage, stat changes,
    // teleports, stops, or calls to the private gate/arrival functions.
    for(let i=0;i<4000&&!w.book;i++){
      const g=w.g,p=g.p
      const m=g.mobs.filter(m=>!m.dead).sort((u,v)=>Math.abs(u.x-p.x)-Math.abs(v.x-p.x))[0]
      let v=0
      if(m){
        const dx=m.x-p.x,dy=p.y-m.y
        if(Math.abs(dx)>31||Math.abs(dx)>10&&dx*p.face<0)v|=dx<0?K.left:K.right
        if(Math.abs(dx)<64&&p.grounded&&dy>=30&&!(last&K.jump))v|=K.jump
        else if(!p.grounded&&last&K.jump&&p.vy<0)v|=K.jump
        if(Math.abs(dx)<61&&dy<51&&dy> -36)v|=K.attack
        if(g.shots.some(o=>!o.fromHero&&Math.abs(o.x-p.x)<57)&&w.soaked<=0)v|=K.art
        if(p.hp<60&&p.vials)v|=K.heal
      }
      input(v)
    }
    assert.equal(w.book,'breath')
    assert.equal(w.wave,3)
    play('36 m 81')
    assert.ok(w.ready&&!w.book)
    for(let i=0;i<272&&!w.canKeep;i++)input(w.g.p.x<240?K.right:K.left)
    play('a 20')
    assert.equal(w.book,'promise')
    assert.ok(w.frozen)
    play('m 35')
    assert.ok(w.frozen)
    assert.equal(w.place,'under')
  }
  return {input,play,cross,edge}
}
function journey(mode:Difficulty){
  const s=fresh(2,mode)
  s.flags={twin:true,opened:true};s.savedHP=71;s.savedVials=1;s.endings.push('toll')
  s.events=['coda/toll/alone']
  const prior=JSON.stringify(s)
  const count=Object.keys(world).length
  let writes=0
  const w=new NightWatch(s,defaults(),()=>writes++)
  const {play,cross,edge}=pilot(w)
  assert.equal(w.movement,'visitor')
  assert.equal(w.book,'ticket')
  play('26 s 19')
  assert.equal(w.line!.who,'洛笙')
  play('s 18')
  assert.equal(w.line!.who,'绯')
  play('m 7 la93 lj64 16')
  assert.equal(w.g.p.floor?.style,'droplet')
  play('lj84 l99 ld16 l81 ld21')
  assert.equal(w.bits,1)
  edge()
  assert.equal(w.place,'crowns')
  assert.equal(w.movement,'boarding')
  play('a lj51 35 lj101 l117 22 j72 7 lj74 l58 l50 ld23')
  assert.equal(w.bits,3)
  assert.equal(w.failures,0)
  edge()
  assert.equal(w.place,'ship')
  cross()
  assert.equal(w.movement,'waltz')
  play('a 20')
  assert.equal(w.stopped,0)
  play('r101 rj46 rd42 r37 60')
  assert.equal(w.silks.size,2)
  assert.ok(w.g.p.grounded&&w.g.p.x>512)
  play('rj51 46 rd32 r46 rd8')
  assert.equal(w.bits,7)
  assert.equal(w.failures,0)
  edge()
  assert.equal(w.place,'reply')
  play('rj67 22 s90')
  assert.ok(w.shot?.high)
  assert.equal(w.shot?.end,455)
  play('286')
  assert.equal(w.g.s.flags.crossedWest,true)
  play('rd46 r95 49 s76')
  assert.equal(w.shot?.end,836)
  play('330')
  assert.equal(w.failures,0)
  assert.equal(w.book,'mask')
  assert.equal(w.movement,'still')
  assert.equal(readWatch(s).complete,false)
  play('m')
  assert.ok(w.finished)
  assert.ok(writes>=8)
  assert.equal(count,Object.keys(world).length)
  assert.equal(readWatch(s).count,3)
  assert.equal(readWatch(s).complete,true)
  assert.equal(JSON.stringify({...s,events:s.events.filter(e=>!e.startsWith('nocturne/'))}),prior)
  const saved=importSave(exportSave(s),1)!
  assert.deepEqual(readWatch(saved),readWatch(s))
  assert.ok(ngPlus(saved,0,mode).events.includes('nocturne/5/7'))
  const replay=new NightWatch(saved,defaults(),()=>{},2)
  assert.equal(replay.place,'ship')
  pilot(replay).cross()
  assert.equal(readWatch(saved).complete,true)
  assert.equal(readWatch(saved).count,3)
}
for(const mode of ['story','normal','abyss'] as const)test('One continuous input run through both banks and all twelve lights • '+mode,()=>journey(mode))
test('A fall can be retried, and older and malformed records cannot enter a locked chapter',()=>{
  const s=fresh()
  s.flags={twin:true}
  s.events=['nocturne/9/7','nocturne/3/-1']
  assert.equal(new NightWatch(s,defaults(),undefined,4).place,'quay')
  s.events=['nocturne/3/1']
  const checkpoint=importSave(exportSave(s),0)!
  const w=new NightWatch(checkpoint,defaults())
  assert.equal(w.place,'under')
  const {play}=pilot(w)
  play('r157 82')
  assert.ok(w.failures>0)
  play('m 20')
  assert.equal(w.g.p.x,43)
  assert.equal(w.bits,1)
  assert.equal(w.g.p.hp,132)
  assert.equal(w.g.p.vials,1)
  assert.equal(w.movement,'waltz')
  assert.equal(readWatch(checkpoint).page,3)
})
test('A pulse fades after 5.4 seconds and a new press refreshes the platform',()=>{
  const w=new NightWatch(fresh(),defaults())
  const {play}=pilot(w)
  play('38 m a 583')
  assert.ok(w.stopped>0&&w.stopped<.15)
  play('a 90')
  assert.ok(w.stopped>.8)
  play('650')
  assert.equal(w.stopped,0)
  assert.equal(w.g.list.some(p=>p.kind==='bridge'&&p.active),false)
})
test('All three stubs restore resonance only when Fei connects her follow-up',()=>{
  for(const ok of [true,false]){
    const s=fresh()
    s.flags={twin:true,opened:true,safeHarbor:true}
    s.start={x:376,y:222}
    s.inventory.push('moon');s.charms=['moon'];s.savedMP=23
    s.events=[ok?'nocturne/5/7':'nocturne/5/5']
    const g=new Game(s)
    answer(g,g.mobs[0],'parry')
    assert.ok(g.partner?.strike)
    for(let i=0;i<20;i++)companionStep(g,DT)
    assert.equal(g.p.mp,23)
    for(let i=0;i<61;i++)companionStep(g,DT)
    assert.equal(g.p.mp,ok?28:23)
  }
})
