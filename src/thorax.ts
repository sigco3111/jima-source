import type {Cage} from './form.ts'
import type {Fit} from './people.ts'
import {smooth} from './math.ts'
const {exp,abs,max}=Math
const bell=(u:number)=>exp(-u*u)
const hill=(u:number,v:number)=>exp(-u*u-v*v)
const shoulder=/^(Shoulder|Clavicle|Upper roll|Elbow)/

/** Distinguish both sides of the fold beneath the shoulder by their
 * weights even when the two surfaces are two millimetres apart at rest. */
export function thorax(c:Cage,f:Fit){
  const mm=.001*f.scale,B=+(f.name==='Isao'),C=+(f.name==='Rin')
  const pivot=f.chest/mm+(B?16:8),rise=(f.head-f.hip)/mm
  for(let i=0;i<c.positions.length;i++){
    const p=c.positions[i],y=(f.head-p.y)/mm
    if(y<5||y>rise+88)continue
    const x=abs(p.x)/mm,z=p.z/mm,side=p.x<0?-1:1
    const u=x/(1+.103*B-.045*C),hip=rise-y
    let arm=0
    for(const [bone,w] of c.weights[i])if(shoulder.test(bone.name))arm+=w
    if(arm>.997&&y>312||x>265)continue
    const center=1-arm
    const front=smooth(2,49,z),back=smooth(-4,-50,z)
    const chest=smooth(8,41,y)*smooth(-63,4,hip)
    const span=x-pivot
    let dx=0,dy=0,dz=0
    const tuck=bell((y-158)/42)*smooth(75,112,x)*smooth(-5,-26,span)
    const armpit=tuck*bell((z-2)/37)
    const crease=arm*(1-arm)*4
    const axillary=smooth(47,109,u)*bell((y-157)/86)
    dy+=armpit*(8.8+2.46*B)*crease-(13.41+8.61*B)*axillary
    dx+=armpit*arm*(4.25+.71*B)
    dz-=front*(4.87+1.86*B)*hill((u-115)/16,(y-134+.41*(u-111))/31)
    dz+=back*5.33*hill((u-117)/21,(y-127)/34)

    const slope=hill((u-69)/36,(y-28)/42)
    const clavicle=hill((u-94)/29,(y-62)/16)
    const outer=smooth(-23,27,span)
    const deltoid=hill((span-11)/38,(y-96-.33*span)/50)
    const peak=hill((span-12)/26,(y-73)/43)
    const taper=hill((span-33)/21,(y-158)/27)
    const groove=hill((u-109+.312*(y-89))/12,(y-96)/42)
    dx+=outer*((1.97+4.57*B)*deltoid+(1.34+1.81*B)*peak-(1.88+1.12*B)*taper)
    dy+=(1.51+3.06*B)*slope+(.41-1.6*B)*peak-.36*clavicle
    dz+=(front-back)*((5.11+6.35*B)*deltoid+2.34*peak)
    dz-=front*((2.66+2.17*B)*groove+1.7*clavicle)

    // Sweep down the back towards the spine. The latissimus joins
    // the arm behind the pectoral, leaving a distinct edge in profile.
    // Project the anterior head into the arm without a sudden step
    // at the bottom edge of the cap. Both surfaces share the shift.
    const upper=smooth(47,109,y)*smooth(285,183,y)
    const head=bell((y-148)/71)*smooth(1,33,span)
    dx+=arm*((3.45+3.06*B)*head-6.3*B*bell((y-81)/68))
    dx-=arm*smooth(1,-23,span)*upper*(2.1+1.41*B)*smooth(156,207,y)
    dz+=arm*upper*(front-back)*(1.52+3.88*B)
    const lats=hill((u-112)/30,(y-188+.29*(u-88))/78)
    const sidewall=smooth(44,114,u)
    const width=bell((y-177)/138)
    const join=bell((y-152)/96)
    const barrel=sidewall*width*smooth(58,151,y)
    const erector=hill((u-31)/19,(y-211)/98)
    const blade=hill((u-68-.278*(y-127))/42,(y-116)/49)
    dx+=B*(17.82*barrel*center+15.92*join*arm+3.42*lats)
    dx+=(2.1-3.6*C)*barrel*center
    dz-=back*(1+1.06*B)*(3.2*lats+2.59*erector+2.28*blade)

    // A flatter, broader pectoral plate for the pilot. For the keeper
    // round the bottom of the rib cage into the waist over more rows.
    const chestPlane=bell(((y-156+.038*u)/64)**2)*bell(((u-53)/71)**2)
    const sternum=hill(u/14,(y-141)/58)
    const insertion=hill((u-93)/30,(y-149+.481*(u-91))/51)
    const arc=197-.31*max(0,u-63)-.0038*(u-44)**2
    const lower=hill((u-54)/54,(y-arc)/17)
    const rib=hill((u-51)/68,(y-227)/58)
    const abdomen=hill((u-29)/41,(y-282)/69)
    const flank=hill((u-61+.31*(y-257))/15,(y-265)/58)
    const pad=hill((u-49)/62,(y-164)/41)
    dz+=center*front*(B*(10.52*chestPlane-3.08*sternum+7.73*insertion-3.62*lower
      +5.57*rib+3.29*abdomen-1.92*flank)+(1-B)*(-8.6*pad+4.7*rib))
    dz-=center*back*B*(5.31*width+2.12*rib)
    const waist=bell((y-321)/91)
    dx+=center*sidewall*((1-B)*(2.12*bell((y-247)/56)-1.33*waist)+B*3.41*waist)
    const support=chest*(1-arm*smooth(231,311,y))*smooth(429,329,y)
    // Rotate the mass of the chest backward over the pelvis. The
    // anterior plane turns into the flank before reaching the shoulder.
    const spine=bell((y-177)/87),lip=bell((y-283)/81)
    const ribSide=hill((u-92)/30,(y-182)/67)
    dz-=(1-B)*center*(front*(11.42*spine*bell(u/83)+3.77*bell((y-228)/38))+9.03*back*ribSide)
    dz-=B*center*(7.57*spine+4.16*back*lip)
    // The fibre fans out from the breastbone, turns on the anterior
    // deltoid and folds down the anterior wall of the armpit.
    const edge=hill((u-113+.491*(y-103))/17,(y-111)/44)
    const bulk=hill((u-91+.504*(y-117))/31,(y-124)/53)
    const biceps=hill((span-2)/28,(y-141)/52)
    dz+=front*((3.75+2.01*B)*bulk-(2.18+1.38*B)*edge+3.05*biceps)
    const sleeve=bell((y-130)/68)*smooth(103,161,u)
    dx-=sleeve*(3.52+2.83*B)
    dy+=hill((u-129)/33,(y-59)/45)*(3.82+B*4.44)
    p.x+=mm*side*dx*support
    p.y+=mm*dy*support
    p.z+=mm*dz*support
  }
  sculptGirdle(c,f)
}

// Place the acromion on a shelf above the shoulder joint. The cap turns
// into the humerus below. Both sides of the fold share the same field.
function sculptGirdle(c:Cage,f:Fit){
  const unit=.001*f.scale,B=+(f.name==='Isao')
  const anchor=f.chest/unit+(B?16:8)
  for(let i=0;i<c.positions.length;i++){
    const p=c.positions[i],h=(f.head-p.y)/unit
    if(h<3||h>377)continue
    const side=Math.sign(p.x),x=abs(p.x)/unit,z=p.z/unit
    if(x<19||x>296)continue
    const reach=x-anchor
    const k=smooth(19,56,x)*smooth(3,18,h)*smooth(377,306,h)
    const zone=smooth(-68,-1,reach)
    const height=bell((h-59)/88)
    const axis=reach+4
    const shelf=bell((axis-29)/60)
    const corner=bell((axis-22)/41)
    const centre=bell((z+9)/61)
    const pad=bell((h-75-.43*reach)/56)
    const back=smooth(-8,-69,z),front=smooth(4,58,z)
    const lift=(7.42+4.47*B)*height*shelf*(.27+.73*centre)
      +(.46+1.8*B)*corner*pad*centre
      -(1.52+1.04*B)*hill((x-88-11*B)/45,(h-28)/37)
      -(1.53+2.62*B)*hill((axis-1)/49,(h-58)/44)
      +1.9*hill((axis+61)/28,(h-35)/46)
    const lateral=smooth(-20,42,reach)
    const groove=bell((h-176)/57)
    const under=bell((h-139)/65)
    let dx=zone*((-.733+.49*B)*pad
      -(3.61+3.89*B)*groove-(1.28+2.03*B)*bell((h-245)/83))
    dx+=lateral*(.73+1.13*B)*hill((z+4)/38,(h-119+.22*axis)/36)
    dx-=smooth(-38,-4,reach)*(.8+1.62*B)*bell((h-278)/62)
    let dz=zone*(-4.61*height+(.94+3.66*B)*(back-front)*under)
    // Roll the anterior root into the biceps along the inside of
    // the elbow. Allow a softer line on the smaller frames.
    const inner=bell((reach+17)/34)
    dx-=inner*(2.04+2.15*B)*bell((h-233)/66)
    dx+=lateral*(1.92+2.35*B)*bell((h-324)/51)
    dx-=lateral*(3.11+3.31*B)*bell((h-133)/83)
    dz-=zone*(front-back)*bell((h-125)/57)*(1.24+2.41*B)
    const turn=hill((axis-7+.418*(h-67))/25,(h-111)/56)
    const fold=hill((axis+38+.317*(h-74))/13,(h-103)/68)
    const arch=bell((h-59+.082*(x-54))/12)
    const scape=bell((h-92-.112*x)/69)
    dz+=(4.53+2.39*B)*front*turn-2.45*front*fold
    dz+=front*(1.71+1.62*B)*arch*bell((reach+79)/58)
    dz-=back*(1.8+2.72*B)*scape*bell((reach+72)/41)
    // Restore the oval section below the deltoid. A little extra
    // room for the inner arm comes from the channel behind the pec.
    let limb=0
    for(const [bone,w] of c.weights[i])if(shoulder.test(bone.name))limb+=w
    const muscle=bell((h-207)/87),joint=bell((h-316)/69)
    const outer=smooth(-33,31,reach)
    const soft=smooth(118,190,h)*smooth(380,319,h)
    const fill=(9.06+2.3*B)*muscle+(9.07-4.35*B)*joint
    const slide=bell((h-220)/43)
    const tuck=smooth(57,113,x)*bell((z+3)/42)
    const channel=tuck*(7.22-.76*B)*bell((h-226)/43)
    const gain=soft*limb
    dx+=gain*fill*(outer-.376+.131*slide)
    dx-=channel*(1-limb)
    dz+=gain*((front-back)*(3.22+3.21*B)*joint-.33*muscle)
    p.x+=unit*k*side*dx
    p.y+=unit*k*lift
    p.z+=unit*k*dz
  }
}
