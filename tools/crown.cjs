const assert=require('node:assert/strict')
const run=require('./study.cjs')
run(async({at,shot,width})=>{
  const hud={x:Math.round(width*.125),y:Math.ceil(width*222/480),width:Math.round(width*.75),height:Math.floor(width*47/480)}
  await at(()=>{
    begin('customs',176,222,100,{flags:{drift:true,opened:true},charms:['lark']})
    advance(86)
    Object.assign(g.boss,{state:'wind',next:.65,act:0,glow:1,time:.15,anim:'wind',stagger:.89,armor:1})
    p.inv=100
  })
  await shot('signal',17)
  await at(()=>{g.boss.stagger=1})
  await shot('shield',2,hud)
  await at(()=>{
    const b=g.boss
    b.hp=Math.ceil(b.maxHP*.61);b.armor=0
  })
  await shot('opening',5)
  assert(await at(()=>g.boss.stunnedBy==='balance'))
  await shot('opening2',21,hud)
  await shot('opening3',16,hud)
  await at(()=>{Object.assign(g.boss,{stun:.367,stagger:.45,stunnedBy:'parry',state:'recover'})})
  await shot('mirror',9,hud)
  await at(()=>{
    begin('heart',171,222,100,{flags:{drift:true,wing:true,opened:true}})
    advance(90)
    Object.assign(g.boss,{state:'wind',next:.68,act:3,glow:2,time:.25,stagger:.71,armor:1})
  })
  await shot('sun',13)
  await at(()=>{
    begin('mirror',166,222,169,{level:8,flags:{drift:true,wing:true,thread:true,oath:true,opened:true}})
    g.bossArrival=0
    g.fightTime=2;g.fight=true
    Object.assign(g.boss,{state:'wind',next:.63,act:1,glow:2,time:.23,stagger:.51,armor:1})
  })
  await shot('twin',7)
})
