import {Surface,type XYZ,curve,pad,lerp3,unit,cross3,diff,offset} from './surface.ts'
import {smooth,mix,TAU,clamp} from './math.ts'
const {sin,cos,abs,max,min,atan2,pow,PI}=Math

// These sections meet the same C-shaped edge in every head. The fitting
// volume stops at the socket. Only the freestanding study continues to
// the shoulders, which are part of the character rig in the field.
const neck=[
  [539,101,836,603],[568,97,826,611],[596,94,817,611],[623,93.5,811,609],
  [646,94,805.7,607],[676,95,796.5,602],[705,96.5,788,595],
  [739,105,784,588],[756,120,782,580],[770,141,784,570],[783,166,792,558],
  [805,221,812,542],[838,302,831,525],[873,381,857,517],[889,400,861,515]
]
function line(a:number){
  const z=cos(a)
  return 779.8+70.8*max(0,z)**3.19+11.7*max(0,-z)**1.67-4.88*pad((z-.33)/.31)
}
function vertebra(a:number,y:number):XYZ{
  const v=cos(a),w=sin(a)
  const tendon=pad((abs(w)-(.861-.68*smooth(619,851,y)))/.147)*max(0,v)
  const clavicle=pad((y-822+14*w*w)/7.6)*smooth(.15,.34,abs(w))*max(0,v)
  const x=w*curve(neck,y)
  const z=mix(curve(neck,y,3),curve(neck,y,2),.5+.5*v)+tendon*9.63+clavicle*2.91
      +pad(w/.206,(y-703)/34)*max(0,v)*1.42
  return [x,y,z]
}
function warm(s:Surface,[x,y,z]:XYZ){
  const sharp=.449*pad(x/114,(y-667)/78)*smooth(703,793,z)
  const nape=.24*pad((y-551)/64,(z-687)/74)
  return lerp3(s.skin,[103,51,29],sharp+nape)
}
export function throat(s:Surface,bust:boolean){
  let previous=s.loops.nape
  const boundary=previous.map(id=>s.points[id])
  const n=boundary.length
  const angles=boundary.map(([x,y,z],i)=>{
    const a=atan2(x,z-706)
    return i<=n/4?a:a+TAU
  })
  // Allow a non-uniform sample rate around the perimeter, preserving
  // density under the chin while rounding the two corners under the ear.
  for(let k=0;k<17;k++){
    const first=angles[0],last=angles[n-1]
    const copy=angles.slice()
    for(let i=0;i<n;i++)angles[i]=copy[i]*.5+.25*((copy[i-1]??last-TAU)+(copy[i+1]??first+TAU))
  }
  const N=34
  for(let j=1;j<=N;j++){
    const row=boundary.map(([x,y,z],i)=>{
      const a=angles[i],v=cos(a)
      const t=j/N
      const m=smooth(.49,1,v)
      let py=mix(y,688,mix(t,1.07*t*t-.07*t,m))
      const straight=vertebra(a,py)
      const reach=1.-pow(1-t,3.214+2.016*max(-v,0))
      const p=lerp3([x,py,z],straight,reach)
      return s.point(p,warm(s,p))
    })
    s.band(previous,row)
    previous=row
  }
  s.loops.throat=previous
  // Relax the joined quads on both sides of the old cranial seam. Fold
  // the moving skin into the jaw with continuous, shared normals.
  const lookup=new Map<number,Set<number>>()
  for(const quad of s.quads){
    for(let i=0;i<4;i++){
      const a=quad[i],p=s.points[a]
      if(p[1]<480||p[1]>670||p[2]>861||p[2]<541)continue
      let t=lookup.get(a)
      if(!t)lookup.set(a,t=new Set())
      t.add(quad[(i+1)%4]);t.add(quad[(i+3)%4])
    }
  }
  const keys=new Set(s.loops.nape)
  const influence:Array<[number,number,number[]]>=[]
  for(let layer=0;layer<21;layer++){
    const ids=Array.from(keys)
    keys.clear()
    for(const k of ids){
      const ring=lookup.get(k)
      if(!ring)continue
      influence.push([k,.47*(1-smooth(1,21,layer)),Array.from(ring)])
      lookup.delete(k)
      for(const q of ring)keys.add(q)
    }
  }
  const smoothPos=new Float64Array(influence.length*3)
  for(let k=0;k<74;k++){
    let j=0
    for(const [id,r,adjacent] of influence){
      for(let i=0;i<3;i++){
        let sum=0
        for(const near of adjacent)sum+=s.points[near][i]
        smoothPos[j++]=mix(s.points[id][i],sum/adjacent.length,r)
      }
    }
    j=0
    for(const [id] of influence)for(let i=0;i<3;i++)s.points[id][i]=smoothPos[j++]
  }
  for(let id=0;id<s.points.length;id++){
    const [x,y,z]=s.points[id]
    if(y<444||z>869)continue
    const depth=(1-smooth(773,869,z))*smooth(444,519,y)
    s.shades[id]=lerp3(s.shades[id],warm(s,s.points[id]),depth)
  }
  if(!bust)return
  for(let j=1;j<=44;j++){
    const row=angles.map(a=>{
      const p=vertebra(a,mix(688,line(a)+3.3,j/44))
      return s.point(p,warm(s,p))
    })
    s.band(previous,row)
    previous=row
  }
  s.loops.neckline=previous
}

export function collar(){
  // Cut the neckline on the shoulder surface. A turned lip and two
  // piping cords use the true cloth normal at each point around the rim.
  const s=new Surface([36,54,56])
  const N=288
  const rows:number[][]=[
    [2.14,-1.24],[1.67,-.46],[.97,.46],[.41,1.37],[.24,2.26],[.42,3.32],
    [.97,4.18],[1.72,4.66],[2.58,4.91]
  ]
  for(let i=0;i<=21;i++)rows.push([3.17+i*.63,4.96+.44*sin(PI*i/22)])
  rows.push([16.82,4.94],[17.22,4.73],[17.63,4.29],[17.98,3.62],[18.22,2.6],[18.47,2.04],
    [18.86,2.16],[19.21,2.47],[19.68,2.88],[20.2,2.96],[20.73,2.89],[21.27,2.59])
  const seam=rows.length
  for(let i=0;i<=38;i++)rows.push([i/38,2.21])
  let previous:number[]=[]
  for(let i=0;i<rows.length;i++){
    const row=[]
    for(let j=0;j<N;j++){
      const a=TAU*(j/N-.5),v=cos(a),w=sin(a),cut=line(a)
      const band=i<seam
      const dy=band?rows[i][0]:mix(21.97,873-cut,rows[i][0])
      const y=cut+dy
      const tangent=diff(vertebra(a+.002,y),vertebra(a-.002,y))
      const down=diff(vertebra(a,y+.122),vertebra(a,y-.122))
      const normal=unit(cross3(tangent,down))
      const ripple=sin(22*a+.02*dy)+.5*cos(35*a-.041*dy)+.54*sin(15*a)
      const drift=smooth(4,39,dy)
      const hem=rows[i][1]+ripple*(.079+.488*drift)+.98*pad((dy-29)/5.1)*abs(w)
      const p=offset(vertebra(a,y),normal,hem)
      const shade=pad((dy-18.51)/.81)*.66+.058*pad((dy-15.46)/.512)
      const c=lerp3(s.skin,[8,12,18],shade+(band?.019:.041))
      row.push(s.point(p,c,[a/TAU,dy,i]))
    }
    if(previous.length)s.band(previous,row)
    previous=row
  }
  return s
}
