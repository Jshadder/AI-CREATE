import {connect,room,world} from './builders.ts'

// Under the sea the same street can be walked on both sides of
// the water. Distances are in game units, measured from the west.
export const deck=112
type Pair=[number,number]
export type Latch={at:number;onTop:boolean;gate:number}
export type Lock={
  latch:string;way:-1|1
  top?:Pair;bottom?:Pair
  treadles:Latch[]; hurdles?:Pair[]
  seconds?:number
}
export const locks:Record<string,Lock>={
  swallows:{latch:'firstSun',way:-1,top:[97,deck-24],treadles:[]},
  chainwalk:{latch:'starLock',way:-1,top:[100,deck-23],
    treadles:[{at:305,onTop:false,gate:243}],hurdles:[[356,23]]},
  glassSteps:{latch:'clasp',way:-1,top:[86,deck-24],bottom:[103,198],
    treadles:[{at:330,onTop:true,gate:258},{at:158,onTop:false,gate:207}],hurdles:[[264,24]]},
  needleStreet:{latch:'firstMoon',way:1,bottom:[392,198],
    treadles:[{at:147,onTop:true,gate:242}]},
  shutters:{latch:'halfHour',way:1,bottom:[372,196],top:[400,deck-53],
    treadles:[{at:147,onTop:false,gate:210}],hurdles:[[279,21]],seconds:3.8}
}

export function addAlley(){
  // Append lifts without renumbering the old notes and treasures.
  world.lowbell.objects.push({kind:'lift',id:'lowbell>lockshop',x:405,y:222,to:'lockshop',style:'stairs',
    require:'safeHarbor',note:'台阶上湿漉漉的。无影舞台西边那条船，还没靠岸。'})
  world.undertow.objects.push({kind:'lift',id:'undertow>brassKey',x:241,y:222,to:'brassKey',style:'chain',
    require:'brassBit',note:'垂下的锁链系着一把钥匙。白潮殿旁有阶梯通向水下。'})
  const start='绯在铺子里等我。'
  const hub='brassBit|silverBit',first='任意一把门匙都能让小梯落下。'
  const west='铜钥匙还插在左边的机芯里。',east='银钥匙还挂在右边的星轮上。'
  const home=room('lockshop','配钥匙的小铺','deep',4,10)
    .theme('keys','locksmith',.018).floor().lamp(44).lamp(437)
    .gate(118,222,'lowbell',undefined,undefined,'stairs')
    .object('friend',216,222,{style:'guest'})
    .gate(351,222,'inside',hub,first,'cage')
    .note('halfPrice',284)
  home.r.tune='doorstep'

  function street(id:string,name:string,x:number,view:string){
    const l=locks[id],r=room(id,name,'deep',x,10)
      .theme('duet',view,.042).floor()
    r.r.tune='doorstep'
    for(const w of l.treadles)if(w.onTop)
      r.surface('door',w.gate-8,132,16,90,false,{key:l.latch+'|'+l.latch+'.'+w.at,style:'duet'})
    if(id==='shutters')r.block(264,201,29,21)
    if(id==='glassSteps')r.block(353,201,27,21)
  }
  street('swallows','双燕桥',3,'reflectionSt')
  street('chainwalk','垂金巷',2,'hanging')
  street('glassSteps','交错的窗',1,'roseSt')
  room('brassKey','西岸的口袋','deep',0,10)
    .theme('keys','keymill',.054).floor().lamp(43).lamp(442)
    .gate(87,222,'undertow','brassBit',west,'chain')
    .switch('brassBit',181).gate(349,222,'tidalCut','brassBit',west,'stairs')
    .note('oilKey',267)
  connect('swallows','lockshop',10,'spareRoom',start)
  connect('chainwalk','swallows',10,'firstSun','让绯击响金色的日轮。')
  connect('glassSteps','chainwalk',10,'starLock','踏板能提起上面的闸。')
  connect('brassKey','glassSteps',10,'clasp','上下两轮各击中一次。')

  street('needleStreet','引线街',5,'hanging')
  street('shutters','短针与长针',6,'clockSt')
  room('ironKey','东岸的口袋','deep',7,10)
    .theme('keys','keymill',.03).floor().lamp(44).lamp(431)
    .gate(114,222,'orchards','silverBit',east,'stairs').note('lingering',227)
    .switch('silverBit',351)
  connect('lockshop','needleStreet',10,'spareRoom',start)
  connect('needleStreet','shutters',10,'firstMoon','踏板能提起下面的闸。')
  connect('shutters','ironKey',10,'halfHour','两道光都亮起来，锁就开了。')

  // Two combat paths converge at the third door. The lift directly
  // below the store works after EITHER side, never before both exits
  // from the store have been offered to the player.
  room('tidalCut','舷窗外的雨','deep',0,11,2).theme('arch','rent',.043)
    .floor().lamp(47).lamp(485).lamp(893)
    .gate(349,222,'brassKey','brassBit',west,'stairs')
    .secret(162,0,222,'rainStash').chest('soul',89)
    .spikes(458,137).spikes(728,81)
    .shelves([408,162,73],[557,118,111],[753,159,92])
    .item('ore',622,118,2)
    .mob('chorus',611,87,111).mob('blade',692,222,64)
  room('hinge','合页渡槽','deep',2,11,2).theme('arch','brassGarden',.052)
    .floor(0,259).floor(691,269).pit(259,432)
    .ledge(296,151,78).ledge(583,151,78)
    .moving(382,198,84,111,-84,3.25)
    .stars([352,75],[594,75]).ledge(450,75,66).item('shard',483,75)
    .mob('eel',835,222,82).mob('shade',103,222,63)
    .lamp(55).lamp(345,113).lamp(619,113).lamp(901)
  room('inside','门的另一面','deep',4,11).theme('home','homeSt',.027)
    .floor().gate(98,222,'lockshop',hub,first,'cage')
    .object('friend',244,222,{style:'door'})
    .bench(389).lamp(43).lamp(441)
  room('abacus','待修的齿轮','deep',5,11).theme('arch','brassGarden',.064)
    .floor().lamp(52).lamp(418)
    .saw(211,201,31,72,-103,3.9,.57)
    .shelves([87,148,96],[295,125,89])
    .item('ore',348,125,2).mob('gunner',122,148,28).mob('sentry',332,222,86)
  room('orchards','夜梨园','deep',6,11,2).theme('arch','rent',.038)
    .floor(0,253).floor(468,84).floor(717,243)
    .pit(253,215).pit(552,165)
    .moving(328,182,74,0,-74,2.9).ledge(599,142,81)
    .stars([354,62],[633,64])
    .mob('harpy',494,114,85).mob('shade',151,222,76)
    .lamp(38).lamp(503).lamp(924)
    .gate(817,222,'ironKey','silverBit',east,'stairs')
    .ledge(803,130,112).chest('health',870,130)
  connect('tidalCut','hinge',11)
  connect('hinge','inside',11)
  connect('inside','abacus',11)
  connect('abacus','orchards',11)
  for(const id of ['brassKey','ironKey','inside','abacus','hinge','tidalCut','orchards'])world[id].tune='doorstep'
}
