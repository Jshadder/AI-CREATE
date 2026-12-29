import type { Room, Reward, NPC, BossKind, MinionKind, ObjectDef, Surface, HazardKind, Zone, MobDef, Exit, ObjectKind } from './model.ts'
import { H, W, FLOOR } from './math.ts'

// Rooms are rectangular collections of map cells. Edges are explicitly paired,
// so two rooms that touch on the drawing need not have a doorway there.
export const world:Record<string,Room> = Object.create(null)
export const mapAt:Record<string,string> = Object.create(null)
export const coords=(x:number,y:number)=>x+','+y
export const worldCell=(r:Room,x:number,y:number)=>coords(r.gridX+Math.floor(x/W),r.gridY+Math.floor(y/H))
export const cellFloor=(row:number)=>FLOOR+row*H
export const ground=(r:Room)=>r.h-H+FLOOR
export const objBy=(id:string,r:Room)=>r.objects.find(o=>o.id===id)
export const allCells=()=>Object.keys(mapAt).length

class Draft {
  r: Room
  base:number
  constructor(id:string,name:string,zone:Zone,gx:number,gy:number,width=1,height=1){
    if(world[id])throw Error('Duplicate room '+id)
    this.r=world[id]={id,name,zone,gridX:gx,gridY:gy,w:width*W,h:height*H,surfaces:[],hazards:[],objects:[],spawns:[],exits:[]}
    this.base=ground(this.r)
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const k=coords(gx+x,gy+y)
      if(mapAt[k]) throw Error('Overlapping map cells: '+id+' '+mapAt[k]+' @ '+k)
      mapAt[k]=id
    }
  }
  theme(scheme:string,vista?:string,dark?:number){this.r.scheme=scheme;this.r.vista=vista;this.r.dark=dark;return this}
  text(flavor:string){this.r.flavor=flavor;return this}
  surface(kind:Surface['kind'],x:number,y:number,w:number,h:number,oneWay:boolean,patch:Partial<Surface>={}){
    const r=this.r
    r.surfaces.push({kind,x,y,w,h,oneWay,id:r.id+'#'+r.surfaces.length,period:0,phase:0,dx:0,dy:0,...patch});return this
  }
  floor(x=0,w=this.r.w-x,y=this.base){return this.surface('floor',x,y,w,this.r.h-y,false)}
  ledge(x:number,y:number,w:number,style?:string){return this.surface('ledge',x,y,w,11,true,{style})}
  shelves(...a:[number,number,number][]){for(const [x,y,w] of a)this.ledge(x,y,w);return this}
  block(x:number,y:number,w:number,h=this.r.h-y){return this.surface('stone',x,y,w,h,false)}
  moving(x:number,y:number,w:number,dx:number,dy:number,period=3.2,phase=0){return this.surface('lift',x,y,w,13,true,{dx,dy,period,phase})}
  fragile(x:number,y:number,w:number){return this.surface('crumb',x,y,w,10,true)}
  wall(x:number,y:number,w:number,h:number,key:string,tip:string){return this.surface('door',x,y,w,h,false,{key,tip})}
  veil(x:number,y=0,h=this.base-y){return this.surface('veil',x,y,17,h,false,{tip:'绯潮步可以穿过红潮'})}
  slab(x:number,y:number,w:number,key:string){return this.surface('glass',x,y,w,18,false,{key,breakable:'plunge',tip:'向下坠钟，震碎金纹地板'})}
  secret(x:number,y:number,h:number,key:string,w=26){return this.surface('wall',x,y,w,h,false,{breakable:'blade',key})}
  silver(x:number,y:number,h:number,key:string){return this.surface('seal',x,y,26,h,false,{breakable:'chime',key,tip:'习得复音后，用奏术击穿银墙'})}
  bridge(x:number,y:number,w:number,key:string){return this.surface('bridge',x,y,w,11,true,{key})}
  hazard(kind:HazardKind,x:number,y:number,w:number,h:number,period=0,phase=0,dx=0,dy=0){
    this.r.hazards.push({kind,x,y,w,h,period,phase,dx,dy});return this
  }
  pool(x:number,y:number,w:number,h:number,dx=0,dy=0,period=0,phase=0,active?:string){
    this.r.pools??=[]
    this.r.pools.push({x,y,w,h,dx,dy,period,phase,active});return this
  }
  sluice(x:number,y:number,w:number,h:number,key:string){
    return this.surface('seal',x,y,w,h,false,{key,breakable:'ram',style:'koi',tip:'化作赤鲤，冲破鱼纹闸。'})
  }
  spikes(x:number,w:number,y=this.base,h=13,kind:HazardKind='spike'){return this.hazard(kind,x,y-h,w,h)}
  pit(x:number,w:number,kind:HazardKind='tide',y=this.base+29){return this.hazard(kind,x,y,w,this.r.h-y)}
  saw(x:number,y:number,size:number,dx=0,dy=0,period=3,phase=0){return this.hazard('saw',x-size/2,y-size/2,size,size,period,phase,dx,dy)}
  steam(x:number,h:number,period:number,phase=0,y=this.base,w=34){return this.hazard('steam',x,y-h,w,h,period,phase)}
  object(kind:ObjectKind,x:number,y:number,patch:Partial<ObjectDef>={}){
    const r=this.r
    r.objects.push({kind,x,y,id:r.id+'.'+r.objects.length,...patch});return this
  }
  lamp(x:number,y=this.base-35,style?:string){return this.object('lamp',x,y,{style})}
  lamps(...a:number[]){for(const x of a)this.lamp(x);return this}
  item(reward:Reward,x:number,y=this.base,amount=1,style?:string){return this.object('relic',x,y,{reward,amount,style})}
  chest(reward:Reward,x:number,y=this.base,amount=1,style?:string){return this.object('cache',x,y,{reward,amount,style})}
  note(value:string,x:number,y=this.base){return this.object('memory',x,y,{value})}
  sign(note:string,x:number,y=this.base){return this.object('sign',x,y,{note})}
  hint(value:string,x:number,y=this.base,amount=98){return this.object('hint',x,y,{value,amount})}
  npc(value:NPC,x:number,y=this.base,style?:string){return this.object('npc',x,y,{value,style})}
  rest(x:number,y=this.base){return this.object('rest',x,y,{id:'rest.'+this.r.id})}
  bench(x:number,y=this.base){return this.object('save',x,y,{id:'save.'+this.r.id})}
  switch(key:string,x:number,y=this.base,note?:string){return this.object('lever',x,y,{value:key,note})}
  ring(key:string,x:number,y:number,amount=0,style?:string){return this.object('bell',x,y,{value:key,amount,style})}
  wick(x:number,y:number,key?:string,style?:string,require?:string){
    return this.object('votive',x,y,{value:key,style,require})
  }
  flotilla(value:string,...a:[number,number][]){
    for(const [x,y] of a)this.object('votive',x,y,{value,style:'post',hidden:'sentLamp'})
    return this
  }
  wickRoute(...a:[number,number][]){for(const [x,y] of a)this.wick(x,y);return this}
  star(x:number,y:number){return this.object('star',x,y)}
  stars(...p:[number,number][]){for(const [x,y] of p)this.star(x,y);return this}
  plate(key:string,x:number,y=this.base,pair=false){return this.object('plate',x,y,{value:key,style:pair?'pair':'hold'})}
  breeze(x:number,y=this.base,h=145){return this.object('breeze',x,y,{amount:h})}
  spring(x:number,y=this.base,amount=545){return this.object('spring',x,y,{amount})}
  gate(x:number,y:number,to:string,require?:string,note?:string,style?:string){
    return this.object('lift',x,y,{to,require,note,style,id:this.r.id+'>'+to})
  }
  mob(kind:MinionKind,x:number,y=this.base,leash?:number,patch:Partial<MobDef>={}){
    this.r.spawns.push({kind,x,y,id:this.r.id+'~'+this.r.spawns.length,leash,...patch});return this
  }
  elite(kind:MinionKind,x:number,y=this.base,drops?:Reward){
    return this.mob(kind,x,y,135,{veteran:true,drops})
  }
  boss(kind:BossKind,x=340,y=this.base){
    this.r.boss=kind;this.r.spawns.push({kind,x,y,id:kind});return this
  }
}
export const room=(id:string,name:string,zone:Zone,gx:number,gy:number,width=1,height=1)=>new Draft(id,name,zone,gx,gy,width,height)

export function connect(a:string,b:string,row?:number,key?:string,hint?:string,secret=false){
  const l=world[a],r=world[b]
  if(!l||!r||l.gridX+l.w/W!==r.gridX)throw Error('Mismatched east/west '+a+' '+b)
  const y=row??Math.max(l.gridY,r.gridY)
  const ly=cellFloor(y-l.gridY),ry=cellFloor(y-r.gridY)
  if(ly<0||ry<0||ly>l.h||ry>r.h)throw Error('Mismatched doors '+a+' '+b+' '+y)
  l.exits.push({x:l.w,y:ly,side:'right',to:b,targetX:18,targetY:ry,key,hint,secret})
  r.exits.push({x:0,y:ry,side:'left',to:a,targetX:l.w-18,targetY:ly,key,hint,secret})
}
export function route(row:number,...ids:string[]){
  for(let i=1;i<ids.length;i++)connect(ids[i-1],ids[i],row)
}
export function links(){
  for(const r of Object.values(world)){
    for(const o of r.objects){
      if(o.kind!=='lift'||!o.to)continue
      const n=world[o.to]
      const near=n?.objects.find(t=>t.kind==='lift'&&t.to===r.id)
      if(!near)throw Error('Unpaired lift '+o.id)
      const side:Exit['side']=n.gridY>r.gridY?'down':n.gridY<r.gridY?'up':'link'
      r.exits.push({side,x:o.x,y:o.y,to:n.id,targetX:near.x,targetY:near.y,key:o.require,hint:o.note,hidden:o.hidden||(o.style==='mirror'?r.boss:undefined)})
    }
  }
}

