// Drive the actual boss pattern, including delayed hazards, in its own arena.
// Record the last wind-up frame, launch and follow-through. Dev build only.
const run=require('./study.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
const which=process.argv.slice(2),wide=!!process.env.WIDE
run(async({at,dir})=>{
  const bosses=await at(()=>__dv.rooms.filter(r=>r.boss).map(r=>[r.id,r.boss,__dv.patterns[r.boss].length]))
  const log={}
  for(const [room,kind,count] of bosses){
    if(which.length&&!which.includes(kind))continue
    const out=await at(async([room,kind,count,wide])=>{
      const {act,patterns,rehearse}=__dv
      const strip=document.createElement('canvas'),w=wide?480:224,h=wide?270:188
      strip.width=w*6;strip.height=h*count
      const c=strip.getContext('2d',{alpha:false})
      const log=[]
      for(let i=0;i<count;i++){
        begin(room,kind==='warden'?277:322,222,120,{flags:{opened:true},level:15,health:4})
        p.face=-1;p.inv=15;g.beginBoss();g.time=2
        g.p.inv=15
        const m=g.boss
        m.x=m.origin.x=152
        if(m.y!==222)m.y=m.origin.y=150
        m.safe=0
        rehearse(g,m,kind,i,true)
        const frames=[]
        const capture=()=>{
          a.draw()
          const x=frames.length*w,y=i*h
          const l=wide?0:Math.min(480-w/1.36,Math.max(0,m.x-g.camera.x-(m.face===1?76:90)))
          const t=wide?0:Math.min(270-h/1.36,Math.max(0,m.y-g.camera.y-114))
          for(const plane of [u.world.canvas,u.canvas]){
            const sz=plane.width/480,zoom=wide?1:1.36
            c.drawImage(plane,l*sz,t*sz,w*sz/zoom,h*sz/zoom,x,y,w,h)
          }
          const n=act(m),stamp=m.state.charAt(0)+m.time.toFixed(2)
          c.fillStyle='#080a1bd4';c.fillRect(x+1,y+h-17,112,17)
          c.fillStyle='#ffdbba';c.font='12px monospace'
          c.fillText(i+' / '+n+' / '+stamp,x+6,y+h-4)
          frames.push([n,stamp])
        }
        const step=()=>a.advance(1/120,false)
        for(const ratio of [.43,.93]){
          for(let j=0;j<240&&m.state==='wind'&&m.time<m.next*ratio;j++)step()
          capture()
        }
        for(let n=0;n<240&&m.state==='wind';n++)step()
        for(const ratio of [.023,.42,.68,.94]){
          for(let j=0;j<240&&m.state==='attack'&&m.time<m.next*ratio;j++)step()
          capture()
        }
        log.push({title:patterns[kind][i].title,move:m.act,frames})
      }
      return {log,url:strip.toDataURL('image/png')}
    },[room,kind,count,wide])
    log[kind]=out.log
    fs.writeFileSync(dir+'/'+kind+'.png',Buffer.from(out.url.split(',')[1],'base64'))
    console.log(kind,out.log.map(f=>f.title+' '+f.frames.map(a=>a[0]).join('-')).join(' · '))
    for(const [i,f] of out.log.entries())assert.equal(f.move,i,kind+' '+f.title)
  }
  fs.writeFileSync(dir+'/report.json',JSON.stringify(log,null,2))
}).catch(e=>{console.error(e);process.exitCode=1})
