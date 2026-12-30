import type {Fit} from './people.ts'
import {smooth} from './math.ts'

const {abs,min,max,exp,sqrt}=Math
const bell=(v:number)=>exp(-v*v)
const spot=(v:number,u:number)=>exp(-v*v-u*u)
// A soft radial coordinate lets a close-fitting shirt and a thick folded
// outer layer share an offset. The latter must not magnify every pleat.
const radial=(v:number,r:number)=>v/sqrt(v*v+r*r)

type Landmarks={shoulder:number,socket:number,wrist:number,knee:number,ankle:number,tailored:boolean}

/** Two independent displacements in bind space. All lengths here are in
 * millimetres relative to the original joints. The sampler is only run
 * when a character first uses either dial. Each drag then costs two
 * weighted additions per coordinate, including the editable control cage. */
export function physique(f:Fit,landmarks:Landmarks){
  const {shoulder,socket,wrist,knee,ankle,tailored}=landmarks
  const mm=.001*f.scale,broad=+(f.name==='Isao')
  const trunk=(f.head-f.hip)/mm,leg=f.leg/mm,axis=socket/mm
  const detail=tailored?.27:1
  const frame=1+.17*broad
  const fitted=!tailored&&f.name!=='Rin'
  return (out:Float32Array,i:number,x:number,y:number,z:number,arm:number)=>{
    if(arm>1.01||y<ankle+.051*f.scale||y>=f.head-.008*f.scale)return
    const side=x<0?-1:1,h=abs(x)/mm,d=z/mm
    const chest=(f.head-y)/mm,level=(y-f.hip)/mm
    const armature=min(1,max(0,arm))
    const thigh=(f.hip-y)/(f.hip-knee)
    const calf=(knee-y)/(knee-ankle)
    let fx=0,fy=0,fz=0,mx=0,my=0,mz=0

    if(armature>0){
      // Gate the sleeve at the watch line. The deltoid, biceps, triceps
      // and forearm peak at different distances along the two bones.
      const u=(shoulder-y)/(shoulder-wrist)
      const w=armature*smooth(31,115,(y-wrist)/mm)*smooth(9,61,chest)*(tailored?.725:1)
      if(w>0){
        const a=h-axis+2*broad-4*bell((u-.08)/.13)
        const b=d+(6+1.5*broad)*bell((u-.53)/.124)
        const lateral=radial(a,16+3*broad),front=radial(b,17+4*broad)
        const outer=smooth(-17,29,a),rear=smooth(6,-27,b)
        const cap=bell((u-.074-.024*rear)/.128)
        const deltoid=bell((u-.072+.035*front)/.117)
        const upper=bell((u-.318)/.218),lower=bell((u-.692)/.144)
        const biceps=bell((u-.308-.018*outer)/.127)
        const triceps=bell((u-.262-.039*outer)/.152)
        const supinator=bell((u-.663+.023*outer)/.094)
        const taper=bell((u-.78)/.103)
        const elbow=bell((u-.532)/.072)
        const fold=smooth(-38,-4,a)*smooth(11,65,chest)
        // Leave the inner seam loose where the arm touches the rib cage.
        const room=tailored?.265+.735*fold:.045+.955*fold
        const soft=(fitted?3.12:4.7)*cap+7.76*upper+(fitted?4.33:5.64)*lower+2.36*elbow
        fx+=w*room*lateral*soft
        fz+=w*front*soft*(.83+.21*rear)
        fy+=w*1.41*cap*outer
        const cut=detail*bell((u-.204+.033*rear)/.049)
        const outside=(fitted?6.24-2.23*broad:8.7+1.38*broad)*deltoid+(7.27+1.16*broad)*triceps-2.13*cut
          +5.43*supinator+1.7*taper+1.1*elbow
        mx+=w*lateral*room*(outside+1.9*outer*deltoid)
        const peak=(10.7+1.96*broad)*biceps*(1-.28*outer)
        const behind=(8.27+1.18*broad)*triceps+1.61*elbow
        mz+=w*front*((fitted?4.42:6.74)*deltoid-1.72*cut+(front>0?peak:behind)+4.29*supinator+1.8*taper)
        my+=w*outer*(2.3*deltoid-1.1*triceps)
      }
    }

    if(armature<1){
      const root=1-armature
      const split=smooth(-.018,.262,thigh)
      if(split>0&&calf<1){
        // Follow the bowed femur and the tibial axis. Medial lobes
        // taper before the stitched inseam. Keep ankle and foot fixed.
        const w=root*split*smooth(52,129,(y-ankle)/mm)*(tailored?.875:1)
        const a=h-leg+8.2*bell((thigh-.94)/.23)
        const b=d-9*bell((thigh-.82)/.44)+8.1*bell((calf-.353)/.246)
        const outside=radial(a,28),front=radial(b,30)
        const seat=smooth(1.11,.66,thigh)
        const inner=1-smooth(14,63,h)
        const room=1-inner*(.95-.39*smooth(.31,.75,thigh))
        const seam=1-.72*(1-room)*smooth(.675,.268,thigh)
        // The wider frame's opposing thighs fold together when seated.
        // Route the extra volume outwards above the mid-thigh.
        const medial=broad*smooth(114,63,h)*smooth(.65,.39,thigh)
        const upper=bell((thigh-.237)/.457)
        const kneePad=bell((thigh-.96)/.184)
        const lower=bell((calf-.366)/.307)
        const soft=17.4*upper+5.59*kneePad+(fitted?6.49-.78*broad:8.49)*lower
        fx+=w*outside*room*(1-.83*medial)*soft
        fz+=w*front*soft*(.95+.11*seat)*seam*(1-.425*medial)
        const quad=bell((thigh-.528+.071*outside)/.272)
        const innerHead=bell((thigh-.75)/.16)
        const ham=bell((thigh-.411)/.294)
        const gastro=bell((calf-.323+.062*outside)/.239)
        const shin=bell((calf-.456)/.271)
        const roll=1+.104*broad
        mx+=w*roll*outside*room*(1-.83*medial)*(9.61*quad+4.75*innerHead*inner+(fitted?5.4-.91*broad:7.27)*gastro+2.47*shin)
        const footward=2.29*detail*bell((a-6)/16)*shin
        // Broad outer quadriceps, a smaller medial teardrop and paired
        // calf heads leave a real knee break under raking light.
        const femur=front>0?10.78*quad+2.7*innerHead*inner:9.06*ham+1.46*quad
        const shinDepth=front>0?3.06*shin+footward:((fitted?8.22:10.56)-2.76*detail*bell(a/11))*gastro
        mz+=w*roll*front*(femur*seam*(1-.425*medial)+shinDepth)
      }

      if(split<1){
        const w=root*(1-split)*smooth(10,67,chest)
        const spine=(14.8-5.5*broad)*bell((level-156)/107)-10*bell((level+7)/86)
        const width=h/frame,depth=d-spine
        const sidewall=radial(width,43),front=radial(depth,36)
        const belly=bell((level-.257*trunk)/125)
        const middle=bell((level-.318*trunk)/152)
        const pelvis=bell((level+28)/103)
        const back=bell((level-65)/149)
        const thorax=bell((chest-169)/107)
        const ribs=bell((chest-232)/102)
        const cap=bell((chest-74)/57)*smooth(58,149,width)
        // The shoulder bridge has sub-millimetre clearance in bind
        // space. Keep its closing edge stable through every mixture.
        const slit=(tailored?.774:1)*smooth(283,184,chest)*bell((h-axis+29)/53)*bell(d/62)
        const ease=1-.94*slit
        const padding=(fitted?27.44:28.4)*middle+18.03*pelvis+7.04*thorax
        fx+=w*ease*sidewall*padding*(1+.087*broad)
        const forward=front>0?35.9*belly+8.47*middle+12.3*pelvis+4.55*thorax:15.7*back+12.7*pelvis+7.26*ribs
        if(fitted){
          const flank=spot((width-73)/42,(level-91)/68)
          const lower=spot(width/73,(level-93)/78)
          // Leave the pilot's front iliac edge clear of a swinging elbow.
          const edge=broad*spot((level-87)/51,(d-47)/34)
          fx+=w*sidewall*(2.81*flank-1.38*bell((level-13)/78)-4.86*edge)
          fz+=w*front*(2.13*lower+1.23*flank-1.29*pelvis)
        }
        fz+=w*front*forward*(1-.223*smooth(52,143,width))
        fy-=w*belly*(4.01+4.43*smooth(20,87,d))
        // The muscular torso carries its width at the armpit and upper
        // ribs. The tendons tighten towards the waist and lower spine.
        const lat=bell((chest-163)/87)
        const sidePeak=(8.35+3.52*broad)*lat+3.53*ribs-3.43*middle+6.57*pelvis
        mx+=w*ease*sidewall*(sidePeak+4.47*cap)
        my+=w*cap*2.52
        const core=bell((level-.28*trunk)/98)
        const seat=bell((level+29)/79)
        const blade=spot((width-67)/53,(chest-112)/70)
        const pectoral=spot((width-64)/59,(chest-137+.13*width)/54)
        const lobe=bell((width-27)/23)*(bell((level-132)/23)+bell((level-182)/25)+bell((level-231)/24))
        const oblique=spot((width-64+.196*(level-154))/22,(level-151)/86)
        const tendon=bell(width/10)*core
        const abdominal=detail*(3.38*lobe+2.71*oblique-1.96*tendon)
        const breast=thorax*(2.6+2.06*broad)+(3.13+5.71*broad)*pectoral
        const dorsal=6.31*blade+4.25*lat+3.52*core+10.87*seat
        mz+=w*front*(front>0?breast+abdominal-2.29*belly:dorsal)
      }
    }
    // Both sides of the axillary crease share a narrow sling. Keep its
    // floor flexible and leave space for the raised arm to lower freely.
    const clavicle=smooth(82,118,h)
    const collar=clavicle+smooth(65,111,chest)*(1-clavicle)
    const reserve=collar*(1-(tailored?.711:.855)*spot((h-axis+27+7*broad)/45,(chest-155)/83)*bell(d/91))
    fx*=reserve;fy*=reserve;fz*=reserve;mx*=reserve;my*=reserve;mz*=reserve
    out[i]=side*fx*mm;out[i+1]=fy*mm;out[i+2]=fz*mm
    out[i+3]=side*mx*mm;out[i+4]=my*mm;out[i+5]=mz*mm
  }
}
