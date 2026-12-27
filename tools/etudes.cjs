// Practice from the live inventory, then compare the saved hero, gear and room.
const run=require('./study.cjs'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const list=['drift','wing','plunge','thread','trace','carp','chime']
run(async({at,dir,tap,shot,page,advance,width})=>{
  await at(list=>{
    const flags={opened:true,twin:true}
    for(const k of list)flags[k]=true
    begin('market',193,222,72,{flags,savedMP:45,coins:213,weapon:'dirge',inventory:['fork','tide','dirge','squall'],art:'squall'})
    u.settings.quality='high'
    window.read=()=>JSON.stringify([g.s,p.x,p.y,p.hp,p.mp,g.time,g.commands])
    window.before=read()
    window.snap=()=>{
      const c=document.createElement('canvas')
      c.width=u.canvas.width;c.height=u.canvas.height
      const d=c.getContext('2d')
      d.drawImage(u.world.canvas,0,0,c.width,c.height);d.drawImage(u.canvas,0,0,c.width,c.height)
      return c.toDataURL('image/jpeg',.958).split(',')[1]
    }
  },list)
  for(let n=0;n<list.length;n++){
    const k=list[n]
    const photos=await at(([n,k])=>{
      go('inventory',{tab:3,index:n})
      u.accept();advance()
      const r=u.top.etude
      if(!r||r.ability!==k)throw Error('wrong practice for '+k)
      const t={drift:126,wing:131,thread:96,trace:180,chime:92,plunge:122,carp:159}
      advance(t[k]-1)
      const one=snap()
      let limit=400
      while(!r.solved&&r.demo&&--limit)advance(1,false)
      if(!r.solved)throw Error('unsolved '+k)
      advance(14)
      const two=snap()
      advance(166)
      if(r.demo||r.solved)throw Error('automatic handoff '+k)
      u.back();advance()
      if(u.top.view!=='inventory'||u.top.index!==n||read()!==before)throw Error(k+' exit')
      return [one,two]
    },[n,k])
    for(const [i,name] of ['cast','done'].entries())fs.writeFileSync(path.join(dir,k+name+'.jpg'),Buffer.from(photos[i],'base64'))
  }
  await at(()=>{
    const pad={id:'DualSense Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true})
    window.press=(n,frames=2)=>{
      for(const state of [true,false]){
        pad.buttons[n].pressed=state;pad.buttons[n].value=+state
        advance(state?frames:2)
      }
    }
    go('inventory',{tab:3,index:1})
    press(0);if(!u.top.etude?.demo)throw Error('pad menu')
    advance(12)
    press(0,19)
    const r=u.top.etude
    if(r.demo||r.g.p.vy>=0)throw Error('jump must leave the demo')
    press(4);if(r.g.p.y!==222||r.demo)throw Error('reset')
    press(8);if(!r.demo)throw Error('restart')
    press(9);if(u.top.view!=='inventory'||read()!==before)throw Error('pad return')
  })
  if(!process.env.ONLYDEMO){
    await at(()=>{go('get',{key:'drift'});advance(51);press(3);advance(24)})
    assert(await at(()=>u.top.etude?.ability==='drift'&&u.top.etude.demo))
    await at(()=>{press(9);if(u.top.view!=='get')throw Error(u.top.view);press(0)})
    assert.equal(await at(()=>u.top.view),'play')
    await at(()=>{
      u.settings.touch='on';u.onResize();u.pad.mode('touch')
      go('get',{key:'trace'});advance(37)
      const pt=(x,y,mode)=>u.pointer({clientX:x*u.sz,clientY:y*u.sz,pointerType:'touch',pointerId:7,button:0,preventDefault(){}},mode)
      window.touch=(x,y)=>{pt(x,y,'down');advance(2);pt(x,y,'up');advance(2)}
      touch(271,228)
      if(!u.top.etude)throw Error('Touch did not enter')
      touch(330,196);if(!u.top.etude.g.trace)throw Error('touch trace')
      touch(422,58);if(!u.top.etude.demo)throw Error('touch replay')
      touch(454,58);if(u.top.view!=='get')throw Error('touch exit')
    })
  }
  console.log('All seven lessons, live input takeover, pad rematch and menu return passed')
}).catch(e=>{console.error(e);process.exitCode=1})
