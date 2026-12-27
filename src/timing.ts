// Action lengths in seconds. Both the renderer and the fixed-step player
// read these constants so the vial only empties after it reaches the lips.
export const sip={
  draw:.099,
  tip:.185,
  swallow:.269,
  lower:.342,
  end:.464
} as const

// A single, interruptible pocket-watch gesture with a quiet reply.
export const listen={after:6.4,tap:1.428,end:2.75} as const

// Measured as a fraction of the action, including attack speed modifiers.
// Falling attacks are active on the press, as long as the player is in air.
export function strikeStart(kind:string) {
  if(kind==='dive'||kind==='fall')return 0
  return kind==='finish'||kind==='counter'?.19:.142
}
export const strikeEnd=.685
export const beatStart=.62
