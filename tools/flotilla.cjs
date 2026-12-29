// Reproducible paper-boat, parcel, cross-cut and journal captures.
const run=require('./study.cjs'),assert=require('node:assert/strict')
const entries=process.argv.slice(2)
const wants=k=>!entries.length||entries.includes(k)
run(async({at,shot,advance,tap,page})=>{
 const flags={sentLamp:true,wick:true,drift:true}
 if(wants('trail')){
   for(const [id,x,y] of [['vespers',680,222],['masts',386,222],['atrium',95,492]]){
     await at(([id,x,y,flags])=>{
       begin(id,x,y,97,{flags})
       g.tip.time=0;g.settings.hint=false
     },[id,x,y,flags])
     await shot(id,24)
     if(id!=='vespers')continue
     for(const k of ['ArrowLeft','j','Space'])await page.keyboard.down(k)
     for(const [i,n] of [31,44,42,53].entries())await shot('west'+i,n)
     for(const k of ['ArrowLeft','j','Space'])await page.keyboard.up(k)
     assert.equal(await at(()=>s.flags.oarWest),true)
     await shot('read',33)
   }
 }
 if(wants('parcel')){
   await at(flags=>{begin('lantern',269,222,89,{flags});g.settings.hint=true;go('journal',{index:2})},flags)
   await shot('diary',17)
   await at(()=>{go('play');Object.assign(s.flags,{oarSky:true,oarWest:true,oarSalt:true})})
   await shot('pier',24)
   await tap('e')
   await shot('post1',67)
   assert.equal(await at(()=>u.top.view),'dialogue')
   await tap('Enter');await advance(30)
   await shot('post2',85)
   await tap('Escape')
   await shot('scissors',58)
   assert.equal(await at(()=>u.top.view),'get')
   await at(()=>go('inventory',{index:1}))
   await shot('shelf',27)
   await tap('i')
   assert.equal(await at(()=>u.top.brass?.weapon),'snips')
   await shot('demo',71)
   await shot('shears',13)
   await shot('cross',7)
   await shot('midcut',12)
   await shot('heel',7)
   await shot('recover',8)
 }
})
