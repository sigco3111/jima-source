import {V,col,tint,type Draw,type Hue} from './shape.ts'
import {TAU,random} from './math.ts'
import {turn,type Marks} from './luma-draw.ts'
import {gateFeet,opening,type LumaLot} from './luma-plan.ts'

const {sin,cos,PI}=Math
type Point=ReturnType<typeof V>
type Dice=()=>number

// A folded blade. The lit ridge carries the tip past the bend, giving
// the arch a different silhouette from each end of the street.
function blade(d:Draw,p:Point,tip:Point,across:Point,lift:number,c:Hue){
  const mid=p.clone().lerp(tip,.53)
  mid.y+=lift
  const i=d.add(p,0x184944)
  d.add(mid.clone().sub(across),tint(c,.64))
  d.add(mid.clone().add(V(0,.42*across.length(),.008)),tint(c,1.05))
  d.add(mid.add(across),tint(c,.82))
  d.add(tip,col(c).lerp(col(0xf3e67a),.31))
  d.indices.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3)
}

function reed(d:Draw,p:Point,a:number,height:number,c:Hue){
  const x=sin(a),z=cos(a),h=height
  const edge=V(z*.033*h,0,-x*.033*h)
  const base=d.add(p,0x275a47)
  for(const [u,v,w] of [[.053,.231,.87],[.172,.352,.64],[.344,.372,.31]]){
    const at=p.clone().add(V((x*u+u*u)*h,v*h,z*u*h))
    d.add(at.clone().addScaledVector(edge,-w),tint(c,.34+1.6*v))
    d.add(at.addScaledVector(edge,w),tint(c,.52+1.8*v))
  }
  d.add(p.clone().add(V((x*.47+.16)*h,.308*h,z*.47*h)),0xd2dd6b)
  d.indices.push(base,base+1,base+2,base+5,base+7,base+6)
  for(const i of [base+1,base+3])d.quad(i,i+2,i+3,i+1)
}

// Small open cups. A ring of apricot throats catches the sun under the
// curled petals. Heads nod out of the planting, away from the wall.
function cup(d:Draw,p:Point,r:number,c:Hue,yaw:number,tilt:number){
  const along=V(cos(yaw),0,-sin(yaw)),up=V(-sin(yaw)*cos(tilt),sin(tilt),-cos(yaw)*cos(tilt))
  const normal=V().crossVectors(along,up)
  const point=(a:number,q:number,h:number)=>p.clone().addScaledVector(along,r*q*cos(a))
    .addScaledVector(up,r*q*sin(a)).addScaledVector(normal,r*h)
  const centre=d.add(point(0,0,.34),0xfff1a3)
  const n=5
  for(let j=0;j<n;j++){
    const a=j*TAU/n+yaw,tip=.37+.13*sin(3*a)
    const i=d.add(point(a-PI/n,.32,.19),0xf67a29)
    d.add(point(a+PI/n,.32,.19),0xffb432)
    d.add(point(a+.53,.79,tip),tint(c,.79))
    d.add(point(a+.207,1.02,tip+.1),col(c).lerp(col(0xfff6c4),.28))
    d.add(point(a-.22,1.06,tip+.08),c)
    d.add(point(a-.55,.77,tip),tint(c,.92))
    d.indices.push(centre,i,i+1,i,i+1,i+3,i+1,i+2,i+3,i,i+3,i+4,i,i+4,i+5)
  }
}

// Ground colour pools behind the tufts. The broken perimeter thins
// into the lawn instead of following the rectangular foot of the wall.
function pool(d:Draw,x:number,z:number,w:number,depth:number,rng:Dice){
  const hub=d.add(V(x,.006,z),0x204942)
  for(let j=0;j<14;j++){
    const a=j*TAU/14,r=.66+.42*rng()
    d.add(V(x+w*r*cos(a),-.0007,z+depth*r*sin(a)),j%3?0x94bd56:0x86af4f)
    d.indices.push(hub,hub+1+(j+1)%14,hub+1+j)
  }
}

function patch(d:Draw,rng:Dice,x:number,z:number,k:number,petal:Hue,rich=false){
  pool(d,x,z,k*.76,k*.39,rng)
  const sage=[0x3e8364,0x62a252,0x287865,0x92b049]
  const at=(u:number,v:number)=>V(x+k*u,0,z+k*v)
  const tufts=rich?6:3
  for(let j=0;j<tufts;j++){
    const u=j/(tufts-1)-.5,p=at(u*.93,.126*sin(j*3.8))
    const h=k*(.62+.57*rng()-.37*Math.abs(u))
    for(let i=0;i<8;i++){
      const a=i*2.4+j,len=(.12+.24*rng())*h
      const tip=p.clone().add(V(sin(a)*len+.061*h,h*(.101+.227*rng()),cos(a)*len*.58))
      if(i%3===0){
        reed(d,p,cos(a)<0?PI-a:a,h,sage[(j+i)%4])
        continue
      }
      const wide=(i%2?.061:.027)*h
      blade(d,p,tip,V(wide*cos(a),0,-wide*sin(a)),h*(.045+.093*rng()),sage[(j+i)%4])
    }
  }
  const count=rich?10:4
  for(let j=0;j<count;j++){
    const u=(j+.71*rng())/count-.5,p=at(u*.95,.188*(rng()-.5))
    const tall=rich&&j%4===1,h=k*(.27+.35*rng()+(tall?.27:0)-.17*Math.abs(u))
    const head=p.clone().add(V((u*.22+.098*rng())*k,h,(.04+.111*rng())*k))
    const bend=p.clone().lerp(head,.51).add(V(-.043*k,0,.029*k))
    d.stroke([p,bend,head],[.011*k,.006*k],0x467044,3,2,1,false)
    const s=j%2?1:-1
    blade(d,bend,bend.clone().add(V(k*.112*s,.075*k,.05*k)),V(0,.031*k,-.027*k),.053*k,0x7aba52)
    if(!tall){
      cup(d,head,(.061+.049*rng())*k,j%3?petal:0xffe69b,1.5*rng()-.75,.42+.84*rng())
      continue
    }
    // Pairs of little lavender bells close towards the spire.
    for(let i=0;i<8;i++){
      const f=i/8,a=i*2.4,r=k*(.047-.024*f)
      const root=head.clone().lerp(bend,.61*(1-f))
      const tip=root.clone().add(V(r*sin(a),.065*k,r*cos(a)))
      blade(d,root,tip,V(.71*r*cos(a),0,-.71*r*sin(a)),.006*k,
        col(0x8860b2).lerp(col(0xf3c9fa),f))
    }
  }
  for(let j=0;j<(rich?10:3);j++){
    const p=at((rng()-.5)*1.27,.17+.57*rng()),r=(.033+.039*rng())*k,a=TAU*rng()
    p.y=.009
    const i=d.add(p,tint(petal,.53))
    d.add(p.clone().add(V(cos(a)*.54*r,.004,-sin(a)*.54*r)),petal)
    d.add(p.clone().add(V(sin(a)*r,.012,cos(a)*r)),petal)
    d.add(p.clone().add(V(-cos(a)*.49*r,.005,sin(a)*.49*r)),tint(petal,.77))
    d.quad(i,i+1,i+2,i+3)
  }
}

// Fold each ivy leaf along its centre vein. Two little scallops at the
// stalk cast a dark return under the lighter point of the next leaf.
function ivy(d:Draw,p:Point,s:number,r:number,a:number,c:Hue){
  const leaf=(u:number,v:number,h:number)=>p.clone().add(V(
    s*r*(u*cos(a)-v*sin(a)),r*(u*sin(a)+v*cos(a)),r*(h+.4*u)))
  const mid=d.add(leaf(.41,0,.22),tint(c,1.34))
  d.add(p,tint(c,.41))
  d.add(leaf(.04,-.24,.084),tint(c,.64))
  d.add(leaf(.31,-.383,.115),tint(c,.94))
  d.add(leaf(.57,-.29,.09),tint(c,.81))
  d.add(leaf(1,0,-.06),col(c).lerp(col(0xd7e27a),.35))
  d.add(leaf(.59,.305,.087),tint(c,1.21))
  d.add(leaf(.27,.41,.11),c)
  d.add(leaf(.037,.24,.094),tint(c,.79))
  for(let j=0;j<8;j++)d.indices.push(mid,mid+1+j,mid+1+(j+1)%8)
}

function tendril(d:Draw,rng:Dice,side:number,h:number){
  const vine=(t:number)=>{
    const y=t*h
    const relief=y<1.15?.927:.834
    return V(side*(.54+.114*sin(t*9)+.095*sin(t*4)),y,relief+.013*sin(11*t))
  }
  d.stroke(Array.from({length:17},(_,i)=>vine(i/16)),[.026,.013,.007],0x586135,4,16,1,false)
  for(let i=2;i<=22;i++){
    const t=i/22,p=vine(t),r=(.215+.113*rng())*(1-.51*t),s=i%2?1:-1
    ivy(d,p,s,r,.42-.86*rng(),i%3?0x6cad52:0x44905b)
    if(i%6===2)cup(d,p.add(V(.03*s,0,.032)),.069,0xffad6a,.53*s,1.22)
  }
}

/** Gate trim already has a short draw distance and receives the street's
 * shadows. Keep the flowers outboard of the clear span at both arches. */
export function gateShade(b:Marks,east:boolean){
  const rng=random(east?8438:1531),d=b.trim
  for(const [x,z] of gateFeet.slice(east?2:0,east?4:2)){
    for(const sign of [-1,1]){
      const side=sign*Math.sign(z+34.5)
      turn(d,x,z,-sign*PI/2,()=>{
        const warm=side<0?0xff8874:0xffb45b
        patch(d,rng,.65*side,1.121,1.25,warm,true)
        patch(d,rng,-side*(east?.17:.421),1.224,east?.69:.92,0xffe8b2,!east)
        if(!east)patch(d,rng,-1.21*side,1.685,.61,warm)
        if(!east&&sign>0){
          patch(d,rng,.267*side,1.723,.82,0xff7b66)
          patch(d,rng,-.862*side,2.18+.57*rng(),.49,0xffe6bf)
          patch(d,rng,-1.42*side,3.03+.8*rng(),.49,0xffce68)
        }
        tendril(d,rng,side,side<0?2.13:1.68)
      })
    }
    if(!east)turn(d,x,z,z<-34.5?0:PI,()=>{
      patch(d,rng,-.41,1.059,.68,0xffd8a7)
      patch(d,rng,.271,1.028,.45,0xffb383)
    })
  }
}

/** Shelter beneath the end windows. Leave room for both jambs and the
 * open halls' projecting market counters, including the kitchen court. */
export function wallShade(b:Marks,a:LumaLot){
  if(a.x>205&&a.x<234||a.w<6||a.d<6)return
  const tea=a.name==='Tea steps',rng=random(Math.round(a.x*753+a.z*239))
  const d=b.trim,edge=a.w/2-.523
  if(edge<opening(a,true)/2+1.13)return
  turn(d,a.x,a.z+a.face*a.d/2,a.face===1?0:PI,()=>{
    for(const side of [-1,1]){
      if(!tea&&rng()>.62)continue
      const k=tea?.81:a.open?.57:.56+.19*rng()
      patch(d,rng,side*edge,.234,k,a.colour%2?0xffb076:0xffe5ca,tea)
      if(tea)patch(d,rng,side*(edge-.73),.29,.462,0xffac65)
    }
  })
  if(a.name==='Sunplum Kitchen'){
    turn(d,a.x-a.w/2,a.z,-PI/2,()=>{
      for(const z of [-4.7,-3.71,1.5,4.5,5.13])patch(d,rng,z,.234,.726,0xffbc7d)
    })
  }
}
