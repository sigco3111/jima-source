import {Group,Quaternion} from 'three'
import {Draw,V,at,col,tint,vec,type Point} from './shape.ts'
import {TAU,random,smooth} from './math.ts'

const {sin,cos,PI,abs,max}=Math
const ivory=0xffdfaa,oat=0xe6b77b,umber=0x65422d,olive=0x98992e
const up=V(0,1,0)

// Overlapping guard hairs follow the cheek, ruff and haunch. Fold the
// lock into a shallow ridge, taper and shade it back into the coat.
function lock(d:Draw,base:Point,end:Point,normal:Point,w:number,c:number){
  const p=vec(base),q=vec(end),n=vec(normal).normalize()
  const side=V().crossVectors(n,q.clone().sub(p)).normalize()
  d.sheet(2,3,(u,v)=>p.clone().lerp(q,v).addScaledVector(side,(2*u-1)*w*(1-v*v))
    .addScaledVector(n,(.54-abs(u-.5)*.46)*sin(PI*v)*w),
    (u,v)=>tint(c,(u===.5?1.03:.89)*(.93+.17*v)))
}

function foot(d:Draw,x:number,z:number,front:boolean){
  const toe=front?-.156:.03,facing=(front?-.783:-1.043)+(z<0?-.41:.018)
  const rot=new Quaternion().setFromAxisAngle(up,facing)
  const sole=V(x+toe,.128,z+.052)
  d.stroke([[x,.756,z-.084],[x+(front?.031:.135),.59,z-.062],[x+(front?-.07:.11),.352,z],[x+toe,.131,z+.012]],
    front?[.308,.281,.204,.172]:[.248,.29,.208,.157],(u,v,p)=>{
      const color=col(0xffdda4).lerp(col(0xb77d4b),smooth(.46,.98,p.y))
      return color.lerp(col(olive),smooth(.51,.645,p.y+.053*sin(33*p.x+14*p.z)))
    },17,8,.92)
  d.egg(sole,[.236,.149,.259],(u,v)=>col(0xcc915c).lerp(col(ivory),smooth(.1,.63,v)),16,9,rot,
    p=>{p.y=max(-.126,p.y)})
  for(let i=-1;i<=1;i++){
    const digit=V(i*.139,-.036,.17-.035*abs(i)).applyQuaternion(rot).add(sole)
    d.egg(digit,[.093,.099,.155],(u,v)=>tint(ivory,.57+.57*v),10,6,rot,p=>{p.y=max(-.089,p.y)})
    const claw=digit.clone().add(V(i*.019,-.022,.123).applyQuaternion(rot))
    d.stroke([claw,claw.clone().add(V(.01*i,-.003,.036).applyQuaternion(rot)),
      claw.clone().add(V(.02*i,-.048,.075).applyQuaternion(rot))],[.029,.024,.003],
      (u,v)=>col(umber).lerp(col(0xffd093),v),6,4)
  }
}

export function coat(d:Draw){
  const rng=random(840)
  d.egg([0,.612,0],[1.219,.395,.747],(u,v,p)=>{
    const fringe=smooth(.486,.68,p.y+.023*cos(p.x*36)+.041*sin(p.z*26+19*p.x))
    return col(ivory).lerp(col(olive),fringe).multiplyScalar(.53+.44*sin(PI*v))
  },38,15)
  for(const s of [-1,1]){
    foot(d,-.765,s*.467,true)
    foot(d,.867,s*.388,false)
    for(let j=0;j<33;j++){
      const a=PI*j/32,t=.053*rng(),n=V(cos(a),.09,s*sin(a))
      const p=V(1.184*cos(a),.72+t,s*.729*sin(a))
      const q=p.clone().add(V(.063+.077*rng()+.048*n.x,-.119-.149*rng(),n.z*.048))
      lock(d,p,q,n,.045+rng()*.058,j%4?olive:0xb3ae35)
      p.y-=.198
      p.z*=.944
      lock(d,p,p.clone().add(V(.097+.064*rng(),-.082-rng()*.113,n.z*.03)),n,.06+rng()*.05,j%5?ivory:oat)
    }
  }
  // Scapula lifts into a short broad neck. A loose bib hides its join
  // even when the animal turns to watch someone approach from the side.
  d.stroke([[-.585,.61,.19],[-.958,.65,.403],[-1.173,.799,.636],[-1.315,.981,.787]],
    [.422,.407,.332,.279],(u,v,p)=>col(ivory).lerp(col(olive),smooth(.78,1.086,p.y)),20,10)
  for(let j=0;j<21;j++){
    const a=j*TAU/21,n=V(sin(a),.23,cos(a))
    const p=V(-1.181+.302*n.x,.867,.641+.326*n.z)
    const q=p.clone().add(V(.097+n.x*.027,-.286-rng()*.117,-.1+.014*n.z))
    lock(d,p,q,n,.087, j%4?ivory:oat)
    p.y-=.187
    p.x+=.027
    lock(d,p,p.clone().add(V(.095,-.157-rng()*.112,-.088)),n,.065,j%3?0xffecbf:ivory)
  }
  // A short, brush-like tail projects beyond the last protecting plate.
  d.stroke([[.817,.73,-.124],[1.156,.689,-.176],[1.328,.537,-.187],[1.332,.339,-.153]],
    [.242,.219,.153,.047],(u,v)=>col(0x835036).lerp(col(oat),v),12,7)
  for(let j=0;j<12;j++){
    const n=V(sin(j*TAU/12),0,cos(j*TAU/12))
    const p=V(1.181,.702,-.173).addScaledVector(n,.192)
    lock(d,p,p.clone().add(V(.174-.055*n.x,-.317-rng()*.138,.032-.049*n.z)),n,.088,j%2?oat:0xb07840)
  }
}

// Broad triangular ears fold outwards like a pair of fired leaves.
// Dark inner fur is visible beneath the tawny, light-catching rim.
function ear(d:Draw,s:number){
  const wing=(a:number,t:number)=>{
    const x=.139+.309*t+.192*sin(PI*t)
    const w=(1-t)**.69*(.773+.651*sin(PI*t))
    const y=.162-.284*t*t+.129*sin(PI*t)
    return V(s*(x+.068*w*sin(a)),y+.116*w*(sin(a)-.67*cos(a)),.027+.219*w*cos(a)+.209*t)
  }
  d.sheet(18,12,(u,v)=>wing(u*TAU,v),(u,v,p)=>{
    const coat=sin(u*TAU)+.49*cos(u*TAU)
    const grain=.21*sin(p.y*63+14*p.x)+.19*sin(p.x*62+p.z*34)
    return col(0x873c22).lerp(col(0xf57532),smooth(-.383,.233,coat))
      .lerp(col(0xffbf61),smooth(.87,1.06,coat)).multiplyScalar(.88+grain)
  })
  for(const a of [.11,1.736,3.102]){
    const pts=Array.from({length:10},(_,i)=>wing(a,i/9))
    d.stroke(pts,[.012,.026,.021,.006],a===1.736?0xffbc69:0xff913e,6,9)
  }
}

export function badger(root:Group){
  const neck=at(root,[-1.376,1.003,.806])
  const d=new Draw(),eyes=new Draw(),ears=new Draw(),rng=random(494)
  const crown=(x:number,y:number,z:number)=>{
    const tuft=y+.021*sin(35*x+13*z)+.014*cos(z*41)
    const stripe=.061*sin(x*75+z*39)+.048*cos(x*39-y*72)
    return col(ivory).lerp(col(olive),smooth(-.108,-.061,tuft))
      .lerp(col(0xb1af3c),smooth(.046,.267,y)).multiplyScalar(1+stripe)
  }
  const seam=d.count
  d.egg([0,0,.019],[.387,.352,.384],(u,v,p)=>crown(p.x,p.y,p.z),36,22,undefined,p=>{
    p.x*=1-.22*p.y-.24*max(0,p.z)
    p.y-=.053*max(0,p.z)
  })
  d.egg([0,-.134,.278],[.237,.144,.187],ivory,17,10)
  for(const s of [-1,1]){
    ear(ears,s)
    const q=new Quaternion().setFromAxisAngle(up,s*.522)
    const spot=(x:number,y:number,z:number)=>V(s*x,y,z).applyQuaternion(q).add(V(s*.206,0,.321))
    d.stroke([spot(-.061,.114,-.037),spot(0,.114,-.031),spot(.067,.091,-.029)],
      [.002,.014,.003],0xb8b744,5,7)
    const oval=(x:number,y:number,z:number,w:number,h:number,r:number,c:number)=>
      eyes.egg(spot(x,y,z),[w,h,r],c,w>.03?12:8,w>.03?8:5,q)
    oval(0,.019,.005,.06,.069,.033,0x573520)
    oval(0,.022,.013,.053,.059,.035,0x301f20)
    oval(.003,.005,.027,.045,.038,.022,0x8b451f)
    oval(0,.023,.031,.043,.045,.024,0x1c1922)
    oval(-.019,.044,.053,.014,.015,.009,0xfff3d2)
    oval(.022,.006,.051,.005,.006,.005,0xffc047)
    eyes.stroke([spot(.034,.061,.019),spot(.057,.038,.007),spot(.073,.025,-.014)],
      [.005,.01,.002],0x3a2220,5,6)
    // The cream lower cheek turns into a pale bib below the mouth.
    for(let j=0;j<11;j++){
      const a=j/11*1.56+.458,n=V(s*sin(a),-.07,cos(a))
      const p=V(.362*n.x,-.074-.021*rng(),.344*n.z+.022)
      lock(d,p,p.clone().add(V(.008*s,-.147-rng()*.09,-.097)),n,.047,j%3?ivory:0xffedbf)
    }
    d.egg([s*.076,-.079,.408],[.121,.084,.089],(u,v,p)=>
      col(0xb0a63c).lerp(col(olive),smooth(-.115,-.007,p.y)),17,9,q)
    d.stroke([[0,-.138,.472],[s*.069,-.154,.46],[s*.146,-.124,.432]],
      [.006,.007,.002],0x5c3021,6,8)
    for(let i=0;i<4;i++){
      const y=-.078-.013*i,top=-.072-.044*i
      const base=V(s*(.091+.007*i),y,.464-i*.01)
      d.egg(base.clone().add(V(0,0,.012)),[.007,.007,.008],0x6c5829,6,3)
      d.stroke([base,[s*.189,y+.006-.012*i,.524],[s*(.325+i*.017),top-.011,.568],
        [s*(.491+.041*sin(i)),top-.062-.035*i,.592-.021*i]],
        [.004,.005,.0045,.001],0xfffbd3,5,10)
    }
  }
  d.egg([0,-.039,.49],[.076,.049,.037],(u,v)=>col(0x442722).lerp(col(0x715629),v),
    14,8,undefined,p=>{p.x*=1+7*p.y})
  for(const s of [-1,1])d.egg([s*.038,-.039,.515],[.016,.009,.009],0x362423,7,4)
  for(let i=-5;i<=5;i++){
    const x=i*.029,z=.41-.4*x*x
    const p=V(x,-.219,z)
    lock(d,p,V(.98*x,-.266-.021*rng(),z-.111),[x,-.12,1],.027,i%3?ivory:0xffedc4)
  }
  d.stroke([[0,-.072,.491],[0,-.139,.474]],.006,0x633a23,5,3)
  const mask=d.build(neck)
  mask.name='Cinderback · honey mask'
  const normal=mask.geometry.attributes.normal
  for(let j=0;j<=22;j++){
    const a=seam+j*37,b=a+36
    const n=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize()
    normal.setXYZ(a,n.x,n.y,n.z)
    normal.setXYZ(b,n.x,n.y,n.z)
  }
  const frills=ears.build(neck)
  frills.name='Cinderback · folded ears'
  const gaze=eyes.build(neck,'ink',false,false)
  gaze.name='Cinderback · blinking eyes'
  return {neck,ears:frills,gaze}
}
