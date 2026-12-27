// Animate staged encounters through the same fixed-step controls as a live run.
// This script substitutes only the room's spawn list while constructing it.
const run=require('./study.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const names=process.argv.slice(2)
if(!names.length)names.push('crab','moth','pike','harpy','shell','wisp')
run(async({at,dir,width})=>{
  const states={}
  for(const kind of names){
    const data=await at(kind=>{
      const {world,Key}=__dv
      const r=world.breakwater,base=r.spawns
      const air='moth harpy eel wisp jelly blade quill gargoyle reel raptor lionfish coil chorus'.split(' ').includes(kind)
      r.spawns=[{kind,id:'actor.'+kind,x:196,y:air?207:222,dir:-1}]
      begin('breakwater',151,222)
      r.spawns=base
      g.mobs[0].hp=1
      const m=g.mobs[0]
      m.cooldown=2
      const canvas=document.createElement('canvas')
      const w=278,h=236,cols=5
      canvas.width=w*cols;canvas.height=h*2
      const b=canvas.getContext('2d',{alpha:false})
      const steps=[1,8,18,26,32,43,53,65,78,92]
      const log=[]
      for(let j=1;j<=steps[steps.length-1];j++){
        u.pad.touch(j<9?Key.attack:0)
        const paint=steps.includes(j)
        a.advance(1/120,paint)
        if(!paint)continue
        const e=g.remains[0]
        const x=w*(log.length%cols),y=h*Math.floor(log.length/cols)
        for(const plane of [u.world.canvas,u.canvas]){
          const density=plane.width/480
          const left=197-g.camera.x-w/6
          const top=222-g.camera.y-64
          b.drawImage(plane,Math.round(left*density),Math.round(top*density),w*density/3,h*density/3,x,y,w,h)
        }
        b.fillStyle='#03071dde';b.fillRect(x,y+h-26,w,26)
        b.fillStyle='#f6deb3';b.font='14px monospace'
        b.fillText(kind+'   '+(e?e.age.toFixed(3):m.dead?'done':m.anim)+'   '+m.hp+' HP',x+8,y+h-8)
        log.push({event:m.anim,defeat:m.dead,time:e?.age,life:e?.life})
      }
      u.pad.touch(0)
      return {log,shot:canvas.toDataURL().split(',')[1],hp:m.hp}
    },kind)
    states[kind]=data.log
    fs.writeFileSync(dir+'/'+kind+'.png',Buffer.from(data.shot,'base64'))
    if(!data.log.some(s=>s.time>0))console.log(kind,'did not connect',data.hp)
    else console.log(kind,'ok')
  }
  fs.writeFileSync(dir+'/fall.json',JSON.stringify(states,null,2))
})
