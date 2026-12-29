// Fixed camera, paired player cases. Run on the development build.
const run=require('./study.cjs')
const list=process.argv.slice(2)
const show=id=>list.length===0||list.includes(id)
run(async({at,tap,shot,page,advance})=>{
 const views=[
  ['lowbell',366],['undertow',206],['lockshop',147],['swallows',401],['chainwalk',305],
  ['glassSteps',374],['brassKey',218],['needleStreet',43],['shutters',147],
  ['ironKey',315],['tidalCut',409,162],['hinge',210],['inside',177],['abacus',67],['orchards',671,142]]
 for(const [id,x,y=222] of views){
   if(!show(id))continue
   await at(([id,x,y])=>{
     begin(id,x,y,125,{level:7,health:3,flags:{drift:true,twin:true,safeHarbor:true,keeper:true,spareRoom:true}})
     p.inv=1e3
     if(g.duo){g.duo.fei.x=g.duo.plan.way>0?38:445;g.duo.fei.face=p.face=g.duo.plan.way}
   },[id,x,y])
   await shot(id,44)
   if(id==='inside'){
     await at(()=>{p.x=221;s.flags.silverBit=s.flags.brassBit=true;advance(4)})
     await shot('visit')
     await tap('e')
     await shot('bell',55)
     await at(()=>{u.top.step=5})
     await shot('firstHome',52)
     await tap('Escape')
     await shot('welcome',28)
   }
   if(id==='chainwalk'||id==='shutters'){
     await tap('u')
     const dir=id==='chainwalk'?'ArrowLeft':'ArrowRight'
     await page.keyboard.down(dir);await advance(id==='chainwalk'?12:55)
     await page.keyboard.down('Space');await shot(id+'Jump',14)
     await page.keyboard.up('Space');await advance(29)
     await page.keyboard.up(dir);await advance(12)
     await page.keyboard.down('j')
     await shot(id+'Sword',6)
     await page.keyboard.up('j')
   }
   if(id==='swallows'){
     await tap('u')
     await page.keyboard.down('ArrowLeft');await advance(111)
     await page.keyboard.up('ArrowLeft');await advance(9)
     await page.keyboard.down('j');await shot('hitSun',6)
     await page.keyboard.up('j');await advance(16)
     await tap('u');await shot('settle',18)
   }
 }
})
