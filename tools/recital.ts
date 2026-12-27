import {Recital,RecitalGame,kits,order,rounds,stopwatch} from '../src/recital.ts'
import {defaults} from '../src/save.ts'
import {Pilot} from '../tests/pilot.ts'
import {writeFileSync,mkdirSync} from 'node:fs'
import type {Difficulty} from '../src/model.ts'
export function play(run:Recital,action='auto'){
  const summary=[]
  while(!run.done){
    const g=new RecitalGame(run,defaults()),p=new Pilot()
    p.g=g;p.pattern=action
    const k=g.target,start=g.p.hp
    try{p.fight()}catch(e){if(!g.dead)throw e}
    summary.push({k,ok:!!g.outcome?.won,hp:start,hit:g.hitsTaken,rem:g.outcome?.health||0,idx:run.results.length-1,marks:g.outcome,ops:p.moves,parry:g.s.parries,duration:g.ticks,ratio:Math.round((g.boss?.hp||0)*100/(g.boss?.maxHP||1))})
  }
  return summary
}
if(process.argv[1]?.endsWith('recital.ts')){
 const mode=(process.argv[2]||'normal') as Difficulty
 const s=[]
 for(let kit=0;kit<kits.length;kit++){
   const run=new Recital(1,rounds.length-1,kit,mode)
   const stages=play(run)
   const combat=stages.map(({k,hit,rem,ok,parry,ratio,duration})=>k+' '+Math.round(duration/120)+'s '+(ok?rem+'HP':'lost '+ratio+'%')+' '+hit+' hits '+parry+' parries').join(' | ')
   console.log(kits[kit].name,stopwatch(run.total.ticks),run.total.injuries,run.complete,combat)
   s.push({stages,run})
 }
 mkdirSync('test-results',{recursive:true})
 writeFileSync('test-results/recital-'+mode+'.json',JSON.stringify(s))
}

