import type { Save, BossKind, NPC, Line, ObjectDef, Ability } from './model.ts'
import { npcNames, bosses } from './catalog.ts'
import {meeting,handoff,theDuel,lastGuard,separation,theCrown} from './vows.ts'
import {keyTrail} from './doorstep.ts'
import {promisedLight} from './paper.ts'
import {world} from './builders.ts'
import { owns } from './save.ts'
export const title='沉钟夜曲'
export const titleLatin='DROWNED VESPERS'
export const memories:Record<string,[string,string,string?]>={
  halfPrice:['铺子里的价目表','配钥匙，铜匙三铢，银匙五铢。头一回搬家，送一把备用的。','末尾有一行小字。门里门外各有一道锁。请两位客人一同来取。'],
  oilKey:['掌柜的嘱咐','下雨天转不动，把钥匙在掌心里焐热了再试。','请勿用剑。上回来修锁的姑娘，整扇门都抱来了。'],
  lingering:['量窗纸','东窗，四尺七寸。窗下钉块三尺长的板子，给鸟歇脚。','窗帘要透光。镜子先不用买了。'],
  vellum:['岬上的灯市','灯纸、竹篾、线和一把小刀，都在纸坊领。写好名字，带到岬角来。','每盏灯只许填一个名字。墨洇了就翻过来重写。'],
  windowLamp:['灯铺的窗','风大的时候，别把窗户朝海面开。','木头下面有个小闩。把它拨开，就能把窗开到水底下。'],
  wrongSide:['一张废纸','纸上有个歪歪扭扭的「弥」。写到最后一点，笔尖把纸戳穿了。','从窟窿里透进来一点红。翻过去一看，纸已经被人补好了。'],
  candleTime:['剪烛人','塔上换一截灯芯，要在黑暗里待多久？','她把两把剪子换到左手，右手拢住那朵火。\n「一下也不用。」'],
  twoLocks:['双闸值班簿','一人站在高台，一人守在低处。西闸比东闸高一层，回剑时记得抬腕。','有个孩子歪歪斜斜地添了一句。\n「我矮怎么办？」\n「给你垫块板。」'],
  rollCall:['点名册','请把到岸的孩子一个一个念出来。每到一个名字，就让他把自己的蜡烛吹灭。','最末一行是两种笔迹。\n「船夫呢？」\n「她和我走。」'],
  dish:['一张订单','请烧一只不会空的碗，给避难所。','掌柜划掉了「一只」，在上面写「四千一百六十只」。'],
  pigment:['青料配方','靛青两钱，霜盐少许。\n鱼鳍一律用朱砂，免得孩子分不清哪尾是真的。','浸水后，真的会游走。'],
  firebrick:['两道窑闸','水闸在下层东侧，火闸在西边。随便先开哪道。','最后离开的师傅，把窑炉顶上的鱼放回池里。'],
  kintsugi:['修补痕迹','装不下的姓名，全写在碎瓷的截面上。\n再用金漆沿着裂缝一道一道描过去。'],
  bowl:['碗底','有条红鲤在追一粒米。边沿刻着小字，「明天记得多添一勺」。','和母亲的笔迹一模一样。'],
  returnKiln:['最后一窑','从前，龙守住屋檐，好让我们在下面烧饭。\n这次换我们守着炉火，让它安心地睡。'],
  ticket:['两张票根','一张印着月亮，一张印着星星。撕下的缺口刚好能对在一起。','背面有洛笙的字。\n「第一排太近了。姐姐，咱们坐后面看得清。」'],
  baste:['针线谱','绯带留得长些，走动时好看。要是挂在台边的钉子上，宁肯扯破裙子也不要停。','针线谱的边上有整整十五道划痕。原来提词人也会忘词。'],
  seam:['提线工的便条','井里有三条绳。第一条拉起月亮，第二条升起星星，最后一条绳子是谁的？','是我的。我恐高。'],
  audience:['夹在琴键里的节目单','《寄风者》今晚首演。扮演飞鸟的孩子病了，改由一只木鸟代演。','木鸟不会谢幕。观众鼓了半小时的掌，最后它从天窗飞走了。'],
  ribbon:['一段空白','散场后，座位上多了一条绸带。正反两面各绣了一个字。\n一个是「弥」，另一个被人拆了。'],
  postmark:['过期邮戳','投件人不必写自己的姓名，只要画下回家的路。','信封上画着一座房顶长满蒲公英的小剧院。'],
  parcel:['货物清单','玻璃温室寄来十七封干花，其中一朵惊醒了货舱里的蝴蝶。','从此禁止活物搭船。蝴蝶除外。'],
  weathervane:['调风舵保养法','逆风时不要强扳调风舵。等来风的一霎，给黄铜鸟喂一滴灯油。','另一只在信风舱尽头。它很害羞，别盯着它看。'],
  loft:['鸽舍值日','木鸟已经四十年没有落过地。栏杆上留了一小块空白，照例擦干净，别放别的鸟进去。'],
  airmail:['退件记录','没有找到寄件人，也没有找到收件人。白隼把退信压进自己胸口。','维护号令一百一十七条。禁止给一只鸟寄太多的思念。'],
  arrival:['末班渡船','船夫没收我的钱。他翻了翻册子，说我昨天已经来过一次。','昨夜明明是洛笙的船。我认得这道擦痕。上回搁浅，她把我那柄剑当撬棍使。'],
  levy:['收名细则','夜航入城者，须交付一个名字。字数、来历不限。\n严禁以死者的名字抵偿。','下方一行小字被刀尖刮去，纸背还留着凹痕。\n「收齐十三枚，海退一尺。」'],
  vigil:['点灯记录','长明灯共四千一百六十盏。\n今夜四千一百五十九盏。\n油料无缺。','没灭的是灯。少掉的是一个数灯的人。'],
  garden:['养花须知','海水不可入园，泪水可以。花期若有变动，先去东面的守花人小屋问阿昼。','她会把落下的花朵装进信封，等来年春天寄给自己。'],
  salt:['风干的信','亲爱的蕾莎，你问盐羽能不能送我上天。我在二层屋顶试过了。\n不行。','不过落下去之前，我碰到一朵云。软得很。\n——阿昼'],
  rose:['无刺的蔷薇','她把裙边拆成布条，替每一个受伤的园丁包扎。记得她的人越少，花茎上的刺就越长。'],
  furnace:['炉前守则','凡打捞上岸的铜片，一律入炉。若听见铜片里传出笑声，切勿应答。','有人用炭笔在下面添了一句。\n「可那是我儿子。他笑的时候总是先打嗝。」'],
  pump:['水轮维修单','三联绞盘只是个幌子。抽上来的水，全送到教堂下面的钟里。\n那座城一直在往下沉。'],
  crates:['发货单','钉子四箱，桐油三桶。铭牌六枚，交守灯人柯文。\n签收人一栏空着。','舱板后面有风，像什么人在往一只空瓶子里吹气。'],
  mirror:['镜子的背面','那天我对着海面练剑，挥出一剑，海里就有人还我一剑。','我收手回家吃饭的时候，她还在练。\n——弥洛，十岁'],
  book:['合订本','每本书都从最后一页往回读。先忘记死亡，再忘记婚礼，最后忘记母亲教你的第一个词。'],
  names:['涂改过的名单','末尾一行，洛笙的名字被蓝墨水涂过，又重新写了一遍。\n两次是同一个人的笔迹。','纸张湿透了。背面有她写给我的话。\n「姐姐，轮到我来记住你了。」'],
  west:['暮钟的引文','长针带走今天。短针带走曾经。\n在两者之间，钟匠偷偷藏了一小截明天。'],
  east:['晓钟的引文','如果你听见第十三响，大声喊一个你不愿忘记的名字。\n哪怕你喊的是自己的。'],
  score:['双人演奏法','上声部写给洛笙，下声部写给弥洛。\n末小节两人各休止一拍。','父亲在谱边圈出了小小的空格。\n「留给听众。」'],
  custody:['司钟长的手记','第一年，我把自己的名字放进钟里。我以为这样就够了。','如今我已想不起妻子叫我时的声音。每一代司钟长，都是维铎。'],
  sea:['贝壳里的潮声','把空贝壳贴上耳廓，就能听见海。\n把名字贴上去，就能听见那个人第一次叫你。'],
  final:['排练笔记','姐姐老是抢拍，所以这次我把最后一小节剪了。\n她听见安静，一定会停下来等我。']
}
export const hints:Record<string,string>={
  windowLamp:'水窗下有人。按 {use} 拉开小窗',
  lightFlame:'在空中挥剑 {attack}，点亮系着红带的长明灯',
  wick:'跳起，贴近纸灯时挥剑 {attack}，借力跃上高处',
  chainWick:'跟着绯点亮的灯，连续挥剑。踏灯后还可再闪避',
  reply:'敲钟后留在原地，等剑光贴身按 {parry} 格返',
  highReply:'敲钟后跳上头顶的短台，再按 {parry} 格返',
  carp:'游入青色釉水，方向键自由游动，向上游出时跃起',
  rush:'赤鲤在水中按 {dash} 撞碎鱼纹闸，按 {attack} 放水弹',
  burst:'在水里按 {jump} 上冲。出水时还能再跳、再闪',
  kiln:'东西两道窑闸都打开后，回画坊搭升降笼',
  move:'{left} {right} 移动      {jump} 跳跃',
  leap:'轻按 {jump} 小跳，按住跃得更远',
  swing:'{attack} 挥剑  ·  按住可连斩',
  skill:'{skill} 发动剑式   ·   在装备页选中武器可试剑',
  drop:'薄台上按 ↓ ＋ {jump} 穿下',
  rest:'靠近灯台，按 {use} 休息并记录',
  parry:'敌人出招时按 {parry} 格返，或按 {dash} 闪避',
  spell:'{art} 远程奏术  ·  剑击回复共鸣',
  drift:'朝红色潮幕按 {dash} 穿行',
  airdash:'跃起，在空中按 {dash} 飞越缺口',
  junction:'{map} 查看地图  ·  向上去温室，向右去铸所',
  height:'盐羽能让你在空中再次跳跃',
  smith:'找调律师购买佩饰，或用星铁强化武器',
  thorn:'跃过荆棘，空中也能用 {dash}',
  fragile:'脆玻璃只能短暂停留',
  wing:'跳至高处，再按一次 {jump} 展开盐羽',
  vent:'先听蒸汽声，等白雾消散再走',
  plungeGate:'金纹石板能被坠钟击碎',
  plunge:'跳起后按 ↓ ＋ {attack} 震碎金纹',
  dashjump:'跳到最高处，向前 {dash}，再接一次跳跃',
  thread:'星环亮起时按 {hook} 牵引自身',
  chain:'牵住星环后，可以再次冲刺和跳跃',
  ringGate:'只有牵星索能抓住金色星环',
  bell:'攻击悬钟，打开同色的门',
  doubleGate:'以盐羽登上书架，再用 {hook} 攀向星环',
  chime:'按 {art} 发动复音，击破银墙',
  silver:'靠近白钟，用 {art} 奏术敲响',
  pin:'站在蝶纹上按 {trace} 留影，踏上丝桥。再按可折返',
  sewing:'穿过西侧的吊桥或湖面，下到井底，找罗衣借针',
  backstage:'往下到提线井底，西侧的吊笼通往缝衣间',
  pair:'找齐两块蝶纹，影子与自己各踩一块',
  stitch:'在近侧蝶纹上按 {trace} 留住影子，门就不会落下',
  retrace:'留影后穿过对手，再按 {trace} 沿线折返斩击',
  sail:'在蓝色上升气流中按住 {jump}，松开落下',
  rudders:'中层往东、上层往西，各有一只调风舵',
  wind:'逆风时压低身位，观察羽刃之间的空隙',
  timed:'敲响悬钟，借短暂浮现的桥过河'
}

export function line(face:string,text:string,side=0):Line {
  const who=face==='hero'?'弥洛':face==='sea'?'海声':face==='pro'?'':npcNames[face as NPC]||bosses[face as BossKind]?.name||face
  return {face,who,text,side:face==='hero'?1:side}
}
export const prologue=[
  ['潮历四一六年','海上最后一座城，每夜向海交出十三个名字。'],
  ['昨夜','妹妹的船带回一把断了的音叉。母亲问我，家里什么时候添了第二副碗筷。'],
  ['今夜','我把音叉的另一半系在剑上。\n海那边，有人敲了三下。']
]
export const opening=meeting
export const intros:Record<BossKind,Line[]>={
  lampholder:[
    line('lampholder','一张灯纸，只许写一个名字。'),
    line('hero','好。我只写绯。'),
    line('lampholder','背面藏了谁？'),
    line('hero','背面归她写。'),
    line('lampholder','……她来的时候，也是这么说的。')
  ],
  chilong:[line('chilong','我闻得到。你身上有一顿刚煮好的早饭。'),line('hero','你守在这里多久了？'),line('chilong','第一只碗入窑的时候，他们让我等着。叫全城的人来吃饭，就可以熄火。'),line('hero','火烧得太久了。水都快干了。')],
  prima:[line('prima','今晚是首演。我的搭档飞走了。'),line('hero','飞去哪里了？'),line('prima','天窗没有关。你站到那道光里吧。让我看看，你的影子会跳舞吗？')],
  alcyon:[line('alcyon','投递失败。昨日投递失败。四十年前的今日，投递失败。'),line('hero','你胸口那封信再不放下，就要压断发条了。'),line('alcyon','最后一次。请你……让开航路。')],
  warden:[line('warden','一人一名。这是城门的规矩。'),line('hero','昨晚那个女孩，付了什么？'),line('warden','她替下一位也付过了。可我想不起你的名字。')],
  orchid:[line('orchid','小声些。她们才刚睡着。'),line('hero','花里藏着谁？'),line('orchid','春天没能回来的人。')],
  anvil:[line('anvil','投入铜牌。熔至无声。'),line('hero','这么多年，你们竟然在熔这些名字。')],
  siren:[line('siren','再唱一遍。她教过我的那几小节……'),line('hero','那首曲子，有两个人才能唱完。')],
  scribe:[line('scribe','打捞人，讲讲你的妹妹。身高、笔迹、惯用哪只手？'),line('hero','你们已经抹掉了她。'),line('scribe','我们要抹掉的，一直都是你。')],
  keeper:[line('keeper','昨夜，你是第十三个。洛笙走到这里，硬是把你从钟里换了出去。'),line('hero','那么，我把她换回来。'),line('keeper','总有人觉得自己可以一直敲下去。上一位是我。')],
  twin:theDuel({flags:{}}),
  eclipse:[line('sea','一个名字，换一尺晴空。你欠我们四百一十六年的雨。'),line('hero','把账本翻开吧。让所有人都听听。')]
}
export const outros:Record<BossKind,Line[]>={
  lampholder:[
    line('lampholder','剪子给你。把灯芯分成两股。'),
    line('hero','这么细，我一剪就会断的。'),
    line('lampholder','所以她请我替她剪了。'),
    line('hero','你手里的那一叠……'),
    line('lampholder','全是她写坏的。拿去吧。她还在桥头等你。')
  ],
  chilong:[line('chilong','小姑娘，告诉我，人都来齐了吗？'),line('hero','都在了。你去看看碗底。'),line('chilong','一个个名字，写得那么小……啊。连我的也在。')],
  prima:[line('prima','好轻。原来没有线，我也能跳。'),line('hero','身后的座位上，还摆着一封信。'),line('prima','能替我寄出去吗？请它回来，就坐在第一排。')],
  alcyon:[line('alcyon','收件地址……剧院第一排。'),line('hero','你在城上空绕了这么多年，为什么不下来？'),line('alcyon','他们还在鼓掌。我一停下来，戏就要散了。')],
  warden:[line('warden','红潮拦路时，想想她是怎么穿过去的。')],
  orchid:[line('orchid','替我告诉阿昼……今年的花，照常寄。')],
  anvil:[line('anvil','冷却完成。检出异物。'),line('hero','一块还在震动的钟舌。')],
  siren:[line('siren','沿着我的脊骨走。索的尽头，是你停船的地方。')],
  scribe:[line('scribe','拿走另一把音叉吧。两种声音叠在一起，才敲得动塔上的白钟。')],
  keeper:[line('keeper','你可以去西边，接过这只钟。'),line('keeper','也可以回到来时的船。海现在听得见你。')],
  twin:lastGuard({flags:{}}),
  eclipse:[line('echo','姐姐。这一次，你总算等到我了。')]
}
export function beforeFight(k:BossKind,s:Save){
  if(k==='keeper')return [...theCrown(s),...intros[k]]
  return k==='twin'?theDuel(s):intros[k]
}
export function afterFight(k:BossKind,s:Save){
  if(k==='twin')return lastGuard(s)
  if(k==='warden'&&!s.flags.twin)return [...outros[k],...handoff]
  if(k==='siren'&&!s.flags.twin)return [...outros[k],...separation]
  return outros[k]
}
export const endings:Record<string,{name:string,latin:string,lines:string[],bg:string}>={
  toll:{name:'第十四次守夜',latin:'THE WATCH CONTINUES',bg:'watch',lines:[
    '我把名字放在黄铜盘上，换回了洛笙。','天亮时，母亲又摆出了两副碗筷。','很久以后，有个女孩划船来找我。她说，她记得钟声里有一双手。']},
  tide:{name:'潮落以后',latin:'WHEN THE TIDE EBBS',bg:'tideout',lines:[
    '第十三响没能落下。城市像一艘旧船，慢慢离开了海面。','没有名字的灵魂随潮水远去。我们站在堤上，直到太阳升起来。','回家时洛笙牵着我。她还不记得我是谁，可她知道我总爱抢拍。']},
  duet:{name:'一小节明天',latin:'A MEASURE OF TOMORROW',bg:'home',lines:[
    '六盏小灯依次亮起。洛笙翻到最后一页，我们各自停了一拍。','四千多个声音填满了那一拍。每个声音都在喊另一个人的名字。','那年，海只带走了一座空钟。\n早饭时，母亲问我们，怎么不把船夫也叫上来。']}
}
export function talk(g:Save,o:ObjectDef):{lines:Line[],then?:string} {
  const id=o.value as NPC
  const n=(s:string)=>line(id,s),a=(s:string)=>line('hero',s)
  switch(id){
    case 'painter':
      if(!g.flags.carp)return {lines:[n('站住。你袖子上的鲤鱼还没干。'),a('这是我妹妹替我绣的带子。'),n('别紧张。借它画两笔，进了青色的釉水，就能像我画的鱼一样游。'),n('先去西边的浅池试试吧。记住，在水里加速，连瓷闸也能撞开。'),n('我打碎了一只碗。你若捡到三块画着浪花的瓷片，能带回来给我吗？')],then:'carp'}
      if(!g.flags.bowl&&g.flags.fragment3)return {lines:[n('三片，正好一只。'),a('底下怎么还有一粒米？'),n('这是你家送来的样碗。你母亲说，孩子要是把饭吃光，就画一尾鱼给她。'),n('拿着。碎片上的珍珠，还给原来的主人。')],then:'bowl'}
      if(!g.flags.coldValve||!g.flags.hotValve)return {lines:[n(g.flags.coldValve?'水闸已开。火闸在深处的西边。':g.flags.hotValve?'火闸已开。水闸在最下面那层的东边。':'往西去浅池，往东去长渠。两条水路在底层连起来。'),n('两道窑闸都打开了，就能从我身后下到窑室。')]}
      if(!g.flags.chilong)return {lines:[n('升降笼已经回来了。去吧，底下还有个老家伙，等着开饭呢。')]}
      return {lines:[n(g.flags.bowl?'碗盛着饭。饭盛着太阳。我给它们画两笔，你们把它们带回去吧。':'三片碎瓷画，一片在西边的莲池，一片在东长渠，还有一片在火闸后的悬泉。')]}
    case 'stitch':
      if(!g.flags.trace)return {lines:[n('上台以前，得先把影子缝牢。来，脚往前挪一挪。'),a('这根针能缝住影子？'),n('缝在蝶纹上，走得再远，它也能替你踩着。再扎一针，人就回去了。'),n('坐左边的吊笼。井里向东，月幕在二层，星幕在三层。两幕都升起，才能到屋顶的演出台。')],then:'trace'}
      if(g.flags.invitation&&!g.flags.encore)return {lines:[a('两封信，折成了两张票。'),n('一封写着「请你来看」，一封写着「我一直在看」。'),n('我得把天窗开大些。能替我拿着这枚顶针吗？'),a('灯一灭，人偶转过身来。第一排的座位，终于被一对翅膀盖住了。')],then:'encore'}
      if(g.flags.encore)return {lines:[n('小声点。它们还在第一排睡觉呢。')]}
      if(g.flags.prima)return {lines:[n('伊蕾的信，和天风船坞的回信，带到飞鸟驿亭去。那小伙子知道怎么做。')]}
      return {lines:[n('井里二层通月幕，三层通星幕。自己踩一只蝴蝶，影子踩另一只。两幕都升起，再登上井顶的吊笼。')]}
    case 'post':
      if(g.flags.encore)return {lines:[n('今早头一班载客的船，上头多了一只睡着的木鸟。')]}
      if(g.flags.invitation)return {lines:[n('去找剧院缝衣间里的罗衣吧。今晚她在等两个老朋友。')]}
      if(g.flags.inviteLetter&&g.flags.replyLetter)return {lines:[n('请柬和回信，同一天收到。两位都不肯先去见对方，真是……'),a('都是没有名字的信。还能送到吗？'),n('不写名字也行。你看，信纸折一折，正好是两张票。请交给提线剧院缝衣间里的罗衣。')],then:'invitation'}
      if(g.flags.alcyon)return {lines:[n(g.flags.replyLetter?'提线剧院的谢幕长廊里还有一封请柬。你能把它也带来吗？':'白隼的回信落在逆风眼西边的投递处。替我捡回来吧。')]}
      return {lines:[n('想去云上？引风桅的中层往东，上层往西，两只调风舵都要扳一下。'),n('白隼被困在逆风眼。它要送一封写给剧院的信，收信人的名字却在海里。')]}
    case 'light':
      if(g.names>=6&&!g.flags.restored)return {lines:[n('六枚铭牌，一枚都不少。我把它们挂到窗前。'),a('灯火在说话。'),n('他们在喊彼此的名字。还有，拿着这枚扣针，它原本是你的。')],then:'names'}
      if(g.flags.keeper)return {lines:[n('给船上的人留个位置吧。'),n(g.flags.restored?'他们会在最安静的那一拍开口。':'我还在等那六枚铭牌。怕天亮了，他们会认不得回家的路。')]}
      if(g.flags.restored)return {lines:[n('听见那六盏小灯了吗？风一吹，它们就开始互相打招呼。'),a('我小时候也把名字挂过窗前。洛笙总把我的挂得特别高。'),n('她准是怕你找不到家。')]}
      if(!g.flags.metLight)return {lines:[n('一艘船，一双手……怎么还系着第二条绯带？'),a('我来找我妹妹。十七岁，左手敲钟，右手总沾着蓝墨水。'),n('城里每天都少一点东西。路上若见到黄铜铭牌，能不能捎回六枚？我好一盏一盏地把灯点回去。'),...(!g.flags.pupil?[n('右边楼上是水手学舍。出关前，可以去那儿练练格返。那只猫……尽量别吵醒它。')]:[])],then:'meetLight'}
      return {lines:[n('我在灯下等你。这一趟，共找回了 '+g.names+' 枚，离六枚还差 '+(6-g.names)+' 枚。'),n('有人看见一块卡在外港旧绞盘的横梁上。你得从下边绕回来。')]}
    case 'diver':
      if(g.scales>=3&&!g.flags.whaleSong)return {lines:[n('三片就够了。听，这是鲸死后，骨头里存着的一口气。'),a('这声音把我的伤口合上了。'),n('以后受了伤，就吹这个调子。')],then:'scales'}
      if(g.flags.whaleSong)return {lines:[n('鲸从来不怕死。它们知道尸骨会变成别人的家。')]}
      return {lines:[n('等你到了铸所下头，替我拣三片有光的鲸鳞吧。'),n('我在灯塔留了气囊。你不必憋着气游。手里那把剑，也能在海里出声。')],then:'meetDiver'}
    case 'ink':
      if(g.flags.chime)return {lines:[n('塔上两只副钟，一在东，一在西。打掉书页上的银印，我替你在这里望风。')]}
      if(g.flags.thread&&g.flags.wing)return {lines:[n('书井在最西面。你既有羽翼也有牵星索，试试从书井的顶层向东。'),n('那里有位典籍官，替你保管着一行没能抹干净的字。')]}
      return {lines:[n('钟楼的入口在书阁尽头。到那儿，你得先学会借风，再学会借力。'),n('向上去温室寻羽，或从灯市往东，穿过铸所下到鲸骨。走哪一条路，你自己定。')]}
    case 'child':
      if(g.verses>=4)return {lines:[n('纸上的水干了，音符就回来了。最后那一拍，我也可以唱吗？'),a('当然。你得站到前排来。')]}
      if(g.flags.orchid)return {lines:[a('蕾莎说，今年的花照常寄。'),n('好呀。我把那页乐谱还夹在信里，就挂在玻璃天桥上面。'),n('还有一页在西边的星象馆。要集齐三片刻盘，才能进去。')],then:'meetChild'}
      return {lines:[n('夜里别去吵醒花钟夫人。她连做梦都要忙着照顾那些花。')]}
    case 'echo':
      if(!g.flags.keeper&&!g.flags.twin)return {lines:[n('塔门停在十二点前。姐姐，我把开门的怀表借给绯了。'),a('哪里能找到她？'),n('右边的镜梯通到海床。你们小时候每天练剑的地方。')]}
      return g.flags.keeper?{lines:[n('三下，是我们约好的。你一定会来。'),a('我来了。一起回家吧。')]}:{lines:[n('你有没有想过，醒来的那个早晨，最先忘记我的会是谁？'),a('我把你爱吃的杏子藏在窗边，像从前那样。不用想起也会给你留着。')]}
    case 'cat':return {lines:[n('喵。'),a(g.flags.cat?'又是你。灯市凉快，礼堂的鱼大，是不是？':'你项圈上的名字比这城里谁的都长。')],then:'cat'}
    case 'queen':return {lines:[n('接过西边这座钟，换她回家。或者带着你的剑，把那条船划到海的另一面。'),n('可别忘了，海记得所有人交到它手里的东西。')],then:'bellChoice'}
    default:return {lines:[]}
  }
}
export function direction(s:Save,room?:string):[string,string]{
  if(room&&world[room]?.tune==='doorstep'&&!s.flags.frontDoor){
    const [hint,stage]=keyTrail(s)
    return [stage,hint]
  }
  if(room&&world[room]?.zone==='lamplit'&&!s.flags.sentLamp){
    const [hint,stage]=promisedLight(s)
    return [stage,hint]
  }
  if(s.flags.twin&&room&&['ruin','mirror','tideglass','quayside','oldstairs'].includes(room)){
    if(!s.flags.holdEast)return ['迟潮双闸','无影舞台向西穿过遗物室。敲响东闸的钟，等绯的剑光接近金环再格返。']
    if(!s.flags.holdWest)return ['迟潮双闸','继续向西，敲钟后跃上短台，在高处格返绯的第二道剑光。']
    if(!s.flags.safeHarbor)return ['最后一条缆绳','向西到停舟渡，和绯一起扳下绞盘，让孩子们上岸。']
    if(!s.flags.ebbLift&&(room==='quayside'||room==='oldstairs'))return ['长堤之下','在停舟渡西侧乘升降笼，拉下左侧高台的绞盘，就能回到来时的长堤。']
  }
  if((room==='school'||room==='solfege')&&(!s.flags.pupil||!s.flags.concert))return ['学舍里的猫',!s.flags.pupil?'到水手学舍的脚印处练习格返。接住三枚金珠，领取听潮匕。':'去西侧二重奏室。向右挥剑敲钟，剑尖闪金光时切换武器。']
  if(room&&['atelier','lotus','longcanal','cabinet','cascade','cisternKoi','saltpier','mosaic','hangingpool','sagger','dragon','breakfast','dryroom','fireback','ashboats','hotvalve','claychutes','wellhouse','drain','coldvalve'].includes(room)){
    if(!s.flags.carp)return ['红鱼出水','从溢流井上层向东，穿过试釉莲池，去鱼纹画坊找青芥。']
    if(!s.flags.hotValve||!s.flags.coldValve)return ['水火两相生',s.flags.coldValve?'沿底层向西，穿过沉泥管，打开火闸。':s.flags.hotValve?'沿底层向东，穿过龙尾沟，打开水闸。':'撞破鱼纹闸，沿溢流井或十丈汀潜到最底层。两头各有一道窑闸。']
    if(!s.flags.chilong)return ['窑火不息','从鱼纹画坊或澄泥驿搭升降笼，前往匣钵间东面的守火厅。']
    if(!s.flags.bowl)return ['碗底游鱼',s.flags.fragment3?'回鱼纹画坊，交还三片碎瓷画。':'试釉莲池、东长渠和悬泉各有一片碎瓷画。']
  }
  if(s.flags.eclipse){
    if(s.flags['ending.duet'])return ['一小节明天','洛笙记起了你。海上的路仍然畅通，旅程记录里可开启新周目。']
    if(s.verses>=4&&s.flags.restored)return ['最后一小节','铭牌亮了，琴谱也已补全。回到海心中央，与洛笙合奏。']
    return ['尾声','找齐四页乐谱，交还六枚铭牌。那时，海心会给出另一个答案。']
  }
  if(s.flags.keeper){
    if(room&&['undertow','undertone','lowbell','stilts','submerged','still','heart'].includes(room))return ['无名海','从倒流的渡口向东，去海心找洛笙。']
    return ['第十三钟','去天衡之座西侧做出选择，或从外港最西端乘船潜入无名海。']
  }
  if(s.flags.chime){
    if(s.flags.westBell&&s.flags.eastBell&&!s.flags.twin)return ['旧日之约','从两仪悬井登顶。乘灯台右边的镜梯去无影舞台，向绯取回月蚀怀表。']
    if(s.flags.westBell&&s.flags.eastBell)return ['最后一刻','攀上两仪悬井的顶层，搭乘升降笼。']
    return ['拨动时针','从缄默法庭向东进塔，以奏术敲响'+(s.flags.westBell?'东侧晓钟':s.flags.eastBell?'西侧暮钟':'左右两端的副钟')+'。']
  }
  if(s.flags.thread&&s.flags.wing)return ['取回另一半音叉','长明中庭向西进入书阁。在最西侧的书井登顶，再向东寻找典籍官。']
  if(s.flags.thread&&!s.flags.wing)return ['借一缕风','去长明中庭，沿东侧二层穿过盐花温室，寻找花钟夫人。']
  if(s.flags.plunge&&!s.flags.thread)return ['鲸骨下的歌声','击穿三联绞盘或铸钟井的金纹石板。由铸所底层往西去潮声剧场。']
  if(s.flags.wing)return ['深入铸所','由长明中庭底层向东，乘绞盘下一层，再向东到浇铸台。']
  if(s.flags.drift)return ['水上与水下','穿过潮幕到长明中庭。东侧二层走温室，或沿底层前往铸所。']
  return ['寻找洛笙','沿外港向东走。上岸后先点亮引灯亭的灯台，再越过收名关。']
}
export const waypoints=(s:Save)=>{
 if(s.flags['ending.duet'])return []
 if(s.flags.eclipse)return ['heart']
 if(s.flags.keeper)return ['breakwater','crown','heart']
 if(s.flags.chime)return s.flags.westBell&&s.flags.eastBell?['balance','meridian',s.flags.twin?'chamber':'mirror']:['west','east'].filter(id=>!s.flags[id+'Bell'])
 if(s.flags.wing&&s.flags.thread)return ['stacks','court']
 if(s.flags.plunge&&!s.flags.thread)return ['windlass','choir']
 if(s.flags.drift)return [!s.flags.wing?'bloom':'',!s.flags.plunge?'furnace':''].filter(Boolean)
 return ['customs']
}

