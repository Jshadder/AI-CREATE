import {atTitle,firstRooms} from '../src/loading.ts'
import {build} from 'esbuild'
import { fileURLToPath } from 'node:url'
import { promises as fs } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { createHash } from 'node:crypto'

const root=fileURLToPath(new URL('../',import.meta.url))
const dest=resolve(root,'dist')
const dir=resolve(root,'game')
const source=resolve(dir,'assets')
const types={'.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.woff':'font/woff','.mp3':'audio/mpeg','.wav':'audio/wav'}
export async function compile(dev=false,single=!dev){
 const files=(await fs.readdir(source,{recursive:true})).map(k=>k.split(sep).join('/')).filter(k=>types[extname(k)]).sort()
 const studio=(await build({entryPoints:[resolve(root,'src/studio-worker.ts')],minify:true,format:'iife',write:false,bundle:true,target:'es2021',legalComments:'none'})).outputFiles[0].text
 const mp3=(await fs.readFile(resolve(root,'tools/score/score.wasm'))).toString('base64')
 const music=(await build({entryPoints:[resolve(root,'src/score-worker.ts')],define:{__MP3__:JSON.stringify(mp3)},minify:true,format:'iife',write:false,bundle:true,target:'es2021',legalComments:'none'})).outputFiles[0].text
 const bundle=await build({entryPoints:[resolve(root,'src/main.ts')],minify:!dev,write:false,format:'iife',define:{__DEV__:JSON.stringify(dev),__STUDIO__:JSON.stringify(studio),__SCORE__:JSON.stringify(music)},charset:'utf8',bundle:true,target:['safari15.4','chrome97','firefox97'],legalComments:'none',sourcemap:dev?'inline':false})
 const code=bundle.outputFiles[0].text
 const license=await fs.readFile(resolve(source,'font/OFL.txt'),'utf8')
 let page=(await fs.readFile(resolve(root,'src/index.html'),'utf8')).replace('/*@assets*/',()=> 'window.__list='+JSON.stringify(files)+';').replace('/*@license*/',()=>license.replaceAll('--','–')).replace('/*@code*/',()=>code.replace(/<\/script/gi,'<\\/script'))
 const icon='data:image/png;base64,'+(await fs.readFile(resolve(source,'sprite/icon.png'))).toString('base64')
 page=page.replace('@icon@',icon)
 await fs.writeFile(resolve(dir,'index.html'),page)
 if(single){
   await fs.mkdir(dest,{recursive:true})
   // Release the parser after each image so the title and opening can
   // accept input while the rest of the world arrives. Keep binary payloads
   // in inert blocks, out of the JavaScript lexer.
   const front={},data={}
   for(const x of files){
     const t=types[extname(x)],body=(await fs.readFile(resolve(source,x))).toString('base64')
     const content=t==='audio/mpeg'?body:'data:'+t+';base64,'+body
     if(atTitle(x))front[x]=content
     else data[x]=content
   }
   const visuals='<script id="folio" type="application/json">'+JSON.stringify(front)+'</script>'+
      '<script>{const x=document.getElementById("folio");window.__res=JSON.parse(x.textContent);x.remove()}</script>'
   const cue=x=>'<script type="'+types[extname(x)]+'" id="'+x+'">'+data[x]+'</script>'+
      '<script>{const x=document.currentScript.previousElementSibling;window.__res[x.id]=x.textContent;x.remove();dispatchEvent(new Event("vespers:cue"))}</script>'
   const late=Object.keys(data).filter(x=>!firstRooms.includes(x))
   const score=[...firstRooms.filter(x=>data[x]),...late.filter(x=>!x.endsWith('.mp3')),...late.filter(x=>x.endsWith('.mp3'))].map(cue).join('\n')
   const p=page.replace('<!-- @embed -->',()=>visuals).replace('<!-- @music -->',()=>score)
   const file=resolve(dest,'Drowned-Vespers.html')
   await fs.writeFile(file,p)
   const size=(Buffer.byteLength(p)/1048576).toFixed(2)
   console.log('Offline game',size+' MiB',files.length+' assets',createHash('sha256').update(p).digest('hex').slice(0,12))
 }else console.log('Development game at game/index.html',files.length,'assets')
}
if(fileURLToPath(import.meta.url)===resolve(process.argv[1]))await compile(process.argv.includes('--dev'),process.argv.includes('--embed')||!process.argv.includes('--dev'))

