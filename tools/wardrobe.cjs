// End-to-end controller tests for loadouts. Seed only the initial
// inventory, then drive the actual public input and pointer handlers.
const run=require('./study.cjs'),assert=require('node:assert/strict')
run(async({at,page,advance,tap,shot})=>{
  const res=await at(()=>{
    const pad={id:'DualSense Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad,null],configurable:true})
    window.keypad=button=>{
      for(const state of [true,false]){
        pad.buttons[button].pressed=state;pad.buttons[button].value=+state
        advance()
      }
    }
    const tap=keypad
    const expect=(cond,what)=>{if(!cond)throw Error(what+' '+u.top.view+' tab '+u.top.tab+' row '+u.top.index)}
    begin('market',248,222,130,{coins:152,ore:1,inventory:['ruby','fork','eye','tide','thorn','dirge','petal'],charms:['ruby','eye']})
    const view=k=>expect(u.top.view===k,k)
    tap(9);view('pause')
    tap(3);view('inventory')
    expect(!u.onMore&&!u.onAccept,'equipped sword should not prompt')
    tap(3);tap(0)
    expect(!s.reserve.length&&s.weapon==='fork','no-op')
    tap(13);tap(3)
    expect(s.reserve[0]==='dirge'&&s.weapon==='fork','reserve')
    tap(0)
    expect(s.reserve[0]==='fork'&&s.weapon==='dirge','exchange')
    tap(5);tap(13);tap(3)
    expect(s.reserve.join()==='fork,petal','spare spell')
    tap(5);tap(13);tap(13);tap(0)
    view('replace')
    tap(15);tap(1)
    view('inventory');expect(s.charms.join()==='ruby,eye'&&p.hp===130,'no charge on cancel')
    tap(0);view('replace');tap(0)
    view('inventory')
    expect(s.charms.join()==='thorn,eye'&&p.hp===100&&s.savedHP===100,'clamp hp')
    tap(4);tap(4)
    expect(u.top.tab===0&&u.top.index===1,'preserved tab')
    tap(9);view('play')
    go('shop');tap(0)
    expect(s.coins===62&&s.inventory.includes('needle'),'buy')
    tap(0);expect(s.coins===62,'sold out')
    tap(5);tap(13);tap(0)
    expect(s.coins===0&&s.ore===0&&s.rank.dirge===1,'forge')
    tap(0);expect(s.rank.dirge===1,'no double charge')
    tap(1);view('play')
    tap(9);view('pause')
    u.settings.buttons.attack='1'
    u.settings.buttons.map='2'
    u.pad.reload()
    expect(u.pad.name('map')==='Share'&&u.pad.name('map','field')==='□','field/menu labels')
    tap(8);view('map')
    tap(2);expect(u.top.full,'map inspect')
    tap(2);expect(!u.top.full,'map return')
    tap(1);view('pause')
    return {loaded:s.weapon,reserve:s.reserve,charms:s.charms,hp:p.hp,spent:152-s.coins,rank:s.rank.dirge,device:u.pad.device}
  })
  assert.equal(res.device,'pad')
  const click=async(x,y)=>{
    const rect=await page.locator('#frame').boundingBox()
    await page.mouse.click(rect.x+rect.width*x/480,rect.y+rect.height*y/270)
    await advance()
  }
  await click(349,138)
  assert.deepEqual(await at(()=>[u.top.view,u.top.tab]),['inventory',1])
  await tap('k')
  assert.equal(await at(()=>u.top.view),'pause')
  await click(240,200)
  assert.equal(await at(()=>u.top.view),'journal')
  console.log('PASS DualSense profile, shop and wardrobe, pointer shortcuts',res)
}).catch(e=>{console.error(e);process.exitCode=1})
