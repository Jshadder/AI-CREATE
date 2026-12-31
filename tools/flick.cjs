// Queued directional strokes using physical browser events and Gamepad API.
const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({page,at,shot,advance})=>{
  await at(require('./pad.cjs').install)
  const samples=await at(()=>{
    const result=[]
    for(const profile of ['dpad','stick'])for(const fps of [30,50,60,90,120,144]){
      for(const x of [-1,1])for(const y of [-1,1]){
        sensor.set(0)
        begin('breakwater',180,222)
        g.mobs=[]
        u.settings.auto=false
        advance(6,false)
        const turn=(key=0,axis=[0,0])=>{
          sensor.pad.axes[0]=axis[0]
          sensor.pad.axes[1]=axis[1]
          sensor.set(key)
          a.advance(1/fps,false)
        }
        turn(1<<2)
        for(let i=1;i<Math.ceil(fps*.151);i++)turn()
        if(profile==='stick')turn(4,[x*.79,y*.68])
        else turn(4|1<<(y<0?12:13)|1<<(x<0?14:15))
        for(let i=0;i<Math.ceil(fps*.123);i++)turn()
        result.push([profile,fps,x,y,p.swing?.dir,p.swing?.kind,p.aimY,p.swingCount])
      }
    }
    return result
  })
  for(const n of samples){
    assert.equal(n[4],n[2],JSON.stringify(n))
    assert.equal(n[5],n[3]<0?'upper':'low',JSON.stringify(n))
    assert.deepEqual(n.slice(-2),[0,2],JSON.stringify(n))
  }
  for(const [vertical,kind] of [['w','upper'],['s','low']]){
    await at(()=>{begin('mirrorhall',209,222);advance(19,false)})
    for(const key of [vertical,'a','j'])await page.keyboard.down(key)
    for(const key of ['j','a',vertical])await page.keyboard.up(key)
    await advance(3)
    assert.deepEqual(await at(()=>[u.top.view,p.swing?.kind,p.swing?.dir,u.pad.held]),['play',kind,-1,0])
    await shot(kind,3)
  }
  console.log('PASS',samples.length,'stick/D-pad taps at 30–144Hz and keyboard rollover on the glass prompt')
})
