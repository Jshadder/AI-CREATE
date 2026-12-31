const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,shot,tap,advance,page})=>{
  await at(()=>{
    begin('breakwater',139)
    for(let i=0;i<=4;i++)s.map[i+',6']=true
    s.seen.lantern=s.seen.masts=true
    g.newArea=3.18
  })
  await shot('emerge',14)
  await shot('landmark',27)
  await advance(171)
  await tap('Tab')
  await shot('origin',18)
  for(let i=0;i<4;i++)await tap('ArrowRight')
  await tap('o')
  await shot('path',8)
  assert.equal(await at(()=>s.bearing),'4,6')
  await tap('Tab')
  await shot('guidance',43)
  await at(()=>{p.x=679;p.y=222})
  await shot('edge',11)
  await tap('Tab')
  await tap('o')
  assert.equal(await at(()=>s.bearing),'')
  await at(()=>{
    const pad=window.pad={id:'DualSense',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true})
    window.hit=n=>{
      for(const active of [true,false]){
        pad.buttons[n].value=+active;pad.buttons[n].pressed=active;advance()
      }
    }
    hit(15);hit(15);hit(15);hit(6)
  })
  assert.equal(await at(()=>s.bearing),'4,6')
  await shot('ps',96)
  await at(()=>hit(8))
  await at(()=>{g.enter('lantern',120,222);g.newArea=0;g.roomTitle=2.1})
  await shot('landed',32)
  assert.equal(await at(()=>s.bearing),'')
  await at(()=>{
    Object.assign(s.flags,{drift:true,wing:true,chime:true,carp:true,trace:true,thread:true,twin:true})
    for(const r of __dv.rooms){
      s.seen[r.id]=true
      for(let y=0;y<r.h/270;y++)for(let x=0;x<r.w/480;x++)s.map[(r.gridX+x)+','+(r.gridY+y)]=true
      for(const o of r.objects)if(o.kind==='rest')s.flags[o.id]=true
    }
    go('map',{x:4,y:6})
  })
  await shot('map',24)
  await at(()=>{hit(2);advance(10)})
  assert.equal(await at(()=>u.top.full),true)
  await shot('section',14)
  await at(()=>go('travel',{index:9}))
  await shot('warp',15)
  for(const [z,j] of Object.entries({quay:0,nave:1,garden:2,foundry:3,reef:4,library:5,tower:6,opera:7,zephyr:8,palace:9,deep:10,lamplit:11})){
    await at(z=>{
      go('play')
      const r=__dv.rooms.find(a=>!a.boss&&a.zone===z&&a.objects.find(o=>o.kind==='rest'))||__dv.rooms.find(a=>!a.boss&&a.zone===z)
      const o=r.objects.find(o=>o.kind==='rest')
      g.enter(r.id,o?.x||93,o?.y||222)
      g.newArea=3.18;g.mobs=[]
    },z)
    await shot('entry-'+z,53)
  }
  const tapOn=async(x,y)=>at(([x,y])=>{
    const f=u.frame,r=f.getBoundingClientRect()
    for(const type of ['pointerdown','pointerup']){
      f.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:14,clientX:r.left+x*r.width/480,clientY:r.top+y*r.height/270,bubbles:true,cancelable:true}))
      advance()
    }
  },[x,y])
  await at(()=>{
    begin('breakwater',72)
    s.map['1,6']=true
    go('map',{x:0,y:6})
  })
  await tapOn(41,127)
  await tapOn(365,55)
  assert.equal(await at(()=>s.bearing),'1,6')
  await shot('touchGuide',94)
  await tapOn(365,55)
  assert.equal(await at(()=>s.bearing),'')
  await tapOn(439,55)
  assert.equal(await at(()=>u.top.full),true)
  console.log('Course persisted during travel and cleared at a visited destination, all 12 area titles, map and PS controller passed.')
})
