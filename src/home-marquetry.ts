import {Draw,V,col,tint,type Hue} from './shape.ts'
import {TAU,mix} from './math.ts'

const {PI,sin,cos}=Math
const brass=0xd59042,flax=0xffecb2

// Two faces of the same arched lid. The brass straps and their nails are
// pressed to the crown. On the reverse the landscape follows the lining.
const arch=(x:number,z:number,offset=0)=>V(x,.086+.122*sin(PI*z/.735)+offset,z)

// Turned rivets and small beads of enamel, all of them seated against a
// vertical panel. The highlight runs across the upper left of the bevel.
export function tack(d:Draw,x:number,y:number,z:number,r:number,finish:number){
  const k=d.add(V(x,y,z+.47*r),tint(finish,1.24))
  for(let i=0;i<=10;i++){
    const a=TAU*i/10,q=d.add(V(x+r*cos(a),y+r*sin(a),z),tint(finish,.74+.41*sin(a-.36)))
    if(i)d.indices.push(k,q-1,q)
  }
}

// Scalloped shell grounds for the paired family marks. These are fixed
// to the long face below the hasp, away from the moving lid and pull.
export function familyMark(d:Draw,x:number,paint:number[],id:number){
  const [dark,main,light,band,dye]=paint
  const profile=[[0,.383,main],[.71,.383,dark],[.78,.385,main],[.81,.389,band],
    [.85,.389,brass],[.89,.385,main],[.97,.382,dark],[1,.377,dark]]
  const lobes=[8,12,5,6][id]
  d.sheet(48,profile.length-1,(u,v)=>{
    const a=TAU*u,[r,z]=profile[Math.round(v*(profile.length-1))]
    const rim=r*(.972+.028*cos(lobes*a))
    return [x+.17*rim*sin(a),.357+.15*rim*cos(a),z]
  },(u,v)=>tint(profile[Math.round(v*(profile.length-1))][2],.96+.24*cos(TAU*u+.41)-.14*sin(TAU*3*u)))
  const petal=(a:number,length:number,width:number,tone:number,tip:number,turn=0)=>{
    d.sheet(4,6,(u,v)=>{
      const r=.014+length*v,t=(2*u-1)*width*sin(PI*v)**.73
      const b=a+turn*v*v
      return [x+r*sin(b)+t*cos(b),.357+r*cos(b)-t*sin(b),.389+.008*sin(PI*v)*(1-.76*Math.abs(2*u-1))]
    },(u,v)=>col(tone).lerp(col(tip),v).multiplyScalar(.78+.32*sin(u*PI)+.16*u))
  }
  if(id===3){
    // A pair of billowing sails stitched to one mast over a curling wave.
    for(const s of [-1,1]){
      d.sheet(4,4,(u,v)=>[x+s*(.008+u*(1-v)*.087+.013*sin(PI*v)),
        .323+v*(s<0?.083:.129),.388+.014*sin(PI*u)*sin(PI*v)],
        (u,v)=>tint(s<0?dye:flax,.74+.31*sin(PI*u)+.13*v),undefined,s<0)
      d.sheet(12,1,(u,v)=>[x+.095*s*u,.306+.01*cos(7*u)+.01*v,.392],light)
    }
    d.stroke([[x,.31,.391],[x,.461,.391]],.004,band,5,1)
    return
  }
  const n=[8,12,5][id]
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    if(id===2)petal(a,.095,.039,dye,flax,.25)
    else petal(a,i%2?.067:.09,id===0?.022:.015,i%2?main:brass,i%2?light:flax)
    if(id===1&&i%2===1||id===0&&i%2===0)continue
    tack(d,x+.105*sin(a),.357+.096*cos(a),.389,.007,band)
  }
  tack(d,x,.357,.397,.031,band)
  tack(d,x,.357,.407,.019,id===2?brass:dye)
  tack(d,x-.005,.363,.416,.005,flax)
}

function inlet(d:Draw,paint:number[],id:number){
  const [dark,main,foam,band]=paint
  const on=(x:number,z:number,layer=0)=>arch(x,z,-.047-.0023*layer)
  // The tide turns under the sun. The distant floating islands disappear
  // into warm mist behind two cooler headlands in the foreground.
  const horizon=.343,sun=[-.168,.092,-.09,.156][id],width=.674
  const sky=col(0xffbf70),high=col(main),water=col(0x278d8f)
  d.sheet(6,10,(u,v)=>on((2*u-1)*width,mix(horizon,.629,v)),
    (u,v)=>sky.clone().lerp(high,v**1.36).lerp(col(flax),.37*(1-v)*sin(PI*u)))
  d.sheet(6,8,(u,v)=>on((2*u-1)*width,mix(.105,horizon,v)),
    (u,v)=>col(dark).lerp(water,v).lerp(col(foam),.4*v**5))
  const disk=(x:number,y:number,r:number,c:Hue,layer:number)=>{
    d.sheet(28,3,(u,v)=>on(x+r*v*cos(TAU*u),y+r*v*sin(TAU*u),layer),
      (_,v)=>tint(c,1.17-.17*v),undefined,true)
  }
  disk(sun,.442,.093,0xffda6e,1)
  disk(sun,.442,.081,flax,2)
  for(const s of [-1,1]){
    for(const near of [0,1]){
      const r=near?.428:width
      d.sheet(39,3,(u,v)=>{
        const ridge=.113+.048*cos(13*u+id+s+near)+.022*cos(29*u+s)+.014*cos(61*u)
        const low=horizon-.027*near
        return on(s*(width-r*u),low+v*(1-u)**.58*ridge,3+near)
      },(u,v)=>col(near?dark:main).lerp(col(near?main:foam),.18+.33*v+.34*u).multiplyScalar(near?.89:1),undefined,s>0)
    }
    // Two wings, their tips curling away from the wind.
    for(let j=0;j<3;j++){
      const x=sun+(sun<0?1:-1)*(.146+.078*j)
      d.sheet(6,1,(u,v)=>on(x+s*.048*u*(1-.137*j),.489+.034*j+.028*sin(2*u)+.009*(1-u)*v,5),
        dark,undefined,s<0)
    }
  }
  for(let i=0;i<18;i++){
    const z=.335-.0119*i,x=sun+.056*sin(i*17)
    d.sheet(10,1,(u,v)=>on(x+(.043+.129*(1-i/18))*(2*u-1),z+.008*v*sin(PI*u),6),
      i%3?band:flax)
  }
  for(let i=0;i<3;i++){
    d.sheet(56,2,(u,v)=>on(width*(2*u-1),.142+.047*i+.019*cos(5*TAU*u+1.8*i)+.007*v,7),
      (u,v)=>tint(i===2?foam:main,.63+.42*sin(u*28+i)+.26*v))
  }
  for(const s of [-1,1]){
    d.sheet(1,24,(u,v)=>on(s*(width+.011*u),.094+.546*v,1),band)
    d.sheet(1,1,(u,v)=>on(.685*(2*u-1),s>0?.629+.011*v:.094+.011*v,1),band)
    d.sheet(4,24,(u,v)=>on(s*(.697+.067*u),.046+v*.646,1+2*sin(PI*u)),
      u=>tint(main,.47+.67*sin(PI*u)))
    for(const z of [.114,.618])d.egg(on(s*.731,z,3),[.019,.012,.019],brass,8,4)
  }
}

// A shell star assembled from alternate strips of ivory and amber.
function windRose(d:Draw,paint:number[]){
  const [dark,main,light,band,dye]=paint
  for(const [inner,outer,colour] of [[.202,.215,dark],[.194,.202,band],[.16,.194,main],[0,.16,dark]]){
    d.sheet(40,inner?1:5,(u,v)=>{
      const r=mix(inner,outer,v)
      return arch(r*sin(TAU*u),.367+r*cos(TAU*u),.005)
    },(u,v)=>tint(colour,.84+.143*v+.12*sin(5*TAU*u)),undefined,true)
  }
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    if(i%2){
      d.egg(arch(.18*sin(a),.367+.18*cos(a),.006),[.008,.008,.008],light,6,3)
      continue
    }
    const radius=i%4?.134:.249
    d.sheet(2,9,(u,v)=>{
      const r=.044+v*(radius-.044),w=.039*(1-v)*(2*u-1)
      return arch(r*sin(a)+w*cos(a),.367+r*cos(a)-w*sin(a),.01+.005*sin(PI*u))
    },u=>u===0?brass:u===1?band:flax,undefined,true)
  }
  d.egg(arch(0,.367,.012),[.066,.019,.066],band,18,6)
  d.egg(arch(0,.367,.021),[.047,.022,.047],(_,v)=>tint(dye,.58+.95*v),16,6)
  d.egg(arch(-.017,.352,.039),[.013,.004,.009],flax,8,4)
}

export function chestLid(wood:Draw,d:Draw,paint:number[],id:number){
  const [dark,main,light,band]=paint
  // Chamfer the two long edges of each stave. The heights of adjacent
  // edges agree, including where the two binding straps round the ends.
  for(let i=0;i<8;i++){
    const edge=[0,.054,.5,.946,1]
    wood.sheet(8,4,(u,v)=>arch(.819*(2*u-1),.735*(i+edge[v*4])/8,v===0||v===1?-.005:0),
      (u,v)=>tint(i%2?0xc97c42:0xb96537,(v===0||v===1?.49:1.08)-.32*(2*u-1)**4),
      (u,v)=>[.56*u+.015*i,.218*i+.102*v],true)
  }
  d.sheet(4,32,(u,v)=>arch(.819*(2*u-1),.735*v,-.044),dark)
  for(const s of [-1,1]){
    // Shoulder and end frame, with a gold thread let into the raised lip.
    const z=s<0?0:.735
    d.sheet(32,1,(u,v)=>arch(.819*s,.735*u).multiply(V(1,v,1)),main,undefined,s>0)
    d.beam([-.82,.041,z],[.82,.041,z],.048,.082,dark)
    d.beam([-.819,.029,z+.024*s],[.819,.029,z+.024*s],.007,.013,band)
    d.stroke([[.53*s,0,0],[.71*s,0,0]],.044,brass,10,1)
    for(const end of [true,false]){
      const x=s*(end?.789:.559),w=end?.036:.052
      // Turn the strap over the frame to hide the end grain. Keep the
      // width at the turn identical to the one on the fixed chest.
      d.sheet(8,21,(u,v)=>{
        const lift=[-.012,.008,.014,.014,.017,.014,.014,.008,-.012][u*8]
        const i=Math.round(21*v)
        if(i<18)return arch(x+w*(2*u-1),.735*i/17,lift)
        const a=(i-17)*PI/6
        const y=i===21?.003:.063+(.023+lift)*cos(a)
        return V(x+w*(2*u-1),y,.735+(.023+lift)*sin(Math.min(PI/2,a)))
      },(u,v)=>tint(u===.5?band:u===.25||u===.75?main:dark,.88+.3*sin(PI*v)),undefined,true)
      for(const z of [.054,.366,.681]){
        const p=arch(x,z,.017)
        d.egg(p,[.019,.013,.019],(_,v)=>tint(brass,.78+v),9,5)
      }
    }
    // The run from the binding to the compass star.
    for(const side of [-1,1]){
      d.sheet(20,2,(u,v)=>arch(s*(.247+.243*u),.367+side*(.034+.056*sin(u*PI*1.36)+.023*v*sin(PI*u)),.0025),
        (_,v)=>v===.5?flax:light)
    }
  }
  windRose(d,paint)
  inlet(d,paint,id)
  d.beam([-.081,.039,.762],[.081,.039,.762],.015,.076,brass)
  d.egg([0,.044,.768],[.046,.041,.015],band,12,7)
}
