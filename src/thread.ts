import * as T from 'three'
import {V} from './shape.ts'
import {smooth} from './math.ts'
import {HOME} from './map.ts'
import type {person} from './people.ts'
import type {World} from './world.ts'

const {sin,cos,PI}=Math
const segments=24, motes=13
const strip=(segments+1)*2, count=strip+(motes+2)*4

/** The thread lives in Nao's frame. The endpoints follow the skinned
 * fingertip and the actual moving pearl, including its focus animation. */
export function tideThread(w:World,figure:ReturnType<typeof person>){
  const geo=new T.BufferGeometry()
  const xyz=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const brush=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const indices:number[]=[]
  for(let i=0;i<segments;i++){
    const j=i*2
    indices.push(j,j+1,j+2,j+1,j+3,j+2)
  }
  for(let j=strip;j<count;j+=4)indices.push(j,j+1,j+2,j+1,j+3,j+2)
  geo.setIndex(indices)
  geo.setAttribute('position',xyz)
  geo.setAttribute('brush',brush)
  const sphere=geo.boundingSphere=new T.Sphere()
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 brush;
      varying vec4 stamp;
      void main(){
        stamp=brush;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 stamp;
      void main(){
        vec2 uv=abs(stamp.xy);
        float center,glow;
        if(stamp.w<.5){
          float aa=clamp(fwidth(stamp.y)*.48,.041,.34);
          center=1.-smoothstep(.145-aa,.145+aa,uv.y);
          glow=.568*exp(-5.85*uv.y*uv.y);
        }else{
          float r=length(uv);
          float beam=r+7.*uv.x*uv.y;
          center=1.-smoothstep(.075,.29,r);
          if(stamp.w>1.5)center=max(center,1.-smoothstep(.22,1.,beam));
          glow=.589*exp(-4.91*r*r);
        }
        vec3 amber=vec3(1.,.328,.017);
        vec3 light=mix(amber,vec3(1.,.904,.454),center);
        gl_FragColor=vec4(light,clamp((glow+center)*stamp.z,0.,1.));
        #include <colorspace_fragment>
      }`
  })
  m.forceSinglePass=true
  const ribbon=new T.Mesh(geo,m)
  ribbon.name='Thread of the tide pearl'
  ribbon.renderOrder=4
  ribbon.visible=false
  figure.group.add(ribbon)
  let pearl:T.Object3D|undefined
  const inverse=new T.Matrix4(),view=new T.Matrix4()
  const start=V(),end=V(),eye=V(),right=V(),up=V(),point=V(),side=V(),tangent=V(),ray=V()

  function draw(u:number,curl:number,arc:number){
    point.lerpVectors(start,end,u)
    const bend=u*(1-u)
    point.x+=bend*curl
    point.y+=bend*arc
  }

  // A fine ivory centre and a softer brush of amber share one ribbon.
  // The same batch holds the tiny grains of light slipping along it.
  function glow(i:number,size:number,power:number,star:boolean){
    for(let j=0;j<4;j++){
      const k=strip+i*4+j, u=j%2?1:-1, v=j<2?-1:1
      xyz.setXYZ(k,
        point.x+size*(u*right.x+v*up.x),
        point.y+size*(u*right.y+v*up.y),
        point.z+size*(u*right.z+v*up.z))
      brush.setXYZW(k,u,v,power,star?2:1)
    }
  }
  return (time:number,_dt:number,amount:number)=>{
    const light=smooth(.336,.765,amount)
    ribbon.visible=light>0
    if(!ribbon.visible)return
    figure.fingertip(start)
    figure.group.updateWorldMatrix(true,false)
    inverse.copy(figure.group.matrixWorld).invert()
    // Look up the socket once, after the cabin has been assembled. The
    // fallback also lets the guide be previewed before the house is built.
    pearl??=w.root.getObjectByName('Guide the guardian')
    if(pearl)pearl.getWorldPosition(end)
    else end.set(HOME.x-1.749*sin(HOME.angle),HOME.y+1.019+.024*sin(time*2.4),HOME.z-1.749*cos(HOME.angle))
    end.applyMatrix4(inverse)
    // Bring the thread down onto the upper shell, just inside the nacre.
    ray.subVectors(start,end)
    ray.y+=.262
    end.addScaledVector(ray.normalize(),.155)
    sphere.center.lerpVectors(start,end,.5)
    sphere.radius=.24+.5*start.distanceTo(end)
    w.camera.updateWorldMatrix(true,false)
    view.multiplyMatrices(inverse,w.camera.matrixWorld)
    eye.setFromMatrixPosition(view)
    right.setFromMatrixColumn(view,0).normalize()
    up.setFromMatrixColumn(view,1).normalize()
    const arc=.324+.057*sin(time*2.4+.95)
    const curl=.082*sin(time*1.72)
    const length=smooth(.278,.903,amount)
    const phase=4.37*time
    const ink=1+.531*smooth(1,3.31,eye.distanceTo(sphere.center))
    for(let i=0;i<=segments;i++){
      const u=i/segments*length
      draw(u,curl,arc)
      tangent.subVectors(end,start)
      tangent.x+=(1-2*u)*curl
      tangent.y+=(1-2*u)*arc
      side.crossVectors(tangent,ray.subVectors(eye,point))
      if(side.lengthSq()<1e-9)side.copy(right)
      const shimmer=.5+.5*sin(phase-u*12.7)
      side.setLength((.0086+.0031*shimmer)*(.71+.29*light)*ink)
      for(let j=0;j<2;j++){
        const k=i*2+j,s=j?1:-1
        xyz.setXYZ(k,point.x+s*side.x,point.y+s*side.y,point.z+s*side.z)
        brush.setXYZW(k,u,s,light*(.837+.3*shimmer),0)
      }
    }
    glow(0,ink*(.024+.005*sin(phase)),light,true)
    point.copy(start)
    glow(1,ink*(.019+.004*cos(phase)),light*1.14,true)
    for(let i=0;i<motes;i++){
      const f=(time*(.461+.093*(i%4))+i*.618034)%1
      const spin=2.4*i+1.99*time
      const sway=sin(PI*f)
      draw(f*length,curl,arc)
      const width=(.012+.007*(i%5))*sway
      point.x+=width*sin(spin)
      point.y+=width*cos(spin)-.034*sway*f
      const pulse=.5+.5*cos(phase+3.2*i)
      glow(i+2,ink*(.009+.009*pulse+.006*(i%4===0?1:0)),light*sway*(.64+.82*pulse),i%4===0)
    }
    xyz.needsUpdate=brush.needsUpdate=true
  }
}
