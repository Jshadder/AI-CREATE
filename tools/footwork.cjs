// Real simulation frames from ready, wind up, contact and recovery.
// Only replace the room's cast. Campaign physics, camera, sounds and
// the fixed 120 Hz update remain intact.
const run=require('./study.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
const names=process.argv.slice(2)
if(!names.length)names.push('warden','moth','crab','pike','shell','wisp','gunner')
run(async({at,dir})=>{
 for(const kind of names){
   const {log,shot}=await at(k=>{
     const r=__dv.world.lantern,base=r.spawns
     const air='moth harpy eel wisp jelly blade quill gargoyle reel raptor lionfish coil chorus'.split(' ').includes(k)
     const dist=({mimic:61,moth:107,crab:40,pike:74,wisp:132,gunner:140,shell:65})[k]||(air?83:70)
     if(k==='warden'){
       begin('customs',107,222)
       g.beginBoss()
       Object.assign(g.boss,{cycle:2,x:275,face:-1,cooldown:.03})
     }else{
       r.spawns=[{kind:k,id:'foot.'+k,x:190+dist,y:air?164:222,dir:-1,leash:240}]
       begin('lantern',190,222)
       r.spawns=base
     }
     p.inv=300
     const m=g.mobs[0],boss=m.boss
     const canvas=document.createElement('canvas')
     const w=boss?405:271,h=boss?292:228,cols=4
     canvas.width=w*cols;canvas.height=h*2
     const b=canvas.getContext('2d',{alpha:false}),log=[]
     const plan=[['idle',0],['wind',.17],['wind',.8],['attack',.041],['attack',.43],['attack',.78],['recover',.09],['recover',.67]]
     for(let j=0;j<860&&log.length<plan.length;j++){
       a.advance(1/120,false)
       const [check,q]=plan[log.length]
       if(m.state!==check||m.time<q*m.next)continue
       a.draw()
       const x=w*(log.length%cols),y=h*Math.floor(log.length/cols)
       for(const plane of [u.world.canvas,u.canvas]){
         const density=plane.width/480
         const left=m.x-g.camera.x-w/6-(boss?12:7)
         const top=m.y-g.camera.y-(boss?88:62)
         b.drawImage(plane,Math.round(left*density),Math.round(top*density),w*density/3,h*density/3,x,y,w,h)
       }
       log.push([j,m.state,m.act,m.time.toFixed(2)])
     }
     return {log,shot:canvas.toDataURL().split(',')[1]}
   },kind)
   fs.writeFileSync(dir+'/'+kind+'.png',Buffer.from(shot,'base64'))
   console.log(kind,log.map(([i,,move])=>i+'-'+move).join(' '))
   assert.equal(log.length,8,kind+' missed an animation state')
 }
})
