import {DoubleSide,MeshLambertMaterial,type Group,type Texture} from 'three'
import {Draw,V,col,lance,tint} from './shape.ts'
import {random,TAU} from './math.ts'
import {line,mount,shift,straw,up,type Court,type P} from './settlement-craft.ts'
import {daisies} from './leaf-stair-tree.ts'
import type {Boundaries} from './walk.ts'

const {sin,cos,PI}=Math
const twig=(p:P,a:number,d:number,y:number)=>shift(p,d*sin(a),y,d*cos(a))
const bark=(u:number,v:number)=>tint(0x955139,.67+.26*sin(TAU*4*u+.923*sin(5*v))+.29*v)

// The spruce above the tea room and the sea almond behind the reading
// room lean away from their eaves. Limbs curl over only above ridge height.
export function hillTrees(root:Group,wood:Draw,leaf:Draw,bounds:Boundaries,crown?:Texture){
  const seed=random(750713),wash=new Draw()
  function bough(center:P,r:number,light:number){
    const phase=seed()*TAU
    const dark=col(0x4d865a),tip=col(0xcad643)
    if(!crown){
      leaf.egg(center,[r,r*.678,r],(_u,v)=>dark.clone().lerp(tip,v),8,4)
      return
    }
    // As on the shore, a folded mass of painted leaves turns with the
    // branch. A few opaque lance tips keep the outline crisp from below.
    const base=col(0x6d9eb0).lerp(col(0x9cd475),light)
    for(let i=0;i<8;i++){
      const a=i*2.399+phase,pitch=-.91+i*.329
      const out=V(sin(a)*cos(pitch),sin(pitch),cos(a)*cos(pitch))
      const across=V(cos(a),0,-sin(a)),lift=V().crossVectors(out,across)
      const hue=base.clone().lerp(col(0xffecaf),i/8).multiplyScalar(.6+.061*i+seed()*.19)
      const s=r*(.96+seed()*.183)
      wash.sheet(4,3,(u,v)=>{
        const x=2*u-1,y=v*2-1
        return center.clone().addScaledVector(across,x*s)
          .addScaledVector(lift,s*.584*(y+.25*x*sin(phase)))
          .addScaledVector(out,s*(.72-.37*x*x-.22*y*y+.14*x*y))
      },(_u,v)=>hue.clone().lerp(col(0xffbb42),v*v*light*.315), (u,v)=>[u,v-.5])
      const foot=center.clone().addScaledVector(out,r*.581)
      const end=center.clone().addScaledVector(out,r*.89).addScaledVector(across,r*.216*sin(i))
      lance(leaf,foot,end,r*.062,V(0,r*.079,0),lift,dark,tip,3)
    }
  }
  function tree(x:number,y:number,z:number,h:number,lean:number,angle:number){
    const base=V(x,y,z),s=h*.1
    const stem=(u:number)=>twig(twig(base,angle,lean*u,h*u),angle+1.58,s*.326*sin(8*u),0)
    const trunk=[stem(-.27),stem(-.05),stem(.04),stem(.24),stem(.53),stem(.71),stem(.82),stem(1)]
    wood.stroke(trunk,[1.008,.953,.636,.561,.398,.327,.241,.064].map(v=>v*s),bark,12,16)
    bounds.block(x,z,s*.828)
    for(let k=0;k<6;k++){
      const a=angle+k*TAU/6
      const ankle=twig(base,a,s*.778,s*.17),end=twig(base,a,s*1.31,-s*2.47)
      const knee=twig(ankle,a,.53*s,-.569*s)
      // The seaward spruce roots grip the upper ledge, then turn back
      // into the sloping shoulder before the rock drops away beneath them.
      if(x<14&&end.z< -31.3){
        knee.lerp(base,.16)
        end.lerp(stem(-.25),.73)
      }
      wood.stroke([stem(.15),ankle,knee,end],[.222*s,.294*s,.171*s,.054*s],bark,6,6)
    }
    for(let i=0;i<9;i++){
      const a=angle+i*2.4
      const high=i%3!==0
      const start=stem(high?.626+i*.028:.45)
      const reach=s*(high?1.91+seed()*1.689:2.37+seed()*.839)
      const facing=high?a:angle+.81*sin(i*1.71)
      const joint=twig(start,facing-.305,reach*.421,.67*s)
      const wrist=twig(joint,facing,reach*.38,.51*s)
      const end=twig(wrist,facing+.236,reach*.339,1.33*s)
      wood.stroke([start,joint,wrist,end],[s*.274,s*.208,s*.129,s*.043],bark,7,7)
      const split=twig(wrist,facing-.952,1.43*s,.56*s)
      wood.stroke([joint,wrist,split],[s*.139,s*.119,s*.034],bark,5,4)
      bough(end,s*(1.68+seed()*.69),high?.87:.58)
      bough(split,s*(1.084+seed()*.53),high?.71:.37)
    }
    bough(stem(1),2.276*s,.926)
  }
  tree(13.19,11.89,-31.996,11.61,1.32,3.64)
  tree(24.08,6.74,-46.77,9.39,1.29,1.148)
  if(crown){
    const map=crown.clone()
    map.offset.y=.5
    map.anisotropy=1
    const m=new MeshLambertMaterial({map,alphaTest:.466,side:DoubleSide,alphaToCoverage:true,vertexColors:true})
    m.name='tuft'
    mount(root,wash,m,'Overhanging almond and tea canopy')
  }
}

// Woven slings carry the planters beyond the edge of the deck, keeping
// every floorboard available for walking. The wind-bent flowers point out
// towards people on the steps.
export function windowBoxes(h:Court,tea:boolean){
  const sprout=random(tea?81596:41159)
  function basket(origin:P,a:number,width:number){
    const outward=V(sin(a),0,cos(a))
    const p=(u:number,y:number,v:number)=>twig(twig(origin,a+PI/2,u,y),a,v,0)
    const half=width*.5
    const short=tea&&origin.y>2&&a>0 // drape clear of the canvas shade
    h.wood.beam(p(-half,-.111,0),p(half,-.111,0),.236,.243,0x824034)
    h.wood.beam(p(-half-.034,.004,0),p(half+.034,.004,0),.292,.062,0xb76332)
    for(const sign of [-1,1]){
      const x=sign*(half-.094)
      line(h.fine,[p(x,.014,-.136),p(x,.014,.136),p(x,-.23,.125),p(x,-.235,-.114)],.016,straw,5)
    }
    // Packed heads of red lantern flower grow up through a thin, airy
    // layer of leaves. The lit edge turns from jade to yellow at the tip.
    const blade=(base:P,tip:P,n:P,w:number,height:number,k:number)=>{
      const side=V().crossVectors(tip.clone().sub(base),n).normalize()
      const low=col(0x1c573a).lerp(col(0x43872b),k)
      const high=col(0x69ab49).lerp(col(0xe1de54),k)
      h.leaf.sheet(2,4,(u,v)=>{
        const t=sin(PI*v)**.8
        const point=base.clone().lerp(tip,v).addScaledVector(side,w*(2*u-1)*t)
        return point.addScaledVector(n,t*(height+w*(u===.5?.36:.035)+w*(u-.5)*v))
      },(u,v)=>low.clone().lerp(high,v).multiplyScalar(u===.5?1.23:.823))
    }
    for(let i=0;i<10;i++){
      const x=width*(i/9-.5),base=p(x,-.03,0)
      const theta=a+sin(3.8*i)
      for(const s of [-1,1]){
        const tip=twig(base,theta+.83*s,.181+h.seed()*.148,.024+h.seed()*.223)
        blade(base,tip,up,.051+sprout()*.036,.039+.058*sprout(),sprout())
      }
      if(i%2===0){
        const q=twig(base,theta,.123,.232+h.seed()*.117)
        line(h.fine,[base,q],.007,0x528534,4)
        if(i===2||i===6)daisies(h.fine,q,.088+.024*sprout(),PI-a+sprout()-.5)
        else{
          for(let f=0;f<3;f++){
            const bud=twig(q,a+PI/2,(f-1)*.066,(f===1?.058:-.017)+sprout()*.038)
              .addScaledVector(outward,.048+sprout()*.051)
            line(h.fine,[q,bud],.005,0x528534)
            const size=.043+sprout()*.038
            for(let j=0;j<5;j++){
              h.fine.sheet(2,1,(u,v)=>{
                const r=(j+.82*u)*TAU/5+f,length=(v?size:0)*(u===.5?1.27:.856)
                return twig(bud,a+PI/2,length*sin(r),length*cos(r))
                  .addScaledVector(outward,length*(u===.5?.21:.734))
              },(u,v)=>tint(v?(f===1?0xff875d:0xf24b4d):0xa42b45,u===.5?1.14:.96))
            }
            line(h.fine,[bud,bud.clone().addScaledVector(outward,size*.69)],size*.246,straw,5)
          }
        }
      }
    }
    for(const s of [-1,1]){
      const fall=(.411+.379*h.seed())*(short?.35:1)
      const head=half*s*(.284+sprout()*.446)
      const stem=(v:number)=>p(head+.043*sin(v*8),.061-fall*v,.187+.064*sin(v*PI))
      const count=short?3:6
      line(h.leaf,Array.from({length:count+1},(_,i)=>stem(i/count)),.011,0x467137)
      for(let j=0;j<count;j++){
        const start=stem(j/count),a0=a+(j%2?1:-1)*(.733+sprout()*.587)
        const tip=twig(start,a0,.137+.081*sprout(),-.044-.103*sprout())
        blade(start,tip,outward,.037+.036*sprout(),.012,.376+.613*sprout())
      }
    }
  }
  if(tea){
    basket(V(-1.32,3.11,2.012),0,1.451)
    basket(V(2.34,3.11,-.05),PI/2,1.79)
    basket(V(2.949,.88,-1.223),PI/2,1.369)
    basket(V(1.728,.903,2.45),0,1.24)
  }else{
    basket(V(0,3.119,1.91),0,2.109)
    basket(V(-1.396,.903,2.391),0,1.667)
    basket(V(2.58,.903,.568),PI/2,1.842)
  }
}
