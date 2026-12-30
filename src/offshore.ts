import * as T from 'three'
import {atmosphere,skyPhase,sun} from './atmosphere.ts'
import {outerSea} from './bluewater.ts'
import {smooth} from './math.ts'

/** Local coordinates locate the shoreline. The swell and its little
 * whitecaps travel on an unbroken water surface beneath the navigator. */
export const tideOrigin={value:new T.Vector2()}
export const offshore={value:0}
const fullMist=outerSea-9
// Distant reflections pass through the veil twice. At this point the
// two passes transmit less than 0.7%, before the water's own attenuation.
const mistMirror=fullMist-8

// The shell only masks the horizon. Keep the sky, anything travelling
// with the helm and nearby stacks. The island fits inside the opaque
// band in both the direct and reflected views at this outer radius.
// Take this snapshot just after installing the sky.
export function mistPass(root:T.Group){
  const keep=new Set(root.children)
  const hidden:T.Object3D[]=[]
  function keepFrom(first:number){
    for(let i=first;i<root.children.length;i++)keep.add(root.children[i])
  }
  function show(){
    for(const obj of hidden)obj.visible=true
    hidden.length=0
  }
  const mirror={afterReflection:show,finish:show}
  const both={afterReflection:()=>{},finish:show}
  function cover(at:{x:number,z:number}){
    const r2=at.x*at.x+at.z*at.z
    if(r2<mistMirror*mistMirror)return
    for(const obj of root.children){
      if(!obj.visible||keep.has(obj))continue
      const {x,z}=obj.position
      // A stack can span 55 m. Allow another 10 m for the camera
      // boom and 45 m for the low, clear fringe of the fog.
      if((x-at.x)**2+(z-at.z)**2<110**2)continue
      hidden.push(obj)
      obj.visible=false
    }
    return r2>=fullMist*fullMist?both:mirror
  }
  return {keepFrom,cover}
}

/** A bank of low sea mist where the two horizons meet. Draw the same
 * layer in the reflection. A depth-tested shell leaves nearby geometry,
 * swimming strokes, and foam undisturbed. There is one island and one
 * set of residents throughout. */
export function openWater(root:T.Group){
  const strength={value:0}
  const mat=new T.ShaderMaterial({
    uniforms:{amount:strength,uHour:skyPhase,uSun:{value:sun}},
    depthWrite:false,transparent:true,side:T.BackSide,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
    fragmentShader:`
      ${atmosphere}
      varying vec3 ray;
      uniform float amount;
      uniform vec3 uSun;
      void main(){
        vec3 d=normalize(ray);
        float n=nightAmount(),s=sunsetAmount();
        float band=d.y/max(.66,abs(cameraPosition.y));
        float bank=smoothstep(-.047,-.023,band);
        float sunward=max(0.,dot(uSun,d));
        float fibre=.035*sin(13.*d.x-1.7*d.z)+.011*sin(33.*d.x+12.*d.z)+.005*sin(59.*d.z+12.*d.x);
        float high=smoothstep(.5,.82,d.y+fibre);
        float w=bank*(1.-high);
        vec3 pale=mix(vec3(.74,.912,.996),airColor(),.27+.73*max(n,s));
        vec3 sheen=mix(pale,airColor(),.28+.5*smoothstep(.01,.53,d.y+fibre));
        sheen+=pow(sunward,9.)*vec3(.27,.2,.1)*(1.-n);
        vec3 glaze=mix(airColor()*.75,sheen,smoothstep(-.039,.025,band));
        gl_FragColor=vec4(glaze,w*amount);
        #include <colorspace_fragment>
      }`
  })
  const veil=new T.Mesh(new T.SphereGeometry(17,40,28),mat)
  veil.name='White current'
  veil.frustumCulled=false
  veil.visible=false
  veil.renderOrder=-.5
  root.add(veil)
  return (range:number)=>{
    offshore.value=smooth(115,outerSea-34,range)
    strength.value=smooth(outerSea-56,fullMist,range)
    veil.visible=strength.value>0
  }
}
