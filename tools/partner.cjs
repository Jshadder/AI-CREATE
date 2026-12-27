const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,tap,advance,shot,page})=>{
 const keys=process.argv.slice(2)
 const wants=s=>!keys.length||keys.includes(s)
 if(wants('scenes')){
   await at(()=>{
     begin('breakwater',93,222)
     s.flags.opened=false;g.introTime=.001
     advance()
   })
   await shot('intro',50)
   await at(()=>{u.top.step=5;u.top.full=true;advance(2)})
   await shot('promise',72)
   await at(()=>begin('lantern',217,222,49,{flags:{oath:true,opened:true}}))
   await shot('restTogether',17)
   await tap('e')
   await shot('healed',17)
   await at(()=>{p.x=79;p.vx=0;advance(43)})
   await tap('e')
   await shot('promise2',65)
   await at(()=>begin('haven',374,222,69,{flags:{opened:true,oath:true,drift:true,plunge:true}}))
   await shot('boat',99)
   await at(()=>{begin('mirror',447,222,182,{level:11,health:6,flags:{parted:true,sawBoat:true,thread:true,drift:true}})
     s.seen['boss.twin']=false;advance(36)
     u.top.step=4;u.top.full=true})
   await shot('duel',33)
 }
 if(wants('pair')){
   await at(()=>begin('breakwater',93,222))
   await shot('together',25)
   await page.keyboard.down('d')
   await advance(61)
   await shot('run',0)
   await advance(17)
   await page.keyboard.down('Space')
   await shot('leap',26)
   await page.keyboard.up('Space')
   await advance(12)
   await page.keyboard.down('j')
   let index=0
   for(let i=0;i<118;i++){
     await advance(1,false)
     const t=await at(()=>g.partner?.strike?.time??0)
     if(t>=[.016,.151,.225,.295,.446,.538][index]){
       await shot('cut'+index,0)
       if(index===1)await page.keyboard.up('d')
       index++
       if(index===6)break
     }
   }
   await page.keyboard.up('d');await page.keyboard.up('j')
   console.log('Strike',await at(()=>[p.x,p.y,g.partner?.x,s.flags.paired]))
   assert(index===6,'The wing must answer a hero strike')
   await shot('recover',41)
 }
 if(wants('bell')){
   await at(()=>begin('customs',140,222,117,{health:3,flags:{oath:true,opened:true}}))
   await page.keyboard.down('d');await page.keyboard.down('j')
   for(let i=0;i<210;i++){
     await advance(1,false)
     if(await at(()=>g.partner?.strike?.time>.215)){
       await shot('twoAtBell',0)
       break
     }
   }
   await page.keyboard.up('d');await page.keyboard.up('j')
   await shot('reset',27)
 }
})
