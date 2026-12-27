import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Meter,Vitals} from '../src/vitals.ts'
import {Game} from '../src/game.ts'
import {fresh,exportSave,importSave} from '../src/save.ts'
import {DT,lerp} from '../src/math.ts'
import {Key,empty} from '../src/controls.ts'

test('Restoring 47 life paints a continuous rising front for about half a second',()=>{
 const a=new Meter('life',25,100)
 a.step(72,100,0)
 assert.equal(a.value,25)
 const marks=[]
 for(let i=0;i<120;i++){
  const before=a.value
  a.step(72,100,DT)
  assert(a.value>=before&&a.value<=72)
  if(a.numeral>25&&a.numeral<72)marks.push(a.numeral)
 }
 assert(new Set(marks).size>30)
 assert.equal(a.value,72)
 assert(!a.active)
})
test('A wound applies at once, holds an amber trail, and never rebounds',()=>{
 const a=new Meter('life',90,100)
 a.step(34,100,.04)
 assert.equal(a.numeral,34)
 assert.equal(a.echo,90)
 a.step(34,100,.27)
 assert(a.echo>34&&a.echo<90)
 const echo=a.echo
 a.step(22,100,.01)
 assert.equal(a.echo,echo)
 a.step(22,100,1)
 assert.equal(a.value,22)
 assert.equal(a.echo,22)
 a.step(96,100,.287)
 assert(a.value>22&&a.value<96)
 a.step(11,100,.01)
 assert.equal(a.numeral,11)
 assert.equal(a.echo,96)
 a.step(11,100,.94)
 assert.equal(a.value,11)
})
test('Presentation does not depend on refresh rate, including a second heal and a boss phase hit',()=>{
 for(const type of ['life','boss','enemy','resonance'] as const){
  const runs=[30,60,90,120,144,165,240].map(rate=>{
   const a=new Meter(type,30,100)
   const step=(v:number,t:number)=>{
    const n=Math.round(rate*t)
    for(let i=0;i<n;i++)a.step(v,100,t/n)
    return [a.value,a.echo,a.numeral,a.effect]
   }
   return [...step(72,.12),...step(77,.16),...step(24,.28),...step(24,.81)]
  })
  for(const row of runs)for(const [i,v] of row.entries())assert(Math.abs(v-runs[0][i])<1e-6)
 }
})
test('An actual flask changes combat, saving and vial stock before the HUD catches up',()=>{
 const s=fresh()
 s.flags.opened=true;s.savedHP=28
 const g=new Game(s)
 const v=new Vitals()
 v.init(g)
 g.step(DT,{...empty,press:Key.heal,held:Key.heal})
 assert(g.p.drink>0)
 for(let i=0;i<38;i++){g.step(DT);v.update(g,DT)}
 assert.equal(g.p.vials,1)
 assert.equal(g.p.hp,75)
 assert(v.life.numeral>28&&v.life.numeral<51)
 g.commit()
 assert.equal(importSave(exportSave(g.s),0)?.savedHP,75)
 v.update(g,1)
 assert.equal(v.life.numeral,75)
 const t=new Game(fresh(1))
 v.update(t,DT)
 assert.equal(v.life.numeral,100)
 assert.equal(v.life.effect,0)
})
test('Slow resonance regeneration never launches repeated pulse effects',()=>{
 const m=new Meter('resonance',68,68)
 m.step(28,68,.15)
 for(let i=1;i<=400;i++)m.step(28+i*.1,68,1/90)
 assert(!m.active)
 assert.equal(m.value,68)
})
test('Overhealing reports only the recovered amount and cannot consume a spare flask',()=>{
 const g=new Game()
 const p=g.p
 p.hp=98
 assert.equal(g.mend(10),2)
 assert.equal(g.pops[0].text,'+2')
 assert.equal(g.mend(6),0)
 assert(!g.useFlask())
 assert.equal(p.vials,2)
 assert.equal(g.pops.length,1)
 p.hp=90
 g.mend(2);g.mend(3)
 assert.equal(g.pops[0].text,'+7')
 assert.equal(g.pops.length,1)
})
test('Interrupted drinks never trigger a restoration and do not spend the dose',async()=>{
 const {hurtHero}=await import('../src/combat.ts')
 const s=fresh()
 s.flags.opened=true;s.savedHP=52
 const g=new Game(s)
 g.step(DT,{...empty,press:Key.heal,held:Key.heal})
 for(let i=0;i<18;i++)g.step(DT)
 assert(g.p.drink>0)
 g.p.inv=0
 assert(hurtHero(g,6,120,200,'test'))
 for(let i=0;i<72;i++)g.step(DT)
 assert(g.p.hp<52)
 assert.equal(g.p.vials,2)
 assert(g.remedyAt<0)
})

test('Pausing finishes a visible refill without advancing the clock, hostile bars or combat',()=>{
 const g=new Game(fresh())
 g.s.flags.opened=true
 g.p.hp=20
 const v=new Vitals()
 v.init(g)
 const enemy=g.mobs[0]
 assert.ok(enemy)
 g.mend(40)
 enemy.hp-=4
 v.update(g,1/60)
 const seconds=g.s.seconds,wait=v.enemies.get(enemy)!.age
 assert.ok(v.life.value<60&&v.life.value>20)
 for(let i=0;i<90;i++)v.updateHero(g,1/60)
 assert.equal(v.life.numeral,60)
 assert.equal(v.enemies.get(enemy)!.age,wait)
 assert.equal(g.s.seconds,seconds)
 g.s.charms.push('ruby')
 v.updateHero(g,1/60)
 assert.equal(v.life.limit,130)
 assert.equal(v.life.numeral,60)
 v.update(g,1/60)
 assert.ok(v.enemies.get(enemy)!.age>wait)
 assert.equal(v.life.numeral,60)
})
