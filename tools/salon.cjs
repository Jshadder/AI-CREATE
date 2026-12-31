// Render the player's actual movement on the private practice floor.
// Each row has preparation, first hit, accents, extension and release.
const run=require('./study.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const kit=['fork','needle','sabre','dirge','coral','baton','bluefin','tutor','reed','snips','glass']
run(async({at,tap,dir})=>{
  await at(list=>{begin('breakwater',210,222,76,{inventory:[...list,'tide']});advance(16);go('inventory')},kit)
  for(const [i,k] of kit.entries()){
    await at(i=>{u.select(i);a.draw()},i)
    await tap('i')
    const data=await at(({normal,mirror})=>{
      const h=u.top.brass
      h.again()
      const {g}=h,p=g.p
      g.mobs=[]
      p.x=240;p.face=mirror?-1:1;h.shots=999
      const sheet=document.createElement('canvas')
      sheet.width=7*345;sheet.height=261
      const ctx=sheet.getContext('2d')
      const key=normal?32:4194304
      let column=0
      for(let t=0;t<76&&column<7;t++){
        h.step({axis:0,held:0,press:t?0:key,release:0})
        const f=p.swing?p.swing.t/p.swing.duration:p.parry?1-p.parry/.5:1
        if(f<[0,.194,.343,.481,.64,.843,1][column])continue
        a.draw()
        let source=0
        for(const el of [u.world.canvas,u.view.canvas]){
          const r=el.width/480
          ctx.drawImage(el,Math.round((240-(mirror?77:38))*r),Math.round(144*r),Math.round(115*r),Math.round(87*r),column*345,0,345,261)
          source++
        }
        column++
      }
      return {count:column,k:h.weapon,png:sheet.toDataURL()}
    },{normal:!!process.env.CUT,mirror:!!process.env.LEFT})
    assert.equal(data.count,7)
    assert.equal(data.k,k)
    fs.writeFileSync(path.join(dir,i.toString().padStart(2,'0')+'-'+k+'.png'),Buffer.from(data.png.split(',')[1],'base64'))
    await tap('Escape')
  }
  console.log('77 poses inspected in practice')
})
