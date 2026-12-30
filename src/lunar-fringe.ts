import * as T from 'three'
import {filamentRoots} from './lunar-wolf-form.ts'
import {random,TAU} from './math.ts'

// Each line begins on the sculpt, follows its own lock, then blows clear
// of the tip. The ends have different influences when the wolf howls.
const vertex=`
#include <common>
#include <skinning_pars_vertex>
uniform float clock,call,dusk;
attribute vec3 tip;
attribute vec4 tipIndex,tipWeight,stroke;
varying vec4 ink;
void main(){
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 p=bindMatrix*vec4(tip,1.);
  vec4 end=getBoneMatrix(tipIndex.x)*p*tipWeight.x+
           getBoneMatrix(tipIndex.y)*p*tipWeight.y+
           getBoneMatrix(tipIndex.z)*p*tipWeight.z+
           getBoneMatrix(tipIndex.w)*p*tipWeight.w;
  vec3 last=(bindMatrixInverse*end).xyz;
  float v=uv.y, seed=stroke.x, phase=clock*1.71+seed;
  float f=sin(phase+2.17*v);
  vec3 delta=last-transformed;
  float reach=stroke.y+.14*f+.32*call;
  float u=v*reach;
  float spread=v*v;
  vec3 strand=transformed+delta*u;
  vec3 outwards=vec3(last.x,.07,last.z-.39);
  vec3 lift=vec3(.041*sin(phase*.81+v*3.),
      .09+.045*f+.034*dusk+.155*call,-.057+.022*sin(phase*.75));
  strand+=spread*(lift+.205*outwards);
  strand.x+=v*stroke.w;
  vec4 eye=modelViewMatrix*vec4(strand,1.);
  vec3 tangent=delta*reach+2.*v*(lift+.205*outwards)+vec3(stroke.w,0.,0.);
  vec2 edge=(mat3(modelViewMatrix)*tangent).xy;
  float len=length(edge);
  float width=stroke.z*(1.-.88*v)*(.86+.31*f+.22*call);
  eye.xy+=uv.x*width*vec2(-edge.y,edge.x)/max(.0001,len);
  float fade=smoothstep(.28,.89,-eye.z)*(1.-smoothstep(10.,18.,-eye.z));
  ink=vec4(uv,seed+.34*phase,fade*smoothstep(.001,.036,len));
  gl_Position=projectionMatrix*eye;
}`

const fragment=`
uniform float call,dusk;
varying vec4 ink;
void main(){
  float x=abs(ink.x),v=ink.y;
  float rim=1.-smoothstep(.03,1.,x);
  float core=1.-smoothstep(.03,.11+min(.35,fwidth(x)),x);
  float phase=.5+.5*cos(ink.z+2.7*v);
  float taper=smoothstep(0.,.18,v)*(1.-smoothstep(.47,1.,v));
  vec3 light=mix(vec3(.085,.99,.64),vec3(.3,.67,1.),phase);
  light=mix(light,vec3(.68,.39,1.),smoothstep(.3,1.,v)*(.63+.37*phase));
  light=mix(light,vec3(.78,1.,.98),.29*core);
  float alpha=ink.w*taper*(.53*rim+.38*core)*(.56+.23*dusk+.19*call);
  gl_FragColor=vec4(light*(.91+.17*dusk+.25*call),alpha);
  #include <colorspace_fragment>
}`

type Glow={clock:{value:number},call:{value:number},dusk:{value:number}}

export function auroraFringe(root:T.Group,small:boolean,uniforms:Glow){
  const body=root.getObjectByName('Moondust')
  if(!(body instanceof T.SkinnedMesh))return
  const geo=body.geometry.attributes as Record<'position'|'skinIndex'|'skinWeight',T.BufferAttribute>
  const steps=small?7:11,strokes=small?2:3
  const pairs=filamentRoots.length*strokes
  const count=2*(steps+1)*pairs
  const g=new T.BufferGeometry(),indices:number[]=[]
  function attribute(key:string,size:number,integer=false){
    const a=new T.BufferAttribute(integer?new Uint16Array(count*size):new Float32Array(count*size),size)
    g.setAttribute(key,a)
    return a
  }
  const position=attribute('position',3),tip=attribute('tip',3),uv=attribute('uv',2)
  const skinIndex=attribute('skinIndex',4,true),skinWeight=attribute('skinWeight',4)
  const tipIndex=attribute('tipIndex',4,true),tipWeight=attribute('tipWeight',4)
  const stroke=attribute('stroke',4)
  let k=0
  for(let j=0;j<filamentRoots.length;j++){
    const [a,b]=filamentRoots[j],rng=random(1263+19*j)
    for(let i=0;i<strokes;i++){
      const seed=TAU*rng(),length=1.22+.51*rng(),width=(i?.012:.025)+.008*rng()
      const spread=i?(i===1?-1:1)*(.024+.031*rng()):0
      for(let h=0;h<=steps;h++){
        if(h)indices.push(k-2,k-1,k,k-1,k+1,k)
        for(let side=0;side<2;side++,k++){
          position.copyAt(k,geo.position,a)
          tip.copyAt(k,geo.position,b)
          skinIndex.copyAt(k,geo.skinIndex,a)
          skinWeight.copyAt(k,geo.skinWeight,a)
          tipIndex.copyAt(k,geo.skinIndex,b)
          tipWeight.copyAt(k,geo.skinWeight,b)
          uv.setXY(k,side*2-1,h/steps)
          stroke.setXYZW(k,seed,length,width,spread)
        }
      }
    }
  }
  g.setIndex(indices)
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1.07,.34),1.48)
  const mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const ruff=new T.SkinnedMesh(g,mat)
  ruff.name='Moon wolf · aurora locks'
  ruff.boundingSphere=g.boundingSphere.clone()
  ruff.renderOrder=5
  ruff.bind(body.skeleton,body.bindMatrix)
  root.add(ruff)
  return ruff
}
