// At the water window it is the ink that passes through. The two sides
// of one paper lantern can be written on from opposite shores.
import type {Line,Save} from './model.ts'

export function promisedLight(s:Save):[string,string,string[]]{
  const f=s.flags
  if(f.sentLamp)return [f.lastStroke?'正面的名字是她填的。我替她留了整个背面。':'那最后一笔拖出的长尾巴，在云底下也认得出来。','两个人的灯',[]]
  if(f.lampholder)return ['从折纸岬乘链梯上行，跨过信风轨道。把灯芯递给东头水边的人。','写在背面',['skypond']]
  if(f.paperFlame&&f.waterFlame)return ['两点火都亮了。从百叶灯塔最上层往西走，听剪子合上的声音。','一根灯芯',['lamproom','iris']]
  if(!f.wick)return ['沿着街道往东走。水窗驿的窗户开在水面上，两边都能推开。','水窗',['waylight','undersill']]
  if(f.paperFlame)return ['还差水里的那一点。去照影井底向东，穿过退火间，再沿着海灯窟往西走。','灯火  1 / 2',['reedpool']]
  if(f.waterFlame)return ['还差纸上的那一点。登上百叶灯塔中层，沿紫藤长廊向西。','灯火  1 / 2',['vellum']]
  return ['灯笼要两点火。百叶灯塔中层向西去纸坊，退火间下层向西去归信池。哪点先亮都好。','灯火  0 / 2',['vellum','reedpool']]
}

type Chapter=Pick<Save,'flags'>
const mio=(text:string,art='twoNames',bell?:Line['bell']):Line=>({who:'弥洛',face:'hero',side:1,text,art,bell})
const fei=(text:string,art='twoNames',bell?:Line['bell']):Line=>({who:'绯',face:'fei',text,art,bell})
const note=(text:string,art='twoNames'):Line=>({who:'夹在窗缝里的灯纸',face:'paper',text,art})
export function paperWindow({flags:f}:Chapter):Line[]{
  if(f.twin&&!f.safeHarbor||f.parted&&!f.twin)return [
    mio('窗底塞着一张灯纸。正面有个「弥」，背面……'),
    note('「你总嫌灯纸太窄。我把笔尖削细了。」'),
    mio('手指印都还没干。'),
    note('「我在水底留了几盏灯。从旁边跳起来，拿剑托一下。还能往上走。」'),
    mio('绯，你教我这一招的时候，是怕我摔着吧。')
  ]
  return [
    fei(f.safeHarbor?'慢点开。上回你夹了我一绺头发。':'小心窗底下。我的头发！','paperInn','one'),
    mio('一看就知道是你。那年做的灯，怎么还没放？'),
    fei('铺子里说一盏灯只能填一个名字。'),
    mio('你就只填了我的？'),
    fei('嗯。写到「弥」就把纸戳破了。'),
    mio('给我，我补。'),
    fei('先上塔替我拿根灯芯。你跳起来，用剑身托住灯，我从底下推。','twoNames','two')
  ]
}
export function paperReminder({flags:f}:Chapter):Line[]{
  if(f.sentLamp)return [mio('窗框上多了两道墨印。一道从里往外，一道从外往里。','paperInn')]
  if(f.lampholder)return [mio('灯芯还暖着。穿过折纸岬，去信风轨道的东头找她。')]
  if(f.paperFlame&&f.waterFlame)return [mio('两束光都往塔顶去了。顺着百叶灯塔往上走吧。','fresnel')]
  return [note(!f.paperFlame&&!f.waterFlame?'「纸坊的灯在上面，归信池的灯在下面。两点火，养一根灯芯。」':
    !f.paperFlame?'「还差纸坊的火。从灯塔中层沿着紫藤往西走。」':'「还差归信池的火。沿着海灯窟往西走。」')]
}
export function candleBefore({flags:f}:Chapter):Line[]{
  return [
    mio('剪子合上的声音。一声接着一声。','chrysalis'),
    f.twin&&!f.safeHarbor||f.parted&&!f.twin?
      mio('西边那扇门底下，一半灯纸留在这头。被剪下来的那一半呢？','chrysalis'):
      fei('她在剪掉写错的名字。藏好你的半张纸。','chrysalis')
  ]
}
export function paperTop({flags:f}:Chapter):Line[]{
  if(f.twin&&!f.safeHarbor||f.parted&&!f.twin)return [
    mio('灯芯装好了。背面余下这点纸，够写一个字。','flyaway'),
    mio('绯。','twoNames','one'),
    mio('墨水还没干，纸上怎么又多了一横？','flyaway'),
    note('「你把我的绞丝旁写歪了。」','flyaway'),
    mio('她在那一头。等她写完最后一笔，再松手。','flyaway')
  ]
  return [
    mio('正面补好了。背面空着，写你的名字，正好。'),
    fei('你举高一点。我在水底下，得倒着写。'),
    mio('哎。你先别落笔。'),
    fei('怎么了？'),
    mio('那年你明明写得下第二个字。'),
    fei('我写完「弥洛」，怕你还想添上妹妹。就只好戳个洞。'),
    mio('我的灯让洛笙拿去了。这一盏，留给你。','flyaway'),
    fei('笔借我。等我写完最后一笔，你再松手。','flyaway','one')
  ]
}
export function paperAfter({flags:f}:Chapter):Line[]{
  const apart=f.twin&&!f.safeHarbor||f.parted&&!f.twin
  const post:Line={who:'灯绳上系着一张糖纸',face:'echo',text:'姐，老地方。长明中庭、晚祷席、折桅栈道。一路踏着纸灯，别落地。\n三只船会自己回引灯亭。',art:'foldedPost'}
  if(!f.lastStroke)return [
    mio('我松早了。她的最后一笔拖得好长。','flyaway'),
    apart?note('灯纸的边角沾上了另一滴墨。两滴墨并在一起，像一只小小的蝴蝶。','flyaway'):
          fei('喂，弥洛。你看，拖出了一条尾巴。','flyaway'),
    mio('这样，隔多远我都认得。','flyaway'),post
  ]
  return [
    mio('灯转了一圈。一面写着弥洛，另一面是绯。','flyaway'),
    apart?note('水面上敲了两下。','flyaway'):fei('哎，你怎么还攥着笔？','flyaway','two'),
    mio(apart?'平安。回家。':'我一直在等你写第二个字。','flyaway','two'),
    ...(apart?[]:[fei('我叫绯呀，傻瓜。','flyaway')]),post
  ]
}
