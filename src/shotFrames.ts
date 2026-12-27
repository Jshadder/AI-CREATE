// Sprites for the sixteen missile silhouettes.
export const missiles={
  cannon:[2,1,80,80],
  bubble:[85,1,80,75],
  page:[168,1,80,70],
  bell:[251,1,80,66],
  chord:[334,1,80,61],
  anchor:[2,84,80,58],
  conch:[85,84,80,55],
  seed:[168,84,80,54],
  gem:[251,84,80,49],
  tear:[334,84,80,48],
  spool:[2,145,80,42],
  leaf:[85,145,80,39],
  knife:[168,145,80,38],
  fish:[251,145,80,37],
  hand:[334,145,80,34],
  feather:[2,190,80,30]
} as const
export type Missile=keyof typeof missiles
