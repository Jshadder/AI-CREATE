// Shoot a contact sheet at actual AI action thresholds. The player stands
// still with damage suppressed, so the opponent keeps its unmodified timing.
const run=require('./study.cjs'),fs=require('node:fs')
const {patterns,phaseCuts}=require('../src/boss.ts')
const requested=process.argv.slice(2)
const fights=requested.length?requested:Object.keys(patterns)
const cuts=process.env.POSES||'wind:0.68,attack:0.28'
const targets=cuts.split(',').map(k=>k.split(':')).map(([s,v])=>[s,+v])
run(async({at,dir})=>{
 for(const token of fights){
   const [name,phase]=token.split(':')
   const stage=Number(phase||phaseCuts(name).length+1)
   const result=await at(([name,stage,targets,count,max,poses])=>{
    const r=__dv.rooms.find(r=>r.boss===name)
    begin(r.id,175,222,180,{health:6,level:18,soul:4,flags:{opened:true,thread:true,drift:true,wing:true}})
    g.beginBoss();g.boss.phase=stage
    const m=g.boss
    m.hp=Math.round(m.maxHP*(stage===1?.96:stage===2?(max===2?.421:.53):.22))
    p.inv=100
    const out={}
    const notes=[]
    const snapshot=(label)=>{
      a.draw()
      const frame=document.createElement('canvas')
      const scale=poses?1:3
      frame.width=480*scale;frame.height=270*scale
      const b=frame.getContext('2d',{alpha:false})
      b.imageSmoothingQuality='high'
      for(const plane of [u.world.canvas,u.canvas])b.drawImage(plane,0,0,frame.width,frame.height)
      out[label]=frame.toDataURL('image/jpeg',.949).split(',')[1]
      notes.push([label,m.anim,m.time,m.next,m.x,m.y,p.x,p.y])
    }
    const seen=new Set()
    for(let j=0;j<3940;j++){
      a.advance(1/60,false)
      if(m.time<0||!m.next)continue
      for(const [state,progress] of targets){
        if(m.state===state&&m.time/m.next>=progress){
          const label=name+'_'+m.act+'_'+state+Math.round(progress*100)
          if(!seen.has(label)){
            seen.add(label)
            snapshot(label)
          }
        }
      }
      if(seen.size>=count*targets.length)break
      if(m.cycle>12&&m.state==='wind')break
    }
    return {notes,out}
   },[name,stage,targets,patterns[name].length,phaseCuts(name).length+1,!!process.env.THUMB])
   for(const [label,body] of Object.entries(result.out))fs.writeFileSync(dir+'/'+label+'.jpg',Buffer.from(body,'base64'))
   fs.writeFileSync(dir+'/'+name+'.json',JSON.stringify(result.notes))
   console.log(name,stage,result.notes.length,patterns[name].length*targets.length)
 }
})
