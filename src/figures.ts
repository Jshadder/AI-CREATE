// Hand-cut numerals for combat. Fixed heights, optical side bearings and
// bevels keep even two overlapping blows distinct from the subtitle type.
import type {Ctx} from './draw.ts'
import {small,seal,type Plate,release,gradient,star,diamond} from './draw.ts'
import {sat,smooth,tint} from './math.ts'

type Glyphs = Record<string,string>
const forms:Glyphs={
 '0':'.####../##..##./##..###/##..###/##..###/##..###/##..###/##..###/##..##./.####..',
 '1':'...##./.####./...##./...##./...##./...##./...##./...##./...##./.#####',
 '2':'.####../##..##./##..###/....###/....##./...##../..##.../.##...#/##...##/#######',
 '3':'.####../##..##./....###/....##./..###../....##./....###/....###/##..##./.####..',
 '4':'....##./...###./..####./..#.##./.#..##./#...##./#######/....##./....##./...####',
 '5':'.######/.#####./.#...../.####../....##./....###/....###/....###/##..##./.####..',
 '6':'...###./..#..##/.##..../##...../#####../##..##./##..###/##..###/##..##./.####..',
 '7':'#######/#######/#....#./....#../...##../...##../..##.../..##.../..##.../..##...',
 '8':'.####../##..##./##..##./.####../..###../.#..##./##..###/##..###/##..##./.####..',
 '9':'.####../##..##./##..###/##..###/.##.###/..#####/....##./....##./##.##../.###...',
 '+':'......./......./...#.../...#.../#######/#######/...#.../...#.../......./.......',
 '−':'....../....../....../....../######/######/....../....../....../......'
}
type Stencil={image:Plate;length:number}
const stamps=new Map<string,Stencil>()
function figures(str:string,color:string){
  const key=color+str
  const existing=stamps.get(key)
  if(existing)return existing
  let x=1
  const marks:number[]=[]
  for(const code of str){
    const rows=forms[code].split('/')
    for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
      if(rows[j][i]==='#')marks.push(x+i,1+j)
    }
    x+=rows[0].length+1
  }
  const length=x-2
  const d=small(x*2+1,27)
  d.fillStyle='#0a0816'
  for(let n=0;n<marks.length;n+=2)d.fillRect(marks[n]*2-2,marks[n+1]*2-1,6,6)
  d.fillStyle=tint(color,'#141023',.55)
  for(let n=0;n<marks.length;n+=2)d.fillRect(marks[n]*2+1,marks[n+1]*2+1,2,3)
  d.fillStyle=gradient(d,0,2,0,22,'#fffbe3',tint(color,'#ffffff',.31),color,tint(color,'#513556',.28),color)
  for(let n=0;n<marks.length;n+=2)d.fillRect(marks[n]*2,marks[n+1]*2,2,2)
  const out={image:seal(d),length}
  if(stamps.size>288){
    const head=stamps.keys().next().value!
    release(stamps.get(head)?.image);stamps.delete(head)
  }
  stamps.set(key,out)
  return out
}
export function combatNumber(c:Ctx,s:string,x:number,y:number,sz:number,color:string,u:number,light:boolean){
  const critical=s.startsWith('◆ ')
  if(critical)s=s.slice(2)
  if(!/^[+−]?\d{1,5}$/.test(s))return false
  const v=figures(s,color),ratio=Math.min(.93,sz/12)*.94
  const elastic=light?0:Math.sin(Math.min(1,u*5.28)*Math.PI)
  const scale=ratio*(1+.14*elastic)
  const w=scale*v.image.width*.5,h=scale*v.image.height*.5
  const rise=critical?.82:1
  c.save();c.imageSmoothingEnabled=false
  if(critical){
    const d=w*.5+3
    for(const dir of [-1,1]){
      diamond(c,x+dir*d,y,1.81,'#ffc34d','#3c1624',.6,1.49)
      star(c,x+dir*d,y,2.33+elastic*2,'#fff7be',.25,.16)
    }
  }
  c.drawImage(v.image,x-w/2,y-h/2,w,h)
  c.restore()
  return true
}
