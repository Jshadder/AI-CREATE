import type {Save} from './model.ts'
import {postscript} from './vows.ts'
import {endings} from './story.ts'

// Only record differences that change a frame of the last chapter. The
// same ending is still counted once even after a different return trip.
type Version='alone'|'wait'|'safe'|'meal'|'bowl'
export type Print={key:string;version:Version;title:string;line:string;art:string;extra:ReturnType<typeof postscript>}
const prefix='coda/'
export function keepsake(k:string,s:Pick<Save,'flags'>):Version{
  const f=s.flags
  return !f.twin?'alone':!f.safeHarbor?'wait':
    k==='duet'&&f.bowl?'bowl':k==='duet'&&f.meal?'meal':'safe'
}
export function recordCoda(s:Save,k:string){
  if(!Object.hasOwn(endings,k))return
  if(!s.endings.includes(k))s.endings.push(k)
  else if(!s.events.some(e=>e.startsWith(prefix+k+'/')))s.events.push(prefix+k+'/alone')
  const key=prefix+k+'/'+keepsake(k,s)
  if(!s.events.includes(key))s.events.push(key)
}
const versions:Record<Version,string>={
  alone:'旧航线',wait:'第一声',safe:'第二声',meal:'靠窗的位子',bowl:'碗底的鱼'
}
export function endingsSeen(s:Pick<Save,'endings'|'events'>){
  const chapters:Print[]=[]
  const push=(key:string,version:Version)=>{
    if(chapters.some(c=>c.key===key&&c.version===version))return
    if(key!=='duet'&&(version==='meal'||version==='bowl'))return
    const flags={twin:version!=='alone',safeHarbor:version!=='wait',meal:version==='meal',bowl:version==='bowl'}
    const extra=postscript(key,{flags})
    const e=endings[key]
    chapters.push({key,version,title:e.name,line:versions[version],art:extra?.bg||e.bg,extra})
  }
  for(const key of s.endings){
    if(!Object.hasOwn(endings,key))continue
    for(const record of s.events){
      if(!record.startsWith(prefix+key+'/'))continue
      const v=record.slice((prefix+key+'/').length)
      if(Object.hasOwn(versions,v))push(key,v as Version)
    }
    // Earlier saves predate the ferry. Never invent an outcome for them.
    if(!chapters.some(c=>c.key===key))push(key,'alone')
  }
  return chapters
}
