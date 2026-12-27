import { Game } from '../src/game.ts'
import { Pilot,seed } from '../tests/pilot.ts'
import { fresh } from '../src/save.ts'
import { rooms } from '../src/world.ts'
import { bosses,hpMax,mpMax,flaskMax,atk } from '../src/catalog.ts'
import type { Difficulty,Gear,Save,Weapon,Art,BossKind } from '../src/model.ts'
const layouts:Record<BossKind,[number,Weapon,Art,number,number,number]>={
  warden:[2,'fork','tide',0,1,0],
  orchid:[4,'fork','tide',0,1,0],
  anvil:[5,'fork','petal',1,1,1],
  siren:[7,'dirge','ember',1,2,1],
  scribe:[10,'fork','petal',2,2,1],
  twin:[9,'dirge','petal',1,3,1],
  keeper:[13,'fork','petal',2,3,1],
  prima:[11,'dirge','petal',2,3,1],
  alcyon:[11,'dirge','petal',2,3,1],
  eclipse:[15,'glass','mirror',2,4,1],
}
export function duel(k:BossKind,pattern:string='auto',mode:Difficulty='normal',offset=0,config:Partial<Save>={}){
 const room=rooms.find(r=>r.boss===k)!
 const [level,weapon,art,rank,health,vials]=layouts[k]
 const s=fresh(0,mode)
 Object.assign(s,{seed:seed+offset,current:room.id,level,weapon,art,rank:{[weapon]:rank},health,vials,shards:Math.floor(level*.4),soul:Math.floor(level*.24),start:{x:k==='keeper'||k==='siren'||k==='twin'?room.w-18:18,y:222}},config)
 if(k!=='warden')s.flags.drift=true
 if(level>=5&&k!=='orchid')s.flags.wing=true
 if(level>=7)s.flags.plunge=true
 if(level>11)s.flags.chime=true
 if(k==='prima')s.flags.trace=true
 s.savedHP=hpMax(s);s.savedMP=mpMax(s);s.savedVials=flaskMax(s)
 const p=new Pilot(s)
 p.pattern=pattern
 const total=p.boss!.maxHP
 let ok=false,err=''
 try{p.run('boss');ok=true}catch(e){err=String(e)}
 return {ok,time:Number((p.tick/120).toFixed(2)),hp:p.p.hp,damage:p.damage,hits:p.hits,parry:s.parries,left:p.boss?.hp||0,total,err}
}
if(process.argv[1]?.endsWith('arena.ts')){
 const pats=(process.argv[2]||'auto basic heal magic').split(' ')
 const mode=process.argv[3]||'normal'
 const loops=Number(process.argv[4]||1)
 for(const name in layouts){
   let row=[]
   for(const pat of pats){
     let tests=[]
     for(let i=0;i<loops;i++)tests.push(duel(name as BossKind,pat,mode as Difficulty,i))
     const avg=(k:'time'|'damage'|'hits'|'parry'|'left')=>Math.round(tests.reduce((a,b)=>a+b[k],0)/loops)
     row.push(pat+' '+tests.filter(a=>a.ok).length+'/'+loops+'('+avg('time')+'s, -'+avg('damage')+', parry '+avg('parry')+' left '+avg('left')+')')
     if(process.env.DETAIL)console.log(tests[0])
   }
   console.log(name.padEnd(9),row.join('   '))
 }
}

