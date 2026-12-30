import type {Fit} from './people.ts'
import type {BufferGeometry} from 'three'
import {smooth} from './math.ts'
import {upperArmPlanes} from './upper-arm.ts'

const {abs,exp,sqrt}=Math
const bell=(v:number)=>exp(-v*v)
const oval=(x:number,y:number)=>exp(-x*x-y*y)
const radial=(v:number,r:number)=>v/sqrt(v*v+r*r)

/** Last pass on the joined torso. Work after the registered shoulder and
 * arm sections so the upper sleeve, arm and clavicle have a common line.
 * All dimensions are relative to the bind socket, in local millimetres. */
export function finishShoulders(g:BufferGeometry,f:Fit,reuse?:Uint8Array){
  const raw=g.attributes.position.array
  const pilot=f.name==='Isao',mm=.001*f.scale
  const axis=f.chest/mm+(pilot?16:8),nominal=pilot?179:139
  const frame=axis/nominal,build=f.build??0
  const mass=1+.123*build+.032*(f.fullness??0)+.041*(f.muscle??0)
  const depth=1+.36*(frame-1)+.12*build+.058*(f.fullness??0)
  // Preserve the original space in the axillary fold as a large build
  // meets the limits of the independent socket and reach controls.
  const spread=abs((f.chest-(pilot?.184:.134))/f.scale-.013*build)
  const reserve=f.name==='Nao'?0:smooth(.22,.84,build)*smooth(.010,.028,spread)
  const body=pilot?1:0
  const total=3*g.userData.offset
  for(let j=0;j<total;j+=3){
    if(reuse?.[j/3])continue
    const h=(f.head-raw[j+1])/mm
    if(h<8||h>358)continue
    const x=abs(raw[j])/mm,z=raw[j+2]/mm
    const u=x/frame,v=z/depth,t=(x-axis)/mass
    const side=Math.sign(raw[j]),a=u*(pilot?1:1.238)
    const forward=smooth(9,67,v),rear=smooth(-6,-55,v)
    let dx=0,dy=0,dz=0
    if(h<196&&a>42){
      const roof=smooth(8,23,h)*smooth(196,69,h)*smooth(42,81,a)
      const slope=smooth(61,205,a),joint=bell((a-170)/42)
      const trap=bell((a-75)/37)
      const shoulder=roof*bell((v+13)/110)
      dy+=shoulder*(3.72*trap-(pilot?14.61:15.36)*slope-1.91*joint)
      const collar=oval((a-86)/57,(h-65-.135*(a-83))/13)
      const notch=oval((a-109)/48,(h-51-.121*(a-80))/14)
      dz+=roof*(forward*(2.58*collar-1.87*notch)-rear*1.84*joint)
    }
    if(h>42&&t> -41){
      const root=smooth(42,100,h)*smooth(358,288,h)
      const outer=smooth(-6,34,t)
      const bellied=bell((h-242)/85)
      const end=bell((h-166)/45)
      const acromion=bell((h-95)/55)
      dx+=mass*root*outer*((pilot?.94:.13)*end-(pilot?9.19:3.86)*bellied-1.85*acromion)
      const cap=oval((t-3)/38,(h-123-.21*t)/45)
      const triceps=oval((t-2)/46,(h-221)/74)
      const arch=oval((t+17)/21,(h-152+.32*t)/38)
      const wall=smooth(-41,-5,t)
      dz+=mass*root*radial(z,27)*wall*(-3.32*cap-3.56*triceps+1.56*arch)
    }
    if(a<185&&h>49){
      const shell=smooth(49,107,h)*smooth(358,288,h)*smooth(185,126,a)
      const ridge=oval((a-76)/56,(h-139-.13*a)/57)
      const margin=oval((a-102)/41,(h-182+.19*(a-80))/28)
      const oblique=oval((a-127-.33*(h-107))/21,(h-127)/66)
      const middle=bell(a/17)*bell((h-154)/89)
      const wing=oval((a-84)/58,(h-182)/72)
      const blade=oval((a-81+.25*(h-134))/42,(h-116)/61)
      const chest=pilot?1.88*ridge+1.29*margin-1.33*middle-5.97*oval((a-74)/74,(h-174)/51):
        -9.33*oval((a-51)/82,(h-177)/66)+2.63*margin
      dz+=shell*depth*(forward*(chest-1.85*oblique)-rear*(3.87*wing+2.68*blade-2.51*middle))
      const ribs=bell((h-228)/69),waist=bell((h-307)/57)
      const free=smooth(87,128,a)*shell
      dx+=frame*free*(body*5.36*ribs*smooth(12,71,abs(v))-(pilot?.45:1.57)*waist)
    }
    if(a>83&&a<202&&v>8&&h>53&&h<192){
      const arch=smooth(83,129,a)*smooth(202,156,a)*smooth(8,53,v)
      const t=h-138
      const plane=pilot?105-.45*(a-65)-.0032*t*t:
        89-.54*(a-65)-.0028*t*t
      const roll=oval((a-141-.35*t)/42,(h-127)/55)
      const fade=smooth(53,102,h)*smooth(192,137,h)
      dz+=.57*arch*fade*depth*(plane-v-3.81*roll)
    }
    if(!pilot&&h>35&&h<333&&a<286){
      // The anterior axillary line turns down towards the rib cage.
      // Let the sleeve sit behind that line, so a three-quarter view
      // still shows the upper chest and the sloping fold of the armhole.
      const roll=(f.name==='Rin'?1:.54)*(1-smooth(.45,.95,build))
      const sky=smooth(35,86,h)*smooth(333,229,h)
      const inner=smooth(17,111,a)*smooth(246,195,a)
      const upper=bell((h-146)/103)
      const seam=oval((a-129)/40,(h-151)/42)
      const deltoid=smooth(119,183,a)*smooth(278,223,a)
      dx+=roll*sky*inner*(8.26*upper+3.81*bell((h-217)/62))
      dy+=roll*seam*9.68*radial(a-134,25)
      dz+=roll*sky*(forward*(13.17*upper+1.85*seam)*smooth(166,106,a)
        -7.28*deltoid*upper-3.23*seam*rear)
    }
    const weight=mm*(1-reserve*smooth(71,124,h)*smooth(43,5,t))
    raw[j]+=weight*side*dx
    raw[j+1]+=weight*dy
    raw[j+2]+=weight*dz
  }
  upperArmPlanes(g,f,axis,reuse)
}

/** Neutral fitting planes in the original subdivision cage. Follow each
 * joint's local centre line, so anterior, posterior and side contours
 * turn at different heights. Only the shoulder surface changes in
 * height. Longitudinal proportions and all bone pivots stay fixed. */
export function fittingPlanes(f:Fit,shoulder:number,socket:number,wrist:number,knee:number,ankle:number){
  const mm=.001*f.scale,leg=f.leg/mm,axis=socket/mm
  const pilot=f.name==='Isao',wide=+pilot
  return (out:Float32Array,index:number,x:number,y:number,z:number,arm:number)=>{
    const chest=(f.head-y)/mm
    if(chest<=18||y<=ankle+42*mm||arm>1.01)return
    const h=abs(x)/mm,d=z/mm,level=(y-f.hip)/mm
    const thigh=(f.hip-y)/(f.hip-knee),calf=(knee-y)/(knee-ankle)
    let dx=0,dy=0,dz=0
    if(chest<236&&h>72){
      // Slope the roof of the shoulder from the collar into the arm.
      // Across this shared surface use one smooth field, including both
      // sides of the old seam regardless of the arm skinning weights.
      const u=h-axis
      const outer=smooth(-44,35,u)
      const cap=bell((chest-117-.14*u)/76)
      const edge=bell((chest-69-.27*u)/53)
      const root=smooth(18,48,chest)*smooth(236,176,chest)*smooth(72,133,h)
      const crown=root*bell((u+4)/69)*edge*bell((d+9)/71)
      dx-=(pilot?8.92:1.95)*outer*cap*root
      if(pilot)dx-=5.28*outer*root*bell((chest-128)/109)
      dy-=(pilot?9.98:4.17)*crown
      const tip=oval((chest-123+.29*u)/60,(u-2)/43)
      dz-=root*radial(d,28)*((pilot?8.89:3.08)*tip+(pilot?2.01:.78)*edge)
    }
    if(arm>.00001){
      const u=(shoulder-y)/(shoulder-wrist)
      const w=arm*smooth(24,66,chest)*smooth(.89,.754,u)
      if(w>0){
        const a=h-axis+wide*3-5*bell((u-.081)/.14)
        const b=d+6*bell((u-.534)/.134)
        const side=radial(a,15),front=radial(b,18)
        const outer=smooth(-17,23,a),back=smooth(3,-31,b)
        // Detach the deltoid from the longer triceps plane. Do not add
        // volume on the closing side of the axillary fold.
        const cap=bell((u-.088+.038*front)/.108)
        const join=bell((u-.204-.032*back)/.079)
        const muscle=bell((u-.302-.027*back)/.129)
        const bend=bell((u-.475-.025*back)/.102)
        const crease=oval((u-.479)/.056,(a+3)/18)
        const fore=bell((u-.646+.025*side)/.142)
        const ridge=oval((u-.618)/.118,(b-12-42*(u-.6))/15)
        const roll=oval((u-.654)/.133,(a+13-27*(u-.6))/13)
        const taper=bell((u-.787)/.142)
        const proximal=(pilot?-.87:.64)*cap-(pilot?1.63:2.76)*join+(pilot?.58:1.46)*muscle
        dx+=w*side*(outer*proximal-(2.28+.78*wide)*bend
          -(1.44+(pilot?.06:1.72)*outer)*fore+2.34*ridge*outer-1.37*taper)
        const biceps=(front>0?2.72:1.24)*muscle-1.43*join-2.06*bend
        dz+=w*front*(-.86*cap*outer
          +smooth(.137,.242,u)*biceps-1.23*crease+1.64*roll-.65*fore-1.54*taper)
      }
    }
    if(arm<.99999&&thigh<.224){
      const w=(1-arm)*smooth(.224,.048,thigh)
      // A shallow collar arc, the wedge under it and the scapular plane
      // meet behind the shoulder. Both sides stop before the arm seam.
      const u=h/(pilot?1.21:1)
      const front=smooth(8,62,d),back=smooth(-8,-58,d)
      const wall=smooth(21,101,u)
      const neck=smooth(42,81,u)
      const collar=oval((u-65)/48,(chest-68+.132*u)/10.3)
      const notch=oval((u-69)/38,(chest-54+.143*u)/13.8)
      const blade=oval((u-57+.27*(chest-124))/34,(chest-134)/67)
      const rib=smooth(210,288,chest)
      const side=smooth(13,53,u)
      const face=smooth(116,66,u)+rib*smooth(66,116,u)
      const root=smooth(28,53,chest)*neck+smooth(65,121,chest)*(1-neck)
      const spine=bell(u/13.3)
      const breast=oval((u-47)/42,(chest-147+.057*u)/48)
      const arch=oval((u-44)/66,(chest-235-.36*u)/32)
      // The lower rib edge winds around the side wall and flattens
      // above the oblique. Place the soft waist above the iliac crest.
      const costal=bell((chest-238)/48)
      const fanWidth=wide*smooth(198,228,chest)*bell((chest-225)/53)
      const waist=bell((level-175)/58)
      const oblique=oval((u-61+.265*(level-166))/19,(level-162)/78)
      const crest=oval((u-83)/39,(level-42-.51*u)/39)
      const flank=bell((level-64)/48)
      const seat=bell((level+17)/48)
      const belly=bell((level-119)/75)
      const free=smooth(29,63,u)+smooth(63,29,u)*smooth(-48,6,level)
      dx+=w*wall*(3.92*fanWidth+rib*((2.78+wide)*costal-(.09+1.72*wide)*waist)
        +(.72-1.47*wide)*flank-(pilot?.33:1.53)*seat)
      const slip=oval((u-54)/51,(chest-203+.0032*(u-61)**2)/20)
      const fan=oval((u-72)/39,(chest-123+.30*(u-61))/49)
      const high=(2.1*collar-1.35*notch)*neck+(pilot?3.26:1.73)*breast
        +wide*(4.51*slip-2.97*fan)
        -1.59*spine*bell((chest-139)/63)
      const core=2.12*arch-1.53*oblique+1.38*crest+(pilot?1.53:2.67)*belly
        -(1.02+1.41*wide)*waist-.67*spine*waist
      const lumbar=2.41*blade-1.23*spine*bell((chest-175)/116)
        +1.71*costal-(1.14+1.22*wide)*waist
      const hip=(pilot?-1.06:1.86)*seat*side+.94*flank*wall
      dz+=w*free*face*root*(front*(high+core)-back*(lumbar+hip))
    }
    if(arm<.99999&&thigh>.224){
      const w=(1-arm)*smooth(.224,.44,thigh)*smooth(42,110,(y-ankle)/mm)
      // Quadriceps rise high on the outside. On the inside the smaller
      // medial head finishes just above the tendon around the patella.
      const a=h-leg+8.3*bell((thigh-.96)/.24)
      const b=d-9.5*bell((thigh-.811)/.4)+10.5*bell((calf-.359)/.25)
      const outside=radial(a,23),front=radial(b,24),outer=smooth(-26,26,a)
      const room=smooth(18,64,h)+smooth(64,18,h)*smooth(.51,.74,thigh)
      const shaft=bell((thigh-.597)/.286)
      const quad=bell((thigh-.492+.083*outside)/.216)
      const inner=bell((thigh-.749)/.121)
      const taper=bell((thigh-.847)/.132)
      const patella=oval((thigh-.959)/.086,a/24)
      const ham=oval((thigh-.493)/.257,(a+12)/38)
      const knee=bell((thigh-.989)/.102)
      const cord=oval((thigh-.615)/.262,(a+4+29*(thigh-.52))/25)
      const channel=oval((thigh-.665)/.176,(a-26+25*(thigh-.49))/13)
      const plane=3.14*quad+4.7*(1-outer)*inner-3.92*shaft
        -(2.16+1.95*wide)*taper+1.33*knee
      const flex=front>0?3.62*cord-1.83*channel+3.06*patella+1.54*inner*(1-outer)
        :3.94*ham-2.78*knee
      dx+=w*outside*room*plane
      dz+=w*front*room*(flex-2.51*taper-1.67*shaft)
      // The outer head of the calf peaks first. The shin's narrow crest
      // leads diagonally to the ankle and the rear flattens at the heel.
      const lower=bell((calf-.386)/.271)
      const gastro=bell((calf-.302+.064*outside)/.184)
      const hollow=bell((calf-.084)/.114)
      const ankleTaper=bell((calf-.632)/.201)
      const crest=oval((calf-.391)/.309,(a-5+17*(calf-.2))/12)
      const tendon=oval((calf-.52)/.206,(a-5)/13)
      const taperDown=wide*(2.98*bell((calf-.366)/.156)-1.91*bell((calf-.573)/.20))
      const lateral=2.58*gastro-1.53*hollow-2.58*ankleTaper-(pilot?4.21:2.4)*lower-taperDown
      dx+=w*(outside*lateral+(pilot?.98:-3.82)*lower)
      const depth=front>0?2.96*crest-1.73*lower:3.17*gastro-1.43*tendon-1.12*taperDown
      dz+=w*front*(depth-1.34*hollow-2.69*ankleTaper)
    }
    out[index]=Math.sign(x)*mm*dx
    out[index+1]=mm*dz
    out[index+2]=mm*dy
  }
}

// When a short arm reaches forward, the anterior deltoid has to open
// along a diagonal across the clavicle. Ease the two sides apart on the
// smaller shoulder girdles. The centre of the fold stays anchored.
export function shoulderFold(f:Fit,socket:number,h:number,y:number,z:number){
  if(f.name==='Isao'||z<=0)return 0
  const mm=.001*f.scale
  const c=(f.head-y)/mm-134
  if(c< -81||c>97)return 0
  const r=(h-socket)/mm+.715*c+6.4
  if(abs(r)>50)return 0
  const near=smooth(9,33,z/mm)*smooth(-81,-60,c)*smooth(97,71,c)*smooth(50,39,abs(r))
  return mm*(f.name==='Rin'?.243:.504)*near*r*oval(r/18,c/44)
}
// On a narrow frame, shortening the width of the rib cage and bringing
// both shoulder sockets in can remove the entire slope of the clavicle.
// Keep a minimum side wall and a rounded sleeve head at the thin end.
export function collarEase(f:Fit,socket:number,i:number,x:number,y:number,z:number,arm:number,ease:number[]){
  if(f.name==='Isao')return
  const mm=.001*f.scale,chest=(f.head-y)/mm,level=(y-f.hip)/mm
  if(level<19||chest<14||arm>1.01)return
  const h=abs(x)/mm,d=z/mm,a=h-socket/mm
  const side=smooth(13,87,h),rib=smooth(19,118,level)
  const bridge=smooth(16,58,chest)*(1-smooth(206,318,chest))
  const slide=smooth(8,26,chest)*smooth(47,138,h)
  const torso=(1-arm)*smooth(197,324,chest)
  const x0=rib*side*(8.96*bridge+11.4*torso)
  const y0=-slide*bell((chest-43-.22*a)/69)*bell((a+6)/82)*11.63
  const z0=radial(d,35)*(4.53*torso+3.33*bridge)*rib
  if(abs(x0)+abs(y0)+abs(z0)>.001)ease.push(i,mm*Math.sign(x)*x0,mm*y0,mm*z0)
}
