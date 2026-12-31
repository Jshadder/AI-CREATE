// Take crops of the real running, leaping and dashing poses from both
// canvases. Inputs go through the regular 120 Hz simulation at 60 Hz.
const run=require('./study.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
run(async({at,dir})=>{
 for(const weapon of ['fork','dirge']){
  for(const move of ['run','walk','jump','dash']){
   const data=await at(({weapon,move})=>{
     begin('breakwater',202,222,100,{weapon,flags:{drift:true,twin:true,opened:true},inventory:['dirge','fork','tide']})
     g.mobs=[];p.inv=0
     const sheet=document.createElement('canvas')
     const w=258,h=216,cols=6
     sheet.width=w*cols;sheet.height=h*2
     const ctx=sheet.getContext('2d')
     const K=__dv.Key
     const poses=[]
     for(let t=0;t<164&&poses.length<12;t++){
       const button=move==='jump'?K.jump:move==='dash'?K.dash:0
       const f={press:t===7?button:0,held:(t>=7&&t<=43?button:0)|(move==='jump'?0:K.right),release:t===44?button:0,axis:move==='walk'?.46:move==='jump'?0:1}
       if(t===38&&move==='walk'&&p.pose!=='walk')throw Error('Analog gait')
       g.step(1/120,f)
       const phase=t-7
       a.draw()
       if(phase<0||phase%(move==='jump'?6:move==='walk'?5:move==='run'?3:2))continue
       const col=poses.length%cols,row=Math.floor(poses.length/cols)
       poses.push(p.pose)
       for(const el of [u.world.canvas,u.view.canvas]){
         const r=el.width/480
         ctx.drawImage(el,Math.round((p.x-g.camera.x-49)*r),Math.round((p.y-g.camera.y-63)*r),Math.round(w*r/3),Math.round(h*r/3),col*w,row*h,w,h)
       }
     }
     return {poses,png:sheet.toDataURL()}
   },{weapon,move})
   assert.equal(data.poses.length,12)
   assert.ok(data.poses.includes(move),data.poses.join(','))
   console.log(weapon,move,data.poses.join(' '))
   fs.writeFileSync(path.join(dir,weapon+'-'+move+'.png'),Buffer.from(data.png.split(',')[1],'base64'))
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1})
