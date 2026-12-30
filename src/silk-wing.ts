import * as T from 'three'
import {airlight} from './airlight.ts'
import {atmosphere,lightDirection,skyPhase} from './atmosphere.ts'
import {clamp,smooth} from './math.ts'
import {Draw,V} from './shape.ts'
import {margins,overleaf,pageHeight,pageWidth,silkPigment} from './silk-pigment.ts'

/**
 * A pair of cambered, pleated lobes hinged at the tegula. The fine, distant
 * and miniature vanes follow the same rails in rest space. The tail turns
 * away in depth before curling back towards the tips of the tarsi.
 */
export function vane(side:number,level:0|1|2|3){
  const d=new Draw()
  for(const k of [1,0]){
    const {outer,inner,n}=margins[k]
    const nx=[6,4,2,1][level],div=level?1:3,end=(k?18:n)*div
    const bands=[8,4,2,1][level],hub=k?V(460,395):V(340,280)
    // A star-shaped panel has a continuous grain even in the recesses
    // between scallops. A ruled strip through those notches folds over.
    const edge:T.Vector3[]=[]
    for(let j=0;j<=end;j++)edge.push(outer.getPoint(j/(n*div)))
    const cut=inner.getPoint(end/(n*div))
    for(let j=1;j<nx;j++)edge.push(edge[end].clone().lerp(cut,j/nx))
    for(let j=end;j>=0;j--)edge.push(inner.getPoint(j/(n*div)))
    const vertex=({x,y}:T.Vector3,rim:number)=>{
      const r=clamp((694-x)/624),tail=k*smooth(594,971,y)
      const span=clamp((689-x)/349)
      const ripples=.031*Math.sin(.03*x+.035*y+.000035*y*y)
      const billow=k?-.202*Math.cos((x+y*.93-879)*.008):
        .169*Math.cos((y-.00043*(x-148)**2-193)*.012)
      const z=(k?-.231:.038)-.164*r+span*((1-tail)*billow+ripples)
        +tail*(.145+.119*Math.cos(.009*y))
      const p=V(side*(.00472*(766-x)-.355),(250-y)*(k?.00347:.00502),z)
      return d.add(p,new T.Color().setRGB(r,rim,tail),x/pageWidth,(y+k*overleaf)/pageHeight)
    }
    const size=edge.length
    const first=vertex(hub,0)
    const quad=(a:number,b:number,c:number,e:number)=>side<0?d.quad(a,e,c,b):d.quad(a,b,c,e)
    for(let j=1;j<=bands;j++){
      const start=d.count
      for(let i=0;i<size;i++){
        const p=vertex(hub.clone().lerp(edge[i],j/bands),j/bands)
        const q=start+(i+1)%size
        if(j>1)quad(p-size,q-size,q,p)
        else d.indices.push(first,side>0?q:p,side>0?p:q)
      }
    }
    if(k){
      // Reuse the final short chord at the tail socket, including normals.
      let prev=d.count-size+end
      for(let j=end+1;j<=n*div;j++){
        const a=outer.getPoint(j/(n*div)),b=inner.getPoint(j/(n*div))
        const start=d.count
        for(let i=0;i<=nx;i++){
          const p=vertex(a.clone().lerp(b,i/nx),Math.abs(1-2*i/nx))
          if(i)quad(prev+i-1,prev+i,p,p-1)
        }
        prev=start
      }
    }
  }
  return d
}

export type Kind='spindle'|'opal'|'lantern'|'loom'

export const nacre=`
${atmosphere}
${airlight}
uniform vec3 uSun;
uniform sampler2D scales;
vec4 silk(vec2 uv,vec3 P,vec3 N,float edge,float flutter){
  vec4 brush=texture2D(scales,uv);
  vec3 col=brush.rgb;
  float windowpane=1.-brush.a;
  float blue=nightAmount(),warm=sunsetAmount();
  vec3 eye=normalize(cameraPosition-P);
  float surf=abs(dot(eye,N));
  float key=abs(dot(uSun,N));
  float glint=1.-surf;
  float film=.5+.5*sin(uv.y*17.+uv.x*13.+dot(N,eye)*4.);
  vec3 flash=mix(vec3(.81,.55,.77),vec3(.32,.94,.96),film);
  // The small breeds inherit the branching and ocelli, but dye different
  // scale beds. The red lantern and milky opal must read across a clearing.
  #if defined(LANTERN)
    col=mix(col,vec3(.638,.023,.064)+vec3(.031,.067,.013)*key,
            .91*(1.-smoothstep(.16,.67,col.r)));
  #elif defined(OPAL)
    col=mix(col,uv.y>.39?vec3(.98,.43,.18):vec3(.066,.68,.67),.44);
    col+=vec3(.45,.41,.35)*(.36+surf*.63)*film;
  #elif defined(LOOM)
    col=mix(col,vec3(.07,.576,.61),.49*(1.-smoothstep(.15,.56,col.r)));
    col+=vec3(.061,.126,.103)*film;
  #endif
  float back=max(0.,dot(-uSun,eye));
  float sheen=windowpane*(.2+.43*film)+.027*glint;
  float bronze=smoothstep(.42,.855,col.r)*(1.-smoothstep(.26,.61,col.b));
  col*=vec3(.945,.992,1.057)*(.802+.31*key+.061*edge);
  col+=flash*sheen*(.38+.58*glint+.53*back);
  col+=vec3(.91,.539,.094)*bronze*(.066+.105*flutter+.259*glint*glint);
  col*=mix(vec3(1.),vec3(1.117,.69,.61),warm);
  vec3 nocturne=col*vec3(.174,.323,.563)+flash*(.022+.27*windowpane);
  nocturne+=vec3(.916,.496,.148)*bronze*(.19+.22*flutter);
  col=mix(col,nocturne,blue);
  return vec4(islandAir(col,P,uSun),1.-.474*windowpane);
}`

export function silkSurface(kind:Kind='spindle'){
  const stroke={value:new T.Vector3()}
  const mat=new T.ShaderMaterial({
    uniforms:{scales:{value:silkPigment()},uSun:{value:lightDirection},uHour:skyPhase,stroke},
    name:'Nacre · '+kind,
    defines:{[kind.toUpperCase()]:1},
    side:T.DoubleSide,vertexColors:true,forceSinglePass:true,
    transparent:kind==='spindle',depthWrite:true,
    vertexShader:`
      uniform vec3 stroke;
      varying vec3 P,N;
      varying vec2 page;
      varying float rim;
      void main(){
        vec3 p=position;
        vec3 n=normal;
        float r=color.r,rimWeight=color.g,tail=color.b;
        float bow=r*r;
        float roll=sin(stroke.x-2.8*r+uv.y*7.);
        p.z+=stroke.y*bow*(.046*roll+.119*tail*sin(stroke.x-4.*uv.y));
        p.y+=stroke.y*(.027*roll*bow+.044*tail*cos(stroke.x-10.*uv.y));
        n.x+=.041*stroke.y*r*roll*sign(p.x);
        N=mat3(modelMatrix)*n;
        P=(modelMatrix*vec4(p,1.)).xyz;
        page=uv;rim=rimWeight;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      ${nacre}
      uniform vec3 stroke;
      varying vec3 P,N;
      varying vec2 page;
      varying float rim;
      void main(){
        gl_FragColor=silk(page,P,normalize(N),rim,stroke.z);
        #include <colorspace_fragment>
      }`
  })
  return {mat,stroke:stroke.value}
}
