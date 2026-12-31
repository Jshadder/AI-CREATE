import type {Zone} from './model.ts'
import type {Stage} from './ui.ts'
import {type Ctx,Inset,small,type Plate,seal,glow,rect,gradient,ring,ln,dot,diamond,clipRect,star,sprite} from './draw.ts'
import {C,caps,brush} from './letter.ts'
import {smooth,ease} from './math.ts'
import {zones} from './catalog.ts'
import {jewel,glint} from './bookwork.ts'
import {setting,goldwork} from './metal.ts'

// All locations use the same devices on the chart, beside each lamp
// destination, on entry and in the magnified room section.
export const crests:Record<Zone|'watch',number>={quay:0,nave:1,garden:2,foundry:3,reef:4,library:5,tower:6,opera:7,zephyr:8,palace:9,deep:10,watch:11,lamplit:12}
const pins=new Map<string,Plate>()
export function crest(c:Ctx,zone:keyof typeof crests,x:number,y:number,w:number,alpha=1){
  const n=crests[zone]
  const bucket=w>=27?156:w>=19?94:w>=12?65:43
  const key=n+'/'+bucket
  let v=pins.get(key)
  if(!v){
    const target=small(bucket,bucket)
    target.imageSmoothingEnabled=true
    target.imageSmoothingQuality='high'
    sprite(target,'crest'+n,bucket/2,bucket/2,1,bucket/74)
    v=seal(target)
    pins.set(key,v)
  }
  c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=true
  c.drawImage(v,x-w/2,y-w/2,w,w)
  c.restore()
}
function cartridge(c:Ctx,zone:Zone){
  const z=zones[zone]
  const x=121,y=48
  rect(c,4,21,215,56,gradient(c,4,0,219,0,'#050b1c00','#040912d3','#06091aed','#100f22f5','#070c1be0','#050b1c00'))
  rect(c,20,26,178,45,gradient(c,0,26,0,71,z.color+'03',z.color+'27','#090f2100',z.color+'19'))
  glow(c,39,49,35,z.color,.68)
  for(const side of [-1,1]){
    const yy=y+20*side
    ln(c,32,yy,199,yy,gradient(c,32,yy,199,yy,z.light+'00','#c5964b',z.light,'#be9156',z.light+'0b'),.54)
    ln(c,41,yy+side*1.4,181,yy+side*1.4,gradient(c,41,yy,181,yy,z.light+'00','#e7c596ab',z.light+'0b'),.39)
    jewel(c,'mercy',132,yy,72,5.81,1)
    for(const i of [61,92,172,191])diamond(c,i,yy,i===92||i===172?.91:1.09,C.gold)
  }
  const mx=45,my=48.5
  dot(c,mx,my,17.88,'#071528')
  ring(c,mx,my,17.89,z.color,.54)
  goldwork(c,'rose',mx,my,45.5,.99)
  crest(c,zone,mx,my,34.3)
  // Paint the name on an uninterrupted field, away from the HP plaque.
  const f=gradient(c,x,30,x,53,'#fff3bd','#fffdf5','#fff3d4','#dea867','#ffe89f')
  brush(c,z.name,x+2,43.34,19.31,f,'center',116,3.55,1.19)
  caps(c,z.english,x+2,59,6.02,z.light,'center',.86,124,'roman',.55)
  jewel(c,'plume',187,43,20,8,.93,-1)
  setting(c,167,43,1.43,z.color,1.59)
}
let label:Inset|undefined
let subtitle:Inset|undefined
export function titles(ui:Stage,cx:number,cy:number,c=ui.view,sz=ui.sz){
  const {g}=ui,p=g.p,r=g.room,z=zones[r.zone]
  const obscures=Math.abs(p.x-cx-240)<99
  c.save()
  if(g.newArea>0&&!g.fight){
    const age=3.18-g.newArea,u=age/3.18
    const alpha=smooth(age*4.2)*smooth(g.newArea*1.42)
    const open=ui.settings.light?1:ease((age-.035)*2)
    const clear=obscures?smooth((p.y-cy-35)/81):1
    c.globalAlpha=alpha*(.29+.71*clear)
    const x=128,y=7-(ui.settings.light?0:2.54*ease(age*3.2))
    if(!label||label.c.canvas.width!==224*sz)label=new Inset(224,84,sz)
    const tape=label.redraw(r.zone,d=>cartridge(d,r.zone))
    if(open<1)clipRect(c,x,y,36+188*open,84)
    c.drawImage(tape,x,y,224,84)
    if(!ui.settings.light){
      const a=age*.96
      const X=x+45+18*Math.cos(a),Y=y+48.5+18*Math.sin(a)
      star(c,X,Y,2.26+Math.sin(age*3.9)*.57,'#fff9df',a,.12)
      if(u<.44)glint(c,x+57,y+68,131,age+.22)
    }
  }else if(g.roomTitle>0&&!g.fight){
    const alpha=smooth((2.1-g.roomTitle)*7)*smooth(g.roomTitle*1.96)
    const x=170,w=140
    c.globalAlpha=alpha*(obscures&&p.y-cy<64?.41:1)
    if(!subtitle||subtitle.c.canvas.width!==w*sz)subtitle=new Inset(w,36,sz)
    const tape=subtitle.redraw(r.id,d=>{
      const left=Math.min(47,9+r.name.length*5.58)
      rect(d,2,5,w-4,24,gradient(d,2,0,w-2,0,'#050b1c00','#070c1bc4','#090e1de3','#070b1acc','#050b1c00'))
      caps(d,r.name,70,16.46,9.4,C.vellum,'center',.64,93,'body',1.04)
      jewel(d,'mercy',70,26.64,92,5.83,.96)
      for(const e of [-1,1])setting(d,70+e*left,16.46,1.58,z.color,1.56)
    })
    c.drawImage(tape,x,0,w,36)
  }
  c.restore()
}
