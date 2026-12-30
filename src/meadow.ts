import {airlight} from './airlight.ts'
import {penumbra} from './shade.ts'
import * as T from 'three'
import {Draw,V,col,tint} from './shape.ts'
import {meadow,GUARD,HOME,home,EXPANSE,way,upperYards,yardDistance,springMargin,isHavenCoast} from './map.ts'
import {landSurface} from './land.ts'
import {marketSites,nursery as paddock,nurseryMid} from './plaza.ts'
import {sunfoldBear,sunfoldClear} from './fields-plan.ts'
import {rearPorchMargin} from './home-sites.ts'
import {bellSill,bookSection,teaDeck} from './heights-ground.ts'
import {wolfMargin,wolfSite} from './moon-glade.ts'
import {coveStream,flowerGaps,sparseFlowers,slopeGaps,sparseSlope} from './cove-scatter.ts'
import {TAU,clamp,noise,random,smooth} from './math.ts'
import {time} from './paint.ts'
import {atmosphere,skyPhase,lightDirection} from './atmosphere.ts'
import type {World} from './world.ts'

const {sin,cos,max,min,PI,sqrt,abs,floor,hypot}=Math
type Surface=ReturnType<typeof landSurface>['height']
const foldAt=10,closeAt=3.75,bearPad=1.72

// Keep a graded apron of low grass under the nursery beds, the tender
// canopy and the pot beside the washing line's southern post.
const yards=[
  [paddock.x-4.54,paddock.x+4.76,paddock.rows[0]-.86,paddock.rows[1]+.92],
  [40.78,42.02,nurseryMid-1.885,nurseryMid+1.885],
  [paddock.x-4.53,paddock.x-3.47,paddock.rows[1]+.13,paddock.rows[1]+1.24],
  ...marketSites.map(({x,z})=>[x-1.39,x+1.39,z-1.21,z+.79])
]
function clearance(x:number,z:number){
  // Short blades can grow on the trampled apron outside the resting
  // place. Blooms leave more room so the bear can turn on the pad.
  if(x>43&&x<53&&z> -17&&z< -10){
    const apron=hypot((x-45.66)*.87,(z+13.76)*.68)-.83
    return min(apron,hypot(x-sunfoldBear.x,z-sunfoldBear.z)-bearPad)
  }
  if(x>15+EXPANSE){
    x-=EXPANSE
    let d=min(hypot(x-38.67,z+9.64)-2.51,yardDistance(x,z)-.18)
    if(x>31&&x<57&&z> -4&&z<7){
      const pillars=max(abs(x-41.4)-1.06,abs(z-1.4)-3.06)
      d=min(d,springMargin(x,z),pillars,hypot(x-41.4,z-4.86)-.97)
    }
    for(const [l,r,b,t] of z< -21?upperYards:yards)d=min(d,max(l-x,x-r,b-z,z-t))
    return d
  }
  if(x>5&&x<14&&z<0){
    const [u,v]=home.local(x,z)
    return max(abs(u)-HOME.half-.19,HOME.deck-v,v-HOME.end-.49)
  }
  return 10
}
function stand(x:number,z:number,y:number){
  const q=meadow(x,z,y)
  if(q<.06)return 0
  const margin=clearance(x,z)
  if(margin<.054)return 0
  const patch=.101*noise(x*.72,z*.81)+.056*noise(x*1.82,z*1.64)
  return (.363+patch)*smooth(.008,.96,q)*(.25+.75*smooth(.09,.944,margin))
}

// A single moving front runs through the field. The wind and the visitor
// are sampled at the root so the flower, anthers and calyx stay together.
function paint(reed:boolean){
  const step=new T.Vector2()
  const m=new T.ShaderMaterial({
    defines:reed?{SALTGRASS:1}:{},
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),
      uClock:time,uHour:skyPhase,uGuard:{value:step},sun:{value:lightDirection}},
    lights:true,vertexColors:!reed,side:T.DoubleSide,
    vertexShader:`
    #define HAS_NORMAL
    #include <common>
    #include <shadowmap_pars_vertex>
    attribute vec4 root,form,dye;
    #ifdef SALTGRASS
      attribute vec4 leaf,grain;
      varying vec3 fieldWash;
    #else
      attribute vec4 profile;
      attribute vec3 pigment;
      varying vec3 petal;
    #endif
    uniform float uClock;
    uniform vec2 uGuard;
    uniform vec3 sun;
    varying vec3 brush;
    varying vec2 page;
    varying vec3 rootLight;
    void main(){
      vec3 base=root.xyz;
      float d=length(base-cameraPosition);
      float reach=dye.w;
      float detail=1.;
      #ifdef SALTGRASS
        reach*=abs(leaf.w);
      #else
        // The folded silhouette and full petals meet at the same stem.
        // Their hand-off varies with each plant's individual reach.
        if(profile.w!=0.){
          float t=d/(reach*abs(profile.w));
          detail=profile.w<0.?smoothstep(.607,.93,t):1.-smoothstep(.784,1.,t);
        }
      #endif
      float fade=1.-smoothstep(.662*reach,reach,d);
      if(fade<=0.||detail<=0.){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      vec2 foot=base.xz-cameraPosition.xz;
      float r=length(foot);
      float push=1.-smoothstep(.11,.81,r);
      float tread=1.-smoothstep(2.8,4.68,length(base.xz-uGuard));
      float gust=sin(dot(base.xz,vec2(.74,-.24))+uClock*2.07+sin(base.z*.86-uClock*.49));
      float wind=gust*.55+sin(dot(base.xz,vec2(1.73,.84))+uClock*3.12)*.24;
      float cloud=sin(base.x*.27+base.z*.14+sin(base.z*.38)+uClock*.32);
      float sky=1.-.093*smoothstep(.55,.96,cloud);
      vec2 bend=vec2(-.254*wind,.121*gust)+push*.74*foot/max(r,.1);
      vec3 p=vec3(0.);
      #ifdef SALTGRASS
        vec2 axis=vec2(cos(form.x),sin(form.x));
        mat2 spin=mat2(axis.x,axis.y,-axis.y,axis.x);
        if(leaf.w<0.){
          base.xz+=axis*min(.102,root.w*.255);
          base.y+=form.y;
        }
        float s=position.x,t=position.y,edge=position.z;
        // Fold the four extra joints into their lower neighbours first.
        // At closeAt the two index strips describe exactly the same blade.
        if(fract(t*4.)>.25){
          float merge=smoothstep(1.45,${closeAt.toFixed(2)},d);
          edge=mix(edge,t<.25?.27:t<.5?.934:t<.75?1.:.63,merge);
          t-=.125*merge;
        }
        // Close each extra section onto its neighbour before changing
        // the index range. Even a slow walk over the crest stays smooth.
        if(t==.25||t==.75){
          float fold=smoothstep(4.5,${foldAt.toFixed(1)},d);
          edge=mix(edge,t<.5?.27:1.,fold);
          t-=.25*fold;
        }
        // The whole sheaf shares one instance. A blade's variation is
        // fixed in the field, never in screen space or in a moving tile.
        float seed=fract(leaf.x*base.x*1.419+leaf.y*base.z*2.341+grain.z*73.);
        float rise=root.w*leaf.z*(.821+.36*seed);
        float h=rise*fade*(1.+.176*smoothstep(5.,19.,d));
        vec2 ray=spin*leaf.xy;
        vec2 lean=form.zw+bend+ray*grain.w;
        // Bow each tip into the flow. A cross-section tilts with the leaf
        // so a sloping blade still has a gracefully tapering silhouette.
        float width=min(.14*rise,grain.z*(.42+.613*min(1.,3.*root.w)));
        vec2 sideAxis=spin*grain.xy;
        float turn=(seed-.5)*.79*t*t;
        vec2 wing=(sideAxis+turn*ray)*width*s*edge*fade*(1.+1.423*smoothstep(6.,25.,d));
        p.xz=h*t*((.352+.648*t)*lean+ray*.362*(2.-t))+wing;
        // A gentle raised shoulder and a hooked tip. Width, turn and
        // droop all belong to one seed and do not change when the eye moves.
        float curl=smoothstep(.32,.96,seed)*.178;
        p.xz+=h*t*t*(1.-t)*sideAxis*(.48*(seed-.5)+wind*.083);
        p.y=h*t*(1.58-.58*t-.078*abs(wind)-.39*push+curl*(.67-t*t*t))-dot(lean,wing)*t;
        page=vec2(s,t);
        // Paint adjoining sheaves in a single colour group. Patch edges
        // follow the rooted field while the tips turn in the travelling gust.
        float patchHue=sin(dot(base.xz,vec2(1.8,2.91))+1.54*sin(dot(base.xz,vec2(-2.19,1.02))));
        float honey=smoothstep(-.66,.47,patchHue+.31*(seed-.5));
        vec3 swatch=dye.rgb*mix(vec3(.566,.844,1.233),vec3(1.06,1.044,.861),honey);
        brush=swatch*mix(vec3(.08,.227,.313),vec3(1.241,1.119,.985),smoothstep(.134,.773,t));
        brush*=.852+.224*fract(seed*4.73)+.072*s+.193*smoothstep(.54,.97,gust)*t;
        // Where individual folds fall below a pixel, keep the colour of
        // the whole tuft. Its light still travels with the gust and cloud.
        fieldWash=swatch*vec3(.78,.793,.715)*(.98+.126*smoothstep(.47,.86,gust))*sky;
      #else
        mat2 spin=mat2(form.x,form.y,-form.y,form.x);
        float t=uv.y;
        vec3 q=mix(profile.xyz,position,detail);
        p.xz=(spin*q.xz+bend*t*t*form.w)*root.w*fade;
        p.y=q.y*form.z*fade*(1.-.057*t*abs(wind)-.23*push*t);
        vec3 n=vec3(0.,normal.y,0.);
        n.xz=spin*normal.xz;
        page=uv;
        petal=pigment;
        brush=color*mix(vec3(1.),dye.rgb,uv.x)*(.854+.255*abs(dot(n,sun)));
      #endif
      brush*=sky;
      p.y*=1.-.937*tread;
      vec4 worldPosition=modelMatrix*vec4(base+p,1.);
      vec4 mvPosition=viewMatrix*worldPosition;
      vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);
      #include <shadowmap_vertex>
      rootLight=worldPosition.xyz;
      gl_Position=projectionMatrix*mvPosition;
    }`,
    fragmentShader:`
    #include <common>
    #include <packing>
    uniform bool receiveShadow;
    ${penumbra}
    ${atmosphere}
${airlight}
    uniform vec3 sun;
    uniform float uClock;
    varying vec3 brush;
    #ifdef SALTGRASS
      varying vec3 fieldWash;
    #else
      varying vec3 petal;
    #endif
    varying vec2 page;
    varying vec3 rootLight;
    void main(){
      float sh=islandShadow();
      vec3 light=mix(vec3(.295,.478,.603),vec3(1.194,1.086,.914),sh);
      #ifdef SALTGRASS
        light=mix(vec3(.207,.433,.682),vec3(1.194,1.086,.914),mix(sh,smoothstep(.19,.79,sh),.54));
        // page.x runs from -1 to 1 across a blade. Its pixel footprint
        // grows at a grazing angle, even within a few steps of the eye.
        // Spread a thin vein while preserving the area under its highlight.
        float span=min(8.,fwidth(page.x));
        float fold=page.x+.195*sin(4.7*page.y);
        float radius=max(.125,.5*span);
        float crest=(.125/radius)*(1.-smoothstep(0.,radius,abs(fold)));
        float facet=1.+.162*smoothstep(-.065-radius,.045+radius,fold)+.141*crest;
        float stroke=1.-smoothstep(.03,.25,span);
        float line=abs(page.x-.528+.061*page.y);
        float rim=1.-smoothstep(.017,.047+span,line);
        facet+=stroke*(.112*rim-.078*smoothstep(.74,.98,abs(page.x)))*smoothstep(.04,.48,page.y);
        float thin=.944*span*span/(.727+span*span);
        vec3 c=mix(brush*facet,fieldWash,thin)*light;
      #else
        // Petals transmit light, especially in the shade of the village arch.
        vec3 c=brush*light+brush*vec3(.334,.157,.196)*page.x*(1.-sh);
        // Pigment follows the growth of a single petal or frond. Once a
        // pair of veins fits in one pixel, keep the broad wash underneath.
        float k=2.*petal.x-1.,v=petal.y;
        float span=max(fwidth(k),fwidth(v)*1.7);
        float nearMark=1.-smoothstep(.055,.42,span);
        float rim=smoothstep(.765,.992,abs(k));
        if(petal.z<-.5){
          float rib=1.-smoothstep(.012,.058+span,abs(k));
          float arc=5.*v-.54*abs(k)-.17*k*k;
          float ribs=1.-smoothstep(.025,.124+span,abs(fract(arc)-.5));
          float paint=nearMark*(.23*rib+.215*ribs*(1.-rim)*smoothstep(.11,.35,abs(k)));
          c+=c*vec3(1.,.84,.29)*(paint+.063*rim);
        }else if(petal.z>6.5){
          // A pearl under the folded hood keeps a low amber glow at dusk.
          float drop=1.-smoothstep(.22,.61,abs(v-.5));
          c+=drop*vec3(.26,.109,.021);
        }else if(petal.z>.5){
          float edge=smoothstep(.812,.994,v);
          float keel=1.-smoothstep(.016,.076+span,abs(k));
          float side=abs(k)-(.32+.127*v-.116*v*v);
          float lines=1.-smoothstep(.013,.068+span,abs(side));
          float arch=smoothstep(.01,.24,v)*(1.-smoothstep(.47,.91,v));

          // Pale rims over a honey-coloured throat, with a darker line
          // along each secondary vein. Preserve the deep poppy centre.
          c*=1.-nearMark*arch*(.226*lines+.104*rim);
          c+=vec3(.194,.151,.088)*light*(nearMark*keel*arch+.38*rim+.25*edge);
          if(petal.z>2.5&&petal.z<3.5){
            // Keep the small stars creamy. Their white tips retain a
            // readable scallop even where a petal is only a pixel across.
            c*=mix(vec3(1.),vec3(.747,.726,.701),smoothstep(.046,.28,span));
          }else if(petal.z<2.5){
            float flame=1.-smoothstep(.066,.135+span,abs(k)*(v+.132));
            float throat=flame*(1.-smoothstep(.22,.57-.175*abs(k),v));
            c=mix(c,vec3(1.23,.51,.084)*light,throat*.71);
            float eye=length(vec2((abs(k)-.544)*.89,(v-.313)*1.25));
            c*=1.-.472*nearMark*(1.-smoothstep(.04,.101+span,eye));
            c*=mix(vec3(.711,.636,.791),vec3(.989,.95,1.067),smoothstep(.06,.81,v));
            c+=light*vec3(.29,.223,.116)*arch*keel*nearMark;
          }
        }
      #endif
      c=mix(c,c*mix(vec3(.522,.319,.44),vec3(1.12,.625,.397),sh),sunsetAmount());
      c=mix(c,c*mix(vec3(.053,.119,.24),vec3(.17,.343,.59),sh)+vec3(.004,.013,.033),nightAmount());
      #ifndef SALTGRASS
        // A warm guide on the verge even after the sun leaves the trail.
        if(petal.z>6.5)c+=vec3(.738,.318,.047)*nightAmount()*(.86+.08*sin(uClock*1.53));
      #endif
      c=cloudWash(c,rootLight,sun,uClock,.33+.67*sh);
      c=islandAir(c,rootLight,sun);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
  m.onBeforeRender=()=>{step.set(GUARD.x,GUARD.z)}
  return m
}

// Root motion belongs to the shader. Only change the draw list when the
// eye leaves its safety margin. This avoids packing the whole meadow
// every time a blade moves or the camera bobs a few millimetres.
const limits=[54,37,19,15,12,10,8,6],stride=.13
type Fans={close:number[],near:number[],far:number[]}
class Meadow extends T.Group{
  gather:((eye:T.Vector3,frame:T.Frustum)=>void)[]=[]
  private eye=V(1e5)
  private heading=new T.Quaternion()
  private lens=new T.Matrix4()
  private transform=new T.Matrix4()
  private frame=new T.Frustum()
  constructor(private camera:T.PerspectiveCamera){super()}
  // Run before Three uploads instance attributes, including on the first
  // frame after a teleport. Reflection renders already hide this group.
  updateMatrixWorld(force?:boolean){
    const c=this.camera
    if(this.visible&&(this.eye.distanceToSquared(c.position)>=stride*stride||
        abs(this.heading.dot(c.quaternion))<.99996||!this.lens.equals(c.projectionMatrix))){
      this.eye.copy(c.position)
      this.heading.copy(c.quaternion)
      this.lens.copy(c.projectionMatrix)
      this.frame.setFromProjectionMatrix(this.transform.multiplyMatrices(this.lens,c.matrixWorldInverse))
      for(const draw of this.gather)draw(this.eye,this.frame)
    }
    super.updateMatrixWorld(force)
  }
}
type Block={
  mesh:T.Mesh<T.InstancedBufferGeometry>,stream:T.InstancedInterleavedBuffer
  ids:Uint32Array,from:number,to:number
}
class Planting {
  private patches=new Map<number,number[]>()
  constructor(private size:number){}
  // A root and its scale, a sheaf's second root and lean (or a plant's
  // rotation, height and flex), then its pigment and maximum draw range.
  add(x:number,y:number,z:number,s:number,a:number,b:number,c:number,d:number,
      hue:T.Color,layer:number,falloff:number){
    // Cull after the seeded planting pass so moving a deck won't shift
    // the next patch. Leave room for the flower heads to sway too.
    if(rearPorchMargin(x-EXPANSE,z)<.42)return
    // Sorrel can sprout through the last few tea steps. Keep the
    // 1.76 m tread clear while retaining the plants beyond its ropes.
    const run=x-EXPANSE-teaDeck.x-teaDeck.halfX
    if(run>0&&run<1.54&&abs(z-teaDeck.z-.79+.21*run)<.88)return
    // Give the grass room to bend without reaching through the first
    // boards of the bell gallery or the coping of either flight.
    const u=x-EXPANSE
    if(u>18.6&&u<23.4&&z< -37&&z> -44.42){
      const dx=u-bellSill.x
      if(dx> -1.6&&dx<.4&&abs(z-bellSill.z+.47*dx)<bellSill.half+.28)return
      const {left,right}=bookSection(z)
      if(u>=left-.28&&u<=right+.28)return
    }
    // Wind moves over short turf inside the wolf's run. Cull taller
    // flowers after planting so adjusting this margin preserves the seed.
    if(abs(x-wolfSite.x)<6&&abs(z-wolfSite.z)<6&&isHavenCoast()){
      const edge=wolfMargin(x,z)
      if(edge< -1.38+.17*sin(z*7+x)||layer!==0&&edge<1.5)return
      if(layer===0&&edge<1.45){
        s=min(s,.064+.027*sin(8*x-3*z)+.32*smooth(-.26,1.45,edge))
      }
    }
    const key=floor(x/this.size)*100+floor(z/this.size)
    let roots=this.patches.get(key)
    if(!roots)this.patches.set(key,roots=[])
    roots.push(x,y,z,s,a,b,c,d,hue.r,hue.g,hue.b,limits[layer]*falloff)
  }
  grow(group:Meadow,name:string,geo:T.BufferGeometry,m:T.Material,blades?:Fans){
    let total=0
    const p=V()
    const patches=Array.from(this.patches.values(),roots=>{
      const data=new Float32Array(roots),first=total+1
      total+=data.length/12
      const box=new T.Box3()
      let limit=0
      for(let i=0;i<data.length;i+=12){
        box.expandByPoint(p.fromArray(data,i))
        limit=max(limit,data[i+11])
      }
      // Cover wind, people and the largest possible eye rotation between
      // gathers (under 1 m of sideways displacement at 54 m).
      return {data,first,limit:limit+stride,bounds:box.expandByScalar(blades?4.36:3.57)}
    })
    this.patches.clear()
    if(!total)return
    const capacity=min(total,blades?4096:512)
    let rise=0,span=0
    if(!blades){
      const pos=geo.getAttribute('position')
      for(let i=0;i<pos.count;i++){
        rise=max(rise,abs(pos.getY(i)))
        span=max(span,hypot(pos.getX(i),pos.getZ(i)))
      }
    }
    const queue=(start:number,count:number)=>({start,count,blocks:[] as Block[],used:0})
    const detail=geo.userData.detail||0
    const closeEnd=blades?.close[limits.length-1]??0
    const tiers=blades?
      [...blades.close.map(n=>queue(0,n)),...blades.near.map(n=>queue(closeEnd,n)),
        ...blades.far.map(n=>queue(closeEnd+blades.near[limits.length-1],n))]:
      [queue(0,geo.index!.count),queue(0,geo.userData.profile)]
    function block(start:number,count:number){
      const g=new T.InstancedBufferGeometry()
      g.setIndex(geo.index)
      g.setDrawRange(start,count)
      for(const attr in geo.attributes)g.setAttribute(attr,geo.getAttribute(attr))
      const stream=new T.InstancedInterleavedBuffer(new Float32Array(capacity*12),12)
      stream.setUsage(T.DynamicDrawUsage)
      for(const [index,attr] of ['root','form','dye'].entries())
        g.setAttribute(attr,new T.InterleavedBufferAttribute(stream,4,index*4))
      const mesh=new T.Mesh(g,m)
      mesh.name=name
      mesh.receiveShadow=true
      mesh.frustumCulled=false
      group.add(mesh)
      return {mesh,stream,ids:new Uint32Array(capacity),from:capacity,to:0}
    }
    group.gather.push((eye,frame)=>{
      for(const tier of tiers)tier.used=0
      const planes=frame.planes
      for(const patch of patches){
        if(!frame.intersectsBox(patch.bounds)||patch.bounds.distanceToPoint(eye)>patch.limit)continue
        const a=patch.data
        roots:for(let i=0;i<a.length;i+=12){
          const x=a[i]-eye.x,y=a[i+1]-eye.y,z=a[i+2]-eye.z
          const sq=x*x+y*y+z*z,reach=a[i+11]
          if(sq>(reach+stride)*(reach+stride))continue
          const d=sqrt(sq)-stride
          // Loose enough to hold a complete bend in a gust. Tall, leaning
          // blades include their second foot and the visitor's short wake.
          const h=a[i+3],lift=blades?h*.83:a[i+6]*rise*.5
          const bend=x*x+z*z<.96?.99:.24
          let radius=.165+.019*d
          if(blades){
            const lean=sqrt(a[i+6]*a[i+6]+a[i+7]*a[i+7])
            radius+=.11+h*1.86*(1.136+bend+lean)
          }else{
            const extent=h*(span+a[i+7]*bend)
            radius+=sqrt(extent*extent+lift*lift)
          }
          for(let k=0;k<6;k++){
            const plane=planes[k],n=plane.normal
            if(n.x*a[i]+n.y*(a[i+1]+lift)+n.z*a[i+2]+plane.constant < -radius)continue roots
          }
          let level=0
          if(blades){
            const range=d*limits[0]/reach
            while(level<limits.length-1&&limits[level+1]>=range)level++
            if(d>closeAt)level+=d>foldAt?2*limits.length:limits.length
          }else if(detail&&d>detail*reach/limits[1])level=1
          const tier=tiers[level],k=tier.used++,j=floor(k/capacity)
          const batch=tier.blocks[j]??=block(tier.start,tier.count)
          // A small turn frequently leaves a whole stream, or a long
          // prefix, untouched. Compare integer root IDs before copying.
          const slot=k-j*capacity,id=patch.first+i/12
          if(batch.ids[slot]===id)continue
          batch.ids[slot]=id
          batch.from=min(batch.from,slot)
          batch.to=slot+1
          const b=batch.stream.array,offset=slot*12
          for(let h=0;h<12;h++)b[offset+h]=a[i+h]
        }
      }
      for(const tier of tiers){
        let left=tier.used
        for(const batch of tier.blocks){
          const {mesh,stream,from,to}=batch
          mesh.visible=left>0
          if(!mesh.visible)continue
          const n=min(left,capacity)
          mesh.geometry.instanceCount=n
          if(to>from){
            stream.addUpdateRange(from*12,(to-from)*12)
            stream.needsUpdate=true
            batch.from=capacity
            batch.to=0
          }
          left-=n
        }
      }
    })
  }
}

// One clearance query can certify an entire square metre. Test the edge
// plants individually, skipping the interiors of the large stone spires.
function nursery(w:World){
  const cells=new Map<number,number>(),probes=new Map<number,boolean>()
  function occupied(i:number,j:number){
    for(let a=0;a<=2;a++)for(let b=0;b<=2;b++){
      const x=2*i+a,z=2*j+b,key=x*256+z
      let vacant=probes.get(key)
      if(vacant===undefined)probes.set(key,vacant=w.clear(x*.5,z*.5,0))
      if(vacant)return false
    }
    return true
  }
  return (x:number,z:number,r=.016)=>{
    if(!sunfoldClear(x,z,r,r===.016?bearPad:undefined))return false
    const i=floor(x),j=floor(z),key=i*128+j
    let state=cells.get(key)
    if(state===undefined){
      state=w.clear(i+.5,j+.5,.865)?1:i>=18&&occupied(i,j)?-1:0
      cells.set(key,state)
    }
    if(state)return state>0
    return x>18||r>.016?w.clear(x,z,r):!w.rock(x,z,.019)
  }
}

type Room=ReturnType<typeof nursery>
function blades(w:World,group:Meadow,small:boolean,soil:Surface,room:Room){
  const field=new Planting(6),rng=random(3404),place=random(162)
  const runners=new Planting(12),edge=random(10666)
  const cool=col(0x27754d),mid=col(0x74a742),gold=col(0xdada54),pale=col(0xffec84)
  const base=col(0),normal=V(),fringe=random(94989)
  // Two small fans share one GPU instance. Sample the second foot on
  // the actual triangle as well, even on a steep face of the ridge.
  function sheaf(x:number,y:number,z:number,h:number,a:number,dx:number,dz:number,range:number){
    const r=min(.102,h*.255)
    const delta=soil(x+r*cos(a),z+r*sin(a))-y
    field.add(x,y-.014,z,h,a,delta,dx,dz,base,0,range)
  }
  // Jitter the roots of the sheaves, separate the leaves along the spiral.
  // Warm ridges, cool gullies and the slant all run across patch boundaries.
  const step=small?.257:.213
  // Finish the original planting first so the western fields keep their
  // jitter and the upper terrace cannot move the grass at the wake pool.
  const east=58+EXPANSE
  const southernRow=-39+Math.ceil(73/step)*step
  // Work back from the edge of both existing fields. Complete their seed
  // sequence first, then fill the new north bank up to the painted seam.
  const northLine=-39-Math.floor(22/step)*step
  const westLine=65-Math.floor(56/step)*step
  const fields=[[-34,east,-39,34],[65,119,-63,-39],[east,119,-39,-5],
    [21,65,southernRow,46],[westLine,65-.001,northLine,-39.001]]
  if(isHavenCoast()){
    // Continue each row from the last jittered cell. Only the island
    // has this headland. In the survey the upper road crosses the seam.
    fields.push([65+Math.ceil(54/step)*step,wolfSite.x+14,-57,-39],
      [east+Math.ceil((119-east)/step)*step,wolfSite.x+14,-39,-23])
  }
  for(const [left,right,low,high] of fields)
  for(let x0=left;x0<right;x0+=step)for(let z0=low;z0<high;z0+=step){
    const x=x0+step*place(),z=z0+step*place(),y=soil(x,z,normal)
    if(y<.22)continue
    const h=stand(x,z,y)
    if(h<.036||!room(x,z))continue
    const patch=-noise(.44*x,.44*z)-.43*noise(1.47*x,1.47*z)+.23*noise(3.6*x,3.6*z)
    const key=.487+.43*patch+.178*(rng()-.5)
    base.copy(mid).lerp(cool,smooth(.487,.043,key)).lerp(gold,smooth(.415,.913,key))
      .lerp(pale,.19*rng()**6)
    const slopeX=clamp(normal.x/normal.y,-1,1),slopeZ=clamp(normal.z/normal.y,-1,1)
    const verge=h<.257&&w.path(x,z)<1.06 ? smooth(.257,.041,h)*(.913+.57*noise(2.7*x,2.7*z)):0
    const ex=verge?clamp((w.path(x-.173,z)-w.path(x+.173,z))*2.89,-1,1):0
    const ez=verge?clamp((w.path(x,z-.173)-w.path(x,z+.173))*2.89,-1,1):0
    const wave=.503*(1-clamp(verge))+.252*noise(.79*x,.72*z)+.561*slopeX+1.308*verge*ex
    const cross=.346*noise(.69*x,.94*z)+.561*slopeZ+1.308*verge*ez
    // Fingers of shorter growth follow gaps in the trail edge. The bent
    // tips hang into the light without sending roots across the walking line.
    if(verge>.039&&fringe()>.273&&clearance(x,z)>.395){
      const d=.073+.164*fringe(),u=x+ex*d,v=z+ez*d
      if(w.path(u,v)>.356&&room(u,v))sheaf(u,soil(u,v),v,.037+.082*fringe(),TAU*fringe(),
        ex*(.42+fringe()),ez*(.42+fringe()),.171+.089*fringe())
    }
    if(verge>.062&&noise(2.48*x,2.48*z)+.41*edge()>.19&&clearance(x,z)>.361){
      const extent=.09+.071*edge()
      const u=x+extent*ex,v=z+extent*ez
      if(w.path(u,v)>.361&&sunfoldClear(u,v,.016)&&(z>=-23||x>71||room(u,v))){
        const angle=Math.atan2(ez,ex)+1.04*(edge()-.5)
        runners.add(u,soil(u,v)-.012,v,.547+.66*edge(),cos(angle),sin(angle),
          .471+.749*edge(),.093,base,5,.8+.192*edge())
        sheaf(u,soil(u,v),v,.05+.061*edge(),angle,.41*ex+.675*cos(angle),.41*ez+.675*sin(angle),.18+.1*edge())
      }
    }
    const theta=TAU*rng()
    const full=1+.59*verge+.146*min(1,slopeX*slopeX+slopeZ*slopeZ)
    sheaf(x,y,z,h*full,theta,wave,cross,.78+.219*rng())
  }
  const g=new T.BufferGeometry(),close:number[]=[],near:number[]=[],far:number[]=[]
  const fine:number[]=[],indices:number[]=[],coarse:number[]=[]
  const pos:number[]=[],leaf:number[]=[],grain:number[]=[]
  // Width is carried separately from the cross-section coordinate so the
  // root can narrow without stretching the sunlit fold on the upper half.
  for(let j=0;j<limits.length;j++){
    if(!small||j!==3&&j!==6){
      const a=2.399*j,b=a+PI*.5+.443*cos(j*4.6),p=pos.length/3
      const rise=(j>4?.797:1.146)+.153*sin(3.12+j*4.187)
      const width=(.023+.007*cos(j*5.23))*(small?1.291:1)
      const lean=.259+.284*sin(2.871*j)
      for(const [k,w] of [.27,.69,.934,1.025,1,.854,.63,.371].entries())
        pos.push(-1,k/8,w,1,k/8,w)
      pos.push(0,1,0)
      for(let k=0;k<17;k++){
        leaf.push(cos(a),sin(a),rise,(j%2?-1:1)*limits[j]/limits[0])
        grain.push(cos(b),sin(b),width,lean)
      }
      for(const [list,step] of [[fine,2],[indices,4],[coarse,8]] as const)
        for(let k=p;k<p+16;k+=step){
          list.push(k,k+1,k+step)
          if(k+step<p+16)list.push(k+step,k+1,k+step+1)
        }
    }
    close.push(fine.length)
    near.push(indices.length)
    far.push(coarse.length)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('leaf',new T.Float32BufferAttribute(leaf,4))
  g.setAttribute('grain',new T.Float32BufferAttribute(grain,4))
  g.setIndex(fine.concat(indices,coarse))
  field.grow(group,'Saltgrass',g,paint(true),{close,near,far})
  return runners
}

type Curve=(t:number)=>T.Vector3
// The regular UVs drive dye and flex. A second set records each sheet's
// own coordinates before bending, so painted veins stay glued to the form.
class Plant extends Draw {
  strokes:number[]=[]
  mark(s:number,t:number,kind:number,strength=0):[number,number]{
    const i=this.count*3
    this.strokes[i]=s
    this.strokes[i+1]=t
    this.strokes[i+2]=kind
    return [strength,t]
  }
}
function stalk(d:Plant,curve:Curve,r:number,n:number,c=0x447d3e){
  for(let i=0;i<2;i++){
    const side=i?V(0,0,1):V(1,0,0)
    d.sheet(1,n,(u,v)=>curve(v).addScaledVector(side,(u*2-1)*r*(1-.45*v)),
      (u,v)=>tint(c,.643+.511*v+.27*u))
  }
}

// A leaf with a pale centre rib and one curled, darker edge.
function leaf(d:Plant,p:T.Vector3,a:number,r:number,h:number,bow:number,width:number,tip:number,n=4){
  const x=cos(a),z=sin(a)
  d.sheet(4,n+3,(u,v)=>{
    const w=width*sin(v*PI)**.712,side=u*2-1,k=side*w
    const f=r*v*(.53+.47*v)
    const roll=w*(.372-.285*abs(side)+side*.264*sin(a+3.75*v)+.057*sin(7*v+a))
    const curve=k+.312*w*sin(3.13*v+a)
    return p.clone().add(V(x*f-z*curve,h*v+bow*sin(v*PI)+roll,z*f+x*curve))
  },(u,v)=>col(0x155449).lerp(col(tip),v**.78).multiplyScalar(.728+.237*u+(u===.5?.31:0)),
    (u,v)=>d.mark(u,v,-1))
}

// Mark the corolla for per-plant colour, independently of the foliage and
// pollen. The whole blossom follows the tip as the stem is bowed.
type Crown=[tip:T.Vector3,normal:T.Vector3,radius:number,detail:number]
function specimen(d:Plant,h:number,first=d.count,last=d.count,stained=false,crown?:Crown){
  for(let k=0;k<d.count;k++){
    d.uv[k*2]=k>=first&&k<last?(stained?d.uv[k*2]:1):0
    d.uv[k*2+1]=clamp(d.pos[k*3+1]/h)
  }
  const pivot:number[]=[]
  const live=d.count
  let coarse=0,range=0
  if(crown){
    // A stem and a fluted cup keep the distant drifts legible without
    // drawing individual stamens, ribs and fluted petals over the valley.
    const [tip,n,r,detail]=crown
    const u=V(0,0,1).cross(n).normalize(),v=n.clone().cross(u)
    const count=d.indices.length
    for(const side of [V(.009,0,0),V(0,0,.009)]){
      const a=d.add(side.clone().negate(),0x286042)
      d.add(side,0x498141)
      d.add(tip.clone().add(side),0x8ebb47,0,1)
      d.add(tip.clone().sub(side),0x467b36,0,1)
      d.quad(a,a+1,a+2,a+3)
    }
    const hub=d.add(tip,0xe19147,.529,1)
    for(let j=0;j<12;j++){
      const a=j*TAU/12,w=r*(j%2?.676:1)
      const p=tip.clone().addScaledVector(u,w*cos(a)).addScaledVector(v,w*sin(a))
        .addScaledVector(n,((j%2?.253:.57)+.096*sin(1.713*j))*r)
      d.add(p,tint(0xfff9f0,(j%2?.792:1.16)+.086*sin(a)),.946,1)
      d.indices.push(hub,hub+j+1,hub+(j+1)%12+1)
    }
    const faces=d.indices.splice(count)
    d.indices.unshift(...faces)
    coarse=faces.length
    range=detail
    for(let i=0;i<d.count;i++){
      const t=d.uv[i*2+1]
      pivot.push(tip.x*t*t,h*t,tip.z*t*t,(i<live?1:-1)*detail/limits[1])
    }
  }
  const g=d.geometry()
  const ink=new Float32Array(d.count*3)
  d.strokes.forEach((q,i)=>ink[i]=q)
  g.setAttribute('pigment',new T.Float32BufferAttribute(ink,3))
  g.setAttribute('profile',new T.Float32BufferAttribute(crown?pivot:new Float32Array(live*4),4))
  g.userData.detail=range
  g.userData.profile=coarse
  return g
}
function blossom(lily:boolean,iris=false){
  const d=new Plant(),r=iris?.157:lily?.237:.078,h=iris?.744:lily?.641:.526
  const axis=(v:number)=>V(.119*v*v-.034*sin(PI*v),h*v,.038*sin(PI*v))
  stalk(d,axis,lily?.019:.007,4)
  if(lily){
    for(let i=0;i<8;i++){
      const t=i/8,a=i*2.4
      if(iris)leaf(d,V(),a,.097+.24*t,.697-.45*t,.087,.046,0x88be6c,5)
      else leaf(d,axis(.037+.29*(1-t)),a,.202+.169*t,.382-.399*t,.129+.076*t,.081+.061*t,
        i%3?0x7eae3c:0xb4cd55,5)
    }
  }else{
    leaf(d,axis(.38),.22,.188,.071,.083,.044,0x96c849,3)
    leaf(d,axis(.53),3.49,.146,.062,.049,.037,0x7caf42,3)
  }
  const center=axis(1),start=d.count
  const n=V(.203,lily?.89:.691,lily?.417:.502).normalize()
  const u=V(0,0,1).cross(n).normalize(),v=n.clone().cross(u)
  const count=lily?6:5
  for(let i=0;i<count;i++){
    const a=i*TAU/count+.234
    const f=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
    const side=v.clone().multiplyScalar(cos(a)).addScaledVector(u,-sin(a))
    const tall=iris&&i%2===0,inner=i%2===1
    const length=r*(1+.083*sin(7*a))*(tall?.59:1)
    // A rolled shoulder before the lip, then a rounded flounce. End
    // each petal in one point on a curve with a horizontal tangent.
    d.sheet(lily?6:4,lily?11:7,(s,t)=>{
      const k=2*s-1,w=sin(PI*t)**(lily?.823:.918)
      const along=.5-.5*cos(PI*t)
      const spread=iris?(tall?.411:.57):lily?.475:.309
      const scale=iris&&!tall?.54+.861*along:.81+.43*along
      const wave=sin(10*k+6*t+2.41*i)
      const span=w*spread*scale*(1+(lily?.067:.024)*wave)
      const lift=iris?(tall?1.114:.252):lily?(inner?.912:.652):.201
      const drop=iris?(tall?0:.495):lily?.302:0
      const rise=(lift+.087*sin(i*5.7))*along+(lily?.392:.102)*sin(along*PI)-drop*along**4
      const crease=w*(.124*k*k+.087*k*sin(4*t+a)+(lily?.054:.013)*wave*along)
      const curl=(lily?.116:.048)*sin(4*t+a)*w+.097*cos(a*3.819)*along
      const reach=along+(lily?.086:.021)*sin(PI*along)-.049*k*k*w*along
      return center.clone().addScaledVector(f,length*reach)
        .addScaledVector(side,r*(span*k+curl)).addScaledVector(n,r*(rise+crease))
    },(s,t)=>{
      const shade=col(iris?0xa780ca:lily?0xff7c43:0xf8a843).lerp(col(0xfff9ef),smooth(.08,.63,t))
      const rib=s===.5?(lily?1.29:1.145):1
      return shade.multiplyScalar(rib*(.753+.259*t+.171*s+.096*sin(8*t+3*i)))
    },(s,t)=>{
      const edge=2*abs(s-.5)
      const strain=smooth(.034,.39,t)
      const border=lily?.315*edge**4+.112*Number(s===.5):.013*edge
      return d.mark(s,t,iris?2:lily?1:3,clamp((.578+.422*strain)*(1-border)-.074*t**7))
    })
  }
  const end=d.count
  if(lily){
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      const fil=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
      const tip=(t:number)=>center.clone().addScaledVector(n,r*t*((iris?.371:.823)+.117*sin(2*a)))
        .addScaledVector(fil,r*t*(.13+.069*t))
      stalk(d,tip,.0043,2,0xffdc52)
      d.egg(tip(1),[.052*r,.093*r,.053*r],(_s,t)=>col(0xe26924).lerp(col(0xffda45),t),5,3)
    }
    d.egg(center,[.148*r,.094*r,.148*r],0x8bac42,7,3)
  }else{
    d.egg(center.clone().addScaledVector(n,.108*r),[.209*r,.155*r,.217*r],
      (_s,t)=>col(0xec671f).lerp(col(0xffde49),t),6,3)
  }
  return specimen(d,h,start,end,true,[center,n,.92*r,lily?11.9:7.9])
}

// Four folds of thin, crinkled tissue around a ring of pollen. Opening
// each cup at a slight angle leaves a readable face from the walking path.
function poppy(){
  const d=new Plant(),h=.661,r=.149
  const stem=(v:number)=>V(.134*v**3-.041*sin(PI*v),h*v,.033*sin(TAU*v))
  stalk(d,stem,.009,5,0x6d9743)
  for(let i=0;i<4;i++){
    const t=i*.124
    leaf(d,stem(t+.081),2.38*i,.236-.263*t,.123,.044,.031,0x8abc52,3)
  }
  const center=stem(1),n=V(.248,.768,.567).normalize()
  const u=V(0,0,1).cross(n).normalize(),v=n.clone().cross(u),start=d.count
  for(let i=0;i<4;i++){
    const a=i*.5*PI+.13*cos(i*4.144),size=i%2?.961:1
    d.sheet(12,7,(s,t)=>{
      const k=2*s-1,b=a+k*(.811+.179*t)
      const span=r*size*(.082+.939*t-.193*k*k*t+.061*cos(k*9+i)*t**3)
      const rise=r*(.432*t+.176*t**3+.154*k*k*t+.109*sin(9*k+1.63*i)*t*t+.096*k*t)
      return center.clone().addScaledVector(u,span*cos(b)).addScaledVector(v,span*sin(b)).addScaledVector(n,rise)
    },(s,t)=>col(0x602845).lerp(col(0xffede4),smooth(.052,.62,t)).multiplyScalar(.882+.131*t+.12*sin(13*s+i)),
      (s,t)=>d.mark(s,t,4,.97-.196*t**5-.138*abs(2*s-1)**4))
  }
  const end=d.count
  d.sheet(22,2,(s,t)=>{
    const a=s*TAU,rad=.016+t*(.028+.005*cos(a*11)+.004*sin(a*3))
    return center.clone().addScaledVector(u,rad*cos(a)).addScaledVector(v,rad*sin(a))
      .addScaledVector(n,.037+t*(.007+.006*cos(a*11)+.003*sin(a*4)))
  },(s,t)=>col(0x682737).lerp(col(0xffc942),t**2).multiplyScalar(.969+.34*sin(s*TAU*7)))
  d.egg(center.clone().addScaledVector(n,.042),[.026,.021,.023],
    (_s,t)=>col(0x441637).lerp(col(0xb24131),t),7,3)
  return specimen(d,h,start,end,true,[center,n,.926*r,10.6])
}

// The loose, feathery panicles catch the wind above the verge. The other
// tall stems carry paired, fluted flowers in a narrowing spiral.
function spire(oats:boolean){
  const d=new Plant(),h=oats?.811:.949
  const spine=(v:number)=>V((oats?.407:.164)*v**2,h*(oats?v*(1.51-.51*v):v),.057*sin(PI*v))
  stalk(d,spine,oats?.0054:.012,5,oats?0xb4b650:0x528848)
  const n=oats?17:9
  for(let i=0;i<(oats?2:6);i++){
    const t=i*.063+.129
    leaf(d,spine(t),i*2.4,.241-.045*t,.196-.073*t,.06,oats?.017:.054,
      oats?0xbac342:0x71ae58,3)
  }
  const start=d.count
  for(let i=0;i<n;i++){
    const a=2.399*i,k=i/n,t=.597+.4*k,scale=1.16-.527*k
    const p=spine(t),x=cos(a),z=sin(a)
    if(oats){
      const wing=V(-.681*x,.736*x,z)
      const across=V(-.681*z,.736*z,-x)
      const tail=spine(t+.134*scale).addScaledVector(wing,.019+.029*sin(PI*k))
      d.sheet(2,5,(u,v)=>{
        const w=.0178*scale*(2*u-1)*sin(PI*v)**.72
        return p.clone().lerp(tail,v).addScaledVector(across,w)
          .addScaledVector(wing,(u===.5?.0145:.01)*sin(v*PI)+.332*w)
      },(u,v)=>col(0xb28245).lerp(col(0xf8e68e),min(1,.096+.684*v+.29*u+.089*k)),
        (u,v)=>d.mark(u,v,5))
    }else{
      // A bowed hood with a pale, scalloped lip around the darker throat.
      const middle=(v:number)=>p.clone().add(V(.102*x*v,.056*v-.059*v**3,.102*z*v).multiplyScalar(scale))
      d.sheet(12,4,(u,v)=>{
        const b=TAU*u,r=scale*(.043*sqrt(v)+.013*v**4)
        const lip=.014*scale*v**4*sin(4*b+.72)
        return middle(v).add(V(lip*x-r*z*cos(b),r*sin(b),lip*z+r*x*cos(b)))
      },(u,v)=>col(0x854d86).lerp(col(0xffebd9),v).multiplyScalar(.839+.14*sin(u*TAU)+.257*k),
        (u,v)=>d.mark(u,v,6,1-v**6*(.597+.255*cos(4*TAU*u))))
    }
  }
  const end=d.count
  if(!oats)for(let i=0;i<n;i++){
    const a=2.399*i,k=i/n,scale=1.16-.527*k,p=spine(.597+.4*k)
    const point=(t:number)=>p.clone().add(V(.076*cos(a),.014,.076*sin(a)).multiplyScalar(t*scale))
    stalk(d,point,.003,1,0xffbc4c)
    d.egg(point(1),[.007,.011,.007],(_u,v)=>col(0xe3741e).lerp(col(0xffdf46),v),5,3)
  }
  return specimen(d,h,start,end,!oats)
}

function bracken(){
  const d=new Plant()
  for(let i=0;i<6;i++){
    const a=i*2.4,x=cos(a),z=sin(a),b=i/6
    const mid=(t:number)=>{
      const r=(.29+.24*b)*t*t
      return V(x*r,(.686-.516*b)*t+.316*sin(t*PI),z*r)
    }
    const side=V(-z,0,x)
    stalk(d,mid,.008,7,0x9cb942)
    for(let j=0;j<13;j++){
      const t=.253+j*.055,s=j%2===0?-1:1
      const q=.145*sin((t-.095)*PI)**.78
      const p=mid(t),tip=mid(min(1,t+.197)).addScaledVector(side,q*s)
      d.sheet(2,4,(u,v)=>{
        const w=(2*u-1)*q*.24*sin(v*PI)
        return p.clone().lerp(tip,v).add(V(w*x,(u===.5?.027:.02)*sin(PI*v)+.49*w,w*z))
      },(u,v)=>col(0x155344).lerp(col(i%3?0x78b444:0xb1cd53),.23+.46*v+.22*t)
        .multiplyScalar(.839+.272*u),(u,v)=>d.mark(u,v,-1))
    }
  }
  return specimen(d,.69)
}

// These young fronds curl back around a luminous seed. The outer leaf
// sheath opens in two wings. Read the little spiral from across the trail.
function crozier(){
  const d=new Plant(),h=.838
  const stem=(t:number)=>V(.084*t-.063*sin(TAU*t),h*t,.074*sin(PI*t))
  stalk(d,stem,.012,11,0x518443)
  for(let i=0;i<5;i++){
    const t=.033+.137*i
    leaf(d,stem(t),2.38*i,.279-.182*t,.196-.083*t,.091,.069-.041*t,i%2?0x94b147:0x6bb172)
  }
  const p=stem(1)
  const coil=(t:number)=>{
    const a=2.27*PI*t,r=.136-.11*t
    return p.clone().add(V(.136-r*cos(a),r*sin(a),-.068*t))
  }
  d.stroke(Array.from({length:22},(_,i)=>coil(i/21)),t=>.014-.006*t,
    (u,v)=>col(0x799343).lerp(col(0xdcb846),v).multiplyScalar(.926+.197*cos(TAU*u)),7,32)
  for(let j=0;j<5;j++){
    const t=.049+.055*j,a=t*TAU
    leaf(d,coil(t),PI+.42*j,.142-.197*t,.092+.063*sin(a),.031,.032,j%2?0xed9943:0xffc657)
  }
  const seed=coil(1),start=d.count
  for(let i=0;i<3;i++){
    const a=i*TAU/3
    d.sheet(5,6,(u,v)=>{
      const r=.048*sin(PI*.69*v),k=a+2.59*(u-.5)
      return seed.clone().add(V(r*cos(k),.026-.061*v+.024*abs(2*u-1)*v*v,r*sin(k)))
    },(u,v)=>col(0x973626).lerp(col(0xffad38),v),(u,v)=>d.mark(u,v,1,.57))
  }
  const end=d.count
  d.sheet(10,7,(u,v)=>{
    const a=TAU*u,r=.034*sin(PI*v)*(.74+.53*v)
    return seed.clone().add(V(cos(a)*r,.012-.086*v,sin(a)*r))
  },(u,v)=>col(0xffbe39).lerp(col(0xfff9b9),smooth(.074,.79,v)),(u,v)=>d.mark(u,v,7))
  return specimen(d,h,start,end,true)
}

// Small flowers drift in streaks of one colour. The taller flowers grow
// against the sheltered side of those seams, with oats on the open slopes.
function flowers(group:Meadow,small:boolean,soil:Surface,runners:Planting,room:Room){
  const star=new Planting(10),lily=new Planting(12),iris=new Planting(12)
  const fern=new Planting(12),spike=new Planting(12),oat=new Planting(12),cup=new Planting(9)
  const seeds=random(78597)
  let rng=random(11413)
  const ivory=0xfffdfa,rose=0xff735e,honey=0xffc441,peach=0xff9879
  const violet=0xa192ff,azure=0x7edbff
  const bells=[[-1.96,11],[3.45,11],[8.4,9.4],[14.7,-8],[-9.17,16.1],[-1.83,18.7]]
  function drift(bed:Planting,x:number,z:number,n:number,span:number,tone:number,scale=1,turn=0){
    const open=bed===star||bed===oat
    const near=abs(x)<5&&z>8&&z<14
    const c=cos(turn),s=sin(turn),start=rng()*TAU
    for(let j=0;j<n;j++){
      const a=j*2.399+start,r=span*sqrt((j+rng())/n)
      const dx=cos(a)*r,dz=sin(a)*r*(.47+.313*rng())
      const u=x+dx*c-dz*s,v=z+dx*s+dz*c
      const y=soil(u,v),h=stand(u,v,y)
      if(h<(open?.098:.169)||!room(u,v,open?.043:.154))continue
      if(!open&&bells.some(([bx,bz])=>hypot(u-bx,v-bz)<.803))continue
      const trim=bed===lily&&x>18+EXPANSE&&x<23+EXPANSE?.83:1
      const k=scale*trim*(.719+.512*rng()),size=k*(.732+.267*smooth(.09,.34,h))
      const tall=bed===star?(h+.118+.163*rng())/.526:k*(.813+.139*rng()+h*.444)
      const angle=bed===oat?.82*(rng()-.5):near?.44+1.9*(rng()-.5):TAU*rng()
      const hue=tint(tone,.827+.27*rng()).lerp(col(0xfff8bc),.211*rng()**3)
      // Keep the cape's original seed order. Broad flowers now carry
      // their cheap, fluted profile out to the second range.
      const pick=bed===fern?3:bed===lily?1:2+floor(2*rng())
      const band=bed===oat||bed===spike||bed===fern?pick:1
      // A grain-laden stem responds less to the quick gusts than a flower.
      bed.add(u,y-.022,v,size,cos(angle),sin(angle),tall,bed===fern?.176:bed===oat?.307:.416,hue,band,.807+.192*rng())
    }
  }
  const east=(x:number)=>x<18?x:x+EXPANSE
  function plant(x:number,z:number,seeds:()=>number){
    if(stand(x,z,soil(x,z))<.193||abs(x)<4&&z>9&&z<13)return
    const lean=.58*noise(x*.47,z*.49)+.26*sin(z)
    const rich=noise(.279*x,.25*z)+.46*noise(.67*x,.61*z)
    const k=seeds(),scale=.757+.466*seeds()
    if(k<.515){
      const hue=rich>.28?rose:rich<-.23?ivory:seeds()<.59?honey:peach
      drift(star,x,z,4+floor(seeds()*12),.65+.519*seeds(),hue,scale,lean)
    }else if(k<.716){
      drift(oat,x,z,3+floor(8*seeds()),.729,ivory,scale,lean)
    }else if(k<.81){
      drift(fern,x,z,3,1.1,ivory,scale,lean)
    }else if(k<.907){
      drift(spike,x,z,4,.86,rich<0?violet:rose,scale,lean)
    }else if(rich<0){
      drift(iris,x,z,5,1.233,seeds()<.433?azure:violet,scale,lean)
    }else drift(lily,x,z,4,1.13,seeds()>.47?rose:peach,scale,lean)
  }
  function survey(gaps:number[],patchSeed:number,petalSeed:number,sow:(draw:()=>number)=>void){
    const patch=coveStream(patchSeed),petals=coveStream(petalSeed)
    for(let i=0;i<gaps.length;i+=2){
      rng=petals(gaps[i+1])
      sow(patch(gaps[i]))
    }
  }
  survey(small?sparseFlowers:flowerGaps,78597,11413,draw=>plant(-33+91*draw(),-22+48*draw(),draw))
  rng=random(11413)
  for(let i=0;i<(small?765:1070);i++){
    const x=east(-33+91*seeds()),z=-22+48*seeds()
    if(x>=18)plant(x,z,seeds)
  }
  // Resume the old planting sequence at each authored bank. Otherwise
  // changing one yard in Haven would move the lilies at the waking pool.
  // The two densities keep their original arrangements.
  rng=random(small?521226199:1170313964)
  // The trail to the cape. Keep a low opening around the blue bells.
  for(const [x,z,n,c] of [
    [-.71,11.34,9,peach],[-.48,10.4,11,ivory],[-1.26,11.36,9,ivory],
    [.011,11.917,6,honey],[1.906,11.789,10,ivory],[2.604,11.366,8,rose],
    [2.23,10.21,9,ivory],[-2.336,10.71,8,rose],[3.846,10.16,12,honey],
    [5.36,9.675,17,ivory],[-2.61,11.86,9,ivory],[2.46,12.35,7,rose],
    [-.54,12.313,7,rose],[3.98,9.297,10,peach],[-3.623,11.364,8,rose],
    [-17.23,16.33,14,ivory],[-15.41,17.75,13,rose],[-13.5,14.12,17,peach],
    [-9.87,13.21,13,ivory],[-20.13,20.61,9,honey],[-26.5,19.55,13,ivory],
    [16.26,2.36,14,ivory],[19.41,.906,16,peach],[20.58,2.76,13,ivory],
    [22.08,-.848,11,ivory],[27.76,-1.2,11,rose],[31.17,4.67,14,peach]
  ])drift(star,east(x),z,n,.543,c,c===ivory?.897:1.093)
  rng=random(small?3904462992:3190301147)
  drift(oat,-1.397,10.137,7,.532,ivory,.908)
  drift(oat,-3.831,11.64,8,.614,ivory,1.033)
  drift(oat,3.519,9.43,6,.38,ivory,.913)
  drift(fern,3.96,11.131,3,.463,ivory)
  drift(fern,-3.779,12.152,2,.623,ivory,1.321)

  // Iris banks and the warm curve of daylilies on the approach to town.
  for(const [x,z,n,angle] of [
    [-18.58,15.56,6,-.912],[-14.51,14.73,7,-.49],[-25.49,20.311,6,1.113],
    [-28.292,16.321,5,1.028],[18.202,4.165,6,-.72],[29.363,8.166,5,1.31],
    [39.85,11.18,9,1.46],[36.233,-7.623,8,.65],[41.92,-7.119,6,1.43]
  ]){
    drift(iris,east(x),z,n,1.299,violet,1.031,angle)
    drift(fern,east(x)-.293,z+.264,3,1.13,ivory,1.057,angle)
  }
  rng=random(small?1112769321:4091376315)
  for(const [x,z,n,angle] of [
    [-16.74,18.62,6,-.42],[-12.31,13.614,9,-.41],[-6.702,16.397,6,.15],
    [14.39,4.149,8,.15],[18.18,1.222,7,-.39],[20.431,3.38,9,-.51],
    [21.936,2.232,10,-.8],[23.44,-1.38,8,-.337],[25.843,-1.52,7,.1],
    [29.65,4.119,7,.72],[33.72,5.723,8,-.47],[34.867,-1.683,9,-.53],
    [41.681,5.314,7,1.091],[32.34,14.31,10,.089]
  ]){
    drift(lily,east(x),z,n,1.36,rose,1.09,angle)
    drift(star,east(x)+.267,z+.51,n+3,.986,ivory,.921,angle)
  }
  rng=random(small?1898423822:3155929204)
  drift(lily,-15.216,12.924,8,1.09,peach,.951,.911)
  drift(star,-15.492,13.626,17,.833,ivory,1.04,1.061)
  drift(fern,-15.532,12.293,4,.87,ivory,1.17,1.267)
  drift(oat,-15.176,11.821,8,.779,ivory,.926,1.331)
  drift(iris,-15.78,14.483,3,.64,azure,.99,1.041)
  drift(star,-3.537,10.039,9,.51,rose,.962)
  drift(star,-4.291,10.794,11,.49,ivory,.89)

  // Waves of one species at a time along the caravan road. Poppies and
  // warm apricot lilies give way to cool iris hollows and honey-coloured
  // oats as the trail bends toward the village.
  const field=random(34085),scarlet=0xf94139,blush=0xff7b88
  for(const side of [-1,1]){
    // A change at the far end of the road cannot cross back over
    // to the near-side planting at the inlet.
    if(side>0)rng=random(small?553547976:3513406426)
    for(let u=15+field()*2;u<18+EXPANSE;u+=1.479+3.235*field()){
      const angle=Math.atan(way(u+.5)-way(u-.5))
      const bend=angle*smooth(22,28,u)*smooth(68,60,u),offset=side*(1.33+field()*1.167)
      const x=u-sin(bend)*offset,z=way(u)+cos(bend)*offset,span=1.068+field()*1.218
      const size=.79+field()*.349,k=field()
      const n=small?5:7
      if(k<.202)drift(oat,x,z,n+3,span,ivory,size,angle)
      else if(k<.371)drift(spike,x,z,n-2,span*.72,x<36?blush:violet,size,angle)
      else if(x<28)drift(lily,x,z,n-1,span,peach,size,angle)
      else if(x<44)drift(cup,x,z,n+4,span,scarlet,size,angle)
      else if(x<57)drift(iris,x,z,n,span,k>.76?azure:violet,size,angle)
      else drift(cup,x,z,n+3,span,k>.61?honey:blush,size,angle)
      drift(star,x+.76,z-side*.517,n+4,span,k<.7?ivory:honey,.967,angle)
      if(field()<.54)drift(fern,x-.453,z+side*.325,3,1.29,ivory,size,angle)
    }
  }
  // Larger, sparser drifts continue over the hills. Let the cool shadow
  // colours run across a hillside, leaving quiet pockets of plain grass.
  function hillside(x:number,z:number,field:()=>number){
    if(abs(z-way(x))<2.35||stand(x,z,soil(x,z))<.18)return
    const zone=noise(x*.094,z*.076)+.302*cos(.313*z+.133*x)
    const turn=.512*noise(x*.334,z*.389),size=.822+.438*field()
    const k=field(),n=5+floor(7*field()),span=.885+1.298*field()
    if(k<.392)drift(star,x,z,n,span,zone<-.331?ivory:zone>.013?honey:rose,size,turn)
    else if(k<.58)drift(oat,x,z,n,span,ivory,size,turn)
    else if(k<.643)drift(fern,x,z,3,span,ivory,size,turn)
    else if(k<.732)drift(spike,x,z,4,span,zone<0?violet:rose,size,turn)
    else if(zone<-.22)drift(iris,x,z,5,span,zone<-.63?azure:violet,size,turn)
    else if(zone>.73)drift(lily,x,z,5,span,peach,size,turn)
    else drift(cup,x,z,n,span,zone<.188?blush:scarlet,size,turn)
  }
  for(let i=0;i<(small?857:1224);i++){
    const x=14+(EXPANSE+8)*field(),z=-37+69*field()
    if(x>=18)hillside(x,z,field)
  }
  survey(small?sparseSlope:slopeGaps,1508501391,small?2352695929:2411147582,
    draw=>hillside(14+64*draw(),-37+69*draw(),draw))
  const coast=random(6265)
  rng=random(430854)
  for(let i=0;i<(small?38:56);i++)hillside(24+37*coast(),32+13*coast(),coast)
  // Shelter behind the falls favours high spires and drifts of ivory.
  // The exposed shoulders change over to ochre oats and low blue iris.
  rng=random(small?2116277461:2848730908)
  const north=random(27544)
  for(let i=0;i<(small?346:507);i++){
    const x=EXPANSE+11+51*north(),z=-61+51*north()
    if(z> -22&&x>EXPANSE+25&&x<EXPANSE+53)continue
    if(stand(x,z,soil(x,z))<.165||clearance(x,z)<.55)continue
    const wind=.16*sin(.363*z)+.73*noise(x*.228,z*.117)
    const k=north(),n=small?5:9,h=.776+.42*north()
    if(z< -49||x>EXPANSE+55){
      if(k<.27)drift(iris,x,z,4,1.18,azure,h,wind)
      else if(k<.77)drift(oat,x,z,n,1.37,ivory,h,wind)
      else drift(star,x,z,n,.862,honey,h,wind)
    }else if(k<.205)drift(spike,x,z,4,1.052,violet,h,wind)
    else if(k<.375)drift(lily,x,z,4,.931,peach,h,wind)
    else if(k<.721)drift(star,x,z,n,1.24,ivory,h,wind)
    else drift(cup,x,z,n,.802,wind>0?scarlet:blush,h,wind)
  }
  // The windward lip under the new galleries. Catch the high light
  // with low apricot stars, then let the wind carry ivory oats and little
  // blue irises along the lower ledge. No change to the other drifts.
  const bank=random(71423)
  rng=random(93261)
  for(let i=0;i<(small?112:167);i++){
    const x=10+55*bank(),z=-38.65-16.4*bank()
    const y=soil(x,z)
    if(y<.36||stand(x,z,y)<.159||!room(x,z,.414))continue
    const angle=.37*noise(.17*x,.14*z),k=bank(),h=.72+.27*bank()
    const n=small?5:8
    if(k<.19)drift(iris,x,z,4,1.19,azure,h,angle)
    else if(k<.58)drift(oat,x,z,n,1.55,ivory,h,angle)
    else drift(star,x,z,n,1.04,k>.8?ivory:peach,h,angle)
  }
  const m=paint(false)
  // Isolated clusters on the outer shoulders of the established paths.
  // Use a separate seed so the neighbours never move when these are edited.
  const curls=new Planting(6),buds=random(4763)
  for(const [x,z,bearing] of [
    [-16.26,15.28,.67],[-14.852,17.564,2.722],[-10.07,13.431,.226],
    [-2.62,12.41,.229],[2.84,11.96,2.725],[5.461,9.57,-.531],
    [15.868,3.801,1.17],[19.749,6.584,-.958],[27.32,7.572,.429],
    [34.246,11.443,2.848],[38.116,7.229,.829],[49.222,5.576,-1.33],
    [55.973,-2.026,-1.12],[65.656,3.385,1.57],[72.128,5.945,.47]
  ]){
    for(let i=0;i<3;i++){
      const a=bearing+(buds()-.5)*1.07
      const u=x+i*.229*cos(a),v=z+i*.229*sin(a),y=soil(u,v)
      if(stand(u,v,y)<.133||!room(u,v,.14))continue
      const size=(i===0?1:.64)+.123*buds()
      curls.add(u,y-.014,v,size,cos(a),sin(a),size,.296,col(0xff9647),4,.91+.085*buds())
    }
  }
  curls.grow(group,'Pearl croziers',crozier(),m)
  const cover=new Plant()
  for(let i=0;i<6;i++){
    const a=i*2.4,r=.147+.065*cos(a)
    leaf(cover,V(),a,r,.041+.038*sin(2*a),.057,.042,i%2?0x73ad55:0xb9c94b,5)
  }
  runners.grow(group,'Pathside sorrel',specimen(cover,.109),m)
  star.grow(group,'Suncups and starflowers',blossom(false),m)
  cup.grow(group,'Wind poppies',poppy(),m)
  lily.grow(group,'Coral daylilies',blossom(true),m)
  iris.grow(group,'Lagoon irises',blossom(true,true),m)
  spike.grow(group,'Wind spires',spire(false),m)
  oat.grow(group,'Sea oats',spire(true),m)
  fern.grow(group,'Sword ferns',bracken(),m)
}

export function growMeadow(w:World,small:boolean){
  const group=new Meadow(w.camera),soil=landSurface(w).height,room=nursery(w)
  group.name='Wildflower meadows'
  w.root.add(group)
  const runners=blades(w,group,small,soil,room)
  flowers(group,small,soil,runners,room)
  return [group]
}
