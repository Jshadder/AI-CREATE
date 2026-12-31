// Non-musical effects built from modal resonances and swept, filtered noise.
// Buffers are cached and the engine varies impact pitch and stereo position.
import {TAU,clamp,sat,rnd,seed,lerp} from './math.ts'
const rate=24000
export function makeWave(name:string) {
  const samples=new Float32Array(Math.floor(2.92*rate))
  let n=0
  const random=rnd(seed(name))
  function layer(hz:number,last:number,seconds:number,amplitude:number,start=0,attack=.002,fall=3,noise=0,phase=0){
    const at=Math.round(start*rate),len=Math.round(seconds*rate)
    let a=phase,b0=0,b1=0
    for(let i=0;i<len;i++){
      const u=i/len,f=lerp(hz,last,1-(1-u)**2)
      const k=(1-u)**fall*sat((i+1)/(rate*attack))*amplitude*sat((len-1-i)/90)
      if(noise){
        const input=random()*2-1
        const d=clamp(2*Math.sin(.5*Math.PI*f/rate),.0001,.88)
        b0+=b1*d;b1+=d*(input-b0-b1*noise)
        samples[i+at]+=b1*k
      }else{
        a+=TAU*f/rate
        samples[i+at]+=Math.sin(a)*k
      }
    }
    n=Math.min(samples.length,Math.max(n,at+len))
  }
  const tone=(f:number,d:number,v:number,at=0,attack=.003)=>layer(f,f*.999,d,v,at,attack,2.7)
  const wind=(f:number,end:number,d:number,v:number,at=0,peak=.015,shape=2.8)=>layer(f,end,d,v,at,peak,shape,.98)
  const rumble=(d=.36,v=1,at=0)=>{
    wind(320,64,d,.89*v,at,.003,2.15)
    layer(113,41,d*.82,.265*v,at,.004,3.3)
  }
  function gong(f:number,d:number,v:number,at=0) {
    tone(f,d,.13*v,at,.007);tone(f*1.003,d*.94,.09*v,at,.007)
    tone(f*2.42,d*.58,.083*v,at);tone(f*3.04,d*.43,.099*v,at)
    tone(f*4.07,d*.27,.063*v,at);tone(f*5.34,d*.22,.044*v,at)
    wind(3800,640,.091,.128*v,at,.001)
  }
  function metal(f:number,v:number,at=0) {
    for(let i=0;i<5;i++){
      const a=f*[.688,1,1.39,2.45,3.17][i]
      tone(a,.16+.2*random(),.059*v,at+random()*.006,.001)
    }
    wind(5900,1200,.176,.27*v,at,.002)
    wind(1910,690,.095,.37*v,at,.001)
  }
  function crumble(n:number,v:number,d=.21,f=1300) {
    for(let i=0;i<n;i++){
      const r=random(),at=random()*d
      wind(f*(.58+r*1.3),f*.15,.041+.092*r,.314*v*(1-at/d),at,.001)
    }
  }
  function rush(v=1,low=1){
    wind(3700*low,350*low,.204,.44*v,0,.052,2.62)
    wind(566*low,169*low,.254,.54*v,.005,.078,2.7)
    wind(5990,4200,.157,.11*v,.015,.038,1.8)
    layer(362*low,89*low,.16,.065*v,.017,.025)
  }
  function glass(n:number,v:number,d=.26){
    for(let i=0;i<n;i++){
      const at=random()*d,x=random()
      tone(1800+x*4114,.078+random()*.25,.059*v*(1-at/d),at,.001)
      wind(5931,2600,.043,.11*v*(1-at/d),at,.001)
    }
  }
  function swell(c:number,d=.5,v=1,at=0) {
    wind(c*.6,c*1.7,d,.31*v,at,.073,1.69)
    wind(170,650,d*.89,.52*v,at,.075,2.9)
    layer(c*.51,c,d*.71,.052*v,at,.069,1.6)
  }
  function drop(c=780,v=1,at=0){
    layer(c,c*2.72,.145,.071*v,at,.004,3.3)
    wind(1027,322,.103,.09*v,at,.009)
  }
  function clang(v=1,f=1036) {
    metal(f,v)
    wind(5900,1910,.11,.33*v,0,.002)
    layer(212,65,.186,.36*v,0,.001)
    wind(410,97,.18,.72*v,0,.002)
  }
  switch(name){
    // A sword pommel tapping the cabin glass. Its short inharmonic double
    // contact is shared by the pier, the sword response and the gate.
    case 'glassTip':{
      // The point hits first, then the body of the pane rings.
      wind(4600,800,.044,.52,0,.00065)
      layer(293,230,.125,.16,0,.0015,3)
      tone(988,.55,.176,.001,.001)
      tone(1993,.308,.072,.002,.0007)
      tone(3453,.185,.057,.003,.0007)
      tone(992,.696,.052,.024,.021)
      wind(1560,327,.083,.16,.031,.018)
      break
    }
    case 'knock':case 'pairKnock':case 'threeKnocks':{
      const count=name==='knock'?1:name==='pairKnock'?2:3
      for(let i=0;i<count;i++){
        const at=i===2?.59:i*.246,v=i===1?.84:1
        wind(3171,906,.043,.53*v,at,.00072)
        wind(327,162,.106,.61*v,at+.006,.003)
        layer(672,634,.128,.14*v,at,.001,3.32)
        tone(1399,.413,.093*v,at+.002,.001)
        tone(3123,.275,.043*v,at+.003)
        tone(4512,.132,.031*v,at+.009)
        wind(1438,698,.079,.11*v,at+.117,.015)
      }
      break
    }
    case 'watch':{
      for(const at of [0,.431]){
        wind(4150,1242,.036,.47,at,.002)
        layer(1403,811,.045,.07,at+.013,.001,2.18)
        wind(1875,777,.036,.28,at+.035,.001)
        tone(3249,.147,.019,at)
      }
      layer(239,134,.627,.053,.481,.031,1.7)
      break
    }
    case 'cursor':case 'move':tone(866,.076,.065);wind(1730,681,.056,.09);tone(1580,.072,.042);break
    case 'accept':gong(736,.41,.62);drop(573,.49);break
    case 'cancel':layer(492,360,.17,.1);wind(1418,565,.13,.15);break
    case 'open':case 'talk':gong(512,.49,.67);wind(420,1100,.115,.23);break
    case 'page':wind(2192,4664,.217,.15,0,.032);wind(510,185,.125,.26,.047);break
    case 'locked':case 'empty':wind(487,241,.106,.39);tone(137,.096,.07);wind(866,144,.082,.32,.075);break
    case 'step':case 'land':
      wind(2800,580,.074,.2,0,.001);wind(655,159,.103,.36,.007,.003)
      wind(174,88,.116,.34,.013,.002)
      if(name==='land'){rumble(.177,.61);crumble(6,.49,.108,2015)}
      break
    case 'splash':wind(740,2460,.156,.27);wind(1559,410,.119,.38,.013);drop(535,.46,.011);break
    case 'jump':wind(375,1341,.165,.36);layer(198,401,.14,.044,0,.008);wind(2644,5900,.094,.082,.025);break
    case 'snip':
      // The long sliding edge precedes the abrupt contact at the stop.
      wind(2380,6844,.081,.392,0,.018)
      wind(940,2516,.115,.33,0,.024)
      wind(6601,1727,.053,.61,.062,.00061)
      layer(225,120,.107,.19,.066,.001)
      tone(2610,.27,.113,.065,.00072)
      tone(4186,.19,.039,.068,.00092)
      wind(2215,706,.038,.31,.081,.002)
      break
    case 'wick':
      // Paper flexing under the sword tip, a glass clink and a short wash
      // of air. Leave room for the much lighter answer from the water.
      wind(1660,6100,.101,.215);wind(451,2370,.218,.274,.016,.011)
      layer(367,688,.19,.091,0,.007)
      layer(886,908,.41,.098,.021,.008);layer(2127,2121,.29,.043,.022,.002)
      layer(3231,3255,.26,.035,.024,.002)
      drop(1355,.52,.112);break
    case 'relight':
      wind(730,188,.31,.117,.013,.07)
      layer(1768,1788,.31,.055,0,.007)
      layer(1331,1314,.44,.065,.064,.009);drop(579,.33,.11);break
    case 'wing':case 'bounce':case 'release':
      wind(362,2441,.34,.42);swell(706,.39,.65);glass(7,.82,.2);layer(461,869,.267,.056,0,.019)
      break
    case 'dodge':rush(.86,.71);wind(1175,204,.143,.23);break
    case 'phase':case 'lunge':rush(1.07,.73);wind(650,160,.263,.76,.032,.041);layer(387,119,.29,.111,0,.02);break
    // The submerged dash has an implosion at the front, then a small wake.
    case 'dash':
      wind(576,114,.138,.76,0,.003)
      layer(132,49,.234,.15,0,.004)
      wind(1075,1964,.197,.26,.05,.018)
      drop(636,.58,.117)
      break
    // Ankle tap, taut silk and the little spool turning at the elbow.
    case 'rush':
      wind(1260,775,.062,.49,0,.001)
      layer(742,243,.075,.11,0,.001)
      rush(.84,1.06)
      for(const at of [.016,.054,.078])wind(3692,1944,.026,.16,at,.004)
      break
    case 'squall':
      // Glaze from the two flanks following the first splash.
      wind(932,147,.532,.68,0,.016)
      wind(1810,590,.539,.41,.081,.045)
      glass(7,.48,.251)
      layer(132,68,.51,.074,.018,.051)
      break
    case 'payOut':
      // Free links strike the lip of the drum closer together as the
      // cast accelerates. A different, falling rattle warns of the return.
      wind(5600,1629,.271,.26,0,.063);layer(416,129,.194,.062)
      for(const at of [0,.083,.145,.192,.231,.264,.292]){
        metal(1130+random()*640,.355,at)
        wind(3421,1742,.036,.26,at,.0017)
      }
      break
    case 'capstan':
      rumble(.184,.39)
      for(const at of [0,.042,.098,.176,.268]){
        metal(1095+random()*615,.489-at*.43,at)
        layer(836,483,.178,.039,at,.007)
        wind(4102,703,.052,.17,at,.001)
      }
      break
    case 'hook':wind(1994,391,.28,.26);metal(1616,.47,.029);layer(920,251,.21,.092,0,.003,3);break
    case 'flap':wind(163,1002,.228,.28);wind(1130,162,.166,.39,.035);break
    case 'swing':case 'swing2':case 'slash':rush(1,name==='swing'?1.08:name==='swing2'?1.29:.94);tone(1784,.194,.028,.055);break
    case 'heavy':case 'bossSlash':rush(1.36,.671);wind(2660,360,.246,.4,.031,.061);tone(697,.287,.063,.055);rumble(.261,.33,.049);break
    case 'hit':clang(.95,849);break
    case 'disarm':
      metal(954,.91);tone(847,.614,.077)
      metal(1513,.46,.173);metal(1434,.31,.256)
      wind(1407,224,.38,.154,.032,.119,1.45)
      break
    case 'unmask':
      wind(747,4184,.124,.155,0,.014)
      wind(2817,437,.312,.17,.041,.036);tone(2911,.26,.037,.089,.002)
      break
    case 'block':metal(833,1.08);wind(679,300,.071,.45);break
    case 'guard':metal(1582,.56);rush(.41);break
    case 'critical':case 'crush':case 'parry':
      clang(1.07,name==='parry'?1284:678);rumble(.31,.74)
      gong(name==='parry'?1278:715,.81,.79,.019);wind(5680,1477,.19,.18)
      glass(11,.81,.241)
      break
    case 'warn':tone(1154,.29,.132);tone(2330,.226,.045);wind(4200,3177,.15,.19);break
    case 'warnRed':layer(339,733,.36,.145,0,.017,1.21);layer(719,1477,.29,.051,0,.022);wind(1160,2595,.17,.27);break
    case 'damage':rumble(.36,.93);metal(316,.66);wind(1214,209,.311,.52);layer(377,91,.22,.158);break
    case 'siren':case 'rain':wind(2740,729,.627,.36);swell(674,.66,.73);layer(1309,719,.47,.068,0,.16);break
    case 'electric':case 'laser':
      wind(5400,700,.31,.44);layer(1522,190,.37,.093);layer(1895,452,.213,.061)
      crumble(14,.42,.32,3760);break
    case 'burst':case 'die':rumble(.33,.7);crumble(14,.74,.19);wind(1830,374,.27,.41);glass(7,.52,.197);break
    case 'slam':case 'gun':case 'seal':
      rumble(.611,1.13);wind(1141,145,.311,.88);wind(4800,871,.12,.37);crumble(14,.96,.29,1033)
      break
    case 'gear':case 'roll':case 'elevator':case 'lever':
      for(let i=0;i<5;i++){
        wind(732,228,.238,.31,.047*i);wind(171,94,.19,.32,.047*i)
      }
      metal(799,.673,.21);rumble(.377,.52,.231);break
    case 'forge':metal(1161,.97);rumble(.308,.87);gong(754,.842,.85);break
    case 'heal':case 'save':case 'level':case 'gain':case 'relic':
      swell(928,.56,.68);glass(11,.93,.39)
      gong(name==='save'?472:name==='relic'?649:855,1.16,.78,.032)
      tone(1946,.635,.035,.052,.031)
      break
    case 'bell':gong(232,2.81,1.23);tone(116,2.57,.146);tone(702,1.814,.054);rumble(.61,.64);break
    case 'time':case 'clock':gong(507,1.18,.82);swell(1643,.64,.56);break
    case 'break':case 'glass':glass(23,1);crumble(10,.89,.28,2784);if(name==='break')rumble(.43,.87);break
    case 'coin':tone(1696,.19,.083);tone(2347,.176,.059,.021);wind(4799,2464,.064,.084);break
    case 'drink':case 'fish':case 'pickup':drop(378,1.18);drop(658,1.17,.061);break
    case 'beat':case 'chord':case 'sparkHit':tone(917,.26,.14);wind(3217,514,.16,.28);glass(4,.64,.141);break
    case 'phase2':case 'last':case 'victory':
      rumble(1.01,1.13);wind(2717,506,.47,.53)
      gong(name==='victory'?324:184,2.2,1.11)
      crumble(21,1,.61,897)
      if(name==='victory'){swell(1495,1.12,.93,.115);glass(18,.86,.59)}
      break
    case 'fall':case 'death':layer(146,48,.974,.207);rumble(.91,.66);wind(664,158,.82,.35);if(name==='death')gong(135,2.3,.97);break
    case 'warp':swell(1328,.835,.99);wind(1201,191,.89,.237);glass(9,.92,.64);gong(422,1.09,.45,.366);break
    case 'cat':layer(659,883,.178,.131,0,.061,1.02);layer(913,527,.312,.093,.098,.052,1.41);break
    case 'sew':wind(2300,820,.157,.27);glass(3,.29,.45);tone(1743,.31,.044,.038);break
    case 'plate':layer(677,257,.14,.118);wind(834,415,.19,.23);tone(1452,.33,.05,.025);break
    case 'unsew':rush(.9,1.61);wind(152,4520,.218,.24);glass(6,.49,.61);break
    case 'wind':wind(217,1830,.49,.39);wind(1404,513,.54,.13,.18);break
    case 'rubprint':wind(1600,4620,.106,.18);wind(3670,856,.14,.14,.089);tone(1230,.234,.049,.032);break
    case 'inscribe':wind(3760,1423,.335,.11);gong(680,1.19,.56);swell(1019,.79,.61,.107);break
    case 'castlampcord':
      wind(2331,541,.23,.16);swell(1039,.794,.61)
      for(let k=0;k<5;k++)wind(2560,3807,.087,.09,k*.067)
      break
    case 'castsalvo':rumble(.215,.7);wind(1466,189,.237,.44);wind(2980,4477,.383,.14,.074);break
    case 'clink':metal(732,.47);rumble(.158,.54);break
    case 'powder':rumble(.655,1.13);wind(1835,257,.47,.86);crumble(12,.51,.47,1855);break
    case 'caststormglass':drop(780,.64);swell(487,.617,.45);wind(398,4210,.487,.31,.02,.101);break
    case 'relay':
      layer(1410,158,.226,.116,0,.002,2)
      for(let k=0;k<9;k++)wind(521+327*k,4053-355*k,.058,.23,k*.02,.001)
      break
    case 'castmargins':swell(583,.636,.7);wind(1091,3955,.315,.32);wind(4818,2514,.282,.2,.165);break
    case 'reprise':wind(3588,1384,.266,.53);layer(881,492,.31,.078,.01,.007,2.91);break
    case 'castsquall':wind(330,2871,.447,.52);swell(815,.613,.82);wind(2560,180,.85,.39,.16);break
    case 'casttide':
      wind(330,3811,.267,.61,0,.054)
      wind(4100,640,.381,.46,.069,.035)
      layer(432,153,.228,.122);drop(514,.89,.16)
      break
    case 'castpetal':
      // Six papery transients follow the six staggered petals.
      for(let j=0;j<6;j++){
        wind(4760+random()*870,1130,.167,.27,j*.047,.003)
        layer(1690+random()*660,641,.118,.053,j*.047,.004)
      }
      glass(7,.41,.37)
      break
    case 'castember':
      rumble(.53,.82);wind(910,281,.384,.56);crumble(21,.81,.371,3210)
      break
    case 'casthymn':
      for(let j=0;j<3;j++)gong(494-j*2,1.07,.9-j*.206,j*.134)
      swell(456,.586,.57)
      break
    case 'castmirror':
      glass(13,.54,.614);wind(3930,571,.391,.24)
      for(let i=0;i<6;i++)layer(1910+random()*1900,398,.267,.049,i*.078,.019)
      break
    case 'shoot':default:rush(.63);layer(711,227,.21,.074);break
  }
  let high=0,low=0
  for(let i=0;i<n;i++){
    low+=.005*(samples[i]-low)
    samples[i]=Math.tanh(samples[i]-low)
    high=Math.max(high,Math.abs(samples[i]))
  }
  if(high>.84)for(let i=0;i<n;i++)samples[i]*=.84/high
  return samples.slice(0,n)
}

