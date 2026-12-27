// Developer tool. Isolated from the persistence system and the distributable.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('url'),esbuild=require('esbuild')
const {chromium}=require('playwright')
const {execFileSync}=require('node:child_process')
const output=path.resolve(process.env.REVIEW||'test-results/scenes')
const target=path.resolve('game')
const pages=process.argv.slice(2), sx=+(process.env.SCALE||2)
const bundle=esbuild.buildSync({entryPoints:['tools/scene-entry.ts'],bundle:true,write:false,format:'iife',target:'es2022'}).outputFiles[0].text
const sources=fs.readdirSync(target+'/assets',{recursive:true}).filter(k=>k.match(/\.(png|jpg|webp)$/)).map(v=>v.split(path.sep).join('/'))
const temp=target+'/test-scenes.html'
async function main(){
 fs.mkdirSync(output,{recursive:true})
 fs.writeFileSync(temp,'<!doctype html><link rel="icon" href="data:,"><body style="background:#080612;color:white"><script>window.__list='+JSON.stringify(sources)+';'+bundle+'</script></body>')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
  page.on('pageerror',msg=>console.error(msg))
  await page.goto('http://127.0.0.1:3000/test-scenes.html')
  await page.evaluate(()=>window.ready)
  const jobs=pages.length?pages:await page.evaluate(()=>window.rooms)
  for(const info of jobs){
    const [id,x,y,t,pose,focus]=info.split(':')
    const data=await page.evaluate(a=>window.draw(...a),[id,x?+x:null,y?+y:null,+t,pose,focus])
    if(!data){console.log('Missing room',id);continue}
    const file=output+'/'+info.replace(/:/g,'-')+'.png',pixels=Buffer.from(data.split(',')[1],'base64')
    if(sx===1)fs.writeFileSync(file,pixels)
    else execFileSync('convert',['png:-','-sample',String(sx*100)+'%',file],{input:pixels})
  }
  console.log(jobs.length+' scenes rendered in '+output)
 } finally {await browser.close();fs.unlinkSync(temp)}
}
main().catch(e=>{console.error(e);process.exitCode=1})
