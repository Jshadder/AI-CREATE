// Render contact sheets by playing controls, not by assigning animation ids.
// The strip captures both native canvases centred on the physical foot pivot.
const run=require('./study.cjs')
const fs=require('node:fs')
const cases=[
  ['death',[2,19,27,35,44,50,61,70,79,83,95,109,129,145,160]],
  ['skyDeath',[2,12,21,32,45,55,65,75,82,86,92,113,128,144,162]],
  ['walk',[2,10,17,24,31,38,45,52,59,66,73,80,87,94,102]],
  ['turn',[35,36,37,38,39,40,41,43,45,46,47,48,49,51,57]],
  ['stop',[39,40,41,42,43,44,45,46,48,50,51,52,53,56,59]],
  ['listen',[747,780,792,811,832,874,902,928,950,960,981,1011,1052,1075,1116]],
  ['wing',[42,45,48,51,54,57,61,64,68,71,74,77,81,84,90]],
  ['aircast',[19,23,24,27,30,35,39,44,48,53]],
  ['hook',[1,3,5,8,11,14,17,19,21,23,26,29,31,33,37]],
  ['jump',[1,8,14,22,29,40,46,54,58,69,76,84,92,100,111]],
  ['run',[4,8,13,19,25,31,36,42,48,54,61,67,74,81,92]],
  ['guard',[1,3,6,9,11,14,17,20,22,26]],
  ['dash',[1,3,5,7,9,11,14,16,18,21]],
  ['heal',[1,6,12,18,24,30,35,42,51,57]],
  ['cast',[1,4,7,9,13,17,20,24,29,34]],
  ['lunge',[17,20,23,26,29,32,35,38,41,44]],
  ['sword',[1,5,9,14,21,32,39,47,54,61,71,78,83,92,99]],
  ['low',[1,5,11,15,21,29,35,41,49,61]],
  ['needle',[1,3,5,8,13,17,22,28,36,42,51,59,65,74,83]],
  ['dive',[38,40,42,45,47,52,55,58,61,65,66,69,72,76,81]],
  ['reeds',[1,5,9,15,21,36,39,43,50,61,69,77,88,94,104]],
  ['aerial',[20,24,26,28,31,35,38,41,48,54]],
  ['upper',[1,5,8,12,17,20,27,29,32,35]],
  ['greatAir',[14,18,21,25,28,31,36,40,45,50,57,62,64,66,70]],
  ['greatLow',[5,10,14,18,25,35,38,42,46,51]],
  ['great',[1,8,13,21,29,38,46,55,67,73,80,93,106,121,134]]
]
const keys=process.argv.slice(2)
run(async({at,dir,width})=>{
  const state={}
  for(const [mode,frames] of cases){
    if(keys.length&&!keys.includes(mode))continue
    const out=await at(([mode,frames,frameSize])=>{
      window.frameSize=frameSize
      const {Key}=__dv
      begin('breakwater',123,222,mode==='heal'?28:100,{flags:{drift:true,wing:true,plunge:true,chime:true,thread:true,opened:true}})
      const pad={id:'Gamepad',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true})
      if(mode==='listen'){
        g.s.flags.safeHarbor=g.s.flags.twin=true
        g.s.inventory.push('moon')
      }
      if(mode.startsWith('great')||mode==='needle'||mode==='reeds'){
        g.s.weapon=mode.startsWith('great')?'dirge':mode==='reeds'?'reed':'needle'
        g.s.inventory.push(g.s.weapon)
      }
      if(mode==='hook'){
        begin('docks',260,222,100,{flags:{drift:true,wing:true,thread:true,opened:true}})
        g.mobs=[]
      }
      advance(26)
      if(mode==='death'||mode==='skyDeath'){
        if(mode==='skyDeath'){p.y-=88;p.grounded=false;p.floor=null}
        p.hp=0;p.inv=1;g.die()
      }
      if(mode==='walk')pad.axes[0]=.32
      const pixels=document.createElement('canvas')
      const cols=5,w=mode==='wing'?322:Number(window.frameSize)||248,h=mode==='wing'?396:mode==='upper'?274:216
      pixels.width=w*cols;pixels.height=h*Math.ceil(frames.length/cols)
      const brush=pixels.getContext('2d',{alpha:false})
      const log=[]
      const draw=()=>{
        const col=log.length%cols,row=Math.floor(log.length/cols)
        const x=col*w,y=row*h
        const anchor=mode==='wing'||w===248?w/2:106
        const l=p.x-g.camera.x-anchor/3,t=p.y-g.camera.y-(mode==='wing'?176:h-42)/3
        for(const plane of [u.world.canvas,u.canvas]){
          const density=plane.width/480
          brush.drawImage(plane,Math.round(l*density),Math.round(t*density),w/3*density,h/3*density,x,y,w,h)
        }
        brush.fillStyle='#102036c7';brush.fillRect(x,y+h-22,w,22)
        brush.fillStyle='#d3e7ff';brush.font='14px monospace';brush.fillText((frames[log.length]/120).toFixed(3)+'  '+p.pose,x+6,y+h-6)
        brush.fillStyle='#ff925e';brush.fillRect(x+anchor,y+(mode==='wing'?177:h-41),1,8)
        log.push([p.pose,p.age,p.x,p.y,p.hp,p.mp])
      }
      for(let i=1;i<=frames[frames.length-1];i++){
        const bits=mode==='death'||mode==='skyDeath'||mode==='walk'||mode==='listen'?0:
          mode==='turn'?(i<38?Key.right:Key.left):
          mode==='stop'?(i<40?Key.right:0):
          mode==='run'?(i<68?Key.right:Key.left):
          mode==='hook'?i<5?Key.hook:0:
          mode==='wing'?i<39||i>=45?Key.jump:0:
          mode==='aircast'?(i<23?Key.jump:i<29?Key.art:0):
          mode==='jump'?Key.jump:
          mode==='dash'?i<7?Key.dash:0:
          mode==='guard'?i<7?Key.parry:0:
          mode==='heal'?i<7?Key.heal:0:
          mode==='cast'?i<7?Key.art:0:
          mode==='dive'?(i<41?Key.jump:i<56?Key.attack|Key.down:0):
          mode==='lunge'?(i<17?Key.jump:i<26?Key.attack:0):
          mode==='aerial'?(i<23?Key.jump:i<31?Key.attack|Key.up:0):
          mode==='upper'?Key.up|Key.attack:
          mode==='greatAir'?(i<18?Key.jump:i<=22?Key.attack:0):
          mode==='low'||mode==='greatLow'?Key.down|(i>6?Key.attack:0):Key.attack
        u.pad.touch(bits)
        a.advance(1/120,frames.includes(i)||i%4===0&&i>=frames[0]-38)
        if(frames.includes(i))draw()
      }
      u.pad.touch(0)
      return {log,file:pixels.toDataURL('image/png').split(',')[1]}
    },[mode,frames,Number(process.env.CROP)])
    state[mode]=out.log
    fs.writeFileSync(dir+'/'+mode+'.png',Buffer.from(out.file,'base64'))
    console.log(mode,[...new Set(out.log.map(line=>line[0]))])
  }
  fs.writeFileSync(dir+'/states.json',JSON.stringify(state,null,2))
})
