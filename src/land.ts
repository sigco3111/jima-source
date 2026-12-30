import {riverBed} from './stream-bed.ts'
import {onNorthBank} from './folk-ground.ts'
import {coveStream,gritGaps} from './cove-scatter.ts'
import {fitNormals} from './fit-normals.ts'
import {capeDetail} from './land-distance.ts'
import * as T from 'three'
import {Draw,V,col,material} from './shape.ts'
import {EXPANSE,coast,ground,inletTrail,meadow,path,way} from './map.ts'
import {clamp,noise,smooth,random} from './math.ts'
import {eastGrid,upperVertex,westGrid} from './uplands.ts'
import {shelfBiome,shelfClearance,shelfRoutes} from './shelf.ts'
import type {World} from './world.ts'

export const half=122
export const cells=1220

// Four masks share a small, repeating sheet. Paint into a torus before
// generating mip levels so a pan can never reveal a clipped brush tip.
// The channels hold washes, broken bristles, grit and sparse shell flecks.
let pigment:T.DataTexture|undefined
export function groundPigment(){
  if(pigment)return pigment
  const size=512,mask=size-1
  const paper=new Uint8Array(size*size*4).fill(128),rand=random(2708)
  function mark(c:number,x:number,y:number,angle:number,r:number,h:number,bend:number,value:number){
    const a=Math.cos(angle),b=Math.sin(angle)
    const dx=Math.abs(r*a)+Math.abs(h*b)*1.6,dy=Math.abs(r*b)+Math.abs(h*a)*1.6
    const left=Math.floor(x-dx)
    for(let j=Math.floor(y-dy);j<=y+dy;j++){
      for(let i=left;i<=x+dx;i++){
        const u=((i-x)*a+(j-y)*b)/r
        if(Math.abs(u)>=1)continue
        const v=(((j-y)*a-(i-x)*b)/h+bend*(u*u-.3))*(1+.26*u)
        const strength=1-u*u*(.58+.42*u*u)-v*v
        if(strength<=0)continue
        const k=4*((j&mask)*size+(i&mask))+c
        paper[k]=clamp(paper[k]+value*Math.min(1,3.1*strength),0,255)
      }
    }
  }
  for(let i=0;i<128;i++){
    const x=size*rand(),y=size*rand(),a=.85*(rand()-.5),r=9+38*rand(),h=2+r*rand()*.25
    const amount=(rand()<.55?-1:1)*(21+rand()*48),curl=.92*rand()-.46
    mark(0,x,y,a,r,h,curl,amount)
    for(let j=0;j<4;j++){
      const d=h*(rand()-.5)*2.81
      mark(1,x+r*(rand()-.5),y+d,a+rand()*.22-.11,r*(.17+rand()*.61),.68+rand()*2.2,
        curl,amount*(rand()<.33?-.92:1.31))
    }
  }
  for(let i=0;i<420;i++){
    const x=size*rand(),y=size*rand(),a=rand()*Math.PI
    const value=rand()<.53?1:-1
    for(let j=0;j<5;j++){
      const reach=7+j*4
      const r=rand()**2
      mark(2,x+(rand()-.5)*reach,y+(rand()-.5)*reach,a+1.4*rand(),
        1.1+2.7*r,.74+1.4*r,.37,value*(26+97*rand()))
    }
    if(i%4===1){
      const r=rand()
      mark(3,x,y,a,1.82+r*4,.95+1.32*r,.55,value*(68+55*rand()))
    }
  }
  const map=pigment=new T.DataTexture(paper,size,size)
  map.name='Oyster sand'
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

// The red tidal chart keeps its 20 cm texels. The two land lattices
// share one indexed seam, so a far view never needs the camera to re-tile.
export const chartX=45,chartZ=208,chartWidth=2281,chartHeight=1701
const lattice=(g:typeof westGrid,start:number,side:number,rows:number)=>({
  ...g,start,side,rows,stride:g.width+1,count:(g.width+1)*(g.depth+1),
  endX:g.x+g.width*g.step,endZ:g.z+g.depth*g.step
})
const west=lattice(westGrid,0,104,111),east=lattice(eastGrid,west.count,64,64)
// Haven extends beyond the survey seam. Keep the original lattice
// for the two-grid expedition and its matching east vertices.
const haven=lattice({...westGrid,width:904},0,104,111)
const joinFrom=Math.round((west.z-east.z)/east.step),joinTo=joinFrom+west.depth/3
const seam=(j:number)=>west.width+3*(j-joinFrom)*west.stride
const waterByte=(y:number)=>Math.round(clamp((y+3)/4)*255)
function paintDepth(field:Uint8Array){
  // Rasterise the actual two triangles under each 3×3 block of texels.
  // Saturate dry high ground as a unit. Preserve true submarine depth.
  const x0=Math.round((east.x+chartX)*5),z0=Math.round((east.z+chartZ)*5)
  for(let j=0;j<east.depth;j++)for(let i=0;i<east.width;i++){
    const a=upperVertex(i,j),b=upperVertex(i+1,j),d=upperVertex(i,j+1),c=upperVertex(i+1,j+1)
    const k=x0+3*i+(z0+3*j)*chartWidth
    if(Math.max(a,b,c,d)<=-3)continue
    if(Math.min(a,b,c,d)>=1){
      for(let t=k;t<=k+2*chartWidth;t+=chartWidth)field[t]=field[t+1]=field[t+2]=255
    }else{
      for(let v=0;v<3;v++)for(let u=0;u<3;u++){
        const y=u+v<=3?a+((b-a)*u+(d-a)*v)/3:c+((b-c)*(3-v)+(d-c)*(3-u))/3
        field[k+u+v*chartWidth]=waterByte(y)
      }
    }
  }
}

export function createLand(w:World,village=false){
  const field=new Uint8Array(chartWidth*chartHeight)
  const grass=col(0x93bb4c),moss=col(0x54864d),light=col(0xd4d874)
  const waterbed=col(0x43b7b0),top=col(0xffdfb2),sand=col(0xe8ba8b),wet=col(0xd7ad88)
  const ochre=col(0xbd825c),earth=col(0x815842)
  const meadowTone=new T.Color(),shore=new T.Color()
  function pigment(x:number,y:number,z:number){
    if(y< -1.1)return waterbed
    const n=noise(.44*x,.44*z)+noise(x*1.47,z*1.47)*.41
    const plant=y<.16?0:meadow(x,z,y)
    meadowTone.copy(grass).lerp(moss,smooth(-.16,.97,n)).lerp(light,smooth(-.31,-.94,n))
    if(plant===1)return meadowTone.multiplyScalar(1+.043*n)
    // Worn ground is pale down the middle. Draw the umber verge under
    // the plants, leaving broken apricot washes across the dry beach.
    const drift=y>.027?noise(.66*x+.17*z+n*.26,.49*z-.17*x):0
    const age=smooth(.414,.874,y)
    const verge=age?smooth(.246,.795,path(x,z)+.136*drift+.118*n):0
    shore.copy(sand).lerp(top,clamp(.51+.49*drift+.29*n))
      .lerp(ochre,age*(.142+.59*verge))
      .lerp(earth,plant*(1-plant)*2.26)
      .lerp(wet,1-smooth(.032,.231,y+.015*n))
      .lerp(waterbed,1-smooth(-.99,.02,y))
    return shore.lerp(meadowTone,plant).multiplyScalar(1+.04*n)
  }
  const lime=col(0xabc64e),olive=col(0x759541),orchid=col(0x91879a)
  const straw=col(0xdebf77),reed=col(0x469377),fir=col(0x357861)
  const mineral=col(0xaabcb5),salt=col(0xf0d4ae),clay=col(0xba7852)
  const blades=new T.Color(),mud=new T.Color(),glaze=new T.Color()
  function wash(x:number,y:number,z:number){
    if(y< -1.1)return waterbed
    if(village||x<=113)return pigment(x,y,z)
    const n=noise(.087*x,.068*z),stipple=noise(.485*x,.447*z)
    const stain=noise(x*.17+z*.063,.32*z-x*.092+n*.28)
    const stray=.23*stipple+.28*stain
    const high=smooth(-74,-100,z+7*n),tidal=smooth(20,56,z+8*n)
    const east=smooth(289,361,x+14*n),bare=smooth(.075,.68,y+stray*.19)
    // Salt bleaching on the outer shore, reed roots in the shallows,
    // cooler exposed stone on the north ridge. The higher bands follow
    // the sweep of the land and break before the next patch of grass.
    const band=.47+.37*n+.16*stain+.07*stipple
    blades.copy(olive).lerp(lime,clamp(band)).lerp(fir,high*(1-.31*band))
      .lerp(reed,tidal).lerp(straw,clamp((.51*tidal+east*.82)*(.71+.84*stain)))
    const vein=smooth(.45,.97,.37*n+.35*stain+.49+.24*Math.sin(.13*x+.07*z+1.16*y))
    glaze.copy(orchid).lerp(mineral,vein)
    blades.lerp(glaze,smooth(12,22,y+3*stain)*(.66+.34*vein))
    const edge=shelfClearance(x,z)+.74*stray+.36*n+.08*stipple
    const worn=smooth(-1.54,.13,edge)+.161*stain
    mud.copy(top).lerp(sand,clamp(.52-.48*band+.55*worn))
      .lerp(clay,clamp((.62*worn+.08*n)*bare)).lerp(salt,east*.55)
      .lerp(wet,1-smooth(.04,.31,y+.087*stray))
      .lerp(waterbed,1-smooth(-1,.008,y))
    const grass=bare*smooth(-.3,.48,edge)
    mud.lerp(blades,grass).multiplyScalar(1+.092*stain+.092*stipple-.29*grass*(1-grass))
    return x>=120?mud:mud.lerp(pigment(x,y,z),smooth(120,113,x))
  }
  const grids=village?[haven]:[west,east]
  const count=village?haven.count:west.count+east.count
  const position=new T.BufferAttribute(new Float32Array(count*3),3)
  const color=new T.BufferAttribute(new Float32Array(count*3),3)
  const uv=new T.BufferAttribute(new Float32Array(count*2),2)
  for(const g of grids)for(let j=0;j<=g.depth;j++){
    const z=g.z+j*g.step,row=g.start+j*g.stride
    for(let i=0;i<=g.width;i++){
      const x=g.x+i*g.step,k=row+i
      let y=-9
      if(g===east)y=upperVertex(i,j)
      // The north bank now crosses the old empty-sea tile. Sample both
      // the painted terrain and its tide atlas through the new shore.
      else if(z>=-46.99||x>=59||village&&onNorthBank(x,z)){
        y=riverBed(x-EXPANSE,z,ground(x,z))
        field[(Math.round((west.z+chartZ)*5)+j)*chartWidth+Math.round((west.x+chartX)*5)+i]=waterByte(y)
      }
      if(y<-.936)y=y< -3.5?-1.556:-.936+.62*Math.tanh((y+.936)/.62)
      const tone=wash(x,y,z)
      position.setXYZ(k,x,y,z)
      color.setXYZ(k,tone.r,tone.g,tone.b)
      uv.setXY(k,i/g.width,j/g.depth)
    }
  }
  if(!village)paintDepth(field)
  // Resolve each coarse edge into the three actual western segments.
  // Pin the two intermediate samples to its precise Float32 line, even
  // where rolling the seabed warped a submerged vertex.
  if(!village)for(let j=joinFrom;j<joinTo;j++){
    const a=seam(j),d=seam(j+1)
    for(let i=a+west.stride;i<d;i+=west.stride){
      const t=(position.getZ(i)-position.getZ(a))/(position.getZ(d)-position.getZ(a))
      position.setY(i,position.getY(a)+t*(position.getY(d)-position.getY(a)))
      for(let c=0;c<3;c++)color.setComponent(i,c,color.getComponent(a,c)+t*(color.getComponent(d,c)-color.getComponent(a,c)))
    }
  }
  const indices=new Uint32Array(count*6),tiles:{list:Uint32Array,bounds:T.Box3,width:number,depth:number}[]=[]
  let cursor=0
  for(const g of grids)for(let j=0;j<g.depth;j+=g.rows)for(let i=0;i<g.width;i+=g.side){
    const end=Math.min(j+g.rows,g.depth),right=Math.min(i+g.side,g.width)
    const start=cursor,k=g.start+j*g.stride+i
    let low=Infinity,high=-Infinity
    for(let v=j;v<=end;v++)for(let a=g.start+v*g.stride+i,b=a+right-i;a<=b;a++){
      const y=position.getY(a)
      low=Math.min(low,y);high=Math.max(high,y)
    }
    if(low===high&&high< -1.5){
      const d=k+(end-j)*g.stride
      indices.set([k,d,k+right-i,d,d+right-i,k+right-i],cursor);cursor+=6
    }else for(let v=j;v<end;v++)for(let u=i;u<right;u++){
      let a=g.start+v*g.stride+u,d=a+g.stride
      const b=a+1,c=d+1
      if(g===east&&u===0){
        if(v>=joinFrom&&v<=joinTo)a=seam(v)
        if(v+1>=joinFrom&&v+1<=joinTo)d=seam(v+1)
        if(v>=joinFrom&&v<joinTo){
          for(let s=0;s<2;s++){
            indices[cursor++]=a;indices[cursor++]=a+west.stride;indices[cursor++]=b
            a+=west.stride
          }
        }
      }
      indices[cursor++]=a;indices[cursor++]=d;indices[cursor++]=b
      indices[cursor++]=d;indices[cursor++]=c;indices[cursor++]=b
    }
    const bounds=new T.Box3(V(position.getX(k),low,position.getZ(k)),V(position.getX(k+right-i),high,position.getZ(k+(end-j)*g.stride)))
    tiles.push({list:indices.subarray(start,cursor),bounds,width:right-i,depth:end-j})
  }
  const all=new T.BufferGeometry(),m=material('earth')
  all.setAttribute('position',position)
  all.setAttribute('color',color)
  all.setAttribute('uv',uv)
  all.setIndex(new T.BufferAttribute(indices.subarray(0,cursor),1))
  fitNormals(all)
  // Both samplers read the same smooth normal along the dividing edge.
  const n=all.attributes.normal
  if(!village)for(let j=joinFrom;j<=joinTo;j++){
    const k=seam(j)
    n.setXYZ(east.start+j*east.stride,n.getX(k),n.getY(k),n.getZ(k))
  }
  // Let the terrain colours reveal the shale strata
  // on the steepest slopes. A broken ledge follows height around folds.
  const shale=col(0x5f7986),limewash=col(0xddc2a1)
  for(let k=0;k<count;k++){
    const x=position.getX(k),y=position.getY(k)
    // Reserve negative U on the seaward face of the north capes. Decals
    // and other earth meshes keep their normal 0..1 coordinates.
    if(x>(village?8:65)&&(village||x<119)&&y>-.82&&n.getY(k)<.95){
      const z=position.getZ(k)
      if(z< -21){
        const side=village?smooth(8,14,x):smooth(65,68,x)
        const band=smooth(-21,-27,z)*side*(village?1:smooth(119,116,x))*smooth(5.8,3.64,coast(x,z))
        if(band>0)uv.setX(k,-band)
      }
    }
    if(village||x<114||y<.21||n.getY(k)>.918)continue
    const z=position.getZ(k),mottle=noise(.32*x,.33*z)
    const vein=.56+.32*Math.sin(2.46*y+.416*x+.185*z+.53*mottle)+.31*mottle
    const cliff=smooth(.918,.676,n.getY(k))*smooth(.21,.88,y)*smooth(114,119,x)
    glaze.copy(shale).lerp(limewash,.06+.78*smooth(.34,1.23,vein))
    blades.fromBufferAttribute(color,k).lerp(glaze,cliff)
    color.setXYZ(k,blades.r,blades.g,blades.b)
  }
  for(const {list,bounds,width,depth} of tiles){
    const chunk=new T.BufferGeometry()
    for(const [k,a] of Object.entries(all.attributes))chunk.setAttribute(k,a)
    chunk.setIndex(new T.BufferAttribute(list,1))
    chunk.boundingBox=bounds
    chunk.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
    const tile=new T.Mesh(chunk,m)
    tile.receiveShadow=true
    tile.name='Cape and shallows'
    w.root.add(village?capeDetail(tile,width,depth,haven.stride):tile)
  }
  const height=new T.DataTexture(field,chartWidth,chartHeight,T.RedFormat)
  height.minFilter=height.magFilter=T.LinearFilter
  height.needsUpdate=true
  return height
}

// All cape tiles share one vertex buffer. Sample its actual triangles,
// including the rolled seabed and the small ridges that cut across trails.
export function landSurface(w:World){
  const mesh=w.root.getObjectByName('Cape and shallows') as T.Mesh
  const {position:p,normal:n,color:c}=mesh.geometry.attributes
  const X=(i:number)=>p.getX(i),Z=(i:number)=>p.getZ(i)
  const firstIsland=p.count===haven.count
  const local=firstIsland?haven:west
  const joint=firstIsland?Infinity:X(east.start)
  // Compare the final cell against the actual Float32 seam.
  function cell(x:number,z:number,g:typeof east){
    const {stride,step}=g
    const column=clamp(Math.floor((x-g.x)/step),0,g.width-1)
    const row=clamp(Math.floor((z-g.z)/step),0,g.depth-1)
    const i=g.start+column+row*stride
    return i+(column>0&&x<X(i)?-1:column<g.width-1&&x>=X(i+1)?1:0)
      +(row>0&&z<Z(i)?-stride:row<g.depth-1&&z>=Z(i+stride)?stride:0)
  }
  function height(x:number,z:number,normal?:T.Vector3,pigment?:T.Color){
    const grid=x<joint?local:east
    const i=cell(x,z,grid),b=i+1,d=i+grid.stride
    const u=clamp((x-X(i))/(X(b)-X(i))),v=clamp((z-Z(i))/(Z(d)-Z(i)))
    const a=u+v<=1?i:d+1
    const A=Math.abs(1-u-v),B=a===i?u:1-v,D=a===i?v:1-u
    if(normal)normal.set(A*n.getX(a)+B*n.getX(b)+D*n.getX(d),
      A*n.getY(a)+B*n.getY(b)+D*n.getY(d),A*n.getZ(a)+B*n.getZ(b)+D*n.getZ(d))
    if(pigment)pigment.setRGB(A*c.getX(a)+B*c.getX(b)+D*c.getX(d),
      A*c.getY(a)+B*c.getY(b)+D*c.getY(d),A*c.getZ(a)+B*c.getZ(b)+D*c.getZ(d))
    return A*p.getY(a)+B*p.getY(b)+D*p.getY(d)
  }
  // Split each brush mark at every crossed grid line and cell diagonal.
  // Adjacent pieces share the cut vertices and follow the same shading.
  function cut(poly:T.Vector3[],side:(p:T.Vector3)=>number){
    const near:T.Vector3[]=[],far:T.Vector3[]=[]
    let a=poly[poly.length-1],da=side(a)
    for(const b of poly){
      const db=side(b)
      if(da*db<0){
        const hit=a.clone().lerp(b,da/(da-db))
        near.push(hit);far.push(hit)
      }
      if(db<=0)near.push(b)
      if(db>=0)far.push(b)
      a=b;da=db
    }
    return [near,far]
  }
  const normal=V(),paint=new T.Color()
  function drape(g:Draw,normals:number[],poly:T.Vector3[],tone:T.Color,strength:number){
    const [westSide,eastSide]=cut(poly,p=>p.x-joint)
    if(westSide.length>=3)stamp(g,normals,westSide,tone,strength,local)
    if(eastSide.length>=3)stamp(g,normals,eastSide,tone,strength,east)
  }
  function stamp(g:Draw,normals:number[],poly:T.Vector3[],tone:T.Color,strength:number,grid:typeof east){
    const {stride}=grid
    let left=Infinity,top=Infinity
    for(const p of poly){left=Math.min(p.x,left);top=Math.min(p.z,top)}
    // All marks are narrower than a cell. A large pebble's contact
    // shadow can span three, so keep cutting until the far side is empty.
    for(let i=cell(left,top,grid);poly.length>=3&&X(i)<grid.endX-.0001;i++){
      const right=X(i+1)
      let [strip,rest]=cut(poly,p=>p.x-right)
      poly=rest
      for(let j=i;strip.length>=3&&Z(j)<grid.endZ-.0001;j+=stride){
        const bottom=Z(j+stride)
        const [tile,next]=cut(strip,p=>p.z-bottom)
        strip=next
        if(tile.length<3)continue
        const w=right-X(j),h=bottom-Z(j)
        for(const face of cut(tile,p=>(p.x-right)*h+(p.z-Z(j))*w)){
          if(face.length<3)continue
          const start=g.count
          for(const p of face){
            const x=Math.fround(p.x),z=Math.fround(p.z)
            g.add(V(x,height(x,z,normal,paint),z),paint.lerp(tone,strength))
            normals.push(normal.x,normal.y,normal.z)
          }
          for(let k=2;k<face.length;k++){
            const a=start*3,c=a+3*k,b=c-3,p=g.pos
            if((p[b]-p[a])*(p[c+2]-p[a+2])-(p[b+2]-p[a+2])*(p[c]-p[a])>1e-10)g.indices.push(start,start+k,start+k-1)
          }
        }
      }
    }
  }
  const outer=firstIsland?local:east
  return {height,drape,extent:[local.x,outer.z,outer.endX,outer.endZ],inset:[local.z,local.endX,local.endZ]}
}

// Keep the nursery, the arrival shallows and the built-up banks clear.
export function openShore(x:number,z:number,r:number){
  const local=x-EXPANSE
  if(local+r>21&&local-r<57&&z-r< -20.5&&z+r> -52.38)return false
  if(x+r>9&&local-r<21&&Math.min(Math.abs(z),Math.abs(z-way(x)))<10+r)return false
  return !(x-r< -17&&z+r>12&&z-r<20.5 || local+r>38&&local-r<42&&z+r>15&&z-r<22 ||
    local+r>22&&local-r<44&&z+r> -10&&z-r<12 || local+r>32&&local-r<54.6&&z-r< -7&&z+r> -20.9)
}

// Two coastlines per stretch of the mainland. Small batches let the
// camera reject the opposite shore from the foot of each headland.
export const shoreTiles=16
export const shoreTile=(x:number,z:number)=>z< -23&&x>=66?
  12+(x>93?2:0)+(z< -43?1:0):
  (x< -11?0:x<9?2:x<31?4:x<56?6:x<EXPANSE+30?8:10)+(z<4?0:1)

export function scatter(w:World,village=false){
  const {height,drape}=landSurface(w)
  const zones=Array.from({length:shoreTiles},()=>({sand:new Draw(),normals:[] as number[],pebbles:new Draw()}))
  const shoulders=new Map<number,typeof zones[number]>()
  function zone(x:number,z:number){
    if(x<112)return zones[shoreTile(x,z)]
    const id=Math.floor((x-112)/44)*16+Math.floor((z+208)/44)
    let batch=shoulders.get(id)
    if(!batch){
      batch={sand:new Draw(),normals:[],pebbles:new Draw()}
      zones.push(batch)
      shoulders.set(id,batch)
    }
    return batch
  }
  const stone=material('stone'),ink=material('earth')
  // Let the cape own the depth, including at grazing angles through a wave.
  ink.depthWrite=false
  ink.polygonOffset=true
  ink.polygonOffsetFactor=-.025
  ink.polygonOffsetUnits=-3
  const tide=col(0x419495),pearl=col(0xffeed4),shade=col(0x653f38)
  const occupied:[number,number,number][]=[]
  function beach(x:number,z:number,y:number,rng:()=>number,fresh:boolean){
    const {sand,normals,pebbles}=zone(x,z)
    const trail=path(x,z)<.83
    const rad=(.017+.095*rng()**3)*(trail?(x>21?.67:1):1.33)
    const tone=col(rng()<.38?0xfff2c8:rng()<.26?0xb37b57:0xdba468)
    const wet=smooth(.11,-.56,y),turn=noise(.73*x,.73*z)*2.32
    const ca=Math.cos(turn),sa=Math.sin(turn)
    if(rng()<.16&&!(trail&&x>21)){
      const h=rad*(.215+.31*rng()),base=col(rng()<.57?0x857f83:0xc58463).lerp(tide,wet*.53)
      if(fresh&&turn>.77)base.lerp(pearl,.79)
      const skirt:T.Vector3[]=[],start=pebbles.count
      const light=base.clone().lerp(pearl,.37),dark=base.clone().multiplyScalar(.49)
      const n=rad<.043?7:rad<.086?10:13,bands=rad<.045?2:3
      occupied.push([x,z,rad])
      // Bury the edge against its own sand facet. Roll a second lip on
      // larger stones, with a light patch on the face turned to the sky.
      for(let k=0;k<n;k++){
        const a=k*Math.PI*2/n,q=rad*(1+.083*Math.cos(3*a+turn))
        const dx=q*Math.cos(a),dz=q*.76*Math.sin(a)
        const u=dx*ca-dz*sa,v=dx*sa+dz*ca
        skirt.push(V(x+u*1.028+rad*.219,0,z+v*1.028-rad*.137))
        pebbles.add(V(x+u,height(x+u,z+v)-.005-rad*.075,z+v),dark)
        const X=x+u*.802,Z=z+v*.802
        const grain=.11*Math.sin(2*a+turn)
        pebbles.add(V(X,height(X,Z)+h*(.53+grain),Z),base)
        if(bands===3){
          const px=x+u*.51,pz=z+v*.51
          const edge=base.clone().lerp(light,.42+grain*1.8-.24*dx/q)
          pebbles.add(V(px,height(px,pz)+h*(.868+.67*grain),pz),edge)
        }
      }
      const cap=pebbles.add(V(x,height(x,z)+h,z),light)
      for(let k=0;k<n;k++){
        const a=start+bands*k,b=start+bands*((k+1)%n)
        for(let j=1;j<bands;j++)pebbles.quad(a+j-1,a+j,b+j,b+j-1)
        pebbles.indices.push(a+bands-1,cap,b+bands-1)
      }
      if(rad>.032)drape(sand,normals,skirt,shade,.439)
    }else{
      tone.lerp(tide,wet*.68)
      for(let i=0;i<1+rng()*6;i++){
        const X=x+rng()*.38,Z=z+rng()*.4,s=rad*(.35+rng()*.48)
        if(fresh&&!openShore(X,Z,s))continue
        const n=noise(X*8.2,Z*7.3),m=noise(Z*12.1,X*9.2)
        const point=(u:number,v:number)=>V(X+s*(ca*u-sa*(v+n*u)),0,Z+s*(sa*u+ca*(v+n*u)))
        const chip=[point(-.46,-.03),point(.22+m*.22,-.24-.11*n),point(.57,.06)]
        if(m<.35)chip.push(point(.22,.22+.056*m))
        chip.push(point(-.21+.17*n,.17+.087*m))
        drape(sand,normals,chip,tone,.54+.105*m)
      }
    }
  }
  const rng=random(1612)
  for(let j=0;j<5500;j++){
    const x=rng()*40-18,z=rng()*44-17,y=ground(x,z)
    if(y<-.93||meadow(x,z,y)>.6)continue
    beach(x,z,y,rng,false)
  }
  // Leave stretches of clean sand between the bands of shell grit.
  const inlet=coveStream(3891)
  for(const gap of gritGaps){
    const draw=inlet(gap)
    const x=draw()*152-36,z=draw()*80-44
    const y=height(x,z)
    // An old strandline now lies under the first gallery. Keep the
    // original cove seeds but never raise tidal pebbles into its floor.
    if(village&&onNorthBank(x,z)&&y>.59)continue
    draw() // original tide wash
    beach(x,z,y,draw,true)
  }
  const surf=random(3891)
  for(let j=0;j<25600;j++){
    const x=surf()*(96+EXPANSE)-36,z=surf()*80-44
    if(x<23)continue
    const y=height(x,z)
    if(y<-.86||y>.59||!openShore(x,z,.16)||meadow(x,z,y)>.6)continue
    const wash=.66+.45*noise(x*.42,z*.42)+.19*noise(x*1.61,z*1.61)
    if(surf()<wash*smooth(-.86,-.22,y))beach(x,z,y,surf,true)
  }
  // Only flat strokes of worn sand cross the walking line.
  const dust=random(193)
  for(let j=0;j<EXPANSE*4;j++){
    const x=22+dust()*(EXPANSE-1),z=way(x)+dust()*1.22-.81
    if(path(x,z)<.73)beach(x,z,height(x,z),dust,false)
  }
  // The orchard lanes and the sheltered north beaches carry the same
  // broken shell chips as the old trade road. Give them their own seed
  // so changes to the ridge never move marks at the waking pool.
  const ridge=random(73559)
  for(let j=0;j<4860;j++){
    const x=EXPANSE+13+49*ridge(),z=-64+60*ridge(),y=height(x,z)
    if(y<-.61||y>.59&&y<.92)continue
    if(y>.59){
      if(z> -21&&x>EXPANSE+24&&x<EXPANSE+53)continue
      const d=path(x,z)
      if(d<-.146||d>.737)continue
      beach(x,z,y,ridge,false)
    }else if(z< -44&&openShore(x,z,.15)&&ridge()<.71)beach(x,z,y,ridge,true)
  }
  // Wind catches the split bracts of the meadow flowers. A handful
  // settle in the worn margins. The high-water line traps ribbed husks.
  const drift=random(3016)
  const petal=col(0xdc6347),gold=col(0xe7a62c),reed=col(0x869849)
  function husk(x:number,z:number,r:number,angle:number,tidal:boolean,tone:T.Color){
    if(w.rock(x,z,r)||occupied.some(([a,b,size])=>(a-x)**2+(b-z)**2<(r+size)**2))return
    occupied.push([x,z,r])
    const {sand,normals,pebbles:d}=zone(x,z)
    const ca=Math.cos(angle),sa=Math.sin(angle)
    const project=(u:number,v:number,lift=0)=>{
      const px=x+r*(u*ca-v*sa),pz=z+r*(u*sa+v*ca)
      return V(px,height(px,pz)+lift,pz)
    }
    const ribs=tidal?6:4,n=tidal?4:5
    for(let j=0;j<=n;j++){
      const t=j/n,curve=Math.sin(t*Math.PI)
      const breadth=tidal?.091+.632*t:.014+.447*curve*(.75+.63*t)
      for(let k=0;k<=ribs;k++){
        const f=2*k/ribs-1,side=1-f*f
        const u=2*t-1-(tidal?.37*f*f*t:.12*f*curve)
        const v=f*breadth+.19*curve
        const end=tidal?.85*curve+.33*t*t:curve
        const y=k===0||k===ribs||j===0||j===n?-.0023:r*end*(.232*side+.042*(k%2)-.046*f)
        const color=tone.clone().lerp(pearl,.071*t+.57*t*t)
          .multiplyScalar((.69+.31*side)*(tidal&&k%2?.62:1)+.19*Math.max(0,f))
        const i=d.add(project(u,v,y),color)
        if(j&&k)d.quad(i-ribs-2,i-ribs-1,i,i-1)
      }
    }
    // The base and outer ribs enter the ground. A short contact stain
    // follows the same turn without a floating, camera-facing patch.
    const bed=Array.from({length:8},(_,i)=>{
      const a=i*Math.PI*.25
      return project(.084+Math.cos(a),.147+(tidal?.606:.463)*Math.sin(a))
    })
    drape(sand,normals,bed,shade,.32)
  }
  function fallen(x:number,z:number,upper=false){
    const y=height(x,z)
    if(y<.086||y>(upper?4.25:2.32))return
    const tidal=y<.258
    if(tidal&&!openShore(x,z,.17))return
    if(!tidal){
      const d=path(x,z)
      if(y<.41||d<.245||d>.766||meadow(x,z,y)>.34)return
    }
    const t=noise(.726*x,.726*z)
    if(t<-.22)return
    const color=tidal?pearl.clone().lerp(petal,.36+.36*drift()):drift()<.48?gold:drift()<.54?petal:reed
    const turn=2.24*t+drift()*1.36
    husk(x,z,.045+.052*drift(),turn,tidal,color)
    if(t>.11){
      husk(x+.128,z-.103,.021+.034*drift(),turn+.624,tidal,color)
      if(t>.44)husk(x-.132,z+.128,.025+.016*drift(),turn-.98,tidal,color)
    }
  }
  for(let i=0;i<1120;i++)fallen(-20.83+drift()*37.2,-15+drift()*37)
  // Windrows at the turns of the cove path, away from the walking line.
  for(const [x,z] of inletTrail)for(let j=-1;j<=1;j++){
    fallen(x+j*.58,z+(drift()<.5?-1:1)*(.32+.38*drift()))
  }
  for(let i=0;i<94;i++){
    const x=17+drift()*61
    fallen(x,way(x)+(drift()-.5)*2.14)
  }
  for(let i=0;i<224;i++){
    const side=(ridge()<.5?-1:1)*(.45+.64*ridge())
    if(i<98)fallen(EXPANSE+24+32*ridge(),-34.5+side,true)
    else if(i<136)fallen(EXPANSE+32.65+side,-35-9*ridge(),true)
    else if(i<181)fallen(EXPANSE+40+14*ridge(),-47.5+side,true)
    else fallen(EXPANSE+30.5+side,-25-8*ridge(),true)
  }
  // Old shell inlays at the crossing and the lookout. The outer stone
  // is chipped into tide marks. Each piece is cut to the triangles of
  // the path, so it follows the slope without a second floating surface.
  const chip=random(3458),blue=col(0x347675),clay=col(0xb15132)
  function shell(u:number,z:number,r:number,turn:number){
    const x=u+EXPANSE,{sand,normals}=zone(x,z)
    const point=(rho:number,a:number)=>{
      const s=rho*Math.cos(turn+a),t=rho*Math.sin(turn+a)
      return V(x+r*(s+.026*noise(7*s,9*t)),0,z+r*(t+.031*noise(9*t,8*s)))
    }
    const sector=(a:number,b:number,lo:number,hi:number,tone:T.Color,strength:number,bend=0)=>{
      drape(sand,normals,[point(lo,a),point(hi,a+bend),point(hi,b+bend),point(lo,b)],tone,strength)
    }
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,b=a+.181,wash=.297+.48*chip()
      if(i%8!==6&&chip()>.135){
        const hi=.88+.092*chip()
        sector(a,b,.791,hi,shade,wash*.68)
        sector(a+.009,b-.014,.806,hi-.013,i%4===1?clay:pearl,wash)
      }
      sector(a,b,.695,.736,blue,wash*.964)
      sector(a,b,.072,.15,shade,wash)
      drape(sand,normals,[V(x,0,z),point(.073,a),point(.073,b)],pearl,.651+.222*Math.cos(turn+a))
    }
    for(let i=0;i<7;i++){
      const a=i*2*Math.PI/7,wash=.415+.311*chip()
      for(let j=0;j<5;j++){
        if(j===4&&chip()<.33)continue
        const t=j/5,w=.148+.198*Math.sin(Math.PI*t),lo=.176+.093*j
        const side=a+.515*t
        const fade=wash*(.49+.61*chip())
        sector(side-w,side+w,lo,lo+.086,i%3===1?clay:blue,fade,.085)
        sector(side-.098,side+.046,lo,lo+.087,pearl,fade*.83,.085)
      }
    }
  }
  shell(20.18,-36.74,1.067,-1.38)
  shell(30.5,-34.41,.669,.596)
  // A trail of small, real oyster chips is carried in from Haven. They
  // collect in eddies along the road edge. Cut every painted flake to
  // the same terrain faces as the western beach, even on the high pass.
  const dusting=random(14511),pink=col(0xe76e73),copper=col(0xc35836),jade=col(0x51977b)
  if(!village)for(const {points,width} of shelfRoutes)for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],dx=points[i][0]-a,dz=points[i][1]-b,len=Math.hypot(dx,dz)
    const u=dx/len,v=dz/len
    for(let s=.17;s<len;s+=.17+.39*dusting()){
      const offset=(dusting()<.5?1:-1)*(.52+.65*dusting())*width*.5
      const x=a+s*u-v*offset,z=b+s*v+u*offset
      if(x<113||x>162&&x<280&&z> -84&&z<14||z< -111&&Math.abs(x-220)<14)continue
      const patch=noise(.37*x,.39*z)
      if(patch<-.42||w.rock(x,z,.24))continue
      const biome=shelfBiome(x,z)
      const cast=biome==='ridge'?jade:biome==='marsh'?gold:biome==='salt'?copper:pink
      if(shelfClearance(x,z)>-.81&&patch>.06&&dusting()<.46){
        const r=.04+.062*dusting(),a=.77+1.42*patch+.8*dusting()
        husk(x,z,r,a,false,dusting()<.72?cast:gold)
        if(patch>.34)husk(x+.076,z-.213,.59*r,a-.6,false,pearl)
      }
      const {sand,normals}=zone(x,z)
      for(let k=0;k<1+3*dusting();k++){
        const along=(dusting()-.5)*.51,across=(dusting()-.5)*.47
        const size=.028+.121*dusting()**2,reach=size*(.36+.39*dusting())
        const hit=(m:number,n:number)=>V(x+u*(along+m*size)-v*(across+n*reach),0,z+v*(along+m*size)+u*(across+n*reach))
        const tone=dusting()<.29?cast:dusting()<.43?shade:pearl
        drape(sand,normals,[hit(-1,.1),hit(-.26,-.68),hit(.92,-.16),hit(.27,.62)],tone,.23+.42*dusting())
      }
    }
  }
  // Successive keepers mended these inlaid flowers at the forks.
  if(!village){
    shell(146-EXPANSE,-34.5,.93,.19)
    shell(220-EXPANSE,-95,.982,.87)
    shell(218-EXPANSE,28,.796,-.22)
    shell(293-EXPANSE,-34.5,.744,-.49)
  }
  for(const [i,{sand,normals,pebbles}] of zones.entries()){
    // Retire distant chips and petals together. Place the LOD pivot at
    // the batch centre and leave vertices in world metres for the paint.
    const shoulder=i>=shoreTiles
    const batch=shoulder?new T.Group():w.root
    if(sand.count){
      const marks=sand.build(batch,ink,false)
      marks.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
      marks.name='Shell grit'
      marks.renderOrder=1
    }
    if(pebbles.count)pebbles.build(batch,stone,false).name='Tumbled pebbles'
    if(shoulder&&batch.children.length){
      const bounds=new T.Box3().setFromObject(batch).getBoundingSphere(new T.Sphere())
      const lod=new T.LOD()
      lod.position.copy(bounds.center)
      batch.position.copy(bounds.center).negate()
      lod.addLevel(batch,0)
      lod.addLevel(new T.Group(),bounds.radius+51,.11)
      w.root.add(lod)
    }
  }
}
