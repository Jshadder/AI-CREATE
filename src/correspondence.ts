import type {Game} from './game.ts'
import type {Line,ObjectDef,Save} from './model.ts'

// The three stories are independent. Their lights can be struck in
// either direction, in one flight. Only the finished letters persist.
export const slips=[
  {place:'长明中庭',room:'atrium',flag:'oarSky',size:3,ink:'姐，你在我袖子里缝的暗袋，我找到了。'},
  {place:'晚祷席',room:'vespers',flag:'oarWest',size:3,ink:'每次伸手，都有一颗包着纸的小糖。'},
  {place:'折桅栈道',room:'masts',flag:'oarSalt',size:4,ink:'这回轮到我往你口袋里放东西了。'}
]
type Pages=Pick<Save,'flags'>
export function unmoored({flags}:Pages){return slips.filter(a=>!flags[a.flag])}
export function remaining(s:Pages){
  if(s.flags.gotSnips)return []
  const next=unmoored(s)
  return next.length?next.map(o=>o.room):['lantern']
}
export function address(s:Pages){
  const next=unmoored(s)
  if(!next.length)return '去外港的引灯亭。三只纸船已经泊在灯台与守灯人之间。'
  return '在'+next.map(a=>a.place).join('、')+'，一跃踏遍同屋所有缀着纸船的灯。落地可以重试。'
}
export function letterLight(g:Game,o:ObjectDef){
  const page=slips.find(a=>a.flag===o.value)
  if(!page||g.s.flags[page.flag])return
  const trail=g.lamps.post
  if(trail.has(o.id))return
  trail.add(o.id)
  g.pulses[o.id+'.pennant']=.57
  if(trail.size<page.size)return
  g.turnOn(page.flag)
  g.sound('pairKnock',o.x,.65,1.14)
  g.sound('page',o.x,.81,.92)
  g.vibrate(.28,91,'chime')
  const n=slips.length-unmoored(g.s).length
  g.toast('洛笙的纸船    '+n+' / 3','「'+page.ink+'」','postcard',4.17,'#ffe4a5')
  g.pulses['post.arrival']=.82
}
const little=(text:string,bell?:Line['bell']):Line=>({text,bell,face:'echo',who:'洛笙的字',art:'foldedPost'})
const big=(text:string,bell?:Line['bell']):Line=>({text,bell,face:'hero',side:1,who:'弥洛',art:'foldedPost'})
export function readParcel({flags:f}:Pages):Line[]{
  const alone=f.twin&&!f.safeHarbor||f.parted&&!f.twin
  return [
    big('把三只船拆开，按折痕接在一起。是件小衣裳。'),
    little(slips[0].ink+slips[1].ink),
    big('你晕船。那是姜糖。'),
    little(slips[2].ink+'摸摸左边。','one'),
    big('……好沉。是娘的剪子。你拿它剪了什么？'),
    little('一根绳。小时候你和绯玩水，我怕你们丢下我，就把咱们三个拴在一起。'),
    little('我解不开结，你们两个谁也不肯先走。'),
    little('姐。这回你不用等我来剪。','two'),
    alone?big('剪子我收下了。这个结，我想再试着解一解。'):
      {who:'绯',face:'fei',text:f.safeHarbor?'你看，一点一点，还是解开了。':'这次把结留给我吧。你揣着剪子。',art:'foldedPost'},
    big('右边口袋里……有颗姜糖。')
  ]
}
export function unfinished(s:Pages):Line[]{
  const left=unmoored(s)
  return [
    ...slips.filter(a=>s.flags[a.flag]).map(a=>little(a.ink)),
    little('船挂在纸灯下面。别让脚沾地，连着托一遍，船自己就会漂回来。'),
    big('折痕旁边有几个地名。'+left.map(a=>a.place).join('、')+'。')
  ]
}
