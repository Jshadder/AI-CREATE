const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({page,at,advance,tap,shot,width})=>{
  const px=n=>Math.round(n*width/480)
  const area={x:px(385),y:0,width:px(94),height:px(44)}
  const rooms=[['breakwater',92,222],['breakwater',688,118],['masts',591,165],
    ['lantern',216,222],['atrium',245,762],['atrium',241,403],['atrium',38,222],
    ['glassSteps',184,222],['lotus',220,196],['balance',219,492],['shutters',337,222],
    ['waylight',210,222],['haven',115,222],['echoCave',251,222],['stilts',731,222],['index',205,219],
    ['lightsea',407,180],['lens',196,512],['school',148,222],['customs',192,222]]
  for(const [j,[id,x,y]] of rooms.entries()){
    await at(({id,x,y,j})=>{
      begin(id,x,y,88,{charms:['chart'],flags:{opened:true,drift:true,wing:true,carp:true,thread:true,trace:true,wick:true,sawBoat:true}})
      if(g.room.id!==id)throw new Error('Missing room '+id)
      g.mobs=[];g.introTime=0
      if(j){
        for(const a of __dv.rooms){
          s.seen[a.id]=true
          for(let i=0;i<a.w/480;i++)for(let k=0;k<a.h/270;k++)s.map[(a.gridX+i)+','+(a.gridY+k)]=true
        }
        g.version++
      }
      if(g.duo)g.duo.fei.x=287
      p.x=x;p.y=y;g.camera.snap(p,g.room)
      a.draw()
    },{id,x,y,j})
    await shot(String(j).padStart(2,'0')+'-'+id,0,area)
    if([0,4,7].includes(j))await shot('wide'+j,0)
  }
  await at(()=>{begin('breakwater',216);advance(12);go('settings',{tab:3,index:2})})
  await shot('option',8)
  const state=()=>at(()=>[u.settings.minimap,u.settings.soundings])
  assert.deepEqual(await state(),[true,true])
  await tap('ArrowRight')
  assert.deepEqual(await state(),[true,false])
  await tap('ArrowRight')
  assert.deepEqual(await state(),[false,false])
  await tap('ArrowRight')
  assert.deepEqual(await state(),[true,true])
  await tap('Escape')
  await at(()=>go('play'))
  await advance(16)
  await page.mouse.click(px(427),px(25))
  await advance(3)
  assert.equal(await at(()=>u.top.view),'map')
  console.log('Dial / nearest rooms / no map / pointer / settings OK')
})
