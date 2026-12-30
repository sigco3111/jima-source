/** Geometry adapter for saved hairstyles, in portrait millimetres. */
import type {GroomData,GroomGuide,GroomPoint,GroomZone} from './groom/types.ts'
import {tailor} from './groom/tailor.ts'
import type {Card} from './hair-guide.ts'
import {mix,smooth,clamp} from './math.ts'
import {validateGroom} from './groom-library.ts'

const {min,max,abs,sign,sqrt,hypot}=Math
const floor=(x:number)=>.5*(x+sqrt(x*x+52))
const norm=([x,y,z]:GroomPoint)=>hypot(x/119,(y-176)/150,(z+10)/141)

// Preserve the direction of short flicks even below the ear.
function crop(card:GroomGuide,zone:GroomZone):Card{
  const source=card.points,[X,Y,Z]=source.at(-1)!
  const cheek=abs(X)>99&&Y<176&&Z>24
  const fringe=zone==='fringe'||Z>95||source.some(p=>p[2]>109&&p[1]<241&&abs(p[0])<91)
  const region=cheek?'cheek':fringe?'fringe':Y<200||abs(X)>145||Z<-135?'sprig':'part'
  const points:GroomPoint[]=[],widths:number[]=[]
  let distance=0
  for(let i=0;i<source.length;i++){
    let [x,y,z]=source[i]
    const u=i/(source.length-1),a=abs(x),q=source[i-1]
    if(q)distance+=hypot(x-q[0],y-q[1],z-q[2])
    const loose=smooth(.35,1,u)
    const exposed=smooth(22,86,z)*(1-smooth(102,146,a))
    const center=(1-smooth(4,37,a))*(1-smooth(10,53,abs(X)))
    const minY=232-23*center+6*smooth(23,88,a)-14*smooth(110,147,a)
    y+=floor(minY-y)*exposed*(1-.056*loose)+14*exposed*(1-loose)
    const low=smooth(158,15,y)
    if(cheek){
      const turn=smooth(213,112,y),arc=7*Math.sin(u*6.19+X*.021)
      x=mix(x,(sign(X)||1)*(127+arc+.29*(abs(X)-128)),turn*.89)
      z=mix(z,67+11*Math.sin(5*u+.061*X),turn*.77)
      y+=floor(101-y)*turn*.77
    }else{
      // A hard clamp makes several terminal stations coincide.
      y+=low*(floor(82-y)*.76+10-11*loose)
      z-=low*floor(z+76)*smooth(45,-14,z)
    }
    // Occasional source tips fold back onto their own roots. Comb the
    // final third onto the temple or down the natural nape instead.
    const fall=smooth(.46,1,u)
    if(cheek){
      const tip=clamp(108+.26*(Y-110),91,142)
      const wave=Math.sin(.045*X+u*5)
      x=mix(x,(sign(X)||1)*(123+6*wave),fall)
      y=mix(y,tip+152*(1-u),fall)
      z=mix(z,61+8*wave,fall)
    }else if(region==='sprig'&&Y<105&&Z<18){
      const from=source[Math.floor((source.length-1)*.59)]
      const turn=fall*smooth(135,74,y)
      x=mix(x,mix(from[0],X,.35),turn*.69)
      y=mix(y,clamp(Y*.29+71,53,102)+76*(1-u),turn*.86)
      z=mix(z,-108+24*smooth(24,118,a),turn*.74)
    }
    const r=hypot(x/125,(y-176)/152,(z+10)/148)
    const limit=1.109+.052*smooth(.59,1,u)
    const k=mix(1,min(1,limit/max(.01,r)),.892-.18*low)
    x*=k
    y=176+(y-176)*k
    z=-10+(z+10)*k
    const anchor=1-smooth(0,59,distance)
    const start:GroomPoint=[x,max(y,165),z]
    const d=1.018/max(norm(start),.01)
    points.push([mix(x,x*d,anchor),mix(y,176+(start[1]-176)*d,anchor),mix(z,-10+(z+10)*d,anchor)])
    widths.push(max(.06,card.widths[i]*(1-.21*anchor)*(1-(cheek?.931:.761)*smooth(.31,1,u))*(cheek?.787:1)))
  }
  const [x,y,z]=points[0],top=max(234,y),d=.706/max(.01,norm([x,top,z]))
  points.unshift([x*d,176+(top-176)*d,-10+(z+10)*d])
  widths.unshift(.15)
  for(let step=0;step<6;step++){
    const before=points.map(p=>p.slice())
    for(let i=1;i<points.length-1;i++)for(let j=0;j<3;j++)
      points[i][j]=mix(points[i][j],(before[i-1][j]+before[i+1][j])*.5,i===1?.158:.617)
  }
  const width=max(...widths)
  const thickness=width*clamp(card.thickness/card.width,.236,.389)
  return {...card,region,points,width,thickness,widths,colors:[card.colors[0],...card.colors],rolls:[0,...card.rolls]}
}

// Some generated guides end at the model's station budget with almost
// their full width. Closing such an end in one mesh row gives a flat
// ledge. Reserve a physically measured span of the existing curve and
// comb it to a point, preserving narrow tips that were drawn deliberately.
function finish(card:Card,ordinal:number,long:boolean){
  const {points:p,widths:w,region}=card,n=p.length
  const rear=region==='veil',side=region==='cheek'
  const length=new Float32Array(n)
  for(let i=n-2;i>=0;i--){
    const [x,y,z]=p[i],b=p[i+1]
    length[i]=length[i+1]+hypot(x-b[0],y-b[1],z-b[2])
  }
  const width=card.width
  const span=min(length[0]*(rear?.37:.46),max(rear?57:18,width*(rear?4.16:2.41)))
  const phase=ordinal*5.021+p[0][0]*.007
  const abrupt=smooth(.06,.54,w[n-1]/width)
  for(let i=1;i<n;i++){
    const u=clamp(length[i]/max(span,.001))
    const taper=Math.sin(u*1.5707963)**(rear?1.34:1.16)
    w[i]=max(.055,min(w[i],width*taper)*mix(1,.74,(1-u)*abrupt))
    if(long&&region==='fringe'){
      const [,y,z]=p[i]
      const front=smooth(112,139,z)*smooth(260,219,y)
      w[i]*=1-.41*smooth(9,23,w[i])*front
      p[i][1]+=front*min(4.1,.4*w[i])
      p[i][2]+=1.5*front
    }
    if(rear){
      const t=(1-u)*(1-u)
      const tip=p[i]
      // Stagger pressure on the outer layers, turning the loose tips
      // inward with the back and leaving a slight asymmetric hook.
      const curl=Math.sin(phase)
      tip[0]+=t*(15*curl-.063*tip[0])-11*curl*Math.sin(u*Math.PI)
      tip[1]-=t*abrupt*(5+12*Math.cos(phase*.97))
      tip[2]+=t*(6+11*Math.sin(.87*phase))-6*Math.sin(u*Math.PI)
    }else if(side){
      const tip=p[i],gate=smooth(231,186,tip[1])*smooth(22,68,tip[2])
      const flow=long?smooth(176,87,tip[1]):0
      const turn=ordinal*2.771
      const offset=2+3*Math.sin(turn)
      tip[0]+=gate*(sign(tip[0])||1)*(floor(116-abs(tip[0]))*.68+offset*flow)
      tip[2]+=gate*flow*(-4+3*Math.sin(turn*.827)+10*smooth(119,76,tip[1]))
    }
  }
  card.width=max(...w)
  card.thickness*=card.width/width
  return card
}

export function fitGroom(data:GroomData){
  const input=validateGroom(data)
  const tips=input.groups.flatMap(g=>g.guides.map(c=>c.points.at(-1)![1]))
  const long=min(...tips)<-147||tips.filter(y=>y<-71).length>max(2,tips.length*.07)
  const fitted=long?tailor(input):{guides:input.groups.flatMap(g=>g.guides.map(c=>crop(c,g.zone))),chains:input.chains}
  fitted.guides.forEach((card,i)=>finish(card,i,long))
  return fitted
}
