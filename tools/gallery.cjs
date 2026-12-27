// Render reproducible folios without storing any test save on disk.
const run=require('./study.cjs'), fs=require('node:fs'),path=require('node:path')
const keys=process.argv.slice(2)
run(async({at,advance,shot,dir})=>{
  const wanted=name=>!keys.length||keys.includes(name)
  await at(()=>{
    begin('breakwater',202,222,64)
    advance(43)
  })
  async function snap(name,view,props,t=42){
    if(!wanted(name))return
    const data=await at(([view,props,t])=>{
      if(view==='file')props.save=s
      go(view,props);advance(t)
      if(u.top.view!==view)throw Error('Wrong menu '+u.top.view)
      const canvas=document.createElement('canvas')
      canvas.width=u.canvas.width;canvas.height=u.canvas.height
      const c=canvas.getContext('2d')
      c.drawImage(u.world.canvas,0,0,canvas.width,canvas.height)
      c.drawImage(u.canvas,0,0)
      return canvas.toDataURL('image/jpeg',.97).split(',')[1]
    },[view,props,t])
    fs.writeFileSync(path.join(dir,name+'.jpg'),Buffer.from(data,'base64'))
  }
  for(const [k,v] of Object.entries({
    early:['pause'],weapon:['inventory'],magic:['inventory',{tab:1}],empty:['inventory',{tab:2}],emptyPower:['inventory',{tab:3}],
    noNotes:['journal',{tab:1}],firstShop:['shop'],noRecipe:['shop',{tab:1}],title:['title',{},93],controls:['controls'],firstMap:['map',{x:6,y:6}]
  }))await snap(k,...v)
  await at(()=>{
    begin('atrium',199,762,126,{xp:527,level:17,coins:762,ore:5,savedMP:72,health:6,soul:5,names:4,scales:3,verses:2,sigils:2,kills:111,
      charms:['thorn','net','moon'],inventory:['fork','tide','tutor','dirge','coral','thorn','net','moon','hymn','eye','ruby','brine','clapper','petal','glass','shellguard','bluefin','baton','chart','sabre','needle','squall','ember','mirror'],
      records:['arrival','levy','mirror','salt','garden','book','score','west','names'],reserve:['dirge','hymn'],rank:{fork:1,dirge:2,tutor:3},flags:{drift:true,wing:true,plunge:true,thread:true,chime:true,trace:true,carp:true,slot3:true,opened:true,oath:true,twin:true,safeHarbor:true,parted:true}})
    s.events=['first/0','lunch/0','watch/0','boat/1','shore/3','duel/3','palm/135','twelve/167'].map(k=>'watch/'+k)
    for(const r of __dv.rooms){
      if(r.boss)s.known[r.boss]=true
      for(let y=0;y<r.h/270;y++)for(let x=0;x<r.w/480;x++)s.map[(r.gridX+x)+','+(r.gridY+y)]=true
      s.seen[r.id]=true
      for(const o of r.objects)if(o.kind==='rest')s.flags[o.id]=true
    }
    for(const k of ['crab','moth','shell','wisp','warden','twin','whale','eclipse','jelly','pike'])s.bestiary[k]=4
    u.pad.device='pad';u.settings.glyphs='ps'
    u.slots=[s,null,null]
  })
  for(const [k,v] of Object.entries({
    pause:['pause',{index:1}],lateTitle:['title',{},90],slots:['slots'],file:['file',{slot:0}],
    gear:['inventory',{index:2}],arcana:['inventory',{tab:1,index:2}],equipped:['inventory',{tab:2,index:2}],
    charm:['inventory',{tab:2,index:5}],power:['inventory',{tab:3,index:4}],pack:['inventory',{tab:4,index:6}],
    replace:['replace',{key:'eye',index:1}],forge:['shop',{tab:1,index:2}],market:['shop',{index:1}],sold:['shop',{tab:0,index:0}],maxed:['shop',{tab:1,index:1}],
    codex:['codex',{index:1}],bosses:['codex',{tab:1,index:2}],journal:['journal'],friend:['journal',{index:55}],note:['journal',{tab:1,index:2}],names:['journal',{tab:3}],replay:['journal',{tab:4,index:5}],report:['journal',{tab:2}],regions:['journal',{tab:2,index:12}],foes:['journal',{tab:2,index:1}],tales:['journal',{index:1}],
    guide:['manual'],tech:['manual',{tab:1}],keyboard:['bind'],pad:['bind',{tab:1}],video:['settings',{tab:1}],audio:['settings',{tab:2}],
    options:['settings'],system:['system'],music:['music',{index:3}],get:['get',{key:'drift'}],
    ...Object.fromEntries(["drift","wing","plunge","thread","trace","carp","chime","moon","squall","needle","tutor","familiar"].map(key=>['pick'+key,['get',{key},60]])),recital:['recital'],
    death:['death'],map:['map',{x:10,y:6}],travel:['travel'],confirm:['confirm',{key:'还是回去？',then:'稍后仍然可以从灯台再次启程。'}],
    intro:['story',{key:'intro',step:0},135],prose:['story',{key:'intro',step:1},56],page:['dialogue',{lines:[{text:'一人站在高台，一人守在低处。西闸比东闸高一层，回剑时记得抬腕。',who:'双闸值班簿',face:'paper'}],full:true}],outro:['final',{key:'bellChoice'}],credits:['credits',{key:'duet'},82],secret:['final',{key:'duetChoice'}],toll:['credits',{key:'toll'},75],tide:['credits',{key:'tide'},75],bowl:['story',{key:'toll',step:3},187]
  }))await snap(k,...v)
}).catch(e=>{console.error(e);process.exitCode=1})
