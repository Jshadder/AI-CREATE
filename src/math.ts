// Simulation units are virtual pixels and seconds. Rendering never changes physics.
export const W = 480, H = 270, FLOOR = 222
export const DT = 1 / 120, TAU = 2 * Math.PI
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi))
export const sat = (n: number) => clamp(n, 0, 1)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => { x = sat(x); return x * x * (3 - 2 * x) }
export const ease = (t: number) => 1 - (1 - sat(t)) ** 3
export const approach = (a: number, b: number, d: number) => a < b ? Math.min(a + d, b) : Math.max(a - d, b)
export const mod = (x: number, n: number) => (x % n + n) % n
export const sign = (x: number) => x < 0 ? -1 : 1
export const sq = (x: number) => x*x
export const dist2 = (a: Point, b: Point) => sq(a.x-b.x)+sq(a.y-b.y)
export interface Point { x: number, y: number }
export interface Rect extends Point { w: number, h: number }
export const box = (x:number, y:number, w:number, h:number): Rect => ({x,y,w,h})
export const inside = (p: Point, r: Rect) => p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h
export const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
export const center = (a: Rect) => ({ x:a.x+a.w/2, y:a.y+a.h/2 })
export function rnd(seed: number) {
  let a = seed | 0
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
export function seed(s: string) {
  let n = 7
  for (let i=0;i<s.length;i++) n = Math.imul(31,n) + s.charCodeAt(i) | 0
  return n
}
export const pad = (n:number) => String(n | 0).padStart(2,'0')
export const timeText = (n:number) => pad(n/3600) + ':' + pad(n/60%60) + ':' + pad(n%60)
export function rgb(color: string) {
  const h = Number.parseInt(color.slice(1),16)
  return [h>>16,(h>>8)&255,h&255]
}
export function tint(c1:string,c2:string,a:number){
  const x=rgb(c1), y=rgb(c2)
  return '#'+x.map((v,i)=>Math.round(lerp(v,y[i],sat(a))).toString(16).padStart(2,'0')).join('')
}
