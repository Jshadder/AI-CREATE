import type {Flags,Line,Save} from './model.ts'
import {showing,insideOut} from './doorstep.ts'
import {readParcel} from './correspondence.ts'
import {paperWindow,paperTop,paperAfter} from './paper.ts'
import type {Movement} from './movements.ts'
import {meeting,meal,handoff,waterline,separation,oldWindow,theDuel,lastGuard,homeward,theCrown,byThePier,reed,afterReeds} from './vows.ts'

// Store only the choices that determine different lines, never dialogue text
// or commands. Do not infer a conversation from a room visit or boss kill.
type State=Pick<Save,'flags'>
interface Episode {
  title:string;room:string;art:string;movement:Movement
  lines:(s:State)=>Line[]
}
const chapters={
  showing:{title:'朝东的窗',room:'配钥匙的小铺',art:'locksmith',movement:'full',lines:()=>showing},
  insideOut:{title:'谁在敲门',room:'门的另一面',art:'firstHome',movement:'full',lines:()=>insideOut},
  waterWindow:{title:'戳破的纸灯',room:'水窗驿',art:'twoNames',movement:'full',lines:paperWindow},
  twoNames:{title:'一盏灯两个人',room:'写在背面',art:'twoNames',movement:'full',lines:paperTop},
  flyaway:{title:'最后一笔',room:'写在背面',art:'flyaway',movement:'full',lines:paperAfter},
  foldedPost:{title:'左边口袋',room:'引灯亭',art:'foldedPost',movement:'window',lines:readParcel},
  first:{title:'你接第二下',room:'来潮长堤',art:'pledge',movement:'friendship',lines:()=>meeting},
  lunch:{title:'靠窗的位子',room:'引灯亭',art:'pledge',movement:'friendship',lines:()=>meal},
  watch:{title:'停住的秒针',room:'收名关',art:'handoff',movement:'friendship',lines:()=>handoff},
  glass:{title:'谁先笑谁就输',room:'隔窗剑室',art:'threeTaps',movement:'full',lines:oldWindow},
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
// Add optional choices only to their own chapter. Every old mask
// decodes to the exact original version of the scene.
function fields(id:ID){
  if(id==='duel')return [...keys,'sentLamp','cipher']
  return id==='palm'?[...keys,'mercyBeat']:id==='flyaway'?[...keys,'lastStroke']:keys
}
const prefix='watch/'
export function keep(s:Save,id:ID){
  const k=prefix+id+'/'
  if(s.events.some(prev=>prev.startsWith(k)))return
  const bits=fields(id).reduce<number>((mask,key,i)=>mask|(+!!s.flags[key]<<i),0)
  s.events.push(k+bits)
}
export interface Memory extends Omit<Episode,'lines'>{id:ID;lines:Line[]}
export function recollections(s:Save):Memory[]{
  const list:Memory[]=[]
  for(const key of s.events){
    if(!key.startsWith(prefix))continue
    const parts=key.split('/'),id=parts[1] as ID,bits=Number(parts[2])
    if(!Object.hasOwn(chapters,id)||parts.length!==3||!/^[0-9]+$/.test(parts[2])||list.some(row=>row.id===id))continue
    const names=fields(id)
    if(!Number.isInteger(bits)||bits<0||bits>=1<<names.length)continue
    const chapter=chapters[id],flags:Flags={}
    for(let i=0;i<names.length;i++)flags[names[i]]=!!(bits&(1<<i))
    const lines=chapter.lines({flags})
    if(lines.length)list.push({...chapter,id,lines})
  }
  return list
}
