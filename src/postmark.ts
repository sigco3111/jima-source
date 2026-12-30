const turn=2*Math.PI

// Dry fibres in the die let the underlying photograph or paper show
// through. Reuse the same cut at preview and print resolutions.
let wear:Path2D|undefined
function fibres(){
  let seed=93
  const grain=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const paper=new Path2D()
  paper.rect(-231,-101,332,202)
  for(let i=0;i<840;i++){
    const a=turn*grain(),d=i<220?93+7*grain():93*Math.sqrt(grain())
    const u=i<700?d*Math.cos(a):-228+122*grain()
    const v=i<700?d*Math.sin(a):50*grain()-25
    const s=.23+grain()**3*1.27
    paper.moveTo(u,v);paper.lineTo(u+s,v-.5*s)
    paper.lineTo(u+.4*s,v+s);paper.lineTo(u-.86*s,v+.6*s);paper.closePath()
  }
  return paper
}

// The arch is cut through to the paper. The sun (or moon) and its broken
// reflection are a second impression, in the same ink as the four bearings.
export function postmark(c:CanvasRenderingContext2D,x:number,y:number,r:number,night:boolean):void{
  const sea=night?'#214558':'#175654',light=night?'#bd7822':'#c2542e'
  const line=(d:string,width:number)=>{
    c.strokeStyle=sea;c.lineWidth=width;c.stroke(new Path2D(d))
  }
  const cut=(d:string,ink=sea)=>{
    c.fillStyle=ink;c.fill(new Path2D(d),'evenodd')
  }
  const circle=(u:number,v:number,s:number)=>{
    const p=new Path2D()
    p.arc(u,v,s,0,turn)
    return p
  }
  const star=(u:number,v:number,s:number)=>{
    c.save()
    c.translate(u,v)
    c.scale(s,s)
    cut('M0 -1.25Q.09 -.14 1 0Q.1 .13 0 1.25Q-.12 .14 -1 0Q-.12 -.13 0 -1.25Z',light)
    c.restore()
  }

  c.save()
  c.translate(x,y)
  c.scale(r/100,r/100)
  c.lineCap='round';c.setLineDash([]);c.lineDashOffset=0
  c.clip(wear??=fibres(),'evenodd')

  // Three cancellation strokes stop just short of the rim.
  for(const k of [-1,0,1]){
    c.save()
    c.translate(0,k*16)
    line('M-228 2C-209 -10 -192 -9 -170 2S-128 12 -106 -1',3.9)
    c.restore()
  }
  c.strokeStyle=sea
  c.lineWidth=4.6
  c.lineCap='butt'
  c.setLineDash([71,2.1,116,3.2,5,2,164,1,24,3,87,1.4,46,3.1,84,1.7])
  c.stroke(circle(0,0,97.45))
  c.lineCap='round'
  c.setLineDash([])
  c.lineWidth=1.9
  c.stroke(circle(0,0,83))
  for(let i=0;i<48;i++){
    c.save()
    c.rotate(i*turn/48)
    if(i%12===0)star(0,-90,5.6)
    else if(i%3===0)cut('M-4 -90L0 -93L4 -90L0 -87Z')
    else{c.fillStyle=sea;c.fill(circle(0,-90,1.52))}
    c.restore()
  }

  c.clip(circle(0,0,79.8))
  if(night){
    cut('M31 -44C17 -35 23 -10 43 -13C32 1 8 -7 8 -24Q8 -43 31 -44Z',light)
    star(38,-31,6)
    star(48,-48,3.4)
    star(-8,-33,4.6)
    star(-52,-42,3.8)
    star(19,-62,3.6)
  }else{
    c.fillStyle=light
    c.fill(circle(26,-23,16))
    c.save()
    c.translate(26,-23)
    for(let i=0;i<16;i++){
      c.rotate(turn/16)
      cut(i%2||i===4?'M-1 -19L0 -24L1 -19Z':'M-1.3 -19L0 -28L1.3 -19Z',light)
    }
    c.restore()
    cut('M-13 -41Q-7 -42 -3 -38Q1 -44 9 -44Q1 -41 -3 -34Q-7 -39 -13 -41ZM12 -56Q16 -56 19 -54Q21 -58 28 -59Q22 -56 19 -50Q17 -53 12 -56Z')
  }
  star(-5,-59,9)

  // A wind-bent pine above the eroded bridge. Leave light cuts along
  // the seaward faces and carry the striations down into the arch.
  cut(`M-80 10L-72 1L-69 -12L-61 -17L-57 -13L-55 -1L-51 -6L-47 -26L-42 -32L-41 -38L-31 -41
    L-26 -38L-19 -39L-16 -30L-9 -27L-5 -16L5 -10L7 -1L14 10L-3 10
    C-8 5 -4 -9 -18 -10Q-31 -11 -33 10Z
    M-68 1L-64 -12L-61 -14L-65 -1Z
    M-49 4L-43 -23L-40 -25L-44 -5L-39 -12L-43 0Z
    M-39 -30L-34 -37L-30 -36L-32 -32L-36 -30L-41 -17Z
    M-36 -12L-31 -28L-26 -32L-30 -19Z
    M-26 -16Q-14 -24 -7 -9L-15 -15Z
    M-21 -31L-20 -26L-13 -23L-16 -26Z
    M-5 -9L2 -4L4 3Z`)
  cut(`M-34 -38L-33 -45L-44 -43Q-54 -44 -45 -48Q-47 -51 -38 -51Q-40 -55 -32 -55
    Q-29 -58 -23 -53Q-19 -50 -29 -50L-31 -47Q-17 -51 -17 -46Q-18 -43 -27 -44L-29 -37Z
    M-35 -46L-33 -50L-40 -47Z`)
  cut(`M39 10L46 4L50 -10L56 -15L58 -24L65 -30L71 -28L74 -4L81 -13L88 10Z
    M52 -3L57 -10L54 1L47 7Z M60 -15L61 -21L66 -26L62 -10L57 2Z M66 3L69 -11L69 0Z`)
  line('M-83 14H80M-76 19H-46M-40 19H-8M-65 24H-54M-34 24H-23M52 19H72',2.3)
  cut('M-3 19L32 17L48 19L26 21ZM6 25L34 23L41 25L21 27ZM16 31L32 30L28 33L11 34Z',light)

  // The two currents meet under the reflected light.
  cut(`M-81 42C-56 50 -56 24 -34 29Q-23 32 -25 41C-31 33 -42 38 -36 44Q-29 51 -8 43
    Q-31 59 -48 49Q-59 46 -71 54Z
    M-65 45Q-59 47 -48 38Q-55 48 -65 45Z
    M-67 58C-43 42 -32 73 4 44Q34 23 53 40Q66 49 81 42L68 61L26 92L-38 88Z
    M-47 57Q-17 71 12 44C-6 65 -25 72 -47 57Z
    M-27 71Q-6 74 12 54C28 37 39 39 46 46C34 42 28 42 10 61Q-5 76 -27 71Z
    M5 74C24 67 25 42 46 52Q60 58 70 51Q58 62 39 54Q30 52 21 65Z
    M25 69Q32 54 50 62Q36 61 25 69Z`)
  line('M-79 34Q-65 37 -59 31M-23 32Q-12 40 0 32M-18 26L0 26M45 27Q59 24 71 31M47 32Q64 42 79 34',2.4)
  c.restore()
}
