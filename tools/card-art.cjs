// Optional regeneration of the small manual plates. Full-size game
// backgrounds never have to be loaded again to read the key bindings.
// Run once with sharp installed after changing the source pictures.
const sharp=require('sharp'),{mkdirSync}=require('node:fs')
const dir='docs/media/plates'
mkdirSync(dir,{recursive:true})
const art={title:['art/logotype',650,86],cover:['art/cover',1140,78],quay:['bg/quay',580,76],nave:['bg/nave',580,76],cloister:['bg/cloister',580,76],back:['bg/cove',740,60],window:['bg/practiceWindow',580,80],well:['bg/fresnel',580,80],home:['bg/locksmith',580,80]}
sharp.concurrency(1)
;(async()=>{
  for(const [id,[key,width,quality]] of Object.entries(art)){
    const data=await sharp('game/assets/'+key+'.webp').resize({width,withoutEnlargement:true}).webp({quality,effort:5}).toFile(dir+'/'+id+'.webp')
    console.log(id,data.size)
  }
})()
