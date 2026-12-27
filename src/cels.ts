// Frame numbers refer to the hand-registered silhouettes in frames.ts.
// Combat uses normalised progress. Travel, light and heavy impacts share the
// simulation's first active frame even when an attack-speed modifier is worn.
import type {Weapon} from './model.ts'
import {clamp} from './math.ts'
const poses:Record<string,number>={stand:30,ready:1,jump:2,hang:2,falling:3,guard:14,hurt:15,dead:16,drink:17,land:35,crouch:18,dash:19,cast:21,hook:36,look:34}
const light:Record<string,number[]>={
  cut:[8,9,9,9,10,10,1],rise:[11,12,12,13,13,10,1],
  finish:[53,54,54,54,55,55,1],low:[18,18,18,18,18,18,18],
  fall:[2,20,20,20,20,20,3],dive:[20,20,20,20,20,20,20],
  upper:[11,12,13,13,13,10,1],counter:[14,54,54,54,54,55,1]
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
  if(pose==='cast'&&air)return 37
  if(pose==='hang'&&age>.061)return 3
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
  0:[9,-19,17,-8],1:[8,-17,20,-11],2:[-7,-23,-17,-13],3:[-6,-23,-20,-8],
  8:[-13,-20,-24,-9],9:[18,-25,34,-25],10:[1,-23,17,-23],11:[14,-15,26,-2],
  12:[14,-40,26,-48],13:[10,-48,13,-59],14:[7,-33,7,-48],15:[7,-17,15,-4],
  17:[-8,-17,-15,-6],18:[15,-14,23,-14],19:[-10,-18,-21,-17],20:[0,-7,0,11],
  21:[-9,-21,-23,-8],
  22:[-9,-22,-20,-13],23:[-9,-22,-20,-13],24:[-9,-21,-20,-12],25:[-9,-21,-20,-12],
  26:[-9,-22,-20,-13],27:[-9,-22,-20,-13],28:[-9,-21,-20,-12],29:[-9,-21,-20,-12],
  30:[8,-19,16,-9],31:[8,-20,16,-9],32:[8,-19,15,-9],33:[8,-19,16,-9],
  34:[8,-19,15,-9],35:[-13,-15,-22,-10],36:[-8,-23,-18,-11],37:[-11,-25,-21,-18],
  38:[-5,-38,-22,-52],39:[-7,-23,-29,-36],40:[14,-24,41,-24],
  41:[-4,-45,12,-59],42:[12,-14,28,-1],43:[7,-31,24,-53],
  50:[-7,-38,6,-43],51:[16,-30,36,-30],52:[0,-29,16,-29],53:[-13,-21,-28,-8],
  54:[16,-28,36,-34],55:[14,-35,31,-35]
}
export const scarfAnchors=[
  [-4,37],[-1,29],[1,34],[2,35], [4,29],[5,30],[5,29],[5,29],
  [1,32],[2,27],[-1,32],[-1,29],[0,31],[-4,34],
  [-2,33],[-7,32],[3,26],[-4,36],[-1,21],[9,22],
  [-2,27],[-1,34],
  [6,32],[6,32],[6,32],[6,32],[7,33],[6,32],[6,32],[6,32],
  [-2,36],[-2,37],[-2,35],[-2,36],[-2,36],[6,17],[-2,34],[0,34],
  [-3,36],[6,26],[-2,27],[-3,34],[1,22],[-7,31],
  [0,35],[0,25],[0,25],[0,25],[0,25],[0,35],
  [-1,32],[0,30],[-1,34],[0,34],[0,25],[-3,35]
]

