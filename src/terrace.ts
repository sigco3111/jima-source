import {airlight} from './airlight.ts'
import {distanceFade} from './visibility.ts'
import {time} from './paint.ts'
import {penumbra} from './shade.ts'
import * as T from 'three'
import {atmosphere,skyPhase,lightDirection} from './atmosphere.ts'
import {clamp,mix,noise,random,smooth,TAU} from './math.ts'
import {Draw,V,col,tint} from './shape.ts'
import {garden,oval,rosette} from './botany.ts'
import {rearPorchMargin} from './home-sites.ts'
import type {Boundaries} from './walk.ts'
import type {World,Update} from './world.ts'

const {sin,cos,PI,sqrt,abs,pow}=Math

function brush(){
  const seed=random(911),paper=new Uint8Array(128*128)
  for(let i=0;i<paper.length;i++)paper[i]=seed()*256
  const ink=new T.DataTexture(paper,128,128,T.RedFormat)
  ink.wrapS=ink.wrapT=T.RepeatWrapping
  ink.magFilter=T.LinearFilter
  ink.minFilter=T.LinearMipmapLinearFilter
  ink.generateMipmaps=true
  ink.needsUpdate=true
  return ink
}

// Slant the sediment beds across each face. The first wash leaves
// blue-black fissures and a second, dry pass picks up only the chipped
// edges. A narrow band of lichen grows where the face meets the turf.
function slate(ink:T.Texture){
  return new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),uClock:time,uHour:skyPhase,ink:{value:ink},sun:{value:lightDirection}},
    lights:true,vertexColors:true,side:T.DoubleSide,
    vertexShader:`
    #define HAS_NORMAL
    #include <common>
    #include <shadowmap_pars_vertex>
    varying vec3 p,n,pigment;
    varying vec2 page;
    void main(){
      vec4 worldPosition=modelMatrix*vec4(position,1.);
      vec4 mvPosition=viewMatrix*worldPosition;
      vec3 transformedNormal=normalMatrix*normal;
      #include <shadowmap_vertex>
      p=worldPosition.xyz;
      n=normal;
      pigment=color;
      page=uv;
      gl_Position=projectionMatrix*mvPosition;
    }`,
    fragmentShader:`
    #include <common>
    #include <packing>
    uniform bool receiveShadow;
    ${penumbra}
    ${atmosphere}
${airlight}
    varying vec3 p,n,pigment;
    varying vec2 page;
    uniform sampler2D ink;
    uniform vec3 sun;
      uniform float uClock;
    float mark(vec2 at){return texture2D(ink,at/128.).r;}
    void main(){
      vec3 face=normalize(cross(dFdx(p),dFdy(p)));
      vec3 N=normalize(mix(normalize(n),face,.51));
      float sh=islandShadow();
      if(page.y>1.5){
        vec2 q=p.xz+p.y*vec2(.524,.763);
        float dab=mark(q*vec2(8.,13.))*.61+mark(q*vec2(33.,26.))*.39;
        float leaf=mark(q*vec2(3.7,4.9))+.44*(dab-.5);
        float light=(.697+.303*N.y)*(.4+.6*sh);
        vec3 c=pigment*(.77+.46*dab)*(.71+.57*leaf);
        c=mix(c,vec3(.029,.158,.07),.8*(1.-smoothstep(.166,.286,leaf)));
        c=mix(c,vec3(.779,.754,.082),.74*smoothstep(.812,.912,leaf+.127*(dab-.5)));
        c*=light*mix(vec3(1.),vec3(.864,.49,.45),sunsetAmount());
        c=mix(c,c*vec3(.127,.293,.55)+vec3(.004,.014,.03),nightAmount());
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        return;
      }
      vec2 q=vec2(page.x-.333*p.y,p.y-.18*page.x);
      float dry=mark(q*vec2(42.,24.))-.5;
      float grain=mark(q*vec2(15.,7.))-.5+.57*dry;
      float broken=mark(q*vec2(3.9,1.46))-.5+.19*grain;
      vec2 r=q+vec2(.14,.17)*broken+grain*vec2(.038,.08);
      float bed=mark(r*vec2(.74,1.16));
      float layer=mark(r*vec2(1.44,.78));
      float cut=mark(r*vec2(5.61,1.96));
      float wash=layer*.44+bed*.37+cut*.19;
      float split=1.-smoothstep(.037,.154,abs(.247-layer)+.13*cut);
      float lip=1.-smoothstep(.04,.145,abs(.386-layer));
      float lamina=mark(r*vec2(.62,3.75));
      float fault=1.-smoothstep(.021,.095,abs(.51-lamina)+.13*bed);
      float light=dot(N,sun)+.36*broken+.21*grain;
      float day=(.68*smoothstep(-.03,.096,light)+.32*smoothstep(.06,.99,light))*sh;
      vec3 c=pigment*mix(vec3(.354,.46,.63),vec3(.985,1.045,1.08),day);
      c*=.63+.36*smoothstep(.19,.56,wash)+.27*smoothstep(.64,.675,wash);
      c*=1.+grain*.47+.41*broken;
      c*=1.-.55*split-.27*fault;
      float fleck=smoothstep(.611,.741,cut+.26*grain);
      c+=vec3(.127,.142,.13)*lip*fleck*(.163+.85*day);
      float chalk=smoothstep(.708,.776,lamina*.27+layer*.57+bed*.16+grain*.17);
      c=mix(c,vec3(.423,.411,.367),chalk*day*.53);
      float moss=smoothstep(.9,1.,page.y+.076*broken+.087*grain);
      c=mix(c,mix(vec3(.021,.093,.069),vec3(.26,.348,.032),day*cut),moss);
      c=mix(c,c*vec3(.794,.55,.616)+vec3(.06,.014,.016)*day,sunsetAmount());
      c=mix(c,c*vec3(.133,.242,.464)+vec3(.004,.015,.034),nightAmount());
      c=cloudWash(c,p,sun,uClock,.79);
      c=islandAir(c,p,sun);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
}

// The stream coordinates are carried by the water, not projected from the
// camera. The second coordinate measures flight time over the lip. White
// brush marks therefore stretch and accelerate as each sheet approaches land.
function springWater(clock:{value:number},ink:T.Texture){
  return new T.ShaderMaterial({
    uniforms:{uHour:skyPhase,clock,ink:{value:ink},sun:{value:lightDirection}},vertexColors:true,side:T.DoubleSide,
    vertexShader:`
    uniform float clock;
    varying vec3 flow;
    varying vec3 place;
    varying vec2 page;
    void main(){
      flow=color;
      page=uv;
      vec3 p=position;
      if(flow.g>0.){
        float flutter=sin(uv.x*8.+flow.b+uv.y*21.-clock*20.);
        p.xz+=vec2(.015,.027)*flutter*smoothstep(.15,1.,flow.x);
      }else if(flow.g< -1.5){
        float wave=sin(flow.b+clock*5.)+.67*sin(flow.b*2.6-clock*4.61);
        p.y+=wave*.025*sin(3.14*uv.y)*sin(3.14*uv.x);
        p.xz+=.023*vec2(sin(clock*6.+flow.b),cos(clock*4.+flow.b));
      }
      place=(modelMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    ${atmosphere}
    ${airlight}
    varying vec3 place;
    uniform vec3 sun;
    uniform sampler2D ink;
    uniform float clock;
    varying vec3 flow;
    varying vec2 page;
    float mark(vec2 at){return texture2D(ink,at/128.).r;}
    vec3 curtain(){
      float t=flow.r;
      float across=page.x*flow.g+flow.b;
      float slip=page.y-clock;
      float wave=mark(vec2(6.*across,3.*slip))-.5;
      float x=across+(.035+.041*t)*wave;
      float comb=mark(vec2(9.*x,.35*page.y));
      float flick=mark(vec2(46.*x,5.*slip));
      float line=mark(vec2(13.*x,7.*slip)+.54*wave);
      float edge=min(page.x,1.-page.x)*flow.g;
      float cotton=smoothstep(.29,.72,comb*.53+line*.5+wave*.49);
      float lace=smoothstep(.62,.75,flick+.24*wave);
      float white=max(1.-smoothstep(.0,.026,edge+.027*wave),lace*.79);
      white=max(white,1.-smoothstep(.005,.204,abs(t-.052)+wave*.24));
      white=max(white,smoothstep(.83,1.,t+.41*wave));
      vec3 c=mix(vec3(.017,.217,.429),vec3(.143,.626,.894),cotton);
      c=mix(c,vec3(.677,.955,1.),smoothstep(.39,.58,comb*.33+line*.45+.31*wave));
      c=mix(c,vec3(.226,.721,.942),smoothstep(.74,1.,t)*.76);
      return mix(c,vec3(.993,1.,.99),white);
    }
    vec3 basin(){
      vec2 p=page;
      float n=mark(p*vec2(4.,14.)+vec2(0.,-clock));
      float v=mark(p*vec2(2.,8.)+vec2(-clock*.76,0.));
      float water=mark(p*vec2(1.3,3.7)+.5*n+vec2(.2,clock*.26));
      float dist=length(vec2(max(.0,abs(p.x)-.62),p.y))+.123*(n+v-1.);
      float impact=1.-smoothstep(.206,.53,dist+.16*(water-.5));
      float crest=abs(fract(dist*2.3-clock*.91)-.5);
      float ripple=(1.-smoothstep(.025,.082,crest))*smoothstep(.34,.53,n);
      float shoal=smoothstep(.36,1.,flow.r+.18*(water-.5));
      vec3 c=mix(vec3(.008,.315,.335),vec3(.174,.83,.577),shoal);
      c=mix(c,vec3(.089,.573,.732),smoothstep(.275,.621,water+.26*v-.14));
      float glitter=smoothstep(.71,.827,.46*n+.54*v+.103*water);
      c=mix(c,vec3(.75,.993,.985),max(ripple*.87,glitter));
      c*=.924+.167*mark(p*vec2(16.,29.)+vec2(0.,clock));
      c=mix(c,vec3(.82,.98,1.),smoothstep(.904,1.,flow.r+.06*v));
      return mix(c,vec3(.905,.994,1.),impact);
    }
    void main(){
      vec3 c;
      if(flow.g>0.)c=curtain();
      else if(flow.g< -1.5){
        float wave=mark(vec2(flow.b*1.34,8.*page.y-clock*3.3))-.5;
        float froth=flow.r+.346*wave+.178*sin(flow.b+clock*5.);
        c=mix(vec3(.966,1.,1.),vec3(.433,.901,.967),smoothstep(.47,.71,froth));
        c=mix(c,vec3(.721,.977,.991),smoothstep(.75,.814,froth));
      }
      else c=basin();
      c*=mix(vec3(1.),vec3(1.,.69,.64),sunsetAmount());
      c*=mix(vec3(1.),vec3(.092,.314,.535),nightAmount());
      gl_FragColor=vec4(islandAir(c,place,sun),1.);
      #include <colorspace_fragment>
    }`
  })
}

// One batched field of camera-facing droplets. Large, slow puffs catch
// skylight above the point where the faster ballistic sparks turn over.
function spindrift(clock:{value:number}){
  return new T.ShaderMaterial({
    uniforms:{uHour:skyPhase,clock,sun:{value:lightDirection}},vertexColors:true,transparent:true,depthWrite:false,
    vertexShader:`
    uniform float clock;
    varying vec2 disk;
    varying vec3 mote;
    varying vec3 place;
    void main(){
      disk=uv*2.-1.;
      float mist=min(1.,color.z);
      float seed=color.y;
      float k=fract(seed+clock*mix(1.35+.85*fract(seed*81.),.43,mist));
      vec2 side=vec2(cos(seed*49.),sin(seed*49.));
      vec3 p=position;
      if(color.z>1.5){
        p.y+=.035*sin(clock*8.+seed*57.);
        p.xz+=side*.052*sin(clock*4.+seed*21.);
      }else{
        p.xz+=side*k*(.56+.83*fract(seed*17.));
        p.y+=mix(4.*k*(1.-k)*(.28+.65*fract(seed*33.)),k*.89,mist);
      }
      place=(modelMatrix*vec4(p,1.)).xyz;
      vec4 v=modelViewMatrix*vec4(p,1.);
      float r=color.z>1.5?color.x*(.95+.11*cos(clock*6.+seed*29.)):color.x*mix(1.,.71+k,mist);
      v.xy+=disk*r;
      gl_Position=projectionMatrix*v;
      mote=vec3(k,color.z,seed);
    }`,
    fragmentShader:`
    ${atmosphere}
    ${airlight}
    varying vec2 disk;
    varying vec3 mote;
    varying vec3 place;
    uniform vec3 sun;
    void main(){
      float d=dot(disk,disk);
      float alpha=mix(1.-smoothstep(.52,1.,d),.36*max(0.,1.-d),mote.y);
      alpha*=smoothstep(.0,.19,mote.x)*(1.-smoothstep(.45,1.,mote.x));
      vec3 c=mix(vec3(.88,1.,1.),vec3(1.,.78,.67),sunsetAmount());
      if(mote.y>1.5){
        alpha=.83*(1.-smoothstep(.66,1.,d));
        c*=mix(vec3(.49,.869,1.),vec3(1.),smoothstep(-.43,.172,disk.y+.38*mote.z));
      }
      gl_FragColor=vec4(islandAir(mix(c,vec3(.19,.504,.79),nightAmount()),place,sun),alpha);
      #include <colorspace_fragment>
    }`
  })
}

/** East of the mast orchard, rain gathers in fluted leaves on three
 * shelves of blue slate. Coordinates of the falls are in the stream's
 * slanting frame, with the origin in the lowest, walk-up plunge pool. */
export function terrace(w:World,bounds:Boundaries):Update {
  const rng=random(38237),between=(l:number,h:number)=>mix(l,h,rng())
  const cliffs=new Draw(),rock=new Draw(),grass=new Draw(),water=new Draw(),spray=new Draw()
  const clock={value:0}
  const ink=brush()
  const cx=38.67,cz=-9.64,angle=-.477
  // The last lip curves east to leave the lane beside the beacon house
  // clear. Keep the rocks, water, spray and bank planting on the same bend.
  const bend=.55
  const downstream=(x:number,y:number,z:number)=>{
    const u=cx+cos(angle)*x+sin(angle)*z+bend*smooth(-2.93,-1.65,z)
    return V(u<37.89?37.89-.34*Math.tanh((37.89-u)/.34):u,y,cz-sin(angle)*x+cos(angle)*z)
  }
  const basin=w.ground(cx,cz-1)+.099
  const top=basin+10.35,mid=basin+4.96
  const up=V(0,1,0),firstBlock=bounds.outside.length
  const garlands:T.Vector3[]=[]

  // A folded blade for the fine, distant crest gardens.
  function blade(p:T.Vector3,q:T.Vector3,a:number,r:number,c:number){
    // Allow ivy on the granite cheeks, but not up through the planks.
    if(rearPorchMargin(p.x,p.z)<1.17*r)return
    const mid=p.clone().lerp(q,.52).addScaledVector(up,.287*r)
    const side=V(cos(a),-.212,-sin(a)).multiplyScalar(.237*r)
    const b=grass.add(p,0x285741,0,0)
    grass.add(mid.clone().add(side),tint(c,.59),1,.51)
    grass.add(mid.clone().addScaledVector(up,r*.108),tint(c,1.18),.5,.56)
    grass.add(mid.clone().sub(side),tint(c,.84),0,.51)
    grass.add(q,c,.5,1)
    grass.indices.push(b,b+1,b+2,b,b+2,b+3,b+3,b+2,b+4,b+2,b+1,b+4)
  }

  function tassel(origin:T.Vector3,a:number,r:number){
    const tip=origin.clone().add(V(.213*r*sin(a),-.75*r,.213*r*cos(a)))
    const stem=(k:number)=>origin.clone().lerp(tip,k)
      .add(V(.068*cos(k*6+a),-.017,.112*sin(k*3+a)))
    rock.stroke([origin,stem(.25),stem(.48),stem(.75),tip],[.028,.016,.009],0x21574b,4,5)
    const n=Math.ceil(5*r)
    for(let j=0;j<n;j++){
      const k=j/n,b=stem(k),t=a+.86*(j%2?1:-1),d=(1-k*.68)*between(.18,.33)
      const q=b.clone().add(V(sin(t)*d,-d*.77,cos(t)*d))
      oval(grass,b,q,d*.435,V(sin(a),1,cos(a)),d*.19,0x226954,j%3?0x8fbb39:0xcada4e,2)
    }
  }

  // A headland has one continuous skin. Pairs of closely spaced
  // contours create torn beds and overhangs, with a cooler layer of
  // pigment left in each break. The top of a spillway must stay level.
  const beds=[
    [0,1.02,.63],[.14,1.02,.82],[.28,.99,1],[.345,.949,.67],
    [.388,1,.98],[.545,.98,.87],[.602,.93,.69],[.65,.965,1],
    [.808,.927,.88],[.88,.94,1.03],[.978,.935,.85],[1,.873,.67]
  ]
  function crag(x:number,z:number,rx:number,rz:number,h:number,lean=0,turn=0,weir=false,spur=false){
    const theta=between(0,TAU),flat=weir?.46:.735
    // Turn the exposed lip of the spillway back under itself beside
    // the northwest stair. The plunge pools and channels stay put.
    const spillway=turn===angle
    const lip=spillway&&h>8&&!weir?42.47:43.12
    const bank=(x:number)=>spillway&&x>lip?lip+.38*Math.tanh((x-lip)/.38):x
    const small=spur||rx<1.17&&h<4.4
    const n=small?11:rx>2?32:20
    const height=h-w.ground(x,z)
    const origin=V(x,h,z),ring:T.Vector3[][]=[]
    const strata:number[]=[],stain:number[]=[]
    const color=col(0x385e80).lerp(col(0x657098),rng()*.7)
    const tintRock=col(0x243957)
    for(let i=0;i<n;i++){
      const a=i/n*TAU
      const shape=(v:number)=>Math.sign(v)*pow(abs(v),flat)
      const dx=shape(sin(a)),dz=shape(cos(a))
      const base=1+(weir?.022:.073)*(sin(3*a+theta)+.63*cos(5*a+theta)+.77*sin(7*a-theta))
      const shade=between(.6,1.17)+.21*sin(3*a-theta)+.11*cos(7*a+.86)
      strata.push(shade)
      stain.push(.5+.54*cos(7*a+theta))
      const rise=weir?0:clamp(height*.083,.12,.72)*(.74*sin(a-theta)+.28*cos(3*a)+.21*sin(7*a+theta))
      const column=beds.map(([t,widen],j)=>{
        const shift=sin(PI*t),k=t+shift*.041*cos(3*a+theta+.19*j)
        const r=base*widen+(weir?.012:.039)*(sin(4*a+k*6)+.78*cos(7*a-k*4)+between(-.63,.63))
        const u=dx*rx*r+lean*k+shift*.145*cos(theta+.7*j)
        const v=dz*rz*r+.09*shift*cos(2*a+k*4)
        const X=bank(x+u*cos(turn)+v*sin(turn)),Z=z-u*sin(turn)+v*cos(turn)
        const Y=mix(Math.min(w.ground(X,Z)-.5,-.08),h+rise,k)
        return V(X,Y,Z)
      })
      ring.push(column)
    }
    const column=(u:number)=>(Math.round(u*n)+(n>>1))%n
    const point=(u:number,j:number)=>ring[column(u)][j]
    cliffs.sheet(n,beds.length-1,(u,v)=>point(u,Math.round(v*(beds.length-1))),
      (u,v,p)=>{
        const i=column(u),j=Math.round(v*(beds.length-1))
        const cut=clamp(.41*noise(p.x*.83,p.z*.63+p.y*.72)+stain[i]*.49-.16)
        const c=tintRock.clone().lerp(color,smooth(.21,h*.78,p.y))
        return c.lerp(col(0x898a96),cut).multiplyScalar(beds[j][2]*strata[i]*between(.83,1.18))
      },(u,v)=>[u*PI*(rx+rz)+theta,v])
    origin.x+=lean*cos(turn);origin.z-=lean*sin(turn)
    const cap=(u:number)=>point(u,beds.length-1)
    rock.sheet(n,1,(u,v)=>cap(u).clone().lerp(origin,v),weir?0x325d69:0x64803a)

    // Fit the long axis with overlapping collision circles. Their centres
    // follow the same quarter turn as the skirt below the painted face.
    const along=rx>=rz,major=Math.max(rx,rz),minor=Math.min(rx,rz),ext=major-minor
    const count=Math.ceil(ext/minor*2)
    for(let i=0;i<=count;i++){
      const d=count?mix(-ext,ext,i/count):0
      const side=along?turn:turn-PI*.5
      bounds.block(x+d*cos(side),z-d*sin(side),minor*1.068)
    }
    if(weir)return

    // A scalloped, shaded apron stitched to the exact last contour.
    const rim=(u:number)=>cap(u).clone().lerp(origin,-.097).addScaledVector(up,.117)
    if(z> -13.6&&x>28&&x<44&&h>2.6&&h<7.5)garlands.push(rim(.457),rim(.565))
    const hem=Array.from({length:n},()=>between(.126,.487)*clamp(height*.25,.5,1.5))
    cliffs.sheet(n,5,(u,v)=>{
      const p=rim(u)
      const r=hem[column(u)]
      if(v===0)return p.lerp(origin,.119).addScaledVector(up,-r*1.16)
      if(v===.2)return p.lerp(origin,-.02*r).addScaledVector(up,-r*.712)
      if(v===.4)return p
      return p.lerp(origin,(v-.4)/.6).addScaledVector(up,.22*sin((v-.4)*PI))
    },(u,v)=>{
      const base=[0x18423e,0x285b40,0x779c3d,0xa6bf48,0x83a63b,0x669732][Math.round(5*v)]
      return tint(base,.93+.19*sin(u*5*TAU+theta)+.14*cos(7*u*TAU-theta))
    },(u,v)=>[u,v+2])
    for(let i=0;i<n;i++){
      if(rng()<(small?.51:.29))continue
      const u=i/n,p=rim(u).lerp(origin,between(.045,.168))
      const a=Math.atan2(p.x-origin.x,p.z-origin.z),size=between(.13,.41)
      for(let j=0;j<6;j++){
        const b=a+between(-2.2,2.2),length=size*between(.65,1.47)
        const tip=p.clone().add(V(sin(b)*length,length*between(.33,1.07),cos(b)*length))
        if(spillway)tip.x=Math.min(tip.x,lip+.64)
        const color=j%3?0x9fc039:0xe0de5f
        blade(p,tip,b,length,color)
      }
      if(cos(a)>.15&&rng()<.32&&!small)tassel(rim(u),a,between(.89,2.28))
    }
  }

  // Heights rise from the exposed headland to the sheltered side of the
  // great tree. The nearer outcrops give a second, much lower skyline.
  for(const [x,z,rx,rz,h,lean] of [
    // A low exposed seam retains the orchard bank. Set the upper ledge
    // behind the beacon, between its stair window and the hill footpath.
    [24.78,-19.52,1.24,.58,3.75,.12],[26.89,-19.59,1.43,.67,3.84,.13],
    [29.53,-19.96,1.61,.68,4.21,.07],[32.44,-19.82,1.68,.72,3.91,.08],
    [39.04,-17.93,1.38,1.81,7.94,.57],[40.67,-17.8,2.56,2.02,10.87,.58],
    // The high ridge now runs behind the turn of the tree stair. Low
    // slate shelves still meet the piers below the northern pavilion.
    [44.12,-19.49,2.96,1.98,13.76,.66],[47.12,-19.3,2.86,1.8,15.52,.72],
    [50.5,-17.84,2.18,2.22,13.22,.65],[52.32,-14.62,1.93,2.71,8.38,-.25],
    [25.83,-19.44,1.05,.43,2.83,.07],[28.13,-19.59,1.53,.57,3.19,-.08],
    [30.82,-19.49,1.25,.51,3.56,.06],[33.34,-19.55,.89,.56,3.21,.19],
    [38.16,-16.91,.72,1.31,6.49,.21],[44.25,-13.43,1.9,2.04,4.58,.22],
    [46.74,-13.2,2.33,2.25,5.97,.59],[49.36,-12.54,2.42,2.4,7.88,.32],
    [51.57,-11.42,2.01,2.27,5.23,.44]
  ])crag(x,z,rx,rz,h,lean)

  const shelf=(u:number,v:number,rx:number,rz:number,h:number,flat=false)=>{
    const p=downstream(u,h,v)
    // The dry left abutment turns back into the falls above the road.
    // Keep the weir and the trajectory of its water in their own frame.
    const x=u<0?Math.max(p.x,37.45+Math.max(rx,rz)):p.x
    crag(x,p.z,rx,rz,h,0,angle,flat)
  }
  shelf(0,-7.26,2.23,1.66,top-.076,true)
  shelf(0,-4.14,2.18,1.86,mid-.073,true)
  shelf(-2.99,-5.79,1.48,1.71,top-2.43,true)
  shelf(-2.83,-3.51,1.27,1.48,mid-1.32,true)
  shelf(-4.38,-4.27,1.09,1.37,7.17)
  shelf(-3.37,-2.66,.97,1.22,4.62)
  shelf(-2.7,-1.8,.82,1.19,3.36)
  // A low bench beside the upper pool opens the sightline around the
  // upper gallery. Keep the rock below the waterfall rather than moving
  // the pool lip or cutting into its descending sheet.
  shelf(1.62,-5.95,1.05,1.62,9.47)
  shelf(2.06,-3.94,1.17,1.7,8.42)
  shelf(2.41,-2.23,.86,1.13,4.13)
  shelf(3.98,-3.99,1.5,1.83,5.35)

  // Short, weathered buttresses ease the wall into the meadow.
  for(const [x,z,rx,rz,h,lean] of [
    [24.86,-18.79,.61,.36,2.28,.08],[27.19,-19.16,.81,.28,2.09,.04],
    [28.39,-19.19,.72,.26,1.79,.04],[30.09,-19.25,.68,.33,2.11,-.07],
    [32.15,-19.37,.97,.38,2.19,.08],[33.58,-19.19,.59,.32,1.91,.07],
    [37.89,-17.58,.46,.62,4.12,-.04],[42.12,-11.27,1.08,1.03,3.52,.35],
    [43.63,-11.32,1.12,.85,2.68,-.33],[47.13,-11.05,1.04,.77,3.32,.19],
    [47.91,-10.93,.88,.89,2.36,.06],[49.31,-10.39,1.16,.71,2.79,.27]
  ])crag(x,z,rx,rz,h,lean)

  function froth(x:number,y:number,z:number,width:number){
    // Keep one continuous rolling break below each curtain. The front
    // fades into the flat pool before the first band of traveling ripples.
    const phase=TAU*rng(),length=width+.47
    water.sheet(Math.ceil(length*16),8,(u,v)=>{
      const t=phase+u*length*11
      const rise=(.142+.023*sin(t*1.7))*sin(u*PI)*sin(PI*pow(v,.71))
      return downstream(x+length*(u-.5),y+rise-.028,z-.23+v*(.834+.061*sin(t)))
    },(u,v)=>new T.Color(v,-2,phase+u*length*11))
    for(let i=0;i<width*18;i++){
      const p=downstream(x+between(-.54,.54)*width,y+between(.012,.166),z+between(.065,.329))
      spray.sheet(1,1,()=>p,new T.Color(between(.096,.265),rng(),2))
    }
    const n=Math.ceil(57*width)
    for(let i=0;i<n;i++){
      const puff=i%4===0
      const p=downstream(x+between(-.55,.55)*width,y+.055,z+between(.046,.26))
      const c=new T.Color(puff?between(.24,.56):between(.012,.043),rng(),puff?1:0)
      spray.sheet(1,1,()=>p,c)
    }
  }
  // One trajectory for both the broad sheets and narrow, fractured
  // ribbons. Horizontal motion is close to uniform, fall is quadratic.
  function spill(x:number,start:number,y:number,bottom:number,width:number,run:number,drift:number){
    const drop=y-bottom+.053,duration=sqrt(drop/4.9),phase=53*rng()
    const across=Math.ceil(6*width)+3
    const pos=(u:number,v:number)=>{
      const t=(v-.25)/.75,k=Math.max(0,t)
      const lip=.068*sin(u*13+phase)+.031*cos(u*19+phase)
      const flare=1-.18*sin(k*PI)+.13*k*k
      const a=x+drift*k+width*flare*(u-.5)+.027*sin(phase+u*13+v*9)
      const b=y-drop*k*k+.04*Math.min(t,0)+.021*sin(phase+u*11+v*7)
      return downstream(a,b,start+run*t+lip*(.31+k))
    }
    water.sheet(across,16,pos,(_u,v)=>new T.Color((v-.25)/.75,width,phase),(u,v)=>[u,(v-.25)/.75*duration])
    if(width>.29)froth(x+drift,bottom,start+run,width)
  }
  // Shallow upstream pools have broken rims. The last one has a natural
  // retaining edge extending down to the actual ground at every point.
  const rim=(a:number)=>1+.053*sin(3*a)+.044*cos(5*a-.5)+.033*sin(8*a+.1)
  function pool(x:number,z:number,rx:number,rz:number,y:number,landing:number,lower=false){
    const edge=(u:number)=>lower?rim(u*TAU):1
    water.sheet(lower?64:44,lower?8:4,(u,v)=>downstream(x+rx*v*edge(u)*sin(u*TAU),y,z+rz*v*edge(u)*cos(u*TAU)),
      (_u,v)=>new T.Color(v,-1,0),(u,v)=>[rx*v*edge(u)*sin(u*TAU),z-landing+rz*v*edge(u)*cos(u*TAU)],true)
    if(!lower){
      // Each upper pool sits within a moss-fringed notch in the slate.
      // Keep the downstream side of the lip below the spill line.
      const lip=(a:number)=>.18*smooth(.86,.23,cos(a))+.03*sin(9*a)
      rock.sheet(48,3,(u,v)=>{
        const a=u*TAU,r=[1.056,1.091,1.015,.914][Math.round(v*3)]
        const h=[-.463,-.116,lip(a)-.022,-.137][Math.round(v*3)]
        return downstream(x+rx*r*sin(a),y+h,z+rz*r*cos(a))
      },(u,v)=>tint([0x2a4759,0x32545a,0x91a746,0x477852][Math.round(v*3)],.88+.2*sin(11*u*TAU)))
      for(const a of [-1.53,-1.01,.93,1.34]){
        const p=downstream(x+rx*sin(a),y+lip(a)-.054,z+rz*cos(a))
        rosette(grass,rng,p,between(.27,.53),7,0xbaca4d,0x255846,.16,3)
        if(abs(a)>1.2)tassel(p,a+angle,between(.57,1.39))
      }
      return
    }
    const bank=(a:number,r:number)=>downstream(rx*r*rim(a)*sin(a),y,rz*r*rim(a)*cos(a))
    cliffs.sheet(96,6,(u,v)=>{
      const a=u*TAU,r=[.902,.98,1.009,1.059,1.102][Math.round(v*6)]
      const p=bank(a,v>.75?1.18+.083*sin(5*a)+.076*v:r)
      const level=w.ground(p.x,p.z),ridge=.029+.043*sin(11*a)+.021*sin(7*a)
      p.y=[y-.31,y-.04,y+ridge,y+ridge+.017,y-.073,level+.07,level-.19][Math.round(v*6)]
      return p
    },(u,v)=>tint([0x68ddaa,0x67baa0,0x86aa5b,0x9fbc61,0x729235,0x547d3c,0x43615b][Math.round(v*6)],.88+.18*cos(u*TAU*23)),(u,v)=>[u,v+2],true)
    bounds.block(cx+bend,cz,Math.max(rx,rz)*1.026)
    for(let i=0;i<46;i++){
      const a=i/46*TAU,p=bank(a,between(.99,1.074))
      const r=between(.128,.32)*(1+.71*sin(a-.43)**2)
      const h=w.ground(p.x,p.z),l=(y-h)*.5
      p.y=h+l
      const hue=rng()>.57?0x7b8885:0x597080
      rock.egg(p,[r*1.23,l+r*.61,r],(_u,v)=>col(hue).lerp(col(0xacc065),smooth(.67,.95,v)),
        8,5,undefined,(q,u,v)=>q.multiplyScalar(1+.13*sin(u*TAU*3+v*7)))
      if(i%3===1)bounds.block(p.x,p.z,r*.754)
      if(i%2===0){
        p.y+=l+r*.52
        rosette(grass,rng,p,r*between(.9,1.6),7,rng()<.52?0x89bf4c:0xbcca42,0x1c584c,.23,3)
      }
      if([2,7,11,34,42].includes(i))garden(rock,grass,rng,p,.86,5,i%3?0xff8862:0xfff6da)
    }
  }
  pool(0,-6.44,1.621,.81,top,-6.37)
  pool(0,-3.84,1.79,1.41,mid,-4.41)
  pool(-2.89,-5.03,1.059,.731,top-2.35,-5.46)
  pool(-2.62,-3.04,.976,.936,mid-1.24,-3.46)
  pool(0,0,1.76,1.86,basin,-.923,true)
  spill(-.06,-5.73,top,mid,1.288,1.32,-.115)
  spill(.867,-5.74,top,mid,.257,1.23,-.04)
  spill(-1.018,-5.75,top,mid,.185,1.09,-.135)
  spill(-.382,-2.478,mid,basin,1.414,1.64,.079)
  spill(.858,-2.512,mid,basin,.61,1.427,-.08)
  spill(1.36,-2.597,mid,basin,.109,1.206,-.19)
  spill(.469,-2.498,mid,basin,.079,1.269,.014)
  spill(-2.878,-4.275,top-2.35,mid-1.24,.897,.956,.24)
  spill(-3.563,-4.437,top-2.35,mid-1.24,.135,.789,.12)
  spill(-2.266,-2.178,mid-1.24,basin,.422,1.167,.719)

  // Fluted rain catchments grow up in a spiral. Light transmitted by
  // their tall green throats turns gold where the radial ribs meet.
  function trumpet(x:number,z:number,y:number,lift:number,r:number,lean:number){
    const base=V(x,y-.25,z),throat=V(x+lean,y+lift,z-.25)
    const seed=rng()*TAU,segments=80
    const spine=(k:number)=>base.clone().lerp(throat,k).add(V(-.23*sin(PI*k),0,.133*sin(PI*k)))
    rock.stroke([base,spine(.33),spine(.64),throat],t=>r*(.053+.122*pow(t,8)),
      (u,v)=>tint(0x8dbe60,(.53+v*.7)*(.82+.27*cos(u*TAU*4))),12,12)
    const flare=(u:number,v:number)=>{
      const a=u*TAU,b=seed+13*a+.31*v
      const s=.089+.924*v+.084*v*v*sin(5*a+seed)+.039*v*sin(b)
      const turn=a+v*.132
      const t=.82*pow(v,.53)-.269*pow(v,5)+v*(.084*cos(3*a)+.103*sin(a+seed)+.057*cos(b))
      return throat.clone().add(V(s*sin(turn),t-.147,s*cos(turn)*.849).multiplyScalar(r))
    }
    grass.sheet(segments,14,flare,(u,v)=>{
      const fold=cos(13*u*TAU+seed+.31*v)
      const c=col(0xd8e873).lerp(col(0x216142),smooth(.129,.893,v))
      return c.lerp(col(0xbad640),smooth(.952,1.,v)).multiplyScalar(.91+.246*fold+.134*sin(TAU*3*u))
    },(u,v)=>[u,v*.53])
    for(let j=0;j<13;j++){
      const t=(j-seed/TAU)/13
      grass.sheet(1,10,(u,v)=>flare(t+.052*(u-.5)*(.159+.348*(1-v)),v).addScaledVector(up,-.027),
        (_u,v)=>tint(0xe2e66c,1.12-.51*v),(u,v)=>[u,v*.53])
    }
    rosette(grass,rng,spine(.081),.76,12,0xa3c74d,0x327247)
  }
  trumpet(32.35,-19.82,3.81,1.32,.77,.14)
  trumpet(38.98,-17.93,7.82,2.68,1.42,-.12)
  trumpet(41.54,-11.98,8.21,2.08,1.27,-.94)
  trumpet(50.77,-13.17,7.39,6.09,1.85,.22)

  for(const [x,z,rx,rz,h,lean] of [
    [27.07,-19.76,1.04,.43,3.85,.09],[30.87,-20.43,1.28,.42,4.13,-.21],
    [33.07,-20.35,1.04,.46,3.97,.11],[38.11,-19.81,.66,.84,4.32,.16],
    [38.64,-18.72,1.04,1.13,5.89,.24],[43.37,-19.21,1.2,1.14,8.05,-.54],
    [46.23,-18.38,1.61,1.06,5.27,.49],[49.81,-18.13,1.32,1.07,7.24,.76]
  ])crag(x,z,rx,rz,h,lean,.16,false,true)

  // A strip of small painted leaves and lichen-covered scree follows
  // the foot of the rock, also softening the rim of the plunge pool.
  function verge(p:T.Vector3,r:number,flowers:boolean){
    const size=r*between(.76,1.33)
    p.y=w.ground(p.x,p.z)+size*.037
    rock.egg(p,[size,size*.47,size*.71],(_u,v)=>col(0x314755).lerp(col(0x8ca952),smooth(.36,1,v)),7,4)
    const root=p.clone().addScaledVector(up,.313*size)
    for(let i=0;i<12;i++){
      const a=2.399*i+.49*rng()
      const reach=size*between(.63,1.41)
      const q=root.clone().add(V(sin(a)*reach,reach*between(.094,.86),cos(a)*reach))
      blade(root,q,a,reach,i%3===0?0xcbd94d:i%3===1?0x6aaa46:0x68bf83)
    }
    if(flowers){
      for(let i=0;i<3;i++){
        const a=2.399*i,p=root.clone().add(V(r*.63*sin(a),r*between(.49,.96),r*.63*cos(a)))
        rock.stroke([root,p],.011,0x326535,3,1,1,false)
        for(let j=0;j<5;j++){
          const t=j*TAU/5,l=r*.247
          blade(p,p.clone().add(V(l*sin(t),l*(.35+.317*cos(t)),l*cos(t))),t,l,i%2?0xffa252:0xffffd7)
        }
      }
    }
  }
  for(let i=0;i<32;i++){
    const x=24.14+i*.377
    let z=-22
    for(let j=firstBlock;j<bounds.outside.length;j++){
      const p=bounds.outside[j],dx=x-p.x
      if(abs(dx)<p.r)z=Math.max(z,p.z+sqrt(p.r*p.r-dx*dx))
    }
    if(x<34.28&&z< -9.87)verge(V(x,0,z+between(-.03,.28)),between(.16,.42),i%5===1)
  }
  for(let i=0;i<22;i++){
    const a=mix(-1.97,1.736,i/21)
    const p=downstream(2.14*rim(a)*sin(a),0,2.24*rim(a)*cos(a))
    if(p.x<40.78||p.z< -9.4)verge(p,between(.158,.327),i%5===2)
  }

  // Young catchments show their coral insides at the waterline.
  for(const [x,z,r] of [[-1.32,.36,.276],[-.96,.64,.167],[1.19,.46,.323],[1.43,.88,.229],[.84,.8,.16]]){
    const origin=downstream(x,basin+.023,z),turn=rng()*TAU
    rock.sheet(22,3,(u,v)=>{
      const a=turn+u*TAU*.922
      return origin.clone().add(V(sin(a)*r*v,r*(.19+.087*cos(a*5))*v*v,cos(a)*r*v))
    },(u,v)=>col(0x267554).lerp(col(0xadc54e),v*.66+.146*cos(11*TAU*u)),undefined,true)
    if(r<.24)continue
    const heart=origin.clone().addScaledVector(up,.118)
    rock.stroke([origin,heart],.016,0x86ac34,5,1,1,false)
    for(let j=0;j<9;j++){
      const a=TAU*j/9,t=heart.clone().add(V(sin(a)*r*.46,.073+.034*sin(3*a),cos(a)*r*.46))
      oval(grass,heart,t,.047,up,-.017,0xed4f43,0xffe1b9,4)
    }
    rock.egg(heart.clone().addScaledVector(up,.037),[.053,.039,.052],0xffb422,9,4)
  }
  for(const p of garlands){
    if(rng()<.23)continue
    tassel(p,between(-.74,.48),between(.67,1.44))
  }

  // Broad discs leave a few isolated spurs uncovered. Extend the
  // nearest disc toward any exposed knee-to-eye-height vertex without
  // taking the same amount of walkable space from the whole perimeter.
  for(let i=0;i<cliffs.pos.length;i+=3){
    const x=cliffs.pos[i],y=cliffs.pos[i+1],z=cliffs.pos[i+2]
    if(y>3.12||y<.39)continue
    const base=w.ground(x,z)
    if(base<.044||y<base+.39||y>base+1.82)continue
    let min=Infinity,nearest=firstBlock
    for(let j=firstBlock;j<bounds.outside.length;j++){
      const p=bounds.outside[j],gap=Math.hypot(p.x-x,p.z-z)-p.r
      if(gap<min){nearest=j;min=gap}
      if(min<.102)break
    }
    if(min<.102)continue
    const p=bounds.outside[nearest],r=.53/(p.r+min)
    bounds.block(mix(x,p.x,r),mix(z,p.z,r),.539)
  }

  cliffs.build(w.root,slate(ink)).name='Blue slate'
  rock.build(w.root,'stone').name='Moss and crowns'
  const blades=grass.build(w.root,'leaves',false)
  blades.name='Rain catchments'
  const falls=water.build(w.root,springWater(clock,ink),false,false)
  falls.name='Spring and plunge pools'
  const mist=spray.build(w.root,spindrift(clock),false,false)
  mist.name='Cascade mist'
  mist.geometry.computeBoundingSphere()
  mist.geometry.boundingSphere!.radius+=1.5
  // Slate and moss form the skyline. Fine blades and drifting spray
  // can recede while the large sheet of falling water still reads.
  const mistFade=distanceFade(mist,37,52)
  const bladeFade=distanceFade(blades,45,69)
  const waterFade=distanceFade(falls,111,155)
  const center=downstream(0,mid,-3)
  return (t,_dt,eye)=>{
    clock.value=t
    const d=eye.distanceTo(center)
    mistFade(d)
    bladeFade(d)
    waterFade(d)
  }
}
