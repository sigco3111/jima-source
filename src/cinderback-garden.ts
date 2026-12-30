import {Draw,V,col,lance,vec,type Point} from './shape.ts'
import {random,TAU} from './math.ts'

const {cos,sin}=Math

// Rosettes take root in the cool seams along the shoulders. Each sprays
// a low mat of lichen and sends runners down between the plates.
function garland(d:Draw,seed:number,base:Point,outward:Point,size:number,flowers:boolean){
  const rng=random(3121+seed),p=vec(base)
  const n=vec(outward).normalize(),x=V(0,1,0).cross(n).normalize(),y=n.clone().cross(x)
  const pt=(a:number,b:number,c:number)=>p.clone().addScaledVector(x,a*size)
    .addScaledVector(y,b*size).addScaledVector(n,c*size)
  for(let j=0;j<19;j++){
    const a=j*2.399,b=.18*Math.sqrt(j/19)
    const h=(.04+.04*rng())*size
    const q=pt(1.077*b*sin(a),b*cos(a)*.58,.069-.249*b)
    d.egg(q,[h,h*.71,h],(u,v)=>col(0x415120).lerp(col(j%3?0xc5d442:0xe6d937),v),6,4,
      undefined,(v,u,t)=>v.multiplyScalar(1+.188*sin(TAU*(3*u+1.65*t)+a)))
  }
  for(let j=0;j<3;j++){
    const s=(j-1)*.119
    const length=.208+.254*rng()
    const vine=(u:number)=>pt(s+.071*sin(6*u+j*1.635)*u,-.01-length*u,.071+.081*sin(2.86*u)+.016*u)
    d.stroke([vine(0),vine(.27),vine(.68),vine(1)],t=>size*(.009-.006*t),0x6a7724,4,6)
    for(let i=0;i<8;i++){
      const u=(i+.116)/8,side=(i%2===0?1:-1),a=vine(u)
      const b=a.clone().addScaledVector(x,(.056+.057*rng())*side*size)
        .addScaledVector(y,-(.068+.077*rng())*size).addScaledVector(n,.013*size)
      lance(d,a,b,(.029-.013*u)*size,n.clone().multiplyScalar(.029*size),n,
        0x64822b,i%3?0xbcce37:0x83a82e,3)
    }
  }
  if(!flowers)return
  for(let j=0;j<5;j++){
    const px=(j-2)*.066
    const q=pt(px,.087+.078*rng()-.021*(j%2),.11+.064*rng())
    const r=size*(.031+.027*rng())
    d.stroke([pt(px*.71,.02,.027),q],[.007,.004],0x687024,4,3)
    for(let k=0;k<5;k++){
      const a=k*TAU/5+j*.78
      d.sheet(3,3,(u,v)=>{
        const w=(u-.5)*r*1.07*sin(Math.PI*v)**.72,t=r*(.065+.964*v)
        return q.clone().addScaledVector(x,t*cos(a)-w*sin(a)).addScaledVector(y,t*sin(a)+w*cos(a))
          .addScaledVector(n,r*.388*v*v)
      },(u,v)=>col(0xffc66a).lerp(col(0xffffdc),Math.min(1,1.66*v)))
    }
    d.egg(q.clone().addScaledVector(n,.009),[r*.354,r*.34,r*.33],0xffac1b,6,4)
  }
}

export function garden(d:Draw){
  garland(d,1,[.859,1.273,.696],[.49,.35,1],1.06,true)
  garland(d,2,[-.84,1.456,.595],[-.48,.47,1],.892,true)
  garland(d,3,[.298,1.877,.315],[.28,.866,.49],.814,false)
  garland(d,4,[-1.063,1.443,-.294],[-1,.55,-.43],1.043,false)
  garland(d,5,[.273,1.427,-.818],[.156,.412,-.92],1.136,true)
  // Small colonies above the canopy show the plates' edges at grazing
  // angles. Avoid each of the three active crown vents.
  const rng=random(488)
  for(const [x,y,z] of [[-.518,1.814,.371],[.55,1.74,-.464],[-.247,1.695,-.66],[1.308,1.193,.286]]){
    for(let j=0;j<18;j++){
      const a=TAU*j*.619,w=.106*rng()
      const h=.034+.028*rng()
      d.egg([x+1.336*w*cos(a),y-.3*w+.028*rng(),z+w*sin(a)],[h,h,h],
        (u,v)=>col(0x61852c).lerp(col(j%2?0xc5d441:0x939c37),v),5,3)
    }
  }
  garland(d,6,[1.246,1.188,-.209],[.937,.541,-.26],.861,false)
}
