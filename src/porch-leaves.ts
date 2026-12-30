import * as T from 'three'
import {at,col,Draw,tint,V,type Hue,type Tone} from './shape.ts'
import {clamp,mix,smooth} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import {villagePaint} from './village-paint.ts'
import type {World} from './world.ts'

// The trade glass follows the pottery, lamp and sill colours in each home.
const stains=[
  {wood:0xa15031,sill:0x30746a,ink:0x143c3b,wall:0xffda96,rim:0xd54b33,gem:0x73e0d1},
  {wood:0x663e33,sill:0x364e6e,ink:0x16283e,wall:0xffebc5,rim:0xd66c39,gem:0x95def6},
  {wood:0x736445,sill:0x458774,ink:0x17433b,wall:0xffe7aa,rim:0xe67861,gem:0xc1ee8b},
  {wood:0x8f422d,sill:0x993d2e,ink:0x52292a,wall:0xffdaad,rim:0x35807e,gem:0xffc476}
]
type Stain=typeof stains[number]
type XY=[number,number]
const {sin,cos,PI,abs,pow}=Math
const brass=0xf0af54,cream=0xffecb5,copper=0xa2532e,bark=0x52282a
const dye=(a:Hue,b:Hue,t:number)=>col(a).lerp(col(b),clamp(t))
const gilt:Tone=(u,v)=>tint(brass,.85+.33*sin(PI*u)+.19*cos(PI*v))
const rail=.09,travel=1.04,span=.982
const plane:[number,number,number]=[0,0,1]

// Only the domed head of a pin is exposed. Two rolled edges meet
// a single pole, avoiding a buried hemisphere and collapsed triangles.
function pin(g:Draw,x:number,y:number,z:number,w:number,h:number,d:number,tone:Hue=brass){
  const n=w>.026?14:9,face=Math.sign(z)
  const centre=g.add(V(x,y,z+face*d),tint(tone,1.23))
  for(let i=0;i<n;i++){
    const a=2*PI*i/n,dx=cos(a),dy=sin(a)*face
    g.add(V(x+w*.79*dx,y+h*.79*dy,z+face*.75*d),tint(tone,.96+.27*dy-.18*dx))
    g.add(V(x+w*dx,y+h*dy,z-face*d),tint(tone,.54+.18*dy))
    const j=centre+1+2*i,k=centre+1+2*((i+1)%n)
    g.indices.push(centre,j,k)
    g.quad(j,j+1,k+1,k)
  }
}

// A folded shaving, returned into the wood along both edges.
function petal(g:Draw,x:number,y:number,end:XY,z:number,bow:number,r:number,face:number,a:Hue,b:Hue){
  const dx=end[0]-x,dy=end[1]-y,k=1/Math.hypot(dx,dy)
  g.sheet(4,10,(u,v)=>{
    const w=pow(sin(PI*(.004+.992*v)),.77)
    const offset=w*(r*(2*u-1)+bow)
    return [x+dx*v-dy*k*offset,y+dy*v+dx*k*offset,z+face*(.021*(1-abs(2*u-1))*w-.004)]
  },(u,v)=>tint(dye(a,b,v*.87),u<.5?.74:u===.5?1.78:.89))
}

// The two exterior cheeks are pocket covers. Their front surface is at
// +.23, behind the casing, leaving room for both sides of the hardware.
function casing(g:Draw,c:Stain){
  g.beam([-2.08,2.644,.123],[2.08,2.644,.123],.012,.224,bark,plane)
  g.beam([-2.08,.006,.09],[2.08,.006,.09],.005,.113,bark,plane)
  for(const z of [.044,.136])g.beam([-2.08,.009,z],[2.08,.009,z],.009,.01,brass,plane)
  for(const s of [-1,1]){
    const post=(x:number,lo:number,hi:number,z:number,w:number,d:number,tone:Hue)=>
      g.beam([s*x,lo,z],[s*x,hi,z],w,d,tone,plane,.23)
    post(2.071,.004,2.638,.127,.018,.229,bark)
    // Both faces of the pocket end at the same arch as the inner shell.
    // Arch courses taper to a thin flashing below the lintel.
    function profile(t:number,h:number):XY{
      // Four stations on the straight post, twenty-eight in the arch.
      if(t<.125)return [s*(span+h),t*16.16]
      const a=(t-.125)*PI/1.75,b=cos(a)
      const rise=.527*sin(a)+.059*pow(1-b,2.4)
      return [s*(span+h)*b,2.02+rise+h*(.16+.84*b*b)*sin(a)]
    }
    for(const z of [.014,.23,.254]){
      g.sheet(z===.254?5:1,32,(u,v)=>{
        const [x,y]=profile(v,0)
        return [mix(x,s*2.08,u),y,z]
      },(u,v,p)=>z===.014?bark:tint(c.wall,(.83+.17*sin(PI*u))*(.86+.13*sin(PI*v))*(p.y<.9?.63:1)))
      g.sheet(1,1,(u,v)=>[s*u*2.08,2.606+.044*v,z],z===.014?bark:c.wall)
    }
    const course=(a:number,b:number,z1:number,z2:number,base:Hue,tip:Hue)=>{
      g.sheet(32,1,(u,v)=>{
        const [x,y]=profile(u,mix(a,b,v))
        return [x,y,mix(z1,z2,v)]
      },(u,v)=>tint(v?tip:base,.81+.22*sin(PI*u)))
    }
    course(0,0,0,.014,bark,bark)
    course(0,0,.23,.286,bark,c.wood)
    course(0,.038,.286,.305,c.wood,cream)
    course(.038,.055,.305,.293,brass,copper)
    course(.055,.125,.293,.281,c.sill,c.ink)
    course(.125,.14,.281,.292,brass,cream)
    course(.14,.178,.292,.266,c.wood,bark)
    course(.178,.184,.266,.253,bark,bark)
    post(1.994,.004,2.65,.268,.158,.074,c.wood)
    post(1.915,.019,2.626,.281,.023,.028,brass)
    for(let j=0;j<5;j++)post(1.236+j*.149,.021,.835,.265,.149,.044,tint(c.sill,.74+.19*sin(j)))
    for(const [y,h,hue] of [[.063,.114,bark],[.184,.105,c.ink],[.787,.142,c.ink],[.873,.028,brass]]){
      g.beam([s*1.139,y,.282],[s*1.949,y,.282],h,.049,hue,plane,.25)
    }
    // A sprig above the skirting grows into an ogee in the spandrel.
    g.stroke([[s*1.34,.859,.256],[s*1.442,1.065,.257],[s*1.547,1.326,.259],
      [s*1.537,1.625,.255],[s*1.484,1.94,.257],[s*1.356,2.277,.256],[s*1.247,2.423,.257],[s*.855,2.633,.256]], [.034,.018,.028,.033,.01],c.wood,7,29)
    for(const [x,y,a,b,d] of [[1.442,1.065,1.821,1.399,.055],[1.547,1.326,1.273,1.641,-.063],
      [1.537,1.625,1.849,2.097,.089],[1.484,1.94,1.234,2.19,-.046],[1.356,2.277,1.753,2.494,.074]]){
      petal(g,s*x,y,[s*a,b],.256,s*d,.087,1,c.ink,c.sill)
    }
    for(const y of [.317,1.051,2.018])pin(g,s*1.072,y,.289,.031,.039,.018)
    pin(g,s*.858,2.602,.262,.046,.042,.016)
    for(let j=0;j<4;j++){
      const x=s*(1.31+j*.149)
      g.beam([x,.252,.285],[x,.696,.285],.011,.015,c.ink,plane)
      pin(g,x,.664,.29,.017,.017,.009)
    }
  }
}

// Light travels farther along the cut of an opal than across its
// rim. A small linear falloff shared by the panes also keeps their
// hand-cut shape and cool edge visible when the sun is down.
function lightThroughShell(){
  const n=32,ink=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=(i+.5)/n,v=(j+.5)/n,k=(j*n+i)*4
    const sparkle=Math.exp(-((u-.31)**2*75+(v-.72)**2*87))
    const l=.08+.77*pow(sin(PI*u),.7)*(.36+.64*sin(PI*v))+.34*sparkle
    ink[k]=255*clamp(l*(.41+.71*v))
    ink[k+1]=255*clamp(l*(.7+.34*v))
    ink[k+2]=255*clamp(l)
    ink[k+3]=255
  }
  const map=new T.DataTexture(ink,n,n)
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return map
}
let shellLight:T.DataTexture|undefined

// The meeting stile divides a single copper roundel. Work in a half disc
// so that no part of a design can catch on the other leaf as it slides.
function shell(g:Draw,glass:Draw,id:number,s:number,face:number,c:Stain){
  const cy=1.761
  function point(a:number,r:number,h:number){
    return V(s*(.018+.469*r*cos(a)),cy+.503*r*sin(a),face*h)
  }
  const band=(a:number,b:number,z1:number,z2:number,lo:Hue,hi:Hue,d=g)=>
    d.sheet(30,1,(u,v)=>point(PI*(u-.5),mix(a,b,v),mix(z1,z2,v)),(u,v)=>tint(v?hi:lo,.72+.42*u))
  band(1,.982,.02,.042,bark,c.wood)
  band(.982,.924,.042,.052,copper,cream)
  band(.924,.895,.052,.046,brass,copper)
  band(.895,.86,.046,.04,c.ink,c.ink)
  band(.86,.38,.04,.048,c.ink,dye(c.ink,c.sill,.57))
  band(.38,.015,.048,.052,dye(c.ink,c.sill,.57),c.ink)
  const mark=(x:number,y:number,z=.055)=>V(s*(.018+.469*x),cy+.503*y,face*z)
  const pearl=(u:number,v:number)=>dye(tint(c.gem,.31+.75*v),cream,.84*sin(PI*u)*sin(PI*v*.77))
  if(id===0){
    // Nao's scallop. The scalloped lip is cut against the dark backing.
    for(let j=0;j<4;j++){
      const ray=(u:number,v:number,z:number)=>{
        const a=(j+u)*.259,reach=1.133-.39*a*a+.087*sin(PI*u)
        return mark(reach*v*sin(a),-.45+reach*v*cos(a),z)
      }
      glass.sheet(6,7,(u,v)=>ray(.039+.929*u,.097+.9*v,.055+.003*sin(PI*u)),pearl)
      g.sheet(6,1,(u,v)=>ray(u,.97+.026*v,.059),gilt)
      g.sheet(1,1,(u,v)=>ray(.969+.031*u,.112+.858*v,.059),gilt)
    }
    g.sheet(4,1,(u,v)=>mark(.012+.28*u,-.41+.101*u-v*(.103+.069*u),.06),gilt)
  }else if(id===1){
    // Isao's watch compass. Split every point into sun and shadow facets.
    for(let j=-2;j<=2;j++){
      const a=j*PI*.25
      for(const side of [-1,1]){
        if(j*side===2)continue
        const r=j%2?.558:.818
        glass.sheet(3,4,(u,v)=>point(a+side*.379*u*(1-v*.972),mix(.187,r,v),.056),
          (u,v)=>tint(j%2?c.gem:cream,(side===s?.93:.46)+v*.35))
      }
    }
    for(let j=-5;j<=5;j++){
      const a=j*PI/12
      if(j%3)g.sheet(1,1,(u,v)=>point(a+.027*(u-.5),.733+.099*v,.054),gilt)
    }
    band(.202,.137,.058,.062,copper,cream)
    band(.137,.015,.062,.064,c.rim,c.gem,glass)
  }else if(id===2){
    // Rin's sprout. Two leaves shade the smaller seed under the midrib.
    for(const k of [0,1]){
      const bud=(u:number,v:number,z:number)=>{
        const flare=sin(PI*(.006+.988*v))
        return mark(.023+v*(k?.64:.503)-.157*flare*u,
          (k?-.42:-.076)+v*(k?.396:.667)+flare*(k?.304:.378)*(u-.57),z)
      }
      glass.sheet(6,9,(u,v)=>bud(u,v,.055),pearl)
      g.sheet(1,8,(u,v)=>bud(.453+.091*u,.04+.896*v,.059),gilt)
    }
    glass.sheet(5,6,(u,v)=>mark(u*(.017+.17*sin(PI*v)),.317+.435*v,.056),pearl)
    g.sheet(1,8,(u,v)=>mark(.011+(.26+.04*u)*v,-.584-.076*v+.203*v*v+.024*u,.059),gilt)
  }else{
    // A pair of unequal sails bowed out above the loft's painted tide.
    const luff=(u:number,v:number,z:number)=>{
      const billow=sin(PI*v)
      return mark(.046+u*(.017+.626*(1-v)+.184*billow*s),
        mix(-.24,s>0?.719:.431,v)+u*.128*(1-v),z)
    }
    glass.sheet(6,10,(u,v)=>luff(u,v,.055),(u,v)=>dye(pearl(u,v),cream,s>0?.63:.16))
    g.sheet(1,8,(u,v)=>luff(.917+.083*u,.007+.943*v,.059),gilt)
    g.sheet(7,1,(u,v)=>mark(.014+.669*u,-.297+.084*u*u-.151*v*(1-.96*u*u),.056),gilt)
    for(let k=0;k<2;k++)glass.sheet(7,1,(u,v)=>mark(.011+(.54-.19*k)*u,
      -.579-.105*k+.039*cos(PI*2*u)+.066*v,.055),pearl)
  }
  g.beam([s*.018,cy-.499,face*.049],[s*.018,cy+.499,face*.049],.033,.032,brass,plane,.24)
}

// A short bridge grip inside, a swinging shell pull at the street side.
// Keep the bridge low enough to clear the inside face of the pocket.
function grip(g:Draw,s:number,face:number,c:Stain){
  const x=.173*s
  g.beam([x,.838,.03*face],[x,1.232,.03*face],.126,.025,c.ink,plane,.46)
  for(const y of [.906,1.166]){
    pin(g,x,y,.043*face,.049,.053,.012)
    pin(g,x,y,.053*face,.029,.031,.011,copper)
  }
  if(face<0)g.stroke([[x,.906,-.049],[x,.947,-.058],[x,1.125,-.058],[x,1.166,-.049]],
    [.016,.011,.011,.016],gilt,8,12)
  else pin(g,x,.906,.061,.017,.017,.008,c.gem)
}

function leaf(root:T.Group,id:number,s:number,opal:T.MeshLambertMaterial,latch:T.MeshLambertMaterial,c:Stain){
  const panel=at(root,[0,0,rail]),wood=new Draw(),g=new Draw(),glass=new Draw()
  panel.name=s<0?'Port sliding leaf':'Starboard sliding leaf'
  // A dark backing closes the joints between the individual boards.
  // This keeps each bevel distinct when viewed along a sliding leaf.
  wood.beam([s*.496,.017,0],[s*.496,2.631,0],.821,.031,c.ink,plane,.07)
  for(let j=0;j<5;j++){
    const x=s*(.152+.172*j)
    wood.beam([x,.012,0],[x,2.636,0],.168,.048,tint(c.wood,.88+.144*cos(j*2.43+s)),plane,.48)
  }
  for(const [x,width] of [[.034,.068],[.97,.094]]){
    g.beam([s*x,.012,0],[s*x,2.636,0],width,.068,bark,plane,.21)
  }
  for(const [y,h,tone] of [[.102,.162,c.ink],[.733,.092,c.wood],[2.501,.207,c.ink]]){
    g.beam([s*.055,y,0],[s*.945,y,0],h,.062,tone,plane,.26)
  }
  for(const face of [-1,1]){
    for(const x of [.059,.932])g.beam([s*x,.028,face*.033],[s*x,2.596,face*.033],.016,.011,brass,plane)
    for(const y of [.147,.753,2.417]){
      g.beam([s*.068,y,face*.031],[s*.923,y,face*.031],.017,.013,brass,plane)
      for(const x of [.125,.874])pin(g,s*x,y-.044,face*.031,.017,.017,.008)
    }
    // Each owner mends the kick plate differently. Keep the planked
    // field calm so the roundel reads from the bridge.
    if(id===0){
      g.stroke([[s*.083,.563,face*.025],[s*.322,.349,face*.025],[s*.602,.321,face*.025],
        [s*.805,.442,face*.025],[s*.728,.588,face*.025],[s*.629,.55,face*.025],[s*.624,.475,face*.025]],
        [.019,.026,.017,.014,.009],c.ink,5,20,.61)
      petal(g,s*.198,.412,[s*.605,.637],face*.026,s*.084,.059,face,c.ink,c.sill)
      pin(g,s*.69,.446,face*.026,.043,.044,.02)
      pin(g,s*.69,.446,face*.042,.029,.029,.01,c.gem)
    }else if(id===2){
      for(let i=0;i<3;i++)petal(g,s*(.12+.189*i),.212,[s*(.406+.186*i),.666],
        face*.026,s*(-.079),.049,face,c.ink,c.sill)
      petal(g,s*.813,1.153,[s*.51,2.279],face*.026,s*(-.124),.029,face,c.ink,c.sill)
      petal(g,s*.717,1.826,[s*.823,2.185],face*.026,s*(-.017),.037,face,c.sill,c.gem)
    }else{
      const run=id===1?.622:.37
      for(const y of [.369,.558]){
        g.beam([s*(.943-run),y,face*.032],[s*.952,y,face*.032],.062,.014,c.ink,plane)
        for(const x of [.979-run,.873])pin(g,s*x,y,face*.041,.017,.017,.008,copper)
      }
    }
    // One tapered strap disappearing behind the weather moulding. The
    // rivets sit below the pull height on the inward face of the pocket.
    if(id!==2)for(const height of [1.036,2.147]){
      const end=id===1?.489:id===0?.572:.624
      g.sheet(5,2,(u,v)=>V(s*mix(end,.973,u),height+(v-.5)*(.029+.104*u*u),face*(.032+.005*sin(PI*v))),
        (u,v)=>tint(c.ink,.67+.56*v+.269*u))
      for(const x of [end+.074,.865])pin(g,s*x,height,face*.037,.016,.016,.007,brass)
    }
    shell(g,glass,id,s,face,c)
    grip(g,s,face,c)
  }
  wood.build(panel,'wood')
  g.build(panel,'paint')
  glass.build(panel,opal,false,true)
  const hook=at(panel,[s*.173,1.166,.061])
  hook.name='Hinged brass pull'
  const pull=new Draw()
  pull.ring([0,-.087,0],[0,0,1],.087,.013,gilt,30,7)
  pull.egg([0,-.172,.004],[.032,.043,.017],gilt,12,7)
  pin(pull,0,-.174,.015,.022,.03,.009,c.gem)
  pull.build(hook,latch,false,true)
  return {panel,hook}
}

/** Root is at the centre of the sill, with local +Z facing the street.
 * Collision and the eased opening progress belong to the threshold. */
export function porchLeaves(w:World,id:number,root:T.Group){
  const c=stains[id]
  const surround=new Draw()
  casing(surround,c)
  surround.build(root,'paint').name='Pocket covers and arched reveal'
  const latch=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:brass,emissiveIntensity:0})
  const opal=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:c.gem,
    emissiveMap:shellLight??=lightThroughShell(),emissiveIntensity:.027})
  const left=leaf(root,id,-1,opal,latch,c),right=leaf(root,id,1,opal,latch,c)
  villagePaint(root)
  const centre=V()
  let hover=0,last=0
  return (open:number,time:number,focus:boolean)=>{
    const a=clamp(open)
    left.panel.position.x=-travel*a
    right.panel.position.x=travel*a
    const dt=clamp(time-last,0,.1)
    last=time
    const reached=focus&&w.camera.position.distanceToSquared(root.getWorldPosition(centre))<18
    hover+=((reached?1:0)-hover)*(1-Math.exp(-dt*(reached?11:7)))
    const glide=4*a*(1-a)
    // The pivot is bolted to the leaf. Limit the swing so the brass
    // clears the front of its pocket even if focus stays on the door.
    left.hook.rotation.x=right.hook.rotation.x=-.175*hover-.069*glide
    const pulse=.89+.11*sin(3.41*time+id)
    const evening=smooth(.27,.91,skyPhase.value)
    opal.emissiveIntensity=.027+.437*evening+pulse*(.423*hover+.149*glide)
    latch.emissiveIntensity=.069*evening+.169*hover
  }
}
