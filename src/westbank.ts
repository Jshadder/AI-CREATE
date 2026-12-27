// The tide and the masonry below the twin locks are seen twice. The
// younger Fei walks west across their crowns with a working watch. When
// the ship is held in time she comes back under the grilles on foot.
import {world} from './world.ts'
import {FLOOR as F,H,W} from './math.ts'
import {handAt,heightOf} from './sluices.ts'
import type {Room,Surface,MinionKind,ObjectDef} from './model.ts'
export const feast='watch.drops'
export type Place='quay'|'crowns'|'ship'|'under'|'reply'
export const itinerary:Place[]=['quay','crowns','ship','under','reply']
export interface Mark {x:number;y:number;kind:'silk'|'flame'|'ticket';id:string}
export interface Crossing{
  room:Room
  marks:Mark[]
  at:number;y:number
  toward:number
  line:string
}
function draft(id:Place,title:string,vista:string,at:number,dir:number,line:string,width=2,entry=F){
  const room:Room={id:'nocturne.'+id,name:title,vista,scheme:id==='quay'?'pier':'mirror',
    zone:id==='quay'?'quay':id==='under'?'deep':'reef',dark:id==='ship'?.047:.083,
    gridX:0,gridY:0,w:width*W,h:H,surfaces:[],objects:[],exits:[],spawns:[],hazards:[]}
  const q:Crossing={room,at,y:entry,toward:dir,marks:[],line}
  const add=(kind:Surface['kind'],x:number,y:number,w:number,h:number,oneWay=false,key?:string,style?:string)=>{
    room.surfaces.push({kind,x,y,w,h,oneWay,key,style,period:0,phase:0,dx:0,dy:0,id:room.id+'#'+room.surfaces.length})
  }
  const bank=(x:number,w:number,y=F)=>add('floor',x,y,w,H-y)
  const beam=(x:number,y:number,w:number)=>add('ledge',x,y,w,11,true)
  const spray=(x:number,y:number,w:number)=>add('bridge',x,y,w,10,true,feast,'droplet')
  function mark(kind:Mark['kind'],x:number,y:number){
    q.marks.push({kind,x,y,id:id+'-'+q.marks.length})
  }
  function obj(kind:ObjectDef['kind'],x:number,y:number,value?:string,style?:string){
    room.objects.push({kind,x,y,value,style,id:room.id+'.'+room.objects.length})
  }
  function tide(x:number,w:number){
    room.hazards.push({kind:'tide',x,y:F+27,w,h:24,period:0,phase:0,dx:0,dy:0})
  }
  function spawn(kind:MinionKind,x:number,y:number,dir=1,leash=106){
    room.spawns.push({kind,x,y,leash,dir,id:room.id+'~'+room.spawns.length})
  }
  return {q,room,mark,spawn,add,obj,tide,bank,beam,spray}
}
function quay(){
  const {q,obj,bank,spray,beam,spawn,mark,add}=draft('quay','倒雨长街','cove',903,-1,'渡口传来三声。有人在求救。')
  bank(0,960)
  obj('lamp',938,153)
  // Both the stone and the water are in view when the player discovers
  // that even a long dash cannot reach the upper gallery from the quay.
  add('stone',463,92,98,H-92)
  spray(631,158,89)
  beam(316,142,83)
  mark('ticket',348,115)
  spawn('pike',224,F)
  add('veil',100,0,17,F)
  obj('lamp',49,164)
  return q
}
function crowns(){
  const r=world.tideglass
  const {q,bank,tide,beam,spray,obj,mark,add,spawn}=draft('crowns','双闸上廊',r.vista!,915,-1,'两座铁闸都落下了。从上面走。')
  // The bells have yet to be rung. On this pass the player can look
  // down on them from the worn lip of the gate.
  bank(749,211);bank(373,245);bank(0,206)
  tide(618,131);tide(206,167)
  beam(410,149,96);beam(106,149,74)
  for(const x of [744,368])add('stone',x,96,22,H-96)
  spray(823,164,77);spray(649,122,77)
  spray(533,114,72);spray(262,135,76)
  mark('ticket',687,93)
  for(const o of r.objects.filter(o=>o.kind==='bell'))obj('bell',o.x,o.y,undefined,'sleep')
  spawn('moth',513,128)
  spawn('crab',102,F)
  return q
}
function ship(){
  const {q,bank,spawn,obj,mark}=draft('ship','渡船的名字','candleferry',446,-1,'船底漏了。斩断缠住缆绳的三道残声。',1)
  bank(0,480)
  obj('lamp',39,165);obj('lamp',431,134)
  // The three lanterns in the foreground are tethered to three voices.
  // Four passenger lights are recovered on each successful severance.
  for(const [x,y] of [[101,178],[240,183],[376,169]])mark('flame',x,y)
  spawn('chorus',305,193)
  return q
}
function under(){
  const {q,bank,tide,beam,mark,obj,spawn,add}=draft('under','舷窗以外','immersion',43,1,'表留给了他们。我得从缆绳间穿过去。')
  bank(0,232);bank(512,161);bank(817,143)
  tide(232,280);tide(673,144)
  mark('silk',335,150)
  mark('silk',442,151)
  mark('silk',748,149)
  // A solid lip under the knots catches a slightly short crossing.
  beam(486,205,58);beam(801,197,70)
  beam(625,158,59)
  mark('ticket',656,132)
  add('veil',891,0,17,F)
  obj('lamp',35,147)
  spawn('crab',567,F,-1)
  return q
}
function reply(){
  const r=world.tideglass
  const {q,room,mark,bank,tide,beam,add,obj}=draft('reply','无人应我',r.vista!,42,1,'先登上短台。把我的剑声送过水闸。')
  for(const s of r.surfaces){
    if(s.kind==='floor')bank(s.x,s.w,s.y)
    if(s.kind==='ledge')beam(s.x,s.y,s.w)
    if(s.kind==='door')add('door',s.x,s.y,s.w,s.h,false,s.key==='holdWest'?'crossedWest':'blocked')
  }
  for(const h of r.hazards)if(h.kind==='tide')tide(h.x,h.w)
  for(const o of r.objects.filter(o=>o.kind==='bell'))obj('bell',o.x,o.y,undefined,'sleep')
  mark('silk',285,154)
  for(const high of [true,false])obj('bell',handAt(high),heightOf(high),high?'west':'east','single')
  return q
}
export const path:Record<Place,Crossing>={quay:quay(),crowns:crowns(),ship:ship(),under:under(),reply:reply()}
