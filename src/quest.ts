import type {Save,Reward} from './model.ts'
import {keyTrail} from './doorstep.ts'
import {direction,waypoints} from './story.ts'
import {remaining,unmoored,address} from './correspondence.ts'
import {promisedLight} from './paper.ts'
import {rooms,world,worldCell} from './world.ts'
import {zones} from './catalog.ts'
export type Quest=[string,string,string,string,string]
// Reaching the tower first and following the whale's song lead to the
// same opponent. The hints use only information already discovered.
function oldFriend(s:Save):[string,string,string[]]{
  const f=s.flags
  if(f.safeHarbor&&!f.reedMatch)return ['绯留了两把练习剑。回「来潮长堤」最西头，去芦苇丛里赴约。','芦花渡',['breakwater']]
  if(f.safeHarbor)return ['一人一剑。绯说，明天靠窗的位子给她留着。','已靠岸',[]]
  if(f.holdWest)return ['船头的灯动起来了。去双闸西边的停舟渡，和绯一起扳下绞盘。','最后一条缆绳',['quayside']]
  if(f.holdEast)return ['第二道剑光更高。敲钟以后跳上短台，等剑光贴近金环，格返。','双闸  1 / 2',['tideglass']]
  if(f.twin)return [!s.seen.tideglass?(f.towerOpened?'绯还在水下撑着。':'我们有两道不同的掌纹。')+'去无影舞台西边，穿过遗物室。双闸还等着我应一剑。':'敲响东闸的钟，等绯的剑光来到金环附近再格返。','双闸  0 / 2',s.seen.tideglass?['tideglass']:['mirror','ruin']]
  if(f.westBell&&f.eastBell)return ['她在海底的无影舞台。去塔顶的「十二点前」，搭乘灯台右侧的镜梯。','塔门之前',['meridian','mirror']]
  if(f.thread)return ['绯带走了表。沿潮声剧场向西，在鲸椎井找星环，穿过肋骨，回到练剑的地方。','月蚀怀表',['spine','fossil','mirror']]
  if(f.sawBoat)return ['水底有一艘船，船上有十二个人在等她回来。穿过鲸骨回廊，到西面的潮声剧场。','停下的时针',['choir']]
  if(f.warden)return [f.plunge?'从铸钟井的底层向西走。绯在鲸骨回廊，我想知道那块表怎么了。':'表针停住时，绯回到了海床。先到铸所取得坠钟，击穿地面的金纹石板。','一声平安',f.plunge?['haven']:['furnace']]
  if(!f.meal)return ['绯说她还记得第一顿饭。在收名关之前，去引灯亭的灯台西边找她坐一会儿。','旧友',['lantern']]
  return ['米全喂了鱼。等洛笙回来，还得请她好好吃一顿。先一起过收名关。','两声回家',['customs']]
}
export {promisedLight} from './paper.ts'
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
    if(s.seen['zone.lamplit']||s.flags.wick){
      const [hint,stage]=promisedLight(s)
      list.push(['灯纸的背面',hint,'fei',stage,s.flags.sentLamp?hint:''])
    }
    if(s.flags.sentLamp)list.push(['纸船里的信',address(s),'postcard','回信  '+(3-unmoored(s).length)+' / 3',s.flags.gotSnips?'左边口袋里有把剪子。右边是姜糖，糖纸上也打着一个没解开的结。':''])
    if(s.flags.inviteLetter||s.flags.replyLetter){
      const n=+!!s.flags.inviteLetter + +!!s.flags.replyLetter
      const hint=s.flags.invitation?'将两张票带回提线剧院的缝衣间。':n===2?'把请柬和回信交给天风船坞飞鸟驿亭里的邮差。':s.flags.inviteLetter?'往东去天风船坞，寻找白隼藏在逆风眼深处的回信。':'去书阁西侧的提线剧院。谢幕长廊里还留着一封请柬。'
      list.push(['第一排的客人',hint,'prima','信件  '+n+' / 2',s.flags.encore?'木鸟终于等到谢幕。罗衣把顶针戒留给了我。':''])
    }
    if(s.flags.safeHarbor&&s.flags.keeper){
      const [hint,stage]=keyTrail(s)
      list.push(['谁在敲门',hint,'fei',stage,s.flags.frontDoor?hint:''])
    }
    if(s.flags.oath||s.flags.sawBoat||s.flags.parted||s.flags.twin){
      const [hint,stage]=oldFriend(s)
      list.push(['靠窗的位子',hint,'twin',stage,s.flags.safeHarbor?(s.flags.reedMatch?'两把练习剑上，都有她亲手系的红绳。':'十二个人都上了岸。去来潮长堤西头找绯过招。')+'戴上月蚀怀表，格返或贴身闪避时，绯还会接上第二剑。':''])
    }
    return list
}
// The journal and the map share one set of completion conditions. IDs are
// independent from list indices, since new quests insert themselves mid-list.
export function questID(q:Quest){
  if(q[0]==='谁在敲门')return 'doorstep'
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
  if(id==='doorstep')return keyTrail(s)[2]
  if(id==='twin')return oldFriend(s)[2]
  if(id==='postcard')return remaining(s)
  if(id==='fei')return promisedLight(s)[2]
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
  if(world[room]?.tune==='doorstep'&&!s.flags.frontDoor)return {targets:keyTrail(s)[2],cells:[] as string[]}
  if(world[room]?.zone==='lamplit'&&!s.flags.sentLamp)return {targets:promisedLight(s)[2],cells:[] as string[]}
  if(s.flags.twin&&['ruin','mirror','tideglass','quayside','oldstairs'].includes(room)){
    if(!s.flags.safeHarbor)return {targets:s.flags.holdWest?['quayside']:['tideglass'],cells:[] as string[]}
    if(!s.flags.ebbLift&&(room==='oldstairs'||room==='quayside'))return {targets:['oldstairs'],cells:[] as string[]}
  }
  return {targets:waypoints(s),cells:[] as string[]}
}

