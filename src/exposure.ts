export type Cadence='smooth'|'ones'|'twos'

/** Sample the pose from absolute source time, before wrapping a clip.
 * Keep the playhead continuous so seeks and skipped frames need no history. */
export function exposureTime(seconds:number,cadence:Cadence='smooth'):number{
  if(!Number.isFinite(seconds)||seconds<=0)return 0
  if(cadence==='smooth')return seconds
  // Adding display intervals can land just short of an exact boundary.
  // Allow accumulated drift, capped below half a microsecond.
  const tolerance=Math.min(1e-5,(1+seconds)*1e-9)
  const frame=Math.floor(seconds*24+tolerance)
  if(frame>Number.MAX_SAFE_INTEGER)return seconds
  return (cadence==='twos'?frame-frame%2:frame)/24
}

type PlayCadence=Exclude<Cadence,'twos'>
type PerformanceClock={
  (seconds:number,dt:number,reduced?:boolean):Readonly<{time:number,dt:number}>
  readonly cadence:PlayCadence
  set(cadence:PlayCadence):void
}

/** Live performances share one exposure, separate from the simulation clock.
 * Read the returned fields this tick only. A seek samples the new pose
 * directly, without trying to integrate a saved game's worth of time. */
export function performanceClock(cadence?:string|null):PerformanceClock{
  const frame={time:0,dt:0}
  let previous=0
  function draw(seconds:number,dt:number,reduced=false){
    const now=exposureTime(seconds)
    const delta=Number.isFinite(dt)&&dt>0?dt:0
    // Coarser exposure is opt-in for comparing reference poses only.
    const sample=reduced||draw.cadence==='smooth'?now:exposureTime(now,'ones')
    const seek=Math.abs(now-previous-delta)>1e-6
    // Changing timing while paused must not advance the live pose.
    const next=seek?sample:delta?Math.max(frame.time,sample):frame.time
    frame.dt=seek?0:next===now&&frame.time===previous?delta:next-frame.time
    frame.time=next
    previous=now
    return frame
  }
  draw.cadence=(cadence==='ones'?'ones':'smooth') as PlayCadence
  draw.set=(value:PlayCadence)=>{draw.cadence=value}
  return draw
}
