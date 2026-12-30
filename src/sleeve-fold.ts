import type {Sleeve} from './expedition.ts'
import type {Fit,Influence} from './people.ts'
import {clamp,smooth} from './math.ts'

/** A short, full sleeve can fill both sides of a closed elbow. Grade the
 * inside at fitting time with enough room for the two folds to meet.
 * Keep the original cuff, outside roll, pattern edges and skin weights. */
export function gradePilotSleeve(pattern:Float32Array,lanes:Float32Array,base:Fit,wrist:number,cut=7){
  const k=base.scale,elbow=wrist+.469*base.arm
  const panel:number[]=[],section:number[]=[]
  // Sample the same material points at every size. Using a cut through
  // the already stretched cloth would change membership during a drag.
  for(let i=0,j=0;i<pattern.length;i+=3,j++){
    if(lanes[j]<=.3||lanes[j]>1.001)continue
    const y=pattern[i+1]-elbow,h=(pattern[i+1]-wrist)/k
    if(h<=.082||y>.18*k)continue
    panel.push(i,smooth(.3,.98,lanes[j])*smooth(.082,.106,h))
    if(lanes[j]>.999&&Math.abs(y)<.075*k&&pattern[i+2]>.013*k)section.push(i)
  }
  return (p:Float32Array,f:Fit,wristHeight:number)=>{
    let squaredRadii=0
    for(const i of section){
      const x=Math.abs(p[i])-f.chest,z=p[i+2]
      squaredRadii+=x*x+z*z
    }
    // Compare the fitted cloth radius with the available lever length.
    const ratio=Math.sqrt(squaredRadii/Math.max(section.length,1))/f.arm
    const take=cut===7?.232*smooth(.098,.136,ratio):
      .27*smooth(cut===9?.126:.105,cut===9?.147:.130,ratio)
    if(!take)return
    const hinge=wristHeight+.469*f.arm
    for(let j=0;j<panel.length;j+=2){
      const i=panel[j],x=Math.abs(p[i])-f.chest,z=p[i+2]
      // On the upper arm the fold faces outwards. Narrow it before
      // the underarm so a forward reach keeps its full circumference.
      const over=smooth(.008,.094,(p[i+1]-hinge)/k)
      const fold=smooth(-.04+.079*over,.044+.026*over,(z+(.35+.56*over)*x)/k)
      const h=(p[i+1]-hinge)/k
      const ease=take*fold*panel[j+1]*(cut===7?smooth(.132,.098,h):smooth(.157,.092,h))
      p[i]-=.87*ease*x*Math.sign(p[i])
      p[i+2]-=ease*z
    }
  }
}

/** Fold the inside of a field sleeve over a longer arc than its outside.
 * A short dart works at rest, but lets distant rows pass through each
 * other as the elbow closes. Preserve wrist rotation and the top seam.
 * Bind the inner panel to the dart that follows the elbow bisector. */
export function sleeveFold({f,s,style,rig,elbow,shoulder}:Sleeve,outer:Influence):Influence{
  const k=f.scale,arm=f.arm/k
  const end=style===7||style===8?arm-.158:arm*.696
  // Leave the turned cuff and the first gathers on the forearm. Starting
  // the inside bend down at the cuff pinched a lean running arm almost
  // flat. On broad frames preserve enough cloth to make the return fold.
  const begin=style===6?Math.min(.114,end-.234):
    style===8?Math.min(.124,end-.22):style===9?.104:.124
  return (x,y,z)=>{
    let base=outer(x,y,z);const h=y/k
    if(h<=.073||h>=end)return base
    // The pilot's grasp rotates the inside crease towards his thumb.
    const front=(z+(style===7?.43*s*x:0))/k
    const d=Math.abs(h-arm*.469)
    if(d<.119&&front<.008&&base[0]===rig.hinge&&base[1]===elbow&&base[3]===shoulder){
      const outside=.89*(1-smooth(-.04,.008,front))*(1-smooth(.064,.119,d))
      const v=Math.min(1,(Math.hypot(d,.005)-.005)/.111)
      const turn=outside*(1-(1-v)**1.84)
      const lower=h<arm*.469
      base=[rig.hinge,elbow,base[2]*(1-outside)+(lower?turn:0),
        shoulder,(base[4]??0)*(1-outside)+(lower?0:turn)]
    }
    // Return the pilot's woven side panels to their own bones before
    // the seam. The front dart still carries the cloth across the bend.
    if(style===7&&base[0]===rig.hinge&&base[1]===elbow&&base[3]===shoulder){
      const lower=h<arm*.469
      // The rear quarter stretches across the elbow as the palm turns
      // outward. Give those rows more length to settle onto the upper arm.
      const ease=lower?0:smooth(.016,.041,s*x/k)*smooth(.017,-.01,z/k)*smooth(-.046,-.026,z/k)
      const turn=.95*smooth(.021+.009*ease,.077+.028*ease,d)
      base=[rig.hinge,elbow,base[2]*(1-turn)+(lower?turn:0),
        shoulder,(base[4]??0)*(1-turn)+(lower?0:turn)]
    }
    const inside=(style===7?smooth(-.05,.04,front):smooth(-.024,.041,front))*smooth(.073,.105,h)
    if(!inside)return base
    const t=2*clamp((h-begin)/(end-begin))-1
    let u=t*(.923+t*t*(.577-.50*t*t))
    // Release the inside edge of the pilot's sleeve onto the forearm.
    // Ease the change across the width so the outer panel stays smooth.
    if(style===7){
      const release=.07+.48*smooth(.026,-.016,s*x/k)
      u-=(1+u)*release*smooth(.009,.061,arm*.469-h)
    }
    const fold=(.48+.06*(1-u*u))*(1-u*u)
    // Ease the fleece back onto each side of the hinge. Carrying the
    // biceps too far down the sleeve hollows the forearm. The shorter
    // return above the elbow keeps the fold open on short arms.
    const lower=.5*inside*(1-fold-u),upper=.5*inside*(1-fold+u)
    const release=style===9?upper*.65*smooth(.04,-.4,t)-lower*.13*smooth(0,.42,t):0
    const low=lower+release,high=upper-release
    const [a,b,w,c,r=0]=base,rest=1-inside
    if(a===rig.hinge&&b===elbow&&c===shoulder)
      return [rig.hinge,elbow,low+w*rest,shoulder,high+r*rest,rig.dart,fold*inside]
    if(b===elbow)return [rig.dart??rig.hinge,elbow,low+w*rest,shoulder,high,a,(1-w)*rest]
    if(a===elbow&&b===shoulder)
      return [rig.dart??rig.hinge,elbow,low+(1-w)*rest,shoulder,high+w*rest]
    return base
  }
}
