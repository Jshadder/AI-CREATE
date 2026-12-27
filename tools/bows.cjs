// Inspect landing, silhouette and dissolve in the same arena and view as
// live gameplay. The setup skips through to the last blow, never the coda.
const run=require('./study.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
const {patterns}=require('../src/boss.ts')
const list=process.argv.slice(2)
run(async({at,dir})=>{
  for(const name of list.length?list:Object.keys(patterns)){
    const q=await at(([name,scale])=>{
      const r=__dv.rooms.find(z=>z.boss===name)
      begin(r.id,205,222,132,{level:15,soul:3,health:4})
      g.beginBoss()
      const m=g.boss
      p.inv=16;p.y=128;p.grounded=false;p.floor=null;p.vy=-41;p.pose='falling'
      m.x=281;m.hp=0;m.dead=true
      g.onBossFall(m)
      const photos={}
      const stamps=[.072,.32,.77,1.379]
      for(let j=0;j<156;j++){
        advance(1,false)
        if(!stamps.length||m.dying<stamps[0])continue
        const time=stamps.shift()
        a.draw()
        const im=document.createElement('canvas')
        im.width=480*scale;im.height=270*scale
        const b=im.getContext('2d')
        b.imageSmoothingQuality='high'
        for(const plane of [u.world.canvas,u.canvas])b.drawImage(plane,0,0,im.width,im.height)
        photos[Math.round(time*1000)]=im.toDataURL('image/jpeg',.96).split(',')[1]
      }
      return {photos,grounded:p.grounded,endY:m.y}
    },[name,process.env.THUMB?1:3])
    assert.equal(Object.keys(q.photos).length,4,name)
    assert(q.grounded&&Math.abs(q.endY-222)<.1,name+' failed to land')
    for(const [t,pic] of Object.entries(q.photos))fs.writeFileSync(dir+'/'+name+'_'+t+'.jpg',Buffer.from(pic,'base64'))
    console.log(name+' OK')
  }
})
