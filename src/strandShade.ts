import * as T from 'three'
import type {Draw} from './shape.ts'
import type {Outcrop} from './strandStone.ts'
import {cells,half} from './land.ts'
import {smooth} from './math.ts'

const {min,max,floor,round}=Math

// A sparse contact print at 5 cm intervals. Intersect the finished rocks
// with the actual sand, so a foot tucked up against a sloping bank leaves a
// different mark from a boulder half submerged in a pool. Take the strongest
// occlusion at each sample; clustered stones mustn't turn the beach black.
export function strandShade(parent:T.Group,height:(x:number,z:number)=>number){
  const land=parent.getObjectByName('Cape and shallows') as T.Mesh
  const p=land.geometry.attributes.position
  let stride=1
  while(p.getZ(stride)===p.getZ(0))stride++
  const pitch=2*half/cells,x0=p.getX(0),z0=p.getZ(0)
  const size=5,marks=new Map<number,Uint8Array>()
  const sub=pitch/(size-1)
  const lines:number[]=[]
  function paint(width:number,power:number){
    if(!lines.length)return
    let x1=Infinity,z1=Infinity,x2=-Infinity,z2=-Infinity
    for(let i=0;i<lines.length;i+=2){
      x1=min(x1,lines[i]);x2=max(x2,lines[i])
      z1=min(z1,lines[i+1]);z2=max(z2,lines[i+1])
    }
    const left=floor((x1-width-x0)/pitch),right=floor((x2+width-x0)/pitch)
    const top=floor((z1-width-z0)/pitch),bottom=floor((z2+width-z0)/pitch)
    const side=size-1,cols=(right-left+1)*side+3,rows=(bottom-top+1)*side+3
    const field=new Float32Array(cols*rows).fill(100)
    // Start at the beach intersection and sweep distances out and back.
    // Four nearest samples preserve the location of a sub-texel fissure.
    for(let i=0;i<lines.length;i+=4){
      const x=1+(lines[i]-x0)/sub-left*side,z=1+(lines[i+1]-z0)/sub-top*side
      const dx=(lines[i+2]-lines[i])/sub,dz=(lines[i+3]-lines[i+1])/sub
      const steps=max(1,Math.ceil(1.73*Math.sqrt(dx*dx+dz*dz)))
      for(let j=0;j<=steps;j++){
        const u=x+dx*j/steps,v=z+dz*j/steps,a=floor(u),b=floor(v)
        for(let z=b;z<=b+1;z++)for(let x=a;x<=a+1;x++){
          const k=z*cols+x
          field[k]=min(field[k],Math.sqrt((u-x)**2+(v-z)**2))
        }
      }
    }
    for(const d of [1,-1]){
      for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
        const k=d>0?j*cols+i:field.length-1-j*cols-i,h=k-d*cols
        field[k]=min(field[k],min(field[k-d],field[h])+1,min(field[h-1],field[h+1])+Math.SQRT2)
      }
    }
    const scale=sub/width
    for(let j=max(0,top);j<=min(p.count/stride-2,bottom);j++)for(let i=max(0,left);i<=min(stride-2,right);i++){
      const ix=j*stride+i
      let ink=marks.get(ix)
      for(let b=0;b<size;b++)for(let a=0;a<size;a++){
        const v=field[((j-top)*side+b+1)*cols+(i-left)*side+a+1]*scale
        if(v>=1)continue
        const tone=round(power*(1-v*v)/(1+12*v*v))
        if(!tone)continue
        if(!ink)marks.set(ix,ink=new Uint8Array(size*size))
        const k=b*size+a
        ink[k]=max(ink[k],tone)
      }
    }
    lines.length=0
  }
  const dY:number[]=[]
  function settle(d:Draw,offset:number,face:number,block:Outcrop,blocks:Outcrop[]){
    const {r,h,bed}=block
    if(bed<-.22-.31*r)return
    const points=d.pos
    const width=min(.583,.116+.279*r+.121*h)
    const power=min(240,139+144*r)
    // Close neighbours and the roots growing from this shoulder filter
    // the skylight. Only count the nearest obstruction at each vertex.
    const adjacent=blocks.filter(o=>o!==block&&
      (o.x-block.x)**2+(o.z-block.z)**2<(1.23*(o.r+r)+.26)**2)
    const radius=.061+min(.276,.197*r)
    for(let i=offset;i<d.count;i++){
      const j=3*i
      const q=dY[i-offset]=points[j+1]-height(points[j],points[j+2])
      let shade=smooth(.61*width,0,q)
      for(const o of adjacent){
        const dx=points[j]-o.x,dz=points[j+2]-o.z,dy=points[j+1]-o.bed
        const dist=(dx*dx+1.41*dz*dz)/(o.r*o.r)+(dy/(o.h+.053))**2
        shade=max(shade,.812*smooth(1.995,.697,dist))
      }
      for(const root of block.support){
        const dist=(root.x-points[j])**2+(root.y-points[j+1])**2+(root.z-points[j+2])**2
        shade=max(shade,.85*smooth(radius*radius,0,dist))
      }
      d.colors[j]*=1-.55*shade
      d.colors[j+1]*=1-.47*shade
      d.colors[j+2]*=1-.38*shade
    }
    // Long edges can cross a diagonal in the sand. Take a second
    // bracketed intersection only when the linear estimate misses it.
    const crossing=(a:number,b:number)=>{
      const u=dY[a-offset],v=dY[b-offset],t=u/(u-v)
      a*=3;b*=3
      const x=points[a]+t*(points[b]-points[a])
      const z=points[a+2]+t*(points[b+2]-points[a+2])
      const q=points[a+1]+t*(points[b+1]-points[a+1])-height(x,z)
      if(Math.abs(q)<.002)return t
      return q*u<=0?t*u/(u-q):t+(1-t)*q/(q-v)
    }
    for(let i=face;i<d.indices.length;i+=3){
      let a=d.indices[i],b=d.indices[i+1],c=d.indices[i+2]
      const aboveA=dY[a-offset]>0,aboveB=dY[b-offset]>0,aboveC=dY[c-offset]>0
      if(aboveA===aboveB&&aboveA===aboveC)continue
      // A is the single vertex on its side of the shore.
      if(aboveA===aboveB){const u=a;a=c;c=u}
      else if(aboveA===aboveC){const u=a;a=b;b=u}
      const t=crossing(a,b),s=crossing(a,c)
      a*=3;b*=3;c*=3
      const y=points[a+1]+.5*(t*(points[b+1]-points[a+1])+s*(points[c+1]-points[a+1]))
      if(y<-.125)continue
      const x=points[a],z=points[a+2]
      lines.push(x+t*(points[b]-x),z+t*(points[b+2]-z),x+s*(points[c]-x),z+s*(points[c+2]-z))
    }
    paint(width,power)
  }
  function build(){
    if(!marks.size)return
    const cols=Math.ceil(Math.sqrt(marks.size)),W=cols*size,H=Math.ceil(marks.size/cols)*size
    const image=new Uint8Array(W*H)
    const pos:number[]=[],uv:number[]=[],indices:number[]=[]
    let i=0
    // Adjacent prints share their boundary samples. Half-texel insets
    // prevent bleeding from neighbouring entries in this one-channel atlas.
    const columns:number[]=[]
    for(const [k,ink] of [...marks].sort((a,b)=>a[0]%stride-b[0]%stride)){
      while(columns.length<=k%stride)columns.push(indices.length)
      const x=i%cols*size,y=floor(i/cols)*size
      for(let b=0;b<size;b++)for(let a=0;a<size;a++)image[(y+b)*W+x+a]=ink[b*size+a]
      for(let j=0;j<4;j++){
        const a=j%2,b=j>>1,t=k+a+stride*b
        pos.push(p.getX(t),p.getY(t),p.getZ(t))
        uv.push((x+.5+a*(size-1))/W,(y+.5+b*(size-1))/H)
      }
      const a=i*4
      indices.push(a,a+2,a+1,a+2,a+3,a+1)
      i++
    }
    marks.clear()
    const total=indices.length
    const map=new T.DataTexture(image,W,H,T.RedFormat)
    map.magFilter=map.minFilter=T.LinearFilter
    map.needsUpdate=true
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices)
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
      transparent:true,premultipliedAlpha:true,blending:T.MultiplyBlending,depthWrite:false,polygonOffset:true,
      polygonOffsetFactor:-.025,polygonOffsetUnits:-1,
      uniforms:{pressure:{value:map}},
      vertexShader:`
        varying vec3 stamp;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          stamp=vec3(uv,(1.-smoothstep(12.,21.,length(p.xyz)))*smoothstep(-.125,.044,position.y));
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        uniform sampler2D pressure;
        varying vec3 stamp;
        void main(){
          float shade=texture2D(pressure,stamp.xy).r*stamp.z;
          gl_FragColor=vec4(1.-vec3(.79,.75,.67)*shade,1.);
        }`
    }))
    const eye=new T.Vector3()
    // A one-metre margin beyond the fade avoids clipping the last cell
    // when the camera turns. The reflection has its own eye and range.
    mesh.onBeforeRender=(_renderer,_scene,camera)=>{
      const x=mesh.worldToLocal(camera.getWorldPosition(eye)).x
      const start=columns[max(0,floor((x-22-x0)/pitch))]??total
      const end=columns[max(0,floor((x+22-x0)/pitch))]??total
      geometry.setDrawRange(start,end-start)
    }
    mesh.name='Stone contacts'
    mesh.renderOrder=-3
    parent.add(mesh)
  }
  return {settle,build}
}
