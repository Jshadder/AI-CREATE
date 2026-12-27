import type {Flags,Line,Save} from './model.ts'
import type {Movement} from './movements.ts'
import {meeting,meal,handoff,waterline,separation,theDuel,lastGuard,homeward,theCrown,byThePier,reed,afterReeds} from './vows.ts'

// Store only the choices that determine different lines, never dialogue text
// or commands. Do not infer a conversation from a room visit or boss kill.
type State=Pick<Save,'flags'>
interface Episode {
  title:string;room:string;art:string;movement:Movement
  lines:(s:State)=>Line[]
}
const chapters={
  first:{title:'你接第二下',room:'来潮长堤',art:'pledge',movement:'friendship',lines:()=>meeting},
  lunch:{title:'靠窗的位子',room:'引灯亭',art:'pledge',movement:'friendship',lines:()=>meal},
  watch:{title:'停住的秒针',room:'收名关',art:'handoff',movement:'friendship',lines:()=>handoff},
  boat:{title:'最后一口气',room:'鲸落灯塔',art:'lifeboat',movement:'friendship',lines:()=>waterline},
  shore:{title:'别再往西走',room:'潮声剧场',art:'lifeboat',movement:'friendship',lines:()=>separation},
  duel:{title:'门里听见几下',room:'无影舞台',art:'rivalry',movement:'rival',lines:theDuel},
  palm:{title:'半寸',room:'无影舞台',art:'twoHands',movement:'window',lines:lastGuard},
  reed:{title:'芦苇剑',room:'无影舞台',art:'reed',movement:'window',lines:reed},
  crown:{title:'指针又走了',room:'天衡之座',art:'watch',movement:'window',lines:theCrown},
  twelve:{title:'十一，十二',room:'停舟渡',art:'quayside',movement:'window',lines:homeward},
  letters:{title:'明天',room:'芦花渡',art:'letters',movement:'window',lines:()=>afterReeds},
  question:{title:'站在哪边',room:'停舟渡',art:'quayside',movement:'window',lines:()=>byThePier}
} satisfies Record<string,Episode>
type ID=keyof typeof chapters
const keys=['sawBoat','parted','answered','westBell','eastBell','safeHarbor','eclipse','twin'] as const
const prefix='watch/'
export function keep(s:Save,id:ID){
  const k=prefix+id+'/'
  if(s.events.some(prev=>prev.startsWith(k)))return
  const bits=keys.reduce((mask,key,i)=>mask|(+!!s.flags[key]<<i),0)
  s.events.push(k+bits)
}
export interface Memory extends Omit<Episode,'lines'>{id:ID;lines:Line[]}
export function recollections(s:Save):Memory[]{
  const list:Memory[]=[]
  for(const key of s.events){
    if(!key.startsWith(prefix))continue
    const parts=key.split('/'),id=parts[1] as ID,bits=Number(parts[2])
    if(!Object.hasOwn(chapters,id)||!Number.isInteger(bits)||bits<0||bits>255||list.some(row=>row.id===id))continue
    const chapter=chapters[id],flags:Flags={}
    for(let i=0;i<keys.length;i++)flags[keys[i]]=!!(bits&(1<<i))
    const lines=chapter.lines({flags})
    if(lines.length)list.push({...chapter,id,lines})
  }
  return list
}
