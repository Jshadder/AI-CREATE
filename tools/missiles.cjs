// Render equal-age shots in front of sky, bright particles and masonry.
const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,shot,advance,width})=>{
  const sparse=process.argv.includes('light')
  for(const [room,x,y] of [['lantern',214,222],['parterre',174,222],['customs',69,222]]){
    if(process.argv.includes('short')&&room!=='lantern')continue
    await at(([id,x,y,sparse])=>{
      begin(id,x,y)
      g.mobs=[];g.boss=null;g.bossArrival=0
      g.settings.light=sparse
      g.p.inv=480;g.p.x=64;g.partner=null;g.newArea=g.roomTitle=0
      g.settings.hint=false
    },[room,x,y,sparse])
    await advance(24)
    const n=await at(()=>{
      g.shots=[]
      const types=['page','seed','chord','feather','cannon','bubble','knife','hand','spool','tear']
      const hues=['#c298ff','#f698b0','#eaddff','#a2e4ef','#ffad55','#5df1ff','#ff707a','#ffc56e','#e77dba','#bf8fea']
      for(let i=0;i<types.length;i++)for(let j=0;j<4;j++){
        const x=93+i*37.4,y=70+j*42,r=i===0?5:i===7?6.5:6,echo=j===2
        g.shots.push({x,y,radius:r,vx:echo?-140:157,vy:36*Math.cos(i+j*5),wave:0,
          kind:echo?'reflect':types[i],reflected:echo?types[i]:undefined,fromHero:echo,
          age:.36+i*.08,life:3.5,t:0,spin:i*2,color:hues[i],delay:0,parryable:j!==3,dmg:0})
      }
      return g.shots.length
    })
    await shot(room,0,{x:Math.round(width*72/480),y:Math.round(width*46/480),width:Math.round(width*388/480),height:Math.round(width*174/480)})
    assert.equal(n,40)
  }
  await at(()=>go('manual',{tab:2}))
  await shot('signals',1)
  await at(()=>go('manual',{tab:3}))
  await shot('lessons',1)
  console.log('PASS projectile sheet')
}).catch(e=>{console.error(e);process.exitCode=1})
