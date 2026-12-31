import {oldGlass} from './fourthpaint.ts'
import {frenchDoor,walkway,secondFigure,diadem} from './keypaint.ts'
import {writing} from './lamppaint.ts'
import {lanternLens} from './sending.ts'
import {passage,doorPan} from './passage.ts'
import {mirrorOfReeds} from './reflection.ts'
import {meetingPoint} from './reedpaint.ts'
import {sluicePartner,sluiceGleam} from './sluicepaint.ts'
import {paintPartner,paintPilot} from './partnerpaint.ts'
import {renewal} from './renewal.ts'
import {beatCue} from './schoolpaint.ts'
import {pools,paintFish} from './glazepaint.ts'
import {hpMax} from './catalog.ts'
import type { Ctx } from './draw.ts'
import type { Game } from './game.ts'
import { W,H,TAU,sat,smooth,lerp } from './math.ts'
import { warmRoom,backdropLayer,weather,structure,doors,liveSurfaces,hazards,objects,nearLayer } from './scenery.ts'
import {paintArts} from './fieldpaint.ts'
import { loopedShadow } from './loompaint.ts'
import { avatar,enemies } from './actors.ts'
import { castArea,particles } from './battlepaint.ts'
import { R,TEXELS,rect,radial,gradient,glow,ring } from './draw.ts'

export function paintLevel(c:Ctx,g:Game,density=g.settings.light?1:TEXELS,foreground?:Ctx,player?:(c:Ctx,t:number)=>void){
  if(c.canvas.width!==W*density||c.canvas.height!==H*density){
    c.canvas.width=W*density;c.canvas.height=H*density
  }
  const r=g.room,a=warmRoom(r), t=g.animTime,p=g.p
  const cam=g.camera,bump=cam.shock
  const sweep=doorPan(g)
  const cx=R((cam.x+sweep+bump*Math.sin(247*t))*density)/density
  const cy=R((cam.y+bump*Math.cos(195*t)+cam.landing)*density)/density
  c.save()
  c.setTransform(density,0,0,density,0,0)
  c.imageSmoothingEnabled=false
  const lens=g.lamps.sending&&lanternLens(g,cx)
  if(lens){c.translate(lens.x,lens.y);c.scale(lens.scale,lens.scale)}
  // Fixed-view chambers are flattened once. The camera can still kick,
  // and emitters, moving surfaces and attacks stay live.
  const fixed=r.w===W&&r.h===H
  if(foreground&&fixed){
    const backdrop=c
    c=foreground
    const ink=c.canvas.width/W
    c.save();c.setTransform(ink,0,0,ink,0,0)
    c.imageSmoothingEnabled=ink!==TEXELS
    backdropLayer(c,r,g,t,cx,cy,a,backdrop)
    backdrop.restore()
  }else backdropLayer(c,r,g,t,cx,cy,fixed?a:undefined)
  weather(c,r,g,t,cx,cy)
  c.save()
  c.translate(-cx,-cy)
  structure(c,r,a,t,cx,cy,g.settings.light,fixed)
  if(r.id==='mirror'&&(!g.fight||g.boss?.kind==='twin'))mirrorOfReeds(c,g)
  doors(c,g,t,cx,cy)
  pools(c,g,t,cx,cy)
  if(a.ground)c.drawImage(a.ground,0,0,r.w,r.h)
  liveSurfaces(c,g,t,cx,cy)
  hazards(c,g,t,cx,cy)
  if(r.tune==='doorstep')frenchDoor(c,g,t)
  objects(c,g,t,cx,cy)
  // On limited devices the architecture can use fewer pixels without
  // throwing away any samples in the player, enemies or precision cues.
  if(foreground&&c!==foreground){
    c.restore();c.restore()
    c=foreground
    const ink=c.canvas.width/W
    c.save();c.setTransform(ink,0,0,ink,0,0)
    c.imageSmoothingEnabled=ink!==TEXELS
    if(lens){c.translate(lens.x,lens.y);c.scale(lens.scale,lens.scale)}
    c.save();c.translate(-cx,-cy)
  }
  if(g.duo)walkway(c,g,g.duo,t)
  particles(c,g,true)
  castArea(c,g,t,true)
  if(r.id==='tideglass')sluicePartner(c,g,t)
  if(r.id==='breakwater'&&g.s.flags.safeHarbor)meetingPoint(c,g,t,cx)
  if(g.duo)secondFigure(c,g,g.duo,t)
  if(r.id==='mirrorhall')oldGlass(c,g,t)
  paintPartner(c,g,t)
  paintPilot(c,g)
  enemies(c,g,t,cx,cy)
  loopedShadow(c,g,t,cx,cy)
  if(g.works.length||g.notices.length)paintArts(c,g)
  renewal(c,g,true)
  if(sweep){c.save();c.translate(R(sweep*1.87*density)/density,0)}
  if(player)player(c,t)
  else if(p.swim)paintFish(c,g,t)
  else avatar(c,g,t)
  if(sweep)c.restore()
  if(g.lamps.sending)writing(c,g,g.lamps.sending.stand,t)
  renewal(c,g,false)
  castArea(c,g,t,false)
  particles(c,g,false)
  if(g.duo)diadem(c,g,g.duo,t)
  if(g.lockScore)sluiceGleam(c,g,t)
  if(g.rhythmEnd>g.time)beatCue(c,g,t)
  c.restore()
  nearLayer(c,g,t,cx,cy)
  weather(c,r,g,t,cx,cy,true)
  if(g.red>0||p.hp>0&&p.hp<hpMax(g.s)*.23){
    const a=Math.max((.1+.064*Math.sin(t*5)),g.red*1.49)
    c.globalAlpha=a
    rect(c,0,0,W,H,radial(c,W/2,H/2,253,'#b9001200','#c1192f00','#b9071bbe','#f02536ff'))
    c.globalAlpha=1
  }
  if(g.slow>0){
    c.globalAlpha=sat(g.slow*7)
    rect(c,0,0,W,H,radial(c,p.x-cx,p.y-cy-18,281,'#9fecff00','#93daf60c','#d2a7ff74'))
    c.globalAlpha=1
  }
  if(g.screen.t>0){
    c.globalAlpha=sat(g.screen.t/g.screen.duration)*g.screen.alpha
    rect(c,0,0,W,H,g.screen.color)
    c.globalAlpha=1
  }
  if(g.dead>0) {
    c.globalAlpha=sat(1-g.dead*.78)
    rect(c,0,0,W,H,radial(c,p.x-cx,p.y-cy-21,212,'#47071f1c','#1c0a28a2','#060617'))
    c.globalAlpha=1
  }
  if(g.travel)passage(c,g,g.travel)
  c.restore()
  return {cx,cy}
}

