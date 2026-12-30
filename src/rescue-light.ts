import * as T from 'three'
import {random,smooth,mix} from './math.ts'
import {aftSeat,rescueCutter} from './rescue-cutter.ts'
import {seatedPhotographer} from './turtle-rider.ts'
import skyURL from '../assets/sky.webp'

// The opening in the cloud deck, sun path on the water and key on the
// cutter all share the same bearing. No game clock or island light state.
const morning=`
uniform float clock;
uniform float bearing;
uniform sampler2D field;
float noiseAt(vec2 p){
  return texture2D(field,p/256.).r-.5;
}
`
const vault=`
varying vec3 sight;
void main(){
  sight=position;
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=p.xyww;
}`
const weather=`
${morning}
varying vec3 sight;
uniform sampler2D bank;
float cloud(vec2 q){
  mat2 shear=mat2(1.71,1.24,-1.24,1.71);
  float n=noiseAt(q);
  q=shear*q; n+=.52*noiseAt(q);
  q=shear*q; n+=.27*noiseAt(q);
  q=shear*q; n+=.16*noiseAt(q);
  q=shear*q; return n+.092*noiseAt(q);
}
void main(){
  vec3 ray=normalize(sight);
  vec2 p=vec2(atan(ray.x,-ray.z),asin(ray.y));
  vec2 sun=vec2(bearing,.156);
  vec2 d=p-sun;
  float r=length(d);
  float aureole=exp(-r*4.1);
  vec2 drift=vec2(clock*.00175,0.);
  vec2 q=p+drift;
  float tuft=cloud(q*vec2(10.,14.));
  float fibres=cloud(q*vec2(6.,83.)+7.);
  float clear=smoothstep(.014,.351,p.y);
  vec3 c=mix(vec3(.92,.512,.282),vec3(.03,.19,.39),clear);
  c=mix(c,vec3(1.27,.76,.295),aureole*.92);
  // Two banks from the island brush plate, re-inked as the backlit
  // underside of a storm. The white edges turn gold near the sun.
  vec2 uv=vec2(.573+q.x*.512,.027+p.y*1.31+.016*tuft);
  vec3 b=texture2D(bank,clamp(uv,0.,1.)).rgb;
  float cumulus=(b.r+.24*b.g-.256*b.b)+.032*tuft;
  float cotton=smoothstep(-.072,-.013,cumulus)*(1.-smoothstep(.54,.64,p.y));
  float edge=1.-smoothstep(-.059,.089,cumulus);
  vec3 billow=mix(vec3(.076,.124,.238),vec3(.89,.507,.308),smoothstep(.034,.848,cumulus));
  billow+=vec3(.97,.505,.154)*edge*(.31+1.52*aureole);
  c=mix(c,billow,cotton);
  float halo=1.-smoothstep(.019,.021,r);
  c+=vec3(1.,.63,.23)*(halo*4.3+exp(-r*38.)*1.94+aureole*.29);
  // Ragged scallops of dark vapour part around a shaft of morning.
  float over=p.y-.273+.094*sin(q.x*5.6-.9)+.137*tuft+.025*fibres;
  float ceiling=smoothstep(-.002,.005,over);
  float silver=exp(-max(0.,over)*97.);
  vec3 storm=mix(vec3(.014,.032,.086),vec3(.178,.151,.223),
    .03+.63*smoothstep(-.44,.38,tuft+.42*fibres)+.23*aureole);
  storm+=vec3(.95,.412,.116)*(silver+.36*exp(-max(0.,over)*22.))*(.52+1.68*aureole);
  c=mix(c,storm,ceiling);
  float line=cloud(q*vec2(3.7,77.)+21.)+.16*fibres;
  float strand=smoothstep(.23,.31,line)*(1.-smoothstep(.063,.28,p.y));
  c=mix(c,vec3(.33,.185,.181)+vec3(.697,.348,.077)*aureole,strand*.84);
  float a=atan(d.x,d.y);
  float rays=noiseAt(vec2(a*13.,8.+clock*.073))+.48*noiseAt(vec2(a*37.,9.));
  c+=vec3(1.,.742,.386)*aureole*(.216+.473*rays)*smoothstep(.023,.17,r)*(1.-ceiling*.87);
  c=mix(c,vec3(.895,.517,.255)+aureole*.41,.55*exp(-max(0.,p.y)*34.));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

// Densest in the first metre of water. Only the swell moves geometry,
// while cut-paper facets, glitter and streaks ride in world coordinates.
const swell=`
uniform float clock;
varying vec3 ocean;
void main(){
  float z=.32+169.*uv.y*uv.y;
  vec2 forward=normalize(-vec2(viewMatrix[0][2],viewMatrix[2][2]));
  float span=max(4.,2.6/projectionMatrix[0][0]);
  vec2 p=cameraPosition.xz+z*(forward+vec2(-forward.y,forward.x)*(uv.x-.5)*span);
  float y=.023*sin(1.75*p.x+.87*p.y-clock*1.53)
         +.026*sin(-.44*p.x+2.28*p.y+clock*1.83)
         +.012*sin(.61*p.x+4.34*p.y-clock*2.69);
  ocean=vec3(p.x,y,p.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(ocean,1.);
}`
const tide=`
${morning}
uniform vec3 launch;
uniform float axis;
uniform float speed;
varying vec3 ocean;
void main(){
  vec3 view=normalize(ocean-cameraPosition);
  vec2 p=ocean.xz;
  float a=atan(view.x,-view.z);
  float farSea=smoothstep(9.,109.,-p.y);
  vec2 run=vec2(.15,-.47)*clock;
  float broad=noiseAt(p*vec2(.81,2.28)+run);
  vec2 bent=p+vec2(broad*.14,broad*.033+ocean.y*.64);
  float curl=noiseAt(bent*vec2(2.17,11.3)+run*.35);
  float flake=noiseAt(bent*vec2(5.7,32.)-run*.75);
  float sweep=broad+.52*curl+.28*flake;
  float peak=smoothstep(.014,.061,ocean.y+.04*sweep);
  float sky=smoothstep(-.029,.003,ocean.y+.071*sweep);
  vec3 c=mix(vec3(.009,.058,.106),vec3(.033,.17,.246),sky);
  c+=vec3(.019,.113,.135)*peak+.064*sweep;
  c=mix(c,vec3(.24,.32,.39),farSea*.72);
  float sun=a-bearing;
  float shine=exp(-abs(sun)*4.7);
  float path=abs(sun+.175*curl+.063*flake+.11*broad);
  float gold=1.-smoothstep(.011,.112+max(0.,view.y+.25)*.17,path);
  float crest=smoothstep(.13,.167,sweep);
  c=mix(c,vec3(.258,.177,.162),shine*.67);
  c+=vec3(1.,.46,.173)*shine*(.168+crest*.46+peak*.126);
  c+=vec3(1.94,1.32,.48)*gold*smoothstep(-.036,.026,sweep+.03)*(.45+.79*sky);
  c+=vec3(.429,.45,.438)*smoothstep(.409,.445,sweep)*peak;
  // The pressure ridge opens aft in motion. Follow the cutter's waterline
  // from the 1.36 m half-beam to the fine stem, breaking up on the swell.
  vec2 course=vec2(sin(axis),cos(axis)),offset=p-launch.xz;
  float fore=dot(offset,course),across=dot(offset,vec2(course.y,-course.x));
  float station=clamp(fore,-5.45,5.23);
  float bow=max(station,0.)/5.32;
  float width=1.36*(1.-bow*bow*(.54+.46*bow));
  float gap=length(vec2(across,fore-station))-width;
  float drive=smoothstep(0.,4.,speed);
  float wake=gap-drive*.21*(5.23-station);
  float reach=smoothstep(-.16,.28,gap)*(1.-smoothstep(.48,5.4,wake));
  reach*=1.-smoothstep(.32,1.18,fwidth(wake));
  float wave=sin(4.64*wake-2.64*clock+1.94*broad+1.09*curl);
  float ripple=wave*reach;
  // The reflection broadens towards the camera. Stretch the hull, then
  // break its red sheer and pale cabin into short ribbons on the ripples.
  vec2 b=launch.xz-cameraPosition.xz;
  vec2 forward=normalize(b);
  float depth=length(b);
  float along=dot(p-cameraPosition.xz,forward);
  float spread=dot(p-cameraPosition.xz,vec2(forward.y,-forward.x))*depth/max(.1,along);
  float mirrorY=cameraPosition.y*(depth/max(.1,along)-1.);
  float local=spread+.65*curl+.55*broad+.48*flake+.41*ripple;
  float side=-sin(axis+atan(forward.x,-forward.y));
  float beam=1.76+4.42*abs(side);
  float hull=1.-smoothstep(beam-.24,beam+.14,abs(local));
  float cabin=1.-smoothstep(2.21,2.74,abs(local));
  float level=mirrorY+1.09*sweep+.44*flake+.53*ripple;
  float slash=local-.58*side-.75*(level-.88)*clamp(side*6.,-1.,1.);
  float stripe=(1.-smoothstep(.39,.63,abs(slash)))*smoothstep(.035,.21,abs(side));
  vec3 paint=mix(vec3(.67,.586,.464),vec3(.564,.089,.03),stripe);
  float piping=1.-smoothstep(.05,.15,abs(slash+.76*sign(side)));
  paint=mix(paint,vec3(.023,.057,.09),.78*piping*smoothstep(.17,.46,abs(side)));
  float sheer=smoothstep(.21,.41,level)*(1.-smoothstep(1.39,1.58,level));
  vec3 shadow=mix(vec3(.011,.028,.056),paint,sheer);
  shadow=mix(shadow,vec3(.534,.467,.385),smoothstep(1.64,1.91,level));
  float cover=mix(hull,cabin,smoothstep(1.15,1.79,level));
  c=mix(c,shadow,cover*smoothstep(-.56,-.09,mirrorY)*(1.-smoothstep(.23,3.7,mirrorY))*(.69-.33*curl));
  float foam=smoothstep(.54,.98,wave)*smoothstep(-.14,.24,sweep+.12*peak);
  c=mix(c,vec3(.014,.083,.12),reach*.54*smoothstep(.08,.99,-wave));
  c=mix(c,vec3(.65,.84,.81)+shine*vec3(.51,.21,.04),reach*foam*(.68+.15*drive));
  c=mix(c,vec3(1.01,.686,.41)+.54*shine,.52*farSea);
  gl_FragColor=vec4(max(vec3(.003),c),1.);
  #include <colorspace_fragment>
}`

export function rescueLight(small:boolean){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(43,1,.07,225)
  const seed=random(7751)
  const dots=new Uint8Array(256*256)
  for(let i=0;i<dots.length;i++)dots[i]=seed()*256
  const field=new T.DataTexture(dots,256,256,T.RedFormat)
  field.wrapS=field.wrapT=T.RepeatWrapping
  field.magFilter=T.LinearFilter
  field.minFilter=T.LinearMipmapLinearFilter
  field.generateMipmaps=true
  field.needsUpdate=true
  const bank=new T.TextureLoader().load(skyURL)
  bank.colorSpace=T.SRGBColorSpace
  const boat=rescueCutter()
  const visitor=seatedPhotographer(),target=new T.Vector3()
  visitor.body.name='Rescued photographer'
  visitor.body.position.copy(aftSeat)
  visitor.body.rotation.y=.132
  boat.root.add(visitor.body)
  const clock={value:0},bearing={value:-.296},axis={value:0}
  const shared={field:{value:field},bank:{value:bank},clock,bearing,axis,launch:{value:boat.root.position},speed:{value:0}}
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    vertexShader:vault,fragmentShader:weather,uniforms:shared,depthWrite:false,side:T.BackSide
  }))
  sky.frustumCulled=false
  sky.renderOrder=-2
  const sea=new T.Mesh(new T.PlaneGeometry(1,1,small?72:128,small?92:156),new T.ShaderMaterial({
    vertexShader:swell,fragmentShader:tide,uniforms:shared
  }))
  sea.frustumCulled=false
  const key=new T.DirectionalLight(0xffda93,3.31),fill=new T.DirectionalLight(0xffedce,1.23)
  key.position.set(-.7,.71,-.82)
  fill.position.set(.77,.32,.4)
  scene.add(sky,sea,boat.root,key,fill,new T.HemisphereLight(0xffe3c2,0x87acdb,1.62))
  function tick(t:number,dt:number,aspect:number,still:boolean){
    const time=clock.value=still?16:Math.max(0,t)
    const fit=Math.min(1,aspect/1.3)
    camera.aspect=aspect
    camera.fov=43
    camera.position.set(0,1.1+.065*Math.sin(.93*time),0)
    camera.rotation.set(.075+.004*Math.sin(1.17*time),0,.004*Math.cos(.6*time))
    bearing.value=-.296*fit
    const left=Math.max(0,16-time)
    const away=.53*left**1.75
    const tangent=1.16*Math.exp(-.29*away)
    const speed=.9275*left**.75*Math.sqrt(1+tangent*tangent)
    shared.speed.value=speed
    const yaw=axis.value=-Math.atan(tangent)+.014*Math.sin(.45*time)
    boat.root.position.set(2.3*fit+4*(1-Math.exp(-.29*away)),.053*Math.sin(time*1.37),-14/fit-away)
    boat.root.rotation.set(.009*Math.sin(.83*time),yaw,.026*Math.sin(.95*time),'YXZ')
    boat.tick(time,still?0:dt,speed,still)
    // Cut between lines, leaving the photograph its original wide frame.
    // Keep the pilot behind the wheelhouse glass, well away from the seat.
    visitor.body.visible=t>=10.45
    if(t>=10.45&&t<14.45){
      const beat=still?13.4:t
      const close=smooth(10,14.9,beat)
      const narrow=smooth(.9,.46,aspect)
      visitor.tick(beat,still?0:dt,0,mix(-.24,.29,close),.79*(1-smooth(11.72,12.98,beat)))
      camera.fov=mix(84,47,close)+narrow*4
      boat.root.updateMatrix()
      camera.position.set(1.18+.12*close,2.154+.316*close,-2.815-.038*close).applyMatrix4(boat.root.matrix)
      target.set(.756+.218*narrow,1.88+.511*close,-4.017).applyMatrix4(boat.root.matrix)
      camera.lookAt(target)
    }
    camera.updateProjectionMatrix()
  }
  function dispose(){
    visitor.dispose()
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.geometry.dispose()
      for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()
    })
    field.dispose()
    bank.dispose()
    scene.clear()
  }
  return {scene,camera,tick,dispose}
}
