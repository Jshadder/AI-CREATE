import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DT,W} from '../src/math.ts'
import {Game} from '../src/game.ts'
import {boxes,peak} from '../src/letterspace.ts'
import type {Pop} from '../src/model.ts'
import {foes,bosses} from '../src/catalog.ts'
import {frames} from '../src/frames.ts'
import {beacons} from '../src/beacons.ts'
import {undertow} from '../src/undertow.ts'
import {bestiary} from '../src/bestiary.ts'
import {company} from '../src/company.ts'
import {bossFrames} from '../src/bossFrames.ts'

const bounds={top:11,bottom:225,left:73,right:55}
function check(list:Pop[],cx=0,cy=0){
  const shown=boxes(list,cx,cy,bounds)
  assert.equal(shown.length,list.length)
  for(let j=0;j<shown.length;j++){
    const p=shown[j]
    assert(p.x>=p.w/2&&p.x+p.w/2<W)
    const low=p.x-p.w/2<164?bounds.left:p.x+p.w/2>357?bounds.right:bounds.top
    assert(p.y-p.h/2>=low-1e-7&&p.y+p.h/2<=bounds.bottom+.00001)
    for(const q of shown.slice(0,j))
      assert(Math.abs(p.x-q.x)>=(p.w+q.w)/2-1e-6||Math.abs(p.y-q.y)>=(p.h+q.h)/2-1e-6,
      p.n.text+' '+q.n.text+' at '+[p.x,p.y,q.x,q.y].join())
  }
  return shown
}
test('Gauge lines cover every boss pose and every pose in the field guides',()=>{
 const cels=Object.keys({...frames,...bestiary,...bossFrames,...company,...beacons,...undertow})
 for(const k of [...Object.keys(foes),...Object.keys(bosses)]){
   const h=peak(k)
   assert(h>0)
   for(const code of cels){
     if(code.replace(/\d+$/,'')!==k)continue
     const f=frames[code]||bestiary[code]||bossFrames[code]||company[code]||beacons[code]||undertow[code]
     assert(h>=f[5]/f[6])
   }
 }
})
test('No clamped hit captions collide at the top or either side, even as the camera moves',()=>{
  for(const X of [2,119,239,369,476])for(const Y of [20,116,218]){
    const g=new Game()
    for(let i=0;i<12;i++)g.pop(X,Y,i%3===1?'◆ 528':i===7?'格挡':String(11+i),'#fff9f0',i%3===1?13:9,(i%2?1:-1)*13,.57)
    for(let i=0;i<62;i++){
      g.updateFx(DT)
      const cx=Math.sin(i*.167)*3.2,cy=Math.cos(i*.125)*2.4
      const a=check(g.pops,cx,cy)
      const b=check(g.pops,cx,cy)
      assert.deepEqual(a,b)
    }
  }
})
test('Layout never writes presentation offsets into game events and a single recovery keeps its anchor',()=>{
  const g=new Game()
  g.gainNumber(117,111,23,'hp',true)
  const orig=JSON.stringify(g.pops)
  const [a]=check(g.pops)
  assert.equal(a.x,117)
  assert.equal(JSON.stringify(g.pops),orig)
  g.pop(121,116,'格返','#ffe5a5',11)
  g.gainNumber(121,114,21,'mp')
  g.pop(129,110,'−14','#ff778a',11)
  g.pop(133,115,'◆ 129','#ffdf76',13)
  for(let i=0;i<90;i++){
    g.updateFx(DT)
    if(i===35)g.gainNumber(133,114,2,'mp')
    const old=JSON.stringify(g.pops)
    check(g.pops)
    assert.equal(JSON.stringify(g.pops),old)
  }
})
