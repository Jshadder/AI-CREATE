// A single pack of short transients. Sampling at the foley engine's rate
// keeps leading silence and the interval between taps independent of the
// active sound card, MP3 priming and WebAudio's resampling behaviour.
import {samples,type Take} from './samples.ts'
import type {Material} from './remains.ts'
import type {Platform,Zone} from './model.ts'

export function decodeSamples(data:ArrayBuffer,n:number=Object.values(samples).at(-1)![1]):Int16Array {
  const v=new DataView(data)
  const tag=(at:number)=>v.getUint32(at,false)
  if(data.byteLength!==44+n*2||tag(0)!==0x52494646||tag(8)!==0x57415645||
    tag(12)!==0x666d7420||v.getUint32(16,true)!==16||v.getUint16(20,true)!==1||
    v.getUint16(22,true)!==1||v.getUint32(24,true)!==24000||v.getUint16(34,true)!==16||
    tag(36)!==0x64617461||v.getUint32(40,true)!==n*2)throw Error('Incompatible sound pack')
  const pcm=new Int16Array(data,44)
  if(new Uint8Array(Uint16Array.of(1).buffer)[0]===1)return pcm
  for(let j=0;j<n;j++)pcm[j]=v.getInt16(44+j*2,true)
  return pcm
}
type Footing='deck'|'stone'|'metal'|'cloth'|'wet'
const ground:Record<Zone,Footing>={
  lamplit:'stone',quay:'deck',reef:'wet',nave:'stone',foundry:'metal',garden:'stone',
  library:'deck',opera:'cloth',tower:'metal',palace:'stone',deep:'wet',zephyr:'deck'
}
export function footing(zone:Zone,floor:Platform|null){
  if(floor?.kind==='lift'||floor?.kind==='gear')return 'metal'
  if(floor?.kind==='glass'||floor?.kind==='stone')return 'stone'
  if(floor?.kind==='cloud')return 'cloth'
  return ground[zone]
}
type Layer=[take:Take,gain:number,speed?:number,after?:number]
type Sound=[dry:number,...layers:Layer[]]
const layers:Record<string,Sound>={
  'step.deck':[.69,['deck',.52]], 'step.stone':[.58,['boot',.49]],
  'step.metal':[.61,['grate',.48,1.05]],'step.cloth':[.42,['scuff',.47,.91]],
  'step.wet':[.61,['drop',.34,.76,.014],['scuff',.35,1.08]],
  'land.deck':[.78,['deck',.59,.81],['belt',.19,.88,.027]],
  'land.stone':[.8,['boot',.51,.78],['belt',.35,.91,.024]],
  'land.cloth':[.63,['scuff',.49,.78],['belt',.17,1.07,.035]],
  'land.metal':[.73,['grate',.66,.83],['belt',.29,1.08,.029]],
  'land.wet':[.71,['deep',.43,1.28],['boot',.28,.93,.021]],
  jump:[.92,['scuff',.15,1.38]],
  dash:[.91,['deep',.29,1.41]],
  rush:[.93,['tap',.4,1.39],['whip',.2,1.19,.027]],
  squall:[.93,['glaze',.51,.51],['vase',.19,.78,.154]],
  'splash.dip':[.89,['deep',.66],['bubbles',.22,1.2,.128]],
  'splash.rise':[.89,['splash',.62,.97]],
  'splash.rush':[.72,['bubbles',.43,1.37]],
  drink:[1,['drop',.33,.89,.027]],
  heal:[1,['glaze',.17,1.27],['drop',.19,1.04,.054]],
  swing:[.91,['whip',.22,1.1,.01]],
  swing2:[.93,['whip',.26,1.27,.016]],
  slash:[.9,['whip',.28,.88,.01]],
  heavy:[1,['whip',.35,.76,.019],['rasp',.19,.71,.022]],
  bossSlash:[1,['whip',.38,.71,.012]],
  guard:[.88,['rasp',.26,1.11]],
  forge:[.86,['bronze',.46,.96],['clash',.28,.95]],
  parry:[.9,['clash',.59,.84],['rasp',.24,.93,.029]],
  disarm:[.931,['clash',.44,1.57],['belt',.47,1.41,.173],['grate',.19,1.36,.25]],
  unmask:[.87,['scuff',.53,.77],['glaze',.24,1.2,.094]],
  block:[.77,['clash',.4,.76]],
  rubprint:[.83,['book',.4,1.41],['cut',.18,1.49,.07]],
  inscribe:[.83,['book',.46,.74],['reply',.28,1.12,.113]],
  castlampcord:[.86,['drop',.28,1.34],['glaze',.31,1.17,.115]],
  castsalvo:[.9,['belt',.31],['bronze',.24,.83,.026]],
  clink:[.87,['grate',.37,1.31]],
  powder:[.88,['blow',.46,.67],['deck',.32,.55,.046],['mail',.31,.82,.079]],
  caststormglass:[.88,['bubbles',.51],['splash',.14,1.38,.083]],
  relay:[.84,['rasp',.32,1.26],['cut',.36,1.39,.023]],
  castmargins:[.79,['book',.62,1.32],['book',.44,.93,.126]],
  reprise:[.81,['whip',.32,1.22],['book',.39,1.32,.027]],
  casttide:[.8,['splash',.44,1.18],['whip',.25,1.3]],
  castpetal:[.92,['cut',.52,1.05],['cut',.21,1.29,.14],['scuff',.25,1.41,.18]],
  castember:[.71,['blow',.42,.78],['rasp',.28,.83]],
  casthymn:[.88,['bronze',.29,1.3],['reply',.2,.83,.134],['reply',.15,.72,.268]],
  castmirror:[.89,['glass',.45,1.25],['glaze',.42,1.14,.306]],
  castsquall:[.83,['whip',.27,.63],['scuff',.24,.8,.247],['scuff',.17,1.1,.49]],
  payOut:[.78,['belt',.39,1.19],['grate',.23,1.27,.074],['mail',.23,.85,.119]],
  capstan:[.83,['clash',.38,.8],['belt',.41,.84,.07]],
  'step.iron':[.56,['grate',.38,.81],['belt',.28,1.16,.038]],
  'step.warden':[.81,['boot',.82,.71],['mail',.34,.87,.033]],
  'lunge.scuttle':[.48,['tap',.55,1.23],['reply',.47,1.32,.057],['bronze',.42,1.47,.09]],
  'lunge.chest':[.61,['grate',.49,.83],['vase',.37,.91,.038],['belt',.56,1.04,.064]],
  'shoot.quill':[.43,['book',.58,1.03],['cut',.39,.84,.043],['cut',.28,1.12,.091]],
  'heavy.gargoyle':[.69,['vase',.42,.83],['scuff',.28,.67,.016],['mail',.31,1.17,.061]],
  'lunge.hound':[.81,['grate',.35,1.3],['belt',.53,1.31,.026],['bronze',.28,1.48,.054]],
  'step.hound':[.36,['grate',.28,1.68],['tap',.32,1.32,.033]],
  'shoot.pod':[.55,['cut',.44,.93],['drop',.42,.82,.049],['bubbles',.2,1.27,.06]],
  'flap.harpy':[.83,['scuff',.35,.8],['whip',.29,1.13,.044]],
  'flap.eel':[.45,['bubbles',.47,1.51],['splash',.28,1.45,.017]],
  'slash.wheel':[.57,['grate',.45,1.27],['rasp',.42,1.38,.032],['rasp',.32,1.3,.122],['rasp',.23,1.21,.235]],
  'electric.jelly':[.68,['bubbles',.28,.73],['glaze',.44,1.2,.024],['drop',.24,.83,.098]],
  'slash.sentry':[.77,['bronze',.31,.85],['whip',.37,.89,.016],['mail',.45,1.15,.043]],
  'slash.shade':[.59,['cut',.39,1.13],['whip',.52,.69,.036]],
  'shoot.chorus':[.62,['glass',.26,1.31],['drop',.33,1.06,.019],['glaze',.27,.68,.087]],
  'lunge.lancer':[.72,['belt',.46,1.25],['rasp',.54,1.32,.025]],
  'lunge.ceramic':[.59,['glaze',.54,.94],['vase',.37,.93,.014],['glass',.28,1.46,.076]],
  'shoot.lionfish':[.72,['bubbles',.25,1.46],['splash',.24,1.13,.021],['whip',.31,1.55,.066]],
  'bell.coil':[.82,['bubbles',.18,.83],['bronze',.31,1.06,.035],['glass',.34,.93,.161]],
  'jump.pierrot':[.43,['boot',.49,1.13],['vase',.29,1.6,.044],['tap',.31,1.8,.112]],
  'sew.reel':[.65,['grate',.48,1.19],['belt',.38,1.56,.033],['scuff',.26,1.37,.063]],
  'flap.raptor':[.66,['whip',.39,1.45],['rasp',.31,1.72,.073],['belt',.25,1.1,.109]],
  'flap.dart':[.51,['cut',.38,1.21],['book',.32,1.48,.032],['tap',.26,1.67,.097]],
  'slash.lamplighter':[.62,['whip',.32,.74],['bronze',.32,1.24,.036],['glass',.19,1.3,.071]],
  'flap.moth':[.75,['book',.19,1.64,.015],['cut',.25,1.27,.058]],
  'slash.pike':[.87,['rasp',.48,1.29],['whip',.29,.87,.032]],
  'slash.shell':[.87,['vase',.27,.82],['boot',.31,.72,.038]],
  'shoot.rose':[.58,['cut',.52,.98],['book',.37,.92,.044],['cut',.23,1.31,.082]],
  'shoot.voice':[.43,['deep',.41,.86],['glass',.21,.56],['bubbles',.18,1.38,.09]],
  'shoot.bubble':[.36,['bubbles',.47,.87],['drop',.37,.74,.03]],
  'shoot.paper':[.48,['book',.64,1.1],['book',.49,.76,.032],['scuff',.24,1.21,.11]],
  'shoot.dial':[.36,['tap',.77,.83],['bronze',.35,1.18,.016],['reply',.44,1.51,.077]],
  'shoot.silk':[.45,['scuff',.39,1.12],['whip',.23,1.19,.032],['glaze',.19,1.02,.057]],
  'shoot.fold':[.51,['book',.47,1.31],['cut',.42,1.28,.03],['reply',.38,.96,.071]],
  'shoot.glaze':[.51,['vase',.36,1.2],['glaze',.47,.79,.029]],
  'shoot.plume':[.56,['cut',.33,.94],['whip',.19,.72,.013],['scuff',.29,.74,.061]],
  'shoot.pupil':[.47,['bronze',.35,.61],['glass',.26,.64],['deep',.29,.84,.027]],
  'shoot.vigil':[.56,['glass',.23,.9],['bubbles',.21,1.48,.035],['drop',.24,.74,.087]],
  'gun.after':[.68,['mail',.24,1.12],['grate',.25,1.16,.079]],
  hook:[.92,['belt',.23,1.31,.033]],
  glass:[.77,['glass',.61,1.15]],
  'break.ceramic':[.86,['vase',.87]],
  'break.glass':[.9,['glass',.94,.77]],
  'break.page':[.29,['book',.73,.9],['cut',.7,1.22,.017]],
  'break.seed':[.26,['cut',.79,.73],['drop',.48,1.48,.029]],
  'break.chord':[.28,['reply',.8,1.29],['glaze',.53,.91,.041]],
  'break.wall':[.83,['blow',.67,.8],['mail',.28,.71,.077]],
  'break.seal':[.78,['bronze',.65],['glass',.53,.95,.031]],
  lever:[.87,['belt',.56,.8]],
  knock:[.87,['tap',.63]],
  pairKnock:[.87,['tap',.63],['reply',.56,1,.246]],
  threeKnocks:[.87,['tap',.63],['reply',.56,1,.246],['tap',.72,1.06,.59]]
}
// Light and heavy contact have a shared material, the last blow releases
// the broken pieces. A moth and a porcelain shell cannot die the same way.
const response:Record<Material,[Layer,Layer]>={
  bronze:[['bronze',.52,1.26],['mail',.58,.76]],
  iron:[['clash',.42,.92],['mail',.64]],
  china:[['glaze',.66,.91],['vase',.71,1.13]],
  wing:[['scuff',.47,1.24],['whip',.36,.72]],
  brine:[['deep',.59,1.31],['splash',.57,1.18]],
  spirit:[['reply',.45,.66],['glass',.43,.7]],
  silk:[['rasp',.51,1.14],['book',.62,.71]],
  petal:[['cut',.52,.94],['cut',.54,.65]]
}
for(const kind of Object.keys(response) as Material[]){
  const [impact,fall]=response[kind]
  layers['hit.'+kind]=[.78,impact]
  layers['crush.'+kind]=[.81,impact,['blow',.41,.91]]
  layers['critical.'+kind]=[.89,impact,['blow',.42,1.13],['rasp',.28,1.12,.042]]
  layers['die.'+kind]=[.83,fall]
}
export const layeredEffects=Object.keys(layers)
export function baseCue(k:string){return k.split('.',1)[0]}
export function mixTake(k:string,dry:Float32Array,pcm?:Int16Array){
  const recipe=layers[k]
  if(!pcm||!recipe)return dry
  const [gain,...parts]=recipe
  let n=dry.length
  for(const [key,,rate=1,after=0] of parts){
    const [a,b]=samples[key]
    n=Math.max(n,Math.round(24000*after)+Math.ceil((b-a)/rate))
  }
  const out=new Float32Array(n)
  for(let i=0;i<dry.length;i++)out[i]=gain*dry[i]
  for(const [key,gain,rate=1,after=0] of parts){
    const [a,b]=samples[key],start=Math.round(24000*after)
    for(let i=start;i<n;i++){
      const pos=a+(i-start)*rate
      if(pos>=b-1)break
      const j=Math.floor(pos)
      out[i]+=(pcm[j]+(pcm[j+1]-pcm[j])*(pos-j))*gain/32768
    }
  }
  // A soft knee leaves low-level detail intact without an attack delay.
  for(let i=0;i<n;i++){
    const v=Math.abs(out[i])
    if(v>.62)out[i]=Math.sign(out[i])*(.62+.22*Math.tanh((v-.62)/.22))
  }
  return out
}
