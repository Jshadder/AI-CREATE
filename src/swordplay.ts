import type {Attack,Weapon} from './model.ts'
import {firstHand} from './bout.ts'
import {strikeStart} from './timing.ts'
import {forms} from './forms.ts'
import {clamp} from './math.ts'

// Indices in each six-drawing set run from 0 to 5. A phrase starts with
// a held preparation, then six parts on the attack clock. Repeating a
// drawing on impact gives the extension weight even without a hit stop.
// Unlisted poses keep the broader sweeps and low stances in cels.ts.
type Style=keyof typeof firstHand
type Phrase=[number,number,number,number,number,number,number]
type School=Partial<Record<Attack['kind']|'form',Phrase>>&{rest:number}
const school:Record<Style,School>={
  fork:{
    rest:5,
    form:[1,2,2,3,4,0,5],
    counter:[0,1,2,2,3,1,5]
  },
  needle:{
    rest:0,
    cut:[1,2,3,3,3,1,0],rise:[4,3,2,2,5,1,0],finish:[5,1,3,3,3,4,0],
    upper:[1,2,2,5,5,2,0],counter:[5,2,3,3,3,1,0]
  },
  sabre:{
    rest:5,
    cut:[0,1,2,2,4,3,5],rise:[3,4,2,1,1,5,5],finish:[0,1,2,3,3,4,5],
    upper:[4,2,1,1,0,5,5],counter:[5,1,2,2,3,4,5],
    form:[0,1,2,3,3,3,4]
  },
  coral:{
    rest:0,
    cut:[5,4,3,3,2,1,0],rise:[1,2,3,4,5,4,0],finish:[1,4,3,3,2,2,0],
    upper:[2,3,4,4,5,4,0],counter:[0,4,3,3,4,5,0],
    form:[1,2,3,4,4,5,0]
  },
  baton:{
    rest:5,
    cut:[1,0,4,4,4,0,5],rise:[1,4,3,2,3,0,5],finish:[1,2,3,4,4,0,5],
    upper:[1,0,3,3,3,0,5],counter:[5,0,4,4,3,0,5]
  },
  bluefin:{
    rest:0,
    cut:[4,3,5,5,2,2,0],rise:[1,2,5,3,4,3,0],finish:[3,5,2,2,1,1,0],
    upper:[1,2,3,4,4,3,0],counter:[4,5,5,2,2,1,0],
    form:[1,2,3,4,4,3,5]
  },
  tutor:{
    rest:1,
    cut:[1,2,4,4,4,1,0],rise:[5,4,2,2,3,1,0],finish:[3,2,4,4,5,5,0],
    counter:[2,3,4,4,4,5,1]
  },
  reed:{
    rest:2,
    cut:[2,3,4,4,4,3,2],rise:[5,4,3,3,1,3,2],finish:[1,3,4,4,4,5,0],
    counter:[1,3,4,4,3,5,2],form:[1,2,3,4,4,5,0]
  },
  snips:{
    rest:0,
    cut:[1,2,2,3,3,1,0],rise:[1,2,3,4,4,5,0],finish:[5,4,2,3,3,3,1],
    upper:[1,2,4,4,5,5,0],counter:[5,2,3,3,3,1,0]
  },
  glass:{
    rest:5,
    cut:[1,2,3,3,4,4,5],rise:[4,3,2,2,0,0,5],finish:[1,2,3,4,4,4,5],
    upper:[4,3,2,2,0,2,5],counter:[0,2,3,3,4,5,0],
    form:[1,3,3,3,2,0,5]
  }
}

// Marks begin at first contact, not on the button press. Their timings
// are also used by bladecraft, so an edit moves sound, drawing and damage.
export const stitches=[.041,.114,.187] as const
export const shears=[.182,.304] as const
export const steps=[.043,.298] as const
function accents(w:Style,t:number){
  switch(w){
    case 'needle':
      if(t<0)return 1
      if(t<stitches[0]+.026)return 2
      if(t<stitches[1]+.02)return 4
      if(t<stitches[2]-.026)return 1
      return 3
    case 'baton':
      if(t<0)return 1
      if(t<steps[0]+.037)return 2
      if(t<.157)return 3
      if(t<steps[1]-.05)return 4
      return 5
    case 'snips':
      if(t<0)return 1
      if(t<.074)return 4
      if(t<shears[0]-.025)return 2
      if(t<shears[0]+.031)return 3
      if(t<shears[1]-.033)return 2
      return 3
  }
}

// The remote second cut lands a tick after control returns. Hold only
// the hand drawing through contact. Running, chaining or rolling wins.
export function releaseHeld(w:Weapon,cd:number){
  return w==='snips'&&cd>=forms.snips.cd-shears[1]-.04?firstHand.snips+3:undefined
}

export function footwork(weapon:Weapon,pose:string,age:number,skill?:Weapon){
  if(weapon==='dirge')return
  const offset=firstHand[weapon],style=school[weapon]
  if(pose==='ready'){
    if(weapon==='reed'&&age>.082)return offset+5
    return offset+style.rest
  }
  if(pose==='guard'&&weapon==='tutor')return offset+(age<.044?1:age<.402?2:1)
  const special=skill===weapon&&forms[skill].cut===pose
  const live=strikeStart(pose)
  if(special){
    const key=accents(weapon,(age-live)*forms[weapon].duration)
    if(key!==undefined)return offset+key
  }
  const row=special&&style.form||style[pose as Attack['kind']]
  if(!row)return
  const i=age<live?0:1+clamp(Math.floor((age-live)*6/(1-live)),0,5)
  return offset+row[i]
}
