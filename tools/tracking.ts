// Sample where the hero, the next footing and the exits actually end up
// on screen. Running with no flags plays all the way through on real inputs.
import {readFileSync,writeFileSync} from 'node:fs'
import {Pilot} from '../tests/pilot.ts'
import {W,H,DT} from '../src/math.ts'
type Stat={x:number;y:number;dx:number;dy:number;vx:number;vy:number;dx0:number;dy0:number;cx:number;cy:number;floor:boolean;swim:boolean;t:number;dive:boolean}
const perf:Record<string,number[]>={}
const sample=(s:string,n:number)=>(perf[s]??=[]).push(n)
const p=new Pilot()
let run:Stat[]=[],room='',jumps=0,doors=0,locked=0
const json:Record<string,Stat[][]>={}
let toView=process.argv.slice(2)
const quick=toView[0]==='short'
if(quick)toView.shift()
let previous=false
p.onStep=(g,i)=>{
 const a=g.p,c=g.camera,r=g.room
 if(g.travel){
    if(!previous)doors++
    previous=true;locked++;return
 }
 previous=false
 if(g.timeStop||g.victory||g.dead)return
 if(r.id!==room){
    room=r.id;run=[]
    if(toView.includes(room))(json[room]??=[]).push(run)
 }
 const last=run.at(-1)
 const v={x:a.x,y:a.y,dx:a.x-c.x,dy:a.y-c.y,vx:a.vx,vy:a.vy,dx0:c.x-c.oldX,dy0:c.y-c.oldY,cx:c.x,cy:c.y,floor:a.grounded,swim:a.swim,t:i,dive:!!a.dive}
 run.push(v)
 if(!last||last.t!==i-1)return
 const ahead=v.vx>0?r.w-v.x:v.x
 if(r.w>W&&ahead>W*.61){
    if(Math.abs(v.vx)>355)sample('dash visible ahead',v.vx>0?W-v.dx:v.dx)
    if(Math.abs(v.vx)>161&&!a.hurt&&v.floor)sample('run horizontal room',v.vx>0?W-v.dx:v.dx)
 }
 if(r.w>W){
    sample('pan X',Math.abs(v.dx0/DT));sample('jerk X',Math.abs(v.dx0-last.dx0)/DT)
 }
 if(r.h>H){
    sample('pan Y',Math.abs(v.dy0/DT));sample('jerk Y',Math.abs(v.dy0-last.dy0)/DT)
 }
 if(r.h>H&&v.y>204&&r.h-v.y>104){
    if(v.vy>330&&!v.dive&&!v.floor)sample('fall visible below',H-v.dy)
    if(v.vy< -285&&!v.floor)sample('jump visible above',v.dy-36)
    if(v.swim)sample('water visible below',H-v.dy)
 }
 if(v.floor&&!last.floor&&!a.hurt&&!a.swim){
    let start=run.length-2
    while(start>0&&!run[start-1].floor)start--
    if(start===0)return
    jumps++
    if(v.y-run[start-1].y>120&&r.h>H){
       let seen=run.length-1
       while(seen>start&&v.y-run[seen-1].cy<=H-14)seen--
       sample('landing warning ms',(v.t-run[seen].t)*1000*DT)
    }
    if(Math.abs(v.y-run[start-1].y)<4&&r.h>H&&run.length-start>41){
       let area=run.slice(start-1)
       sample('level jump bob',Math.max(...area.map(s=>s.cy))-Math.min(...area.map(s=>s.cy)))
    }
 }
}
let route='harbor garden forge reef return library silver dawn dusk finale theatre airships reprise blue school headland lanterns fold alley'
if(quick)route='harbor garden forge'
for(const file of route.split(' ')){
  for(const line of readFileSync('tests/'+file+'.route','utf8').split('\n')){
    const action=line.split('#')[0].trim()
    if(action)p.run(action)
  }
}
console.log('Percentiles in order: 0, 1, 5, 25, 50, 75, 95, 99, 100')
console.log('Travel',doors,'doors and lifts',Math.round(locked*DT*10)/10,'seconds',jumps,'jumps')
for(const [i,list] of Object.entries(perf)){
 list.sort((a,b)=>a-b)
 console.log(i.padEnd(24),list.length,[0,.01,.05,.25,.5,.75,.95,.99,1].map(f=>list[Math.floor(f*(list.length-1))].toFixed(1)).join(' '))
}
if(toView.length)writeFileSync('test-results/tracking.json',JSON.stringify(json))
