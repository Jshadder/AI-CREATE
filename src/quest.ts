import type {Save,Reward} from './model.ts'
import {direction,waypoints} from './story.ts'
import {rooms,worldCell} from './world.ts'
import {zones} from './catalog.ts'
export type Quest=[string,string,string,string,string]
export function journalEntries(s:Save,room:string,guide=true){
    const [a,b]=direction(s,room)
    const entries:Quest[]=[
      [a,guide?b:'寻找洛笙，查清这座城市夜里发生的事。','hero','主线',''],
      ['点灯的名字','寻找被海水冲走的黄铜铭牌。守灯人柯文在外港的引灯亭等着我。','light',s.names+' / 6',s.flags.restored?'六枚名字都已归还，得到了第三枚扣针。':''],
      ['鲸的余音','在鲸骨回廊中找齐三枚鲸鳞。寻鲸客岚愿意用一首治伤的曲子交换。','diver',Math.min(s.scales,3)+' / 3',s.flags.whaleSong?'岚把最后一口鲸息教给了我。':''],
      ['遗失的小节','四页被潮水打散的乐谱。阿昼似乎知道一些线索。','child',s.verses+' / 4',s.verses>=4?'下一次合奏，记得停一拍。':''],
      ['裂开的星盘','三枚刻盘能转动西侧观测室的仪轨。','ink',s.sigils+' / 3',s.sigils>=3?'刻盘已齐，可以开启小行星馆了。':'']
    ]
    const list=entries.filter((_,i)=>!i||i===1&&(s.flags.metLight||s.names)||i===2&&(s.flags.meetDiver||s.scales)||i===3&&(s.verses||s.flags.meetChild)||i===4&&s.sigils)
    if(s.flags['rest.lantern']||s.seen.school||s.seen.solfege||s.flags.metLight){
      const n=+!!s.flags.pupil + +!!s.flags.concert
      const hint=!s.flags.pupil?'引灯亭右侧有道楼梯通向水手学舍。别动，等金珠进框再格返。敲醒猫，就能带走听潮匕。':'水手学舍以西的二重奏室，向右击钟，剑尖闪金光时换装。练成两次合鸣。'
      list.push(['学舍里的猫',hint,'cat','练习  '+n+' / 2',n===2?'猫醒了。听潮匕、星铁和银铢已经收下。木架背后，还刻着两个歪歪扭扭的名字。':''])
    }
    if(s.seen['zone.opera']||s.flags.trace){
      const levers=+!!s.flags.stageMoon + +!!s.flags.stageStar
      const hint=!s.flags.trace?'去剧院下层的缝衣间，向提词人罗衣借针。':levers===2?'从提线井左上方搭乘吊笼。穿过追光廊，伊蕾正在东侧等人伴舞。':'提线井二层东侧是月幕，三层东侧是星幕。将影子留在蝶纹上，自己踩住另一块。'
      list.push(['两张票根',hint,'stitch','双幕  '+levers+' / 2',s.flags.prima?s.flags.inviteLetter?'提线脱落了。我收下了给白隼的请柬。':'一切都准备好了。谢幕长廊里，有一封寄给天空的请柬。':''])
    }
    if(s.seen['zone.zephyr']){
      const levers=+!!s.flags.featherWest + +!!s.flags.featherEast
      const hint=levers===2?'乘引风桅顶端的升降笼前往积云泊位。沿甲板向西，穿过风暴。':'登上引风桅，点亮上层西侧和中层东侧的调风舵。按住跳跃即可乘风。'
      list.push(['不落地的白隼',hint,'post','调风舵  '+levers+' / 2',s.flags.alcyon?s.flags.replyLetter?'逆风眼终于放晴。我找到了白隼没能寄出的回信。':'逆风眼终于放晴。白隼的信留在西面的空信投递处。':''])
    }
    if(s.seen['zone.palace']||s.flags.carp){
      const valves=+!!s.flags.coldValve+ +!!s.flags.hotValve
      const plates=['fragment1','fragment2','fragment3'].filter(k=>s.flags[k]).length
      list.push(['最后一窑',!s.flags.carp?'鱼纹画坊在上层。青芥有办法让人在釉水中遨游。':valves===2?'水火两全。前往匣钵间，探查东面的守火厅。':'撞开鱼纹闸，潜入底层。水闸在东，火闸在西。','painter','窑闸  '+valves+' / 2',s.flags.chilong?'护窑兽在瓷碗上找到了自己的名字。炉火终于熄灭。':''])
      if(s.flags.carp)list.push(['碗底游鱼',plates<3?'在西边的试釉莲池、东长渠与半空中的悬泉，各有一片碎瓷画。':'把三片碎瓷画带回鱼纹画坊。','painter','瓷片  '+plates+' / 3',s.flags.bowl?'一只装满早饭的碗。母亲说，吃光了，才能看见碗底的鱼。':''])
    }
    if(s.flags.inviteLetter||s.flags.replyLetter){
      const n=+!!s.flags.inviteLetter + +!!s.flags.replyLetter
      const hint=s.flags.invitation?'将两张票带回提线剧院的缝衣间。':n===2?'把请柬和回信交给天风船坞飞鸟驿亭里的邮差。':s.flags.inviteLetter?'往东去天风船坞，寻找白隼藏在逆风眼深处的回信。':'去书阁西侧的提线剧院。谢幕长廊里还留着一封请柬。'
      list.push(['第一排的客人',hint,'prima','信件  '+n+' / 2',s.flags.encore?'木鸟终于等到谢幕。罗衣把顶针戒留给了我。':''])
    }
    return list
}
// The journal and the map share one set of completion conditions. IDs are
// independent from list indices, since new quests insert themselves mid-list.
export function questID(q:Quest){
  return q[2]==='painter'&&q[0]==='碗底游鱼'?'bowl':q[2]
}
export function activeQuest(s:Save,room:string){
  if(!s.tracking)return
  return journalEntries(s,room).find(q=>questID(q)===s.tracking&&!q[4])
}
export function selectQuest(s:Save,q:Quest) {
  const id=questID(q)
  if(q[4])return
  s.tracking=(id==='hero'||id===s.tracking)?'':id
}
const loot:Record<string,Reward>={light:'name',diver:'scale',child:'verse',ink:'sigil',bowl:'pottery'}
const treasureLocations=rooms.flatMap(r=>r.objects.filter(o=>o.reward).map(o=>({r,o,cell:worldCell(r,o.x,o.y-2)})))
function nextMarks(s:Save,id:string){
  const f=s.flags
  if(id==='cat'){
    if(!s.seen.school)return ['lantern']
    if(!f.pupil||!s.seen.solfege)return ['school']
    return ['solfege']
  }
  if(id==='light'&&s.names>=6)return ['lantern']
  if(id==='diver'&&s.scales>=3)return ['haven','stoker']
  if(id==='bowl'&&f.fragment3)return ['atelier']
  if(id==='stitch'){
    if(!f.trace)return ['tailor']
    if(f.stageMoon&&f.stageStar)return ['pinrail','ballet']
    return [!f.stageMoon?'duetHall':'',!f.stageStar?'cues':''].filter(Boolean)
  }
  if(id==='post'){
    if(f.featherEast&&f.featherWest)return ['cloudbank','tempestEye']
    return [!f.featherEast?'spinnaker':'',!f.featherWest?'weathercock':''].filter(Boolean)
  }
  if(id==='painter'){
    if(!f.carp)return ['atelier']
    if(f.hotValve&&f.coldValve)return ['sagger','dragon']
    return [!f.hotValve?'hotvalve':'',!f.coldValve?'coldvalve':''].filter(Boolean)
  }
  if(id==='prima'){
    return f.invitation?['tailor']:f.replyLetter&&f.inviteLetter?['postbox']:f.replyLetter?['ovation']:['drifting']
  }
  return []
}
export function questClue(s:Save,q:Quest){
  const id=questID(q),targets=nextMarks(s,id)
  const open=treasureLocations.filter(a=>!s.flags[a.o.id]&&Object.hasOwn(loot,id)&&a.o.reward===loot[id])
  const cells=open.filter(a=>s.map[a.cell]).map(a=>a.cell)
  if(!targets.length&&open.length){
    const known=open.filter(a=>s.map[a.cell])
    if(known.length){
      const seen=known.slice(0,3).map(a=>a.r.name).join('、')
      return {desc:'已到访的线索地点有'+seen+'。查看潮汐图中的星标。',targets,cells}
    }
    const names=[...new Set(open.map(a=>a.r.zone).filter(z=>s.seen['zone.'+z]).map(z=>zones[z].name))]
    if(names.length)return {desc:'继续探索'+names.slice(0,3).join('、')+'。未踏足的角落里还藏着线索。',targets,cells}
  }
  return {desc:q[1],targets,cells}
}
export function objectives(s:Save,room:string):[string,string]{
  const q=activeQuest(s,room)
  if(q)return [q[0],questClue(s,q).desc]
  return direction(s,room)
}
export function mapMarks(s:Save,room:string){
  const q=activeQuest(s,room)
  if(q)return questClue(s,q)
  return {targets:waypoints(s),cells:[] as string[]}
}

