// The game keeps the movement, combat and type atlases resident. Large
// single-use paintings are different: an inn at the other end of the
// map needn't compete with a boss for a texture upload on the first frame.
export type Panel={width:number;height:number}
export class Gallery<T extends Panel>{
  private shown=new Map<string,T>()
  private queued=new Map<string,boolean>()
  private failed=new Set<string>()
  private busy=new Set<string>()
  private px=0
  decoded=0
  private readonly read:(id:string)=>Promise<T>
  private readonly report:(id:string)=>void
  readonly budget:number
  readonly parallel:number
  constructor(read:(id:string)=>Promise<T>,budget=12_000_000,parallel=2,report:(id:string)=>void=()=>{}){
    this.read=read;this.budget=budget;this.parallel=parallel;this.report=report
  }
  get info(){return {live:this.shown.size,pixels:this.px,loading:this.busy.size,
    queue:this.queued.size,misses:this.failed.size,decoded:this.decoded}}
  peek(id:string){return this.shown.get(id)}
  complete?:(id:string)=>void
  get(id:string){
    const pic=this.shown.get(id)
    if(pic){
      // An active room stays resident even while a list scrolls behind it.
      if(this.last!==id){
        this.shown.delete(id)
        this.shown.set(id,pic)
        this.last=id
      }
      return pic
    }
    this.request(id,true)
  }
  private last=''
  request(id:string,now=false){
    if(!id||this.shown.has(id)||this.failed.has(id)||this.busy.has(id))return
    if(now)this.queued.delete(id)
    if(!this.queued.has(id))this.queued.set(id,now)
    // Rapidly scrolling through a room index must not hold a field picture
    // behind dozens of obsolete pages. Normal rooms have at most six exits.
    if(this.queued.size>10){
      let drop=this.queued.keys().next().value!
      for(const [k,current] of this.queued)if(!current){drop=k;break}
      this.queued.delete(drop)
    }
    this.work()
  }
  private work(){
    while(this.busy.size<this.parallel&&this.queued.size){
      let key=this.queued.keys().next().value!
      for(const [id,now] of this.queued)if(now)key=id
      this.queued.delete(key);this.busy.add(key)
      void this.open(key)
    }
  }
  private async open(id:string){
    try{
      const pic=await this.read(id)
      const pixels=pic.width*pic.height
      if(!Number.isFinite(pixels)||pixels<=0)throw Error('image')
      while(this.shown.size&&this.px+pixels>this.budget){
        const [k,old]=this.shown.entries().next().value!
        this.px-=old.width*old.height
        // A mural may still have a reference to the old source. Releasing
        // the last reference is safe. Closing a live bitmap here isn't.
        this.shown.delete(k)
        if(this.last===k)this.last=''
      }
      this.last=id;this.shown.set(id,pic);this.px+=pixels;this.decoded++
    }catch{
      this.failed.add(id);this.report(id)
    }finally{
      this.busy.delete(id);this.work()
      this.complete?.(id)
    }
  }
}
