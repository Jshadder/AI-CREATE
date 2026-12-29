import type {Line,Save} from './model.ts'

const mio=(text:string,art='locksmith',bell?:Line['bell']):Line=>({who:'弥洛',face:'hero',side:1,text,art,bell})
const fei=(text:string,art='locksmith',bell?:Line['bell']):Line=>({who:'绯',face:'fei',text,art,bell})
export const showing:Line[]=[
  fei('弥洛，替我看看这串钥匙。'),
  mio('你要租房子？'),
  fei('有扇绿门。朝东，早上能晒到太阳。'),
  mio('我的窗子也朝东啊。'),
  fei('我知道。每天一睁眼，就能看见你的脸。'),
  fei('有一天你出门去找洛笙。把镜子翻了过去。'),
  mio('那时候……我还以为你已经走了。'),
  fei('那天我就想，我得有一把能从里面开门的钥匙。'),
  mio('那我们去试试。哪把是你的？'),
  fei('一把在街西，一把在街东。师傅说，得有两个人帮忙才拿得下来。','reflectionSt'),
  fei('你走水下那一层。我想在上面走走。','reflectionSt')
]
export const insideOut:Line[]=[
  mio('里面怎么一点动静也没有？','homeSt'),
  fei('再等一会儿。','homeSt'),
  mio('我都敲第二遍了。','homeSt','two'),
  fei('嗯。还想再听一次。','homeSt'),
  mio('绯？','homeSt','two'),
  fei('来了。','firstHome'),
  mio('……原来你在笑。','firstHome'),
  fei('以前，我得等你先笑。','firstHome'),
  fei('这把铜的给你。','firstHome'),
  mio('你不怕我往后直接推门进来？','firstHome'),
  fei('你会敲的。','firstHome','two')
]
export function atCounter(s:Save){
  const f=s.flags
  if(f.frontDoor)return [mio('掌柜的，我要配把钥匙。'),mio('有个姑娘，怕我把她家的钥匙弄丢了。')]
  if(f.brassBit&&f.silverBit)return [fei('两把都齐了。绿门就在楼下。')]
  if(f.brassBit)return [fei('剩下那把是银的。街东头，得让两面钟上的指针碰一碰。','clockSt')]
  if(f.silverBit)return [fei('西边两道闸，一人过一道，拿那把铜的。','roseSt')]
  return [fei('我走桥上，你走水下。看准了，换我出剑。','reflectionSt')]
}
export function atDoor(s:Save){
  const f=s.flags
  if(f.frontDoor)return [mio('是我。','homeSt','two'),fei('轻点儿。窗台上有两只小燕子刚睡着。','firstHome')]
  return [fei(f.brassBit?'还缺把银钥匙。坐左边的吊梯回铺子，往东走。':'还缺把铜钥匙。坐左边的吊梯回铺子，往西走。','homeSt')]
}
export function keyTrail({flags:f,seen}:Save):[string,string,string[]]{
  if(f.frontDoor)return ['绯有了自己的门。佩戴月蚀怀表，三连斩的末剑命中后，她也能从另一侧接剑。','应门',[]]
  if(!seen.lowbell&&!seen.undertow)return ['从来潮长堤坐船去无名海。白潮殿东头有一条小梯。','白潮殿',['breakwater']]
  if(!f.spareRoom)return [seen.lockshop?'绯站在铺子中央，手里攥着一串钥匙。':'从白潮殿东边下楼，到钥匙铺找绯。','配钥匙的小铺',[seen.lockshop?'lockshop':'lowbell']]
  if(f.brassBit&&f.silverBit)return ['两把钥匙都在手里。去铺子正下方，敲一敲那扇绿门。','门的另一面',['inside']]
  if(f.brassBit)return ['还少一把银的。沿钥匙铺向东走，击响月轮后换绯出剑。','钥匙  1 / 2',[f.firstMoon?'shutters':'needleStreet', 'ironKey']]
  if(f.silverBit)return ['还少一把铜的。从钥匙铺往西，让绯在桥上走。','钥匙  1 / 2',[!f.firstSun?'swallows':!f.starLock?'chainwalk':'glassSteps','brassKey']]
  return ['上面是绯，下面是弥洛。请她去桥上击响日轮，或踩住踏板让你过闸。','钥匙  0 / 2',['swallows','needleStreet']]
}
