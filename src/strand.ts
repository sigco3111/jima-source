import * as T from 'three'
import {Draw,V,col,material} from './shape.ts'
import {rosette,oval} from './botany.ts'
import {random,noise,smooth,TAU,clamp,mix} from './math.ts'
import {EXPANSE,ground,path,isHavenCoast} from './map.ts'
import {coveStream,reefGaps} from './cove-scatter.ts'
import {erode,onRock,trimTips,type Outcrop} from './strandStone.ts'
import {strandShade} from './strandShade.ts'
import {spindrift} from './strandFoam.ts'
import {mineralPage,saltLeaf} from './strandWash.ts'
import {swimLanes} from './shoals.ts'
import {cells,chartX,chartZ,half,landSurface,openShore,shoreTile,shoreTiles} from './land.ts'
import type {World} from './world.ts'
import type {Boundaries} from './walk.ts'

const {sin,cos,PI,abs,pow,hypot,floor,min,max}=Math
const signed=(x:number,k:number)=>Math.sign(x)*pow(abs(x),k)

// Rasterise the actual submerged rock faces into the same chart used by
// the breakers. Foam follows the contours even around a tilted outcrop.
export function bakeFoam(chart:T.DataTexture,beach:Draw){
  const field=chart.image.data as Uint8Array
  const s=cells/(2*half)
  const p=beach.pos
  for(let i=0;i<beach.indices.length;i+=3){
    const a=beach.indices[i]*3,b=beach.indices[i+1]*3,c=beach.indices[i+2]*3
    if(min(p[a+1],p[b+1],p[c+1])>.58||max(p[a+1],p[b+1],p[c+1])<-.77)continue
    const x0=(p[a]+chartX)*s,x1=(p[b]+chartX)*s,x2=(p[c]+chartX)*s
    const y0=(p[a+2]+chartZ)*s,y1=(p[b+2]+chartZ)*s,y2=(p[c+2]+chartZ)*s
    const div=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
    if(abs(div)<.0000001)continue
    const left=max(0,Math.ceil(min(x0,x1,x2))),right=min(chart.image.width-1,floor(max(x0,x1,x2)))
    const top=max(0,Math.ceil(min(y0,y1,y2))),bottom=min(chart.image.height-1,floor(max(y0,y1,y2)))
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const u=((y1-y2)*(x-x2)+(x2-x1)*(y-y2))/div
      const v=((y2-y0)*(x-x2)+(x0-x2)*(y-y2))/div
      if(u<0||v<0||u+v>1)continue
      const h=p[a+1]*u+p[b+1]*v+p[c+1]*(1-u-v)
      const j=y*chart.image.width+x
      field[j]=max(field[j],Math.round(clamp((h+3)/4)*255))
    }
  }
  chart.needsUpdate=true
}
// Clusters of tiny fluted shells encrust a sheltered shoulder. Every rib
// starts under its own rock facet, including on the sloping upper ledges.
function shells(d:Draw,first:number,x:number,z:number,r:number,seed:number,support:T.Vector3[]){
  const end=d.indices.length,a=(z>0?-1:1)*PI*.5+.92*sin(seed)
  const radius=min(.091,.092*r)
  for(let j=0;j<4;j++){
    const angle=a+sin(j*2.4)*.184,k=r*(.58+.12*cos(j*2.4))
    const tx=x+cos(angle)*k,tz=z+sin(angle)*k*.84
    const y=onRock(d,first,tx,tz,-Infinity,end)
    if(y<.05||y>.82)continue
    const size=radius*(.98-.11*j),feet:T.Vector3[]=[]
    for(let i=0;i<8;i++){
      const b=i*TAU/8+seed,q=size*(i%2?.89:1)
      const X=tx+q*cos(b),Z=tz+q*sin(b)
      const h=onRock(d,first,X,Z,-Infinity,end)
      if(abs(h-y)>size*1.21)break
      feet.push(V(X,h-size*.19,Z))
    }
    if(feet.length!==8)continue
    support.push(...feet.map(p=>p.clone()))
    const cap=d.add(V(tx,y+.36*size,tz),0xbd5f41)
    for(const [i,p] of feet.entries()){
      d.add(p,i%2?0xca8055:0xe9ad78)
      d.add(p.lerp(V(tx,y,tz),.53).addScaledVector(V(0,1,0),size*(i%2?.72:.83)),0xffefc3)
    }
    for(let i=0;i<8;i++){
      const a=cap+1+i*2,b=cap+1+((i+1)%8)*2
      d.quad(a,a+1,b+1,b)
      d.indices.push(a+1,cap,b+1)
    }
  }
}

// At grazing angles the view through a shallow wave can reach past the
// edge of the cropped seabed. Carry its last blue wash under the horizon
// and taper the depth chart to open water before texture clamping starts.
function finishShelf(w:World,chart:T.DataTexture,[west,north,east,south]:number[],[lo,join,hi]:number[]){
  const sand=new Draw(),edge=48
  for(const [x0,z0,x1,z1] of [
    [west,north,join,lo],[west,hi,join,south],
    [west-edge,north-edge,east+edge,north],[west-edge,south,east+edge,south+edge],
    [west-edge,north,west,south],[east,north,east+edge,south]
  ]){
    sand.sheet(1,1,(u,v)=>V(mix(x0,x1,u),-1.57,mix(z0,z1,v)),0x43b7b0,undefined,true)
  }
  sand.build(w.root,'earth',false).name='Far seabed'
  const field=chart.image.data as Uint8Array,s=cells/(2*half)
  const [x0,z0,x1,z1]=[west,north,east,south].map((v,i)=>Math.round((v+(i%2?chartZ:chartX))*s))
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
    const gap=min(i-x0,x1-i,j-z0,z1-j)
    if(gap>=2.6*s)continue
    const k=j*chart.image.width+i
    field[k]=Math.round(field[k]*smooth(0,2.6*s,gap))
  }
}

export function seedStrand(w:World,bounds:Boundaries,chart:T.DataTexture){
  let rng=random(7722)
  const {height,extent,inset}=landSurface(w)
  finishShelf(w,chart,extent,inset)
  const coast=Array.from({length:shoreTiles+4},()=>({d:new Draw(),blocks:[] as Outcrop[],tuft:new Draw(),weed:new Draw()}))
  const zone=(x:number,z:number)=>coast[x<121?shoreTile(x,z):shoreTiles+(x>340?0:z<0?1:x>200?2:3)]
  const dark=col(0x434858),slate=col(0x747c87)
  const honey=col(0xd5b282),moss=col(0x75a141),lime=col(0xc1c751)
  const shale=col(0x355068),rush=col(0x4f9464),salt=col(0xf2d8a9)
  const lanes=swimLanes(w)
  function inCurrent(x:number,z:number,r:number){
    for(const loop of lanes){
      const {cx,cz,nx,nz,a,b,kite}=loop
      if(hypot(x-cx,z-cz)>a+r+1.78)continue
      const u=nz*(x-cx)-nx*(z-cz),v=nx*(x-cx)+nz*(z-cz)-.16
      const pad=(kite?1.265:.916)+r
      if(abs(u)>a+pad||abs(v)>b+pad)continue
      for(let i=0;i<40;i++){
        const angle=TAU*i/40
        if((u-a*sin(angle))**2+(v+b*cos(angle))**2<pad**2)return true
      }
    }
    return false
  }
  const stone=(x:number,z:number,r:number,h:number,crowned:boolean,shelf=false)=>{
    if(shelf&&(x+1.45*r>extent[2]-.45||z-1.45*r<extent[1]+.45))return
    if(shelf&&(!openShore(x,z,r*1.28)||path(x,z)<1.15+r||inCurrent(x,z,r*1.18)))return
    const {d,tuft,blocks}=zone(x,z)
    const bed=height(x,z),y=shelf?bed:ground(x,z),seed=TAU*rng()
    const width=mix(.711,.963,rng())
    const terrain=y>.052
    const top=y+h
    if(y<0&&top>-.481&&inCurrent(x,z,r*1.122))return
    const sections=r>.58?22:r>.294?14:r>.153?10:7
    const rings=r>.58?12:r>.294?8:r>.153?5:4
    // Retain every silhouette ring while collapsing the buried cap.
    const rows=rings>=8?rings*.75:rings
    const level=(v:number)=>v===0?0:(v*rows+rings-rows)/rings
    const base=slate.clone().lerp(dark,rng()*.92),edge=honey.clone().lerp(slate,.21+.55*rng())
    if(shelf){
      base.lerp(shale,.63)
      edge.lerp(salt,.19+.21*cos(seed))
    }
    const side=rng()-.5,front=rng()-.5
    const rough=(x:number,z:number)=>noise(x*2.53,z*2.53)*.13+noise(x*5.991,z*5.991)*.052
    const detailed=r>.176&&top>-.17
    const first=d.indices.length
    const rim=d.sheet(sections,rows,(u,v)=>{
      v=level(v)
      const a=TAU*u,b=(v-.5)*PI
      const t=signed(sin(b),shelf?.65:.77)
      const lip=pow(max(0,cos(b)),shelf?.514:.687)
      const n=.067*sin(a*3+seed)+.047*sin(6*a+2.*b-.67)+.056*cos(a*4+b*3+seed*2.7)
      const q=r*lip*(.969+n-.112*t+(shelf?.023*sin(b*12+sin(a+seed)):0))
      const dx=q*cos(a)+side*t*.35*r,dz=q*sin(a)*width+front*t*.285*r
      const rise=rough(x+dx*.628,z+dz*.628)*r
      const offset=(shelf?.215:.124)*dx-.093*dz
      const py=bed+max(h,.18*r)*(t*.868+.107)+rise+offset
      return V(x+dx,t<-.25?min(py,height(x+dx,z+dz)-.046-.056*r):py,z+dz)
    },(u,v,p)=>{
      if(detailed)return base // pigment comes from the new surface after the contact bake
      v=level(v)
      const blotch=noise(p.x*3.99,p.z*4.61)+.41*noise(p.x*16.83,p.z*14.3)
      const lichen=top>.126&&crowned?(shelf?
        smooth(.657,.709,v+.186*blotch+.057*sin(4*TAU*u+seed)):
        smooth(.57,.601,v+.192*blotch)):0
      const shade=base.clone().lerp(edge,smooth(.26,.92,v+.114*blotch))
      const green=moss.clone().lerp(lime,smooth(.436,1.021,v+.251*blotch))
      if(shelf){
        // Pale sediment follows the tilted strata. The wet band and
        // the low, blue-green moss keep to the horizontal tide line.
        const vein=smooth(.072,.016,abs(v-.65+.058*blotch))
        shade.lerp(salt,.62*vein).lerp(shale,.32*smooth(.21,-.044,p.y+.057*blotch))
        green.lerp(rush,smooth(.83,.06,p.y+.117*blotch))
      }
      return shade.lerp(green,lichen).multiplyScalar((.707+.293*smooth(-.043,.147,p.y))*(.833+.211*blotch))
    })
    // Join the meridian and both poles so the painted light wraps
    // continuously around the stone. Omit collapsed triangles.
    const weld=(i:number)=>{
      const j=floor((i-rim)/(sections+1))
      return rim+j*(sections+1)+(j===0||j===rows?0:(i-rim)%(sections+1)%sections)
    }
    let next=first
    for(let i=first;i<d.indices.length;i+=3){
      const a=weld(d.indices[i]),b=weld(d.indices[i+1]),c=weld(d.indices[i+2])
      if(a===b||b===c||c===a)continue
      d.indices[next++]=a;d.indices[next++]=b;d.indices[next++]=c
    }
    d.indices.length=next
    const support:T.Vector3[]=[]
    if(detailed){
      blocks.push({rim,first,end:next,rings,rows,sections,x,z,r,seed,moss:crowned&&top>.126,bed,h,support})
    }
    if(r>.176&&top>-.26){
      const set=y<-.095&&top<.192?bounds.reefs:bounds.rocks
      set.push({x,z,r:r*1.035})
    }
    const root=(tx:number,tz:number)=>{
      const floor=height(tx,tz)
      const p=V(tx,onRock(d,first,tx,tz,floor)-.008,tz)
      if(p.y>floor)support.push(p)
      return p
    }
    if(top>.16&&r>.41&&crowned){
      const tone=shelf?(seed<2?0xb1d557:seed<4?0x68b958:0xcbd343):0x99bc45
      const mid=root(x+side*r*(shelf?.53:.193),z+front*r*(shelf?.5:.2))
      const start=tuft.count
      rosette(tuft,rng,mid,.23+.281*r,10,tone,0x1d5446,.081,5)
      if(shelf&&r>.84&&seed<4.2){
        const p=root(x-side*r*.73,z-front*r*.83)
        rosette(tuft,random(733+floor(seed*100)),p,.27+.07*r,7,0x70b04b,0x245454,.017,3)
      }
      // Let the outer leaves arch over the next high point. Otherwise
      // their tips can disappear into a tilted ledge and reappear beyond.
      if(shelf)for(let i=start;i<tuft.count;i++){
        const t=tuft.uv[2*i+1]
        if(t===0)continue
        const j=3*i,x=tuft.pos[j],z=tuft.pos[j+2]
        const clearance=.023+t*.049
        tuft.pos[j+1]=max(tuft.pos[j+1],onRock(d,first,x,z,height(x,z))+clearance)
      }
    }
    if(terrain&&r>.317)for(let i=0;i<(shelf?3:6);i++){
      const a=TAU*rng(),tx=x+cos(a)*r,tz=z+sin(a)*r*width
      if(ground(tx,tz)>.34)rosette(tuft,rng,root(tx,tz),.211+.287*rng(),7,0x629731,0x155845,.115,3)
    }
    if(shelf&&top>.11&&r>.51&&seed<5.19)shells(d,first,x,z,r,seed,support)
  }
  // Keep independent seeds for the three shores around the original
  // inlet. Changes to the long valley cannot rearrange these silhouettes.
  function families(seed:number,groups:number[][]){
    rng=random(seed)
    for(const [x,z,r,h] of groups){
      stone(x,z,r,h,true)
      for(let j=0;j<7;j++){
        const a=j*2.399+z*.371,s=r*(.18+.444*rng()**1.31),q=r+.668*s
        const u=x+cos(a)*q,v=z+sin(a)*q*.71
        if(path(u,v)<.83+s)continue
        stone(u,v,s,s*(.39+.453*rng()),j%2===0)
      }
    }
  }
  families(7722,[
    [-12.81,-2.571,1.563,1.973],[-8.614,-4.092,1.298,1.262],
    [-9.906,1.172,.419,1.234],[-14.912,2.21,1.21,1.559],
    [-7.452,-5.332,.72,.604],[-5.67,-6.943,.875,.665],
    [-10.912,7.293,.71,.831],[-15.792,9.451,1.18,1.453],
    [-17.11,13.497,.89,1.142],[-14.627,19.493,.837,.574],
    [-2.933,11.553,.627,.486],[3.218,10.715,.512,.362],[5.979,9.41,.621,.608]
  ])
  families(2785744007,[
    [3.774,-13.27,1.053,1.428],[1.553,-12.747,.717,.997],[.263,-12.112,.477,.699]
  ])
  families(2662700054,[
    [9.587,22.601,.93,.933],
    [-1.48,24.52,1.229,.721],[-6.218,26.313,1.12,1.082],[-12.866,22.974,.84,.538],
    [-5.29,20.186,.777,.777],[3.67,20.143,.978,.683],[-11.17,16.42,.552,.43]
  ])
  rng=random(3610002977)
  for(let j=0;j<424;j++){
    const x=rng()*42-19,z=rng()*44-17,y=ground(x,z)
    if(y>-.216||y<-.986)continue
    stone(x,z,.076+.191*rng(),min(-y*.467,.27*rng()),false)
  }

  // Stands of translucent tide fern and branching, pearled coral.
  function tideGarden(i:number,x:number,z:number){
    const y=height(x,z)
    if(y>-.232||y<-.928||bounds.swimBlock(x,z,.34)||inCurrent(x,z,.45))return
    const {weed,d}=zone(x,z)
    const base=V(x,y-.042,z)
    const h=min(.512,-y*.773)
    d.egg([x,y-.019,z],[h*.52,h*.23,h*.48],0x316c70,8,4)
    const start=weed.count
    if(i%3===0){
      const red=i%2===1
      const tone=red?0xfc7b5f:0x8f82de
      const tip=red?0xffd99b:0xffb1c3
      for(let j=0;j<6;j++){
        const a=j*TAU/6+.27,h1=h*(.578+.42*rng())
        const dir=V(h1*.535*cos(a),h1,h1*.535*sin(a))
        const mid=base.clone().addScaledVector(dir,.45)
        const end=base.clone().add(dir)
        weed.stroke([base,mid,end],[.031,.024,.014],tone,5,2)
        for(let k=0;k<4;k++){
          const from=mid.clone().lerp(end,k*.29)
          const arm=from.clone().add(V((k%2?1:-1)*h1*.204,h1*.216,.061*cos(k)))
          weed.stroke([from,arm],[.016,.011],tone,4,1,1,false)
          weed.egg(arm,[.025,.038,.025],tip,5,3)
        }
      }
    }else{
      for(let j=0;j<15;j++){
        const a=j*TAU/15,h1=h*(.542+.531*rng())
        const tip=base.clone().add(V(h1*.778*cos(a),h1,h1*.71*sin(a)))
        oval(weed,base,tip,.061+.033*rng(),V(.251*cos(a),.839,.477),.056,0x156b66,j%3?0x65ae55:0xbdcd52,3)
      }
    }
    for(let j=start;j<weed.count;j++)weed.uv[j*2+1]=clamp((weed.pos[j*3+1]-base.y)/h)
    bounds.reefs.push({x,z,r:h*.76})
  }
  rng=random(4278094205)
  for(let i=0;i<322;i++)tideGarden(i,rng()*41-18,rng()*42-16)

  // A seam of blue stone breaks the surface on the exposed beaches.
  // The last coordinate is the strike of each seam, measured in plan.
  // Leave the beaches between these ribs open to the distant islets.
  const seams=[
    [21.71,20.48,1.42,1.01,.39],
    [24.68,21.03,1.09,.88,.78],[27.18,20.45,.62,.58,.33],
    [29.46,19.93,1.31,1.46,.37],[31.08,20.87,.72,.52,.19],
    [36.18,20.17,.76,.68,-.28],[37.04,18.94,.46,.41,-.65],
    [43.63,19.82,.88,.93,-.61],[44.14,20.94,.65,.74,-.73],
    [46.74,20.21,1.34,1.04,-.84],[49.22,19.48,.53,.38,-.27],
    [52.07,12.51,1.18,1.32,-.41],[53.78,12.24,.84,.58,-.38],
    [55.36,9.66,.52,.37,-.82],[57.36,6.77,1.11,1.25,-1.43],
    [55.91,3.72,.43,.35,-1.26],[56.83,.437,1.32,1.17,-1.18],
    [57.92,-.38,.75,.96,-1.24],[56.63,-3.85,.66,.52,-1.32],
  ]
  const westCove=[
    [-27.93,4.77,.75,.68,-.61],[-29.52,5.51,1.06,.89,-.88],
    [-31.71,7.53,.87,.52,-1.19],[-33.01,10.14,.72,.81,-1.16],
    [-27.35,9.27,.53,.35,1.18],[-31.2,22.43,1.15,1.1,.86],
    [-27.37,24.25,.86,.63,.53],[-24.48,24.71,.49,.55,.29],[-19.48,24.55,1.09,.75,-.35]
  ]
  rng=random(5729)
  function seam(x:number,z:number,r:number,h:number,a:number){
    stone(x,z,r,h,r>.85,true)
    const dx=cos(a),dz=sin(a)
    for(let j=0;j<2+floor(3*r);j++){
      const along=(j%2?-1:1)*r*(.76+.236*j+.35*rng())
      const across=r*(rng()-.53)*1.28
      const s=r*(.53+.164*rng())/(1+j*.55)
      const tx=x+along*dx-across*dz,tz=z+along*dz+across*dx
      if(height(tx,tz)<.47)stone(tx,tz,s,s*(.37+.52*rng()),j===0&&r>1,true)
    }
  }
  for(const [x,z,r,h,a] of seams)seam(x+EXPANSE,z,r,h,a)
  // Keep the original drawing state at the mouth of the waking cove.
  rng=random(2583503884)
  for(const [x,z,r,h,a] of westCove)seam(x,z,r,h,a)

  // Pick out the ends of the valley's ridges. Each outcrop sits at a
  // signed distance from the first breaker and follows the local bearing
  // of the beach, so steep banks and shallow coves get different profiles.
  const waterline=(x:number,side:number)=>{
    let z=8
    while(z<65&&height(x,z*side)>.026)z+=.5
    for(let step=.25;step>.004;step*=.5)if(height(x,(z-step)*side)<=.026)z-=step
    return z*side
  }
  function headlands(side:number,sites:number[][]){
    for(const [x,offset,r,h,angle] of sites){
      const bearing=Math.atan2(waterline(x+1.35,side)-waterline(x-1.35,side),2.7)
      seam(x,waterline(x,side)+offset*side,r,h,bearing+angle)
    }
  }
  rng=random(2291)
  headlands(1,[
    [12.77,.42,.77,.71,.23],[16.47,-.18,.86,1.02,-.48],
    [18.79,.37,1.63,1.74,.29],[20.37,1.54,.72,.61,.21],
    [24.53,.13,.62,.42,.51],[28.17,1.47,1.15,1.24,-.13],
    [32.82,-.42,.53,.45,.33],[35.74,.12,1.02,.71,-.48],
    [41.35,.94,1.46,1.79,.23],[42.89,.08,.73,.69,.09],
    [47.61,.16,.93,.71,.12],[50.46,.72,.49,.51,-.15],
    [54.02,1.82,1.3,1.08,.68],[58.69,.09,.63,.52,-.27],
    [61.38,-.31,1.09,1.14,.14],[66.27,.57,1.45,1.51,-.47],
    [67.94,1.12,.79,.78,-.61],[72.56,-.09,.76,.91,.12]
  ])
  // Resume the cove's original stream here. Regrading a beach at
  // Haven changes which of the southern shelves receive smaller rocks.
  rng=random(762488209)
  headlands(-1,[
    [11.54,.31,.84,.73,.36],[15.83,.12,1.37,1.53,.47],
    [21.18,-.27,.64,.69,-.21],[25.92,.87,1.15,1.21,-.31],
    [30.36,1.14,1.39,1.63,.25],[31.91,.08,1.02,.94,.38],
    [36.48,.17,.52,.46,-.43],[42.31,.48,1.31,1.35,-.09],
    [45.32,1.43,.68,.76,.28],[48.03,.08,.66,.53,.12],
    [53.79,.26,.53,.44,.61],[57.67,.86,1.81,2.03,-.18],
    [59.28,1.34,.92,.98,-.13],[65.71,-.16,.84,.75,.09],
    [70.84,.46,1.35,.92,-.19],[73.49,.71,.71,.64,.31]
  ])
  // Low rubble and translucent fronds on the same shelves beyond
  // the breakers. Small stands are spaced by the actual water depth.
  function rubble(i:number,x:number,z:number){
    if(x>=-19&&x<=23&&z>=-17&&z<=27)return
    const y=height(x,z)
    if(y>-.157||y<-.965||!openShore(x,z,.56)||bounds.swimBlock(x,z,.26))return
    if(i%2&&noise(x*.73,z*.73)>-.27)tideGarden(i,x,z)
    else stone(x,z,.095+.185*rng(),min(-y*.58,.074+.138*rng()),false,true)
  }
  const inlet=coveStream(974192328)
  for(let i=0;i<reefGaps.length;i+=2){
    rng=inlet(reefGaps[i+1])
    rubble(reefGaps[i],rng()*152-36,rng()*80-44)
  }
  rng=random(974192328)
  for(let i=0;i<2630;i++){
    const x=rng()*(96+EXPANSE)-36,z=rng()*80-44
    if(x>=23)rubble(i,x,z)
  }
  // Two runs of blue rock rise from the surf behind the upper gardens.
  // Leave a low saddle between the two northern points for the view
  // across the orchard. The long faces turn with the underlying coast.
  rng=random(628404)
  for(const [u,z,r,h,a] of [
    [12.03,-31.81,1.38,1.96,-.91],[14.46,-34.57,2.03,3.62,-1.27],
    [15.61,-36.73,1.35,2.81,-.68],[17.04,-38.99,1.11,1.59,-.31],
    [14.48,-43.77,.89,.94,-1.53],[15.16,-50.29,1.47,1.82,-.95],
    [17.61,-54.43,2.13,3.49,-1.03],[19.8,-58.69,1.38,1.73,-.54],
    [23.92,-61.69,1.98,3.73,-.29],[26.08,-60.12,1.83,4.46,.13],
    [27.19,-62.33,1.51,1.62,.22],[30.63,-61.93,.88,1.04,.37],
    [33.82,-59.89,1.19,1.46,.65],[35.14,-57.96,1.04,1.41,.58],
    [38.67,-57.47,.61,.53,.13],[41.39,-57.34,.75,.78,-.27],
    [45.34,-57.51,1.46,1.92,-.69],[47.46,-60.28,1.23,1.45,-.51],
    [51.91,-60.45,1.71,2.21,.44],[54.29,-58.73,2.14,3.97,.51],
    [56.43,-58.06,1.85,2.09,.78],[58.66,-56.3,1.05,1.18,1.05],
    // Follow the exposed waterline around Moon Cape. The original
    // seam would put two outcrops in the wolf's clearing.
    ...(isHavenCoast()?[
      [64.18,-52.44,.97,.83,.17],[69.38,-51.29,1.56,2.32,.48],
      [75.21,-45.26,.86,.94,1.32],[74.18,-41.3,.68,.58,1.82],
      [68.5,-34.58,.92,.82,2.28]
    ]:[
      [60.86,-49.58,.97,.83,1.49],[61.38,-47.03,1.56,2.32,1.21],
      [61.83,-42.88,.86,.94,1.32],[60.36,-38.17,.68,.58,1.57],
      [61.28,-33.62,.92,.82,1.27]
    ]),
    [61.02,-27.9,1.84,3.51,1.26],
    [60.67,-25.37,1.26,2.46,1.54],[60.24,-22.46,.71,1.01,1.37],
    [59.44,-15.18,1.37,1.82,1.47],[59.38,-10.06,1.08,1.06,1.22]
  ])seam(u+EXPANSE,z,r,h,a)
  for(let j=0;j<588;j++){
    const x=69+rng()*50,z=-65+47*rng()
    if(height(x,z)<-.16&&openShore(x,z,.58))tideGarden(j,x,z)
  }
  // Leave gaps for the view from each trail. The colonies below grow on
  // the submerged shelf, wherever their chosen transect first reaches
  // 30 cm of water. They inherit the original surf, erosion and roots.
  rng=random(36927)
  for(const [a,b,dx,dz,r,h] of [
    [380,-41,1,0,1.32,1.11],[380,-38.7,1,0,.65,.66],[380,-28,1,0,1.67,1.16],
    [233,101,0,1,1.46,1.23],[237,101,0,1,.86,.67],[248,101,0,1,1.22,.69],
    [286,-175,0,-1,1.73,2.16],[296,-175,0,-1,1.34,1.23],[299,-175,0,-1,.6,.58],
    [154,65,0,1,1.27,.91],[165,65,0,1,1.56,1.62]
  ]){
    let d=0
    while(d<40&&height(a+d*dx,b+d*dz)>-.3)d+=.3
    if(d>=40)continue
    const x=a+d*dx,z=b+d*dz
    seam(x,z,r,h,Math.atan2(dx,-dz)+.33*rng())
    for(let i=0;i<13;i++){
      const tangent=(rng()-.5)*8.2,out=.08+1.96*rng()
      tideGarden(i,x+dx*out-dz*tangent,z+dz*out+dx*tangent)
    }
  }
  const rock=material('stone'),leaf=material('leaves'),coral=new T.Group()
  const halophyte=material('leaves')
  halophyte.map=saltLeaf()
  halophyte.alphaTest=.42
  rock.map=mineralPage()
  const spray=spindrift(height),shade=strandShade(w.root,height)
  coral.name='Lantern reef'
  w.root.add(coral)
  for(const {d,tuft,weed,blocks} of coast){
    if(d.count){
      bakeFoam(chart,d)
      erode(d,blocks,rock,w.root,spray.edge,shade.settle)
    }
    if(tuft.count)trimTips(tuft).build(w.root,halophyte,false).name='Halophytes'
    if(weed.count)trimTips(weed).build(coral,leaf,false).name='Lantern reef'
  }
  shade.build()
  spray.build(coral)
  return coral
}
