import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { watch } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { compile } from './build.mjs'
const port=+(process.env.PORT||3000)
const root=resolve('game')
await compile(true)
let timer
watch('src',{recursive:true},()=>{
 clearTimeout(timer);timer=setTimeout(()=>compile(true).catch(()=>{}),110)
})
createServer(async(req,res)=>{
 try{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
   const sub=pathname==='/'?'index.html':pathname.slice(1)
   const p=resolve(root,sub)
   if(!p.startsWith(root+sep))throw 0
   const body=await readFile(p)
   const type={'.html':'text/html;charset=utf-8','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.woff':'font/woff','.txt':'text/plain;charset=utf-8'}[extname(p)]
   res.setHeader('Cache-Control','no-cache')
   res.setHeader('Content-Type',type||'application/octet-stream');res.end(body)
 }catch{res.writeHead(404);res.end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))

