const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,shot,advance})=>{
 for(const [start,room,type] of [
   ['breakwater','masts','door'],['breakwater','oldstairs','lift'],['oldstairs','breakwater','lift'],
   ['breakwater','atrium','warp'],['masts','breakwater','respawn'],
   ['breakwater','haven','ferry'],['haven','breakwater','ferry']
 ]){
   const title=type+'-'+room
   const n=await at(([start,room,type])=>{
     begin(start,201,222)
     const l=__dv.world[room].objects.find(o=>o.kind==='rest')
     g.cross(room,l?.x||153,l?.y||222,1,type)
     return Math.ceil(g.travel.duration*60)
   },[start,room,type])
   await advance(Math.floor(n/2))
   await shot(title,0)
   const result=await at(n=>{
     const q=g.travel
     const answer=[q.origin,q.destination,q.reason]
     advance(n)
     return [...answer,g.room.id,!!g.travel]
   },Math.ceil(n/2)+1)
   assert.deepEqual(result,[start,room,type,room,false])
 }
 console.log('PASS 7 passages, 5 cuts and both directions')
})
