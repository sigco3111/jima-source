import type {Fit} from './people.ts'
import {clamp,smooth} from './math.ts'

type Landmarks={shoulder:number,socket:number,wrist:number,knee:number,ankle:number,tailored:boolean}
const {abs,sqrt}=Math
// Finite support keeps a neighbouring joint or cuff exactly still.
const lobe=(start:number,peak:number,end:number,t:number)=>smooth(start,peak,t)*smooth(end,peak,t)

// The pilot's final arm fit replaces much of the radial component with
// a measured ellipse. Use the same envelopes when grading that ellipse.
export const upperProfile=(u:number,front:number)=>lobe(.125,.312+.027*front,.52,u)
export const lowerProfile=(u:number,outer:number)=>lobe(.54,.704-.03*outer,.94,u)

/** Sample the rest pattern once. Each list stores only the affected
 * vertex indices and XYZ offsets, in the same order as the shoulder
 * corrections. The sleeve and trouser shell have room for ease already. */
export function regionalFields(f:Fit,{shoulder,socket,wrist,knee,ankle,tailored}:Landmarks){
  const waist:number[]=[],upperArm:number[]=[],forearm:number[]=[]
  const deltoid:number[]=[],thigh:number[]=[],calf:number[]=[]
  const mm=.001*f.scale,axis=socket/mm,leg=f.leg/mm
  const sleeve=tailored?.78:1,trouser=tailored?.86:1
  const broad=f.name==='Isao'
  // Natural waist loop in form.ts, including the pilot's raised crest.
  const mid=(f.head-f.hip)/mm-269,level=.62*mid+.38*79
  const belt=level+(broad?19.7*smooth(276,139,level):0)
  function sample(i:number,x:number,y:number,z:number,arm:number){
    if(arm>1.01||y<=ankle||y>=f.head)return
    const sign=x<0?-1:1,h=abs(x)/mm,d=z/mm
    // Float skin weights on a fully bound hand can sum just below one.
    const w=arm>.99999?1:clamp(arm)
    if(w>0&&y>wrist){
      const u=(shoulder-y)/(shoulder-wrist)
      const a=h-axis,b=d+5*lobe(.35,.531,.72,u)
      const r=sqrt(a*a+.78*b*b+144)
      const outer=a/r,front=b/r
      // The deltoid wraps over the socket and ends lower on the
      // outside. Leave the inner walls of the armpit separated.
      if(u<.25){
        const side=smooth(-34,24,a)
        const cap=mm*sleeve*w*side*lobe(-.14,.04+.045*side,.25,u)
        if(cap)deltoid.push(i,sign*9*cap*side,4.5*cap*smooth(.13,-.06,u),7*cap*front)
      }
      if(u>.125&&u<.52){
        const bulk=mm*sleeve*w*upperProfile(u,front)
        const inside=.24+.76*smooth(-39,-6,a)
        upperArm.push(i,sign*8.8*bulk*outer*inside,0,8.9*bulk*front)
      }
      if(u>.54&&u<.94){
        const roll=mm*sleeve*w*lowerProfile(u,outer)
        forearm.push(i,sign*7.4*roll*outer,0,6.8*roll*front)
      }
    }
    if(w===1)return
    const body=mm*(1-w)
    if(y>f.hip){
      const t=(y-f.hip)/mm
      const size=body*lobe(belt-147,belt,belt+136,t)
      if(!size)return
      // Take in the flanks more than the abdomen. Limit the offset on
      // loose cloth so the outer folds stay close to the inner shell.
      const depth=d-(broad?15:18)
      const scale=size*(tailored?.78:1)/sqrt(h*h+1.55*depth*depth+625)
      waist.push(i,sign*17*scale*h,0,11*scale*depth)
    }else if(y>knee){
      const t=(f.hip-y)/(f.hip-knee)
      if(t<=.115||t>=.97)return
      const a=h-leg+7,b=d-9*smooth(.2,.85,t)
      const r=sqrt(a*a+.8*b*b+441)
      // The medial head finishes lower. Preserve space across the
      // inseam, especially where the two thighs share a pelvic loop.
      const bulk=body*trouser*lobe(.115,.459-.058*a/r,.97,t)/r
      thigh.push(i,sign*15*bulk*a*smooth(16,65,h),0,13.5*bulk*b)
    }else{
      const t=(knee-y)/(knee-ankle)
      if(t<=.036||t>=.81)return
      const a=h-leg+7,b=d+14*lobe(0,.36,.88,t)
      const r=sqrt(a*a+.84*b*b+256)
      // Roll the two calf heads behind a shallower shin ridge.
      const swell=body*trouser*lobe(.036,.34-.047*a/r,.81,t)/r
      calf.push(i,sign*9*swell*a,0,(b<0?10:4)*swell*b)
    }
  }
  return {sample,waist,deltoid,upperArm,forearm,thigh,calf}
}
