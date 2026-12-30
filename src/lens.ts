import * as T from 'three'
import {Focus,type Optics} from './focus.ts'
import {develop} from './develop.ts'
import {lightDirection as sun,skyPhase} from './atmosphere.ts'
import {gouache} from './gouache.ts'
import {clamp} from './math.ts'

const vertex=`
varying vec2 coord;
void main() {
  coord=uv;
  gl_Position=vec4(position.xy,0.,1.);
}
`
const fragment=`
varying vec2 coord;
uniform sampler2D image;
uniform sampler2D depthMap;
uniform vec2 pixel;
uniform vec2 planes;
uniform float scale;
uniform float veil;
uniform vec4 lensing;
float zAt(vec2 p){
  float d=textureLod(depthMap,p,0.).x;
  return planes.x/((1.-d)+d*(planes.x/planes.y));
}
float noise(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
${develop}
${gouache}
void main(){
  vec2 at=coord;
  if(lensing.z>0.){
    vec2 h=(at-lensing.xy)*vec2(pixel.y/pixel.x,1.);
    float r=length(h)/lensing.z;
    float falloff=1.-smoothstep(.51,1.3,r);
    float bend=.31/(.124+r*r);
    at=mix(at,lensing.xy,falloff*bend*lensing.w);
  }
  float z=zAt(at);
  vec3 c=max(vec3(0.),texture2D(image,at).rgb);
  float lum=dot(c,vec3(.22,.69,.09));
  if(z<82.){
    // Symmetric integer taps avoid choosing opposite sides of a depth
    // edge when the output scale lands on an exact half texel.
    float stride=max(1.,floor(scale+.5));
    vec2 d=stride*pixel;
    float r=zAt(at+vec2(d.x,0.)), l=zAt(at-vec2(d.x,0.));
    float b=zAt(at-vec2(0.,d.y)), t=zAt(at+vec2(0.,d.y));
    vec2 breaks=abs(vec2(r+l,t+b)-2.*z)/max(z,.05);
    float gate=max(breaks.x,breaks.y);
    float dis=max(max(r,l),max(b,t))-z;
    float edge=smoothstep(.015,.101,gate)*smoothstep(.011,.049,dis/z);
    float nearFactor=1.-smoothstep(22.,70.,z);
    // Foreground side of a discontinuity gets a warm line, just a few
    // touches of ochre in the creases. Avoid outlining the whole background.
    float ink=edge*nearFactor*(.54+.22*smoothstep(.1,.66,lum));
    // Inverse depth varies linearly on a projected plane. Reject its
    // own shading, even at a grazing angle. Depth samples are nearest
    // texels, so account for their integer positions at each quality.
    vec2 slope=vec2(abs(r-z)<abs(l-z)?1.-z/r:z/l-1.,
                    abs(t-z)<abs(b-z)?1.-z/t:z/b-1.);
    slope=clamp(slope,vec2(-.065),vec2(.065))/stride;
    float occ=0.;
    // Cap the footprint in metres even on small render targets.
    float radius=max(3.,clamp(111./z,4.,30.)*min(scale,1./(925.*pixel.y)));
    for(int i=0;i<9;i++){
      float a=float(i)*2.4;
      vec2 off=vec2(cos(a),sin(a))*(.1+.103*float(i))*radius;
      vec2 tap=floor(off+.5);
      float za=zAt(at+tap*pixel);
      float gap=z-za;
      float corrected=gap+za*dot(tap,slope);
      occ+=smoothstep(.003+z*.0009,.028+z*.001,corrected)
         *smoothstep(-.003,.018,gap)*(1.-smoothstep(.022,.34,gap));
    }
    c=gouache(at,z,c,ink);
    // The camera footprint can straddle a blade and the ground behind
    // it. Trust substantial occluders more than lone foreground samples.
    float certainty=1.-.39*smoothstep(.024,.33,gate);
    certainty*=.75+.25*smoothstep(.66,3.3,occ);
    c*=1.-clamp(occ*.074*certainty,0.,.46)*vec3(1.02,1.,.90)*nearFactor;
  }
  c=stockPrint(at,c,z);
  // A washed-out blink joins the last pressure wave to dawn.
  // Linear light for the print’s last frame, display RGB 247, 246, 231.
  c=mix(c,vec3(.93011,.92158,.79910),veil);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  // One display code of interleaved dither is enough for the 8-bit
  // output. Extra stationary grain masks subpixel movement on a slow pan.
  gl_FragColor.rgb+=(noise(gl_FragCoord.xy)-.5)*(1./255.);
}
`
export class Lens {
  readonly focus=new Focus()
  readonly hdr:boolean
  optics:Optics={}
  held=0
  delta=0
  reduce=false
  title=false
  conversation=false
  private readonly island:T.Scene
  readonly veil={value:0}
  readonly lensing={value:new T.Vector4()}
  private readonly key=new T.DirectionalLight(0xfff5db,2.04)
  readonly gl:T.WebGLRenderer
  readonly frame:T.WebGLRenderTarget
  private readonly screen:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
  private readonly camera=new T.Camera()
  readonly small=matchMedia('(pointer:coarse)').matches
  constructor(canvas:HTMLCanvasElement,scene:T.Scene,eye:T.PerspectiveCamera) {
    this.island=scene
    this.gl=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false})
    this.gl.info.autoReset=false
    this.gl.shadowMap.enabled=true
    this.gl.shadowMap.type=T.PCFShadowMap
    this.gl.shadowMap.autoUpdate=false
    const key=this.key
    const radius=27
    key.target.position.set(2,0,4)
    key.position.copy(key.target.position).addScaledVector(sun,58)
    key.shadow.mapSize.setScalar(this.small?2048:4096)
    key.shadow.bias=-.00017
    key.shadow.normalBias=.028
    key.shadow.radius=2
    key.castShadow=true
    Object.assign(key.shadow.camera,{left:-radius,right:radius,bottom:-radius,top:radius,near:10,far:105})
    key.shadow.camera.updateProjectionMatrix()
    scene.add(key,key.target,new T.HemisphereLight(0xe1f3ff,0xffdfa3,1.67))
    const gl=this.gl.getContext() as WebGL2RenderingContext
    const levels=(format:number)=>Array.from(gl.getInternalformatParameter(
      gl.RENDERBUFFER,format,gl.SAMPLES) as Int32Array)
    const depth=levels(gl.DEPTH_COMPONENT24)
    const supports=!this.small&&this.gl.extensions.has('EXT_color_buffer_float')
    this.hdr=supports&&levels(gl.RGBA16F).some(n=>n>=2&&depth.includes(n))&&
      !new URLSearchParams(location.search).has('ldr')
    const counts=levels(this.hdr?gl.RGBA16F:gl.SRGB8_ALPHA8)
    const samples=this.small?0:Math.max(0,...counts.filter(n=>n<=4&&depth.includes(n)))
    this.frame=new T.WebGLRenderTarget(1,1,{
      samples,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
      type:this.hdr?T.HalfFloatType:T.UnsignedByteType,
      colorSpace:this.hdr?T.LinearSRGBColorSpace:T.SRGBColorSpace,
      generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
    })
    this.screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      depthTest:false,depthWrite:false,vertexShader:vertex,fragmentShader:fragment,
      defines:this.small?{GOUACHE_LIGHT:1}:{},
      uniforms:{focusMap:this.focus.field,optics:this.focus.control,stock:this.focus.colour,
        phase:skyPhase,overlayOn:{value:false},brushView:{value:eye.matrixWorld},brushScale:{value:new T.Vector2()},veil:this.veil,lensing:this.lensing,image:{value:this.frame.texture},depthMap:{value:this.frame.depthTexture},pixel:{value:new T.Vector2()},planes:{value:new T.Vector2(eye.near,eye.far)},scale:{value:1}}
    }))
    this.screen.frustumCulled=false
    this.resize()
  }
  quality=1
  resize(scale=this.quality){
    this.quality=scale
    const w=innerWidth||1,h=innerHeight||1
    const dpr=devicePixelRatio||1, limit=this.small?1.55:2
    const cap=this.small?1.35e6:4e6
    const ratio=Math.min(dpr,limit,Math.sqrt(cap/(w*h)))*scale
    // At High, allow a native buffer of up to 4,194,304 pixels.
    // A small resize from 2560 x 1600 to 2529 x 1581 blurs
    // every stroke when stretched back. Keep other budgets unchanged.
    const dw=Math.round(w*dpr),dh=Math.round(h*dpr)
    const native=scale===1&&dpr<=limit&&dw*dh<=(this.small?cap:4*1024*1024)
    const width=Math.max(1,native?dw:Math.floor(w*ratio))
    const height=Math.max(1,native?dh:Math.floor(h*ratio))
    this.gl.setSize(width,height,false)
    this.frame.setSize(width,height)
    this.screen.material.uniforms.pixel.value.set(1/width,1/height)
    this.screen.material.uniforms.scale.value=clamp(height/925,.86,2.2)
  }
  // Queue sky and print shaders for their actual output formats. The
  // first visible frame still meters focus and renders every pass.
  warm(scene:T.Scene,eye:T.PerspectiveCamera){
    const g=this.gl
    g.setRenderTarget(this.frame)
    try{g.compile(scene,eye)}finally{g.setRenderTarget(null)}
    g.compile(this.screen,this.camera)
  }
  draw(scene:T.Scene,camera:T.PerspectiveCamera,shadow:boolean,overlay?:T.Scene){
    const g=this.gl
    if(shadow && this.key.parent===scene){
      const centre=clamp(camera.position.x,-29,411)
      // Centre the map on this side of the island without swimming across
      // the ink edges on each head movement.
      const grid=54/this.key.shadow.mapSize.width
      const axis=new T.Vector3(sun.z,0,-sun.x).normalize()
      const high=new T.Vector3().crossVectors(sun,axis)
      // Keep the offset bounded even on the far side of the new ridge.
      const z=camera.position.z
      // Lift the shadow camera onto the terrace as we leave Haven.
      const east=clamp((centre-108)/32)
      const p=this.key.target.position.set(centre,east*Math.max(0,camera.position.y-1.48),z-(1-east)*clamp(z*.45,-6,7))
      for(const a of [axis,high]){
        const d=a.dot(p)
        p.addScaledVector(a,Math.round(d/grid)*grid-d)
      }
      this.key.position.copy(p).addScaledVector(sun,58)
    }
    g.shadowMap.needsUpdate=shadow
    g.setRenderTarget(this.frame)
    g.render(scene,camera)
    if(overlay){
      g.autoClear=false
      g.render(overlay,camera)
      g.autoClear=true
    }
    this.focus.expose(g,this.frame,camera,this.delta,this.optics,this.held,
      overlay?(this.title?.958:.175):0,this.island!==scene,this.reduce,this.conversation)
    g.setRenderTarget(null)
    const u=this.screen.material.uniforms, proj=camera.projectionMatrix.elements
    u.overlayOn.value=!!overlay
    u.brushView.value=camera.matrixWorld
    u.brushScale.value.set(1/proj[0],1/proj[5])
    u.planes.value.set(camera.near,camera.far)
    g.render(this.screen,this.camera)
  }
}
