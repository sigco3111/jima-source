import * as T from 'three'
import {atmosphere,skyPhase} from './atmosphere.ts'
import {random} from './math.ts'

// Run a shallow wash up the actual stone face. The stain stays in rock
// coordinates. A few beads leave the edge on the shorter swell in sea.ts.
const vertex=`
uniform float clock;
attribute vec4 jet;
attribute vec2 corner;
varying vec3 point;
varying vec3 drop;
varying float strength;
void main(){
  point=position;
  vec4 v=modelViewMatrix*vec4(position,1.);
  strength=1.-smoothstep(10.,21.,length(v.xyz));
  drop=vec3(corner,jet.w);
  if(jet.w>0.){
    float angle=2.2*point.x+.9*point.z+1.83*clock;
    float swell=sin(.87*point.x-.43*point.z-.78*clock);
    float u=fract((angle-.925-jet.z)/6.2831853)*8.9;
    if(u>=1.||strength<=0.){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    float arc=4.*u*(1.-u);
    float toss=.54+.46*swell;
    float foam=.015*sin(.92*clock)+.017*swell+.009*sin(angle);
    point.y=foam+arc*(.026+.047*toss+3.7*jet.w);
    point.xz+=jet.xy*(.014+.061*u+.099*u*u);
    v=modelViewMatrix*vec4(point,1.);
    v.xy+=corner*jet.w*vec2(.92,.89+.71*abs(2.*u-1.));
    strength*=smoothstep(.031,.41,arc)*(.22+.78*toss);
  }
  gl_Position=projectionMatrix*v;
}
`
const fragment=`
${atmosphere}
uniform float clock;
varying vec3 point;
varying vec3 drop;
varying float strength;
void main(){
  if(strength<=0.)discard;
  float alpha;
  vec3 c;
  if(drop.z>0.){
    float d=length(drop.xy);
    float edge=max(.09,fwidth(d)*.53);
    alpha=1.-smoothstep(.771-edge,.771+edge,d);
    c=mix(vec3(.43,.941,.941),vec3(1.,.989,.82),smoothstep(-.79,.41,drop.y));
  }else{
    float swell=sin(.87*point.x-.43*point.z-.78*clock);
    float crest=sin(2.2*point.x+.9*point.z+1.83*clock);
    float wave=.015*sin(.92*clock)+.017*swell+.009*crest;
    vec2 p=point.xz;
    float salt=sin(21.*p.x+sin(12.*p.y))+cos(23.*p.y-1.2*sin(9.*p.x));
    float grain=sin(9.43*p.x-13.6*p.y)+cos(6.72*p.y+7.31*p.x);
    float grit=sin(48.*p.x+39.*p.y+1.7*grain)+cos(63.*p.x-37.*p.y+1.31*salt);
    float slide=sin(1.49*clock+.38*p.x+.54*p.y);
    float depth=point.y-wave;
    float freshet=.034+.016*slide+.009*swell+.008*salt+.004*grit;
    float edge=clamp(fwidth(depth),.002,.032);
    float wet=1.-smoothstep(.049,.083,depth-freshet);
    float lace=1.-smoothstep(.003,.012+edge,abs(depth-freshet*.48));
    lace*=smoothstep(-.193,.98,grit+.54*salt+.77*crest+.54*grain);
    float rock=1.-smoothstep(.006,.027,abs(depth-.018-salt*.008));
    c=mix(vec3(.012,.056,.082),vec3(.048,.421,.538),rock);
    c=mix(c,vec3(.75,.986,.943),lace);
    alpha=(.337*wet+.111*rock+.313*lace)*smoothstep(-.024,-.009,depth);
  }
  c*=mix(vec3(1.),vec3(1.,.626,.448),sunsetAmount());
  c*=mix(vec3(1.),vec3(.177,.398,.59),nightAmount());
  gl_FragColor=vec4(c,strength*alpha);
  #include <colorspace_fragment>
}
`

export function spindrift(height:(x:number,z:number)=>number){
  const pos:number[]=[],jet:number[]=[],corner:number[]=[]
  const strips=new Map<number,number[]>()
  const rng=random(126175),{min,max,hypot}=Math
  const put=(x:number,y:number,z:number,u=0,v=0,dx=0,dz=0,delay=0,r=0)=>{
    const i=pos.length/3
    pos.push(x,y,z);corner.push(u,v);jet.push(dx,dz,delay,r)
    return i
  }
  function edge(d:{pos:number[],indices:number[]},first:number,x:number,z:number,r:number){
    const strip=Math.floor(x/8)
    const indices=strips.get(strip)??[]
    strips.set(strip,indices)
    const p=d.pos
    const local=new Map<number,number>()
    const vertex=(i:number)=>{
      let index=local.get(i)
      if(index===undefined){
        index=put(p[i],p[i+1],p[i+2])
        local.set(i,index)
      }
      return index
    }
    const edgePoint=(a:number,b:number,k:number)=>p[a+k]+(p[b+k]-p[a+k])*(-p[a+1]/(p[b+1]-p[a+1]))
    for(let i=first;i<d.indices.length;i+=3){
      const a=d.indices[i]*3,b=d.indices[i+1]*3,c=d.indices[i+2]*3
      const A=p[a+1],B=p[b+1],C=p[c+1]
      if(min(A,B,C)>.163||max(A,B,C)<-.043)continue
      if(height((p[a]+p[b]+p[c])/3,(p[a+2]+p[b+2]+p[c+2])/3)>.128)continue
      // Match the exact triangle and diagonal. Occlusion and contacts
      // then hold even when looking parallel to the water from the beach.
      indices.push(vertex(a),vertex(b),vertex(c))
      if(r<.39||min(A,B,C)>=0||max(A,B,C)<0)continue
      let l=a,m=b,n=c
      if((A<0)===(B<0)){l=c;m=a;n=b}
      else if((A<0)===(C<0)){l=b;m=c;n=a}
      const ax=edgePoint(l,m,0),az=edgePoint(l,m,2),bx=edgePoint(l,n,0),bz=edgePoint(l,n,2)
      if(rng()*.338>hypot(bx-ax,bz-az))continue
      const tx=(ax+bx)*.5,tz=(az+bz)*.5,rad=hypot(tx-x,tz-z)
      if(rad<.15)continue
      const dx=(tx-x)/rad,dz=(tz-z)/rad
      if(height(tx+.123*dx,tz+.123*dz)>-.044)continue
      for(let k=0;k<2;k++){
        const radius=.005+.008*rng(),cross=(rng()-.5)*1.18,delay=.25*rng()
        const vx=dx+dz*cross,vz=dz-dx*cross
        const start=pos.length/3
        for(let j=0;j<4;j++)put(tx,0,tz,j<2?-1:1,j%2?-1:1,vx,vz,delay,radius)
        indices.push(start,start+1,start+2,start+1,start+3,start+2)
      }
    }
  }
  function build(parent:T.Group){
    if(!pos.length)return
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geometry.setAttribute('jet',new T.Float32BufferAttribute(jet,4))
    geometry.setAttribute('corner',new T.Float32BufferAttribute(corner,2))
    // One batch along the length of the island. The shader fades at
    // 21 m. Omit whole distant strips with room for the widest rock.
    const indices:number[]=[]
    const spans=[...strips.keys()].sort((a,b)=>a-b).map(x=>{
      const start=indices.length
      for(const i of strips.get(x)!)indices.push(i)
      return {x,start,end:indices.length}
    })
    geometry.setIndex(indices)
    const mat=new T.ShaderMaterial({
      vertexShader:vertex,fragmentShader:fragment,
      uniforms:{clock:{value:0},uHour:skyPhase},
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1
    })
    // The offline walking probe loads the strand without any image loader.
    if(typeof document!=='undefined')void import('./paint.ts').then(({time})=>{mat.uniforms.clock=time})
    const m=new T.Mesh(geometry,mat)
    const eye=new T.Vector3()
    m.onBeforeRender=(_renderer,_scene,camera)=>{
      const x=m.worldToLocal(camera.getWorldPosition(eye)).x
      const lo=Math.floor((x-24)/8),hi=Math.floor((x+24)/8)
      let start=indices.length,end=0
      for(const strip of spans){
        if(strip.x<lo||strip.x>hi)continue
        start=min(start,strip.start)
        end=strip.end
      }
      geometry.setDrawRange(start,max(0,end-start))
    }
    m.name='Shore spray'
    m.renderOrder=1
    parent.add(m)
  }
  return {edge,build}
}
