const run=require('./study.cjs'),assert=require('node:assert/strict')
const cases=[
 ['longcanal',241,147,'ceramic'],['casting',205,222,'glass'],
 ['rosarium',132,222,'seal'],['wardrobe',128,222,'wall'],
 ['cascade',231,546,'ceramic']
]
run(async({at,advance,shot})=>{
  for(const [id,x,y,kind] of cases){
    if(process.argv[2]&&!process.argv.slice(2).includes(id))continue
    await at(([r,x,y])=>{
      begin(r,x,y,110,{flags:{opened:true,chime:true,plunge:true,carp:true}})
      g.mobs=[]
      window.obstacle=g.list.find(s=>s.breakable)
    },[id,x,y])
    await shot(id+'0',3)
    const before=await at(()=>[g.openSurface(obstacle),obstacle.active,g.sounds.at(-1).name])
    assert.deepEqual(before,[true,false,'break.'+kind])
    for(const [i,n] of [1,8,5,8,23].entries())await shot(id+(i+1),n)
    assert(await at(()=>!obstacle.active&&!g.openSurface(obstacle)))
  }
})
