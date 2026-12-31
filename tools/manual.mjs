import {readFile,writeFile,mkdir} from 'node:fs/promises'
let t=await readFile('tools/Guide.html','utf8')
for(const [id,path] of Object.entries({title:'art/logotype.webp',cover:'art/cover.webp',icon:'sprite/icon.png',quay:'bg/quay.webp',nave:'bg/nave.webp',cloister:'bg/cloister.webp',back:'bg/cove.webp',window:'bg/practiceWindow.webp',well:'bg/fresnel.webp',home:'bg/locksmith.webp'})){
  const content=await readFile(id==='icon'?'game/assets/'+path:'docs/media/plates/'+id+'.webp')
  t=t.replace('@@'+id+'@@','data:image/'+path.split('.').pop()+';base64,'+content.toString('base64'))
}
if(t.includes('@@'))throw Error('missing graphic')
await mkdir('docs',{recursive:true})
await writeFile('docs/Guide.html',t)

