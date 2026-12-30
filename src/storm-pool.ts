import * as T from 'three'
import {clamp,random,smooth} from './math.ts'
import {returnEye} from './return-site.ts'
import type {World} from './world.ts'

// A pool can sleep through the entire crossing and most of a new game.
// Keep it out of the scene (and shader compilation) until it first wakes.
export function returnPool(w:World,reduce:()=>boolean,small:boolean){
  let water:ReturnType<typeof wakeWater>|undefined
  return (time:number,strength:number,exit:number)=>{
    if(!(strength>0)||exit>=1){
      if(water)water.root.visible=false
      return
    }
    water??=wakeWater(w,small)
    water.root.visible=true
    const {clock,bloom,lift,opacity}=water.uniforms
    // No accumulated delta or random state. A paused game and a restored
    // crossing have exactly the same crests, bubbles and glints.
    const calm=reduce(),e=clamp(exit)
    clock.value=calm?3.41:time
    bloom.value=smooth(.015,.89,e)
    lift.value=smooth(.05,.94,strength)*(calm?.8:1)
    opacity.value=smooth(0,.47,strength)*(1-smooth(.96,1,e))
  }
}

// A small repeating sheet of broken brush marks. Four octaves share a
// single fetch. The glaze reads the same pattern across seams and in the
// mirror pass, and the mip chain keeps fine flecks stable at a distance.
function brush(){
  const n=128,rng=random(380715)
  const map=new Uint8Array(n*n*4)
  for(let k=0;k<4;k++){
    const s=8<<k,mask=s-1
    const a=Float32Array.from({length:s*s},rng)
    const at=(x:number,y:number)=>a[(x&mask)+s*(y&mask)]
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=i*s/n,y=j*s/n,u=Math.floor(x),v=Math.floor(y)
      const tx=smooth(0,1,x-u),ty=smooth(0,1,y-v)
      map[4*(i+j*n)+k]=255*((1-ty)*((1-tx)*at(u,v)+tx*at(u+1,v))+ty*((1-tx)*at(u,v+1)+tx*at(u+1,v+1)))
    }
  }
  const paper=new T.DataTexture(map,n,n,T.RGBAFormat)
  paper.wrapS=paper.wrapT=T.RepeatWrapping
  paper.generateMipmaps=true
  paper.magFilter=T.LinearFilter
  paper.minFilter=T.LinearMipmapLinearFilter
  paper.needsUpdate=true
  return paper
}

const shared=`
uniform float clock,bloom,lift,opacity;
const float tau=6.28318530718;
const vec2 ellipse=vec2(${returnEye.rx},${returnEye.rz});
vec2 turn(float a){return vec2(cos(a),sin(a));}
float sq(float x){return x*x;}
float wave(float x){return .5+.5*sin(x);}
`
const paint=shared+`
uniform sampler2D paper;
const vec3 deep=vec3(.013,.029,.127);
const vec3 pearl=vec3(1.26,1.38,1.42);
const vec3 butter=vec3(1.72,1.25,.44);
const vec3 coral=vec3(1.05,.24,.36);
const vec3 opal=vec3(.19,1.1,.87);
float pigment(vec2 uv){
  return dot(texture2D(paper,uv)-.5,vec4(.78,.42,.24,.13));
}
// Subpixel tips soften rather than flickering as the wave crests turn.
float stroke(float d,float w){
  float edge=min(.19,fwidth(d)*.58)+.004;
  return 1.-smoothstep(w-edge,w+edge,abs(d));
}
`

// A folded disc with a low near rim and higher, breaking far lip. The
// crests wind into the eye, leaving a path of open water towards the player.
const surgeVertex=shared+`
varying vec4 tide;
void main(){
  float a=uv.x*tau;
  vec2 d=turn(a);
  float r=uv.y*3.08;
  float swell=smoothstep(.16,.87,r)*(1.-smoothstep(1.07,2.95,r));
  float rear=smoothstep(-.91,.86,-d.y);
  float c=3.*a+3.73*r+clock*.95+.46*sin(5.*a-1.83*r+.4*clock);
  float peak=sq(wave(c));
  float peaklet=wave(8.*a+6.2*r+1.36*clock);
  float height=lift*(1.-.34*bloom);
  vec2 p=d*r*(1.+swell*(.062*sin(c+.73)+.028*cos(7.*a-clock)));
  float y=.064+height*swell*(.09+.19*peak+.055*peaklet+rear*(.26+.48*peak));
  y+=height*(.02+.025*peaklet)*sin(16.*r-2.*a+clock)*swell;
  tide=vec4(a,r,y,peak);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x*ellipse.x,y,p.y*ellipse.y,1.);
}
`
const surgeFragment=paint+`
varying vec4 tide;
void main(){
  float a=tide.x,r=tide.y;
  float curl=a+.91*r+.29*clock;
  vec2 spinning=turn(curl)*r;
  float wash=pigment(spinning*.54);
  float fleck=pigment(vec2(curl/tau*4.,r*1.06+.13*wash+.09*clock));
  float c=3.*curl+.82*r+.38*sin(5.*a-1.83*r+.4*clock)+.8*wash;
  float light=smoothstep(.04,.93,wave(c)+.39*wash);
  float side=wave(curl+.38+wash*.42);
  vec3 under=mix(deep,vec3(.034,.194,.277),light);
  vec3 tint=mix(vec3(.37,.19,.51),vec3(.036,.61,.556),smoothstep(.12,.77,side));
  vec3 edge=mix(coral,opal,smoothstep(.04,.55,side));
  vec3 cove=mix(under,tint,.17+.48*light+.28*wash);
  cove+=tint*(.08+.2*smoothstep(.11,.24,fleck)+.31*tide.z);
  float lip=wave(c+.18+.48*fleck)+.25*fleck;
  float glaze=stroke(lip-.91,.031)+.59*stroke(lip-.73,.013);
  float lace=stroke(sin(7.*c+2.6*wash+2.4*fleck),.047);
  cove+=edge*(.57*glaze+.08*lace+.084*light);
  cove*=.67+.34*wash+.17*fleck;
  float froth=smoothstep(.817,.981,lip*(.53+.47*tide.w)+.88*fleck+.26*wash);
  cove=mix(cove,mix(edge,pearl,.76),.82*froth);
  float ring=r-.32-.21*bloom+.079*wash+.062*sin(5.*a+.87*clock);
  cove+=mix(opal,butter,.54+.46*bloom)*(.68*stroke(ring,.039)+.37*stroke(ring-.16,.014));
  cove+=mix(opal,butter,.41+.59*bloom)*(.089+1.25*bloom)/(.12+sq(r)*4.9);
  float alpha=(.89+.09*light)*(1.-smoothstep(1.44,3.03,r+wash*.39));
  gl_FragColor=vec4(cove,alpha*opacity);
  #include <colorspace_fragment>
}
`

// Two waves travel through the bowl, roll up its sides, and comb out into
// trails of sunlit water. Each plume has a main body, an outer crest and a
// filament. The air between them frames the distant eye of the storm.
const breakerVertex=shared+`
varying vec4 flow;
void main(){
  float u=uv.x,v=uv.y*2.-1.;
  float arm=position.x,layer=position.y;
  float flank=arm>.5?1.:-1.;
  float s=sin(3.14159*u);
  float liftOff=smoothstep(.05,.92,u);
  float turnBack=pow(1.-u,3.55);
  float bend=.196*sin(8.*u+.66*clock+arm*3.7);
  float a=arm*tau*.5-(4.84-.39*arm)*turnBack-.19+.27*layer+bend+1.64*pow(u,5.);
  float band=layer<.5?1.:(layer<1.5?.249:.069);
  float ragged=.052*cos(27.*u-1.41*clock)+.024*sin(51.*u+.93*clock+layer);
  float w=(.055+.71*s+.11*wave(13.*u-clock)+ragged)*band;
  float arc=.44*v+.59*u+.33*sin(12.*u+.53*clock+arm);
  float radius=1.89-liftOff+.24*sin(8.*u+arm*4.8)+.174*layer+s*bloom*.46;
  vec2 d=turn(a);
  vec2 p=d*(radius+w*v*cos(arc))+.12*turn(7.*u-clock);
  p.y-=1.75*sq(u)+.73*bloom*u;
  float y=.061+(2.71-.23*flank+.17*layer)*pow(u,1.85)+s*(.14+.14*wave(9.*u-1.41*clock));
  y+=w*(.42*sin(arc)*v+.31*(1.-v*v))+.064*layer+.102*sin(a*3.+clock*.51)*s;
  float high=lift*(1.+.44*bloom);
  vec3 local=vec3(p.x*ellipse.x,.041+high*y,p.y*ellipse.y);
  flow=vec4(u,v,arm,layer);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
}
`
const breakerFragment=paint+`
varying vec4 flow;
void main(){
  float u=flow.x,v=flow.y,arm=flow.z,layer=flow.w;
  float d=u-.108*clock+.2*arm;
  float wash=pigment(vec2(d*2.17,v*.38+.095*sin(u*11.4-clock*.69)));
  float ink=pigment(vec2(d*4.81+.13*wash,v*1.87+.16*wash));
  float ridge=v+.29*wash+.094*ink;
  float high=wave(8.*ridge+.8*sin(14.*u+arm)+3.4*wash);
  vec3 sheet=mix(vec3(.015,.295,.347),vec3(.186,.099,.426),arm);
  vec3 face=mix(opal,vec3(.98,.426,.734),arm);
  face=mix(face,butter,.62*bloom);
  vec3 c=mix(deep,sheet,.39+.77*wash+.18*high);
  c+=face*(.085+.22*high+.14*smoothstep(0.,1.,ridge)+.21*ink);
  float sun=stroke(ridge-.64,.048)+.67*stroke(ridge+.73,.023);
  float foam=smoothstep(.65,.81,ridge+.69*ink+.37*wash);
  c+=face*(.73*sun+.39*stroke(sin(13.*ridge+wash*3.),.045));
  c=mix(c,pearl,.87*foam);
  float split=sin(19.*ridge+u*7.6+3.1*wash);
  float line=stroke(split-.14,.087)*smoothstep(-.14,.51,ink+.24*high);
  c+=pearl*line*.68;
  float fringe=abs(ridge+.13*ink)+.13*wash;
  float feather=max(.04,fwidth(fringe));
  float alpha=(1.-smoothstep(.68-feather,1.,fringe))*(1.-smoothstep(.85,1.,abs(v)));
  alpha*=smoothstep(0.,.19,u)*(1.-smoothstep(.64,1.,u+.11*ink-.046*split));
  if(layer>.5){
    c=mix(c,face+pearl*.29,.66);
    alpha*=.27+.38*high;
  }
  c+=butter*bloom*(.12+.12*sun);
  gl_FragColor=vec4(max(c,vec3(0.)),alpha*opacity*lift*(.83+.13*foam));
  #include <colorspace_fragment>
}
`

// The spray follows the rotating lip before gravity returns it to the
// water. Closed droplets retain their volume from inside the whirl.
const sprayVertex=shared+`
attribute vec3 seed;
varying vec4 glint;
void main(){
  float t=fract(clock*(.37+.24*seed.y)+seed.x);
  float a=seed.z*tau+1.65*t+.19*clock;
  float r=.64+seed.y*1.38+.16*sin(8.*t+seed.z*62.);
  float arc=4.*t*(1.-t),rise=lift*(.23+seed.x*seed.x*(2.24+.97*bloom));
  float size=(.006+.013*sq(seed.y))*(.53+.47*arc);
  vec2 d=turn(a),p=d*r*ellipse;
  vec3 q=vec3(p.x,.09+arc*rise,p.y);
  vec3 velocity=vec3(-d.y*1.65*r,4.*rise*(1.-2.*t),d.x*1.65*r);
  vec3 x=vec3(d.x,0.,d.y),y=normalize(velocity),z=cross(x,y);
  q+=size*(x*position.x+z*position.z+y*(1.+.17*length(velocity))*position.y);
  vec4 view=modelViewMatrix*vec4(q,1.);
  glint=vec4(seed.z,arc,position.y,smoothstep(.32,1.74,-view.z));
  gl_Position=projectionMatrix*view;
}
`
const sprayFragment=paint+`
varying vec4 glint;
void main(){
  vec3 c=mix(opal,butter,smoothstep(.24,.71,glint.x+.44*bloom));
  c+=pearl*(.17+.52*glint.z);
  gl_FragColor=vec4(max(c,vec3(0.)),smoothstep(.01,.54,glint.y)*opacity*lift*.89*glint.w);
  #include <colorspace_fragment>
}
`

function waveGrid(width:number,depth:number,plumes=0){
  const position:number[]=[],uv:number[]=[],index:number[]=[]
  for(let k=0;k<(plumes||1);k++)for(let j=0;j<=depth;j++)for(let i=0;i<=width;i++){
    const n=position.length/3
    position.push(k%2,Math.floor(k/2),0)
    uv.push(i/width,j/depth)
    if(i&&j)index.push(n-width-2,n-1,n-width-1,n-width-1,n-1,n)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  return geo
}

function drops(n:number){
  const p:number[]=[],s:number[]=[],index:number[]=[],rnd=random(15638)
  for(let i=0;i<n;i++){
    const start=p.length/3,a=rnd(),b=rnd(),c=rnd()
    p.push(0,1,0,0,-1,0,1,0,0,0,0,1,-1,0,0,0,0,-1)
    for(let j=0;j<6;j++)s.push(a,b,c)
    for(let j=0;j<4;j++){
      const q=start+2+j,r=start+2+(j+1)%4
      index.push(start,r,q,start+1,q,r)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(s,3))
  geo.setIndex(index)
  return geo
}

function wakeWater(w:World,small:boolean){
  const root=new T.Group()
  root.name='The returning tide'
  root.position.set(returnEye.x,0,returnEye.z)
  const uniforms={clock:{value:0},bloom:{value:0},opacity:{value:0},lift:{value:0},paper:{value:brush()}}
  function add(name:string,g:T.BufferGeometry,vertexShader:string,fragmentShader:string){
    // Glasswater writes depth at order -2. Blend the crest over that
    // surface in both passes, preserving the silhouettes of the rocks.
    const m=new T.ShaderMaterial({name,vertexShader,fragmentShader,uniforms,side:g.hasAttribute('seed')?T.FrontSide:T.DoubleSide,
      transparent:true,depthWrite:false,forceSinglePass:true})
    const mesh=new T.Mesh(g,m)
    mesh.name=name
    mesh.renderOrder=1+root.children.length
    g.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),6)
    root.add(mesh)
  }
  add('Turning glass',waveGrid(small?96:160,small?24:40),surgeVertex,surgeFragment)
  add('Breaking currents',waveGrid(small?48:88,small?5:9,small?4:6),breakerVertex,breakerFragment)
  add('Suspended spray',drops(small?93:231),sprayVertex,sprayFragment)
  w.root.add(root)
  return {root,uniforms}
}
