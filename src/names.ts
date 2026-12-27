// Each recovered name refers to a person with an address and a reply.
// Use the room's reward ID. No new persistence key is needed for old journeys.
import {world,worldCell} from './world.ts'
import type {Save} from './model.ts'

function card(id:string,who:string,job:string,color:string,clue:string,front:string,back:string){
  const room=world[id],plaque=room.objects.find(o=>o.reward==='name')!
  return {who,job,room,color,clue,front,back,key:plaque.id,cell:worldCell(room,plaque.x,plaque.y-3)}
}
export const names=[
  card('docks','砾生','解缆工','#ffb05a','外港拴船闸，抬头看西侧的绳结。','小满，再大一点就教你打水手结。先记住，绳圈可不能往手腕上套。','压舱室送来一条辫绳。结打得很丑，解了很久。'),
  card('orchard','秋蓝','接枝人','#ffa5b9','沉睡果园里的高枝上，有只用铜片折成的鸟。','又借你那本字典一季。你问我为什么总借同一本，等杏子熟了就告诉你。','夹在「杏」字那页的花被人拿走了。原处多了一张船票。'),
  card('sluice','桥九','铸匠','#ff8942','铸所底层的冷却渠，红潮幕西侧。','小雀，爹把那颗齿轮磨短了一点。长针走到晚饭的时候，就会多停一会儿。','今天收工早。吃过了饭，天居然还亮着。'),
  card('ballast','小满','见习水手','#8affee','从鲸骨回廊绕回外港，压舱室横梁上挂着一条辫绳。','哥哥，我够得着缆桩啦。师傅说我这双手打的结，只有全港口最好的水手能解开。','他今天低下头，让我亲手把辫子扎在他头上。'),
  card('pendula','弦墨','抄书员','#cfa4ff','悬卷廊的摆锤之上，有一本迟迟没能归还的字典。','秋蓝，字典不用还了。借阅卡背面没留空位，我怕换了新的，就看不见你第一年写的字。','我们在船上分了一颗熟杏。她说园子里永远缺个给树取名的人。'),
  card('pawl','雀儿','校时员','#8acfff','钟塔西侧的逆齿轮，沿右边的齿面向上。','第七齿矮了一线。我量了三次。按规矩该换新的，可我已经好些天没和爹一起吃饭了。','修理簿上写着「走时准确」。落款处画了两双筷子。')
]
export const nameByRoom=Object.fromEntries(names.map(a=>[a.room.id,a]))
export function inscription(s:Save,i:number){
  const a=names[i],b=names[(i+3)%6]
  const found=!!s.flags[a.key],returned=found&&!!s.flags.restored
  const partner=!!s.flags[b.key],visited=s.seen['zone.'+a.room.zone]
  const title=found?a.who:visited?'字迹模糊':'尚未找回'
  const region=found?a.room.name:visited?'已踏足':'潮雾之中'
  const letter=found?a.front:visited?a.clue:'越过新的海岸，再回来看看。'
  const reply=returned?a.back:found?(partner?'另一枚铭牌上刻着「'+b.who+'」。把六枚都带回引灯亭。':'有另一个名字，藏在还没找回的铭牌里。'):''
  return {title,region,letter,reply,found,returned,partner}
}

