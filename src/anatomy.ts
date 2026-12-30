import {estuaryFrame} from './estuaryframe.ts'
import {thorax} from './thorax.ts'
import {legPlanes} from './legplanes.ts'
import {armPlanes} from './armplanes.ts'
import type {Cage} from './form.ts'
import type {Fit} from './people.ts'
import {smooth} from './math.ts'

const {abs,exp,sin}=Math
const g=(x:number)=>exp(-x*x)
const spot=(u:number,v:number)=>exp(-u*u-v*v)
const isArm=/^(Shoulder|Elbow|Wrist|Clavicle|Carpus|Radius|Upper roll|Lower roll)/

/** Sculpt in millimetres after subdivision. Position is measured along
 * the actual bones, so a new stature preserves tendon insertion and
 * patellar height. None of these offsets touches the head or the digits. */
export function contour(c:Cage,f:Fit){
  const k=f.scale,mm=k*.001
  const high=(f.head-f.hip)/mm
  const ath=+(f.name==='Isao'),small=+(f.name==='Rin')

  const deltoid=f.chest/k*1000+(ath?16:8)
  const length=f.arm/mm
  const navel=79+.243*(high-269-79)

  const weight=new Map<number,number>()
  for(let i=0;i<c.positions.length;i++){
    const p=c.positions[i],inf=c.weights[i]
    const side=p.x<0?-1:1
    const x=abs(p.x)/mm,y=(f.head-p.y)/mm,z=p.z/mm
    if(p.y<.087*k||y<=6)continue
    const hip=high-y
    const front=smooth(-2,42,z),back=smooth(-1,-39,z)
    let dx=0,dy=0,dz=0,arm=0
    for(const [joint,a] of inf){
      if(joint.slot<9)continue
      let u=weight.get(joint.slot)
      if(u===undefined)weight.set(joint.slot,u=+isArm.test(joint.name))
      arm+=a*u
    }
    if((arm===0||y>length+67)&&inf[0][0].slot>=9&&inf[0][0].name!=='Rib cage')continue
    if(arm>.001&&y<length+85){
      const h=(y-83)/length
      const local=x-deltoid
      const ax=local+11*ath
      const outside=smooth(3,30,ax),inside=smooth(0,-28,ax)
      const delta=(h-.531)*length
      const supinator=spot((ax-16+.143*delta)/19,(delta-64)/47)
      const peak=g((h-.246)/.114)
      const tricep=g((h-.31-.04*outside)/.149)
      const joint=g((delta-3)/15)
      const out=outside-inside
      const cap=g((h-.084+.027*front)/.097)
      const hollow=g((h-.218+.029*back)/.038)
      const m=arm*smooth(1,.897,h)
      dx+=m*(outside*(4.61*cap-1.52*hollow)+(1.68+1.61*ath)*out*tricep+.97*joint*out)
      dx+=m*(2.9*supinator*outside-1.33*inside*g((h-.686)/.109))
      const wedge=4.61*cap*g((ax-16-.24*(h-.125)*length)/22)
      dz+=m*(front*(wedge+(2.74+1.51*ath)*peak-2.28*joint+2.43*supinator)
        -back*(3.72*tricep+3.9*joint*g(ax/14.1)))
      dy+=m*(2.66*joint*back-2.69*cap*outside)
    }
    if(arm<.999&&hip>-58){
      const u=x/(1+.193*ath),l=1-arm
      const active=smooth(9,29,y)
      const center=1-smooth(12,34,u)
      const notch=spot(u/12,(y-57)/12)
      const crest=58.8-.236*u+4.3*sin(.05*u+1.42)
      const tracing=smooth(3,18,u)*smooth(124,88,u)
      const shoulder=spot((u-112)/34,(y-58)/31)
      const ligament=spot((u-29+.346*y)/8.5,(y-31)/31)
      const axilla=spot((u-118+.481*(y-97))/17,(y-114)/53)
      const slope=spot((u-61)/32,(y-26)/24)
      const sidewall=spot((u-83)/25,(y-142)/37)
      // The clavicle sweeps out of the sternal notch, tucks under
      // the deltoid and leaves a shallow pocket above the joint.
      const clavicle=tracing*(3.48*g((y-crest)/7.6)-1.21*g((y-crest+9)/9.4))
      dz+=active*front*l*(clavicle+2.65*ligament+1.31*shoulder-3.6*notch+3.61*axilla-1.63*sidewall)
      dy+=l*active*((2.8+2*small)*slope-3.06*shoulder)
      // Shape the scapula and spinal furrow beneath the fitted shirt.
      const blade=g((y-122+.475*(u-61))/51)*g((u-64)/37)
      const ridge=g((u-32-.16*(y-162))/12)*g((y-153)/57)
      dz+=active*l*back*(3.17*g(u/12.7)*g((y-168)/123)-4.74*blade+2.04*ridge)
      const chest=g((y-183+u*.17)/(45+11*ath))
      const sternum=g(u/21)*g((y-138)/59)
      const ribs=spot((u-60)/43,(y-176)/58)
      const low=spot((u-61)/47,(y-229)/21)
      dz+=l*front*((5.6+3.1*ath-3.4*small)*ribs-1.17*sternum+2.22*chest-2.04*low)
      // Long obliques into the iliac crest. The navel and its fold
      // follow the waist, between the last rib and the belt.
      const stomach=(hip-navel)
      const centerLine=g(u/9)*g((stomach-27)/77)
      const cord=g((u-40-.198*stomach)/14)*g((stomach-19)/54)
      const belly=g((stomach+18)/59)
      const dimple=spot(x/5.3,stomach/7.1)
      const pelvis=g((hip-78+.031*z)/24)*g((u-71)/17)
      const oblique=g((hip-58-.527*u)/16)*g((u-72)/32)
      dz+=front*l*((3.23+2.82*ath)*belly*g(u/46)-1.24*centerLine-2.04*cord-(3.99-3.75*ath)*dimple
        +3.24*pelvis-1.63*oblique+.846*(1-ath)*center*g((stomach+7)/8.6))
      dx+=l*smooth(42,94,u)*(1.86*g(stomach/64)+1.68*pelvis-4.72*small*g((y-179)/68))
      dz-=l*back*2.11*stomach/58*g((stomach+29)/60)
    }
    p.x+=mm*side*dx
    p.y+=mm*dy
    p.z+=mm*dz
  }
  thorax(c,f)
  legPlanes(c,f)
  armPlanes(c,f)
  if(f.name==='Nao')estuaryFrame(c,f)
}
