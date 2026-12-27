const run=require('./study.cjs'),assert=require('node:assert/strict')
const list=['tide','petal','ember','hymn','squall','mirror']
run(async({at,tap,shot,advance})=>{
 for(const [i,name] of list.entries()){
   await at(([name,list])=>{
     begin('breakwater',162,222,100,{inventory:['fork',...list],art:name,flags:{drift:true,opened:true}})
     advance(27)
   },[name,list])
   await tap('u')
   await shot(name,4)
   assert.equal(await at(()=>g.fx.find(f=>f.kind==='seal')?.variant),i)
   await shot(name+'2',11)
   await shot(name+'3',7)
 }
 await at(()=>go('inventory',{tab:1,index:3}))
 await shot('score',27)
 await at(()=>{
   begin('docks',156,222,80,{inventory:['fork','squall'],art:'squall',flags:{drift:true,opened:true}})
   g.newArea=0;g.roomTitle=0;advance(5)
 })
 await tap('u')
 await shot('deflect',10)
 await shot('deflect2',23)
 console.log('All six cast seals, gear and wind barrier OK')
})
