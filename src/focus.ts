import * as T from 'three'
import {clamp} from './math.ts'

export interface Optics {
  aperture?:number
  exposure?:number
  sharpness?:number
  autofocus?:boolean
  focusDistance?:number
}

const vertex=`
void main(){
  gl_Position=vec4(position.xy,0.,1.);
}
`
// Two unfiltered bytes store vergence (dioptres). The GPU can decide
// where to focus without a synchronous readback or a ray test against
// every blade of grass. The centre carries two votes in a 3 × 3 median.
const meter=`
uniform sampler2D depthMap;
uniform sampler2D history;
uniform vec2 planes;
uniform vec2 radius;
uniform float paper;
uniform float manual;
uniform float follow;
uniform bool clearFocus;
float sampleD(vec2 p) {
  float d=texture2D(depthMap,p).r;
  float D=(1.-d)/planes.x+d/planes.y;
  return D>1./max(.00001,paper)?-1.:clamp(D,.008,4.);
}
void main(){
  float prior=dot(texture2D(history,vec2(.5)).rg,vec2(4.,4./255.));
  float a[9];
  for(int i=0;i<9;i++){
    vec2 d=vec2(float(i%3)-1.,float(i/3)-1.);
    a[i]=sampleD(.5+radius*d);
  }
  float centre=a[4];
  float subject=0.;
  float total=0.;
  for(int i=1;i<9;i++){
    for(int j=i;j>0;j--){
      float x=a[j],y=a[j-1];
      a[j]=max(x,y);a[j-1]=min(x,y);
    }
  }
  float middle=a[4];
  for(int i=0;i<9;i++){
    float score=(1.-smoothstep(.02,.12+max(0.,middle)*.17,abs(middle-a[i])))*step(0.,a[i]);
    subject+=score*a[i];
    total+=score;
  }
  // Hold on through a foreground twig. If the centre remains plausible
  // give the extra vote to the feature nearest the lens axis.
  float pull=1.-smoothstep(.03,.28,abs(centre-middle));
  float D=(subject+pull*max(0.,centre))/max(.001,total+pull);
  if(middle<0.)D=prior>0.?prior:.0833;
  float target=manual>0.?manual:D;
  float delta=target-prior;
  float adjust=manual>0.?1.:smoothstep(.002,.012,abs(delta))*follow;
  float answer=clearFocus?target:prior+delta*adjust;
  float units=clamp(answer*.25,0.,1.)*255.;
  gl_FragColor=vec4(floor(units)/255.,fract(units),0.,1.);
}`

export class Focus {
  readonly control={value:new T.Vector4()}
  readonly colour={value:new T.Vector4()}
  private maps=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{
    depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false
  }))
  readonly field={value:this.maps[0].texture}
  private index=0
  private fresh=true
  private readonly u={
    history:{value:this.field.value},depthMap:{value:null as T.DepthTexture|null},
    planes:{value:new T.Vector2()},radius:{value:new T.Vector2()},
    follow:{value:1},paper:{value:0},manual:{value:0},clearFocus:{value:true}
  }
  private readonly eye=new T.Camera()
  private readonly quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:meter,uniforms:this.u,depthTest:false,depthWrite:false
  }))
  constructor(){
    this.quad.frustumCulled=false
  }
  clear(){this.fresh=true}
  read(){return this.maps[this.index]}
  expose(gl:T.WebGLRenderer,frame:T.WebGLRenderTarget,camera:T.PerspectiveCamera,dt:number,settings:Optics,
    zoom:number,overlayDepth:number,studio:boolean,reduce:boolean,conversation=false){
    const u=this.u
    u.depthMap.value=frame.depthTexture
    u.planes.value.set(camera.near,camera.far)
    u.radius.value.set(.018/camera.aspect,.018)
    u.paper.value=overlayDepth
    u.clearFocus.value=this.fresh||(dt<=0&&settings.autofocus!==false)
    this.fresh=false
    u.follow.value=settings.autofocus===false?0:1-Math.exp(-dt*(reduce?3.9:7.13))
    u.manual.value=settings.focusDistance?1/clamp(settings.focusDistance,.25,100):0
    u.history.value=this.maps[this.index].texture
    this.index=1-this.index
    this.field.value=this.read().texture
    gl.setRenderTarget(this.read())
    gl.render(this.quad,this.eye)
    // A physical circle of confusion on a 35 mm gate. The exposure
    // control compensates for iris motion, as in aperture priority.
    const stop=clamp((settings.aperture??4)*(1-.5*zoom),1.2,16)
    const f=camera.getFocalLength()*.001
    const sensor=camera.getFilmHeight()*.001
    const scale=frame.height*f*f/(2*sensor*stop)
    const maxRadius=Math.min(21,frame.height*(.0064+.0092*zoom))
    // A speaker can be off-axis or closer than a locked photo focus.
    // Keep metering normally, but bypass throughGlass for the whole exchange.
    this.control.value.set(studio||conversation?0:scale,f,maxRadius,overlayDepth)
    this.colour.value.set(studio?1:2**clamp(settings.exposure??0,-1,1),studio?.52:clamp(settings.sharpness??.5),zoom,+studio)
  }
}
