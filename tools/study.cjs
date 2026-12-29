// Compare the same action beats at the same world coordinates between builds.
// Run against npm run dev. No editing hooks are included in a production build.
const {chromium} = require('playwright')
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve('test-results',process.env.SERIES||'study')
const width=Number(process.env.WIDTH||1440)
const keys=process.argv.slice(2)
async function run(code){
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']})
  const errors=[]
  try{
    const page=await browser.newPage({viewport:{width,height:Math.round(9*width/16)}})
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
    page.on('console',m=>{if(m.type()==='error')console.log('Console',m.text().slice(0,200))})
    const address=new URL(process.env.URL||'http://127.0.0.1:3000/')
    if(!process.env.STREAM)address.searchParams.set('fullArt','1')
    await page.goto(address.href,{timeout:120000})
    await page.waitForFunction(()=>!!window.__dv?.app,null,{timeout:120000})
    await page.evaluate(()=>{
      const a=__dv.app,u=a.ui
      a.manual=true
      Object.assign(window,{a,u,advance:(count=1,render=true)=>{for(let i=0;i<count;i++)a.advance(1/60,render&&i===count-1)},
        begin:(name='breakwater',x=210,y=222,hp=100,props={})=>{
          const s=__dv.fresh()
          Object.assign(s,{savedHP:hp,start:{x,y},current:name,seed:1337,...props})
          s.flags.opened=true
          for(const r of __dv.rooms)if(r.boss)s.seen['boss.'+r.boss]=true
          u.start(s)
          const g=window.g=u.g
          Object.assign(window,{p:g.p,s:g.s})
          g.newArea=g.roomTitle=0
          a.accumulator=0
          a.draw()
        },
        go:(view,state)=>{u.clear('play');if(view!=='play')u.push(view,state);a.draw()}})
      advance(50)
    })
    const at=async(fn,args)=>page.evaluate(fn,args)
    const advance=async(n=1,draw=true)=>at(a=>advance(...a),[n,draw])
    const tap=async(key,n=2)=>{await page.keyboard.down(key);await advance(n);await page.keyboard.up(key);await advance(1)}
    const shot=async (label,n=1,clip)=>{
      if(n>0)await advance(n)
      else await at(()=>a.draw())
      const values=await at(()=>({at:u.top.view,room:u.game?.room.id,life:u.g?.p.hp,readout:u.vitals?.life?.numeral,fx:u.g?.fx.length}))
      await page.screenshot({path:path.join(dir,label+'.png'),clip})
      if(process.env.QUIET!=='1')console.log(label,values)
    }
    await code({page,at,advance,shot,tap,dir,width})
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
module.exports=run
if(require.main===module)run(async({at,shot,tap,advance,width})=>{
 const wants=s=>!keys.length||keys.includes(s)
 if(wants('heal')){
  await at(()=>begin('breakwater',212,222,28))
  await shot('harbour',22)
  await tap('q')
  await shot('drink',7)
  await shot('healing',10)
  await shot('rise',9)
  await shot('recovered',35)
  await at(()=>{p.hp=14;g.red=.36;g.p.hurt=.15})
  await shot('wound',8)
  await shot('danger',60)
  await at(()=>{g.restore();g.addXP(45)})
  await shot('regain',22)
 }
 if(wants('max')){
   await at(()=>begin('lantern',182,222,293,{level:27,xp:918,health:9,soul:6,vials:4,savedVials:5,savedMP:107,coins:712,reserve:['dirge','hymn'],flags:{drift:true,wing:true,thread:true,trace:true,carp:true,opened:true}}))
   await shot('fullkit',15)
   await at(()=>{s.coins+=7})
   await shot('cash',16)
 }
 if(wants('boss')){
   await at(()=>begin('customs',141,222,100,{flags:{drift:true,opened:true}}))
   await shot('warden',79)
   await at(()=>{g.boss.hp=Math.ceil(g.boss.maxHP*.53);g.boss.stagger=.88})
   await shot('bossHit',9)
   await at(()=>begin('heart',140,222,187,{level:13,health:4,soul:3,flags:{drift:true,wing:true,thread:true,trace:true,opened:true}}))
   await shot('eclipse',105)
 }
}).catch(e=>{console.error(e);process.exitCode=1})
