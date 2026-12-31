import type {Line,Save} from './model.ts'
type Knock=Line['bell']
const mio=(text:string,art?:string,bell?:Knock):Line=>({face:'hero',who:'弥洛',side:1,text,art,bell})
const fei=(text:string,face='fei',art?:string,bell?:Knock):Line=>({face,who:'绯',text,art,bell})

// The two taps mean both “I have your back” and “home”. These exchanges
// are short enough to play on a moving route. Old saves can enter at any
// point, including the mirror from the west before finding the singer.
export const meeting:Line[]=[
  mio('一下是平安，两下是回家。'),
  mio('三下……洛笙，等我。'),
  fei('三下。你又把剑敲在我窗上了。','fei',undefined,'three'),
  mio('绯？我还以为，长大了就见不到水里的你了。'),
  fei('你长高多少，我就长高多少。老规矩，你先出剑。'),
  mio('你接第二下。','pledge','two')
]
export const meal:Line[]=[
  fei('还记得你头一回请我吃饭吗？','fei','pledge'),
  mio('我把碗放在水面上。你在底下捧住了。','pledge'),
  fei('米全喂了鱼。','fei','pledge'),
  mio('等洛笙回来，我给你在桌边摆一副碗筷。','pledge'),
  fei('靠窗的位子，我坐。','fei','pledge','two')
]
export const handoff:Line[]=[
  fei('你看，表针停了。水底的船出事了。','watch','handoff','watch'),
  mio('洛笙的怀表怎么在你这里？','handoff'),
  fei('昨夜她借给我的。她说，在塔门前还给你。','watch','handoff'),
  mio('我陪你下去。','handoff'),
  fei('先学我的步法。红潮来了，迎上去，别回头。','watch','handoff')
]
export const byThePier:Line[]=[
  fei('这回倒是没喂鱼。只是有个孩子问我，我们两个哪个才是水里的那一个。','fei','quayside'),
  mio('你怎么说？','quayside'),
  fei('我说，看你站在哪边。','fei','quayside'),
  fei('明天去长堤的西头吧。我带了两把剑。','fei','quayside')
]
// Both women call this the first rule of fencing. The mirror retains
// their last lesson, even if the player only finds it after the fight.
export function oldWindow(s:Pick<Save,'flags'>):Line[]{
  return [
    mio('玻璃上的雾还没散。那时候，谁先笑，谁就输了。','threeTaps'),
    fei('弥洛，把你那副鬼脸收起来。','fei','threeTaps'),
    mio('教我的那个人先笑了。','threeTaps'),
    fei('好好好。我输。给你留一拍。','fei','threeTaps'),
    mio('我敲三下，你照着敲。第四下，拿剑背接住。','threeTaps'),
    fei('那就得停手。就算剑尖已经挨到你了。','fei','threeTaps'),
    ...(s.flags.safeHarbor?[mio('今天都站在窗外。谁进去擦玻璃？','threeTaps')]:
      s.flags.twin||s.flags.parted?[mio('我那时怎么就没问，停手以后呢。','threeTaps')]:[])
  ]
}
export const waterline:Line[]=[
  mio('绯！他们怎么一动也不动？','lifeboat'),
  fei('十二个孩子。舱底破了，我用表停住了他们的最后一口气。','watch','lifeboat','watch'),
  mio('让船靠岸。我去扳旧水闸。','lifeboat'),
  fei('我去过了。那是双闸，两头要在同一拍落下。无人应我。','watch','lifeboat'),
  mio('下回你先出剑。我会接。','lifeboat')
]
export const separation:Line[]=[
  fei('弥洛，别再往西走了。','watch','lifeboat'),
  mio('你说过会把怀表还给我的。','lifeboat'),
  fei('塔门开的时候，表就得走。表一走，这船就沉了。','watch','lifeboat'),
  mio('可天亮以前我进不了那扇门，洛笙就永远回不来了。','lifeboat'),
  fei('……我知道。她把表给我的时候，我还不知道。','watch','lifeboat')
]
export function theDuel(s:Pick<Save,'flags'>):Line[]{
  return [
    ...(!s.flags.sawBoat?[fei('这艘船上有十二个孩子。我停了怀表，水才没漫过他们的嘴。','watch','lifeboat','watch')]:[]),
    ...(!s.flags.parted?[mio('天亮前，我得用那块表开塔门。不然洛笙就回不来了。','lifeboat')]:[]),
    fei('记得吗？十岁那年，咱们的剑都还没开刃。','fei','pledge'),
    mio('我练到掌心出了血，你也跟着多了一道疤。','pledge'),
    fei('后来你回家吃饭，我还在水底练。总想着哪天能赢你一回。','watch','pledge'),
    ...(s.flags.sentLamp?[
      mio('一盏灯，不也写下两个人的名字了吗？','flyaway'),
      fei('灯可以。表针只有一根。','watch','flyaway')
    ]:[]),
    ...(s.flags.cipher?[
      mio('隔窗那一课，你没忘吧？','threeTaps'),
      fei('这么多年，你的第四下我可没躲过一次。','watch','threeTaps')
    ]:[]),
    mio('西边的双闸，要两个人。我这就和你去。'),
    fei('上回咱俩一起敲门，门里的人听见了几下？'),
    mio('……一下。'),
    fei('双闸也只认得一个弥洛。可这船上有十二个名字。','watch','lifeboat'),
    mio('可我的船上只写着一个名字。'),
    fei('我没法把表给你。换你站在船上，你也没法给我。','mask','rivalry'),
    mio('……绯，把面具摘了。','rivalry'),
    fei('看着你的脸，我怎么出得了这一剑。','mask','rivalry','two')
  ]
}
export function lastGuard(s:Pick<Save,'flags'>):Line[]{
  return [
    ...(s.flags.mercyBeat?[
      mio('你停手了。第一剑，明明刺得过来。','twoHands'),
      fei('说好给你留一拍的。','broken','threeTaps')
    ]:[]),
    fei(s.flags.answered?'我就知道。第二下，你一定接得住。':'最后一剑，你偏了半寸。','broken'),
    mio('等一下。你的手掌……我这回没流血。','twoHands'),
    fei('你刚刚那一剑，我没跟上。','broken','twoHands'),
    mio('表在我手里。针还没走。','twoHands'),
    fei(s.flags.westBell&&s.flags.eastBell?'向东，乘镜梯回钟楼。表一开门，船就会沉。':'等两座副钟响起，东边的镜梯就能送你上塔。表一开门，船就会沉。','broken'),
    mio('那西边呢？'),
    fei('遗物室再往西，是双闸。两头隔着半条街。','broken'),
    mio('我敲一下，你还肯接吗？','twoHands','one'),
    fei('……我的剑，帮我捡一下。','broken','twoHands','two')
  ]
}
// Her first sword was a whole reed. Whichever way the reflection held
// it, one of them had the point and the other had the roots.
export function reed(s:Pick<Save,'flags'>):Line[]{return [
  mio('接着。剑柄朝你。'),
  fei('第一回递剑给我，你可没这么好心。','broken','reed'),
  mio('那根芦苇？哪头算剑柄啊。','reed'),
  fei('我抓的那头。还带着泥呢。','fei','reed'),
  mio('后来我去看过。那片水里长了好大一丛。','reed'),
  fei('是我种的。你说第二天还来。','fei','reed'),
  mio('绯。','reed'),
  fei(s.flags.answered?'嗯。还照刚才那样。我先出剑，你接第二下。':'在西边等我吧。这次可别过十年才来。','fei','reed','two')
]}
export function homeward(s:Pick<Save,'flags'>):Line[]{return [
  mio('十一、十二……最后一个孩子上岸了。','quayside'),
  fei('我在水底住了那么久，头一回听见他们笑。','watch','quayside'),
  mio('你的手。','quayside'),
  fei('看，疤的位置差了半寸。','fei','quayside'),
  mio('现在是两个人了。坐到我旁边来。','quayside'),
  fei(s.flags.eclipse?'晚到了这么久，饭还热吗？':'怀表还给你。碰上躲不开的剑，就敲一下表盖。','fei','quayside','one'),
  mio(s.flags.eclipse?'靠窗那个位子，谁也没动。':'你接第二下。','quayside','two')
]}

export function inviteReeds(s:Pick<Save,'flags'>):Line[]{
  if(s.flags.reedMatch)return [
    fei('输了的人去买早饭。','fei','letters'),
    mio('要是还分不出来呢？','letters'),
    fei('那就各买一份。','fei','letters','two')
  ]
  return [
    mio(s.flags.returnedSword?'你种的那一丛，比我都高了。':'十年了。这片芦苇还在。','reed'),
    fei('说好了第二天来。你把这个「明天」拖得好长。','fei','reed'),
    mio('带剑了。','rushes'),
    fei('跟小时候一样，三招。芦花落地之前，不许碰疼对方。','fei','rushes','one')
  ]
}
export const afterReeds:Line[]=[
  mio('第三招，你以前总抢在我前面。','rushes'),
  fei('那时候我以为，赢你一次，就能站到水面上来。','fei','reed'),
  mio('现在呢？','letters'),
  fei('站在这儿才知道，原来你每次都在等我。','fei','letters'),
  fei('伸手。给你系牢一点。','fei','letters'),
  mio('明天还来吗？','letters'),
  fei('明天。','fei','letters','two')
]

export function theCrown(s:Pick<Save,'flags'>):Line[]{
  if(!s.flags.twin)return []
  if(s.flags.safeHarbor)return [
    mio('表针开始走了。'),
    fei('听见了吗？他们在岸上数着呢。','fei',undefined,'two')
  ]
  return [
    mio('表针走了。……绯！','lifeboat','watch'),
    fei('船在下沉。我用剑卡住了水闸，还能撑一会。','broken','lifeboat'),
    mio('你把剑松开，绯！'),
    fei('去吧。回来时，记得在闸上敲一下。','broken',undefined,'one')
  ]
}

// Every ending keeps the same conditions. This postscript sits after
// the final page and changes only with the outcome of the ferry.
export function postscript(key:string,s:Pick<Save,'flags'>){
  const f=s.flags
  if(!f.twin)return
  if(!f.safeHarbor)return {
    bg:'lifeboat',knock:'knock',
    line:key==='toll'?'从那以后，钟里每响一声，水下就有人敲一下。\n有一封回信，我还没能送到。':'窗边的位子一直空着。\n后来，我常从水下听见第一声。'
  }
  if(key==='toll')return {
    bg:'oneBowl',knock:'pairKnock',
    line:'她把一只盛满饭的碗，轻轻放在水上。\n「这次轮到我请你了。」'
  }
  if(key==='tide')return {
    bg:'quayside',knock:'pairKnock',
    line:'岸上有十二个孩子，挨个儿叫了我的名字。\n轮到绯的时候，她只在我手上敲了两下。'
  }
  return {bg:'breakfastWindow',knock:'pairKnock',
    line:f.bowl?'绯吃得比谁都快。\n「你看！青芥真的在碗底画了一条鱼。」':
      f.meal?'绯坐在靠窗的位子，一粒米也没剩。\n「这一回，轮到鱼看着我吃了。」':'绯坐在靠窗的位子，一粒米也没剩。\n碗底，一尾青花的小鱼正抬头望她。'
  }
}
