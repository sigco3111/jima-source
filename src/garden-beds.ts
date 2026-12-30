import {Draw,V,col,tint} from './shape.ts'
import {random,TAU} from './math.ts'
import type {Grove} from './garden-tree.ts'

const {cos,sin}=Math
type Point=ReturnType<typeof V>
const palette={
  orchard:[0x326043,0x84b246,0xe3dd60,0xf0672f,0xffefb8],
  ridge:  [0x224847,0x508563,0xaac277,0x5748a0,0xbcb9ff],
  marsh:  [0x195257,0x459776,0xbcd45c,0xe74540,0xffbd64],
  salt:   [0x386058,0x569b86,0xbcd293,0x9a315c,0xfd7878]
}
const edge=(p:Point,a:number,r:number,h:number)=>V(p.x+r*cos(a),p.y+h,p.z+r*sin(a))

// All vertices on a flower share its stem parameter. Wind may turn the
// stalk, but the separate stamens stay seated on the folded petals.
export function fieldPlant(grove:Grove,bloom:boolean){
  const d=new Draw(),rand=random(22511)
  const [base,leaf,tip,throat,petal]=palette[grove]
  const salt=grove==='salt',marsh=grove==='marsh',ridge=grove==='ridge'
  const h=marsh?.86:salt?.34:ridge?(bloom?.72:.48):.56
  const root=V(0,-.039,0)
  for(let i=0;i<(bloom?5:salt?8:9);i++){
    const a=i*2.39996
    const bend=salt?.36:marsh?.21:.31
    const rise=h*(.31+.61*rand())*(bloom?.61:1)
    const span=(.44+.7*rand())*bend
    const width=salt?.093:bloom?.068:.033
    if(!bloom&&!salt){
      const rootPoint=edge(root,a,span*.18,0)
      const k=d.count,shade=col(leaf).lerp(col(tip),rand()*.49)
      for(const [t,w] of [[0,.68],[.57,1],[.82,.62]]){
        const curl=t*t*(.61+.53*cos(a*2.3))
        const b=edge(rootPoint,a,span*(.47*t+.53*curl),rise*(1.51*t-.51*t*t))
        const tone=t?shade:col(base)
        const row=d.add(edge(b,a+1.57,width*w,0),tone,0,rise*t/h)
        d.add(edge(b,a-1.57,width*w,.012*t),tint(tone,.83),1,rise*t/h)
        if(row>k)d.quad(row-2,row-1,row+1,row)
      }
      d.indices.push(k+4,k+5,d.add(edge(rootPoint,a+.21,span,rise),tip,.5,rise/h))
      continue
    }
    const from=edge(root,a,span*.245,0),center=edge(root,a,span*.55,rise*.74)
    const top=edge(root,a+.23,span,rise)
    const index=d.add(from,base,0,0)
    const turn=.69*rise/h
    d.add(edge(center,a+1.57,width,0),leaf,0,turn)
    d.add(top,i%3===1?tip:tint(tip,.71),.5,rise/h)
    d.add(edge(center,a-1.57,width,-.023),leaf,1,turn)
    d.add(edge(center,a,.018,.038),tip,.5,turn)
    for(let k=0;k<4;k++)d.indices.push(index+k,index+(k+1)%4,index+4)
  }
  if(!bloom)return d
  const head=V(.106,h,0),middle=V(.064,h*.55,.029),stalk=d.count
  d.stroke([root,middle,head],[.012,.009,.008],base,4,3,1,false)
  // stroke() lays its seam around the stem. Here v measures distance up it.
  for(let i=stalk;i<d.count;i++)d.uv[i*2+1]=Math.floor((i-stalk)/5)/3
  if(marsh){
    // Three drooping panicles. The rachis and its seed pairs use the same
    // wind coefficient as the top of the reed, even below the attachment.
    for(let i=0;i<3;i++){
      const a=2.4*i
      const stalk=(t:number)=>edge(head,a,t*(.17+.049*i),t*(.55-.381*t-.073*i))
      d.sheet(1,4,(u,v)=>edge(stalk(v),a+1.57,.017*(u-.5),0),0xb2692e,(u)=>[u,1])
      for(let j=1;j<=7;j++){
        const b=stalk(j/8),q=a+(j%2?.93:-.93)
        const k=d.add(b,throat,0,1)
        d.add(edge(b,q+.47,.049,.053),0xffb14d,.33,1)
        d.add(edge(b,q,.061,.088),0xffef9e,.5,1)
        d.add(edge(b,q-.49,.047,.024),petal,.94,1)
        d.quad(k,k+1,k+2,k+3)
      }
    }
    return d
  }
  if(ridge){
    // Bells spring from the vertices of the actual stem, with their own
    // mouths facing slightly downhill around the last two segments.
    for(let i=0;i<4;i++){
      const row=stalk+5*(i<2?2:3),axis=i*2.399
      const b=V().fromArray(d.pos,row*3),weight=d.uv[row*2+1]
      d.sheet(6,2,(u,v)=>{
        const a=TAU*u,r=v*.069
        const tube=edge(b,axis,v*.126,.04*v)
        return edge(tube,axis+1.57,r*cos(a),r*sin(a))
      },(u,v)=>col(throat).lerp(col(petal),v),u=>[u,weight])
    }
    return d
  }
  const radius=salt?.114:.128,count=salt?10:8
  for(let j=0;j<count;j++){
    const a=TAU*j/count,r=radius*(.82+rand()*.32)
    const cup=salt?.104:.053
    const top=edge(head,a,r,cup+.03*sin(j*4))
    const shoulder=edge(head,a,r*.67,cup*.91)
    const k=d.add(head,throat,.5,1)
    d.add(edge(shoulder,a+1.57,.056,.007),petal,0,1)
    d.add(edge(top,a+.92,.019,0),petal,.26,1)
    d.add(edge(top,a-.92,.019,-.009),petal,.74,1)
    d.add(edge(shoulder,a-1.57,.056,-.01),petal,1,1)
    d.add(edge(shoulder,a,-.03,-.037),col(throat).lerp(col(petal),.53),.5,1)
    for(let i=0;i<5;i++)d.indices.push(k+i,k+(i+1)%5,k+5)
  }
  const mark=d.count
  d.egg(edge(head,0,0,.026),[.045,.041,.045],(u,v)=>v<.5?0x9f3c31:0xffc541,6,3)
  for(let i=mark;i<d.count;i++)d.uv[i*2+1]=1
  return d
}

export function bankStone(grove:Grove){
  const d=new Draw(),rand=random(6454)
  const [dark,middle,light]=grove==='ridge'?[0x413647,0x77718b,0xc7c2b0]:
    grove==='salt'?[0x97564b,0xe18f69,0xffdaad]:[0x574653,0x8b7f79,0xc9b38c]
  const cut=grove==='ridge'?1.3:grove==='salt'?.89:.7
  // Bedding planes pinch in on one side and dip across the upper rim.
  function slab(p:Point,r:number){
    const n=8,o=rand()*TAU
    const turn=Array.from({length:n},()=>.81+.17*rand())
    const rings=[[-.57,.83],[.05,1],[.52,.87],[.64,.69],[.72,.21],[.72,0]]
    const start=d.count
    for(let i=0;i<rings.length;i++)for(let j=0;j<n;j++){
      const [y,width]=rings[i],a=TAU*j/n+o
      const v=edge(p,a,r*width*turn[j],r*cut*(y+.138*cos(a)*width))
      v.x+=.17*y*r
      // The two small slabs sit off centre. Drop only their bottom rim
      // so the downhill edge stays buried without lifting the upper lip.
      if(i===0)v.y-=Math.max(0,.62-r)
      const tone=i<2?dark:i===2?middle:light
      d.add(v,tint(tone,.81+.34*rand()))
      if(i){
        const b=start+i*n+j,c=start+i*n+(j+1)%n
        d.quad(b-n,b,c,c-n)
      }
    }
  }
  slab(V(),.938)
  slab(V(-.56,-.05,.24),.42)
  slab(V(.52,-.072,-.43),.36)
  return d
}
