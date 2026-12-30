import {Vector4} from 'three'

import {doors} from './thresholds.ts'

// The actor and camera can be on opposite sides of a threshold. Compute
// reflected room light per point in the four island-space house frames.
const houses=doors.map(d=>{
  const [x,z]=d.global(0,0)
  return new Vector4(x,z,Math.cos(d.angle),Math.sin(d.angle))
})
export const shellPosition=new Vector4(900,0,900,0)
export const sunSkin=`
uniform float uShore;
uniform vec4 uHouses[${houses.length}];
uniform vec4 uShell;
float windowFill(vec3 p){
  vec3 q=p-uShell.xyz;
  float cabin=(1.-smoothstep(2.18,3.22,length(q.xz)))*smoothstep(-.28,.18,q.y)*(1.-smoothstep(2.2,3.52,q.y));
  float indoors=0.;
  for(int i=0;i<${houses.length};i++){
    vec4 h=uHouses[i];
    vec2 offset=p.xz-h.xy;
    vec2 local=mat2(h.z,h.w,-h.w,h.z)*offset;
    float edge=max(abs(local.x)-3.6,abs(local.y)-4.4);
    indoors=max(indoors,1.-smoothstep(-.59,.42,edge));
  }
  return max(cabin,indoors*uShore);
}
// GGX with a broad source. Clamp the reflected lobe to retain a
// readable highlight on the tip of a nose when downsampled.
float broadLobe(vec3 n,vec3 v,vec3 l,float roughness){
  vec3 h=normalize(v+l);
  float nv=max(.001,dot(n,v)),nl=max(0.,dot(n,l));
  float nh=max(0.,dot(n,h)),vh=max(0.,dot(v,h));
  float a=roughness*roughness,a2=a*a;
  float t=1.+nh*nh*(a2-1.);
  float d=a2/(3.14159*t*t);
  float k=(1.+roughness)*(1.+roughness)*.125;
  float f=.027+.973*pow(clamp(1.-vh,0.,1.),5.);
  return min(.226,nl*d*f/(4.*mix(nv,1.,k)*mix(nl,1.,k)));
}
vec3 faceAndBody(vec3 pigment,vec3 p,vec3 n,vec3 v,vec3 light,
                  float visible,float roughness,float pore){
  float nl=dot(n,light),nv=clamp(dot(n,v),0.,1.);
  // Two families of paint with a thin, backlit edge. The threshold
  // broadens by the projected footprint as the actor recedes.
  float softness=clamp(.69*fwidth(nl),.018,.128);
  float lit=smoothstep(.08-softness,.08+softness,nl);
  float key=lit*smoothstep(.28,.66,visible);
  float bounce=.04*smoothstep(.0,.66,-n.y);
  vec3 cool=vec3(.65,.501,.487)+bounce*vec3(1.,.69,.4);
  vec3 warm=vec3(1.125,1.014,.907);
  vec3 color=pigment*mix(cool,warm,key)*(.88+.12*visible);
  color*=.967+.066*smoothstep(-.64,.82,nl);
  color*=1.+.031*pore;
  color+=pigment*windowFill(p)*vec3(.064,.033,.008);
  float rim=(1.-smoothstep(.062,.163,nv))*smoothstep(.32,.57,nl)*visible;
  return color+rim*vec3(.148,.083,.042);
}
vec3 islandTint(vec3 light,vec3 place,float hour,float lit){
  float night=smoothstep(.55,.98,hour),dusk=smoothstep(.075,.543,hour)*(1.-night);
  vec3 mixSun=mix(vec3(.666,.442,.596),vec3(1.372,.771,.523),lit);
  vec3 mixMoon=mix(vec3(.233,.332,.524),vec3(.445,.622,.954),lit);
  vec3 fill=mix(mix(vec3(1.),mixSun,dusk),mixMoon,night);
  return light*mix(fill,vec3(1.088,.91,.773),.84*windowFill(place));
}
`
export function audience(inWorld=false){
  return {uShore:{value:+inWorld},uHouses:{value:houses},uShell:{value:shellPosition}}
}
