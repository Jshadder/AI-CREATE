// Action lengths in seconds. Both the renderer and the fixed-step player
// read these constants so the vial only empties after it reaches the lips.
export const sip={
  draw:.099,
  tip:.185,
  swallow:.269,
  lower:.342,
  end:.464
} as const
