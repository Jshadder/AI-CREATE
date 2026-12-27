import {Pilot}from'../tests/pilot.ts'
import {overview}from'../src/game.ts'
import {world,rooms,treasures,memories,regionCells,mapAt}from'../src/world.ts'
import {writeFileSync,mkdirSync,readFileSync,readdirSync,statSync,existsSync}from'node:fs'
import {serialize,deserialize}from'node:v8'
import {seed as hash}from'../src/math.ts'
const directions=process.argv.slice(2)
const p=new Pilot(undefined,(process.env.MODE as any)||'normal')
p.verbose=process.env.QUIET!=='1'
// Optional per-chapter cache only for route authoring. The shipped tests
// and release checks always start from an empty save.
let lines:string[]=[]
const cached=!!process.env.CACHE
const marks=new Map<number,string>()
let count=0,base=p.g.random
const sig=cached?readdirSync('src').map(f=>statSync('src/'+f).mtimeMs).join(',')+statSync('tests/pilot.ts').mtimeMs:''
if(cached)mkdirSync('test-results/chapters',{recursive:true})
for(const a of directions){
 if(a.endsWith('.route'))lines.push(...readFileSync(a,'utf8').split('\n'))
 else lines.push(a)
 if(cached&&a.endsWith('.route')){
   const id=hash(sig+p.s.mode+lines.join('\n'))
   marks.set(lines.length,'test-results/chapters/'+id+'.bin')
 }
}
let step=0
if(cached){
 for(const [n,path] of [...marks].reverse()){
    if(!existsSync(path))continue
    const {g,calls,...rest}=deserialize(readFileSync(path))
    Object.assign(p,rest)
    const camera=p.g.camera
    Object.assign(camera,g.camera)
    Object.assign(p.g,g,{camera})
    for(let j=0;j<calls;j++)base()
    count=calls
    step=n
    break
 }
 p.g.random=()=>{count++;return base()}
}
try{
 for(const line of lines.slice(step)){
   step++
   const s=line.split('#')[0].trim()
   if(s)p.run(s)
   if(marks.has(step)){
     const {onSave,random,...g}=p.g
     writeFileSync(marks.get(step)!,serialize({...p,g,calls:count}))
   }
 }
 console.log('done:',p.summary(),p.menu)
 const s=p.s
 const a=overview(p.s)
 console.log(a,'items',s.names,'names',s.verses,'verses',s.sigils,'sigils',s.scales,'scales',s.shards,'shards','coins',s.coins)
 if(process.env.CHECK){
   const vis=(id:string)=>process.env.CHECK==='all'||process.env.CHECK!.split(',').some(k=>k===id||k===world[id].zone)
   for(const r of rooms)if(vis(r.id)){
     const missed=r.objects.filter(o=>['memory','cache','relic','rest','lever'].includes(o.kind)&&!(o.kind==='memory'?s.records.includes(o.value!):o.kind==='lever'?s.flags[o.value!]:s.flags[o.id]))
     if(missed.length)console.log(' -',r.id,...missed.map(o=>o.kind+'.'+(o.reward||o.value||o.id)+'@'+o.x))
   }
   console.log(s.inventory,s.charms,'rest visits',p.g.unlocked().length,'heal',s.health,s.vials,'ore',s.ore)
 }
 if(process.env.REPORT){
   console.log('rooms missing',rooms.filter(r=>!s.seen[r.id]).map(r=>r.id))
   console.log('cells missing',Object.keys(mapAt).filter(k=>!s.map[k]).map(k=>mapAt[k]+'@'+k))
   console.log('treasures missing',treasures.filter(o=>!s.flags[o.id]).map(o=>o.id+' '+o.reward+' '+o.x+','+o.y))
   console.log('notes missing',memories.filter(o=>!s.flags[o.id]).map(o=>o.value))
 }
 if(process.env.SAVE){
   mkdirSync('test-results',{recursive:true})
   writeFileSync('test-results/'+process.env.SAVE+'.json',JSON.stringify({seed:s.seed,mode:s.mode,ops:p.moves,route:p.route,result:s}))
   console.log(p.moves.length,'button actions saved')
 }
}catch(e){
 console.error('Line',step,lines[step-1],'\n'+String(e));process.exitCode=1
}

