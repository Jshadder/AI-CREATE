// Original hardware for the logbook and title screens.
export const ornaments={
  compass:[2,1,202,206],
  waxing:[207,1,188,194],
  seal:[398,1,137,171],
  bookmark:[538,1,54,153],
  tower:[595,1,133,143],
  ruby:[731,1,138,142],
  sea:[872,1,134,142],
  quill:[1009,1,138,141],
  key:[2,210,120,131],
  shell:[125,210,138,112],
  sash:[2,344,1160,99],
  sword:[2,446,121,67],
  mercy:[126,446,744,62],
  arch:[2,516,1010,60],
  nameplate:[2,579,1058,59],
  plume:[2,641,157,51],
  cable:[162,641,980,47]
} as const
export type Ornament=keyof typeof ornaments
