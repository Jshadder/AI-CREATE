const run=require('./study.cjs'),path=require('node:path'),fs=require('node:fs')
const wanted=process.argv.slice(2)
const list=[
 ['warden',2,33,'hook'],['twin',1,30,'knives'],['twin',3,52,'phantom'],
 ['siren',1,38,'song'],['siren',3,58,'bubble'],['orchid',3,83,'rose'],
 ['scribe',1,35,'papers'],['keeper',4,67,'clock'],['eclipse',3,68,'tear'],
 ['anvil',2,42,'coal'],['alcyon',2,28,'quill'],['chilong',1,48,'gems'],
 ['anvil',3,13,'iron'],['orchid',1,13,'root'],['siren',2,16,'foam'],
 ['keeper',1,20,'pillar'],['chilong',3,28,'icicle'],['alcyon',4,14,'air'],['eclipse',2,19,'black'],
 ['eclipse',4,11,'last'],['twin',2,9,'line'],['prima',4,24,'strings'],['chilong',2,11,'cinder']
]
run(async({at,dir})=>{
  const result=[]
  await at(()=>{
    const s=__dv.fresh()
    s.flags.opened=true
    for(const room of __dv.rooms)if(room.boss)s.known[room.boss]=true
    begin('lantern',120,222,100,{known:s.known})
    u.settings.light=false;u.settings.quality='high'
    window.shotView=()=>{
      const image=document.createElement('canvas')
      image.width=u.canvas.width;image.height=u.canvas.height
      const ctx=image.getContext('2d')
      if(u.playing)ctx.drawImage(u.world.canvas,0,0,image.width,image.height)
      ctx.drawImage(u.canvas,0,0)
      return image.toDataURL('image/jpeg',.94)
    }
  })
  for(const [k,move,where,tag] of list){
    if(wanted.length&&!wanted.includes(tag))continue
    const view=await at(([k,move,where])=>{
      const list=['warden','orchid','anvil','siren','scribe','keeper','eclipse','prima','alcyon','chilong','twin']
      go('codex',{tab:1,index:list.indexOf(k),cache:{[k]:move,[k+move]:1}})
      u.accept()
      const r=u.top.rehearsal,d=r.g
      if(r.enemy.kind!==k)throw Error(k)
      d.p.inv=100
      let h=600
      while(--h&&(r.ready||r.enemy.state==='wind'))r.step()
      for(let i=0;i<where;i++)r.step()
      if(!h)throw Error('never launched '+k)
      a.draw()
      return [shotView(),d.shots.length,d.zones.length,d.fx.length]
    },[k,move,where])
    const [pic,...stats]=view
    fs.writeFileSync(path.join(dir,tag+'.jpg'),Buffer.from(pic.split(',')[1],'base64'))
    result.push([tag,...stats])
  }
  console.log('Checked',result.length,'moves in the bestiary')
  fs.writeFileSync(path.join(dir,'shots.json'),JSON.stringify(result))
}).catch(e=>{console.error(e);process.exitCode=1})
