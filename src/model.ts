import type { Point, Rect } from './math.ts'
import type { ControlPrefs } from './controls.ts'

export type Zone = 'quay'|'nave'|'garden'|'foundry'|'reef'|'library'|'tower'|'deep'|'opera'|'zephyr'|'palace'|'lamplit'
export type Music = Zone|'promise'|'solitude'|'overture'|'duel'|'final'|'dawn'|'masque'|'tempest'|'kiln'|'scissors'|'doorstep'|'fourth'
export type Ability = 'drift'|'wing'|'plunge'|'thread'|'chime'|'trace'|'carp'|'wick'
export type BossKind = 'warden'|'orchid'|'anvil'|'siren'|'scribe'|'keeper'|'eclipse'|'twin'|'prima'|'alcyon'|'chilong'|'lampholder'
export type MinionKind = 'crab'|'moth'|'pike'|'wisp'|'shell'|'harpy'|'pod'|'hound'|'gunner'|'blade'|'jelly'|'eel'|'mimic'|'quill'|'gargoyle'|'sentry'|'shade'|'chorus'|'pierrot'|'reel'|'raptor'|'lancer'|'ceramic'|'lionfish'|'coil'|'dart'|'lamplighter'
export type Species = MinionKind | BossKind
export type Weapon = 'fork'|'needle'|'sabre'|'dirge'|'coral'|'glass'|'baton'|'bluefin'|'tutor'|'reed'|'snips'
export type Art = 'tide'|'petal'|'ember'|'hymn'|'mirror'|'squall'|'lampcord'|'salvo'|'stormglass'|'margins'
export type Charm = 'ash'|'thorn'|'kite'|'shellguard'|'brine'|'seal'|'net'|'clapper'|'ruby'|'eye'|'lark'|'moon'|'chart'|'familiar'|'thimble'|'cumulus'|'pearl'|'amber'
export type Gear = Weapon | Art | Charm
export type Reward = Gear | 'health' | 'soul' | 'vial' | 'coin' | 'sigil' | 'scale' | 'name' | 'verse' | 'shard' | 'ore' | 'pottery'
export type NPC = 'light'|'diver'|'ink'|'child'|'smith'|'echo'|'cat'|'queen'|'stitch'|'post'|'painter'
export type ObjectKind = 'lamp'|'cache'|'relic'|'sign'|'npc'|'rest'|'warp'|'lever'|'bell'|'star'|'lift'|'portal'|'end'|'secret'|'save'|'hint'|'spirit'|'pedestal'|'spring'|'memory'|'token'|'plate'|'breeze'|'envelope'|'glaze'|'drill'|'gong'|'friend'|'votive'|'lanternpost'
export interface ObjectDef extends Point {
  kind:ObjectKind; id:string
  value?:string
  amount?:number
  reward?:Reward
  require?:string
  note?:string
  style?:string
  hidden?:string
  to?:string
}
export interface MobDef extends Point {
  kind:Species; id:string; leash?:number; dir?:number; veteran?:boolean; drops?:Reward
}
export type HazardKind = 'spike'|'magma'|'thorn'|'saw'|'steam'|'ray'|'drops'|'pendulum'|'tide'|'gear'|'vent'
export interface Hazard extends Rect {
  kind:HazardKind
  phase:number
  period:number
  dx:number
  dy:number
}
export interface Surface extends Rect {
  id:string
  kind:'floor'|'ledge'|'stone'|'glass'|'seal'|'wall'|'veil'|'gear'|'bridge'|'drop'|'cloud'|'lift'|'crumb'|'water'|'door'
  key?:string
  tip?:string
  breakable?:'plunge'|'blade'|'chime'|'ram'
  oneWay:boolean
  dx:number
  dy:number
  period:number
  phase:number
  style?:string
}
export interface Platform extends Surface {
  active:boolean
  startX:number; startY:number
  carryX:number; carryY:number
  pressed:number
  switchedAt?:number
  rupture?:{x:number,y:number,away:number}
}
export interface Exit {
  x:number; y:number
  side:'left'|'right'|'up'|'down'|'link'
  to:string; targetX:number; targetY:number
  key?:string; hint?:string
  color?:string; secret?:boolean; hidden?:string
}
export interface Pool extends Rect {
  dx:number; dy:number; period:number; phase:number
  active?:string
}
export interface Room {
  id:string; name:string; zone:Zone; gridX:number; gridY:number
  w:number; h:number
  surfaces:Surface[]
  spawns:MobDef[]
  hazards:Hazard[]
  pools?:Pool[]
  objects:ObjectDef[]
  exits:Exit[]
  boss?:BossKind; scheme?:string; vista?:string; dark?:number; tune?:Music; flavor?:string
}
export interface Attack {
  weapon?:Weapon
  skill?:Weapon
  nourished?:boolean
  kind:'cut'|'rise'|'finish'|'dive'|'upper'|'low'|'fall'|'counter'
  t:number
  duration:number
  serial:number
  accent:boolean
  hits:Set<string>
  fired:boolean
  dir:number
  ground:boolean
}
export interface Body extends Point {
  vx:number; vy:number; w:number; h:number
  face:number; grounded:boolean; floor:Platform|null
}
export interface Hero extends Body {
  hp:number; mp:number; vials:number
  pose:string; age:number; run:number; air:number; land:number; tilt:number
  jumpGrace:number; jumpBuffer:number; cutJump:boolean; wings:number
  dashBuffer:number; dashCooldown:number; dash:number; dashAir:boolean; dashFace:number; wasVeil:boolean
  parryBuffer:number; hookBuffer:number; drinkBuffer:number
  parry:number; parryCD:number; counter:number; dodge:number
  spell:number; spellCD:number; spellBuffer:number
  formBuffer:number; formCD:number; formSource?:Weapon; spellSource?:Art
  drink:number; drinkCD:number; healed:boolean
  hurt:number; inv:number; knock:number
  spellIntent:number; swingIntent:number; swingGround:boolean; guardIntent:number; formIntent:number
  swing: Attack|null; swingCount:number; chain:number; chainTime:number; swingBuffer:number; onBeat:boolean; lastHit:number
  dropThrough:number; crouch:boolean; foot:number; dive:number
  hook:null|{x:number,y:number,id:string,t:number}; lastHook:string; hookCD:number
  attackCD:number; regen:number; idle:number; respawn:number; turning:number
  groundSafe:{x:number,y:number}; streak:number; noteTime:number; echo:number; echoCD:number
  aimY:number; idleLook:number
  swim:boolean; rush:number; rushCD:number; breach:number; swimAngle:number; swimAge:number; rammed:Set<string>
}
export interface Mob extends Body {
  effigy?:boolean
  id:string; spawn:MobDef; kind:Species; boss:boolean
  hp:number; maxHP:number; pow:number; resist:number
  state:string; time:number; cycle:number; age:number; act:number; phase:number; next:number
  anim:string; stride:number; flash:number; stun:number; freeze:number; push:number; cooldown:number; contact:number; blink:number
  home:Point; aim:Point; origin:Point; tx:number; ty:number; num:number; fired:number; seen:boolean
  dead:boolean; dying:number; armor:number; glow:number; safe:number
  stunnedBy?:'parry'|'balance'
  lastParry:number; hitCount:number; stagger:number; curse:number; poison:number; dot:number
}
export interface Technique {kind:Species;move:number;phase:number;cycle:number}
export interface Shot extends Point {
  catchBack?:boolean
  prey?:string
  origin?:Technique
  id:string; owner:string; kind:string; fromHero:boolean; direct:boolean
  vx:number; vy:number; gravity:number; radius:number; life:number; age:number
  dmg:number; pierce:number; spin:number; t:number; homing:number; wave:number; color:string; trail:number
  hit:Set<string>; parryable:boolean; delay:number; aim?:Point; reflected?:string; volley?:boolean
}
export interface ZoneHit extends Rect {
  origin?:Technique
  owner:string; kind:string; life:number; delay:number; dmg:number; age:number
  line?: {x2:number,y2:number,width:number}
  color:string; dir:number; parryable:boolean; triggered:boolean; player:boolean
}
export interface ItemDrop extends Point {
  kind:'coin'|'hp'|'mp'; vx:number; vy:number; age:number; value:number; floor:number
}
export type Difficulty = 'story'|'normal'|'abyss'
export type Flags = Record<string,boolean>
export interface Save {
  version:1; slot:number; mode:Difficulty; plus:number; seed:number; date:number
  seconds:number; level:number; xp:number; coins:number; ore:number
  health:number; soul:number; vials:number; shards:number; scales:number; names:number; verses:number; sigils:number
  duets:number; deaths:number; kills:number; parries:number; bestChain:number
  current:string; start:Point; rest:string; restPoint:Point; savedHP:number; savedMP:number; savedVials:number
  flags:Flags; known:Flags; seen:Flags; map:Flags; hidden:Flags
  tracking:string; bearing:string; pins:Record<string,number>; bestiary:Record<string,number>
  weapon:Weapon; art:Art; reserve:Gear[]; charms:Charm[]; rank:Record<string,number>
  records:string[]; messages:Record<string,number>; inventory:Gear[]
  defeatTimes:Record<string,number>; endings:string[]; events:string[]
}
export interface Settings extends ControlPrefs {
  vol:number; music:number; fx:number; ambience:number; shake:number; flash:number;
  quality:'auto'|'high'|'smooth'
  scale:'fit'|'pixel'|'fill'; auto:boolean; aim:boolean; particles:number; hint:boolean
  minimap:boolean; soundings:boolean; damage:boolean; bar:boolean; fps:boolean; pauseBlur:boolean
  slow:number; texts:number; brightness:number; guide:boolean; light:boolean
}
export type FxKind='seal'|'half'|'scrap'|'dust'|'star'|'droplet'|'flash'|'streak'|'smoke'|'glint'|'flake'|'ember'|'line'|'ring'|'circle'|'chip'|'ceramic'|'splinter'|'note'|'petal'|'feather'|'wave'|'ray'|'glyph'|'shard'|'bubble'|'crack'|'slice'|'swipe'
export interface Particle extends Point {
  kind:FxKind; vx:number;vy:number;g:number; drag:number; age:number; life:number
  size:number; color:string; angle:number; spin:number; variant:number; under:boolean
}
export interface Pop extends Point {text:string; color:string; size:number; age:number; life:number; vx:number; vy:number; icon?:string}
export interface Remains extends Point {
  kind:Species;age:number;life:number;direction:number;scale:number;seed:number
  floor:number;dx:number;fly:boolean;dropTime:number;burnTime:number
}
export interface Afterimage extends Point {cel:number;face:number;life:number;age:number;color:string}
export interface Dialogue { who:string; text:string; face?:string; side?:number }
export interface Line extends Dialogue {on?:string; art?:string; bell?:'one'|'two'|'three'|'watch'}
export interface Msg { title:string; desc?:string; icon?:string; age:number; life:number; tone?:string }
export interface AudioEvent { name:string; x?:number; intensity?:number; pitch?:number; vol?:number; pan?:number }
export interface HeroCue { key:string; sec:number }
export type Command = { type:'dialogue', lines:Line[], then?:string } | {type:'save'|'death'|'shop'|'pause'|'map'|'travel'|'final'|'codex'|'retry'|'open'|'secret'|'brief'|'score'|'reeds',key?:string} | {type:'get',key:string,then?:string} | {type:'boss',key:BossKind} | {type:'scene',key:string}

