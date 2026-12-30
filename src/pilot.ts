import type {Bone,BufferGeometry} from 'three'
import {upperProfile,lowerProfile} from './body-regions.ts'

type Measurements={
  name:string, scale:number, head:number, hip:number,
  arm:number, chest:number, build?:number, muscle?:number, fullness?:number
  upperArm?:number, forearm?:number
}
const {min,max,sqrt}=Math
// Share a 16 KiB Gaussian table across builds. The small tail beyond
// four radii contributes less than a millionth of a millimetre at 8 mm.
const falloff=new Float32Array(4097)
for(let i=0;i<falloff.length;i++)falloff[i]=Math.exp(-i/256)
function gauss(r:number){
  if(r>=16)return 0
  const q=256*r,i=q|0
  return falloff[i]+(q-i)*(falloff[i+1]-falloff[i])
}
const bell=(q:number)=>gauss(q*q)
const oval=(a:number,b:number)=>gauss(a*a+b*b)
function ease(start:number,end:number,x:number){
  const t=min(1,max(0,(x-start)/(end-start)))
  return t*t*(3-2*t)
}

// In the reference frame, cross-sections run at 16 mm intervals down
// the arm from 192 mm above to 192 mm below the elbow.
// Lateral, anterior, medial and posterior radii use the shoulder axis.
// The two heads peak at different heights. Preserve the projecting
// inner epicondyle and the small hollow under the olecranon.
const section=[
  [44,47,31,48],      [42,46.4,30.5,46.4], [40.3,46,30.2,45], // -160
  [39.7,45.7,31.7,45.1],[39.2,45.6,32.6,45.2],[38.6,45.4,33.6,44.9],
  [37.6,44.4,34.1,44.2],[36,42.8,34,43.2], // -80
  [34,40.1,33.3,41.9],[32,37,32.2,40.2],[30.5,33.3,30.9,38.7],
  [29.3,30,30.2,37.9],[29,28.6,30.6,38.8], // 0
  [29.2,30,30,37.5],[30,32.5,31,36.5],[31.4,34.7,31.8,35.9],
  [32.1,36,32.2,35.4],[31.7,36.4,31.9,34.8], // 80
  [30.6,36,31.1,34.2],[29.2,34.9,30.1,33.1],[27.5,33.3,28.6,32.2],
  [25.8,31.7,27,31.3],[23.7,30.1,25.1,30],[21.5,28.5,23.1,28.5],
  [19.2,27,21,27]
]
function radiusAt(at:number,side:number){
  const i=at|0,f=at-i
  const a=section[i-1][side],b=section[i][side],c=section[i+1][side],d=section[i+2][side]
  return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(-a+3*b-3*c+d)))
}

// Offsets across the oblique section from below the mastoid into the
// trapezius, sampled at 8 mm intervals along h + 0.61 x. Moving across
// that line instead of along a horizontal ring keeps the concave turn
// smooth where a vertical neck meets a nearly horizontal shoulder.
const flare=[0,0,0,-.56,-1.86,-3.87,-5.73,-6.87,-6.83,-5.71,-4.18,-2.63,
  -.96,.15,.48,.36,.44,.71,.39,-.38,-.91,-.55,.18,.75,.77,.42,.09,0,0,0]
function flareAt(u:number){
  if(u<=-48||u>=160)return 0
  const t=7+.125*u,i=t|0,q=t-i
  const a=flare[i-1],b=flare[i],c=flare[i+1],d=flare[i+2]
  return b+.5*q*(c-a+q*(2*a-5*b+4*c-d+q*(-a+3*b-3*c+d)))
}

// A shallow ripple at the occipital ridge catches the key light in
// profile. Correct the radius behind the ear along the measured central
// and oblique meridians, allowing the highlight to turn into the nape.
function crest(h:number,lateral:number){
  const inner=-.115*bell((h+108)/7.5)+.312*bell((h+93.9)/4.37)
    +.033*bell((h+87)/2.5)-.16*bell((h+80)/4.82)
  const outer=.216*bell((h+101)/7.43)-.219*bell((h+89.57)/3.21)
    +.247*bell((h+82)/4.95)
  const thicken=.855*bell((h+64)/10.6)+.364*bell((h+51)/10.1)
  const edge=ease(.28,.86,lateral)
  const step=.038*bell((h+99)/6.2)+.039*bell((h+92.41)/2.24)
    -.028*bell((h+89.91)/1.62)+.038*bell((h+85.2)/3.37)
  return inner+step+(outer-inner-step)*edge+thicken*(1-.21*edge)
}

function neckProfile(g:BufferGeometry,f:Measurements,mm:number){
  const p=g.attributes.position
  // The 34 throat rows between the jaw and the five joining bands
  // share a chart with the shoulders. Ears are a separate surface.
  const n:number=g.userData.offset,first=p.count-768-34*192
  const raw=p.array
  const baseline=.184/mm+16
  return function adjust(reuse?:Uint8Array){
    const frame=(f.chest/mm+16)/baseline
    const width=1+.26*(frame-1)
    const build=f.build??0
    for(let i=0;i<p.count;i++){
      if(reuse?.[i])continue
      const j=i*3,h=(f.head-raw[j+1])/mm
      if(h< -126||h>111)continue
      const side=raw[j]<0?-1:1,x=side*raw[j]/mm,z=raw[j+2]/mm
      if(x>181)continue
      let dx=0,dh=0,dz=0
      if(z< -6&&h< -32&&x<80){
        const r=sqrt(x*x+z*z),a=x/r
        const shape=crest(h,a)*ease(-6,-23,z)*ease(-126,-113,h)*ease(-32,-51,h)
        dx=shape*a
        dz=shape*z/r
      }
      if((i<n||i>=first)&&h> -78){
        const U=x/width,v=h+.61*U
        const fade=ease(111,79,h)*ease(164,102,U)
        const neck=fade*(i<n?1:ease(0,11,((i-first)/192)|0))
        const free=ease(-74,-51,h)*(1-ease(0,31,z)*ease(-19,-45,h))
        const gate=neck*free*ease(3,44,U)
        const arc=flareAt(v)*gate*bell((z+6)/(48+.106*U))
        dx+=width*arc
        dh-=.61*arc
        const rear=ease(-6,-39,z)*neck
        const front=ease(2,38,z)*neck*ease(-30,-11,h)
        if(front>0){
          // Carry the sternomastoid into the inner clavicle, then fill
          // the old recess without closing the suprasternal notch.
          const hollow=oval(U/37,(h+4)/18)
          const sternum=oval(U/51,(h-25)/20)
          const ridge=oval((U-38)/24,(h-43)/22)
          const fold=oval(U/39,(h+4)/6.8)
          const muscle=oval((U-23)/27,(h-35)/15.2)
          const pit=bell(U/17.1)*(7.22*bell((h-54.38)/13.3)+3.72*bell((h-42)/17.3))
          const notch=oval(U/11,(h-56)/8.4)
          const dip=oval((U-34)/23,(h-53)/13.3)
          const slope=oval(U/67,(h-34)/21.13)
          // Round the root of the two tendons where the throat meets
          // the collarbone. A trace remains above the central notch.
          const knot=oval((U-28+.08*(h-23))/14.8,(h-24)/11.4)
          const stem=oval((U-21)/24,(h-22)/14)
          const throat=oval((U-24-.14*(h-33))/12.9,(h-31)/8.1)
          const root=oval((U-53)/20,(h-45+.32*(U-50))/12)
          const keel=1.61*oval(U/14.1,(h-32.5)/9.13)-.41*oval(U/17.4,(h-15.6)/9.91)
          dx-=front*ease(0,13,U)*(1.4*knot+.28*throat)
          dz-=front*(2.84*knot+.82*stem+1.82*throat+1.92*root-keel)
          const tendon=U-8.5*(frame-1)+.174*(h-36)
          const bridge=oval((tendon-33)/11,(h-36)/14)
          const cord=oval((tendon-18.5)/13,(h-35)/15)
          dz+=front*(-3.48*hollow+1.82*sternum+1.84*ridge-.56*fold+1.36*muscle
            +pit-.39*notch-1.45*dip-1.37*build*slope+2.86*bridge-1.63*cord)
        }else if(rear>0)dz+=rear*(2.81*oval(U/66,(h+18)/28)+1.18*oval(U/53,(h-32)/18)
          +.48*oval(U/49,(h+5)/14))
      }
      if(!dx&&!dh&&!dz)continue
      raw[j]+=side*dx*mm
      raw[j+1]-=dh*mm
      raw[j+2]+=dz*mm
    }
  }
}

// Carry the clavicle across the shoulder cap and into the short
// anterior tendons. The shoulder and arm remain one continuous sheet
// through the armpit, including on the shorter, heavier frames.
function shoulderLine(g:BufferGeometry,f:Measurements,mm:number,sleeve:Float32Array){
  const raw=g.attributes.position.array,n:number=g.userData.offset
  const socket=.184/mm+16
  return function adjust(reuse?:Uint8Array){
    const frame=(f.chest/mm+16)/socket,depth=1+.94*(frame-1)
    const build=f.build??0,arm=f.arm/mm-.55/mm
    const bulk=1+.16*build+.135*(frame-1)
    const muscle=f.muscle??0,soft=f.fullness??0
    const pad=.7*soft+muscle,soften=.86-.121*ease(.61,1.7,pad)
    const short=ease(1.009,1.145,frame)*ease(-4,-44,arm)*ease(.035,.74,build)
    const tight=ease(1.09,1.272,bulk/frame)*ease(.74,2,muscle+soft)
    for(let i=0;i<n;i++){
      if(reuse?.[i])continue
      const j=i*3,h=(f.head-raw[j+1])/mm
      if(h<19||h>363)continue
      const side=raw[j]<0?-1:1,x=side*raw[j]/mm,z=raw[j+2]/mm
      const u=x/frame,v=z/depth
      if(u>292)continue
      const ant=ease(1,41,v),post=ease(-2,-48,v)
      const lateral=ease(46,130,u)
      const a=h-.16*arm*lateral*ease(58,157,h)
      const t=socket+(x-socket*frame)/bulk
      const top=ease(19,45,h),low=ease(363,302,h)
      let dx=0,dy=0,dz=0
      if(u>65&&h<226){
        // The acromion blends into the head of the deltoid first.
        // The lateral fibres reach farther down the arm than the front.
        const outer=ease(130,197,t)
        const cap=oval((t-211)/51,(a-102-.37*(t-195))/59)
        const lead=oval((t-181)/44,(a-70)/38)
        const rise=bell((z/bulk+9)/43)
        const topPlane=ease(65,141,u)*bell((a-53)/48)
        const turn=oval((t-171)/40,(a-117+.24*(t-160))/51)
        const root=oval((t-200)/42,(a-148+.27*(t-180))/34)
        const crown=bell((t-182)/61)*topPlane
        const edge=ease(65,126,u)*ease(226,169,h)
        const attach=oval((t-210)/26,(a-176)/32)
        dx+=bulk*edge*outer*(7.68*cap+2.94*lead+1.43*root+.67*attach)
        dy+=edge*(2.41*crown*rise+1.71*lead*rise+1.2*cap-.95*turn)
        dz+=edge*bulk*(ant*(5.33*turn+1.3*lead+1.44*root)
          -post*(4.1*turn+1.83*cap+1.39*root))
      }
      if(u<179&&h>38){
        const rib=ease(38,76,h)*ease(179,132,u)
        if(ant>0){
          // Keep two broad planes above the lower turn of the ribs.
          const bone=oval(u/24,(h-145)/57)
          const cup=oval(u/11,(h-149)/72)
          const pectoral=oval((u-54)/49,(h-141)/44)
          const fan=oval((u-92)/44,(h-126)/52)
          const end=oval((u-81)/58,(h-179+.0027*(u-60)**2)/16)
          const fold=oval((u-73)/60,(h-201+.0032*(u-61)**2)/17)
          const lateralRib=oval((u-77)/39,(h-238)/48)
          const arc=oval((u-66+.29*(h-223))/24,(h-241)/38)
          const core=oval(u/27,(h-211)/31)
          const pitch=oval((u-48)/47,(h-101)/31)
          const form=5.25*bone+2.16*cup-4.28*pectoral+4.46*fan
            +1.24*end-2.96*fold+6.1*lateralRib-1.11*arc-2.28*core+2.43*pitch
          dz+=rib*ant*depth*form
        }else if(post>0){
          const blade=oval((u-62)/45,(h-119)/56)
          const lat=oval((u-92)/33,(h-194)/76)
          const flat=oval((u-127-.22*(h-95))/28,(h-106)/42)
          const ribTop=oval((u-58)/55,(h-235)/56)
          dz+=rib*depth*post*(2.47*blade-4.27*lat-4.32*flat-2.66*ribTop)
        }
        // On a heavy arm in a narrow socket the upper side seam
        // folds onto its own return. Give the inner rib cage a little
        // more room without moving the outside of that sling.
        if(tight&&u>81&&h>133){
          const reserve=ease(.326,.011,sleeve[i])*ease(133,172,h)*ease(81,110,u)
          dx-=2.95*tight*reserve*ease(13,42,Math.abs(v))*oval((u-143)/26,(h-191)/27)
        }
        const rail=oval((u-116)/22,(h-257)/43)
        dx+=rib*frame*lateral*rail*2.94*ease(25,74,Math.abs(v))
      }
      if(ant>0&&u>72&&u<189&&h>44&&h<171){
        // Replace the pinched vertical crease by a shallow oblique seam.
        // Blend in depth only, keeping the outline and open fold intact.
        const q=u-137-.382*(a-105)
        const line=bell(q/14.2),front=.5*(sqrt(q*q+84)-q)
        const edge=oval((q-34)/24,(a-112)/54)
        const plane=56.24+.16*(a-98)-.0036*(a-111)**2
        const minor=oval((u-104)/36,(a-143)/44)
        const lift=plane+.531*front-.027*q-3.39*line+5.09*edge+7.85*minor
        const blend=ease(72,120,u)*ease(189,147,u)*ease(44,80,h)*ease(171,126,h)*ease(0,36,v)
        const target=depth*lift+(bulk-depth)*ease(123,182,u)*42+pad*(3.8+3*edge)
        dz+=soften*blend*(target-z-dz)
      }
      // At full reach on a short, broad arm the inner deltoid doubles
      // back as the elbow folds across the chest. Ease the two sides
      // apart along the upper arm while keeping the armpit attached.
      if(short&&h>67&&h<251&&u>79&&u<223&&v>-76){
        const zone=short*oval((u-151)/18,(h-159)/23)
        const fold=zone*ease(3,25,v)*(ease(.799,1,sleeve[i])-.34)
        const crease=zone*ease(3,25,v)*(ease(.692,.939,sleeve[i])-.44)
        const sling=zone*bell(v/19)*(ease(.586,.862,sleeve[i])-.44)
        dx+=2.54*fold+.47*sling+.59*crease
        dy-=1.81*fold+.33*sling+.26*crease
        dz-=3.99*fold+.25*sling+1.51*crease
      }
      const weight=top*low*ease(292,251,u)
      raw[j]+=side*weight*mm*dx
      raw[j+1]+=weight*mm*dy
      raw[j+2]+=weight*mm*dz
    }
  }
}

/**
 * Pilot, practice figure only. Construct once on a newly united mesh.
 * Reapply on the clean rest surface after neck weights, before normals.
 * The studio copies fresh positions into this buffer on each refit.
 */
export function pilotFigure(g:BufferGeometry,f:Measurements,bones:readonly Bone[]){
  if(f.name!=='Isao'||!g.userData.unified)return ()=>{}
  const {position:p,skinWeight:sw,skinIndex:si}=g.attributes
  const first=bones.findIndex(b=>b.name==='Shoulder -1')
  const end=bones.findIndex(b=>b.name==='Rib cage')
  if(first<0||end<=first)return ()=>{}
  // The inner arm and chest sit almost flush in the bind pose. Track
  // the sleeve by skin influence instead of a cut through both surfaces.
  const n:number=g.userData.offset
  const sleeve=new Float32Array(n)
  for(let i=0;i<n;i++){
    let w=0
    for(let j=0;j<4;j++){
      const id=si.getComponent(i,j)
      if(id>=first&&id<end)w+=sw.getComponent(i,j)
    }
    sleeve[i]=w>.99999?1:w
  }
  const position=p.array
  const mm=.001*f.scale
  const collar=neckProfile(g,f,mm)
  const deltoid=shoulderLine(g,f,mm,sleeve)
  // Millimetres in the original adult pilot's reference frame.
  const socket=.184/mm+16,span0=.55/mm,trunk0=(.600-.078*.47)/mm
  // Stop the broader torso pass at the first joining band. The fitted
  // neck follows after the shoulders, chest and upper arms are shaped.
  const seam=p.count-(192+192+96+96)

  return function shape(reuse?:Uint8Array){
    const width=f.chest/mm+16
    const frame=width/socket,bulk=1+.16*(f.build??0)+.135*(frame-1)
    const depth=1+.94*(frame-1),slope=(frame-1)*4.06
    const close=ease(1.064,1.267,bulk/frame)
    const span=f.arm/mm,elbow=83+.531*span
    const trunk=(f.head-f.hip)/mm
    const floor=f.head-mm*(83+.956*span)
    for(let i=0;i<p.count;i++){
      if(i===n)i=seam
      if(reuse?.[i])continue
      const id=i*3,y=position[id+1]
      if(y<floor||y>f.head)continue
      const h=(f.head-y)/mm,side=position[id]<0?-1:1
      const x=position[id]*side/mm,z=position[id+2]/mm
      const u=x/frame,t=(x-width)/bulk
      // Stay in one continuous chart through the shared armpit. Only
      // split the planes once the arm has separated from the torso.
      const w=ease(153,208,h),arm=(1-w)*ease(106,161,u)+w*(i<n?sleeve[i]:0)
      const center=1-arm
      if(arm<.00001&&h>trunk-42)continue
      const front=ease(3,46,z/depth),back=ease(-6,-47,z/depth)
      const rib=h+(trunk0-trunk)*ease(170,417,h)
      let dx=0,dy=0,dz=0

      if(h<144){
        // Collar. Leave the throat boundary and the skull untouched.
        // Broaden the sternomastoid at its insertion, break the cylinder
        // into a soft Y with the suprasternal notch at the bottom.
        const U=x/(1+.36*(frame-1)),W=z/(1+.2*(frame-1))
        const throat=ease(0,23,h)*ease(82,44,h)
        if(U<110&&throat>0){
          const cord=36.5-.389*h
          const stem=oval((U-cord)/9.26,(h-25)/32)
          const fine=oval((U-cord-11.5)/9.6,(h-30)/30)
          const knot=oval(U/13.6,(h-16)/11.1)
          const hollow=oval(U/13,(h-46)/12)
          const flank=oval((U-54)/24,(W+14)/29)
          const crest=oval((U-38)/21,(h-26)/27)
          dx+=throat*(2.19*flank+.94*front*stem+.92*crest*back)
          dz+=throat*(front*(2.36*stem-.89*fine+1.82*knot-1.8*hollow)
            +back*(-1.2*crest+.85*bell(U/11)))
        }
        // The trapezius falls out from the neck to a nearly level
        // acromion, then turns over the deltoid. Work only on the surface.
        const mantle=ease(9,28,h)*ease(126,48,h)*bell((z+13*depth)/(69*depth))
        const inner=bell((u-77)/38),outer=bell((u-159)/47)
        dy+=mantle*(3.89*inner-9.05*outer-slope*(4.3*bell((u-122)/39)+2.5*outer))
        dy+=mantle*(1.17*bell((u-173)/28)-2.27*bell((u-203)/31))
        const top=oval((u-106)/60,(h-61+.12*(u-80))/20)
        const ridge=oval((u-75)/59,(h-57+.057*(u-76))/11.1)
        const root=oval((u-61)/52,(h-42+.056*(u-55))/11)
        dz+=ease(5,25,h)*depth*(front*(2.69*ridge-1.21*root-.77*top)
          -back*(3.12*top-1.08*ridge))
      }

      if(center>.00001&&rib<456){
        // Thorax. Carry the upper plane to the armhole, then tuck it
        // into the serratus. Lower ribs keep depth through the flank.
        const shell=center*ease(8,59,h)*ease(456,344,rib)
        const sidewall=ease(49,121,u),spine=bell(u/14)
        const taper=bell((rib-325)/87)
        dx+=shell*sidewall*(-6.37*taper-1.89*bell((h-189)/67)
          +1.37*bell((h-117)/49))*frame
        let relief=-taper*(4.04+4.45*front+1.73*back)
        if(front>0){
          const lift=oval((u-56)/85,(h-101)/48)
          const chest=oval((u-70)/60,(h-127-.03*u)/48)
          const fold=oval((u-61)/55,(h-203+.007*(u-54)**2)/21)
          const notch=oval((u-112+.41*(h-132))/16,(h-135)/46)
          const flank=oval((u-80+.235*(rib-239))/29,(rib-252)/66)
          const arc=oval((u-33)/58,(rib-254)/30)
          const pec=6.33*lift+6.26*chest-3.16*fold-2.62*notch-5.1*bell((h-181)/62)
          const turn=oval((u-63+.4*(rib-266))/15,(rib-264)/47)
          const core=3.13*arc+1.71*flank-1.95*turn-.89*spine*bell((h-155)/77)
          relief+=front*(pec+core)
        }else if(back>0){
          const lat=oval((u-92-.08*(h-158))/50,(h-157)/93)
          const blade=oval((u-64+.35*(h-140))/34,(h-110)/49)
          const lumbar=oval((u-30)/44,(rib-277)/58)
          const foldback=oval((u-78+.31*(h-141))/14,(h-167)/52)
          const posterior=-3.47*lat-1.57*blade-1.75*lumbar+1.34*foldback+2.31*spine*bell((h-145)/103)
          relief+=back*posterior
        }
        dz+=shell*depth*relief
      }

      // The crease at a narrow socket on a heavy frame turns inward
      // before the upper arm drops past the shirt. Use a common field on
      // both sides of the fold so the shared vertices move together.
      if(close>0&&h>172&&h<241&&front>0){
        const inside=ease(94,131,u)*ease(186,147,u)
        dx-=2.33*close*inside*front*ease(172,194,h)*ease(241,197,h)
      }

      if(arm>0){
        // The inside fold is longer than the lateral cap. Round the
        // deltoid forward while maintaining the bend into the upper arm.
        const v=z/bulk
        const r=sqrt(t*t+.74*v*v+1)
        const unit=t/max(31,r),wide=sqrt(unit*unit+.014)
        const lat=.5*(wide+unit),inside=.5*(wide-unit)
        if(h<217){
          const cap=ease(0,39,h)*ease(216,148,h)*arm*bulk
          const outer=bell((h-129)/52)
          dx+=cap*((-2.3*outer-1.25*bell((h-155)/48))*lat-.51*inside*bell((h-146)/41))
          const head=oval((t-4)/43,(h-104)/41)
          const groove=oval((t+35-.132*(h-109))/16,(h-124)/42)
          dz+=cap*(front*(-7.27*head-2.28*groove+1.75*bell((h-69)/23))
            +back*(4.9*head+1.86*bell((h-89)/65)-1.81*groove))
        }
        const b=(h-elbow)*span0/span
        const upper=bell((b+127)/109),elbowEase=bell(b/49)
        const radius=bell((b-68)/66),reach=ease(.955,.741,(h-83)/span)
        const contract=arm*bulk*reach
        const insideFit=ease(169,242,h)
        const posterior=ease(134,213,h)
        dx+=contract*(-lat*(9.16*upper+2.97*elbowEase+5.2*radius)*ease(105,195,h)
          +inside*(7.39*upper+1.92*elbowEase+3.4*radius)*insideFit)
        const fold=oval((t-26+.1*(b+133))/14,(b+106)/74)
        const chord=oval((t+17)/14,(b+88)/59)
        const across=ease(117,167,h)
        const tendon=oval((v-6+.21*(b+64))/21,(b+87)/58)
        const point=oval((v+7+.098*(b+120))/19,(b+154)/62)
        const plane=oval((v-25+.131*(b+138))/14,(b+115)/57)
        dx+=contract*across*(lat*(1.05*tendon+1.15*point-1.31*plane)+inside*1.31*point)
        dz+=contract*((-.102*upper-.026*elbowEase-.095*radius)*v*across
          +front*(1.92*chord-1.59*fold)-back*1.17*fold*posterior)
        // Preserve axial coordinates. Draw each radial spoke toward the
        // cubic envelope in the relaxed skin, easing away at both ends.
        // The sleeve gate protects the shared armhole on shorter rigs.
        if(b> -169&&b<154&&h>171&&i<n&&sleeve[i]>.86){
          const fall=ease(-169,-106,b)*ease(154,88,b)*ease(171,190,h)*ease(.86,1,sleeve[i])
          const at=12+b/16
          const outside=radiusAt(at,0),anterior=radiusAt(at,1)
          const medial=radiusAt(at,2),rear=radiusAt(at,3)
          const cx=(outside-medial)*.5,cz=(anterior-rear)*.5
          const rx=(outside+medial)*.5,rz=(anterior+rear)*.5
          const x0=t+dx/bulk-cx,z0=v+dz/bulk-cz
          const a=x0/rx,d=z0/rz,r=1/sqrt(a*a+d*d+.00001)
          // L and P are lateral and forward directions on the ellipse.
          const L=a*r,P=d*r
          const front=max(0,P),back=max(0,-P),outer=max(0,L)
          // Let the deltoid pass into the brachialis. Restore a little
          // medial volume under tightly spaced, heavily built shoulders.
          const capEnd=outer*oval((b+139)/13,(P-.05)/.76)
          const turn=oval((b+115)/44,(L+.741)/.337)*ease(-.1,.43,P)
          const biceps=front*oval((b+108-17*L)/61,(L+.21)/.466)
          const triceps=back*oval((b+133-12*L)/63,(L-.21)/.56)
          const groove=outer*oval((b+90)/57,(P-.52-.002*(b+110))/.208)
          const cord=front*oval((b+39)/39,(L+.227+.0036*(b+40))/.211)
          const notch=back*oval((b+37)/27,(L-.163)/.392)
          // The extensor mass rolls from lateral to anterior below the
          // elbow. Keep more of the original forearm and wrist planes.
          const roll=outer*oval((b-52)/59,(P-.413-.003*(b-64))/.336)
          const ridge=outer*oval((b+60)/52,(P-.191+.0013*(b+65))/.298)
          const crease=outer*oval((b-60)/58,(P-.038-.0061*(b-31))/.175)
          const pronator=front*oval((b-43)/45,(L+.526-.0054*(b-33))/.318)
          const draw=.89-.497*ease(-64,47,b)
          // Retain the strength and fullness dials through the radial fit.
          const room=1-ease(.12,.85,-L)*ease(.072,.36,bulk/frame-1)
          const shape=draw*room*bell((b+108)/71)*ease(0,-55,b)*((3.5+2.49*P*P)*(f.muscle??0)
            +(3.04+.98*P*P)*(f.fullness??0))
          let relief=shape+2.27*biceps+1.57*triceps-2.24*groove+1.11*cord-1.12*notch+1.52*roll
            +1.47*ridge-1.32*crease+1.22*pronator+(2.82+2.4*close)*turn-.65*capEnd
          if(f.upperArm||f.forearm){
            // Replace just the volume drawn back to the reference
            // ellipse above, leaving space on the closing inner seam.
            const u=.531+b/span0
            const upper=8*upperProfile(u,P)*(.25+.75*ease(-1,-.15,L))*(f.upperArm??0)
            const lower=6.5*lowerProfile(u,L)*(f.forearm??0)
            relief+=draw*room*(upper+lower)/bulk
          }
          dx+=bulk*fall*(draw*x0*(r-1)+L*relief)
          dz+=bulk*fall*(draw*z0*(r-1)+P*relief)
        }
      }
      position[id]+=side*mm*dx
      position[id+1]+=mm*dy
      position[id+2]+=mm*dz
    }
    collar(reuse)
    deltoid(reuse)
  }
}
