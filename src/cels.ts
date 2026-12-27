// Frame numbers refer to the hand-registered silhouettes in frames.ts.
// Combat uses normalised progress. Travel, light and heavy impacts share the
// simulation's first active frame even when an attack-speed modifier is worn.
import {sip} from './timing.ts'
import type {Weapon} from './model.ts'
import {clamp} from './math.ts'
const poses:Record<string,number>={stand:30,ready:1,jump:2,hang:2,falling:3,guard:14,hurt:15,dead:16,drink:17,land:35,crouch:18,dash:19,cast:21,hook:36,look:34}
const light:Record<string,number[]>={
  cut:[8,9,9,9,10,10,1],rise:[11,12,12,13,13,10,1],
  finish:[53,54,54,54,55,55,1],low:[18,18,18,18,18,18,18],
  fall:[2,20,20,20,20,20,3],dive:[20,20,20,20,20,20,20],
  upper:[11,12,13,13,13,10,1],counter:[74,54,54,54,55,75,72]
}
const heavy:Record<string,number[]>={
  cut:[39,40,40,40,40,39,38],rise:[42,43,43,43,41,41,38],
  finish:[41,40,42,42,42,42,39],upper:[39,43,43,41,41,41,38],
  counter:[39,40,40,40,40,39,38],low:[39,42,42,42,42,42,42]
}
const midair=[50,51,51,51,51,52,52]
const breath=[30,30,30,31,31,31,33,30,32,32,32,30]
export function heroFrame(pose:string,age:number,run:number,weapon:Weapon='fork',air=false){
  if(pose==='run')return 22+Math.min(7,Math.floor(run*8))
  if(pose==='vault')return 44+clamp(Math.floor(age/.053),0,5)
  if(pose==='stand'||pose==='ready'&&age>.17){
    if(weapon==='dirge')return 38
    return breath[Math.floor(age*5.4)%breath.length]
  }
  if(pose==='ready'&&weapon==='dirge')return 39
  if(pose==='guard')return age<.034?72:age<.153?73:72
  if(pose==='dash')return age<.024?76:age<.076?77:age<.128?78:79
  if(pose==='drink')return age<sip.draw?56:age<sip.tip?57:age<sip.lower?58:59
  if(pose==='cast')return air?37:age<.026?60:age<.057?61:age<.168?62:63
  if(pose==='jump')return age<.066?65:age<.179?66:67
  if(pose==='hang')return age<.065?67:68
  if(pose==='falling')return age<.118?68:69
  if(pose==='crouch')return age<.056?64:18
  if(pose==='land')return age<.049?70:71
  if(pose==='dead'&&age<.215)return 15
  if(light[pose]){
    const key=weapon==='dirge'&&heavy[pose]?heavy[pose]:
      air&&['cut','rise','finish','counter'].includes(pose)?midair:light[pose]
    const live=pose==='finish'||pose==='counter'?.19:.142
    if(age<live)return key[0]
    return key[1+clamp(Math.floor((age-live)*6/(1-live)),0,5)]
  }
  return poses[pose]??0
}
// Offsets from the physical foot pivot to the two ends of the blade, in
// authored pixels. The scarf rig has a separate attachment for each cel.
export const bladePoints:Record<number,[number,number,number,number]>={
  0:[9,-19,17,-8],1:[8,-17,20,-11],2:[-9,-25,-17.7,-16.8],3:[-10.3,-21.5,-20.7,-12.3],
  4:[-8.7,-23,-22.5,-14.3],5:[-5.3,-22,-19,-12.3],6:[-9.3,-22,-24.2,-11],7:[-6.7,-23,-18.5,-12.4],
  8:[-13,-20,-24,-9],9:[18,-25.4,34,-25.4],10:[-4.3,-24,18,-24],11:[14,-15,26,-2],
  12:[14,-40,26,-48],13:[9.67,-49.3,12.3,-61],14:[7.67,-33.3,7.67,-47],15:[12.7,-21,22.7,-8.4],
  17:[-5.6,-22,-15,-6],18:[16,-15,30.2,-14.5],19:[-5,-22.7,-21.3,-20.2],20:[.6,-10,.6,9],
  21:[-10.7,-22.3,-23,-8.7],
  22:[-7.7,-25.3,-19.3,-16.3],23:[-6.7,-22.7,-18.3,-13.7],24:[-6.3,-23.7,-17.7,-14.7],25:[-7,-25.7,-19.3,-16.3],
  26:[-13.3,-24,-25.3,-15.3],27:[-7.33,-24,-18,-15.7],28:[-7,-24.3,-18,-15.7],29:[-6.7,-25.7,-19.3,-16.7],
  30:[8,-19,16,-9],31:[8,-20,16,-9],32:[7.3,-19,15,-9],33:[8,-19,16,-9],
  34:[8,-19,15,-9],35:[-8.3,-15,-22,-10],36:[-8,-23,-18,-11],37:[-11,-25,-21,-18],
  38:[-4,-38,-23,-53],39:[-7.7,-21.7,-29.7,-36.3],40:[14,-24,41,-24],
  41:[-6.2,-44.6,11.2,-59],42:[13,-13,33.3,-.4],43:[8.6,-31.3,24,-53],
  50:[-7,-38,6,-43],51:[17,-29.4,35.3,-29.4],52:[-3,-29.6,16,-29],53:[-15,-21,-28,-8],
  54:[19.7,-28.6,36,-34],55:[14,-35,31,-35],
  56:[-8,-20.5,-17.6,-6],57:[-8,-20.5,-17.6,-6],58:[-8,-20.5,-17.6,-6],59:[-8,-20.5,-17.6,-6],
  60:[-7.5,-19.25,-19,-7.8],61:[-8.6,-20,-20,-8.8],62:[-10,-19.4,-21,-8.1],63:[-8.8,-20,-19.5,-6],
  64:[-10.8,-14,-24,-4],65:[-10,-22,-21.5,-10],66:[-10,-22,-21,-9.6],
  67:[-11.3,-20,-21,-7.2],68:[-11,-23,-22.5,-11],69:[-10,-27,-21,-15.8],
  70:[-10.4,-18.8,-23.7,-13.1],71:[-13.1,-18,-25.3,-6.6],
  72:[5.8,-28,17.8,-38],73:[7.8,-32.6,7.8,-47.66],74:[8.8,-38.3,21.46,-49],
  75:[15.8,-22,25.6,-11.2],76:[-8.6,-17,-19,-10.4],77:[-9.8,-25.5,-24.2,-24.4],
  78:[-10.3,-24.8,-24,-23],79:[-10,-17.7,-20.8,-9.4]
}
// The cloth continues from underneath the two short tails painted in
// each cel. These are not the base of the neck. Height is above the heel.
export const scarfAnchors=[
  [-7,35],[-9,30],[-7,34],[-10,34],[-6,33],[-5,30],[-6,32],[-6,32],
  [-8.5,34],[-11.7,26],[-12,32],[-8,32],[-14,32],[-10,33],
  [-8,31],[-14,32],[-6,23],[-8,34],[-9,22],[-.3,27],
  [-9,31],[-9,34],
  [-6,35],[-5,33],[-5,34],[-5,36],[-10,35],[-4,34],[-5,35],[-5,37],
  [-7,34],[-7,35],[-7,32],[-8,35],[-7,33],[-2,23],[-8,32],[-8,34],
  [-9,32],[-5,30],[-13,29],[-9,29],[-8,27],[-14,25],
  [0,35],[0,25],[0,25],[0,25],[0,25],[0,35],
  [-12,28],[-10,33],[-12,35],[-13,34],[-13,29],[-15,29],
  [-9,34],[-9,34],[-9,34],[-9,34],[-6,31],[-7,33],[-8,33],[-10,32],
  [-6.5,23],[-6,32],[-8,32],[-10,33],[-9,34],[-6,38],[0,19],[-9,30],
  [-9,34],[-8,32],[-11,32],[-8,32],[-2,26],[-3,31],[-5,30],[-6,30]
]
