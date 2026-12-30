const capacity=120
const refreshMs=250

/** Keep a deadline on the display clock so a late vsync does not shift
 * every subsequent frame. Never queue catch-up draws after a stall. */
export class FramePacer {
  private next=0
  private rate=0
  due(stamp:number,previous:number,rate:30|60){
    const step=1000/rate
    if(!previous||stamp<previous||this.rate!==rate||stamp>=this.next+step){
      this.next=stamp
      this.rate=rate
    }
    // Allow timestamp quantisation and 59.94 Hz panels.
    if(stamp+.8<this.next)return false
    this.next+=step
    return true
  }
}

/** The last 120 completed animation-frame intervals, in real milliseconds.
 * The simulation clamps its delta separately. Keep long stalls intact here. */
export class FrameWindow{
  private times=new Float64Array(capacity)
  private sorted=new Float64Array(capacity)
  private previous=-1
  private next=0
  count=0
  fps=0
  p95=0
  worst=0
  slow=0

  reset(){
    this.previous=-1
    this.count=this.next=this.fps=this.p95=this.worst=this.slow=0
  }

  sample(stamp:number,playing=true){
    if(!playing||!Number.isFinite(stamp)||stamp<0){
      this.reset()
      return false
    }
    if(stamp<this.previous)this.reset()
    const before=this.previous
    this.previous=stamp
    if(before<0||stamp===before)return false
    this.times[this.next]=stamp-before
    this.next=(this.next+1)%capacity
    if(this.count<capacity)this.count++
    return true
  }

  // Sort reusable storage only when the figures on the paper need fresh ink.
  // FPS is frames per elapsed second. The percentile uses nearest rank.
  measure(budget=18){
    const n=this.count
    if(!n)return
    let elapsed=0,slow=0
    for(let i=0;i<n;i++){
      const ms=this.times[i]
      elapsed+=ms
      if(ms>budget)slow++
      this.sorted[i]=ms
    }
    if(n<capacity)this.sorted.fill(Infinity,n)
    this.sorted.sort()
    this.fps=n*1000/elapsed
    this.slow=slow
    this.p95=this.sorted[Math.ceil(n*.95)-1]
    this.worst=this.sorted[n-1]
  }
}

export function frameWatch(query:URLSearchParams){
  if(!query.has('fps'))return
  const host=document.createElement('div')
  host.hidden=true
  host.setAttribute('role','group')
  host.setAttribute('aria-label','Frame timing over the latest '+capacity+' frames. F3 toggles the display.')
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>
    :host {
      all:initial;display:block;position:fixed;pointer-events:none;user-select:none;z-index:3;
      top:max(16px,env(safe-area-inset-top));left:max(18px,env(safe-area-inset-left));
      color:#fff4d1;background:linear-gradient(118deg,#153e49f2,#225657ed);
      border:1px solid #f3c16a;border-radius:14px 10px 15px 10px;
      box-shadow:0 0 0 1.5px #51372d,0 3px 9px #08233559;
      font:600 12px/1.25 "Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums;
      width:152px;padding:6px 10px;contain:layout paint
    }
    :host([hidden]){display:none}
    section{display:grid;grid-template-columns:42% 1fr;align-items:center;gap:3px 0}
    strong{grid-row:span 2;display:grid;justify-items:center;font:inherit;line-height:1.1}
    b{font-size:21px;letter-spacing:-.035em;font-weight:700}
    small{font-size:10px;letter-spacing:.14em;color:#ffdb84}
    div{display:flex;justify-content:space-between;white-space:nowrap;align-items:baseline}
    span{color:#ffdb84}
    footer{border-top:1px solid #ffdf8f65;margin-top:4px;padding-top:3px}
    i{font-style:normal}
    @media(max-width:980px){
      :host{width:123px;left:max(9px,env(safe-area-inset-left));top:max(9px,env(safe-area-inset-top));
        padding:5px 7px;font-size:11px;line-height:1.18}
      section{grid-template-columns:42% 1fr;gap:1px 0}
      footer{padding-top:2px;margin-top:3px}
      b{font-size:17px}small{font-size:9px}
    }
  </style>
  <section>
    <strong><b></b><small>FPS</small></strong>
    <div><span>p95</span><i></i></div>
    <div><span>Max</span><i></i></div>
  </section>
  <footer><div><span></span><i></i></div></footer>`
  const fps=root.querySelector('b')!
  const threshold=root.querySelector('footer span')!
  const [tail,worst,slow]=root.querySelectorAll('i')
  document.body.append(host)
  const times=new FrameWindow()
  let enabled=true,active=false,last=0
  function pause(){
    if(!active)return
    active=false
    host.hidden=true
    times.reset()
  }
  function toggle(e:KeyboardEvent){
    if(e.code!=='F3'||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
    e.preventDefault()
    if(e.repeat)return
    enabled=!enabled
    pause()
  }
  // The tab can suspend RAF entirely, with no hidden tick to end the sample.
  document.addEventListener('visibilitychange',pause)
  window.addEventListener('keydown',toggle)
  function tick(stamp:number,playing:boolean,rate:30|60){
    if(!enabled||!playing||document.hidden){pause();return}
    if(!active){active=true;last=stamp}
    if(!times.sample(stamp)||stamp-last<refreshMs)return
    last=stamp
    const budget=rate===30?35:18
    threshold.textContent='>'+budget+' ms'
    times.measure(budget)
    fps.textContent=times.fps.toFixed(1)
    tail.textContent=times.p95.toFixed(1)+' ms'
    worst.textContent=times.worst.toFixed(1)+' ms'
    slow.textContent=times.slow+'/'+times.count+' frames'
    if(host.hidden)host.hidden=false
  }
  function dispose(){
    window.removeEventListener('keydown',toggle)
    document.removeEventListener('visibilitychange',pause)
    host.remove()
  }
  return {tick,dispose}
}
