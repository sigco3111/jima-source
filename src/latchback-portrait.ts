import {CatmullRomCurve3,type Bone} from 'three'
import {Draw,col,tint,V} from './shape.ts'
import {mix,smooth,TAU} from './math.ts'
import {grain,profile,turn} from './latchback-forms.ts'
import type {BearRig} from './latchback-rig.ts'
const {sin,cos,abs,PI}=Math

// The snout projects well past the eye sockets. A single cheek section
// continues into the nape, rather than a ball balanced above the neck.
const face=profile([[2.799,.01,.1,.1],[2.874,.352,.47,-.344],[2.979,.48,.525,-.442],
  [3.097,.498,.555,-.421],[3.2,.453,.602,-.404],[3.285,.415,.599,-.387],
  [3.38,.369,.568,-.349],[3.485,.315,.506,-.292],[3.568,.236,.426,-.213],
  [3.628,.137,.314,-.135],[3.65,.009,.159,.151]])
const muzzle=profile([[3.077,.001,.534,.533],[3.1,.093,.661,.511],[3.151,.143,.707,.49],
  [3.23,.154,.73,.506],[3.304,.119,.715,.511],[3.369,.074,.626,.516],[3.393,.028,.563,.531]])
const shade=0x442320,deep=0x241718

// Two waxed maple pads rise out of the same blank. Trace the dimples and
// the smile on that surface so the marks stay seated in a profile view.
function pad(x:number,y:number){
  const a=(abs(x)-.061)/.048,b=(y-3.218)/.058
  return .017*Math.exp(-a*a-b*b)
}
const lip=(x:number,y:number)=>muzzle.front(x,y)+pad(x,y)
function mouth(rig:BearRig,head:Bone){
  const cream=new Draw(),mark=new Draw(),nose=new Draw()
  turn(cream,40,20,(v,a)=>{
    const p=muzzle.at(v,a)
    p.z+=smooth(0,.35,cos(a))*pad(p.x,p.y)
    return p
  },(u,v,p)=>tint(0xffde9e,.71+.32*smooth(3.098,3.21,p.y)),
    (p,a)=>[2.4+p.y-3.2,a*.111+.02*cos(21*p.y)])
  const leather=profile([[3.245,.005,.742,.721],[3.257,.041,.764,.71],[3.291,.072,.779,.687],
    [3.322,.065,.77,.664],[3.334,.026,.742,.684],[3.335,.003,.71,.689]])
  turn(nose,24,12,leather.at,(u,v)=>tint(0x362126,.58+.95*v))
  nose.stroke([[-.049,3.313,.761],[-.02,3.319,.773],[.029,3.317,.77]],[.001,.003,.0004],0xb78361,5,9)
  for(const s of [-1,1]){
    // The nostril cups run into the leather, leaving the upper lip lit.
    nose.sheet(14,4,(u,v)=>{
      const a=TAU*u,x=.033+v*.016*sin(a),y=3.287+v*.011*cos(a)+.4*(x-.033)
      return V(s*x,y,leather.front(x,y)+.001+.004*sin(v*v*PI))
    },(u,v)=>v<.75?0x160f12:col(0x25181a).lerp(col(0x67402c),Math.max(0,cos(TAU*u))))
    for(const [x,y,r] of [[.041,3.226,.005],[.075,3.238,.006],[.063,3.209,.004],[.099,3.219,.003]]){
      nose.sheet(8,1,(u,v)=>{
        const a=TAU*u,dx=x+v*r*sin(a),dy=y+v*r*.86*cos(a)
        return V(s*dx,dy,lip(dx,dy)+.0016)
      },(u,v)=>v?0xae6734:0x78412a)
    }
    mark.stroke([[0,3.179],[.03,3.165],[.076,3.166],[.099,3.179],[.111,3.201]].map(
      ([x,y])=>V(x*s,y,lip(x,y)+.0026)),[.004,.004,.0048,.0037,.0005],deep,6,15)
  }
  nose.stroke([[0,3.258,.744],[0,3.226,.736],[0,3.179,lip(0,3.179)+.003]],[.005,.0034,.004],shade,6,7)
  const jaw=rig.joint(head,'Jaw',[0,-.016,.501])
  rig.trace(head,cream);rig.trace(head,nose,false);rig.trace(jaw,mark,false)
  return jaw
}

// A single convex amber inlay, with the shadow of the rim on its upper
// half. Seat the blink pivot beneath the mask so no gold line shows through
// when the inlay retracts. The sleeping lid follows the same curved cut.
function amber(rig:BearRig,head:Bone,s:number){
  const x=.142,y=3.378,z=face.front(x+.045,y)
  const eye=rig.joint(head,'Eye '+s,[s*x,y-3.08,z-.113])
  const lid=rig.joint(head,'Lid '+s,eye.position)
  const brow=rig.joint(head,'Arch '+s,eye.position)
  const inset=(a:number,b:number,h:number)=>V(a*s,b,face.front(x+a,y+b)-z+h)
  const iris=new Draw(),sleep=new Draw(),upper=new Draw()
  const rings=[
    [.001,.04,0x241623],[.47,.037,0x251722],[.54,.035,0x291922],
    [.58,.034,0xcf6928],[.72,.031,0xf6aa45],[.77,.029,0x7a3720],
    [.8,.028,0x2c1720],[.96,.02,0x27151c],[1,.011,0x43201d]
  ]
  iris.sheet(24,rings.length-1,(u,v)=>{
    const [r,h]=rings[Math.round(v*(rings.length-1))],a=u*TAU
    return inset(.044*r*sin(a)-.004*(1-r),.042*r*cos(a)+.003*(1-r),h)
  },(u,v)=>{
    const tone=rings[Math.round(v*(rings.length-1))][2]
    return tint(tone,.36+.98*smooth(.71,-.73,cos(TAU*u)))
  })
  iris.egg(inset(-.014*s,.014,.039),[.008,.008,.004],0xfff8dc,8,5)
  iris.egg(inset(.012*s,-.016,.037),[.003,.003,.002],0xffde99,6,3)
  sleep.stroke([inset(-.036,0,.018),inset(0,-.012,.021),inset(.041,.002,.018)],
    [.001,.005,.001],deep,5,7)
  upper.stroke([inset(-.044,.009,.023),inset(-.025,.032,.024),inset(.004,.04,.022),
    inset(.03,.031,.022),inset(.062,.005,.016)],[.001,.005,.007,.005,.0003],deep,6,10)
  rig.bind(eye,iris);rig.bind(lid,sleep);rig.bind(brow,upper)
  return {eye,lid,brow}
}

export function portrait(rig:BearRig,body:Bone){
  const head=rig.joint(body,'Brow',[0,3.08,.113])
  const cast=new Draw(),ears:Bone[]=[],eyes:Bone[]=[],lashes:Bone[]=[],brows:Bone[]=[]
  const pigment=(x:number,y:number,z:number)=>{
    const shadow=smooth(3.31,3.004,y)*smooth(.06,.53,z)
    const cheek=smooth(.045,.344,abs(x))*smooth(2.916,3.19,y)
    return col(0x9f522b).lerp(col(0xbe6f3e),cheek).lerp(col(0x6e3626),shadow)
      .multiplyScalar(.65+.39*smooth(2.884,3.255,y))
  }
  turn(cast,64,36,face.at,(u,v,p)=>pigment(p.x,p.y,p.z),
    (p,a)=>[2+p.y+.2*p.x,.419*a+.072*sin(13*p.y)*sin(3*a)])
  // A pair of curled shavings rises from the join in the crown.
  const lock=cast.count
  cast.stroke([[-.055,3.61,.206],[.015,3.646,.21],[.041,3.688,.189],[.022,3.712,.153]],
    [.023,.032,.017,.001],0xb46033,8,10,.63)
  cast.stroke([[-.02,3.61,.205],[-.043,3.66,.2],[-.092,3.68,.206],[-.119,3.669,.195]],
    [.024,.023,.013,.001],0xcf703d,7,9,.64)
  grain(cast,lock)
  for(const side of [-1,1]){
    const browWedge=new Draw(),mask=new Draw()
    const ear=rig.joint(head,'Ear '+side,[.299*side,.529,-.03])
    const horn=new Draw()
    // Turned cup with a rounded rim and a deeply carved, mocha interior.
    const radial=[[0,-.099],[.47,-.089],[.88,-.05],[1,.012],[.938,.062],[.766,.085],[.63,.074],[.551,.047],[.462,.017],[.25,-.01],[.001,-.026]]
    horn.sheet(28,10,(u,v)=>{
      const a=u*TAU,[r,z]=radial[Math.round(v*10)]
      return V(.114*r*sin(a),.125*r*cos(a),z-.018*cos(a))
    },(u,v)=>col(0xc97239).lerp(col(shade),smooth(.484,.77,v)).multiplyScalar(.85+.35*sin(v*TAU)),
      (u,v)=>[1.9+.123*sin(u*TAU),.121*cos(u*TAU)+.077*v])
    rig.bind(ear,horn,true)
    ears.push(ear)
    const front=(x:number,y:number,h=.004)=>V(side*x,y,face.front(x,y)+h)
    const maskLine=new CatmullRomCurve3([[.058,3.423],[.124,3.472],[.199,3.421],[.282,3.358],
      [.309,3.302],[.268,3.233],[.174,3.207],[.094,3.245],[.066,3.313]].map(([x,y])=>V(x,y,0)),true)
    mask.sheet(36,8,(u,v)=>{
      const p=maskLine.getPoint(u)
      return front(mix(.123,p.x,v),mix(3.373,p.y,v),.006+.009*(1-v*v))
    },(u,v)=>tint(0x623926,.73+.29*v))
    grain(mask,0,.34*side)
    // Grain runs up from the muzzle in one arch around each eye.
    const arc=new CatmullRomCurve3([[.021,3.381],[.045,3.46],[.118,3.508],[.188,3.465],
      [.27,3.39],[.336,3.324],[.342,3.268],[.303,3.21],[.223,3.167],[.135,3.161]].map(([x,y])=>V(x,y,0)))
    browWedge.sheet(40,8,(u,v)=>{
      const p=arc.getPoint(u),t=arc.getTangent(u),w=(v-.5)*.107*sin(PI*u)**.46
      return front(p.x-t.y*w,p.y+t.x*w,.004+.012*sin(v*PI)*sin(PI*u))
    },(u,v)=>tint(0xad5c32,.72+.35*sin(v*PI)+.1*cos(7*v)),
      (u,v)=>[1.5+u*.86,v*.121])
    // Taper two small sapwood cuts into the cheek. The raised centre
    // catches daylight, echoing the leaves at the rim of the cabinet.
    for(const [x,y,length,width,rise] of [[.174,3.271,.105,.014,.058],[.184,3.247,.081,.01,.022]]){
      browWedge.sheet(10,4,(u,v)=>{
        const w=(v*2-1)*width*sin(PI*u)**.68
        return front(x+u*length-w*rise/length,y+u*rise+w-.013*sin(PI*u),
          .013+.008*sin(PI*u)*sin(PI*v))
      },(u,v)=>tint(0xe79345,.56+.49*sin(v*PI)+.12*u),
        (u,v)=>[2+x+u*length,y+v*width])
    }
    rig.trace(head,browWedge);rig.trace(head,mask)
    const {eye,lid,brow}=amber(rig,head,side)
    eyes.push(eye);lashes.push(lid);brows.push(brow)
  }
  rig.trace(head,cast)
  return {head,ears,eyes,brows,lashes,jaw:mouth(rig,head)}
}
