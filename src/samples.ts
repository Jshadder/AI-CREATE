// Mono 24 kHz PCM. Units are samples, end points are exclusive.
export const samples={
  whip:[0,4968],
  blow:[4968,21504],
  rasp:[21504,29544],
  mail:[29544,44160],
  bronze:[44160,62280],
  clash:[62280,70680],
  glaze:[70680,73848],
  vase:[73848,91512],
  glass:[91512,108552],
  cut:[108552,112872],
  book:[112872,118200],
  tap:[118200,120432],
  reply:[120432,122352],
  deck:[122352,128808],
  boot:[128808,134976],
  grate:[134976,142824],
  scuff:[142824,148320],
  belt:[148320,154392],
  splash:[154392,177120],
  deep:[177120,196392],
  bubbles:[196392,222552],
  drop:[222552,224520]
} as const
export type Take=keyof typeof samples
