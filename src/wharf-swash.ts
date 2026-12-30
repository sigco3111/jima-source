import {BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial} from 'three'
import {skyPhase,atmosphere} from './atmosphere.ts'
import {tideOrigin} from './offshore.ts'
import type {Court} from './settlement-craft.ts'
import {wharf} from './turtle-route.ts'

// Small patches over Glasswater follow its two wave trains and the same
// unbroken coordinates as the turtle wake. The mirror sees only timber.
const vertex=`
uniform vec2 uOrigin;
uniform float clock;
attribute vec3 posts;
varying vec3 gap;
varying vec2 coast;
varying float reach;
void main(){
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  float tide=.015*sin(.92*clock);
  if(cameraPosition.y<tide){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  coast=p.xz+uOrigin;
  gap=position.xxz-posts;
  p.y=tide+.007+.017*sin(.87*coast.x-.43*coast.y-.78*clock)
                +.009*sin(2.2*coast.x+.9*coast.y+1.83*clock);
  reach=1.-smoothstep(8.,18.,distance(cameraPosition,p));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const fragment=`
${atmosphere}
uniform float clock,calm;
varying vec3 gap;
varying vec2 coast;
varying float reach;
float stroke(float x,float width,float blur){
  return smoothstep(-blur,blur,x+width)-smoothstep(-blur,blur,x-width);
}
void main(){
  // Paired piles share a dark foot. Break the bright lip into pieces,
  // leaving the recess between the two posts full of darker water.
  float r=min(length(gap.xz)-.114,length(gap.yz)-.12);
  float t=clock*(1.-calm);
  float run=sin(dot(coast,vec2(.87,-.43))-.78*t);
  float fan=sin(dot(coast,vec2(13.,-7.))+.59*t)+cos(dot(coast,vec2(6.,14.))-.87*t);
  float grain=sin(dot(coast,vec2(-47.,32.))+.71*fan-.74*t)
             +cos(dot(coast,vec2(62.,23.))-.77*fan+.82*t);
  float blur=.003+.69*fwidth(r);
  float d=r-.015*fan-.006*grain;
  float dark=1.-smoothstep(.015,.158,r+.009*fan);
  float curl=d-.069-.026*run;
  float wash=1.-smoothstep(.012,.081,abs(curl));
  float edge=stroke(curl,.017+.004*grain,blur)*smoothstep(-1.,.45,fan+.62*grain);
  float flakes=smoothstep(1.12,1.83,grain)*wash;
  float thread=stroke(curl-.072-.012*fan,.009,blur)*smoothstep(.15,1.44,grain-.6*fan);
  float foam=max(edge,max(flakes,.78*thread))*(1.-smoothstep(.014,.067,blur));
  vec3 pigment=mix(vec3(.006,.078,.113),vec3(.037,.534,.568),wash*.81);
  pigment=mix(pigment,vec3(.83,.975,.904),foam);
  pigment*=mix(vec3(1.),vec3(1.,.668,.434),sunsetAmount());
  pigment*=mix(vec3(1.),vec3(.154,.527,.674),nightAmount());
  float opacity=max(.54*dark,.14*wash+.57*foam)*(1.-smoothstep(.209,.25,r));
  gl_FragColor=vec4(pigment,opacity*reach);
  #include <colorspace_fragment>
}`

export function wharfSwash(h:Court,stations:number[],x:number,brace:number){
  const positions:number[]=[],posts:number[]=[],indices:number[]=[]
  const patch=(left:number,right:number,z:number)=>{
    for(let j=0;j<=3;j++)for(let i=0;i<=4;i++){
      const a=positions.length/3
      positions.push(left-.375+(right-left+.75)*i/4,-wharf.y,z-.375+.25*j)
      posts.push(left,right,z)
      if(i*j)indices.push(a-6,a-1,a-5,a-1,a,a-5)
    }
  }
  // Leave the first two stations to the beach's own shallows and foam.
  patch(-x,-x,stations[2])
  for(let i=2;i<stations.length;i++)patch(i===2?x:brace,x,stations[i])
  const geo=new BufferGeometry(),clock={value:0},calm={value:0}
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('posts',new Float32BufferAttribute(posts,3))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  const bounds=geo.boundingSphere!
  bounds.radius+=.06
  const center=bounds.center.clone().add(h.root.position)
  const wash=new Mesh(geo,new ShaderMaterial({
    uniforms:{clock,calm,uOrigin:tideOrigin,uHour:skyPhase},vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false
  }))
  wash.name='Water at the piles'
  wash.renderOrder=-1
  wash.raycast=()=>{}
  h.detail.add(wash)
  h.motion.push((t,reduce)=>{
    wash.visible=h.w.camera.position.distanceToSquared(center)<(18+bounds.radius)**2
    clock.value=t
    calm.value=Number(reduce)
  })
}
