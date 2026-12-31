import type { Ability, Art, BossKind, Charm, Gear, MinionKind, NPC, Reward, Save, Species, Weapon, Zone } from './model.ts'
import { clamp } from './math.ts'

export const zones:Record<Zone,{name:string,english:string,color:string,light:string,tier:number}> = {
  quay: {name:'沉钟外港',english:'THE BELLWATER QUAY',color:'#7da9ef',light:'#c4e8ff',tier:0},
  nave: {name:'万灯礼堂',english:'THE VIGIL OF GLASS',color:'#49c9bf',light:'#c2fbec',tier:1},
  garden: {name:'盐花温室',english:'THE SALT CONSERVATORY',color:'#f08ea2',light:'#ffd4cc',tier:2},
  foundry: {name:'涡轮铸所',english:'THE RED FOUNDRY',color:'#f07b51',light:'#ffd0a2',tier:2},
  reef: {name:'鲸骨回廊',english:'THE CHOIR OF WHALES',color:'#619ee9',light:'#95efff',tier:3},
  library: {name:'藏名书阁',english:'THE ARCHIVE OF NAMES',color:'#c292ee',light:'#e7cafc',tier:4},
  tower: {name:'天衡钟楼',english:'THE ORRERY OF DAWN',color:'#f4c671',light:'#ffebbe',tier:5},
  opera: {name:'提线剧院',english:'THE OPERA OF THREADS',color:'#f175ad',light:'#ffd4e4',tier:4},
  zephyr: {name:'天风船坞',english:'THE AEOLIAN DOCKS',color:'#6ae2e5',light:'#dafbff',tier:5},
  palace: {name:'白瓷潮宫',english:'THE PORCELAIN TIDE',color:'#679dfb',light:'#c9f9ff',tier:5},
  lamplit: {name:'寄灯岬',english:'THE VOTIVE HEADLAND',color:'#fc9973',light:'#ffdf9a',tier:3},
  deep: {name:'无名海',english:'THE NAMELESS SEA',color:'#c8cede',light:'#fff4ee',tier:6}
}

export type Entry = {name:string, detail:string, icon:number, color:string, effect?:string}
export const powers:Record<Ability,Entry> = {
  drift:{name:'绯潮步',detail:'绯带浸入潮声，能穿过红色的潮幕。',effect:'按 {dash} 突进。空中可用一次，落地刷新。',icon:8,color:'#fa6979'},
  wing:{name:'盐羽',detail:'像花瓣借风，再踏一次看不见的台阶。',effect:'空中再按 {jump} 跳跃。踩中敌人可以重获盐羽。',icon:9,color:'#ffc7d9'},
  plunge:{name:'坠钟',detail:'借一整座熔炉的重量，敲碎有金色裂纹的地板。',effect:'空中按住 {down} 并按 {attack} 猛坠，落地激起震波。',icon:10,color:'#ffae56'},
  thread:{name:'牵星索',detail:'鲸须与铜丝绞成的钩索，能牵住金色星环。',effect:'星环亮起时按 {hook} 飞向它，再跳跃或冲刺。',icon:11,color:'#6ce5ed'},
  trace:{name:'留影针',detail:'把影子缝在脚下。影子能踩住蝶纹踏板，离开房间就会消散。',effect:'在实地按 {trace} 留影。再按回到原位，沿途斩击。',icon:64,color:'#febaf4'},
  carp:{name:'赤鲤衣',detail:'跃进发光的釉水，化作瓷上红鲤。能穿过狭缝，离水后恢复原身。',effect:'方向控制游动。按 {dash} 冲破鱼纹闸。向上游出水面可跃起。',icon:68,color:'#ff9b69'},
  wick:{name:'踏灯',detail:'绯在水底托起一盏纸灯。用剑轻轻一挑，脚下就有了风。',effect:'在空中靠近纸灯按 {attack} 借力跃起，重获空中闪避和盐羽。',icon:81,color:'#ffba63'},
  chime:{name:'复音',detail:'两把音叉同时振动，让银白的封印共鸣。',effect:'以 {art} 奏术敲响白钟或银墙。连续击中敌人可唤起剑波。',icon:12,color:'#ccaffe'},
}

export const weapons:Record<Weapon,Entry & {power:number; speed:number; reach:number; crit:number; gain:number}> = {
  fork:{name:'归弦',detail:'弥洛的双股音叉剑。攻守均衡，击中后回复更多共鸣。',power:13,speed:1,reach:46,crit:6,gain:7,icon:0,color:'#ffe2af'},
  needle:{name:'燕尾针',detail:'以短促刺击连成银线。攻速快，暴击率高。',power:10,speed:1.32,reach:41,crit:19,gain:4,icon:1,color:'#c9efff'},
  sabre:{name:'断桅刀',detail:'沉船龙骨磨制的水手刀。末击打断重甲，擅长横扫。',power:19,speed:.79,reach:55,crit:5,gain:6,icon:2,color:'#ffd897'},
  dirge:{name:'炉心大剑',detail:'双手执握的赤铁剑。末击喷出一簇地火，破甲力极强。',power:28,speed:.64,reach:63,crit:4,gain:5,icon:3,color:'#ff9c57'},
  coral:{name:'荆海蔷薇',detail:'生长在剑格上的毒花。命中令敌人中毒，持续三秒。',power:14,speed:1.05,reach:48,crit:10,gain:5,icon:4,color:'#ff8eae'},
  baton:{name:'紫弦弓',detail:'舞者的指挥棒，末击会在影子的位置追加一圈回旋斩。',power:17,speed:1.15,reach:48,crit:8,gain:5,icon:63,color:'#f6b5fd'},
  bluefin:{name:'鲤切',detail:'窑火淬炼的青花瓷刀。连击末段唤出两尾游鱼，追击近处的敌人。',power:19,speed:.97,reach:55,crit:9,gain:6,icon:69,color:'#80c9ff'},
  tutor:{name:'听潮匕',detail:'旧水手学舍的传习短剑，格返追击更强。命中后趁剑尖闪金光换装，可与另一把武器合鸣。',power:11,speed:1.22,reach:40,crit:13,gain:6,icon:6,color:'#ffe689'},
  reed:{name:'苇间书',detail:'末击与反击会在原地留下一剑。下一拍，有人接上。',power:14,speed:1.07,reach:53,crit:8,gain:4,icon:72,color:'#96f7bb'},
  snips:{name:'裁潮',detail:'纸船里藏的裁衣剪。斩断金弧飞弹可回复 3 点共鸣，每剑至多两枚。',power:15,speed:1.09,reach:49,crit:10,gain:4,icon:83,color:'#ffcd81'},
  glass:{name:'黎明玻璃',detail:'两道重叠的刃。生命过半时，末击迸发穿透的月光。',power:18,speed:1.06,reach:52,crit:10,gain:6,icon:5,color:'#a4f7f9'},
}
export const arts:Record<Art,Entry & {cost:number,cd:number,base:number}> = {
  tide:{name:'逐浪',detail:'放出贯穿敌阵的潮刃。按方向键可朝斜上或斜下。',cost:18,cd:.39,base:25,icon:16,color:'#72e5ff'},
  petal:{name:'落英',detail:'绽开六枚追踪花瓣。适合对付成群的飞行敌人。',cost:30,cd:.72,base:9,icon:17,color:'#ff99ad'},
  ember:{name:'烬轮',detail:'沿前方地面依次引爆五道火柱。对大型敌人尤其有效。',cost:32,cd:.86,base:24,icon:18,color:'#ff9052'},
  hymn:{name:'洄音',detail:'近身鸣响三重冲击，驱散敌弹。每击中一个目标回复少量生命。',cost:40,cd:1.16,base:18,icon:19,color:'#a9eeca'},
  squall:{name:'风行令',detail:'召出随身的风墙，卷走敌弹并连续割伤近身的敌人。',cost:34,cd:1.62,base:13,icon:65,color:'#91f9f4'},
  lampcord:{name:'引灯',detail:'身后悬灯 2.4 秒。在敌人身旁穿梭，连向你的灯丝会反复割伤碰到它的敌人。',cost:26,cd:1.19,base:11,icon:85,color:'#84ffe5'},
  salvo:{name:'双响',detail:'抛出一枚定时炮弹。挥剑打中它，会立刻引爆，爆炸范围扩大，威力增加 75%。',cost:22,cd:.87,base:33,icon:86,color:'#ffa358'},
  stormglass:{name:'雷幕',detail:'留下水母，等敌人走近再三次放电。每次能在四个敌人之间跳跃。',cost:30,cd:1.85,base:15,icon:87,color:'#edaaff'},
  margins:{name:'续页',detail:'六秒内，书会记下三次命中。稍后在挥剑的原处，再斩一遍。',cost:32,cd:2.87,base:20,icon:88,color:'#a1ffd1'},
  mirror:{name:'流星谱',detail:'从高处降下星光，追击视野内最近的敌人。',cost:36,cd:.85,base:18,icon:20,color:'#ceb1ff'},
}
export const charms:Record<Charm,Entry> = {
  ash:{name:'灰烬心坠',detail:'生命低于三分之一时，剑击伤害提高 45%。',icon:24,color:'#ff7868'},
  thorn:{name:'玫瑰指环',detail:'每次暴击汲取 3 点生命。',icon:25,color:'#f58aab'},
  kite:{name:'雨燕尾羽',detail:'移动速度提高 14%，闪避冷却缩短 22%。',icon:26,color:'#bdedff'},
  shellguard:{name:'瓷甲',detail:'受到直接伤害降低 20%。',icon:27,color:'#dbdfed'},
  brine:{name:'海沫耳坠',detail:'脱离攻击后，共鸣恢复速度翻倍。',icon:28,color:'#68e9fc'},
  seal:{name:'红蜡封',detail:'格返时机延长，成功后回复 6 点生命。',icon:29,color:'#ff8585'},
  net:{name:'渡人的钱夹',detail:'拾取范围扩大，击败普通敌人获得的银铢增加一半。',icon:30,color:'#ffca78'},
  clapper:{name:'旧钟舌',detail:'奏术消耗降低 25%，每次奏术额外造成 12% 伤害。',icon:31,color:'#c1a1ff'},
  ruby:{name:'脉石',detail:'生命上限提高 30 点。',icon:32,color:'#ff827a'},
  eye:{name:'鹰目镜片',detail:'剑击暴击率提高 14 个百分点。',icon:33,color:'#fee88c'},
  lark:{name:'云雀翎',detail:'空中剑击提高 35%，空中可多闪避一次。',icon:34,color:'#d3fcff'},
  moon:{name:'月蚀怀表',detail:'贴身闪开攻击时引发短暂的缓时。',icon:35,color:'#f1deaa'},
  chart:{name:'绣图罗盘',detail:'在地图标明已踏足房间内遗漏的宝藏。',icon:36,color:'#bdf4cc'},
  thimble:{name:'顶针戒',detail:'循影折返的斩击威力提高一倍。斩中敌人回复 14 点共鸣。',icon:66,color:'#ffc2ea'},
  cumulus:{name:'卷云徽章',detail:'下刺、坠钟击中敌人或借气流起飞时，回复 10 点共鸣。',icon:67,color:'#c0eaff'},
  amber:{name:'琥珀灯扣',detail:'格返时，在面前唤出一盏可以借力的纸灯。灯火持续三秒半。',icon:82,color:'#ffc46f'},
  pearl:{name:'流珠簪',detail:'成功格返时，放出三枚珍珠追击敌人。',icon:70,color:'#acfff0'},
  familiar:{name:'小小领航员',detail:'灯鱼会吐出追踪弹，发现空心墙时会游去轻啄两下。',icon:37,color:'#80e7ff'}
}
export const gear:Record<Gear,Entry> = {...weapons,...arts,...charms}
export const rewards:Record<Reward,Entry> = {
  ...gear,
  pottery:{name:'碎瓷画',detail:'烧裂的瓷盘。收齐三片，还给潮宫画坊里的画鳞匠。',icon:71,color:'#9fceff'},
  health:{name:'心珀',detail:'生命上限永久提高 15 点，生命回满。',icon:40,color:'#f87e82'},
  soul:{name:'潮晶',detail:'共鸣上限永久提高 12 点，共鸣回满。',icon:41,color:'#70caff'},
  vial:{name:'水银药瓶',detail:'可携带的药液增加一份。在灯台休息时装满。',icon:42,color:'#abf4bc'},
  coin:{name:'银铢',detail:'刻有帆船的鎏金银币，在灯市交换补给和装备。',icon:43,color:'#ffdc82'},
  sigil:{name:'潮汐刻盘',detail:'黄铜星盘的一部分。集齐三片，能开启失落的观测室。',icon:44,color:'#ffe0a3'},
  scale:{name:'鲸鳞',detail:'鲸骨间拾得的虹色薄片。有人一直寻找它。',icon:45,color:'#68e8fd'},
  name:{name:'无名铭牌',detail:'被海水冲走的名字。找齐六枚，送回守灯人的手中。',icon:46,color:'#ffedc0'},
  verse:{name:'夜曲残页',detail:'两姐妹合奏的旧乐谱。补齐四页，便能改写终曲。',icon:47,color:'#f2aee4'},
  shard:{name:'律片',detail:'每收集三枚律片，所有剑的攻击力提高 2 点。',icon:48,color:'#e7dbff'},
  ore:{name:'星铁',detail:'熔炉凝结的稀有铁矿，可在灯市为佩剑调律。',icon:49,color:'#dfc0fc'}
}
export function entry(id:string):Entry {
  if(id==='postcard')return {name:'纸船里的信',detail:'纸底还藏着一行铅笔字。',color:'#ffe4ad',icon:84}
  if(id==='letter')return {name:'折好的两张票',detail:'提词人正在等着。',color:'#ffe5bc',icon:56}
  return (rewards as Record<string,Entry>)[id] || (powers as Record<string,Entry>)[id] || {name:id,detail:'',color:'#ffe0a0',icon:43}
}
export function kindOf(g:Gear) { return g in weapons?'weapon':g in arts?'art':'charm' }
export function has(s:Save,k:Charm){return s.charms.includes(k)}
export const hpMax = (s:Save) => 100+s.health*15+(s.level-1)*4+(has(s,'ruby')?30:0)
export const mpMax = (s:Save) => 68+s.soul*12+Math.floor((s.level-1)*1.5)
export const flaskMax=(s:Save)=>2+s.vials
export const flaskHeal=(s:Save)=>Math.round(hpMax(s)*.47)
export const atk=(s:Save,w:Weapon=s.weapon) => {
  const blade=weapons[w]
  return Math.round(blade.power*(1+.12*(s.rank[w]||0)) + (1.12*(s.level-1)+2*Math.floor(s.shards/3))/blade.speed)
}
export const critRate = (s:Save,w:Weapon=s.weapon) => weapons[w].crit+(has(s,'eye')?14:0)
export const cost = (s:Save,a:Art=s.art) => Math.ceil(arts[a].cost*(has(s,'clapper')?.75:1))
export const artPower = (s:Save,a:Art=s.art) => Math.round(arts[a].base*(1+.071*(s.level-1))*(has(s,'clapper')?1.12:1))
export const slots = (s:Save) => s.flags['slot3']?3:2
export const needed = (level:number) => Math.floor(30+level*18+level*level*1.1)
export const MAX_LEVEL=35
export const physicalMod=(s:Pick<Save,'mode'>)=>s.mode==='story'?.57:s.mode==='abyss'?1.32:1
export const enemyMod=(s:Pick<Save,'mode'>)=>s.mode==='story'?.76:s.mode==='abyss'?1.18:1
export const difficulties = {story:'听潮',normal:'巡夜',abyss:'深渊'}
export const difficultyInfo = {
  story:'受到的伤害较低，怪物生命减少。适合专心探索与阅读故事。',
  normal:'标准的战斗节奏。观察征兆、闪身换位、抓准时机格返。',
  abyss:'敌人更强悍，招式衔接更快。适合熟悉操作的挑战者。'
}

interface Monster {name:string; hp:number; dmg:number; width:number;height:number; xp:number; speed:number; fly:boolean; tip:string; color:string}
function mob(name:string,hp:number,dmg:number,width:number,height:number,xp:number,speed:number,fly:boolean,color:string,tip:string):Monster{
  return {name,hp,dmg,width,height,xp,speed,fly,color,tip}
}
export const foes:Record<MinionKind,Monster> = {
  crab: mob('锈锚寄居蟹',25,9,29,19,8,24,false,'#ffab72','收拢螯足后会扑向前方。低身横扫可以在它跃起前将它打翻。'),
  moth:mob('溺灯蛾',18,8,21,17,8,55,true,'#88ddfe','灯火熄灭时俯冲。它只认准起飞那一刻的位置。'),
  pike:mob('缄口枪兵',45,14,19,39,15,34,false,'#ff946d','长枪放平、面甲闪烁，随后刺击。它的背后毫无防护。'),
  wisp:mob('浮灯修士',33,11,22,30,15,30,true,'#72dbc8','悬在高处发射引路火。格返会使火焰原路折回。'),
  shell:mob('拱卫者',64,16,31,40,21,26,false,'#ffca6d','巨盾从正面挡剑，格返它的盾撞，或从背后攻击。'),
  harpy:mob('尖喙琴鸟',42,14,26,25,21,86,true,'#ffa2cc','它们成对狩猎。留意半空掀起的羽毛。'),
  pod:mob('噬盐百合',56,13,28,36,22,0,false,'#f698b0','吐出的花籽会落向脚边。近身攻击开花的花冠。'),
  hound:mob('炉犬',50,15,37,27,24,62,false,'#ff9758','摩擦地面的铁爪迸出火星，下一瞬便会猛扑。'),
  gunner:mob('铜炮匠',55,15,30,37,21,18,false,'#ffb26b','一声炮响之后还有第二声。枪口下方更安全。'),
  blade:mob('飞轮',32,13,24,23,15,70,true,'#f5b352','沿直线加速旋转。其刃口无法被格返，宜直接穿过。'),
  jelly:mob('幽帘水母',42,15,26,30,24,25,true,'#b986ff','发亮的伞盖预示即将放电。离开它的近身范围。'),
  eel:mob('渊鳗',62,17,38,22,27,110,true,'#6eeaff','蓄势后沿斜线掠过。成功迎击可以打断连扑。'),
  mimic:mob('贪食书匣',108,19,41,31,45,51,false,'#fba35e','匣口的牙齿出卖了它。咬合前会有一瞬停顿。'),
  quill:mob('掠字抄写员',68,18,25,39,32,24,true,'#c298ff','三枚墨滴向外展开，迎击中央一枚能撕破弹幕。'),
  gargoyle:mob('青铜雨兽',86,19,31,37,36,85,true,'#acbbdb','石爪会扑向你最后站立的地方。落地时是好机会。'),
  sentry:mob('刻度卫',109,19,23,43,40,42,false,'#ffc570','横斩后紧接着回身一击。红光亮起时跳过刀锋。'),
  shade:mob('遗忘的剑客',113,21,20,40,45,51,false,'#ff7884','出鞘前的短暂定格是唯一预兆。正面格返能令其僵直。'),
  pierrot:mob('丑角偶',89,19,23,39,37,55,false,'#ffb480','它把鞠躬当作谢幕前的最后一跃。格返落点的尖刀，打断弹跳。'),
  reel:mob('纺线娘',65,17,27,34,31,24,true,'#fa9fd8','金线垂下时别在它脚下逗留。线梭落地后还会沿地面滚动。'),
  raptor:mob('折翼燕',78,19,33,24,35,106,true,'#8ae4ff','翅膀合拢时从上空俯冲，别忘了它会掉头再飞回来。'),
  lancer:mob('信风骑士',138,22,26,44,52,45,false,'#e8cc83','高速突进后将用长枪刮起一道风刃。格返冲锋可以阻止风刃。'),
  ceramic:mob('金缮戟卫',163,22,25,45,59,43,false,'#bfdeff','出戟的余势能划出第二道斩击。趁它收势前闪到身后。'),
  lionfish:mob('琉璃狮子鱼',84,20,29,26,41,83,true,'#61fff2','鳍上的毒针会在它后退时放出。化鲤冲破鱼群，或格开毒针。'),
  coil:mob('夜航鹦鹉螺',109,21,32,30,45,32,true,'#ffa582','它会在你刚刚经过的位置留下三团迟爆的墨。听见响声就游开。'),
  dart:mob('剪纸燕',47,13,22,13,24,86,true,'#ff996c','扑空时，脱落的书页会循着原路再飞一次。格返鸟喙，或用剑剪碎那张纸。'),
  lamplighter:mob('融蜡僧',106,16,23,39,45,39,false,'#ffbd55','锡杖刺出，灯油便会滴进脚下的砖缝。格返第一击，烛火就烧不起来。'),
  chorus:mob('残声',71,18,23,31,36,32,true,'#e6e3ff','迷失于海底的无主声音。以远程奏术打破包围。')
}
export const bosses:Record<BossKind, Monster> = {
  warden:mob('收名人 · 铎姆',610,17,35,61,84,44,false,'#ffa761','贴地横斩可以跳过，突刺可以格返。留在他背后时，当心回身。'),
  orchid:mob('花钟夫人 · 蕾莎',1170,20,41,66,165,66,true,'#ff85af','瞄准花瓣之间的空隙。她的俯冲会在地面留下落花。'),
  anvil:mob('第九座熔炉',1520,21,64,71,180,38,false,'#ff9048','双拳落地时跳过火浪。转动的红色齿轮不能格返。'),
  siren:mob('食歌者 · 弦珂',2070,24,56,58,220,85,true,'#7aebed','水柱将从泛白的水面升起。小心海妖穿过回声环的时刻。'),
  scribe:mob('典籍官 · 伊律',2480,25,37,61,300,55,true,'#dbabff','白线会化为裁断一切的墨迹。用步伐引开星雨，再靠近他。'),
  keeper:mob('司钟长 · 维铎',3720,28,32,59,420,75,false,'#ffcc76','他按钟摆的节奏挥剑。第二个刻度以后，还要面对交叠的余波。'),
  eclipse:mob('无名海之心',5640,31,68,81,630,58,true,'#ff8c92','海里存着所有人的倒影。听见白钟，向它的光里走。'),
  prima:mob('独舞人偶 · 伊蕾',3320,25,31,62,398,100,false,'#ff93d7','地板上的细线会突然绷紧。落地时，以留影诱她腾空，再换位出剑。'),
  alcyon:mob('寄风者 · 白隼',4290,29,58,55,496,110,true,'#99efff','它振翅时风会把你推向边缘。躲开俯冲后，跳起格返羽刃。'),
  lampholder:mob('剪烛人 · 阿绫',2370,22,34,61,348,88,true,'#ffb75b','红绳缠住纸灯时，赶在剪子合拢前踏亮它。割断的线会缠住她的双翼。'),
  chilong:mob('护窑兽 · 螭吻',4160,28,56,75,485,102,true,'#ffb06c','焰波会铺满下方。游进两侧的釉水躲避，或迎着它上跃。'),
  twin:mob('镜中客 · 绯',2580,27,25,48,360,100,false,'#ff5969','镜子记住了你的绯潮步。她举剑时别急着进攻。')
}
export const monsters:Record<Species,Monster> = {...foes,...bosses}
export const isBoss = (id:Species):id is BossKind => Object.hasOwn(bosses,id)
export const bossReward:Partial<Record<BossKind,Ability|Reward>> = {
  warden:'drift',orchid:'wing',anvil:'plunge',siren:'thread',scribe:'chime',keeper:'glass',twin:'moon',prima:'baton',alcyon:'squall',chilong:'bluefin',lampholder:'amber'
}
export const npcNames:Record<NPC,string> = {light:'守灯人 · 柯文',diver:'寻鲸客 · 岚',ink:'抄写员 · 墨丘',child:'阿昼',smith:'调律师 · 钢琴婆婆',echo:'洛笙',cat:'老水手',queen:'钟母',stitch:'提词人 · 罗衣',post:'邮差 · 蓝羽',painter:'画鳞匠 · 青芥'}
export function equip(s:Save,g:Gear) {
  if(!s.inventory.includes(g))return false
  const kind=kindOf(g)
  const reserve=s.reserve.indexOf(g)
  if(reserve>=0)s.reserve[reserve]=kind==='weapon'?s.weapon:s.art
  if(kind==='weapon')s.weapon=g as Weapon
  if(kind==='art')s.art=g as Art
  if(kind==='charm'){
    const id=g as Charm, idx=s.charms.indexOf(id)
    if(idx>=0)s.charms.splice(idx,1)
    else if(s.charms.length<slots(s))s.charms.push(id)
    else return false
  }
  s.savedHP=clamp(s.savedHP,1,hpMax(s))
  return true
}
export function prepareItem(s:Save,k:Gear){
  if(!s.inventory.includes(k)||kindOf(k)==='charm'||s.weapon===k||s.art===k)return false
  const old=s.reserve.findIndex(a=>kindOf(a)===kindOf(k))
  if(old<0)s.reserve.push(k)
  else if(s.reserve[old]===k)s.reserve.splice(old,1)
  else s.reserve[old]=k
  return true
}
export function exchangeItems(s:Save){
  if(!s.reserve.length)return false
  for(const k of [...s.reserve])equip(s,k)
  return true
}
export const storeItems:{id:Gear|'vial'|'ore'|'health'|'soul';price:number;gate?:Ability}[]=[
  {id:'needle',price:90},{id:'seal',price:120},{id:'chart',price:95},{id:'net',price:75},{id:'vial',price:170},{id:'health',price:110},
  {id:'ruby',price:220,gate:'wing'},{id:'soul',price:125,gate:'plunge'},{id:'clapper',price:225,gate:'thread'},
  {id:'ore',price:130,gate:'drift'}
]

