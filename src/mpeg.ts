// A narrow index for our own FFmpeg masters, all 48 kHz MPEG-1 Layer III,
// stereo, Xing VBR header with Lavc delay + padding. Anything different is
// handed to the browser's usual file decoder. No demuxing on the main thread.
const bitrates=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]
export const rate=48000, frameSize=1152
export function scoreIndex(bytes:Uint8Array){
  if(bytes.length<320||bytes[0]!==73||bytes[1]!==68||bytes[2]!==51||bytes[5])return
  let start=0
  for(let k=6;k<10;k++){
    if(bytes[k]>127)return
    start=start*128+bytes[k]
  }
  start+=10
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const x=start+36
  if(x+156>bytes.length||view.getUint32(x)!==0x58696e67||view.getUint32(x+4)!==15||
      view.getUint32(x+120)!==0x4c617663)return
  const count=view.getUint32(x+8)
  if(!count||count>Math.floor(bytes.length/96))return
  const lead=view.getUint16(x+141)>>4,tail=view.getUint16(x+142)&4095
  const samples=count*frameSize-lead-tail
  if(samples<1||tail<529)return
  const edge=new Uint32Array(count+1)
  for(let i=0;i<=count;i++){
    if(start+4>bytes.length||bytes[start]!==255||bytes[start+1]!==251||
      (bytes[start+2]&12)!==4||bytes[start+3]>>6===3)return
    const kb=bitrates[bytes[start+2]>>4]
    if(!kb)return
    start+=3*kb+((bytes[start+2]>>1)&1)
    if(start>bytes.length)return
    edge[i]=start
  }
  if(start!==bytes.length)return
  // Decoder priming is part of the front trim and taken off the rear trim.
  return {samples,trim:lead+529,edge,count}
}
