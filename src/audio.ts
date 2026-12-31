import {MasterDecoder} from './score-decoder.ts'
import {arrived} from './loading.ts'
import {Air} from './atmosphere.ts'
import {type Movement,region,startAt,fadeTime,isBattle,joinLoop} from './movements.ts'
import {url,unpack} from './draw.ts'
import {sat,clamp,TAU,rnd,lerp,seed,mod} from './math.ts'
import type {Music,Settings,AudioEvent} from './model.ts'
import {reels,frameCounts,cues} from './soundframes.ts'
import {baseCue,decodeSamples,mixTake} from './acoustics.ts'
import {makeWave} from './foley.ts'

export const score:Record<Music,[string,string,string]> = {
  overture:['十三响之前','THE LAST FERRY','cover'],
  quay:['归航者','HIGH WATER','quay'],
  nave:['四千一百六十盏灯','VIGIL IN GLASS','nave'],
  garden:['致明年的春天','A GARDENER’S LETTER','garden'],
  foundry:['红铜与昨日','INTO THE CRUCIBLE','foundry'],
  reef:['睡在海底的鲸','SLEEPING GIANTS','ribs'],
  library:['合订本','PALIMPSEST','library'],
  opera:['遗落在座位上的你','THE EMPTY SEAT','opera'],
  zephyr:['把回信交给风','AIR MAIL','zephyr'],
  tower:['借一刻黎明','BORROWED HOURS','tower'],
  palace:['游出瓷碗的鱼','THE LIVING GLAZE','palace'],
  lamplit:['把名字写在背面','ON THE OTHER SIDE','lamplit'],
  doorstep:['从里面打开的门','A KEY OF HER OWN','locksmith'],
  fourth:['给你留一拍','A BEAT TO KEEP','practiceWindow'],
  deep:['无名者的挽歌','THE NAMELESS SEA','abyss'],
  duel:['收名夜','THE LEVY','cloister'],
  solitude:['无人应我','NO ONE ANSWERED','fareTicket'],
  promise:['你接第二下','TAKE THE SECOND STROKE','rivalry'],
  masque:['无人喝彩的独舞','ONE LAST PIROUETTE','enpointe'],
  tempest:['振翅的城','THE CITY TAKES WING','cyclone'],
  scissors:['剪去烛心','THE WICK TRIMMER','chrysalis'],
  kiln:['最后一窑','THE FIRE KEEPER','cynosure'],
  final:['逆行的长针','THE THIRTEENTH TOLL','deep'],
  dawn:['一小节明天','A MEASURE OF TOMORROW','dawn']
}
// An offline file stores compressed music in inert data blocks, following
// the title program. Resolve as soon as the requested cue has arrived.
// No round-trip through fetch() or decoding megabyte-sized data URLs.
async function sheet(name:string):Promise<ArrayBuffer>{
  const bank=window.__res
  if(!bank){
    const r=await fetch(url(name))
    if(!r.ok)throw Error(name)
    return r.arrayBuffer()
  }
  await arrived(name)
  const data=bank[name]
  if(!data)throw Error(name)
  return unpack(data.startsWith('data:')?data.slice(data.indexOf(',')+1):data)
}
interface Voice {id:Music;listening:boolean;movement:Movement;gain:GainNode;source:AudioBufferSourceNode;offset:number;start:number;opening?:boolean}
interface EffectsVoice { end:number;gain:GainNode;source:AudioBufferSourceNode;pan?:StereoPannerNode }
export class AudioEngine {
  ctx?:AudioContext
  air?:Air
  master?:GainNode
  soundbus?:GainNode
  musicbus?:GainNode
  settings:Settings
  desired:Music='overture'
  movement:Movement='full'
  current?:Voice
  pending?:Music
  private cue?:{id:Music;at:number}
  listening=false
  desk=new Map<Music,number>()
  errors=new Set<Music>()
  decoder=new MasterDecoder()
  memory=new Map<Music,AudioBuffer>()
  promises=new Map<Music,Promise<AudioBuffer>>()
  position=new Map<Music,number>()
  bank=new Map<string,AudioBuffer>()
  fx=new Set<EffectsVoice>()
  last=new Map<string,number>()
  muted=false
  paused=false
  dim=1
  focus=true
  started=false
  support=true
  suppress=false
  volumeState=''
  private voices:Int16Array[]=[]
  private fallback=false
  samples?:Int16Array
  dry=new Map<string,Float32Array>()
  samplesReady:Promise<boolean>
  constructor(prefs:Settings){
    this.settings=prefs
    // Keep the small set of title and harbour sounds independently playable.
    // A missing or incompatible reel can only affect its own voices.
    this.samplesReady=Promise.all(reels.map(async(file,i)=>{
      try{
        const data=await sheet('fx/'+file+'.wav')
        this.voices[i]=decodeSamples(data,frameCounts[i])
        for(const id of this.bank.keys())if(cues[id]?.[0]===i)this.bank.delete(id)
        return true
      }catch{
        this.needField()
        return false
      }
    })).then(ready=>ready.every(Boolean))
  }
  private needField(){
    if(this.fallback)return
    this.fallback=true
    sheet('fx/field.wav').then(data=>{
      this.samples=decodeSamples(data)
      for(const id of this.bank.keys())if(!this.voices[cues[id]?.[0]])this.bank.delete(id)
    }).catch(()=>{})
  }
  boot() {
    if(this.ctx||!this.support)return
    try{
      const AC=window.AudioContext||(window as any).webkitAudioContext
      const ctx:AudioContext=this.ctx=new AC({latencyHint:'interactive'})
      this.master=ctx.createGain()
      this.musicbus=ctx.createGain();this.soundbus=ctx.createGain()
      this.musicbus.connect(this.master);this.soundbus.connect(this.master)
      // The output path contains no look-ahead compressor: effects reach
      // the audio device on the frame the collision resolves.
      this.master.connect(ctx.destination)
      this.air=new Air(ctx,this.master,this.soundbus,sheet)
      this.master.gain.value=.00001
      this.mix()
    }catch{this.support=false}
  }
  wake(){
    if(!this.support)return
    if(!this.ctx)this.boot()
    const a=this.ctx
    if(!a)return
    this.started=true
    if(a.state!=='running')a.resume().catch(()=>{})
    if(!this.current&&!this.pending&&this.settings.music&&this.settings.vol)this.switchTheme(this.desired)
  }
  visible(yes:boolean){
    this.focus=yes
    this.mix()
    if(this.ctx&&this.started){
      if(!yes)this.ctx.suspend().catch(()=>{})
      else this.ctx.resume().catch(()=>{})
    }
  }
  get available(){return !!this.ctx&&this.ctx.state==='running'}
  async decode(id:Music,replaceable=false) {
    const older=this.memory.get(id)
    if(older){
      this.memory.delete(id);this.memory.set(id,older)
      return older
    }
    const exists=this.promises.get(id)
    if(exists)return exists
    const p=(async()=>{
      const data=await sheet('snd/'+id+'.mp3')
      const position=()=>this.nextOffset(id)
      const out=await this.decoder.decode(this.ctx!,data,{
        position:()=>this.listening||this.pending!==id||this.desired!==id?-1:position(),
        ready:(intro,at)=>{
          // A cutscene skip or a switch back to the music room may have
          // changed the playback head while the worker was seeking.
          if(this.pending===id&&!this.paused&&!this.listening&&this.desired===id&&
              this.current?.id!==id&&Math.abs(position()-at)<.00002&&
              at+intro.duration<region(id,this.movement)[1]){
            this.playScore(id,intro,true,at)
          }
        }
      },()=>replaceable&&this.desired!==id&&this.pending!==id)
      if(id!=='promise'&&id!=='solitude'){
        const [a,b]=region(id)
        for(let channel=0;channel<out.numberOfChannels;channel++)
          joinLoop(out.getChannelData(channel),out.sampleRate,a,b)
      }
      this.memory.set(id,out)
      while(this.memory.size>3)this.memory.delete(this.memory.keys().next().value!)
      return out
    })()
    this.promises.set(id,p)
    return p.finally(()=>this.promises.delete(id))
  }
  anticipate(id:Music){
    if(!this.started||!this.ctx||!this.settings.music||!this.settings.vol||!this.focus||this.memory.has(id)||this.errors.has(id)||this.promises.has(id)||this.promises.size>1)return
    // Decode while the door is closed or the introduction is on screen.
    // An aborted entrance never changes the playing voice.
    this.decode(id).catch(()=>{})
  }
  offset(v:Voice){
    const now=(this.ctx?.currentTime||0)-v.start+v.offset
    if(v.opening)return Math.max(0,now)
    const [a,b]=region(v.id,v.movement)
    return now>=b?a+mod(now-a,b-a):Math.max(0,now)
  }
  elapsed(){return this.current?this.offset(this.current):0}
  fade(v:Voice,duration:number){
    const now=this.ctx!.currentTime
    if(v.movement==='full'){
      const memory=v.listening?this.desk:this.position
      memory.set(v.id,this.offset(v))
    }
    const f=v.gain.gain
    if(f.cancelAndHoldAtTime)f.cancelAndHoldAtTime(now)
    else{
      const level=f.value
      f.cancelScheduledValues(now);f.setValueAtTime(level,now)
    }
    f.linearRampToValueAtTime(0,now+duration)
    v.source.stop(now+duration+.03)
    v.source.onended=()=>{v.source.disconnect();v.gain.disconnect()}
    if(v===this.current)this.current=undefined
  }
  request(id:Music,dim=1,paused=false,movement:Movement='full',listening=false){
    this.listening=listening
    if(!listening||this.cue?.id!==id)this.cue=undefined
    this.movement=id==='promise'||id==='solitude'?movement:'full'
    this.dim=dim
    if(this.paused!==paused){
      if(this.current&&paused)this.fade(this.current,.21)
      this.paused=paused
    }
    this.desired=id;this.mix()
    if(!this.started||this.paused||!this.ctx||!this.settings.vol||!this.settings.music)return
    if((this.current?.id!==id||this.current.opening||this.current.movement!==this.movement||this.current.listening!==listening||this.cue)&&this.pending!==id&&!this.errors.has(id))this.switchTheme(id)
  }
  // Auditioning a different movement never rewinds the campaign. While
  // decompressing the track, the most recent requested offset wins.
  listenAt(id:Music,at:number){
    const end=region(id)[1]
    this.desired=id;this.movement='full';this.listening=true;this.paused=false
    this.cue={id,at:clamp(at,0,end-.055)}
    this.wake()
    this.request(id,1,false,'full',true)
  }
  listenTime(id:Music){
    if(this.cue?.id===id)return this.cue.at
    if(this.current?.listening&&this.current.id===id)return this.elapsed()
    return this.desk.get(id)||0
  }
  async switchTheme(id:Music){
    if(!this.ctx||this.errors.has(id)||this.paused)return
    this.pending=id
    let decoded:AudioBuffer
    try{decoded=await this.decode(id,true)}
    catch(err){
      if(this.pending===id)this.pending=undefined
      if(err instanceof DOMException&&err.name==='AbortError')return
      this.errors.add(id)
      console.warn('Audio unavailable',id,err)
      return
    }
    if(this.pending!==id)return
    this.pending=undefined
    if(this.desired!==id||this.paused)return
    this.playScore(id,decoded,false)
  }
  private nextOffset(id:Music){
    if(this.listening)return this.listenTime(id)
    if(this.movement!=='full')return startAt(id,this.movement)
    if(this.current&&(isBattle(id)||id==='dawn'))return 0
    return this.position.get(id)||0
  }
  private playScore(id:Music,decoded:AudioBuffer,opening:boolean,at?:number){
    const ctx=this.ctx!,old=this.current
    // A chapter can advance while decodeAudioData is in flight. Resolve
    // the requested movement here so an instant skip stays in sync.
    const movement=this.movement
    const listening=this.listening
    const src=ctx.createBufferSource()
    src.buffer=decoded;src.loop=!opening
    if(!opening){
      const [a,b]=region(id,movement),hz=decoded.sampleRate
      src.loopStart=Math.round(a*hz)/hz;src.loopEnd=Math.round(Math.min(b,decoded.duration-.01)*hz)/hz
    }
    if(old?.id===id&&old.opening&&old.movement===movement&&!listening&&!opening){
      // Both sources contain the same PCM. Keep the voice, playhead and
      // any unfinished fade. A 10 ms boundary is a whole sample on both
      // a 44.1 kHz output clock and the native 48 kHz recording.
      const delta=Math.ceil((ctx.currentTime-old.start+.065)*100)/100
      const when=old.start+delta,first=old.source
      if(delta<(first.buffer?.duration||0)){
        src.connect(old.gain)
        src.start(when,old.offset+delta)
        first.onended=()=>first.disconnect()
        first.stop(when)
        old.source=src
        old.opening=false
        return
      }
    }
    const fade=listening||old?.listening?old?.id===id?.086:.32:fadeTime(old?.id,movement,id)
    const gain=ctx.createGain();src.connect(gain);gain.connect(this.musicbus!)
    const offset=at??this.nextOffset(id)
    if(old)this.fade(old,fade)
    const now=ctx.currentTime
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.linearRampToValueAtTime(1,now+(old?fade*.92:.32))
    this.cue=undefined
    this.current={id,movement,gain,source:src,offset,start:now,listening,opening}
    src.start(now,opening?0:offset)
  }
  mix(){
    if(!this.ctx)return
    const {vol,music,fx}=this.settings
    const state=[vol,music,fx,this.dim,this.muted,this.focus].join('/')
    if(state===this.volumeState)return
    this.volumeState=state
    const t=this.ctx.currentTime
    this.master!.gain.setTargetAtTime(this.muted||!this.focus?0:vol*.92,t,.021)
    this.musicbus!.gain.setTargetAtTime(music*this.dim,t,.16)
    this.soundbus!.gain.setTargetAtTime(fx*.78,t,.025)
  }
  synth(name:string){
    if(this.bank.has(name))return this.bank.get(name)!
    const ctx=this.ctx!
    const cue=cues[name]
    const pcm=cue&&this.voices[cue[0]]
    let buf:AudioBuffer
    if(pcm){
      const [,from,to]=cue
      buf=ctx.createBuffer(1,to-from,24000)
      const data=buf.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=pcm[from+i]/32768
    }else{
      const base=baseCue(name)
      let dry=this.dry.get(base)
      if(!dry){
        dry=makeWave(base)
        this.dry.set(base,dry)
      }
      const data=mixTake(name,dry,this.samples)
      buf=ctx.createBuffer(1,data.length,24000)
      buf.getChannelData(0).set(data)
    }
    this.bank.set(name,buf)
    return buf
  }
  play(name:string,volume=1,rate=1,pan=0){
    const ctx=this.ctx
    if(!ctx||this.muted||this.suppress||!this.available||!this.settings.fx||!this.settings.vol||!this.focus)return
    if(this.fx.size>=36)return
    const now=ctx.currentTime
    if(now-(this.last.get(name)??-1)<(name.startsWith('step')?.058:name==='cursor'?.039:.027))return
    this.last.set(name,now)
    const a=ctx.createBufferSource()
    a.buffer=this.synth(name)
    const gain=ctx.createGain()
    gain.gain.value=volume
    a.playbackRate.value=clamp(rate,.55,1.7)
    a.connect(gain)
    const voice:EffectsVoice={end:now+a.buffer.duration/a.playbackRate.value,gain,source:a}
    if(Math.abs(pan)>.025&&ctx.createStereoPanner){
      voice.pan=ctx.createStereoPanner()
      voice.pan.pan.value=pan*.63
      gain.connect(voice.pan);voice.pan.connect(this.soundbus!)
    }else gain.connect(this.soundbus!)
    this.fx.add(voice)
    a.onended=()=>{
      this.fx.delete(voice)
      a.disconnect();gain.disconnect();voice.pan?.disconnect()
    }
    a.start()
  }
  flush(list:AudioEvent[]){
    if(!list.length)return
    for(const event of list)this.play(event.name,event.vol,event.pitch,event.pan)
    list.length=0
  }
}

