// Generate the printed reference from the same data as the room inspector.
import {writeFileSync,mkdirSync} from 'node:fs'
import {rooms,world} from '../src/world.ts'
import {entry,npcNames,bosses,bossReward,zones} from '../src/catalog.ts'
import {memories} from '../src/story.ts'
import type {Zone,NPC} from '../src/model.ts'
import {W,H} from '../src/math.ts'
const report=[
  '# 沉钟夜曲　全城房间索引',
  '',
  '**含剧透。** 本表由关卡数据生成。横纵坐标从左上角 0,0 起算，宽高是房间在地图中占的格数。出口旁的数字表示从房间顶端起算的第几层，或从左起的第几段。升降笼、楼梯与渡船单独标出。',
  '',
  '有些出口需要能力、开关或从另一端开门。表中列出连通关系，具体开启方式见 [航路簿](ROUTES.md)。宝藏栏只统计独立宝箱与拾取物。首领奖励另列。',
  ''
]
const rows=(Object.keys(zones) as Zone[]).map(zone=>({zone,set:rooms.filter(r=>r.zone===zone)}))
report.push('|区域|房间|格数|灯台|独立宝藏|','|---|---:|---:|---:|---:|')
for(const a of rows){
 const objects=a.set.flatMap(r=>r.objects)
 report.push('|'+[zones[a.zone].name,a.set.length,a.set.reduce((n,r)=>n+r.w*r.h/(W*H),0),objects.filter(o=>o.kind==='rest').length,objects.filter(o=>o.reward).length].join('|')+'|')
}
for(const {zone,set} of rows){
  report.push('','## '+zones[zone].name,'','|房间|左上角 · 宽高|相连地点|人物、灯与首领|宝藏和纸页|','|---|---|---|---|---|')
  for(const r of set){
    const label=(x:number,y:number)=>{
      if(r.h>H)return '第'+(1+Math.floor((y-1)/H))+'层'
      if(r.w>W)return '第'+(1+Math.min(r.w/W-1,Math.floor(x/W)))+'段'
      return ''
    }
    const paths=r.exits.map(e=>{
      const gate=r.objects.find(o=>o.kind==='lift'&&o.to===e.to)
      const type=({left:'西',right:'东',up:'上',down:'下',link:'往'})[e.side]
      return label(e.x,e.y)+(gate?gate.style==='stairs'?'楼梯':'升降笼':type)+' → '+world[e.to].name
    })
    const people:string[]=[],loot:string[]=[]
    if(r.boss){
      const reward=bossReward[r.boss]
      people.push('**'+bosses[r.boss].name+'**'+(reward?'（'+entry(reward).name+'）':''))
    }
    for(const o of r.objects){
      if(o.kind==='portal'&&o.to)paths.push((o.style==='boat'?'渡船':'敲钟')+' → '+world[o.to].name)
      if(o.kind==='rest')people.push('传送灯台')
      if(o.kind==='save')people.push('休息处')
      if(o.kind==='npc')people.push(npcNames[o.value as NPC])
      if(o.kind==='drill')people.push(o.style==='return'?'格返练习':'合鸣练习')
      if(o.reward)loot.push(entry(o.reward).name+((o.amount||0)>1?' × '+o.amount:''))
      if(o.kind==='memory')loot.push('《'+memories[o.value!][0]+'》')
      if(o.kind==='envelope')loot.push(o.style==='reply'?'回信':'请柬')
    }
    report.push('|'+[r.name,r.gridX+','+r.gridY+' · '+r.w/W+'×'+r.h/H,paths.join('<br>'),people.join('<br>')||'—',loot.join('、')||'—'].join('|')+'|')
  }
}
mkdirSync('docs',{recursive:true})
writeFileSync('docs/ROOMS.md',report.join('\n')+'\n')
console.log(rooms.length+' rooms in '+rows.length+' districts.')

