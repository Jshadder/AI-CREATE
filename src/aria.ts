import type {Art,Shot} from './model.ts'
import type {Game} from './game.ts'
import {TAU} from './math.ts'

export const badges:Record<Art,number>={tide:0,petal:1,ember:2,hymn:3,squall:4,mirror:5,lampcord:8,salvo:9,stormglass:10,margins:11}
export function invocation(g:Game,art:Art,x:number,y:number,color:string){
  const p=g.p
  const n=badges[art]
  if(art==='hymn'||art==='squall'){x=p.x;y=p.y-19}
  if(art==='ember')y=p.y-18
  g.particle('seal',x,y,color,art==='hymn'?57:art==='squall'?54:34,
    art==='hymn'?.56:art==='squall'?.42:.321,0,0,0,0,p.face,0,n,true)
  if(art==='hymn')g.burst(x,y,color,6,94,'note',-Math.PI*.5,TAU*.88,-39,1.81,.64,true)
  else if(art==='petal')g.burst(x,y,color,9,84,'petal',-Math.PI*.5,TAU,65,2.46,.64,true)
  else g.burst(x,y,color,6,108,'glint',0,TAU,-40,1.7,.38)
}
// Enemy projectiles retain their original silhouette and parry markings.
// A reflected star is not one of the player's summoned meteors.
export function ariaSprite(q:Shot){
  if(!q.fromHero||q.reflected)return -1
  switch(q.kind){
    case 'tide':return 0
    case 'leaf':return 1
    case 'flame':return 2
    case 'meteor':return 6
    case 'fish':return q.owner==='pilot'||q.color==='#a3f2ff'?-1:7
    default:return -1
  }
}
export function chordHit(g:Game,q:Shot,x:number,y:number){
  const n=ariaSprite(q)
  if(n<0)return
  const dir=Math.atan2(q.vy,q.vx)
  switch(n){
    case 0:g.burst(x,y,'#d4fffa',7,104,'bubble',dir-Math.PI*.48,3.84,-107,1.61,.32);break
    case 1:g.burst(x,y,'#ff8cb9',3,78,'petal',dir,3.05,106,2.32,.39);break
    case 2:g.burst(x,y,'#ff8249',5,154,'ember',-1.54,2.58,215,2.24,.28);break
    case 6:g.burst(x,y,'#dbbeff',4,116,'streak',-1.39,3.13,94,1.06,.26);break
    case 7:g.burst(x,y,'#ffc766',4,67,'glint',dir,4.75,-78,1.65,.28);break
  }
}
