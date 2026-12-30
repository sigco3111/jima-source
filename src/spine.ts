import {airlight} from './airlight.ts'
import {time} from './paint.ts'
import {penumbra} from './shade.ts'
import * as T from 'three'
import {atmosphere,lightDirection,skyPhase} from './atmosphere.ts'
import {Draw,V,col,tint,material} from './shape.ts'
import {clamp,mix,noise,random,smooth,sample,TAU} from './math.ts'
import {isHavenCoast} from './map.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'

const {sin,cos,abs,PI,pow,sqrt}=Math
const high=V(0,1,0)

/** The same two coordinates describe the cleavage of a spire and the
 * beds curling over the gate. These stay in the stone as the eye moves.
 * A separate world-space wash breaks the bands where the rock has spalled. */
function basalt(small:boolean){
  const source=random(73679),paper=new Uint8Array(128*128*4)
  for(let i=0;i<paper.length;i++)paper[i]=source()*256
  const ink=new T.DataTexture(paper,128,128)
  ink.generateMipmaps=true
  ink.minFilter=T.LinearMipmapLinearFilter
  ink.magFilter=T.LinearFilter
  ink.wrapS=ink.wrapT=T.RepeatWrapping
  ink.needsUpdate=true
  return new T.ShaderMaterial({
    vertexColors:true,lights:true,side:T.DoubleSide,defines:small?{POCKET:1}:{},
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),uClock:time,uHour:skyPhase,sun:{value:lightDirection},ink:{value:ink}},
    vertexShader:`
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 world,plane,hue;
      varying vec2 slab;
      void main(){
        vec4 worldPosition=modelMatrix*vec4(position,1.);
        vec4 mvPosition=viewMatrix*worldPosition;
        vec3 transformedNormal=normalMatrix*normal;
        #include <shadowmap_vertex>
        world=worldPosition.xyz;
        plane=normal;
        hue=color;
        slab=uv;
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
      uniform sampler2D ink;
      varying vec3 world,plane,hue;
      varying vec2 slab;
      vec3 paper(vec2 p){return texture2D(ink,p/128.).rgb-.5;}
      void main(){
        vec3 N=normalize(plane);
        vec2 q=slab;
        vec2 xy=world.xz+vec2(.482,.918)*world.y;
        vec3 broad=paper(xy*.897);
        vec3 run=paper(q*vec2(.94,2.85)+broad.xy*.76);
        vec3 chip=paper(q*vec2(2.09,6.24)+run.yz*.28+broad.yz*.5);
        vec3 hair=paper(xy*vec2(16.37,23.5)+run.xy*.74);
        #ifndef POCKET
          hair+=paper(q*vec2(29.03,41.62))*.58;
        #endif
        float distanceToEye=length(cameraPosition-world);
        float soft=1.-smoothstep(17.,58.,distanceToEye);
        float bristle=dot(hair,vec3(.57,.49,.29))*soft;
        float shade=islandShadow();
        float lean=dot(N,sun)+.29*run.r+.29*chip.g+.123*bristle;
        float light=shade*(smoothstep(-.019,.134,lean)*.671+.329*smoothstep(-.22,.93,lean));
        // Narrow, paired strokes of dark mineral and exposed chalk.
        float fold=q.y*1.087+.338*run.x+.381*broad.z+.103*chip.y+.047*bristle;
        float grain=abs(fract(fold)-.53);
        float breakage=smoothstep(-.32,.06,run.y+.33*chip.y+.38*broad.y);
        float seam=(1.-smoothstep(.019,.075,grain))*breakage;
        float edge=(1.-smoothstep(.032,.097,abs(fract(fold)-.41)))*breakage;
        float fracture=abs(run.z+.21*broad.z-.108+.071*bristle);
        float slit=(1.-smoothstep(.012,.047,fracture))*smoothstep(-.028,.153,chip.r);
        float hairline=abs(fract(3.36*fold+.583*chip.b)-.51);
        float hairCut=(1.-smoothstep(.004,.039,hairline))*smoothstep(.106,.237,.62*chip.y+.38*run.y);
        float splinter=dot(run,vec3(.23,.63,.38))+.37*chip.y+.19*bristle;
        float exposed=smoothstep(.126,.204,splinter+.073*lean);
        float chalk=smoothstep(.266,.876,hue.r+.081*bristle+.395*broad.r+.247*chip.r+.174*exposed);
        vec3 dark=mix(vec3(.02,.046,.141),vec3(.135,.237,.461),chalk);
        vec3 pale=mix(vec3(.098,.165,.303),vec3(.956,.741,.412),chalk);
        vec3 c=mix(dark,pale,light);
        c*=hue.b*(.83+.257*exposed+.247*chip.z+.27*bristle+.241*broad.r);
        c*=1.-.34*smoothstep(.147,.246,-splinter);
        c+=edge*vec3(.263,.184,.079)*(.1+.9*light);
        c*=1.-min(.8,(.59*seam+.34*slit)*(.74+.26*soft)+hairCut*.466*soft);
        // Lichen grows across the seams and spills down from the crests.
        float carpet=hue.g+.374*chip.x+.321*run.y+.149*bristle;
        float moss=smoothstep(.412,.528,carpet);
        float bloom=smoothstep(.236,.397,chip.g+.252*broad.g+.261*bristle);
        vec3 fern=mix(vec3(.018,.117,.099),vec3(.168,.356,.038),light);
        fern=mix(fern,mix(vec3(.083,.243,.108),vec3(.588,.672,.074),light),smoothstep(.45,.92,carpet));
        fern*=hue.b*(.95+.479*run.g+.571*chip.z+.381*bristle);
        c=mix(c,fern,moss);
        c=mix(c,vec3(.854,.771,.189),bloom*light*smoothstep(.362,.84,carpet)*.78);
        c*=.919+.081*smoothstep(.0,.65,N.y);
        c*=mix(vec3(1.),mix(vec3(.534,.257,.459),vec3(1.17,.698,.322),light),sunsetAmount());
        c=mix(c,c*mix(vec3(.058,.133,.263),vec3(.172,.359,.609),light)+vec3(.004,.013,.038),nightAmount());
        c=cloudWash(c,world,sun,uClock,.79);
        c=islandAir(c,world,sun);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
}

const signed=(x:number,k:number)=>Math.sign(x)*pow(abs(x),k)
const stone=(chalk:number,moss:number,light:number)=>new T.Color(chalk,moss,light)
const wind=V(.89,0,.456).normalize()
const front=V(-wind.z,0,wind.x)
const point=(x:number,y:number,z:number)=>V(46.1,y,-20.26).addScaledVector(wind,x).addScaledVector(front,z)
const seedling=0x1b6256

/** Three short sections let the renderer drop the parts of the ridge
 * behind the walker. A second index range preserves the skyline when
 * the flowers and fine, hanging leaves grow too small to see. */
export function spine(w:World,bounds:Boundaries,small:boolean):Update{
  const rock=basalt(small),leaves=material('leaves')
  const sections=Array.from({length:3},()=>({body:new Draw(),bloom:new Draw(),detail:new Draw(),far:[] as number[]}))
  let section=sections[0]
  const rand=random(190847),between=(a:number,b:number)=>mix(a,b,rand())
  const first=bounds.outside.length,bank=isHavenCoast()

  // The coarse pass reuses the same positions, seams and smooth normals.
  // Keep the final row and column so both resolutions have a closed rim.
  function distant(n:number,m:number,reverse=false){
    const first=section.body.count,stride=n+1
    for(let j=0;j<m;j+=2)for(let i=0;i<n;i+=2){
      const a=first+j*stride+i,b=a+Math.min(2,n-i)
      const c=first+Math.min(j+2,m)*stride+i,d=c+(b-a)
      if(reverse)section.far.push(a,c,b,c,d,b)
      else section.far.push(a,b,c,b,d,c)
    }
  }

  // Give each leaf a raised central rib and two differently lit sides.
  function frond(d:Draw,p:T.Vector3,q:T.Vector3,half:number,arch:number,face:T.Vector3,c:number,n=3){
    const dir=q.clone().sub(p)
    const side=V().crossVectors(dir,face).normalize()
    const normal=V().crossVectors(side,dir).normalize()
    const low=col(seedling),tip=col(c)
    d.sheet(2,n,(u,v)=>{
      const r=half*pow(Math.max(0,sin(PI*pow(v,.91))),.79)
      return p.clone().addScaledVector(dir,v).addScaledVector(side,r*(2*u-1+.1*sin(v*TAU)))
        .addScaledVector(normal,arch*4*v*(1-v)+r*(.36-.68*abs(u-.5)))
    },(u,v)=>low.clone().lerp(tip,smooth(0,.82,v)).multiplyScalar(u===.5?1.27:u<.5?.73:1.01))
  }
  const flex=(d:Draw,start:number,p:T.Vector3,h:number)=>{
    for(let j=start;j<d.count;j++)d.uv[j*2+1]=smooth(0,h,abs(d.pos[j*3+1]-p.y))
  }

  function fiddle(p:T.Vector3,h:number,sign:number,spin:number){
    const d=section.bloom,start=d.count
    const reach=V(cos(spin)*sign,0,sin(spin)*sign),side=V(-sin(spin),0,cos(spin))
    // Continue the long stem as an unwinding spiral in a tilted plane.
    const line=(t:number)=>{
      const k=Math.min(t/.427,1),a=Math.max(0,(t-.427)/.573)*2.37*PI
      const r=.349*(1-.827*a/(2.37*PI))
      const x=.349-r*cos(a)-.079*sin(PI*k)+.124*k
      return p.clone().addScaledVector(reach,x*h).addScaledVector(side,h*(.117*k+.076*sin(a*.47)))
        .addScaledVector(high,h*(.69*k+r*sin(a)))
    }
    const coords=Array.from({length:32},(_,i)=>line(i/31))
    d.stroke(coords,t=>h*(.014+.023*pow(1-t,.76)+.009*sin(t*PI)),
      (u,v)=>tint(col(0x37703e).lerp(col(0xe2d952),smooth(.13,.92,v)),.94+.26*cos(u*TAU*3)),small?6:8,small?28:39)
    const count=small?9:13
    for(let j=0;j<count;j++){
      const k=.079+j/count*.61,root=line(k),a=Math.max(0,(k-.427)/.573)*PI*2.37
      for(const s of [-1,1]){
        const len=between(.204,.341)*h*(1.1-.62*k)
        const q=root.clone().addScaledVector(side,s*len*.748)
          .addScaledVector(reach,len*(.821*s-.46*cos(a))).addScaledVector(high,len*(.324+.49*sin(a)))
        frond(d,root,q,len*.198,len*.289,upward(s,spin),s>0?0xc6d94e:0x74b751,small?3:4)
      }
    }
    d.egg(line(.992),[h*.031,h*.047,h*.033],0xffae4d,7,4)
    flex(d,start,p,h)
  }
  const upward=(s:number,a:number)=>V(-s*.31*sin(a),1,s*.36*cos(a))

  function trail(p:T.Vector3,len:number,tilt:number){
    const d=len>2?section.bloom:section.detail,start=d.count,phase=rand()*TAU
    const stem=(t:number)=>p.clone().add(V(.093*(sin(phase+t*6)-sin(phase))+tilt*t,-t*len,.16*sin(t*3.8)))
      .addScaledVector(front,.49*smooth(0,.34,t))
    d.sheet(1,9,(u,v)=>stem(v).addScaledVector(wind,(u-.5)*(.091-.054*v)),0x305b42)
    const count=Math.ceil(len*3.35)
    for(let i=0;i<count;i++){
      const t=(i+.13)/count,s=i%2?1:-1
      const base=stem(t),r=between(.238,.413)*(1-.52*t)
      const q=base.clone().addScaledVector(wind,s*r).addScaledVector(high,-r*.73).addScaledVector(front,.084)
      frond(d,base,q,.42*r,.26*r,V(.07,.89,.84),i%3?0x99c83a:0xe6df5e,3)
    }
    if(rand()>.44)d.egg(stem(1),[.061,.117,.064],0xffb149,6,4)
    flex(d,start,p,len)
  }

  function copse(p:T.Vector3,r:number){
    const d=section.bloom,phase=TAU*rand()
    d.egg(p,[r,.48*r,.82*r],(u,v)=>tint(col(0x154c46).lerp(col(0xafca38),smooth(.33,.86,v)),.89+.18*cos(6*TAU*u+phase)),
      small?6:8,small?3:4,undefined,(q,u,v)=>q.multiplyScalar(1+.125*sin(u*TAU*3+phase)+.086*sin(u*TAU*5+5*v)))
    const count=small?4:7
    for(let i=0;i<count;i++){
      const a=i*2.4+phase,b=between(.21,1.16)
      const start=p.clone().addScaledVector(V(cos(a)*cos(b),.51*sin(b),.8*sin(a)*cos(b)),r*.91)
      const end=start.clone().addScaledVector(V(cos(a),between(.05,.87),sin(a)),r*between(.29,.71))
      frond(section.detail,start,end,.117*r,.172*r,high,i%3?0xc4cd38:0xffe782,2)
    }
  }

  // A continuous arch, swept along a slightly buckled centre line. The
  // outer bank and the soffit belong to the same mesh. The ribs follow
  // the bend all the way down to the two separate footprints.
  function gate(){
    section=sections[1]
    // The west pier shares a bank with the first gallery. Taper only
    // its north face back into the hillside, leaving air at the eaves
    // (z = -25.1), and keep the pass and the crown as drawn.
    const setback=(x:number,y:number,z:number)=>{
      if(!bank||z>=-21.4||y>23.5)return z
      const d=-21.4-z,depth=4+.52*sin(x*1.26-y*.18)+.26*cos(2.32*x+y*.49)
      return z+smooth(23.5,16.1,y)*d*d/(depth+d)
    }
    const rail=new T.CatmullRomCurve3([
      V(-11.48,3.5,-.36),V(-11.64,11.99,-.23),V(-10.47,16.71,.23),
      V(-8.03,20.27,.73),V(-5.26,21.94,.51),V(-1.57,22.68,-.216),
      V(2.34,21.63,-.32),V(5.29,19.14,-.02),V(7.98,16.18,.17),
      V(9.51,12.21,.22),V(10.21,6.54,.08),V(10.71,-1.24,-.095)
    ])
    const thick=[4.78,4.17,3.286,2.87,2.387,1.783,1.946,2.371,2.813,3.044,3.413,3.91]
    const depth=[3.98,3.84,3.72,3.24,2.741,2.188,2.484,2.93,3.15,3.29,3.39,3.46]
    const n=small?32:48,m=small?55:88
    const frame=Array.from({length:m+1},(_,i)=>{
      const t=i/m,p=rail.getPoint(t),d=rail.getTangent(t)
      const up=V(-d.y,d.x,0).normalize()
      return {p,up,r:sample(thick,t),w:sample(depth,t)}
    })
    const arch=(u:number,v:number)=>{
      const a=TAU*(u-.5),i=Math.round(v*m),{p,up,r,w}=frame[i]
      const s=signed(sin(a),.773),f=signed(cos(a),.793)
      const ridges=.076*cos(6*a+sin(v*14))+.071*sin(9*a+.27*sin(v*33))+.041*cos(13*a+v*5)
      const grain=.029*noise(s*8+v*3,f*5+v*44)+.023*noise(13*f+v*51,17*s)
      const scale=1+ridges+grain
      const edge=r*s*scale+.147*sin(32*v+s*3.8)+.069*sin(57*v+s*7)
      const q=point(p.x+up.x*edge,p.y+up.y*edge,p.z+w*f*scale)
      q.z=setback(q.x,q.y,q.z)
      return q
    }
    distant(n,m,true)
    section.body.sheet(n,m,arch,(u,v,p)=>{
      const a=TAU*(u-.5),peak=sin(a)*frame[Math.round(v*m)].up.y
      const moss=smooth(.112,.606,peak+.37*noise(p.x*.66,p.z*.743)+.143*cos(87*v))
      const mineral=.422+.171*sin(a*4+.69*sin(v*36))+.218*noise(p.x*.57,p.y*.43)
      return stone(mineral,moss,.97+.219*peak+.128*cos(7*a+v*5.1))
    },(u,v)=>[v*47,(u-.5)*15+.39*sin(18*v)+.17*cos(25*v+u*7)],true)

    for(const v of [.079,.159,.875,.952]){
      const i=Math.round(v*m),f=frame[i],a=point(f.p.x,0,f.p.z)
      const r=Math.min(f.w,f.r)*.932
      const near=setback(a.x,f.p.y,a.z-r),far=setback(a.x,f.p.y,a.z+r)
      bounds.block(a.x,(near+far)*.5,(far-near)*.5)
    }
    for(let i=0;i<32;i++){
      const v=.236+.552*i/31
      const p=arch(between(.561,.761),v)
      copse(p,between(.39,.917))
      if(i%3===1){
        const lip=arch(between(.469,.518),v)
        copse(lip,between(.39,.69))
        trail(lip,between(1.47,4.13),between(-.34,.43))
      }
    }
    for(const [v,h,s] of [[.331,3.53,-1],[.362,2.12,1],[.492,1.87,-1],[.641,3.19,1],[.678,2.13,1]]){
      const p=arch(.735,v).addScaledVector(high,-.146)
      fiddle(p,h,s,between(-.3,.62))
    }
  }

  type Pillar=[x:number,z:number,rx:number,rz:number,top:number,lean:number,sweep:number]
  function needle([x,z,rx,rz,top,lean,sweep]:Pillar){
    const phase=x*1.715+z*.682,large=rx>2.1,spur=rx<1.45
    const n=large?(small?22:32):(small?14:spur?18:22)
    const m=large?(small?17:25):(small?12:spur?14:17)
    const floor=w.ground(x,z)
    // Extending the buried end past the lowest point of the apron
    // keeps a spire planted even on the steeper side of the pass.
    let bottom=floor-1
    for(let i=0;i<12;i++){
      const a=TAU*i/12
      bottom=Math.min(bottom,w.ground(x+rx*1.28*sin(a),z+rz*1.28*cos(a))-1.2)
    }
    const radius=[1.117,1.04,1.114,1.046,1.024,.99,.96,.897,.817,.746,.657,.575,.472,.315,0]
    const tip=(u:number,v:number)=>{
      const a=TAU*(u-.5),f=.81+.13*cos(phase)
      const dx=signed(sin(a),f),dz=signed(cos(a),f)
      const striation=.062*sin(a*4+phase+v*2.3)+.054*cos(a*7+v*.896)+.03*sin(a*11-v*2.38+phase)
      const chips=.053*noise(3*dx+phase+v*3.1,4*dz+v*8.92)+.036*sin(v*21+phase+dx*2.07)
      const t=v+sin(PI*v)*(.029*cos(a*2+v*3.7)+.021*sin(phase+a))
      const r=sample(radius,t)*(1+striation+chips)
      const curve=t*t*(1.626-.626*t)
      const X=x+lean*curve+rx*(dx*r+.136*sin(PI*t)*cos(phase))
      const Z=z+sweep*curve+rz*(dz*r+.117*sin(PI*t)*sin(phase))
      const lift=.182*sin(3*a+phase)+.24*dx+.108*cos(8*a+phase)
      return V(X,mix(bottom,top,t)+lift*r,Z)
    }
    const hue=(u:number,v:number,p:T.Vector3)=>{
      const a=TAU*(u-.5)
      const face=.164*sin(a*4+phase)+.071*cos(11*a+v*4.2)+.117*noise(p.x*.81,p.y*.44)
      const moss=smooth(.69,.915,v+.157*noise(p.x,p.z)+.074*sin(a*6+phase))
      const damp=1-smooth(floor-1,floor+2.45,p.y)
      return stone(.292+face+.166*v,moss,1-.307*damp+.132*sin(a*5+phase+v*4.7))
    }
    distant(n,m)
    section.body.sheet(n,m,tip,hue,(u,v)=>{
      const a=TAU*(u-.5),along=PI*(rx+rz)*(u-.5)
      const rise=(top-bottom)*v
      return [along+.239*rise+phase,rise*.569-along*.287+.26*sin(v*5+phase+a)]
    })
    const t=clamp((floor+.74-bottom)/(top-bottom))
    const axis=t*t*(1.626-.626*t)
    bounds.block(x+lean*axis,z+sweep*axis,Math.min(rx,rz)*1.056)
    const count=large?7:3
    for(let i=0;i<count;i++){
      const u=i/count+between(.012,.1)
      const p=tip(u,between(.817,.969))
      copse(p,Math.min(rx,rz)*between(.185,.393))
      if(i===Math.floor(count*.5)&&large)trail(tip(u,.83),between(1.51,3.69),between(-.37,.27))
    }
    if(large&&cos(phase)>.42)fiddle(tip(.49,.98).addScaledVector(high,-.197),between(1.68,3.46),cos(phase*3)<0?-1:1,between(-.31,.59))
  }

  function pillars(id:number,list:Pillar[]){
    section=sections[id]
    for(const p of list)needle(p)
  }

  // The west face is steepest on the landward side. Long, leaning
  // splinters peel away from the high bank toward the west beach.
  pillars(0,[
    [19.96,-17.68,1.89,2.37,10.91,.91,.38],
    [22.64,-13.88,2.95,3.38,15.37,1.77,-.74],
    [25.18,-18.07,3.02,3.64,19.71,2.38,.36],
    [27.97,-13.84,4.07,4.38,23.17,2.39,-.86],
    [31.18,-16.37,3.48,3.65,28.32,2.98,.61],
    [34.11,-19.77,3.55,3.72,21.07,.94,-.78],
    [31.66,-21.54,2.23,2.66,16.87,-.33,.55],
    [21.56,-9.64,2.54,2.17,10.64,1.08,-.62],
    [24.24,-10.36,2.48,2.68,14.52,1.87,-.42],
    [26.93,-8.61,2.29,2.45,17.89,1.15,-.49],
    [29.64,-9.54,3.09,3.41,20.26,2.57,-.61],
    [32.93,-10.93,3.02,3.34,18.79,1.71,-1.18],
    [35.74,-13.16,2.41,2.71,16.92,-.91,-1.12],
    [37.23,-10.14,1.73,2.14,11.53,-.83,.19],
    [38.32,-15.32,1.62,1.87,14.48,.37,-.33]
  ])
  gate()
  pillars(1,[
    [35.18,-22.89,2.64,bank?1.65:2.51,17.51,1.67,.47],
    [37.49,-20.32,2.23,2.61,17.67,-.54,-.88],
    [53.88,-17.58,2.71,2.84,14.58,1.18,-.32],
    [56.46,-15.77,2.54,2.77,16.37,1.57,-.13],
    [53.06,-14.16,1.46,1.37,9.28,1.12,.045]
  ])
  pillars(2,[
    [56.61,-20.65,3.36,3.04,18.79,1.97,.05],
    [59.64,-20.02,3.17,3.55,21.57,2.41,-.82],
    [62.89,-21.34,2.92,3.23,17.66,1.86,-.59],
    // The last fins turn in above the coast. Their buried feet and
    // exposed shoulders both clear the orchard lane on the other side.
    [64.07,-19.41,2.14,3.34,13.52,.83,-.77],
    [64.68,-16.58,1.49,2.46,9.37,.69,-.31],
    [58.78,-15.57,2.61,2.88,13.91,1.16,-.63],
    [61.43,-15.34,2.97,3.31,15.74,.82,-.16],
    [63.79,-14.25,2.21,2.53,10.23,.68,-.57],
    [64.93,-12.48,1.48,1.62,6.56,.72,-.62]
  ])
  // The last exposed fins stagger down the steep meadow facing the ride.
  pillars(0,[
    [19.96,-8.61,1.29,1.37,8.13,.85,-.38],
    [23.13,-7.23,1.311,1.27,11.89,1.16,-.353],
    [34.79,-7.38,1.33,1.37,13.81,.75,-.56],
    [37.07,-7.24,1.366,1.21,10.87,.25,-.52]
  ])
  pillars(1,[
    [53.72,-12.85,1.418,1.27,8.33,.89,-.78],
    [58.83,-13.74,1.35,1.37,9.36,.61,-.39]
  ])
  pillars(2,[[64.96,-12.86,1.36,1.37,7.94,.52,-.46]])

  const levels:{face:T.Mesh,full:T.BufferGeometry,coarse:T.BufferGeometry,mesh:T.Mesh,count:number,detailed:boolean}[]=[]
  for(const {body,bloom,detail,far} of sections){
    // Fit any exposed shoulders left outside the central discs, including
    // the lower rim of the arch on the steeply rising north approach.
    for(let i=0;i<body.pos.length;i+=3){
      const x=body.pos[i],y=body.pos[i+1],z=body.pos[i+2]
      if(y<0||y>17.6)continue
      const base=w.ground(x,z)
      if(base<.04||y<base-.12||y>base+2.68)continue
      let best=Infinity,closest=first
      for(let j=first;j<bounds.outside.length;j++){
        const p=bounds.outside[j],gap=sqrt((x-p.x)**2+(z-p.z)**2)-p.r
        if(gap<best){best=gap;closest=j}
        if(best<.077)break
      }
      if(best<.077)continue
      const p=bounds.outside[closest],r=1.39/(p.r+best)
      const cz=mix(z,p.z,r)
      bounds.block(mix(x,p.x,r),cz,Math.min(1.586,-5.06-cz))
    }
    const face=body.build(w.root,rock)
    face.name='The horn gate · folded stone'
    const full=face.geometry,coarse=new T.BufferGeometry()
    full.computeBoundingSphere()
    for(const [k,a] of Object.entries(full.attributes))coarse.setAttribute(k,a)
    coarse.setIndex(far)
    coarse.boundingSphere=full.boundingSphere
    const count=bloom.indices.length,offset=bloom.count
    bloom.pos.push(...detail.pos)
    bloom.uv.push(...detail.uv)
    bloom.colors.push(...detail.colors)
    for(const i of detail.indices)bloom.indices.push(offset+i)
    const mesh=bloom.build(w.root,leaves,false)
    mesh.name='The horn gate · croziers'
    mesh.geometry.computeBoundingSphere()
    mesh.geometry.boundingSphere!.radius+=.2
    levels.push({face,full,coarse,mesh,count,detailed:true})
  }
  return (_time,_dt,eye)=>{
    for(const level of levels){
      const g=level.mesh.geometry
      const range=(small?31:45)+(level.detailed?2:0)
      const near=level.full.boundingSphere!.center.distanceToSquared(eye)<range*range
      if(near!==level.detailed){
        level.face.geometry=near?level.full:level.coarse
        g.setDrawRange(0,near?Infinity:level.count)
        level.detailed=near
      }
    }
  }
}
