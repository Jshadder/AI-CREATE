// Recreate the original spatialised game effects on the 120 Hz replay
// clock, then mux them against "Take the Second Stroke" from the game.
import {readFileSync as read, writeFileSync, mkdirSync,linkSync,existsSync,unlinkSync} from 'node:fs'
import {resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {baseCue,decodeSamples,mixTake} from '../src/acoustics.ts'
import {makeWave} from '../src/foley.ts'
import {clamp} from '../src/math.ts'
import type {AudioEvent} from '../src/model.ts'
const dir=resolve(process.env.FILM||'test-results/cinema')
const list=JSON.parse(read(process.env.LIST||'tools/clips.json','utf8'))
const audio:[number,number,AudioEvent][]=JSON.parse(read(dir+'/record.json','utf8')).audio
const folder=dir+'/sequence'
const music=process.env.MUSIC||'game/assets/snd/promise.mp3'
const out=process.argv[2]||dir+'/Vespers.mp4'
const frameRate=60
const sampleRate=48000
mkdirSync(folder,{recursive:true})
const offsets:number[]=[],parts:number[]=[]
let length=0
for(let i=0;i<list.length;i++){
  offsets.push(length)
  let count=list[i].count
  parts.push(count)
  for(let j=0;j<count;j++){
     const from=dir+'/'+i+'/'+String(j).padStart(5,'0')+'.jpg'
     const to=folder+'/'+String(length++).padStart(5,'0')+'.jpg'
     if(existsSync(to))unlinkSync(to)
     linkSync(from,to)
  }
}
const samples=length*sampleRate/frameRate,frames=new Float32Array(samples*2)
const field=decodeSamples(Uint8Array.from(read('game/assets/fx/field.wav')).buffer)
const voices=new Map<string,Float32Array>()
const last:Record<string,number>={}
audio.sort((a,b)=>offsets[a[0]]-offsets[b[0]]||a[1]-b[1])
for(const [index,t,e] of audio){
  const k=e.name
  const n=Math.floor((offsets[index]*2+t)*sampleRate/120)
  if(last[k]!==undefined&&n-last[k]<(k.startsWith('step')?.058:.027)*sampleRate)continue
  last[k]=n
  if(!voices.has(k))voices.set(k,mixTake(k,makeWave(baseCue(k)),field))
  const sample=voices.get(k)!
  const step=24000/sampleRate*clamp(e.pitch??1,.55,1.7)
  const pan=clamp((e.pan||0)*.63,-1,1)
  const left=Math.sqrt((1-pan)*.5),right=Math.sqrt((1+pan)*.5)
  const end=(offsets[index]+parts[index])*sampleRate/frameRate
  for(let j=n,d=0;d+1<sample.length&&j<samples&&j<end+7810;j++,d+=step){
    const a=Math.floor(d),frac=d-a
    const volume=(e.vol??1)*clamp(1+(end-j)/7810,0,1)
    const v=(sample[a]+(sample[a+1]-sample[a])*frac)*volume
    frames[2*j]+=v*left;frames[2*j+1]+=v*right
  }
}
let peak=0,rms=0
for(const v of frames){peak=Math.max(Math.abs(v),peak);rms+=v*v}
console.log('Foley',audio.length,'sounds',voices.size,'peak',peak.toFixed(2),'rms',Math.sqrt(rms/frames.length).toFixed(3))
writeFileSync(dir+'/effects.f32',Buffer.from(frames.buffer))
const d=length/frameRate
// The friend/duel transition is at 39.30 s. Let the quieter return
// from the same score come forward again on the first reed arena shot.
const coda=offsets[list.findIndex((c:{name:string})=>c.name==='reed')]/frameRate
const musicBed=Number.isFinite(coda)&&!process.env.MUSIC?
  '[1:a]asplit[full][tail];[full]atrim=0:'+(coda+.36)+'[body];[tail]atrim=137.51:'+(137.51+d-coda+.36)+',asetpts=PTS-STARTPTS[return];[body][return]acrossfade=d=0.72:c1=qsin:c2=qsin,'
  :'[1:a]atrim=0:'+d+','
const res=spawnSync('ffmpeg',[
 '-loglevel','error','-nostdin','-y','-framerate',String(frameRate),'-i',folder+'/%05d.jpg',
 '-i',music,'-f','f32le','-ar','48000','-ac','2','-i',dir+'/effects.f32',
 '-filter_complex',
 '[0:v]scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=bicubic,format=yuv420p,fade=t=in:d=0.26,fade=t=out:st='+(d-.62)+':d=0.6[v];'+
 musicBed+'afade=t=in:d=0.15,afade=t=out:st='+(d-2.02)+':d=2,volume=1.09[m];'+
 '[2:a]volume=0.435[fx];[m][fx]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.914:attack=5:release=96:level=0:latency=1[a]',
 '-map','[v]','-map','[a]','-c:v','libx264','-preset','veryfast','-crf','19','-threads','3','-g','120','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','224k','-ar','48000','-t',String(d),
 '-metadata','title=沉钟夜曲 · 游戏实录','-metadata','comment=Standard controller replay / music and effects from Drowned Vespers',
 '-movflags','+faststart',out
],{stdio:'inherit'})
if(res.error)throw res.error
if(res.status)process.exit(res.status)
console.log(length,'frames',d.toFixed(3)+'s',out)

