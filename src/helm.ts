import * as T from 'three'
import {Draw,at,V} from './shape.ts'
import {mountRelic} from './relic.ts'
import {Tide} from './relicTide.ts'
import {TAU,mix} from './math.ts'
import {HOME,home} from './map.ts'
import type {Gait} from './gait.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'
import {skyPhase} from './atmosphere.ts'
import {pearlPulse} from './heartwood.ts'

const {sin,cos}=Math
const gold=0xf9ad48,shell=0xffedba
const station=-1.749

// Layered nacre tones turn like a moving shoreline under the pearl.
// The warm corona cools to turquoise when the home is listening.
function nacre(){
  return new T.ShaderMaterial({
    uniforms:{clock:{value:0},power:{value:0},sail:{value:0},bump:{value:0},night:skyPhase},
    vertexShader:`
      varying vec3 surface,n,e;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        surface=normalize(position);
        n=normalize(normalMatrix*normal);
        e=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float clock,power,sail,bump,night;
      varying vec3 surface,n,e;
      void main(){
        vec3 N=normalize(n);vec3 p=normalize(surface);
        float t=.55*clock;
        float fresnel=1.-abs(dot(N,normalize(e)));
        float wave=sin(11.*p.y-2.4*p.x+sin(5.*p.x+t)*1.67+1.1*cos(7.*p.z+t+1.4*p.y)-t);
        float flow=smoothstep(-.77,.892,wave);
        vec3 opal=mix(vec3(.957,.393,.132),vec3(.471,.777,1.),.37+.35*wave);
        vec3 water=mix(vec3(.018,.337,.497),vec3(.259,1.,.804),flow);
        vec3 heart=mix(opal,water,power);
        heart=mix(heart,vec3(.96,.302,.061),.856*bump);
        heart=mix(heart,vec3(1.,.938,.674),.35+.234*p.y+.15*sin(4.6*p.x-t));
        float band=sin(19.*p.y+sin(6.*p.x+2.*t)+wave*1.63+t*.5+3.*p.z);
        heart+=vec3(.26,.22,.095)*smoothstep(.92,.988,band)*(.5+.5*flow);
        float rim=smoothstep(.47,.93,fresnel);
        heart=mix(heart,mix(vec3(1.,.919,.489),vec3(.57,1.,1.),power),rim*.839);
        vec3 l=normalize(vec3(-.39,.55,.84));
        float shine=dot(l,N);
        heart+=vec3(1.,.97,.919)*(.55*pow(max(0.,shine),24.)+.74*smoothstep(.972,.981,shine));
        float jet=length(p.xy-vec2(-.259,.08+.046*sin(t)));
        heart+=vec3(.858,.991,1.)*(1.-smoothstep(.034,.061,jet));
        float fleck=length(N.xy-vec2(.43,-.38));
        heart+=vec3(1.,.937,.605)*(1.-smoothstep(.054,.071,fleck));
        gl_FragColor=vec4(heart*(1.+.047*power+.09*sail+.12*night),1.);
        #include <colorspace_fragment>
      }`
  })
}

export function makeHelm(w:World,room:T.Group,bounds:Boundaries,gait:Gait):Update{
  const base=at(room,[0,0,station])
  base.name='The tide pearl'
  const cup=mountRelic(base,Tide)
  bounds.furnish(0,station,.421)
  const anchor=at(base,[0,1.019,0])
  anchor.name='Guide the guardian'
  const pearl=new T.Mesh(new T.SphereGeometry(.157,44,32),nacre())
  anchor.add(pearl)
  const u=pearl.material.uniforms
  const filigree=new Draw(),points=new Draw()
  for(let i=0;i<3;i++){
    const a=i*TAU/3
    const arc=Array.from({length:17},(_,j)=>V(.239*cos(a+j*.114),.029*sin(.257*j),.239*sin(a+j*.114)))
    filigree.stroke(arc,[.003,.008,.005,.003],gold,6,16)
    filigree.egg(arc[16],[.014,.014,.014],shell,8,5)
  }
  const bands=filigree.build(anchor,'sun',false,false)
  for(let i=0;i<28;i++){
    const a=i*2.39,r=.172+.142*sin(a*1.89)**2,d=.002+(i%7)*.0016
    points.egg([r*cos(a),.251*sin(3*a+.14),r*sin(a)],[d,d*1.82,d],i%3?0xffdc6e:0x85fff6,6,4)
  }
  const dust=points.build(anchor,'sun',false,false)
  const world=V()
  const pilot=gait.pilot
  let looking=false,f=0,power=0
  w.addAction({anchor,radius:.492,reach:3.571,focus:on=>looking=on,enabled:()=>{
    const [a,b]=home.local(w.camera.position.x,w.camera.position.z)
    return !pilot.active&&Math.abs(a)<1.488&&b<1.933&&w.camera.position.y>HOME.y
  },use(){
    w.sound('wake',anchor.getWorldPosition(world))
    gait.takePearl()
  }})
  return (t,dt,eye)=>{
    f=mix(f,+looking,1-Math.exp(-8*dt))
    power=mix(power,+pilot.active,1-Math.exp(-5*dt))
    anchor.position.y=1.019+.024*sin(t*2.4)+.052*f+.045*power
    pearl.rotation.y=t*.44+pilot.tread
    u.power.value=power
    u.sail.value=f
    u.bump.value=pilot.bump
    u.clock.value=t
    bands.rotation.set(.31+.197*sin(2.7*t),t*.87,-.19+.21*cos(1.28*t)+pilot.rudder, 'ZXY')
    dust.rotation.y=-t*.748
    const distance=eye.distanceToSquared(anchor.getWorldPosition(world))
    pearlPulse.value.set(world.x,world.y,world.z,power+.14*f*(1-power))
    dust.visible=distance<25
    cup.distance(distance)
    // The same curl that shines in the arrival pool answers the pearl.
    cup.light.setRGB(.107+.31*f,.213+.289*f+.48*power,.189+.134*f+.67*power)
    dust.scale.setScalar(.891+.214*f+.404*power)
  }
}
