import type {GroomGuide,GroomPoint,GroomZone,GroomData} from './types.ts'

const {abs,sqrt,min,max,sin,sign}=Math
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const bound=(x:number,l=0,h=1)=>max(l,min(x,h))
const smooth=(a:number,b:number,t:number)=>{
  const u=bound((t-a)/(b-a))
  return u*u*(3-2*u)
}
const plus=(a:number)=>.5*(a+sqrt(a*a+48))
const norm=(p:GroomPoint)=>Math.hypot(p[0]/119,(p[1]-176)/150,(p[2]+10)/141)
type Region='part'|'cheek'|'veil'|'fringe'|'sprig'
type Card=GroomGuide&{region:Region}

// Keep the source path, pigment and chain identity. Fit the headpiece
// around the existing face volume before adding the garment drape.
export function tailor(data:GroomData){
  const all=data.groups.flatMap(x=>x.guides)
  const lowest=min(...all.map(c=>c.points.at(-1)![1]))
  const drop=bound(289/-lowest,.52,1)
  function wrap(card:GroomGuide,zone:GroomZone):Card{
    const {points:p}=card,end=p.at(-1)!,root=p[0]
    const [X,Y,Z]=end
    const side=sign(.4*p[p.length>>1][0]+.6*X)||1
    const tail=Y< -45&&Z<55
    const front=zone==='fringe'||Z>75||
      p.some(q=>q[2]>100&&q[1]<255&&abs(q[0])<99)
    const cheek=!tail&&Y<152&&Z>19&&(abs(X)>107||abs(root[0])>100)
    const fringe=!tail&&!cheek&&front
    const region=tail?'veil':cheek?'cheek':fringe?'fringe':Y<102?'sprig':'part'
    const phase=sin(3.189*X+.16*root[1]+.27*Y)
    const pts:GroomPoint[]=[]
    const widths:number[]=[]
    let distance=0
    for(let i=0;i<p.length;i++){
      const q=p[i],u=i/(p.length-1)
      if(i)distance+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1],q[2]-p[i-1][2])
      let [x,y,z]=q
      const a=abs(x)
      const tip=smooth(.61,1,u)
      let width=card.widths[i]
      if(tail){
        const low=smooth(163,4,y),hem=smooth(-117,min(-118,lowest),y)
        y=min(0,y)*drop+max(0,y)+hem*(phase*17+22*smooth(98,164,abs(X)))
        const curl=smooth(-162,-289,y)
        x=x*(1.-.156*low-.164*hem)+low*(6*phase+9*sin(y*.026+.52*phase))-side*curl*19
        const depth=bound(.37*(z+97),-29,13)
        const target=-152+depth+10*smooth(49,138,a)+7*phase+12*sin(.026*y-.173*phase)+26*curl
        z=lerp(z,target,low)
        width*=1.+.096*low-.244*tip
      }else{
        // Leave the eyes and brows unobstructed. The limit falls away
        // at the outer temple and continues under the ear.
        const earStart=cheek&&abs(root[0])>98
        const gate=(1-smooth(96,139,a))*smooth(19,86,z)*(earStart?smooth(144,223,y):1)
        const center=abs(X)<46&&Z>112
        if(center){
          // Keep a loose point on the centre part. A short return keeps
          // the lower end from reading as a rigid spike in silhouette.
          x+=side*(10*smooth(.22,.62,u)-28*smooth(.68,1,u))
          z-=12*tip
        }
        const sweep=(1.-smooth(0,109,a))*8*sin(u*Math.PI)
        const floor=(center?220-14*tip:221)+5*phase+5*smooth(24,68,a)+sweep+22*(1.-smooth(.18,.91,u))
        const shift=plus(floor-y)
        y+=gate*shift
        if(cheek){
          const lock=smooth(233,145,y)
          const curl=sin(5*u+.76*phase)
          x=lerp(x,side*(126+phase*5+7*curl),lock*.91)
          z=lerp(z,61+8*phase+13*sin(4*u)+12*tip,lock*.73)
          width*=1-.24*lock
          width*=1.-.92*smooth(.49,1,u)
          y-=tip*(5+2*phase)
        }
        const near=smooth(128,53,y)
        y+=near*plus(58+phase*11-y)
        if(cheek)y+=near*(39*(1-tip)+22*tip)
        if(!cheek&&Y<110&&Z<=19){
          z=lerp(z,min(z,-93-16*phase),smooth(176,88,y))
          y+=near*19
        }
        if(fringe&&abs(X)>105){
          const loose=smooth(85,132,a)
          const ear=loose*smooth(207,176,y)
          y+=ear*plus(192+6*phase-y)
          x=lerp(x,side*(123+5*phase),.41*loose)
        }
        const skull=sqrt(max(.01,1-(x/152)**2-((y-176)/190)**2))
        const limit=179*skull-7+3*phase
        z=lerp(z,limit,gate*(z<limit?.47:.94))
        width*=1.-.34*tip
      }
      if(y>135){
        const r=Math.hypot(x/126,(y-176)/155,(z+10)/150)
        const rear=smooth(0,-90,z)
        const limit=1.125-.132*rear
        const k=lerp(1,min(1,limit/r),.88*smooth(135,211,y))
        x*=k
        y=176+(y-176)*k
        z=-10+(z+10)*k
      }
      if(zone==='crown'&&abs(X)<19&&Y>285){
        y-=14+10*sin(u*Math.PI)
        z-=15*smooth(.54,1,u)
      }
      // A smooth inward tuck at the root. Short offshoots near the
      // nape meet the skull above the ear instead of hanging in space.
      const anchor=1-smooth(0,tail?83:58,distance)
      if(anchor>0){
        const start:GroomPoint=[x,max(y,162),z]
        const k=(tail?.97:1.023)/max(.01,norm(start))
        x=lerp(x,start[0]*k,anchor)
        y=lerp(y,176+(start[1]-176)*k,anchor)
        z=lerp(z,-10+(start[2]+10)*k,anchor)
      }
      pts.push([x,y,z])
      widths.push(max(.06,width*(1-.11*anchor)))
    }
    const [x,y,z]=pts[0],up=max(236,y),k=.719/max(.01,norm([x,up,z]))
    pts.unshift([x*k,176+(up-176)*k,-10+(z+10)*k])
    widths.unshift(.15)
    for(let j=0;j<3;j++){
      const t=pts.map(v=>[...v])
      for(let i=1;i<t.length-1;i++)for(let k=0;k<3;k++)
        pts[i][k]=lerp(t[i][k],.5*(t[i+1][k]+t[i-1][k]),i===1?.163:.388)
    }
    const width=max(...widths),depth=bound(card.thickness/card.width,.26,tail?.59:.499)
    const colors=[card.colors[0],...card.colors]
    const rolls=[0,...card.rolls]
    return {...card,region,points:pts,widths,width,thickness:depth*width,colors,rolls}
  }
  return {guides:data.groups.flatMap(g=>g.guides.map(q=>wrap(q,g.zone))),chains:data.chains}
}
