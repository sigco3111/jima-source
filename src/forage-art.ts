import {Draw,V,col,lance,type Point} from './shape.ts'
import {TAU,random} from './math.ts'

// Keep the deep leaves and the split casing when a fruit is picked. The
// gold edge on each blade is the same colour as the field-book miniature.
const {sin,cos,pow,PI}=Math
function leaf(d:Draw,base:Point,a:number,l:number,h:number,width:number,light:boolean){
  const o=Array.isArray(base)?V(...base):base.clone()
  const root=light?0x30694f:0x183e42,tip=light?0xd8d548:0x80b93c
  const radial=V(cos(a),0,sin(a)),across=V(-sin(a),0,cos(a))
  const bend=(u:number,v:number)=>{
    const s=sin(PI*v),k=pow(Math.max(0,s),.69),b=2*u-1
    return o.clone().addScaledVector(radial,l*v*v)
      .addScaledVector(across,width*b*k+.033*s*sin(a*3))
      .addScaledVector(V(0,1,0),h*v+l*s*.37-width*Math.abs(b)*k*.38)
  }
  d.sheet(4,7,bend,(u,v)=>col(root).lerp(col(tip),.12+.86*v).multiplyScalar(
    u===.5?1.37:u<.5?.75:1.03))
  d.sheet(1,6,(u,v)=>bend(.5+(u-.5)*.06,v).add(V(0,.002,0)),0xb9cc57)
}
function rosette(n:number,s:number,h:number){
  const base=new Draw()
  for(let i=0;i<n;i++){
    const a=i*2.4,y=i/n,b=1-y*.75
    leaf(base,[cos(a)*.06,-.043,sin(a)*.06],a,s*b,.133+(.72*y+.23*sin(a+1))*h,s*(.15-.055*y),i%3!==0)
  }
  return base
}

// Salt in the sheaths dries to the colour of corn silk. Two separate
// stalks arch out of each clump, each tipped with overlapping seed scales.
export function reeds(){
  const base=rosette(18,.484,.96),fruit=new Draw()
  for(const s of [-1,1]){
    const curve=(v:number)=>V(s*(.047+.15*v*v),v*(s===1?.85:.714),.083*sin(v*2+s))
    fruit.stroke([curve(-.05),curve(.41),curve(.72),curve(1)],[.032,.019,.014],(u,v)=>col(0x6b8931).lerp(col(0xffcd4c),v),9,10)
    for(let j=0;j<4;j++){
      const a=j*2.4+s,v=.23+.12*j
      leaf(fruit,curve(v),a,.27-.037*j,.19,.037,true)
    }
    const tip=curve(1)
    for(let i=0;i<15;i++){
      const a=i*2.4,k=i/15,v=1-k*.52
      const root=tip.clone().add(V(k*s*.049,k*.243,0))
      const end=root.clone().add(V(v*.074*cos(a)+.033*s,.131,.068*sin(a)*v))
      lance(fruit,root,end,.059*v,[cos(a)*.041,.009,sin(a)*.041],[cos(a),0,sin(a)],i<6?0xb64b23:0xe18c20,0xffec87,5)
    }
    for(let j=0;j<5;j++){
      const a=j*2.4,last=tip.clone().add(V(.12*s+.087*cos(a),.338+.041*sin(j),.071*sin(a)))
      fruit.stroke([tip,tip.clone().add(V(.062*s,.23,0)),last],[.009,.004],0xffcf5b,5,6)
      fruit.egg(last,[.011,.024,.011],0xffe899,5,4)
    }
  }
  return {base,fruit,level:1.15}
}

export function plum(){
  const base=rosette(12,.536,.42),fruit=new Draw()
  const wood=(u:number,v:number)=>col(0x452e2b).lerp(col(0x976240),v).multiplyScalar(.89+.25*sin(TAU*u))
  base.stroke([[0,-.13,0],[-.072,.24,.024],[.026,.64,-.06],[-.061,.91,.018],[-.28,1.14,.005]],[.087,.051,.035,.026,.004],wood,9,17)
  base.stroke([[.009,.57,-.041],[.23,.711,.015],[.307,.903,.04],[.516,.992,0]],[.04,.031,.018,.003],wood,8,10)
  for(let j=0;j<19;j++){
    const a=j*2.4,u=j/19,h=j%2===0
    const p=V(h?.276+.155*u:-.134-.094*u,h?.86+.10*u:1+.11*u,0)
    leaf(base,p,a,.198+.121*sin(2*a),.125+.112*cos(a),.084,h||j%3===0)
  }
  const rand=random(131)
  for(const [x,y,z,s] of [[-.219,.858,.173,.139],[.223,.686,.199,.124],[-.111,.896,-.241,.114]]){
    const p=V(x,y,z)
    base.stroke([[x*.8,y+.203,0],[x,y+.193,z*.68],[x,y+s*.89,z]],[.011,.005],0x544320,6,6)
    fruit.egg(p,[s,1.05*s,s],(u,v,q)=>{
      const t=(q.y-y)/s
      return col(0x9e2340).lerp(col(0xff541e),.35+.45*t).lerp(col(0xffd242),Math.max(0,t*t*t+.05))
    },24,17,undefined,(q,u,v)=>{
      const k=.954+.038*cos(6*TAU*u)+.05*sin(v*PI)
      q.x*=k;q.z*=k;q.y-=s*.31*pow(v,19)
    })
    for(let j=0;j<7;j++){
      const a=j*TAU/7
      lance(fruit,[x,y+.79*s,z],[x+cos(a)*s*.67,y+1.03*s,z+sin(a)*s*.67],.023,[0,.016,0],[0,1,0],0x597825,0xcbd44b,4)
    }
    for(let j=0;j<16;j++){
      const a=rand()*TAU,e=rand()*.83
      const r=s*cos(e)*(.98+.037*cos(a*6))
      const spot=V(x+sin(a)*r,y+sin(e)*s*1.05,z+cos(a)*r)
      fruit.egg(spot,[.006,.009,.006],0xffbc4d,5,4)
    }
  }
  return {base,fruit,level:1.07}
}

// A shard returned by the tide in the blue lip of a retired shell.
// City glasscutters keep a second shell on a squat wooden plinth.
export function shard(city:boolean){
  const base=new Draw(),fruit=new Draw(),y=city?.747:.206
  if(city){
    for(let j=0;j<15;j++){
      const a=j*TAU/15,b=[.247*cos(a),.247*sin(a)]
      base.beam([b[0],-.032,b[1]],[b[0]*1.17,y,b[1]*1.17],.116,.093,j%2?0x96563a:0x874932,[cos(a),0,sin(a)])
    }
    for(const k of [.078,.129,.607,.654])base.ring([0,k,0],[0,1,0],.297+k*.045,.025,k>.52?0xb5793e:0x563730,24,6)
  }else{
    for(let j=0;j<8;j++){
      const a=j*2.4
      base.egg([.27*cos(a),.013,.29*sin(a)],[.18,.119+.06*cos(a),.147],j%2===0?0x917668:0xb59b83,9,6)
    }
  }
  base.sheet(64,11,(u,v)=>{
    const a=TAU*u,r=sin(v*1.68)*(.414+v*.026*sin(12*a))
    return [r*cos(a),y-.156+.215*v*v+sin(12*a)*v*.024,r*sin(a)*.866]
  },(u,v)=>col(0x405b7b).lerp(col(0xffdc99),v*v).multiplyScalar(.94+.19*sin(12*TAU*u)))
  for(let i=0;i<12;i++){
    const a=i*TAU/12,l=.362*cos(a),d=.289*sin(a)
    base.stroke([[0,y-.098,0],[l*.72,y+.015,d*.7],[l,y+.097,d]],[.036,.032,.009],0xe8c28a,7,6)
    base.egg([l*.87,y+.045,d*.87],[.065,.041,.072],i%2?0xeaceab:0x80b9ad,8,6)
  }
  const glass=[0x176988,0x01bcba,0x96fff2,0x20e2d6,0x58cee2,0x83efdb,0x058690]
  for(const [dx,dz,ax,az,h,r] of [[-.12,.04,-.226,.05,.321,.098],[.037,-.07,.116,-.034,.558,.151],[.044,.099,.172,.15,.227,.103]]){
    const cut=(a:number,k:number,t:number)=>V(dx+(ax-dx)*t+r*k*sin(a),y-.031+t*h,dz+(az-dz)*t+r*.81*k*cos(a))
    for(let j=0;j<7;j++){
      const a=TAU*j/7,b=TAU*(j+1)/7,t=.666+.042*sin(3*a)
      const A=cut(a,.74,0),B=cut(b,.74,0),C=cut(b,1,.666+.042*sin(3*b)),D=cut(a,1,t),E=cut(.1,.22,1)
      const c=glass[j],i=fruit.add(A,c)
      fruit.add(B,col(c).multiplyScalar(.53));fruit.add(C,c);fruit.add(D,c)
      fruit.quad(i,i+1,i+2,i+3)
      const e=fruit.add(D,glass[(j+3)%7])
      fruit.add(C,glass[(j+3)%7]);fruit.add(E,0xebffe5)
      fruit.indices.push(e,e+1,e+2)
      fruit.stroke([D,E],[.005,.002],0xf5f2b8,4,2)
    }
  }
  return {base,fruit,level:y+.559}
}
