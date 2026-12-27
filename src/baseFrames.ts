// Standing attacks.
export const spires={
  decree:[2,1,191,517],
  brier:[196,1,133,407],
  anvil:[332,1,150,407],
  ice:[485,1,146,407],
  geyser:[634,1,144,407],
  void:[2,521,118,407],
  storm:[123,521,124,407],
  fire:[250,521,140,407]
} as const
export type Spire=keyof typeof spires
