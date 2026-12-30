import type {Craft} from './nest.ts'
import {TAU} from './math.ts'

type Clay=Pick<Craft,'surface'|'cord'|'seed'>
type Point=[number,number,number]
const {cos,sin,PI,round,abs}=Math
const ink=0x181e3a,teal=0x156771,lagoon=0x29aba1,foam=0xa7efc7
const pearl=0xfff4ca,amber=0xffbf4a,coral=0xe86142

// The early turns grow wide enough to meet the inside of the next whorl.
// Leave the last turn seated on the table and the lip open to the lodger.
export function curlfinShell(b:Clay,x:number,z:number,yaw:number){
  const lip=[
    [1,1,amber],[1.001,1.03,pearl],[1.003,.976,amber],[1.001,.939,0xc25533],
    [.996,.909,0x288382],[.982,.843,teal],[.956,.568,0x123953],[.947,0,ink]
  ]
  const steps=96,n=steps+lip.length-1
  const local=(dx:number,dy:number,dz:number):Point=>
    [x+dx*cos(yaw)+dz*sin(yaw),1.0046+dy,z-dx*sin(yaw)+dz*cos(yaw)]
  // A shaded first chamber closes the eye of the spiral on both sides.
  b.seed(x,1.0046,z,.021,.041,.021,0xb44d31,16)
  b.surface(28,n,(u,v)=>{
    const i=round(v*n)
    if(i>=steps)return lip[i-steps][2]
    const a=TAU*u,t=i/steps
    const rib=cos(TAU*9*t+.95*sin(a)+.25*sin(3*a))
    return rib>.85?0xc55034:rib>.54?coral:rib>.02?0xffaf63:rib<-.78?pearl:0xffde9e
  },(u,v)=>{
    const i=round(n*v),[t,f]=i<steps?[i/steps,1]:lip[i-steps]
    const a=TAU*(1.57*t-.82),cross=TAU*u
    const w=(.025+.049*t)*f*(1+.041*cos(26*TAU*t))*Math.min(1,t/.055)
    const radius=.017+.14*t**1.37+w*sin(cross)
    return local(w*cos(cross),radius*sin(a),radius*cos(a))
  },(u,v)=>{
    const t=round(n*v)/steps,a=TAU*u
    const fleck=Math.max(0,cos(18*TAU*t-2.2*sin(a)))**5
    return (.58+.36*v+.222*sin(a)+.07*cos(t*TAU*26)+.18*fleck)*(t>1.035?.63:1)
  },true,false,lip.length)
  // A line of raised nacre follows the growth edge on each side.
  for(const s of [-1,1]){
    const [px,py,pz]=local(.019*s,0,0)
    b.seed(px,py,pz,.009,.011,.009,amber,10)
    // Keep the ridge on the same rows as the flutes of the shell.
    b.surface(4,steps-8,u=>u===.5?pearl:u===.25?amber:0xa44531,(u,v)=>{
      const t=(5+(steps-8)*v)/steps,a=TAU*(1.57*t-.82)
      const w=(.025+.049*t)*(1+.041*cos(26*TAU*t))
      const cross=.077+.47*(u-.5)*sin(PI*v)**.38
      const radius=.017+.14*t**1.37+w*sin(cross)
      const lift=.008*sin(PI*u)*sin(PI*v)**.42-.0016
      return local(s*(w*cos(cross)+lift),radius*sin(a),radius*cos(a))
    },(u,v)=>.73+.32*v+.21*sin(u*PI),false,true)
  }
}

// Cross sections run from the tail inside the shell to the tip of the nose.
// Each is [reach, half-width, height of centre, vertical radius].
const mantle=[
  [-.067,.012,.005,.016],[-.045,.047,.005,.048],[-.026,.054,.004,.054],
  [-.003,.058,.001,.061],[.022,.062,-.003,.069],[.049,.069,.001,.076],
  [.078,.074,.008,.083],[.105,.079,.018,.093],[.128,.082,.028,.103],
  [.148,.084,.03,.105],[.167,.081,.03,.105],[.183,.076,.03,.101],
  [.197,.067,.03,.091],[.209,.055,.03,.077],[.219,.041,.03,.055],
  [.227,.024,.03,.033],[.231,0,.03,0]
]

// Separate, pleated rays run from a common root into a scalloped fin.
function fin(b:Clay,s:number){
  b.surface(12,5,(u,v)=>v===1?pearl:v<.4?coral:round(u*12)%4?amber:0xffec92,
    (u,v)=>{
      const lobe=sin(u*PI)*(.9-.098*cos(3*u*TAU))
      const span=v*(.47+.62*lobe)
      return [s*(.068+.059*span+.003*sin(u*3*TAU)*v),.032+.026*u+span*(.114*u-.028),
        .152-.067*span+.016*sin(v*PI)+.014*span*(u-.5)]
    },(u,v)=>.62+.33*v+.16*cos(u*TAU*3))
}

export function curlfinBody(b:Clay,eyes:Clay){
  // The cream foot flattens onto the bench under the whole body. The
  // mint cheeks rise towards the smile as the flanks turn into the nose.
  const n=mantle.length-1
  b.surface(32,n,(u,v)=>{
    const a=cos(u*TAU),row=round(n*v)
    if(row>=14)return foam
    if(a<-.7)return pearl
    if(a<-.5)return 0xffd58a
    if(a<-.37||row>=12&&a<.29+(row-12)*.16)return foam
    return a>.87?0x18878a:a>.2?lagoon:0x67d4b1
  },(u,v)=>{
    const a=u*TAU,[z,w,y,h]=mantle[round(n*v)]
    const lip=1+.086*Math.max(0,-cos(a))**3
    return [w*sin(a)*lip,Math.max(-.075,y+h*cos(a)*lip),z]
  },(u,v)=>.63+.26*v+.122*cos(u*TAU)+.082*sin(5*u*TAU+7*v)+.098*sin(v*PI),true)
  for(const s of [-1,1]){
    fin(b,s)
    b.seed(s*.036,.036,.222,.011,.006,.004,0xff8567,10,.28*s)
    for(let i=0;i<3;i++){
      const [z,w,y,h]=mantle[5+i]
      b.seed(s*w*.975,y+.188*h,z,.003,.004,.006,i===1?amber:foam,8)
    }
    // Both flexible stalks and all eye paint stay in the existing blink group.
    eyes.cord([[.03*s,-.011,0],[.038*s,.044,.02],[.052*s,.064,.035]],.009,lagoon,.73,7,7)
    eyes.seed(.052*s,.064,.035,.026,.028,.024,foam,16)
    eyes.seed(.052*s,.071,.049,.021,.022,.016,ink,16)
    eyes.seed(.052*s,.06,.059,.013,.009,.005,0x306878,12)
    eyes.seed(.046*s,.08,.063,.005,.006,.004,pearl,8)
    eyes.seed(.061*s,.066,.064,.0026,.0026,.002,pearl,6)
  }
  for(let j=-2;j<=2;j++){
    const a=j*TAU/16,r=.005-.001*abs(j)
    b.seed(.055*sin(a),.03+.077*cos(a),.209,r,r*1.42,r,amber,8,.42*j)
  }
  b.cord([[-.016,.037,.229],[0,.03,.231],[.016,.037,.229]],.0024,ink,1,8,6)
}
