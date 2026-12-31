import {world} from './world.ts'
import { clamp } from './math.ts'
import { defaultControls } from './controls.ts'
import type { Save, Settings, Difficulty, Gear, Reward, Charm, Art, Weapon } from './model.ts'
import { weapons, arts, powers, charms, gear, slots, hpMax, mpMax, flaskMax, MAX_LEVEL } from './catalog.ts'

export const PREFIX='vespers.cn.v1.'
export function defaults():Settings {
  return {...defaultControls(),vol:.8,music:.76,fx:.85,ambience:.73,shake:.62,flash:.58,quality:'auto',scale:'fit',auto:true,aim:true,particles:1,hint:true,minimap:true,soundings:true,damage:true,bar:true,fps:false,pauseBlur:true,slow:1,texts:1,brightness:1,guide:true,light:false}
}
export function fresh(slot=0,mode:Difficulty='normal',plus=0):Save {
  return {
    version:1,slot,mode,plus,seed:(Math.random()*0xffffff)|0,date:Date.now(),
    seconds:0,level:1,xp:0,coins:0,ore:0,health:0,soul:0,vials:0,shards:0,scales:0,names:0,verses:0,sigils:0,
    duets:0,deaths:0,kills:0,parries:0,bestChain:0,
    current:'breakwater',start:{x:93,y:222},rest:'breakwater',restPoint:{x:93,y:222},
    savedHP:100,savedMP:68,savedVials:2,
    flags:{},known:{},seen:{},map:{},hidden:{},tracking:'',bearing:'',pins:{},bestiary:{},rank:{},
    weapon:'fork',art:'tide',reserve:[],charms:[],records:[],messages:{},inventory:['fork','tide'],
    defeatTimes:{},endings:[],events:[]
  }
}
export function ngPlus(s:Save,slot:number,mode:Difficulty):Save{
  const r = fresh(slot,mode,s.plus+1)
  r.inventory=[...s.inventory];r.bestiary={...s.bestiary};r.rank={...s.rank}
  r.weapon=s.weapon;r.art=s.art;r.reserve=[...s.reserve];r.charms=s.charms.slice(0,2);r.level=s.level;r.xp=s.xp
  r.endings=[...s.endings];r.events=s.events.filter(event=>event.startsWith('coda/')||event.startsWith('nocturne/5/'))
  r.savedHP=hpMax(r);r.savedMP=mpMax(r)
  return r
}
export function gainReward(s:Save,k:Reward,n=1){
  if (Object.hasOwn(gear,k)){
    if (!s.inventory.includes(k as Gear))s.inventory.push(k as Gear)
    else s.ore++
    return
  }
  switch(k){
    case 'coin':s.coins+=n;break
    case 'health':s.health+=n;break
    case 'soul':s.soul+=n;break
    case 'vial':s.vials+=n;break
    case 'sigil':s.sigils+=n;break
    case 'scale':s.scales+=n;break
    case 'name':s.names+=n;break
    case 'verse':s.verses+=n;break
    case 'shard':s.shards+=n;break
    case 'pottery':s.flags['fragment'+(s.flags.fragment1?s.flags.fragment2?3:2:1)]=true;break
    case 'ore':s.ore+=n;break
  }
}
export function owns(s:Save,k?:string):boolean{
  if (!k) return true
  if (k.includes('+'))return k.split('+').every(a=>owns(s,a))
  if (k.includes('|'))return k.split('|').some(a=>owns(s,a))
  if (k.startsWith('!'))return !owns(s,k.slice(1))
  if (k==='cover')return s.sigils>=3
  if (k==='song')return s.verses>=4
  if (k==='names')return s.names>=6
  if (k==='scales')return s.scales>=3
  return Object.hasOwn(s.flags,k)&&s.flags[k] || s.inventory.includes(k as Gear)
}

export function readSettings(raw:unknown):Settings {
  const prefs=defaults()
  if(!raw || typeof raw!=='object')return prefs
  for (const key of Object.keys(prefs) as (keyof Settings)[]){
    const v=(raw as Record<string,unknown>)[key]
    if (typeof v==='number'&&typeof prefs[key]==='number'&&Number.isFinite(v)){
      const [min,max] = key==='brightness'?[.7,1.35]:key==='dead'?[.08,.54]:key==='slow'?[.60,1]:key==='texts'?[.5,3]:[0,1]
      Object.assign(prefs,{[key]:clamp(v,min,max)})
    }
    if (typeof v==='boolean'&&typeof prefs[key]==='boolean')Object.assign(prefs,{[key]:v})
    if (key==='quality' && (v==='auto'||v==='high'||v==='smooth'))prefs.quality=v
    if (key==='scale' && (v==='fit'||v==='pixel'||v==='fill'))prefs.scale=v
    if (key==='glyphs' && (v==='xbox'||v==='ps'||v==='switch'||v==='auto'))prefs.glyphs=v
    if (key==='touch' && (v==='auto'||v==='on'||v==='off'))prefs.touch=v
    if ((key==='keys'||key==='buttons')&&v && typeof v==='object'){
      for(const [k,c] of Object.entries(v)){
        if(typeof c==='string'&&/^[A-Za-z0-9]{1,20}$/.test(c)&&/^[a-z]+$/.test(k))Object.assign(prefs[key],{[k]:c})
      }
    }
  }
  return prefs
}
export function parseSave(raw:unknown,slot:number):Save|null{
  if(!raw||typeof raw!=='object')return null
  const obj=raw as Record<string,unknown>
  if(obj.version!==1||typeof obj.current!=='string'||!world[obj.current]||!Array.isArray(obj.inventory)||typeof obj.flags!=='object'||!obj.flags||Array.isArray(obj.flags))return null
  if(obj.rest!=null&&(typeof obj.rest!=='string'||!world[obj.rest]))return null
  const s=fresh(slot)
  for(const k of Object.keys(s) as (keyof Save)[]){
    const val=obj[k]
    if(val==null)continue
    if(typeof s[k]==='number'&&typeof val==='number'&&Number.isFinite(val))Object.assign(s,{[k]:Math.max(0,val)})
    if(typeof s[k]==='string'&&typeof val==='string'&&val.length<128)Object.assign(s,{[k]:val})
    if(Array.isArray(s[k])&&Array.isArray(val))Object.assign(s,{[k]:[...new Set(val.filter(v=>typeof v==='string'&&v.length<256))].slice(0,1024)})
    if(typeof s[k]==='object'&&!Array.isArray(s[k])&&typeof val==='object'&&!Array.isArray(val)){
      const o:Record<string,unknown>={}
      for(const [name,v] of Object.entries(val)){
        if(name==='__proto__'||name==='constructor'||name==='prototype'||name.length>128)continue
        if(typeof v==='number'&&Number.isFinite(v))o[name]=v
        else if(typeof v==='boolean'&&['flags','map','known','seen','hidden'].includes(k))o[name]=v
      }
      Object.assign(s,{[k]:o})
    }
  }
  // Old saves have no passage stamps. Newer saves may come from another
  // browser. Keep cosmetic data optional and bound values used for drawing.
  if(!Number.isFinite(new Date(s.date).getTime()))s.date=0
  s.vials=clamp(Math.trunc(s.vials),0,20)
  for(const k of Object.keys(s.rank))s.rank[k]=clamp(Math.trunc(s.rank[k]),0,3)
  for(const k of Object.keys(s.pins))if(!Number.isInteger(s.pins[k])||s.pins[k]<1||s.pins[k]>4)delete s.pins[k]
  s.endings=s.endings.filter(k=>k==='toll'||k==='duet'||k==='tide')
  s.mode=(s.mode==='story'||s.mode==='abyss')?s.mode:'normal'
  s.slot=slot;s.level=clamp(Math.floor(s.level),1,MAX_LEVEL)
  s.inventory=Array.from(new Set<Gear>(['fork','tide',...s.inventory.filter(k=>Object.hasOwn(gear,k))]))
  if(!Object.hasOwn(weapons,s.weapon)||!s.inventory.includes(s.weapon))s.weapon='fork'
  if(!Object.hasOwn(arts,s.art)||!s.inventory.includes(s.art))s.art='tide'
  const other=s.reserve.filter(k=>s.inventory.includes(k)&&k!==s.weapon&&k!==s.art)
  s.reserve=[other.find(k=>Object.hasOwn(weapons,k)),other.find(k=>Object.hasOwn(arts,k))].filter((k):k is Gear=>!!k)
  s.charms=s.charms.filter(c=>Object.hasOwn(charms,c)&&s.inventory.includes(c)).slice(0,slots(s))
  s.savedHP=clamp(s.savedHP,1,hpMax(s));s.savedMP=clamp(s.savedMP,0,mpMax(s));s.savedVials=clamp(s.savedVials,0,flaskMax(s))
  for(const k of [s.start,s.restPoint])if(!Number.isFinite(k.x)||!Number.isFinite(k.y)) return null
  return s
}
interface Store {getItem(key:string):string|null;setItem(k:string,v:string):void;removeItem(key:string):void}
export class Book {
  memory=new Map<string,string>()
  store:Store|null=null
  private pending=new Set<string>()
  private accessible=true
  get writable(){return this.accessible&&!this.pending.size}
  constructor(store?:Store) {
    try{
      this.store=store||window.localStorage
      this.store.setItem(PREFIX+'test','1');this.store.removeItem(PREFIX+'test')
    }catch{ this.accessible=false }
  }
  read(k:string) {
    let x=this.memory.get(k)
    if(x==null){
      try{x=this.store?.getItem(PREFIX+k)??undefined}catch{}
    }
    try{return x?JSON.parse(x):null}catch{return null}
  }
  write(k:string,obj:unknown) {
    const data=JSON.stringify(obj)
    this.memory.set(k,data)
    try{
      if(!this.store)throw Error('storage unavailable')
      this.store.setItem(PREFIX+k,data)
      this.accessible=true;this.pending.delete(k)
      return true
    }catch{
      if(k.startsWith('slot'))this.pending.add(k)
      this.accessible=false
      return false
    }
  }
  erase(i:number){
    let ok=!!this.store
    for(const key of ['leaf','backup','slot']){
      const k=key+i
      this.memory.set(k,'null')
      this.pending.delete(k)
      try{this.store?.removeItem(PREFIX+k)}catch{ok=false}
    }
    return ok
  }
  // The carbon copy follows every autosave. A pressed leaf follows only
  // explicit replacement: imports, restarts, a new cycle or an undo.
  leaf(i:number){return parseSave(this.read('leaf'+i),i)}
  preserve(i:number){
    const old=this.get(i)
    if(!old)return true
    const k='leaf'+i
    const leaf=this.memory.get(k)
    if(this.write(k,old))return true
    // With no persistent records at risk an in-memory pair is still useful.
    try{if(!this.store?.getItem(PREFIX+'slot'+i)&&!this.store?.getItem(PREFIX+'backup'+i))return true}catch{}
    if(leaf===undefined)this.memory.delete(k)
    else this.memory.set(k,leaf)
    return false
  }
  get(i:number) {return parseSave(this.read('slot'+i),i)??parseSave(this.read('backup'+i),i)}
  save(s:Save) {
    const p=this.read('slot'+s.slot)
    if(p&&parseSave(p,s.slot))this.write('backup'+s.slot,p)
    s.date=Date.now()
    return this.write('slot'+s.slot,s)
  }
  prefs(){return readSettings(this.read('prefs'))}
  settings(p:Settings){return this.write('prefs',p)}
  all(){return [0,1,2].map(n=>this.get(n))}
}
export const exportSave=(s:Save)=>JSON.stringify({title:'Drowned Vespers',format:1,save:s})
export function importSave(raw:string,slot:number) {
  try{
    if(raw.length>2_000_000)return null
    const x=JSON.parse(raw)
    if(!x||x.title!=='Drowned Vespers'||x.format!==1)return null
    return parseSave(x.save,slot)
  }catch{return null}
}

