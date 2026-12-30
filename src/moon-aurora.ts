import * as T from 'three'
import {auroraFringe} from './lunar-fringe.ts'
import {clamp,random,smooth} from './math.ts'

// A curved curtain, open at the muzzle. Its foot follows the back and
// its finer threads drift above it. Keep the near fold faint so the animal
// stays legible when the observer walks around it.
const veilVertex=`
uniform float clock,call,dusk;
varying vec4 page;
varying vec2 flow;
void main(){
  float u=position.x, h=position.y, layer=position.z;
  float t=clock*.36, a=.33+5.62*u+.32*layer;
  float f=sin(a*3.-t+1.34*layer), swell=sin(a*2.+t*.73);
  float curl=sin(7.*a+1.2*t+f);
  float edge=smoothstep(.0,.14,min(u,1.-u));
  float radius=.89+.087*f+.047*curl+.013*layer;
  float flutter=.11*sin(t*1.53+a*3.7+1.3*h)+.07*curl;
  float rise=.71+.18*swell+.14*f+.054*curl+.096*cos(1.4*a);
  float foot=1.07+.062*cos(a)+.069*f+.073*swell+.029*curl-.112*layer;
  float wave=.58+.42*sin(a*3.+t*2.+.51);
  foot+=call*(.35+.26*wave)*(1.-.62*layer);
  float flare=h*(.24+.105*call)+.165*h*h;
  float arc=a+.095*h*sin(2.*a-t+layer)+h*(.63*flutter);
  vec3 ray=vec3(sin(arc),0.,cos(arc));
  vec3 p=vec3(ray.x*(radius*.46+flare),
    foot+(h-.14)*(.74+.49*dusk+.63*call)*rise*(.69+.31*edge),
    ray.z*(radius*.55+.44*flare)+.317-.27*h);
  p.x+=h*h*.132*sin(t+2.*a);
  vec3 viewRadial=normalize(mat3(modelViewMatrix)*ray);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float side=dot(viewRadial,normalize(-modelViewMatrix[3].xyz));
  float fade=1.-.984*smoothstep(-.78,-.058,side);
  float reach=smoothstep(.64,1.85,-eye.z);
  page=vec4(u,h,layer,edge*fade*reach);
  flow=vec2(swell,flutter);
  gl_Position=projectionMatrix*eye;
}`

const veilFragment=`
uniform float clock,call,dusk;
varying vec4 page;
varying vec2 flow;
void main(){
  float u=page.x,h=page.y,t=clock*.37,layer=page.z;
  float a=35.*u+t*.49+flow.y+layer;
  float w=a+.23*sin(3.*a-t)+.25*h;
  float ribs=.5+.5*sin(w*6.+.8*sin(a*3.7-t));
  float fine=w*19.+.6*sin(3.*a)+h;
  float tooth=.5+.5*sin(fine)*(1.-smoothstep(.8,3.,fwidth(fine)));
  float veil=.21+.34*ribs+.27*tooth+.18*sin(2.4*a+.6*t);
  float tall=.49+.24*ribs+.14*tooth+.14*flow.x;
  float base=.161+.029*sin(1.56*a+t)+.005*ribs;
  float y=h-base;
  float lift=smoothstep(-.138,.068,y)*(1.-smoothstep(.012,tall,y));
  float line=1.-smoothstep(.004,.021+fwidth(y),abs(y));
  float rim=exp2(-22.*abs(y));
  float band=(lift*veil*.97+rim*.49+line*.17)*smoothstep(.0,.116,h);
  float mask=band*page.w*(1.-.35*layer)*(1.-smoothstep(.8,1.,h));
  float violet=smoothstep(.12,.78,h+.22*flow.x+.19*layer+.13*sin(a*.76-t));
  vec3 sea=mix(vec3(.009,.38,.38),vec3(.065,1.,.48),.54+.46*flow.x);
  vec3 frost=mix(sea,vec3(.57,.25,1.),violet);
  frost=mix(frost,vec3(.70,1.,.81),.34*rim+.22*line);
  float strength=.43+.44*dusk+.22*call;
  gl_FragColor=vec4(frost*(.76+.77*dusk+.57*call),clamp(mask*strength,0.,.91));
  #include <colorspace_fragment>
}`

const dustVertex=`
uniform float clock,call,dusk;
uniform vec3 muzzle;
attribute vec4 seed;
varying vec2 corner;
varying vec3 tint;
void main(){
  bool song=seed.w<0.;
  float t=clock*.23;
  float age=fract(seed.y+t*(.33+.39*seed.z+(song?.78:0.)));
  float turn=seed.x*6.2831853+t*.36;
  float a=turn+age*(song?2.5:.58);
  float cycle=sin(age*3.141593);
  float pulse=.54+.46*sin(1.4*turn+t*5.+9.*age);
  vec3 p;
  if(song){
    float width=.036+age*(.16+.43*seed.z);
    p=muzzle+vec3(width*sin(a)-.22*age,age*(.87+seed.z)+.04,.1+age*.21+width*cos(a));
  }else{
    float r=.48+.61*seed.z+.18*cycle;
    p=vec3(sin(a)*r,.37+age*(1.19+.54*seed.z+.81*call)+.13*cos(turn+t),cos(a)*r*1.38-.25);
  }
  float size=abs(seed.w)*(.46+.76*pulse)*(.62+.51*cycle);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float fade=smoothstep(.73,1.64,-eye.z);
  float behind=dot(normalize(mat3(modelViewMatrix)*vec3(sin(a),0.,cos(a))),normalize(-modelViewMatrix[3].xyz));
  float clearFace=smoothstep(1.31,1.63,p.y);
  if(!song)fade*=mix(1.-.8*smoothstep(.02,.73,behind),1.,clearFace);
  float paper=cycle*fade*(.56+.44*pulse)*(song?call:(.53+.36*dusk+.22*call));
  float spin=.32*sin(turn+2.*t);
  corner=position.xy;
  eye.xy+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*corner*size*length(modelViewMatrix[0].xyz);
  gl_Position=projectionMatrix*eye;
  tint=vec3(paper,seed.z,step(.027,abs(seed.w)));
}`

const dustFragment=`
uniform float call,dusk;
varying vec2 corner;
varying vec3 tint;
void main(){
  vec2 d=abs(corner);
  float fog=max(0.,1.-length(d));
  float star=1.-smoothstep(.26,.52,sqrt(d.x*.77)+sqrt(d.y*.58));
  float ray=1.-smoothstep(.63,.91,sqrt(d.x)+sqrt(d.y*.73));
  float shape=.31*fog*fog+mix(smoothstep(.58,.91,fog),.61*ray+star,tint.z);
  vec3 color=mix(vec3(.38,.98,.89),vec3(.82,.63,1.),smoothstep(.25,.63,tint.y));
  if(tint.y>.76)color=vec3(1.,.85,.52);
  gl_FragColor=vec4(color*(1.23+.68*dusk+.57*call),min(1.,shape*tint.x));
  #include <colorspace_fragment>
}`

export function moonAurora(root:T.Group,small:boolean){
  const source=root.getObjectByName('Moon call')
  const muzzle={value:new T.Vector3(0,1.1,1)}
  const clock={value:0},call={value:0},dusk={value:0}
  const uniforms={clock,call,dusk,muzzle}
  const locks=auroraFringe(root,small,uniforms)
  const points:number[]=[],indices:number[]=[]
  const n=small?80:128,m=small?6:8
  for(let layer=0;layer<2;layer++)for(let h=0;h<=m;h++)for(let i=0;i<=n;i++){
    const k=points.length/3
    points.push(i/n,h/m,layer)
    if(h&&i)indices.push(k-n-2,k-n-1,k-1,k-n-1,k,k-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(indices)
  const curtain=new T.Mesh(g,new T.ShaderMaterial({
    uniforms,vertexShader:veilVertex,fragmentShader:veilFragment,
    side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false
  }))
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1.89,0),3.14)
  curtain.name='Moon wolf · polar light'
  curtain.renderOrder=3
  const dust=new T.InstancedBufferGeometry()
  const rng=random(476),seeds:number[]=[]
  const idle=small?51:104,total=idle+(small?29:57)
  for(let i=0;i<total;i++){
    const radius=i%6===0?.045+.046*rng():.012+.013*rng()
    seeds.push(rng(),rng(),rng(),radius*(i<idle?1:-1))
  }
  dust.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  dust.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
  dust.setIndex([0,1,2,0,2,3])
  dust.instanceCount=idle
  dust.boundingSphere=g.boundingSphere.clone()
  const stars=new T.Mesh(dust,new T.ShaderMaterial({
    uniforms,vertexShader:dustVertex,fragmentShader:dustFragment,transparent:true,depthWrite:false
  }))
  stars.name='Moon wolf · sky dust'
  stars.renderOrder=4
  root.add(curtain,stars)
  return (time:number,_dt:number,howl:number,night:number,still:boolean,distance2=0)=>{
    if(locks)locks.visible=distance2<20*20
    clock.value=still?0:time
    dusk.value=clamp(night)
    call.value=smooth(.12,.42,howl)*(1-smooth(.6,.98,howl))*(still?.37:1)
    dust.instanceCount=call.value>.001&&!still?total:idle
    if(source&&dust.instanceCount>idle){
      muzzle.value.set(0,0,0)
      for(let o:T.Object3D|null=source;o&&o!==root;o=o.parent){
        if(o.matrixAutoUpdate)o.updateMatrix()
        muzzle.value.applyMatrix4(o.matrix)
      }
    }
  }
}
