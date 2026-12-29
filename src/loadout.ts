import type {Save,Art,Weapon,Charm,Gear} from './model.ts'
import {hpMax,mpMax,atk,cost,artPower,critRate,arts,weapons,entry,slots,storeItems} from './catalog.ts'
import {owns} from './save.ts'

export type Measure={title:string,value:number,before:number,unit:string,benefit:number}
const field=(title:string,before:number,value:number,unit='',low=false):Measure=>({
  title,value,before,unit,benefit:(low?-1:1)*Math.sign(value-before)
})
export const nameTag=(s:Save,id:string)=>entry(id).name+(s.rank[id]?' +'+s.rank[id]:'')
export const wearing=(s:Save,k:Gear)=>s.weapon===k||s.art===k||s.charms.includes(k as Charm)
export function bladeStats(s:Save,w:Weapon){
  const a=weapons[s.weapon],b=weapons[w]
  return [
    field('剑击',atk(s),atk(s,w)),
    field('暴击',critRate(s),critRate(s,w),'%'),
    field('攻速',Math.round(a.speed*100),Math.round(b.speed*100),'%'),
    field('剑长',a.reach,b.reach),
    field('回鸣',a.gain,b.gain),
    field('调律',s.rank[s.weapon]||0,s.rank[w]||0,' / 3')
  ]
}
export function songStats(s:Save,a:Art){
  const old=s.art
  return [
    field('单击威力',artPower(s),artPower(s,a)),
    field('消耗',cost(s),cost(s,a),' 点',true),
    field('间隔',arts[old].cd,arts[a].cd,' 秒',true),
    field('满槽次数',Math.floor(mpMax(s)/cost(s)),Math.floor(mpMax(s)/cost(s,a)),' 次')
  ]
}
export function detail(s:Save,k:string){
  if(k==='moon'&&s.flags.safeHarbor&&s.flags.frontDoor)return '贴身闪避缓时。格返、贴身闪避或第三剑命中，绯会追击。'+(s.events.includes('nocturne/5/7')?'命中恢复 5 点共鸣。':'')
  if(k==='moon'&&s.flags.safeHarbor&&s.events.includes('nocturne/5/7'))return '贴身闪避会缓时。格返或贴身闪避引来绯的追击，命中恢复 5 点共鸣。'
  return k==='moon'&&s.flags.safeHarbor?'贴身闪避会缓时。格返或贴身闪避时，绯会追上一剑。':entry(k).detail
}
export function replaceCharm(s:Save,k:Charm,at:number){
  if(!s.inventory.includes(k)||s.charms.includes(k)||!s.charms[at]||at>=slots(s))return false
  s.charms[at]=k
  s.savedHP=Math.min(s.savedHP,hpMax(s))
  return true
}
export function tuning(s:Save,w:Weapon){
  const rank=s.rank[w]||0,max=rank>=3,price=max?0:62*(rank+1),ore=max?0:rank+1
  const next=max?s:{...s,rank:{...s.rank,[w]:rank+1}}
  const money=Math.max(0,price-s.coins),iron=Math.max(0,ore-s.ore)
  const short= [money?money+' 枚银铢':'',iron?iron+' 块星铁':''].filter(Boolean).join('、')
  return {rank,max,price,ore,short,ready:!max&&s.inventory.includes(w)&&!short,damage:atk(s,w),future:atk(next,w)}
}
export function stock(s:Save,index:number){
  const v=storeItems[index]
  if(!v||!owns(s,v.gate))return null
  const sold=v.id!=='ore'&&!!(s.flags['buy.'+v.id]||s.inventory.includes(v.id as Gear))
  return {...v,index,sold,short:Math.max(0,v.price-s.coins)}
}
