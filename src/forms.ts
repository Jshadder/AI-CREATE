import type {Attack,Weapon} from './model.ts'

// A form is paid for on the weapon that begins the gesture. Its recovery
// is shared across loadouts. Harmony, beat timing and arias remain separate.
export interface Form {
  name:string
  effect:string
  lesson:string
  mp:number
  cd:number
  duration:number
  power:number
  cut:Attack['kind']
  cue:string
}
export const forms:Record<Weapon,Form>={
  fork:{name:'归潮',mp:16,cd:.82,duration:.292,power:1.21,cut:'rise',cue:'chord',
    effect:'鸣剑，弹回身边最多三枚可格返的飞弹。',
    lesson:'等飞弹靠近时鸣剑，背后飞来的也能反弹。'},
  needle:{name:'缝雨',mp:17,cd:.72,duration:.267,power:.91,cut:'cut',cue:'sew',
    effect:'朝前缝出三道银线，最后一刺最远。',
    lesson:'和敌人隔开一把剑的距离，让三针落在同一点。'},
  sabre:{name:'折脊',mp:21,cd:1.08,duration:.416,power:1.87,cut:'finish',cue:'crush.iron',
    effect:'正面劈开盾甲，重创首领的架势。',
    lesson:'对准盾面出刀。敌人架势崩溃时，紧跟一套连击。'},
  dirge:{name:'余烬',mp:24,cd:1.34,duration:.51,power:1.54,cut:'finish',cue:'burst',
    effect:'砸出三簇炉火，稍后沿原路再次引爆。',
    lesson:'在平地出剑，再引敌人踏上发亮的余烬。断崖会截住火势。'},
  coral:{name:'返春',mp:23,cd:1.29,duration:.303,power:1.35,cut:'rise',cue:'heal',
    effect:'命中回复四点生命，对已中毒者翻倍。',
    lesson:'先用普通斩击让对手中毒，趁花瓣还在飘落时出剑。'},
  baton:{name:'回舞',mp:19,cd:.96,duration:.359,power:1.08,cut:'rise',cue:'unsew',
    effect:'前后各扫一剑，再从两侧向内回斩。',
    lesson:'被夹击时停在两人中间。第一次扫开，第二次把他们拦在圈外。'},
  bluefin:{name:'跃门',mp:20,cd:.92,duration:.32,power:1.33,cut:'upper',cue:'fish',
    effect:'挑剑起浪，三尾锦鲤先扑向高处的猎物。',
    lesson:'钻到飞敌身下。跃起的鱼会优先追逐头顶的目标。'},
  tutor:{name:'听针',mp:14,cd:1.12,duration:.303,power:1,cut:'cut',cue:'guard',
    effect:'延长格返至半秒，成功立即追击。',
    lesson:'等敌人亮刃后出招，松开方向。金圈消失前可接住可格返的攻击。'},
  reed:{name:'同归',mp:22,cd:1.17,duration:.295,power:1.12,cut:'cut',cue:'knock',
    effect:'绯在下一拍沿你离去的方向接剑。',
    lesson:'出剑后转身，或闪到敌人身后。绯会从你留下的剑痕追过来。'},
  snips:{name:'燕尾裁',mp:20,cd:.95,duration:.34,power:1.03,cut:'rise',cue:'snip',
    effect:'锁定前方的敌人，隔空交剪两刀。',
    lesson:'用剑尖剪碎金圈飞弹，补回灵力。敌人起跳前出招，第二刀能斜截后排。'},
  glass:{name:'棱镜',mp:24,cd:1.18,duration:.364,power:1.19,cut:'cut',cue:'glass',
    effect:'放出贯穿月刃，抵达尽头后回到身边。',
    lesson:'掷出月刃后改变高度，回程也能伤敌。'}
}
export const formReady=(weapon:Weapon,mp:number,cd:number)=>cd<=0&&mp>=forms[weapon].mp
