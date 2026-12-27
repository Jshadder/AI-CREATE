const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,shot,tap,advance})=>{
  await at(()=>{
    begin('lantern',207)
    p.x=g.room.objects.find(o=>o.kind==='rest').x
  })
  await shot('focus',28)
  assert.equal(await at(()=>g.prompt()),'点亮灯台')
  await at(()=>{p.hp=42})
  await tap('e')
  await shot('awakening',17)
  await shot('awoken',61)
  assert.equal(await at(()=>g.prompt()),'休息与记录')
  await at(()=>{s.flags['rest.atelier']=true;g.toasts.length=0})
  assert.equal(await at(()=>g.prompt()),'休息与传送')
  await at(()=>{
    g.toast('合击 · 回声','佩戴月蚀怀表。格返或贴身闪避后，绯会跟上一剑。','moon',5,'#ffd7b2')
    g.toast('神秘的信件','钟塔上的人似乎在等你。','moon')
  })
  await shot('gifts',19)
  await at(()=>{begin('breakwater',221,222,51);p.x=190})
  await advance(25)
  await tap('q')
  await shot('flask',20)
  await at(()=>{
    begin('customs',173,222,100,{flags:{drift:true,chime:true,opened:true}})
    advance(82)
    Object.assign(g.boss,{state:'wind',next:.65,act:0,glow:1,time:.235,anim:'wind'})
    p.streak=17;p.noteTime=1.55
  })
  await shot('wind',4)
  await at(()=>{
    Object.assign(g.boss,{state:'wind',next:.72,act:1,glow:2,time:.43,anim:'raise'})
    p.streak=20;p.noteTime=1.749
    const x=g.boss.x,y=g.boss.y-105
    g.pop(x,y,'◆ 132','#ffdf76',13,12,.57)
    g.pop(x,y,'58','#fff9f0',9,-12,.57)
    g.pop(x,y,'4','#c7f78a',9,5,.57)
    g.pop(x-35,y,'合击','#ffcd97',9.1,-6)
    g.pop(x,y,'6','#fff9f0',9,6,.57)
    g.pop(p.x,p.y-48,'格返','#ffe5a5',11)
    g.gainNumber(p.x,p.y-56,4,'hp')
    g.gainNumber(p.x+11,p.y-48,11,'mp')
  })
  await shot('volley',5)
  await shot('recede',10)
  await at(()=>{u.settings.hint=false;g.boss.state='wind';g.boss.time=0;g.boss.next=.64})
  await shot('silent',3)
  await at(()=>{
    u.settings.hint=true
    begin('masts',290,222,100)
    p.streak=4;p.noteTime=.85
    g.mobs=g.mobs.slice(0,1)
    const m=g.mobs[0]
    Object.assign(m,{x:352,y:222,hp:Math.ceil(m.maxHP*.7),state:'recover',next:1,stun:.32})
    g.pop(m.x,143,'◆ 22','#ffdf76',13,5,.57)
    g.pop(m.x,143,'10','#fff9f0',9,8,.57)
  })
  await shot('ordinary',4)
  await at(()=>{
    g.pops.length=0
    for(const x of [2,238,474])for(let i=0;i<8;i++)g.pop(x,26,i%3===1?'◆ 528':i===7?'格挡':String(10+i),i%3===1?'#ffdf76':'#fff9f0',i%3===1?13:9,(i%2?1:-1)*7,.57)
  })
  await shot('wall',4)
  console.log('Interaction, recovery, chime chain, both tell classes and number groups at walls rendered')
})
