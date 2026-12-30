import type {Group,Vector3} from 'three'
import {Draw,V,lance,col,tint} from './shape.ts'
import {arc,line,up} from './settlement-craft.ts'
import {crownleaf,porchHeight} from './leaf-stair-path.ts'
import {ray,garland,daisies} from './leaf-stair-tree.ts'
import {lathe} from './luma-draw.ts'

const {sin,cos,PI}=Math
const {landing,end}=crownleaf
const honey=0xf4b04b,gold=0xffd675,cream=0xffedc4,red=0xe76432
const beam=0xb46034,sill=0x84413a,ink=0x532c37
const inside=2.097,outside=5.5,last=end+.101
const point=(a:number,r:number,h:number)=>ray(a,r,porchHeight+h)
const edge=(u:number,y:number,r=outside)=>point(landing+(last-landing)*u,r,y)
export const basket=point(5.71,5.655,1.09)

// Yellow scallops and low fretwork leave the orchard horizon visible
// to a player standing in the middle, above the curved handrail.
export function treehouse(parent:Group,details:Group){
  const wood=new Draw(),paint=new Draw(),lamp=new Draw(),fine=new Draw()
  const travel=last-landing
  function upright(a:number,r:number){
    const p=(y:number)=>point(a,r,y)
    line(wood,[p(-.13),p(2.78)],.103,beam,8)
    for(const h of [0,.14,2.41,2.56]){
      const k=p(0)
      lathe(paint,k.x,porchHeight+h,k.z,[[.14,0],[.154,.039],[.143,.077],[.094,.097]],h===0?ink:honey,8)
    }
  }
  for(let i=0;i<22;i++){
    const a=landing+i*travel/22
    const b=a+travel/22
    const c=i%3===0?0xeeb26d:i%3===1?0xda924f:0xe4a967
    wood.sheet(2,4,(u,v)=>point(a+(b-a)*u,inside+(outside-inside)*v,0),
      (u,v)=>tint(c,(u===0?.64:1)*(.78+.21*v)),(u,v)=>[v,u])
    for(const r of [2.37,5.217]){
      const peg=point((a+b)*.5,r,.003)
      fine.egg(peg,[.026,.009,.026],sill,5,3)
    }
  }
  for(const r of [inside,outside]){
    wood.sheet(32,2,(u,v)=>edge(u,v*.26-.262,r),sill)
    for(const h of [-.26,-.068])line(wood,arc(32,t=>edge(t,h,r)),.062,h===-.26?honey:beam,5)
  }
  wood.sheet(24,2,(u,v)=>edge(u,-.256,inside+(outside-inside)*v),ink)
  for(const a of [landing,last])wood.sheet(4,2,(u,v)=>point(a,inside+(outside-inside)*u,v*.248-.251),beam)
  // The back wall and flared eave join the crown. A lattice of lit paper
  // sits between solid crescent reveals to softly frame the living bark.
  for(let i=0;i<4;i++){
    const t=i/4
    upright(landing+travel*t,inside)
    lamp.sheet(6,2,(u,v)=>edge(t+u*.25,.65+1.47*v,inside),i%2?0xffbe67:0xffe2a0)
    for(let j=0;j<4;j++){
      const a=landing+travel*(t+j/16)
      line(wood,[point(a,inside+.041,.66),point(a,inside+.041,2.15)],.028,sill,4)
    }
  }
  for(const h of [.706,2.115,1.391])line(wood,arc(12,t=>edge(t,h,inside+.06)),.047,beam)
  for(const h of [0,2.127])wood.sheet(13,2,(u,v)=>edge(u,h+v*.69,inside),sill)
  // Open arches, with roots under each post carrying the deck.
  for(let i=0;i<=3;i++){
    const a=landing+travel*i/3
    upright(a,outside)
    wood.stroke([point(a,1.48,-2.68),point(a,3.514,-1.431),point(a,5.34,-.214)],
      [.312,.227,.142],beam,7,6)
    if(i===3)continue
    const curve=(t:number,h:number)=>point(a+t*travel/3,outside,h)
    line(wood,arc(12,t=>curve(t,2.01+.642*(sin(PI*t)**.65))),.10,honey,6)
    line(paint,arc(12,t=>curve(t,2.17+.651*(sin(PI*t)**.65))),.05,sill,5)
    const top=curve(.5,2.669)
    for(const s of [-1,1]){
      const b=curve(.5+.37*s,2.614)
      lance(paint,top,b,.156,V(0,-.103,0),ray(a,.93,0),red,gold,5)
    }
    const glow=curve(.5,2.34)
    line(paint,[top,glow],.018,sill)
    lamp.egg(glow,[.123,.177,.123],0xffbb50,8,5)
    for(const h of [-.127,.127])paint.ring(glow.clone().add(V(0,h,0)),up,.10,.019,red,8,4)
    line(paint,[glow.clone().add(V(0,-.161,0)),glow.clone().add(V(0,-.303,0))],.022,red)
  }
  function rail(path:(t:number,h:number)=>Vector3,n:number){
    for(const h of [.098,.813])line(wood,arc(n*3,t=>path(t,h)),h===.813?.084:.071,honey,7)
    line(wood,arc(n*3,t=>path(t,.706)),.047,beam)
    for(let i=0;i<n;i++){
      const curve=(u:number,y:number)=>path((i+u)/n,y)
      line(wood,[curve(0,.115),curve(0,.793)],.041,cream,5)
      const joint=curve(.5,.112)
      for(const s of [-1,1]){
        line(paint,arc(5,t=>curve(.5+s*.446*sin(t*PI*.62),.111+.493*t)),.028,gold,4)
        const high=curve(.5+s*.308,.527)
        const normal=V().crossVectors(curve(1,.1).sub(curve(0,.1)),up).normalize()
        lance(paint,joint,high,.075,V(0,.09,0),normal,honey,cream,4)
      }
      const pin=curve(.5,.58)
      paint.egg(pin,[.052,.077,.052],red,6,4)
    }
  }
  rail(edge,9)
  rail((t,h)=>point(last,inside+(outside-inside)*t,h),4)
  rail((t,h)=>point(landing,4.586+(outside-4.586)*t,h),1)
  upright(last,inside)
  // A ribbed petal canopy. Downward scallops form a second, saffron tier.
  for(let i=0;i<12;i++){
    const a=landing-.117+(travel+.228)*i/12,b=(travel+.228)/12
    const roof=(u:number,t:number,lip=0)=>{
      const r=1.127+4.87*t+.235*t*t*sin(PI*u)
      return point(a+b*u,r,4.174-1.417*t+.277*sin(PI*t)+.118*sin(PI*u)*t+lip)
    }
    const tone=i%3===0?0x879d36:i%3===1?0x599246:0x779c2f
    paint.sheet(5,8,(u,v)=>roof(u,v),(u,v)=>col(tone).lerp(col(gold),.54*v*v+.107*sin(PI*u)))
    paint.sheet(5,2,(u,v)=>roof(u,1,-v*(.242+.225*sin(PI*u))),(u,v)=>tint(i%2?red:0xeaa23b,.71+.29*v))
    line(wood,arc(7,t=>roof(0,t,-.018)),.067,beam,6)
    line(paint,arc(6,u=>roof(u,1,-.238-.226*sin(PI*u))),.038,gold,5)
    if(i%3===0){
      const rim=roof(.5,1,-.229)
      garland(fine,rim,1.026+.652*sin(i*3.4),a)
    }
  }
  // A hanging basket of seed kites serves as the destination.
  const p=basket
  line(wood,[point(5.71,5.49,.676),p],.063,sill)
  lathe(paint,p.x,p.y-.279,p.z,[[.117,0],[.199,.038],[.271,.198],[.292,.263],[.24,.267],[.184,.143],[0,.126]],beam,12)
  for(let i=0;i<4;i++)paint.ring(p.clone().add(V(0,-.187+.053*i,0)),up,.228+.019*i,.018,gold,12,4)
  for(let i=0;i<5;i++){
    const a=1.83*i,k=p.clone().add(ray(a,.129,-.061))
    paint.egg(k,[.095,.137,.108],i%2?0x993a25:0xde6921,8,5)
    lance(paint,k,k.clone().add(ray(a,.179,.251)),.067,V(0,.07,0),up,0xa7af25,cream,3)
  }
  daisies(paint,p.clone().add(ray(5.71,-.275,-.152)),.122,5.71+PI)
  for(const t of [.04,.227,.54,.869,.951]){
    const q=edge(t,-.03,5.541)
    garland(fine,q,1.415+.604*cos(24*t),landing+travel*t)
  }
  wood.build(parent,'wood').name='Crownleaf · crescent deck'
  paint.build(parent,'paint',false,true).name='Crownleaf · scalloped awning'
  lamp.build(parent,'sun',false,false).name='Crownleaf · silk lamps'
  fine.build(details,'paint',false,true).name='Crownleaf · trailing gardens'
}
