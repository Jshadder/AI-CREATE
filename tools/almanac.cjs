const run=require('./study.cjs'),{install,steps}=require('./pad.cjs')
run(async({at,page,shot})=>{
  await at(()=>begin('lantern',184,222,97))
  await page.evaluate(install);await page.evaluate(steps)
  await at(()=>{
    const {tap,moveTo,update,ok,tab}=checks
    update(0);tap(9);moveTo(3);tap(0)
    ok(u.top.view==='journal','open journal')
    tab(2)
    ok(u.listCount===3,'do not name undiscovered places')
    moveTo(2);tap(0)
    ok(u.top.view==='map'&&s.map[u.top.x+','+u.top.y],'known landing')
    tap(1)
    ok(u.top.view==='journal'&&u.top.index===2,'back to district')
    const dock=__dv.world.docks,o=dock.objects.find(v=>v.reward==='name')
    s.charms=['chart']
    s.flags['rest.lantern']=true
    window.target=[dock.gridX+Math.floor(o.x/480),dock.gridY+Math.floor((o.y-2)/270)]
    s.map[target.join(',')]=true
    for(const r of __dv.rooms)if(r.zone==='quay')for(const pick of r.objects)if(pick!==o&&['cache','relic'].includes(pick.kind))s.flags[pick.id]=true
    a.draw()
  })
  await shot('compass')
  await at(()=>{
    const {tap,moveTo,update,ok,tab}=checks
    tap(0)
    ok(u.top.view==='map'&&u.top.x===target[0]&&u.top.y===target[1],'missed object position')
    tap(1);tab(0)
    ok(u.top.index===0,'main quest')
    s.flags.oath=true;a.draw()
  })
  await shot('intro')
  await at(()=>{
    const {moveTo}=checks
    moveTo(u.listCount-1)
  })
  for(const name of ['friend','warden','sawBoat','parted','twin','safeHarbor']){
    await at(name=>{
      if(name!=='friend')s.flags[name]=true
      a.draw()
      checks.moveTo(u.listCount-1)
    },name)
    await shot(name,3)
  }
  await at(()=>{
    const {tap,ok}=checks
    tap(3)
    ok(u.top.view==='tickets','play the night')
    tap(1)
    ok(u.top.view==='journal','back to friend')
  })
  console.log('PASS opening, known landing, compass, friendship progression, prequel, and stack return')
}).catch(e=>{console.error(e);process.exitCode=1})
