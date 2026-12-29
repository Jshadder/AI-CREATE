// Decode bounded stereo frames from the shipped masters only. All track
// parsing is done before this module is called. No file I/O, network or heap.
#define MINIMP3_ONLY_MP3
#define MINIMP3_FLOAT_OUTPUT
#define MINIMP3_NO_SIMD
#define MINIMP3_IMPLEMENTATION
#include "minimp3.h"
static mp3dec_t player;
static mp3d_sample_t pcm[2304];
static uint8_t reservoir[1024];
unsigned begin(void) {
  __builtin_memset(&player,0,sizeof player);
  mp3dec_init(&player);
  return (unsigned)reservoir;
}
unsigned frame(int size) {
  if (size<96 || size>960) return 0;
  mp3dec_frame_info_t info;
  if(mp3dec_decode_frame(&player,reservoir,size,pcm,&info)!=1152) return 0;
  if(info.hz!=48000 || info.channels!=2 || info.frame_bytes!=size) return 0;
  return (unsigned)pcm;
}
