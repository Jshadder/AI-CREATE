// Stable camera and input samples for the lantern route and its two
// timing branches. Requires a local development build.
const run=require('./study.cjs')
const keys=process.argv.slice(2)
const wants=k=>!keys.length||keys.includes(k)
run(async({at,shot,advance,tap,page})=>{
 const scenes=[
  ['violetWay',281,164],['waylight',173,222],['undersill',291,222],
  ['copperwalk',128,222],['wickwell',119,492],['lens',331,359],
  ['racemes',823,222],['vellum',328,222],['anneal',142,222],
  ['lightsea',528,222],['reedpool',337,222],['lamproom',262,222],
  ['iris',404,222],['promontory',136,222],['sunsetRail',755,222],['skypond',427,222]]
 for(const [name,x,y] of scenes){
   if(!wants(name))continue
   await at(([id,x,y])=>{
      begin(id,x,y,118,{health:1,level:6,flags:{oath:true,drift:true,wick:!['violetWay','waylight','undersill','copperwalk'].includes(id)}})
      s.seen['hint.'+id]=true;p.inv=100
      if(id==='iris')g.bossArrival=999
   },[name,x,y])
   await shot(name,37)
 }
 if(wants('duel')){
   await at(()=>{
     begin('iris',393,222,128,{health:5,level:6,flags:{oath:true,drift:true,wick:true}})
     delete s.seen['boss.lampholder']
   })
   await shot('portrait',72)
   await tap('Escape')
   await shot('mask',23)
   await at(()=>{window.b=g.boss;p.inv=300})
   for(const [name,n,shift] of [
      ['cut',33],['dive',22],['glide',38],['pin',51],['tall',34],['bury',24],
      ['fan',86],['crane',36],['flicker',74],['threat',33],
      ['taut',27],['snip',32],['broken',37,1],['spread',11],
      ['binding',71],['net',32],['blaze',28],['starcut',15]
   ]){
     if(shift)await at(()=>{b.hp=Math.floor(b.maxHP*.39)})
     await shot(name,n)
     console.log(name,await at(()=>[b.state,b.act,b.phase,b.time.toFixed(2),g.lamps.thread?.light.x]))
   }
 }
 if(wants('finish')){
   await at(()=>{
     begin('iris',118,222,128,{health:4,level:9,flags:{oath:true,drift:true,wick:true}})
   })
   await advance(107)
   await at(()=>{
     const m=g.boss
     m.hp=0;m.dead=true;g.onBossFall(m)
   })
   for(const name of ['victory','sinking','fallen','remains','ash','ends'])await shot(name,25)
 }
 if(wants('foes')){
   for(const [id,x,tag] of [['racemes',169,'dart'],['violetWay',709,'wax']]){
     await at(([id,x])=>{
       begin(id,x,222,139,{health:3,level:8,flags:{oath:true,drift:true,wick:true}})
       p.inv=99
       window.foe=g.mobs[0]
       foe.cooldown=0
       g.time=4
     },[id,x])
     for(const [n,delay] of (tag==='dart'?[13,12,11,13,15,19,17,19]:[13,16,11,9,14,13,5,19]).entries()){
       await shot(tag+n,delay)
       console.log(tag,n,await at(()=>[foe.state,foe.time.toFixed(2),Math.round(foe.x),Math.round(foe.y)]))
     }
     await at(()=>{foe.hp=1;p.x=foe.x-25;p.y=foe.y;p.face=1})
     await tap('j')
     for(let i=0;i<3;i++)await shot(tag+'fall'+i,10)
   }
 }
 if(wants('window')){
   await at(()=>begin('waylight',302,222,80,{flags:{oath:true,drift:true}}))
   await advance(32);await tap('e');await shot('window',52)
   await tap('Enter');await advance(12);await tap('Enter')
   await shot('window2',42)
 }
 if(wants('offer')){
   for(const [name,x,away] of [['watch',507,false],['sooner',531,true]]){
     await at(([x,away])=>{
       begin('skypond',x,222,87,{level:9,flags:{oath:true,drift:true,wick:true,lampholder:true,parted:away}})
       g.after('raiseLamp')
     },[x,away])
     await shot(name+'0',9);await shot(name+'1',19)
     if(!away){await shot(name+'2',31);await shot(name+'3',42)}
     await tap('e')
     await shot(name+'4',5);await shot(name+'5',15)
     await shot(name+'6',30);await shot(name+'7',52)
   }
 }
 if(wants('send')){
   await at(()=>{
     begin('skypond',481,222,87,{level:9,flags:{oath:true,drift:true,wick:true,lampholder:true}})
     g.after('raiseLamp')
   })
   await shot('writing',52);await shot('finish',52);await tap('e')
   await shot('release',49)
   await shot('gold',37)
   await shot('story',129)
 }
 if(wants('leap')){
   await at(()=>{
     begin('racemes',594,222,86,{flags:{oath:true,drift:true,wick:true}})
     g.p.face=-1
   })
   await advance(32);await page.keyboard.down('a');await page.keyboard.down('k');await page.keyboard.down('j')
   await shot('approach',13);await shot('catch',9);await shot('sail',7);await shot('response',10)
   await shot('second',25);await shot('third',26)
   await page.keyboard.up('j');await page.keyboard.up('k');await page.keyboard.up('a')
   console.log(await at(()=>[g.lamps.hits,g.p.x,g.p.y,s.flags.petalKey]))
 }
}).catch(e=>{console.error(e);process.exitCode=1})
