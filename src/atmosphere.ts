import type {Room,Settings,Zone} from './model.ts'
import {joinLoop} from './movements.ts'

export const beds={shore:14.87,clock:11.717,well:13.18,wind:18.37}
export type Bed=keyof typeof beds
type Setting={bed:Bed;level:number;speed:number;reflection:number}
const make=(bed:Bed,level:number,speed=1,reflection=0):Setting=>({bed,level,speed,reflection})
const sounds:Record<Zone,Setting>={
  lamplit:make('shore',.195,.885,.073),quay:make('shore',.21),nave:make('well',.092,.92,.095),reef:make('well',.137,.82,.14),
  garden:make('wind',.14,1.13,.024),library:make('clock',.062,.74,.041),tower:make('clock',.18,1,.117),
  foundry:make('clock',.146,1.22,.076),deep:make('shore',.192,.72,.13),opera:make('wind',.05,.78,.121),
  zephyr:make('wind',.236,1.18),palace:make('well',.136,1.083,.081)
}
const places:Record<string,Setting>={
  // When everything else stops there is only the sound of two swords.
  mirror:make('well',.065,.62,.17),tideglass:make('clock',.129,.891,.101),
  quayside:make('shore',.251,1.017,.08),haven:make('shore',.219,.9,.061),
  oldstairs:make('shore',.192,.86,.071),crown:make('wind',.172,.89,.115),
  skywalk:make('wind',.225,1.16),
  reservoir:make('well',.17,.99,.09),still:make('shore',.123,.69,.12),
  heart:make('shore',.13,.82,.116),chamber:make('clock',.172,.88,.17)
}
export function atmosphere(room:Room){
  return places[room.id]||sounds[room.zone]
}
interface Voice {
  src:AudioBufferSourceNode;filter:BiquadFilterNode;gain:GainNode;id:Bed
}
type Load=(url:string)=>Promise<ArrayBuffer>
// A second, non-rhythmic layer can be muted without losing the score or
// any combat telegraph. Dry foley keeps its zero-delay path. Only the
// quiet, filtered reflection of those sounds travels through a delay.
export class Air {
  ctx:AudioContext
  output:GainNode
  load:Load
  echo:GainNode
  scene?:Bed
  level=0
  rate=1
  damp=false
  state=''
  memory=new Map<Bed,AudioBuffer>()
  pending=new Set<Bed>()
  unavailable=new Set<Bed>()
  current?:Voice
  constructor(ctx:AudioContext,master:GainNode,dry:GainNode,load:Load){
    this.ctx=ctx;this.load=load
    this.output=ctx.createGain()
    this.output.connect(master)
    this.echo=ctx.createGain()
    this.echo.gain.value=0
    const low=ctx.createBiquadFilter(),delay=ctx.createDelay(.15)
    low.type='lowpass';low.frequency.value=3680;low.Q.value=.2
    delay.delayTime.value=.076
    dry.connect(delay);delay.connect(low);low.connect(this.echo);this.echo.connect(master)
  }
  request(prefs:Settings,room?:Room,wet=false,weight=1){
    const a=prefs.ambience
    const setting=room&&a&&prefs.vol?atmosphere(room):undefined
    const id=setting?.bed
    const gain=(setting?.level||0)*weight*a
    const reflection=(setting?.reflection||0)*weight*a
    const speed=setting?.speed||1
    const key=id+' '+gain+' '+speed+' '+reflection+' '+wet
    if(this.state===key)return
    this.state=key
    this.scene=id
    this.level=gain;this.rate=speed;this.damp=wet
    const t=this.ctx.currentTime
    this.echo.gain.setTargetAtTime(reflection,t,.09)
    if(!id||this.unavailable.has(id)){this.fade(.39);return}
    if(this.current?.id===id){this.adjust(this.current);return}
    if(!this.pending.has(id))this.begin(id)
  }
  adjust(voice:Voice){
    const t=this.ctx.currentTime
    voice.filter.frequency.setTargetAtTime(this.damp?810:17000,t,.096)
    voice.src.playbackRate.setTargetAtTime(this.rate*(this.damp?.81:1),t,.159)
    voice.gain.gain.setTargetAtTime(this.level*(this.damp?1.31:1),t,.175)
  }
  async begin(id:Bed){
    const {ctx}=this
    let buf=this.memory.get(id)
    if(!buf){
      this.pending.add(id)
      try{
        buf=await ctx.decodeAudioData(await this.load('air/'+id+'.mp3'))
        for(let channel=0;channel<buf.numberOfChannels;channel++){
          joinLoop(buf.getChannelData(channel),buf.sampleRate,.24,.24+beds[id])
        }
        this.memory.set(id,buf)
        if(this.memory.size>2)this.memory.delete(this.memory.keys().next().value!)
      }catch{
        this.unavailable.add(id)
        if(this.scene===id)this.fade(.26)
        return
      }finally{this.pending.delete(id)}
    }
    // Loading can complete after the lift arrives or music mode is opened.
    if(this.scene!==id)return
    const src=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
    filter.type='lowpass';filter.Q.value=.28
    filter.frequency.value=this.damp?810:17000
    gain.gain.value=0
    src.buffer=buf;src.loop=true;src.playbackRate.value=this.rate
    src.loopStart=Math.round(.24*buf.sampleRate)/buf.sampleRate
    src.loopEnd=Math.round((.24+beds[id])*buf.sampleRate)/buf.sampleRate
    src.connect(filter);filter.connect(gain);gain.connect(this.output)
    this.fade(.85)
    this.current={src,filter,gain,id}
    this.adjust(this.current)
    src.start(0,src.loopStart+ctx.currentTime%beds[id])
  }
  fade(duration:number){
    const v=this.current
    if(!v)return
    this.current=undefined
    const now=this.ctx.currentTime
    const a=v.gain.gain
    const value=a.value
    a.cancelScheduledValues(now)
    a.setValueAtTime(value,now);a.linearRampToValueAtTime(0,now+duration)
    v.src.stop(now+duration+.015)
    v.src.onended=()=>{v.src.disconnect();v.filter.disconnect();v.gain.disconnect()}
  }
}
