// Keep the first input independent of the size of the world. Both the
// directory build and the single HTML use exactly the same first folio.
export const frontPage=['art/cover.webp','art/logotype.webp','art/prologue.webp','art/sisters.webp','art/binding.webp','art/triptych.webp']
export const atTitle=(file:string)=>frontPage.includes(file)||file.startsWith('font/')
export const firstRooms=['fx/chimes.wav','snd/overture.mp3',
  'sprite/atlas.webp','sprite/tells.webp','art/masonry.webp','art/craft.webp','bg/quay.webp','art/characters.webp',
  'art/mirageFace.webp','art/pledge.webp','sprite/gestures.webp','sprite/stride.webp','sprite/parley.webp','sprite/company.webp','sprite/beacons.webp',
  'sprite/bestiary.webp','sprite/undertow.webp','sprite/bout.webp','art/insignia.webp','art/machines.webp','art/whitecaps.webp',
  'sprite/scholia.webp','sprite/houseSeals.webp','sprite/lockwork.webp','sprite/sight.webp','art/colonnade.webp','art/ordnance.webp','sprite/bossFrames.webp',
  'art/intermission.webp','art/paper.webp','art/keepsakes.webp','art/phonograph.webp',
  'art/villains.webp','art/wings.webp','art/porcelainFaces.webp','art/wickFace.webp','art/brasspad.webp','art/torrents.webp',
  'snd/promise.mp3','air/shore.mp3','snd/quay.mp3','fx/voices.wav']

declare global {
  interface Window { __res?: Record<string,string>; __list?:string[] }
}
const waiting=new Map<string,()=>void>()
let listening=false
function update(){
  for(const [id,done] of waiting){
    if(!window.__res?.[id]&&document.readyState==='loading')continue
    waiting.delete(id);done()
  }
}
// Never try to fetch a missing resource from a file: URL. During parsing,
// wait for its script block. A truncated download reports the missing file.
export async function arrived(id:string){
  const bank=window.__res
  if(!bank||bank[id])return
  if(document.readyState==='loading'){
    if(!listening){
      window.addEventListener('vespers:cue',update)
      document.addEventListener('DOMContentLoaded',update)
      listening=true
    }
    await new Promise<void>(resolve=>{
      const older=waiting.get(id)
      waiting.set(id,older?()=>{older();resolve()}:resolve)
    })
  }
  if(!bank[id])throw Error('缺少资源 '+id)
}
