import {ShapeUtils,Vector2,type Group,type Vector3} from 'three'
import {Draw,V,tint,col,lance,material} from './shape.ts'
import {line,arc,up} from './settlement-craft.ts'
import {smooth,TAU,random} from './math.ts'
import {crownleaf,porchHeight,pitch} from './leaf-stair-path.ts'

const {sin,cos,PI,max,min}=Math
const {start,landing,end,rise}=crownleaf
const bark=0x62363a,cinnamon=0xb67041
export const ray=(a:number,r:number,y:number)=>V(sin(a)*r,y,-cos(a)*r)
const offset=(p:Vector3,a:number,r:number,y:number)=>ray(a,r,y).add(p)
const timber=(u:number,v:number)=>col(bark).lerp(col(cinnamon),.32+.31*cos(TAU*4*u+.76*sin(4*v))+.26*v)

export function daisies(d:Draw,p:Vector3,r:number,angle:number){
  const n=ray(angle,.75,.66)
  const u=ray(angle+PI/2,1,0),v=V().crossVectors(n,u)
  for(let i=0;i<5;i++){
    const a=TAU*i/5+.2
    d.sheet(2,2,(x,y)=>{
      const h=.05+y*.97,w=(x-.5)*(y===.5?1.18:y?.45:.1)
      return p.clone().addScaledVector(u,r*(h*cos(a)-w*sin(a))).addScaledVector(v,r*(h*sin(a)+w*cos(a)))
        .addScaledVector(n,r*(.22*y+.14*sin(x*PI)))
    },(_,y)=>tint(0xfff5d0,.67+.44*y))
  }
  d.egg(p.clone().addScaledVector(n,.22*r),[.32*r,.32*r,.32*r],0xffb32b,6,3)
}

// Opposite leaves part along a drooping stem to frame the porch arches.
export function garland(d:Draw,p:Vector3,size:number,a:number,flower=true){
  const n=Math.max(3,Math.ceil(size*4.4))
  const at=(t:number)=>offset(p,a+PI/2,.058*sin(t*8.1),-size*t).add(ray(a,.15*sin(t*PI),0))
  line(d,arc(n,at),.023,0x598437)
  for(let i=0;i<n;i++){
    const t=i/n,b=at(t),s=i%2?1:-1
    const tip=offset(b,a+1.15*s,.27-.124*t,-.32+.04*sin(i))
    lance(d,b,tip,.116-.049*t,V(0,.011,0),ray(a,1,0),i%2?0x438539:0x609830,0xf3df51,3)
  }
  if(flower)daisies(d,at(.39),.121,a)
}

// Coppiced boughs form hollow, scalloped crowns. The downturned fans
// underneath break the edge into leaflets as seen from the path below.
function canopy(d:Draw,fine:Draw,p:Vector3,r:number,angle:number){
  const low=col(0x245a42),mid=col(0x689734),top=col(0xe0d13b)
  const shade=(u:number,v:number)=>v<.58?low.clone().lerp(mid,v/.58):mid.clone().lerp(top,(v-.58)/.42)
  for(let i=0;i<5;i++){
    const a=angle+i*2.4,s=i?.57:.87
    const b=i?offset(p,a,r*.592,.22*r*sin(a*.7)):p
    d.egg(b,[r*s,r*s*.621,r*s],shade,8,5,undefined,(v,u,t)=>{
      const q=TAU*u+angle
      v.multiplyScalar(1+.143*cos(4*q+t)*sin(t*PI));v.y+=.119*r*sin(q*3)*sin(PI*t)
    })
    for(let j=0;j<8;j++){
      const u=a+(j-3.5)*.42
      const foot=offset(b,u,r*s*.655,.041*r)
      const tip=offset(b,u,r*s*(1.24+.22*cos(j)),r*(-.077+.31*sin(j*2.56)))
      lance(fine,foot,tip,r*s*.181,V(0,r*s*.104,0),up,0x548134,j%2?0xd5cd3e:0x9bbb2a,3)
    }
  }
}

function fringe(d:Draw,p:Vector3,a:number,size:number,flowers:boolean){
  for(let j=0;j<7;j++){
    const b=a+1.93*sin(j*2.31),k=size*(.62+.41*cos(4*j))
    const tip=offset(p,b,k*.81,.28*k+.22*size)
    lance(d,p,tip,.137*size,V(0,k*.28,0),up,0x347a40,j%3?0xadd438:0xffcf40,4)
  }
  if(flowers){
    for(let j=0;j<3;j++){
      const b=offset(p,a+j*1.34-.92,size*.281,.317*size+.094*j)
      line(d,[p,b],.018,0x539332)
      daisies(d,b,(j===1?.158:.111)*size,a+.53*j)
    }
  }
}

// Fold an irregular perforated lamina around an arcing midrib. The small
// teardrop windows are true holes, including when viewed from below.
function crownFan(d:Draw,p:Vector3,a:number,span:number,lift:number,side:number){
  const contour:Vector2[]=[],holes:Vector2[][]=[]
  for(const s of [-1,1]){
    for(let i=0;i<21;i++){
      const j=s<0?i:21-i,u=j/21
      const cleft=j%4===1?.4:1
      contour.push(new Vector2(u,s*Math.pow(sin(PI*u),.64)*cleft))
    }
    for(let i=0;i<3;i++){
      const u=.339+.188*i
      holes.push(Array.from({length:10},(_,k)=>{
        const w=k*TAU/10
        return new Vector2(u+.034*cos(w)+.019*sin(w),s*(.273+.123*sin(w)))
      }))
    }
  }
  const at=(u:number,v:number)=>offset(p,a+side*PI*.5,u*span,
    lift*u+span*(.366*sin(PI*u)+.261*v)).add(ray(a,span*(.207*u-.088*Math.abs(v)),0))
  const faces=ShapeUtils.triangulateShape(contour,holes)
  const vertices=[...contour,...holes.flat()]
  const start=d.count
  for(const {x:u,y:v} of vertices){
    const c=col(side===1?0xb97436:0x3e8c42).lerp(col(0xffca36),.21+.484*u+.22*v)
    d.add(at(u,v),c,u,v)
  }
  for(const [a,b,c] of faces)d.indices.push(start+a,start+b,start+c)
  line(d,arc(14,u=>at(u,0)),.027,0xffd45b,5)
  const rim=contour.map(q=>at(q.x,q.y))
  line(d,[...rim,rim[0]],.015,0xeac450)
  for(const loop of holes){
    const edge=loop.map(q=>at(q.x,q.y))
    line(d,[...edge,edge[0]],.009,0xffdb70)
  }
}

export function orchardTree(parent:Group,details:Group){
  const d=new Draw(),leaf=new Draw(),fine=new Draw(),under=new Draw(),rand=random(810172)
  // The flutes twist up the trunk and split into branch saddles.
  const heart=(y:number)=>V(.177*sin(.75*y),y,.193*cos(y*.53))
  const radius=(y:number)=>1.62-.041*y-.19*sin(.49*y)-.53*smooth(7.8,12.8,y)
  d.sheet(33,23,(u,v)=>{
    const y=v*13.4-.36,a=u*TAU+y*.17
    return offset(heart(y),a,radius(y)+.126*sin(9*a-y),0)
  },(u,v)=>tint(0xb46d3c,.58+.19*sin(u*TAU*11)+.12*v))
  for(let i=0;i<12;i++){
    const a=i*TAU/12,top=8.9+3*rand()
    const path=(t:number)=>{
      const y=-.53+top*t
      return offset(heart(y),a+t*1.89+.17*sin(a*3+t*6),radius(y)-.093,0)
    }
    d.stroke(arc(7,path),t=>.41-.27*t,timber,8,14)
    for(const s of [-1,1]){
      const ridge=arc(13,t=>offset(path(t),a+t*1.81+s*.28,.392-.27*t,0))
      line(under,ridge,s===1?.034:.017,s===1?0xd28242:0x744137)
    }
  }
  // A bank of buttress roots closes the underside of the stairs.
  // Each one stays below its own tread and outside the next footprint.
  const height=(a:number)=>max(-.3,min(porchHeight,(a-start)/pitch*rise)-.45)
  const root=(a:number,t:number)=>{
    const high=height(a)
    const r=1.34+t*(3.28+.95*smooth(landing-.061,landing+.138,a))
    return ray(a,r,high*(1-.24*t-.76*t**5)-.35*t)
  }
  d.sheet(68,8,(u,v)=>root(start+(end-start)*u,v),
    (u,v)=>tint(0x884633,.42+.21*cos(21*u*TAU)+.24*v),undefined,true)
  for(let i=0;i<25;i++){
    const a=start+.126+i*(end-start-.163)/24
    const span=height(a)
    const path=arc(6,t=>root(a+.103*t*(1-t),t))
    const size=Math.min(.387,.136+.133*span)
    d.stroke(path,t=>size*(1-.34*t),timber,7,9)
    const r=a<landing?4.53:5.49
    const q=ray(a,r,.146)
    if(a>start+.31){
      leaf.egg(q,[.341,.241,.388],i%2?0x97ad37:0x567e30,7,4)
      fringe(under,q,a,.55+.4*rand(),i%4===1)
    }
    if(i%3===2){
      const m=root(a,.73)
      garland(under,m,Math.max(.38,m.y-.24),a,false)
    }
  }
  // Long shoulders flare directly under the balcony and sweep down into
  // the arch roots. The seed sits clear of their north-facing recess.
  for(let i=0;i<4;i++){
    const a=landing+.17+i*.353
    d.stroke([ray(a,1.03,6.1),ray(a-.08,3.29,4.7),ray(a+.03,4.77,3.11),
      ray(a,5.21,1.17),ray(a+.03,5.78,-.26)],[.572,.518,.451,.377,.304],timber,8,13)
  }
  // Close the end grain of the outer roots and carry the climbing vines
  // to the arch where the seed is cradled.
  d.sheet(8,3,(u,v)=>{
    const q=root(end,u)
    return V(q.x,q.y*v-.038,q.z)
  },(u,v)=>tint(bark,.64+.26*v))
  for(let i=0;i<9;i++){
    const a=end+.027,r=2.16+i*.421
    const q=ray(a,r,.168+.11*sin(i*2.54))
    leaf.egg(q,[.467,.359,.519],i%2?0x779829:0x638832,7,4)
    fringe(under,q,a,.72+.34*rand(),i%3===1)
    if(i%2===1){
      const top=ray(a+.034,r,4.181-.228*i)
      garland(under,top,top.y-.241,a+1.39,true)
    }
  }
  const crown=ray(.242,1.789,3.161)
  for(const s of [-1,1]){
    const p=crown.clone().add(V(0,s*.13,0))
    crownFan(under,p,.242,1.57,s===1?.679:.118,s)
    crownFan(under,p,.242,.948,1.395,s)
    const hook=offset(p,.242+s*1.36,1.08,-.295)
    d.stroke([p,offset(p,.242+s*1.23,.793,.114),hook],[.071,.054,.029],0xa66f31,5,6)
    for(let j=0;j<3;j++){
      const q=offset(hook,j*TAU/3,.164,-.116-.057*j)
      line(under,[hook,q],.021,0xc18531)
      under.egg(q,[.122,.154,.127],0xc44524,8,5)
      for(let k=0;k<14;k++){
        const angle=TAU*k/14
        line(under,[offset(q,angle,.105,0),offset(q,angle,.157,.065*sin(k*3.6))],.015,0xf09531)
      }
    }
  }
  // Ferns growing from seams in the forward roots soften the sills
  // without putting a stalk or a flower in the flight.
  for(let i=0;i<12;i++){
    const a=landing+.16+i*.112
    const h=.45+2.67*rand()
    const q=ray(a,5.45-.171*h,h)
    const right=ray(a+1.47,1,0)
    for(let j=0;j<5;j++){
      const p=q.clone().addScaledVector(right,(j-2)*.129).add(ray(a,.039*j,-.087*j+.144*sin(12*i+j)))
      const size=.147+.067*cos(i*3.12+j)
      leaf.egg(p,[size*1.61,size,size*1.47],j%2?0x7a9729:0x91a938,7,4)
      if(j===0)fringe(under,p,a,.724,i%3===1)
    }
  }
  for(const a of [-.172,.211,.451]){
    d.stroke([ray(a+.49,1.53,4.55),ray(a+.03,1.65,2.71),ray(a,1.714,1.56),
      ray(a-.058,2.127,.31),ray(a,2.26,-.19)],[.294,.417,.388,.233,.129],timber,8,10)
  }
  // Canopies are lifted above the south stair and the westward sightline.
  for(let i=0;i<9;i++){
    const a=.31+i*TAU/9,r=4.94+1.14*rand()
    const y=(a>4.4?11.51:a<1.1?10.67:8.52)+rand()*1.41
    const fork=ray(a-.277,1.57,y-1.83)
    const p=ray(a,r,y)
    d.stroke([heart(y-4.64),fork,ray(a+.107,r*.71,y-1.1),p],[.711,.456,.291,.066],timber,8,11)
    canopy(leaf,fine,p,1.57+rand()*.746,a)
    const s=offset(p,a+1.955,1.926,1.19)
    d.stroke([fork,ray(a+.227,r*.76,y+.08),s],[.293,.168,.055],timber,6,6)
    canopy(leaf,fine,s,1.28+rand()*.37,a)
    if(i<5)garland(under,offset(p,a,.52,-.58),1.24+.87*rand(),a)
  }
  canopy(leaf,fine,V(0,12.25,0),3.14,0)
  for(let i=0;i<9;i++){
    const a=i*TAU/9
    const h=6.82+3.79*rand()
    fringe(under,ray(a,1.31,h),a,1.29,i%2===1)
    garland(under,ray(a,1.58,h),1.13+1.37*rand(),a)
  }
  // Roadside moss, white flower clumps and leaf fans at the seed.
  for(let i=0;i<8;i++){
    const a=-.178+.126*i
    const p=ray(a,2.073,.081)
    leaf.egg(p,[.256,.261,.311],i%2?0x849529:0x758a2c,7,4)
    fringe(under,p,a,.536+rand()*.178,i%3===1)
  }
  const barkPaint=material('paint')
  barkPaint.name='bark'
  d.build(parent,barkPaint).name='Crownleaf · woven roots'
  leaf.build(parent,'paint',true,false).name='Crownleaf · orchard canopy'
  fine.build(details,'paint',false,false).name='Crownleaf · tips'
  under.build(details,'paint',false,true).name='Crownleaf · flower banks'
}
