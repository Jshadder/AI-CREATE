import type {Weapon,Attack,Art,Save} from './model.ts'

// A small, versioned impression of a duel. Record decisions at action start,
// not controller identifiers, key presses or per-frame state. Each record is
// short enough to travel in the regular save and the validated JSON export.
const steel:Weapon[]=['fork','needle','sabre','dirge','coral','glass','baton','bluefin','tutor','reed','snips']
const cuts:Attack['kind'][]=['cut','rise','finish','low','upper','dive','fall','counter']
const calls:Art[]=['tide','petal','ember','hymn','mirror','squall','lampcord','salvo','stormglass','margins']
const sign='foil1/'
export interface Stroke{
  weapon:Weapon;kind:Attack['kind'];art?:Art;skill?:Weapon;delay:number
}
export class Swordbook{
  private list:string[]=[]
  private last=0
  mark(time:number,weapon:Weapon,kind:Attack['kind'],skill?:Weapon,art?:Art){
    const n=steel.indexOf(weapon),k=art?calls.indexOf(art)+16:cuts.indexOf(kind)+(skill?8:0)
    const delay=this.list.length?Math.max(0,Math.min(35,Math.round((time-this.last)*20))):12
    if(n<0||k<0||!Number.isFinite(delay))return
    this.last=time
    if(this.list.length===24)this.list.shift()
    this.list.push(n.toString(36)+k.toString(36)+delay.toString(36))
  }
  commit(s:Save){
    if(!this.list.length)return
    s.events=s.events.filter(line=>!line.startsWith(sign))
    s.events.push(sign+this.list.join(''))
  }
}
export function impressions(s:Pick<Save,'events'>){
  const code=s.events.find(e=>e.startsWith(sign))?.slice(sign.length)
  const notes:Stroke[]=[]
  if(!code||!/^([0-9a][0-9a-p][0-9a-z]){1,24}$/.test(code))return notes
  for(let i=0;i<code.length;i+=3){
    const weapon=steel[parseInt(code[i],36)],k=parseInt(code[i+1],36)
    notes.push({weapon,kind:cuts[k%8],skill:k>=8&&k<16?weapon:undefined,art:calls[k-16],delay:parseInt(code[i+2],36)/20})
  }
  return notes
}
export const standard:Stroke[]=[
  {weapon:'fork',kind:'cut',delay:.65},
  {weapon:'fork',kind:'rise',delay:.28},
  {weapon:'needle',kind:'low',delay:.56},
  {weapon:'needle',kind:'cut',art:'tide',delay:.94},
  {weapon:'sabre',kind:'finish',delay:.32},
  {weapon:'fork',kind:'dive',delay:.81},
  {weapon:'fork',kind:'counter',delay:.45}
]
export const names:Record<Attack['kind'],string>={cut:'平斩',rise:'回锋',finish:'终斩',low:'低斩',upper:'挑空',dive:'坠钟',fall:'下刺',counter:'还击'}
export const endingMark='answer2/'
export function replies(s:Pick<Save,'events'>){
  return [0,1,2].map(i=>s.events.includes(endingMark+i))
}
