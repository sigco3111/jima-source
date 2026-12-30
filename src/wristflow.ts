import type {Cage,Weight} from './form.ts'
import type {Fit,Joint,Influence} from './people.ts'
import {Quaternion} from 'three'
import {smooth} from './math.ts'

/** Keep an unsupported hand inside a soft swing cone while preserving
 * forearm roll. The hand has less room to bend towards the thumb (+Z)
 * than towards the little finger. Flexion gets the widest arc. */
export function freeWrist(){
  const local=new Quaternion(),axis=new Quaternion()
  return (elbow:Quaternion,wrist:Quaternion,support:number)=>{
    if(support>=.26)return
    local.copy(elbow).invert().multiply(wrist)
    // Factor the arm-axis twist on the left. The residual swing then
    // uses the turned palm's own axes, even under a wide outward roll.
    const length=Math.hypot(local.y,local.w)
    if(length<1e-6)return
    axis.set(0,local.y/length,0,local.w/length)
    local.premultiply(axis.invert())
    const span=Math.hypot(local.x,local.z)
    if(span<.11)return
    const side=local.x<0?.406:.537
    const radius=2*Math.atan2(span,length)*Math.hypot(local.x/side,local.z/.709)/span
    if(radius<=.72)return
    const limit=.72+.28*Math.tanh((radius-.72)/.28)
    wrist.slerp(axis.invert().premultiply(elbow),(1-limit/radius)*(1-smooth(0,.26,support)))
  }
}

const roll=/^(Elbow|Upper roll|Lower roll|Radius|Carpus|Wrist) (-?1)$/
// Centred quadratic B-spline. Clamp the two ends by giving the last
// available joint the part of the kernel beyond the end of the chain.
const tap=(n:number)=>{
  const x=Math.abs(n)
  if(x>=1.5)return 0
  return x<.5?.75-x*x:.5*(1.5-x)*(1.5-x)
}

// The field hand and the visible forearm overlap. Sample the same
// quadratic kernel on both pieces, leaving a slot for the thumb saddle.
export const carpalSpan=.036
export function fieldWrist(wrist:Joint,base:Joint,roll:Joint,t:number):ReturnType<Influence>{
  const u=1.5*t/carpalSpan
  const middle=tap(u)
  if(u<=-.5)return [wrist,base,middle]
  if(u>=.5)return [base,roll,1-middle]
  return [wrist,base,middle,roll,tap(u-1)]
}

/** The four forearm frames follow axial rotation. The carpus and palm
 * then take flexion. Sample on the actual subdivided skin so changes in
 * control-ring spacing do not become ridges when the hand rolls over. */
export function wristFlow(c:Cage,f:Fit){
  const mm=.001*f.scale
  const sets:Joint[][]=[[],[]]
  const labels=['Elbow','Upper roll','Lower roll','Radius','Carpus','Wrist']
  const side:number[]=[]
  let found=0
  for(let i=0;i<c.weights.length&&found<12;i++){
    for(const [j] of c.weights[i]){
      if(side[j.slot]!==undefined)continue
      const match=roll.exec(j.name)
      const s=side[j.slot]=match?+(match[2]==='1'):-1
      if(match){
        sets[s][labels.indexOf(match[1])]=j
        found++
      }
    }
  }
  if(found!==12)return
  for(let i=0;i<c.weights.length;i++){
    const w=c.weights[i],j=w[0][0]
    const s=side[j.slot]
    if(s!==0&&s!==1)continue
    const rig=sets[s]
    const d=(c.positions[i].y-rig[5].rest.y)/mm
    if(d>199||d< -56)continue
    const twist=3.5-4*(d-13)/186
    const bend=1+d/36.4
    const carpus=tap(bend-1)
    const palm=bend<.5?1-carpus:tap(bend)
    const extent=1-carpus-palm
    const weights:Weight[]=[]
    // The elbow bisector and thumb locks keep their original shares.
    let sum=1
    for(const [b,a] of w)if(side[b.slot]!==s){sum-=a;weights.push([b,a])}
    if(palm>1e-10)weights.push([rig[5],palm*sum])
    if(carpus>1e-10)weights.push([rig[4],carpus*sum])
    if(extent>1e-10){
      for(let k=0;k<4;k++){
        const a=k===0&&twist<.5?1-tap(1-twist):k===3&&twist>2.5?1-tap(2-twist):tap(k-twist)
        if(a>1e-10)weights.push([rig[k],a*extent*sum])
      }
    }
    // Preserve the planted thumb's support on its saddle.
    const protect=smooth(12,32,c.positions[i].z/mm)*smooth(2,-21,d)
    if(protect>=1)continue
    if(protect>0){
      for(const pair of weights)pair[1]*=1-protect
      for(const [bone,a] of w){
        const target=weights.find(([id])=>id===bone)
        if(target)target[1]+=a*protect
        else weights.push([bone,a*protect])
      }
    }
    weights.sort((a,b)=>b[1]-a[1])
    if(weights.length>4){
      weights.length=4
      const total=weights.reduce((sum,p)=>sum+p[1],0)
      for(const pair of weights)pair[1]/=total
    }
    c.weights[i]=weights
  }
}
