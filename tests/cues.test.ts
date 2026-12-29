import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {decodeSamples,baseCue,layeredEffects,mixTake} from '../src/acoustics.ts'
import {makeWave} from '../src/foley.ts'
import {cues,reels,frameCounts} from '../src/soundframes.ts'

const load=(name:string)=>Uint8Array.from(readFileSync('game/assets/fx/'+name+'.wav')).buffer

test('First-hit PCM contains the exact mix of all short voices to 16-bit precision',()=>{
  const packed=reels.map((file,i)=>decodeSamples(load(file),frameCounts[i]))
  const end=reels.map(()=>0),field=decodeSamples(load('field'))
  const dry=new Map<string,Float32Array>()
  for(const [name,[reel,a,b]] of Object.entries(cues)){
    assert.equal(a,end[reel])
    assert.ok(b>a&&b<=packed[reel].length)
    end[reel]=b
    const id=baseCue(name)
    if(!dry.has(id))dry.set(id,makeWave(id))
    const expected=mixTake(name,dry.get(id)!,field)
    assert.equal(b-a,expected.length,name)
    let peakError=0
    for(let i=0;i<expected.length;i++){
      peakError=Math.max(peakError,Math.abs(packed[reel][a+i]/32768-expected[i]))
    }
    assert.ok(peakError<.51/32768,name+' differs from the mix. Run node tools/voices.mjs.')
  }
  assert.deepEqual(end,frameCounts)
})
test('The menu set can start ahead of heavier voices, and all known calls are compiled',()=>{
  for(const id of ['cursor','open','knock','jump','land.deck','swing'])assert.equal(cues[id][0],0,id)
  const ids=new Set(layeredEffects)
  for(const match of readFileSync('src/foley.ts','utf8').matchAll(/case '([^']+)'/g))ids.add(match[1])
  for(const src of readdirSync('src').filter(s=>s.endsWith('.ts'))){
    for(const match of readFileSync('src/'+src,'utf8').matchAll(/\.(?:sound|audio\.play)\('([^']+)'[,)]/g))ids.add(match[1])
  }
  assert.deepEqual([...ids].filter(id=>!cues[id]),[])
})
