// A room's engraved elevation is painted in place at chart scale.
// No scene is entered and a distant inspection cannot evict a warm
// combat backdrop. Unvisited cells are masked by the chart above it.
import type {Room,Save} from './model.ts'
import type {Stage} from './ui.ts'
import {Inset,release,glow,ring,sprite,ln,ellipse,diamond,star,dot} from './draw.ts'
import type {Ctx} from './draw.ts'
import {owns} from './save.ts'
import {part} from './clockwork.ts'
import {buildArchitecture,buildMasonry,type Emitter} from './terrain.ts'

const plates=new WeakMap<Stage,{ink:Inset,r:Room,density:number}>()
function portico(c:Ctx,r:Room,s:Save){
  const lights:Emitter[]=[]
  c.save()
  c.globalAlpha=.72
  buildArchitecture(r,lights,c)
  c.restore()
  for(const {x,y} of lights){
    glow(c,x,y,24,'#ffc48a',.47)
    dot(c,x,y,1.9,'#ffe2a3')
  }
  c.save()
  c.imageSmoothingEnabled=true
  buildMasonry(r,c)
  c.restore()
  // The props shown here are permanent landmarks. Treasure hints,
  // temporary actors and mechanism state are kept on the live overlay.
  c.save()
  c.imageSmoothingEnabled=true
  for(const o of r.objects){
    if(!owns(s,o.hidden))continue
    const {x,y,kind:k,style}=o
    if(k==='lamp'){
      glow(c,x,y,30,'#ffbd72',.8)
      sprite(c,'objects2',x,y+11)
      dot(c,x,y,2.15,'#fff79a')
    }else if(k==='save'||k==='rest'){
      const lit=!!s.flags[o.id],ink=lit?'#92ffe4':'#ffcf79',b=k==='save'?.84:1.13
      const v=y-39*b
      glow(c,x,v,66*b,ink,.44)
      ring(c,x,v,33*b,ink+'aa',1.46)
      sprite(c,lit?'objects0':'objects1',x,y,1,b)
      star(c,x,v-4,7,ink)
    }else if(k==='npc'){
      const who=o.value!,f=who==='queen'?1:x>r.w*.5?-1:1
      ellipse(c,x,y,15.3,2.96,'#03051e')
      sprite(c,who,x,y,f,1.08,undefined,.96)
      if(!s.messages[o.id]||who==='smith'){
        const v=y-(who==='cat'?33:who==='queen'?108:who==='child'?43:61)
        diamond(c,x,v,5.63,'#ffe8a0','#2c1a1b',1.5,1.33)
        dot(c,x,v,2,'#381628')
      }
    }else if(k==='lift'){
      if(style==='mirror'&&r.boss&&!s.flags[r.boss])continue
      if(style==='stairs')sprite(c,'objects9',x,y,1,.86)
      else{
        const mirror=style==='mirror'
        const key=mirror?owns(s,o.require)?'mirror':'broken':style==='chain'?'freight':'royal'
        if(!mirror)for(const d of [-1,1])ln(c,x+12*d,Math.max(0,y-258),x+d*12,y-63,'#d3b37779',1.54)
        part(c,key,x-21,y-74,42,74,.91)
      }
    }else if(k==='bell'&&!s.flags[o.id])sprite(c,'objects3',x,y+21,1,.89)
    else if(k==='lever'&&!s.flags[o.value!])sprite(c,'objects6',x,y,1,1.03)
    else if(k==='portal'&&style==='boat'&&s.flags.keeper)sprite(c,'harbor4',x,y,1,.85)
    else if(k==='sign')sprite(c,'objects7',x,y,1,.8)
  }
  c.restore()
}
export function engraving(ui:Stage,r:Room,ox:number,oy:number,scale:number){
  const w=r.w*scale,h=r.h*scale,density=Math.min(ui.sz,4)
  let p=plates.get(ui)
  if(!p||p.r!==r||p.density!==density){
    release(p?.ink.image)
    p={r,density,ink:new Inset(Math.ceil(w),Math.ceil(h),density)}
    plates.set(ui,p)
  }
  const img=p.ink.redraw(String(ui.g.version)+'/'+ui.s.slot,v=>{
    v.save();v.scale(scale,scale);portico(v,r,ui.s);v.restore()
  })
  const c=ui.view
  c.save()
  c.imageSmoothingEnabled=true
  c.drawImage(img,ox,oy,Math.ceil(w),Math.ceil(h))
  c.restore()
}
