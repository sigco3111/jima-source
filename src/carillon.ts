import {airlight} from './airlight.ts'
import {skyline} from './haven-distance.ts'
import * as T from 'three'
import {Draw,V,at,col,tint,material,type Hue} from './shape.ts'
import {oval,rosette} from './botany.ts'
import {clamp,mix,random,sample,smooth,TAU} from './math.ts'
import {lightDirection,skyPhase,atmosphere} from './atmosphere.ts'
import {atShrine,chimes,shrine} from './plaza.ts'
import type {Action,Update,World} from './world.ts'
import type {Boundaries} from './walk.ts'

const {PI,cos,sin,abs,max,min,sqrt,exp}=Math
const brass=0xe49a43, gold=0xffca5c, honey=0xb8612d, ivory=0xffefbb
const jade=0x467c63, teal=0x246761, ember=0xd84430, bark=0x6d382b
const up=V(0,1,0), front=V(0,0,1)
const colors=[
  {name:'WING',glaze:0xfffae3,deep:0x8fb1cf,ink:0x394878,dye:0x888bc1,flare:0xc8eaff},
  {name:'SUN',glaze:0xffcf4e,deep:0xc9621e,ink:0x983427,dye:0xcf4423,flare:0xffc344},
  {name:'WAVE',glaze:0x43d8ca,deep:0x176273,ink:0x13516c,dye:0x1a8e88,flare:0x52fcde}
]
const order=[2,0,1]
type Point2=[number,number]
type Inlay={outline:Point2[],dye:number}
const plus=(p:T.Vector3,x=0,y=0,z=0)=>p.clone().add(V(x,y,z))
const arc=(n:number,f:(t:number)=>Point2)=>Array.from({length:n+1},(_,i)=>f(i/n))
const curve=(n:number,f:(t:number)=>T.Vector3)=>Array.from({length:n+1},(_,i)=>f(i/n))
const circle=(x:number,y:number,r:number,n=16)=>arc(n,t=>[x+r*cos(t*TAU),y+r*sin(t*TAU)]).slice(0,-1)

// The same cut patterns are used for the brass dies and the cabin clue.
// Coordinates are Cartesian with a unit radius and the quill points up.
function emblem(id:number) {
  const shapes:Inlay[]=[]
  function add(dye:number,outline:Point2[]){shapes.push({dye,outline})}
  function stroke(dye:number,f:(t:number)=>Point2,w:(t:number)=>number){
    const edge=(s:number)=>arc(22,t=>{
      const [x,y]=f(t), [x1,y1]=f(t-.001), [x2,y2]=f(t+.001)
      const d=s*w(t)/Math.hypot(x2-x1,y2-y1)
      return [x+(y1-y2)*d,y+(x2-x1)*d]
    })
    add(dye,[...edge(1),...edge(-1).reverse()])
  }
  if(id===0){
    const quill=(t:number):Point2=>[-.59+.809*t+.261*t*t,-.648+1.319*t+.153*sin(t*PI)]
    const feather=(t:number,side:number,w:number):Point2=>{
      const [x,y]=quill(t)
      return [x-side*.748*w,y+side*.674*w]
    }
    for(const side of [-1,1]){
      const outline:Point2[]=[]
      for(let k=0;k<=36;k++){
        const t=.193+.802*k/36
        const span=(side===1?.331:.286)*Math.pow(max(0,sin(PI*Math.pow(k/36,.808))),.697)
        if([10,17,24,29].includes(k)){
          outline.push(feather(t-.019,side,span),feather(t-.112,side,.069),feather(t+.023,side,span))
        }else outline.push(feather(t,side,span))
      }
      for(let i=0;i<=12;i++)outline.push(feather(.987-.78*i/12,side,.016))
      add(side>0?0xfffeeb:0xb3ddf7,outline)
    }
    stroke(0xffd579,quill,t=>.043-.029*t)
    add(ivory,circle(-.586,-.648,.046,8))
  }else if(id===1){
    for(let i=0;i<8;i++){
      const a=i*PI/4, r=i%2?.724:.862
      const p=(t:number,w:number):Point2=>[cos(a)*t-sin(a)*w,sin(a)*t+cos(a)*w]
      add(0xffda64,[p(.488,0),p(.581,.108),p(r,0),p(.581,-.108)])
    }
    add(0xffc03d,circle(0,0,.419,28))
    add(0xfff6a8,circle(-.024,.042,.303,24))
    add(0xfffef0,circle(-.102,.148,.103))
  }else{
    // Curl over a second, darker swell. A hole of night enamel shows
    // through the crest and keeps it legible even as a very small stamp.
    const spiral=(t:number):Point2=>{
      const a=-.977+5.404*t,r=.086+.521*t*t
      return [.229+r*cos(a),.082+r*sin(a)]
    }
    stroke(0x54e5dc,spiral,t=>.036+.158*t)
    add(0x5edbd6,[[-.814,-.309],[-.638,-.267],[-.452,-.074],[-.335,.173],[-.178,.363],
      [.018,.39],[.064,.283],[-.083,.101],[-.132,-.149],[.037,-.362],[.275,-.566],[-.197,-.639],[-.577,-.501]])
    stroke(0xfff9d7,t=>[-.617+.994*t,-.517+.104*sin(t*TAU+.23)],()=>.048)
    stroke(0xd9fff1,t=>[.026+.365*cos(2.97-2.627*t),.146+.292*sin(2.97-2.627*t)],t=>.049+.042*sin(t*PI))
    for(const [x,y,r] of [[-.47,.413,.079],[-.239,.621,.102],[.092,.704,.063],[.584,-.264,.086]]){
      add(0xe6fff1,circle(x,y,r,10))
    }
  }
  return shapes
}
const dies=colors.map((_,i)=>emblem(i))
const sealLift=(id:number)=>id===0?.017:0

/** Paint a chime's enamel badge centered at (x,y) with diameter size. */
export function drawChime(ctx:CanvasRenderingContext2D,id:number,x:number,y:number,size:number){
  if(!dies[id]||size<=0)return
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size*.5,-size*.5)
  const fill=(hue:number)=>{ctx.fillStyle='#'+hue.toString(16).padStart(6,'0');ctx.fill()}
  for(const [r,hue] of [[1,0x583332],[.939,gold],[.86,colors[id].ink]]){
    ctx.beginPath()
    ctx.arc(0,0,r,0,TAU)
    fill(hue)
  }
  for(const {dye,outline} of dies[id]){
    ctx.beginPath()
    for(const [u,v] of outline)ctx.lineTo(.896*u,.896*v)
    ctx.closePath()
    fill(dye)
  }
  ctx.restore()
}

// A field of vitreous enamel, deep enough for the die to sit inside
// the gilded bezel. The far side receives the same die facing outward.
function seal(casting:Draw,enamel:Draw,id:number,side:number) {
  const ink=colors[id].ink
  // Stand the die clear of the flared skirt, even at the tip of the
  // quill. Its field and keyline keep the proportions of the paper stamp.
  const z=id===1?.215:.211, radius=id===1?.176:.166
  const at=(x:number,y:number,d=0)=>V(x*side*radius,y*radius+sealLift(id),side*(z+d))
  const round=(u:number,r:number,d:number)=>at(r*cos(u*TAU),r*sin(u*TAU),d)
  // Spun copper shoulder, dark rebate and a narrow gold fillet. Paint
  // the cut facets into one continuous turning so the rim never gaps.
  const bezel=[[.835,-.133,0x61312b],[1.026,-.034,0xa04b26],[1.044,-.019,brass],
    [1.009,.001,0x67272d],[.965,.007,0x442230],[.935,.017,gold],[.876,.014,ivory],[.85,.006,honey]]
  casting.sheet(32,bezel.length-1,(u,v)=>{
    const [r,d]=bezel[Math.round(v*(bezel.length-1))]
    return round(u,r,d)
  },(u,v)=>tint(bezel[Math.round(v*(bezel.length-1))][2],.85+.16*sin(TAU*u+.57)+.11*cos(16*TAU*u)))
  enamel.sheet(32,2,(u,v)=>round(u,.873*v,.009-v*v*.004),
    (u,v)=>tint(ink,1.03-.446*v+.151*cos(u*TAU-.54)))
  for(let k=0;k<dies[id].length;k++){
    const {dye,outline}=dies[id][k]
    const polygon=outline.map(([x,y])=>new T.Vector2(x,y))
    const start=enamel.count
    for(const [x,y] of outline)enamel.add(at(.896*x,.896*y,.0105+k*.00047),tint(dye,.963+.179*y))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(polygon,[]))enamel.indices.push(start+a,start+b,start+c)
  }
  for(let i=0;i<4;i++){
    const a=PI*(.25+i*.5)
    casting.egg(at(.982*cos(a),.982*sin(a),.007),[.009,.009,.009],gold,6,2)
  }
}

// Uneven sections from crown to lip. The small bright bands are reflected
// sky interrupted by the ribs, with a darker patina on the undercut.
function bell(d:Draw,id:number) {
  const tone=colors[id]
  const profiles=[
    [.031,.089,.108,.133,.152,.154,.174,.183,.234,.249],
    [.031,.108,.158,.188,.202,.198,.175,.169,.213,.236],
    [.027,.085,.118,.141,.158,.179,.187,.195,.218,.249]
  ]
  const ribs=[8,10,6][id]
  const metal=(a:number,v:number,inset=0)=>{
    const turn=a+(id===2?.723:0)*v
    const fold=.5+.5*cos(a*ribs)
    const flare=smooth(.68,1,v)
    const w=sample(profiles[id],v)*(.947+.072*fold+.092*flare*fold)+inset
    // Lower the two lobes under the dies, including the back of the
    // spiral casting where the crest turns round to meet the badge.
    const relief=1-.84*cos(turn)**12
    const lip=id===0?.038*fold*relief:id===1?-.027*fold:(.057*sin(3*a)+.023*sin(6*a))*relief
    const y=.259-.473*v+lip*flare-.028*sin(PI*v)
    return V(w*sin(turn),y,w*cos(turn))
  }
  d.sheet(ribs*5,18,(u,v)=>metal(TAU*u,v),(u,v)=>{
    const fold=.5+.5*cos(TAU*u*ribs)
    const edge=smooth(.793,.861,v)-smooth(.864,.94,v)
    const shine=.36*smooth(.812,.991,sin(TAU*u*3.16+.512*v))+.256*(fold**4)
    const hue=col(tone.deep).lerp(col(tone.glaze),.224+.714*sin(v*2.85))
    return hue.lerp(col(ivory),shine).lerp(col(honey),.82*edge)
      .multiplyScalar(.751+.212*fold+.206*v)
  })
  const rim=(v:number,w:number,hue:Hue)=>d.stroke(curve(ribs*4,t=>metal(TAU*t,v)),
    w,hue,4,ribs*4,1,false)
  rim(.986,.012,gold)
  rim(.823,.007,honey)
  rim(.175,.011,brass)
  d.sheet(ribs*5,3,(u,v)=>metal(u*TAU,1-v*.79,-.017),(_,v)=>col(tone.deep).lerp(col(0x452533),.65+.272*v))
  d.sheet(ribs*5,1,(u,v)=>metal(u*TAU,1,-.018*v),v=>tint(brass,.987+.225*cos(4*PI*v)))
  for(let i=0;i<ribs;i++){
    const a=TAU*(i+.5)/ribs
    d.stroke(curve(7,t=>metal(a,.154+.642*t,.002)),[.009,.006,.011],brass,4,7)
    const p=metal(a,.895,.004)
    d.egg(p,[.014,.014,.014],tone.glaze,5,3)
  }
  d.stroke([[0,.237,0],[0,.271,0],[0,.301,0]],[.077,.081,.044],honey,16,3)
  d.ring([0,.271,0],up,.083,.012,gold,16,4)
  d.ring([0,.337,0],front,.057,.013,brass,16,5)
  d.ring([0,.412,0],[1,0,0],.046,.012,ivory,14,4)
  for(let i=0;i<6;i++){
    const a=TAU*i/6, stem=V(.04*sin(a),.244,.04*cos(a))
    oval(d,stem,V(.123*sin(a),.337+.026*cos(2*a),.123*cos(a)),.042,up,.046,honey,gold,5)
  }
}

function feather(d:Draw) {
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const root=V(side*.098,.035-.039*j,-.006)
      const span=.237-.011*j
      const pinion=(u:number,v:number)=>{
        const width=.049*sqrt(max(0,sin(PI*v)))
        return plus(root,side*(span*sqrt(v)+width*u*(.97-.153*j)-.028*v*v),
          (.197-.027*j)*v+.082*v*v-.016*j*v-.375*width*u,
          .017*j+.041*v+.021*sin(PI*v)*(1-u*u))
      }
      d.sheet(4,8,(u,v)=>pinion(2*u-1,v),(u,v)=>col(j%2?0xa2b6d2:0x879fc3)
        .lerp(col(0xfffbe7),.63*v+.37*sin(PI*u)).multiplyScalar(.893+.189*u))
      d.stroke(curve(7,v=>pinion(0,v)),[.009,.006,.001],0xffdf91,4,7)
    }
    d.stroke([[.091*side,-.12,.078],[.264*side,-.024,.128],[.327*side,.101,.088]],
      [.021,.026,.001],0xd9e9ff,6,9)
  }
}

function sunflower(d:Draw) {
  for(let j=0;j<12;j++){
    const a=j*TAU/12+PI/12
    const petal=(u:number,v:number)=>{
      const w=.063*powPetal(v)
      const r=.14+v*(j%2?.173:.15)-.054*v*abs(cos(a))
      return V(sin(a)*r+u*w*cos(a),cos(a)*r-u*w*sin(a),.018+.077*sin(PI*v)-w*abs(u)*.439)
    }
    d.sheet(4,7,(u,v)=>petal(2*u-1,v),(u,v)=>col(0xbd471a).lerp(col(0xffec74),
      min(1,.15+.739*v+.178*sin(PI*u))).multiplyScalar(.721+.343*sin(PI*u)))
    d.stroke(curve(6,v=>petal(0,v)),[.007,.006,.001],0xfde3a1,4,6)
  }
}
function powPetal(t:number){return Math.pow(max(0,sin(PI*Math.pow(t,1.163))),.629)}

function wave(d:Draw) {
  for(const side of [-1,1])for(let j=0;j<2;j++){
    const inside=side===1
    const y=inside?.057:-.057
    const curl=(u:number,v:number)=>{
      const a=PI*(-.89+1.895*v)
      const radius=.129-.111*v+.049*u*powPetal(v)
      const x=.219+radius*cos(a)
      return V(side*(x-.044*j),y+radius*sin(a)+.097-.099*j,.017+.057*j+.028*sin(v*PI)*(1-u*u))
    }
    d.sheet(4,15,(u,v)=>curl(2*u-1,v),(u,v)=>col(0x156980).lerp(col(0x71e4d1),
      .094+.464*v+.315*sin(u*PI)).lerp(col(0xe2fff3),smooth(.37,.91,v)))
    d.stroke(curve(14,v=>curl(.926,v)),[.011,.009,.004],0xccffdf,5,14)
    d.egg(curl(0,1),[.021,.018,.023],ivory,7,4)
    if(j)for(let i=0;i<3;i++){
      const p=plus(curl(-.08,.477+i*.071),0,0,.012)
      d.egg(p,[.012,.019,.011],i===1?ivory:0x70ddd1,6,3)
    }
  }
}

const offset=(id:number)=>V(chimes[id][0],0,chimes[id][1])
const bud=(i:number,rear=false)=>V((1-i)*.181*(rear?-1:1),.653+.044*(i===1?1:0),rear?.339:.046)
// Old shell-limestone pavers follow the curve of the bells. Each stone has
// a chipped shoulder that runs into the clay, with the surface at shoe level.
function forecourt(stone:Draw,base:(x:number,z:number)=>number){
  const rng=random(1037),sand=[0xd3ae7c,0xe8cb9d,0xcaa173,0xdbbd95,0xd2b98d,0xbfaa89]
  const edge=[[.09,0],[.5,0],[.93,0],[1,.13],[1,.9],[.92,1],[.5,1],[.09,1],[0,.88],[0,.1]]
  for(let row=0;row<5;row++){
    const inside=.44+.403*row,n=5+row*2,arc=1.41-.098*row
    let a=-arc
    for(let j=0;j<n;j++){
      const b=j===n-1?arc:arc*(2*(j+.864+rng()*.272)/n-1)
      const color=sand[Math.floor(rng()*sand.length)]
      const lip=.019+.009*rng()
      const point=(u:number,v:number,h:number)=>{
        const r=inside+.398*v,t=mix(a,b,u)
        const x=1.121*r*sin(t),z=-r*cos(t)
        return V(x,base(x,z)+h,z)
      }
      const cap=stone.add(point(.5,.5,lip+.003),tint(color,1.057))
      const first=stone.count
      for(const [u,v] of edge){
        const inset=.078+.062*rng()
        stone.add(point(mix(u,.5,inset),mix(v,.5,inset),lip),tint(color,.913+.104*rng()))
        stone.add(point(u,v,-.016),tint(color,.543))
      }
      for(let i=0;i<edge.length;i++){
        const p=first+i*2,q=first+(i+1)%edge.length*2
        stone.indices.push(cap,p,q)
        stone.quad(p,p+1,q+1,q)
      }
      a=b
    }
  }
}

// The cinnabar canopy on the chart shelters the living branch. The
// verge turns up at both ends, leaving a pocket for each flowering tip.
function canopy(wood:Draw,metal:Draw,distant:Draw,bow:(x:number)=>T.Vector3){
  const seed=random(8904),lacquer=0x792632
  const roof=(u:number,v:number)=>{
    const t=2*u-1,k=abs(t),fall=abs(v)
    const y=1.37-.268*k+.211*k**6-.303*fall+.067*fall*fall
    return V(t*(1.588+.111*fall),y,.112+.446*v)
  }
  distant.sheet(10,2,(u,v)=>roof(u,1-2*v),0xc13923)
  for(const s of [-1,1]){
    const knee=bow(s*1.246),joint=plus(roof(.5+s*.387,0),0,-.077)
    wood.stroke([knee,plus(knee,.054*s,.13),joint],[.086,.069,.093],bark,7,5)
    wood.stroke([bow(.926*s),plus(knee,-.103*s,.111),joint],[.043,.051,.037],honey,6,5)
    wood.beam(plus(joint,0,-.162,-.379),plus(joint,0,-.162,.379),.121,.098,bark)
    const eave=(u:number)=>roof(u,s)
    distant.sheet(10,1,(u,v)=>plus(eave(u),0,-.119*v),(_,v)=>v?bark:ember)
    const underside=(u:number,v:number)=>roof(u,v*s)
    wood.sheet(16,3,underside,(_,v)=>tint(bark,.46+.433*v),(u,v)=>[3*u,v],s<0)
    wood.sheet(20,1,(u,v)=>plus(eave(u),0,-.114*v),
      (_,v)=>v?0x552536:0xa34028,(u,v)=>[3.8*u,v*.096],s<0)
    metal.stroke(curve(20,t=>plus(eave(t),0,-.071,.002*s)),.014,brass,4,20)
    // Stagger the joints and roll the leading edges down over the dark
    // cedar. The small changes of colour follow a tile across the turn.
    for(let row=0;row<3;row++)for(let i=0;i<14+row%2;i++){
      const first=max(0,(i-.5*(row%2))/14),last=min(1,(i+1-.5*(row%2))/14)
      const hue=col(0x9b3025).lerp(col(0xf46936),.19+.73*seed())
      const toe=.085+.063*seed()
      const tile=(u:number,v:number)=>plus(underside(mix(first+.0009,last-.0009,u),
        (row+v*(1+toe+.097*sin(PI*u)))/3),0,.017+.028*v+.016*sin(PI*u))
      metal.sheet(2,1,tile,(u,v)=>tint(hue,.478+.571*v+.192*sin(PI*u)),undefined,s>0)
      metal.sheet(2,1,(u,v)=>plus(tile(u,1),0,-.055*v),(_,v)=>v?lacquer:hue,undefined,s>0)
    }
    const rim=curve(8,v=>roof(.5+s*.5,2*v-1))
    wood.stroke(rim,.063,lacquer,6,8)
    metal.stroke(rim.map(p=>plus(p,.059*s,0)),.014,gold,4,8)
    const cap=roof(.5+s*.5,0)
    metal.stroke([plus(cap,0,.028),plus(cap,.098*s,.061),plus(cap,.147*s,.192)],
      [.081,.055,.012],(_,v)=>tint(brass,.656+.627*v),7,5)
  }
  wood.stroke([bow(0),V(0,1.311,.112)],.078,bark,8,1)
  metal.stroke(curve(18,t=>plus(roof(t,0),0,.053)),.065,lacquer,8,18)
}

// A brass lip holds the little bell gardens in the hollows of their
// stones. The lowered leaves sit outside the lip, the blooms inside it.
function windfall(stone:Draw,metal:Draw,leaves:Draw,q:T.Vector3,id:number){
  const tone=colors[id]
  const bowl=[[.435,-.028,0x42505c],[.429,.066,0x546873],[.366,.134,0x7a9086],
    [.307,.171,0xaab39a],[.207,.178,0x798a78],[.202,.14,0x443d3f],[0,.139,0x4f4837]]
  stone.sheet(18,bowl.length-1,(u,v)=>{
    const a=TAU*u,[r,y]=bowl[Math.round(v*(bowl.length-1))]
    const edge=smooth(.21,.43,r)
    const radius=r*(1+(.046*sin(a*3+id)+.018*cos(a*7))*edge)
    return plus(q,radius*sin(a),y+.014*cos(5*a)*edge,radius*cos(a)*(1-.09*edge))
  },(u,v)=>tint(bowl[Math.round(v*(bowl.length-1))][2],.936+.093*sin(u*TAU*5+id)))
  metal.ring(plus(q,0,.176),up,.204,.014,brass,20,4)
  const core=plus(q,0,.153)
  for(let j=0;j<7;j++){
    const a=j*TAU/7+id*.67,b=a+.34
    const r=.321+.053*sin(5*a)
    oval(leaves,plus(core,.119*sin(a),.014,.119*cos(a)),plus(core,r*sin(a),.009+.019*cos(2*a),r*cos(a)),
      .073,up,.079,0x165546,j%2?0x9cc455:0x65ad78,4)
    oval(leaves,core,plus(core,.158*sin(b),.104+.041*cos(3*b),.158*cos(b)),
      .063,up,.022,tone.deep,tone.glaze,5)
    const c=plus(core,.047*sin(a),.125+.016*sin(a*2),.047*cos(a))
    metal.egg(c,[.018,.039,.018],j%2?gold:ivory,5,3)
  }
  metal.egg(plus(core,0,.082),[.063,.058,.063],honey,8,4)
}

function frame(root:T.Group,w:World,bounds:Boundaries){
  const distant=new Draw()
  const wood=new Draw(),metal=new Draw(),leaves=new Draw(),stone=new Draw()
  const rng=random(1031)
  const base=(x:number,z:number)=>w.ground(...atShrine(x,z))-shrine.y
  forecourt(stone,base)
  const block=(x:number,z:number,r:number)=>bounds.block(...atShrine(x,z),r)
  const bow=(x:number)=>V(x,.579+.121*cos(PI*x/.86)+.061*sin(4*x-.67)+.11*x*x,
    .11+.11*cos(PI*x/.8))
  canopy(wood,metal,distant,bow)
  distant.stroke(curve(12,t=>bow(mix(-1.389,1.389,t))),.089,0xb25b34,5,12)
  wood.stroke(curve(26,t=>bow(mix(-1.389,1.389,t))),[.076,.064,.094,.068,.093],
    (u,t)=>tint(0xb25b34,.89+.216*sin(14*t)+.09*sin(31*u)),10,32)
  // Both faces read left to right. A carved seedpod hides the backs of
  // the progress pearls so the same stage is visible from either lane.
  wood.egg([0,.655,.191],[.348,.141,.149],(u,v)=>tint(0x652d2a,.79+.32*v+.08*sin(TAU*7*u)),20,8)
  const seam=(t:number)=>plus(bow(mix(-1.28,1.28,t)),0,.082*sin(10*t+.38),-.076*cos(10*t+.38))
  wood.stroke(curve(28,seam),[.013,.029,.021,.033,.018],0x90502c,5,31)
  for(const side of [-1,1]){
    const x=1.286*side,z=.127,p=V(x,base(x,z),z)
    block(x,z,.247)
    const limb=[plus(p,0,-.073),plus(p,.073*side,.389,-.017),V(x-.069*side,-.615,.047),
      V(x+.01*side,-.18,.037),V(x+.097*side,.237,.084),V(x+.047*side,.508,.173),
      bow(1.251*side),bow(.979*side)]
    const trunk=new T.CatmullRomCurve3(limb)
    distant.stroke(limb,[.173,.124,.081,.104,.089,.073,.081,.042],0xb96032,5,7)
    wood.stroke(limb,[.173,.124,.081,.104,.089,.073,.081,.042],
      (u,v)=>tint(0xb96032,.692+.382*v+.16*sin(13*u+.7*v)),10,28)
    const tendril=(v:number)=>{
      const angle=v*TAU*1.33+side*.88
      return plus(trunk.getPoint(v),.126*sin(angle),.018*sin(v*TAU),.116*cos(angle))
    }
    wood.stroke(curve(22,tendril),[.068,.052,.031,.046,.014],0x82412f,7,23)
    for(const v of [.18,.653]){
      // Protective collars sit square to the bend, beneath the vine.
      const r=v>.5?.115:.136
      metal.stroke([trunk.getPoint(v-.009),trunk.getPoint(v+.033)],r,
        (u,t)=>tint(teal,.54+.34*t+.227*cos(TAU*6*u)),12,1,1,false)
      for(let i=0;i<3;i++){
        const t=v+i*.012
        metal.ring(trunk.getPoint(t),trunk.getTangent(t),r,.011,i===1?honey:gold,12,4)
      }
    }
    const twig=(t:number)=>plus(bow(side*(1.186+.058*t)),.282*side*t,
      .211*t-.1*sin(PI*t),-.054*t)
    wood.stroke(curve(9,twig),[.068,.038,.002],0x9e5531,7,10)
    for(let j=0;j<6;j++){
      const from=twig(.156+j*.143)
      oval(leaves,from,plus(from,.224*side*(j%2?1:-.568),.093+.054*cos(j),.109*sin(j*2.41)),
        .062,front,.039,0x145e4b,j%2?0xd3dc52:0x76be47,5)
    }
    // Small white starflowers under the branch and red beaded seeds.
    for(let i=0;i<3;i++){
      const a=i*2.234+side
      const q=plus(bow(side*(1.162+.079*i)),.024*sin(a),.081*cos(a),-.134)
      for(let j=0;j<5;j++){
        const b=TAU*j/5+a
        oval(leaves,q,plus(q,.108*sin(b),.104*cos(b),-.051),.047,front,.027,
          0xef8869,i%2?0xffccc4:0xffefcc,4)
      }
      metal.egg(q,[.031,.032,.041],gold,7,4)
    }
    const fruit=V(1.502*side,.169,.048)
    wood.stroke([trunk.getPoint(.61),plus(fruit,.053*side,.134),fruit],.017,bark,4,5)
    metal.egg(fruit,[.049,.077,.054],ember,8,5)
    const runner=(v:number)=>plus(trunk.getPoint(.678-.368*v),side*.067*sin(v*8),.02,-.116)
    wood.stroke(curve(11,runner),[.021,.014,.003],0x34654b,4,11)
    for(let j=0;j<7;j++){
      const q=runner(.117+j*.129),s=j%2?side:-side
      oval(leaves,q,plus(q,s*.111,-.133-.037*sin(j),-.034),.051,front,.024,
        0x23583b,j%2?0xb6d247:0x7aaf50,4)
    }
    for(let j=0;j<3;j++){
      const q=plus(p,sin(2.431*j)*.153,0,.184*cos(2.431*j))
      const end=plus(q,.122*side,.019,.106)
      wood.stroke([plus(p,0,.329),q,end],[.076,.067,.009],bark,7,5)
      rosette(leaves,rng,q,.287+.068*rng(),8,0xbccc4a,0x14594b,.025,3)
      const stem=plus(q,side*(.124+.062*j),.183+.084*sin(4*j+side),-.166)
      wood.stroke([q,plus(stem,0,-.073,.044),stem],[.013,.009,.005],jade,4,4)
      for(let k=0;k<5;k++){
        const a=k*TAU/5+j
        oval(leaves,stem,plus(stem,.093*cos(a),.078*sin(a)+.047,-.039),
          .042,front,.014,0xd94b3c,j===1?0xffae87:0xffecd7,3)
      }
      metal.egg(plus(stem,0,.007,-.016),[.031,.028,.026],gold,6,3)
    }
  }
  for(let i=0;i<3;i++){
    const p=offset(i),hold=bow(p.x)
    distant.stroke([plus(p,0,.21),hold],.024,brass,4,1)
    distant.stroke([plus(p,0,-.227),plus(p,0,.259)],[.241,.173,.16,.055],
      (_,v)=>col(colors[i].deep).lerp(col(colors[i].glaze),1-v*.53),8,3)
    metal.ring(plus(p,0,.484),front,.057,.014,gold,16,4)
    for(let j=-1;j<=1;j++){
      const v=p.x+.031*j
      metal.ring(bow(v),V(1,0,0),i===1?.098:.081,.014,j?gold:honey,12,4)
    }
    metal.stroke([plus(p,0,.529),hold],.031,brass,7,1)
    for(const direction of [1,-1]){
      const pearl=bud(i,direction<0)
      metal.stroke([bow(pearl.x),plus(pearl,0,.008,.058*direction),pearl],[.024,.041,.066],teal,8,4)
      const socket=[[.093,-.036,0x6a3423],[.088,.002,0x4b2b26],[.081,.013,gold],
        [.073,.016,brass],[.069,.009,0x2d403d],[.06,.016,0x133444]]
      metal.sheet(16,socket.length-1,(u,v)=>{
        const [r,d]=socket[Math.round(v*(socket.length-1))]
        return plus(pearl,r*cos(u*TAU),r*sin(u*TAU),-d*direction)
      },(u,v)=>tint(socket[Math.round(v*(socket.length-1))][2],.927+.204*sin(u*TAU)))
      for(const side of [-1,1]){
        const a=plus(pearl,.029*side,.016)
        oval(leaves,a,plus(a,.076*side,.122,.059*direction),.037,front,.017,jade,0xc2ce44,4)
      }
    }
    // Three worn stones cradle the windfalls below each clapper.
    const bottom=base(p.x,p.z)
    block(p.x,p.z,.431)
    windfall(stone,metal,leaves,plus(p,0,bottom),i)
  }
  for(const s of [-1,1]){
    const line=(t:number)=>plus(bow(s*(.094+t*.641)),0,-.126*sin(PI*t)-.017,-.064)
    metal.stroke(curve(10,line),.009,ivory,4,11)
    for(let i=1;i<6;i++){
      const p=line(i/6)
      metal.egg(p,[.021,.028,.021],i%2?gold:ember,6,3)
    }
  }
  wood.build(root,'wood')
  metal.build(root,'paint')
  stone.build(root,'stone')
  leaves.build(root,'leaves',false)
  return distant
}

function clapper(d:Draw,id:number){
  const tone=colors[id]
  d.stroke([[0,0,0],[0,-.319,0]],[.019,.012],honey,7,1)
  d.egg([0,-.282,0],[.067,.078,.067],(u,v)=>col(brass).lerp(col(ivory),v),12,7)
  d.ring([0,-.311,0],up,.059,.009,brass,14,4)
  d.stroke([[0,-.329,0],[0,-.375,0]],.016,honey,6,1)
  for(const side of [-1,1]){
    d.sheet(5,9,(u,v)=>V(side*(.056*(u-.5)+.018+.047*v)+.027*sin(PI*v),
      -.361-v*(.201+.036*side-.034*sin(PI*u)),.028*sin(7*v+side*.65)),
      (u,v)=>u===0||v> .863?ivory:tint(tone.dye,.733+.339*sin(PI*u)))
  }
}

// All airborne sparks and caustics share one small camera-facing buffer.
// They are depth-tested against real leaves, bells and the approaching hand.
class Flecks {
  mesh:T.Mesh
  geometry=new T.BufferGeometry()
  xyz=new T.BufferAttribute(new Float32Array(4096*3),3).setUsage(T.DynamicDrawUsage)
  rgb=new T.BufferAttribute(new Float32Array(4096*3),3).setUsage(T.DynamicDrawUsage)
  x=V()
  y=V()
  k=0
  constructor(root:T.Group) {
    this.geometry.setAttribute('position',this.xyz)
    this.geometry.setAttribute('color',this.rgb)
    this.geometry.setDrawRange(0,0)
    this.geometry.boundingSphere=new T.Sphere(V(),4.5)
    const m=material('sun')
    m.blending=T.AdditiveBlending
    m.depthWrite=false
    m.transparent=true
    m.forceSinglePass=true
    this.mesh=new T.Mesh(this.geometry,m)
    this.mesh.renderOrder=4
    root.add(this.mesh)
  }
  begin(camera:T.Camera,inverse:T.Quaternion){
    this.k=0
    this.x.set(1,0,0).applyQuaternion(camera.quaternion).applyQuaternion(inverse)
    this.y.set(0,1,0).applyQuaternion(camera.quaternion).applyQuaternion(inverse)
  }
  finish(){
    this.mesh.visible=this.k>0
    this.geometry.setDrawRange(0,this.k)
    if(this.k===0)return
    for(const attr of [this.xyz,this.rgb]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,this.k*3)
      attr.needsUpdate=true
    }
  }
  vertex(p:T.Vector3,x:number,y:number,c:T.Color,f:number){
    this.xyz.setXYZ(this.k,p.x+this.x.x*x+this.y.x*y,p.y+this.x.y*x+this.y.y*y,p.z+this.x.z*x+this.y.z*y)
    this.rgb.setXYZ(this.k++,f*c.r,f*c.g,f*c.b)
  }
  glint(p:T.Vector3,size:number,c:T.Color,intensity:number,star=false){
    if(intensity<.008||size<.0001)return
    const n=star?8:14
    for(let i=0;i<n;i++){
      const a=TAU*i/n,b=TAU*(i+1)/n
      const ra=size*(star&&i%2?.219:1)
      const rb=size*(star&&!(i%2)?.219:1)
      this.vertex(p,0,0,c,intensity)
      this.vertex(p,ra*cos(a),ra*sin(a),c,0)
      this.vertex(p,rb*cos(b),rb*sin(b),c,0)
    }
  }
  ripple(p:T.Vector3,size:number,c:T.Color,intensity:number){
    if(intensity<.008)return
    for(let i=0;i<28;i++){
      const a=TAU*i/28,b=TAU*(i+1)/28
      const lo=size-.019
      this.vertex(p,lo*cos(a),lo*sin(a),c,0)
      this.vertex(p,size*cos(a),size*sin(a),c,intensity)
      this.vertex(p,size*cos(b),size*sin(b),c,intensity)
      this.vertex(p,lo*cos(a),lo*sin(a),c,0)
      this.vertex(p,lo*cos(b),lo*sin(b),c,0)
      this.vertex(p,size*cos(b),size*sin(b),c,intensity)
    }
  }
}

// Exact state transition for a damped pendulum at small angles. Retain
// angular velocity when several quick taps meet the returning casting.
class Swing {
  angle=0
  speed=0
  kick(v:number){this.speed=clamp(this.speed+v,-2.79,2.79)}
  reset(){this.angle=this.speed=0}
  step(dt:number,frequency:number,damping:number,limit:number){
    const c=cos(frequency*dt),s=sin(frequency*dt)/frequency,e=exp(-damping*dt)
    const {speed:v,angle:a}=this
    this.angle=clamp(e*(a*c+(v+damping*a)*s),-limit,limit)
    this.speed=e*(v*c-(damping*v+(frequency*frequency+damping*damping)*a)*s)
    if(abs(this.angle)>=limit)this.speed*=-.26
    return this.angle
  }
}

// The foundry finish is painted into the casting. Two broken bands of
// reflected sky glide over the brass when it tips. They stay in world
// space while the small hammer marks turn with the actual bell.
function foundry(){
  const emissive=col(0)
  const metal=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{uSun:{value:lightDirection},uHour:skyPhase,uWarmth:{value:emissive}},
    vertexShader:`
      varying vec3 N,eye,tone,metal;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        N=vec3(vec4(normalMatrix*normal,0.)*viewMatrix);
        tone=color;
        metal=position;
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      ${atmosphere}
${airlight}
      varying vec3 N,eye,tone,metal;
      uniform vec3 uWarmth,uSun;
      void main(){
        vec3 v=normalize(eye);
        vec3 n=normalize(N+vec3(.00001));
        if(dot(n,v)<0.)n=-n;
        vec3 r=reflect(-v,n);
        float tooth=.46*sin(183.*metal.y+sin(97.*metal.x))+ .32*sin(151.*metal.x-201.*metal.z);
        float band=r.y+.085*r.x+.037*tooth;
        float sun=dot(n,uSun);
        float light=.2*sun+.81*smoothstep(-.14,.17,sun+.052*tooth);
        float high=smoothstep(.07,.17,band)*(1.-smoothstep(.235,.38,band));
        float streak=smoothstep(.895,.96,dot(r,normalize(uSun+vec3(.11,.14,.05)))+.012*tooth);
        float rim=smoothstep(.65,.92,1.-max(dot(n,v),0.));
        vec3 glaze=tone*mix(vec3(.545,.552,.614),vec3(1.09,1.085,1.02),light);
        glaze*=.973+.073*tooth+.085*sin(14.*band);
        glaze+=mix(vec3(.077,.092,.098),tone,.22)*high+.042*rim;
        glaze+=vec3(1.,.853,.581)*(.419*streak+.14*rim)*(.621+tone*.34);
        glaze*=mix(vec3(1.),vec3(1.05,.74,.56),sunsetAmount());
        glaze=mix(glaze,glaze*vec3(.127,.213,.333)+vec3(.046,.077,.131)*(high+.6*rim),nightAmount());
        glaze=islandAir(glaze+uWarmth,cameraPosition-eye,uSun);
        gl_FragColor=vec4(glaze,1.);
        #include <colorspace_fragment>
      }`
  })
  metal.name='Hammered enamel'
  return {metal,emissive}
}

function mount(root:T.Group,id:number) {
  const p=offset(id), yaw=Math.atan2(-p.x,-1.85-p.z)
  const anchor=at(root,p,yaw)
  anchor.name=colors[id].name
  const hinge=at(anchor,[0,.47,0])
  const body=at(hinge,[0,-.47,0])
  const hammer=at(body,[0,0,0])
  const cast=new Draw(),enamel=new Draw(),tail=new Draw()
  bell(cast,id)
  const castDetail=[feather,sunflower,wave][id]
  castDetail(cast)
  seal(cast,enamel,id,1)
  seal(cast,enamel,id,-1)
  clapper(tail,id)
  const {metal,emissive}=foundry()
  const light=material('sun')
  cast.build(body,metal)
  enamel.build(body,light,false,false)
  tail.build(hammer,'paint',false)
  const hue=col(colors[id].flare)
  const tilt=new Swing(),sway=new Swing(),rod=new Swing()
  return {id,anchor,hinge,body,hammer,emissive,light,hue,tilt,sway,rod,yaw,
    focus:false,lift:0,age:10,wrong:false,lit:0,aim:V(),hit:V(),center:V()}
}

export function carillon(w:World,bounds:Boundaries,onStrike:(id:number,position:T.Vector3)=>number){
  const root=at(w.root,[shrine.x,shrine.y,shrine.z],shrine.angle)
  const inverse=root.quaternion.clone().invert()
  root.name='Haven · Windfall shrine'
  const distant=frame(root,w,bounds)
  const bells=colors.map((_,i)=>mount(root,i))
  const flecks=new Flecks(root)
  const dawn=col(0xffde86),error=col(0xff492e),white=col(0xfffaca)
  const bulbs=new Draw(),buds=[0,1,2].flatMap(i=>[bud(i),bud(i,true)])
  for(const p of buds)bulbs.egg(p,[.065,.065,.058],ivory,14,7)
  const progress=bulbs.build(root,'sun',false,false)
  const glass=progress.geometry.getAttribute('color') as T.BufferAttribute
  const litBulb=col(0xffdd54),unlitBulb=col(0x206661)
  const norm=progress.geometry.getAttribute('normal')
  let count=0,celebrate=10,fizzle=10
  const setCount=(n:number)=>{
    count=clamp(Math.floor(n)||0,0,3)
    for(let i=0;i<glass.count;i++){
      const c=i*3<glass.count*count?litBulb:unlitBulb
      const lit=clamp(norm.getY(i)*.66+norm.getX(i)*.291+abs(norm.getZ(i))*.564)
      const wax=.537+.793*lit,gleam=.247*smooth(.799,.917,lit)
      glass.setXYZ(i,c.r*wax+gleam,c.g*wax+gleam,c.b*wax+gleam)
    }
    glass.needsUpdate=true
  }
  const show=(litCount:number)=>{
    setCount(litCount)
    celebrate=fizzle=10
    for(const bell of bells){
      bell.tilt.reset();bell.sway.reset();bell.rod.reset()
      bell.age=10
      bell.lit=+(order.indexOf(bell.id)<count)
      bell.lift=0
      bell.wrong=false
      bell.emissive.copy(bell.hue).multiplyScalar(.081*bell.lit)
      bell.light.color.setScalar(.858+.291*bell.lit)
      bell.hinge.rotation.set(0,0,0)
      bell.hammer.rotation.set(0,0,0)
      bell.body.scale.setScalar(1)
      bell.body.position.y=-.47
    }
    flecks.mesh.visible=false
  }
  for(const bell of bells){
    const {anchor,id}=bell
    const action:Action={
      anchor,label:colors[id].name,radius:.198,reach:2.78,
      focus:v=>{bell.focus=v},
      use:()=>{
        const before=count
        anchor.getWorldPosition(bell.hit)
        const n=onStrike(id,bell.hit.clone())
        setCount(n)
        bell.wrong=!(count===before+1||before===3&&count===3)
        if(bell.wrong)fizzle=0
        else fizzle=10
        if(count===3&&before<3)celebrate=0
        else if(count<3)celebrate=10
        bell.age=0
        bell.aim.copy(w.camera.position).sub(bell.hit).setY(0).normalize().applyQuaternion(inverse)
        const x=bell.aim.x*cos(bell.yaw)-bell.aim.z*sin(bell.yaw)
        const z=bell.aim.x*sin(bell.yaw)+bell.aim.z*cos(bell.yaw)
        bell.tilt.kick(2.41*z)
        bell.sway.kick(clamp(-1.26*x+(id===1?-.96:(id-1)*1.137),-1.27,1.27))
        bell.rod.kick(-2.72*z)
      }
    }
    w.addAction(action)
  }
  const eyeLocal=V(),spark=V(),orient=V(),flash=col(0xffffff)
  const showShrine=skyline([root],distant,51,65)
  const tick:Update=(time,dt,eye)=>{
    const step=clamp(dt,0,.15)
    celebrate+=step
    fizzle+=step
    eyeLocal.copy(eye).sub(root.position).applyQuaternion(inverse)
    if(!showShrine(eye)||eyeLocal.lengthSq()>43*43){
      flecks.mesh.visible=false
      return
    }
    const night=smooth(.39,.91,skyPhase.value)
    const near=eyeLocal.lengthSq()<11*11
    flecks.begin(w.camera,inverse)
    for(const bell of bells){
      const {id,body,hinge,hammer,anchor,hue}=bell
      bell.age+=step
      const age=bell.age, shake=bell.wrong?sin(44*age)*exp(-8*age):0
      const hit=age<1?exp(-6*age):0
      bell.lift+=(+bell.focus-bell.lift)*(1-exp(-17*step))
      bell.lit+=(+(order.indexOf(id)<count)-bell.lit)*(1-exp(-12*step))
      const glow=bell.lit,focus=bell.lift,solved=celebrate<2.66?sin(PI*celebrate/2.66):0
      const bob=.017*sin(2.15*time+id*1.974)+.009*sin(4.23*time+id)
      const sway=bell.sway.step(step,5.81+id*.16,1.74,.169)
      const tilt=bell.tilt.step(step,5.774+id*.317,1.61,.319)
      const flick=.138*focus*(1-focus)*(id===0?-1:1)
      hinge.rotation.set(tilt+.62*bob-.061*focus,.034*shake+.45*bob,sway+bob+.041*shake+flick,'YXZ')
      hammer.rotation.x=bell.rod.step(step,9.73,2.29,.279)-tilt*.431-bob*.671
      hammer.rotation.z=-sway*.591+.041*sin(3.217*time+id*2.332)
      const scale=1+.054*focus+.031*hit
      body.scale.set(scale,scale-.076*hit,scale)
      body.position.y=-.47+.023*focus
      const fault=bell.wrong?1-smooth(.08,.493,age):0
      const shine=.858+.237*focus+.291*glow+.288*hit+.108*solved
      bell.light.color.setRGB(shine*(1-.13*fault),shine*(1-.57*fault),shine*(1-.68*fault))
      bell.emissive.copy(hue).multiplyScalar(.019*night+.067*focus+.081*glow+.046*solved)
      bell.emissive.add(flash.copy(bell.wrong?error:dawn).multiplyScalar(hit*(bell.wrong?.221:.481)))
      if(!near)continue
      const sign=spark.copy(eyeLocal).sub(anchor.position).dot(orient.set(sin(bell.yaw),0,cos(bell.yaw)))>=0?1:-1
      // Keep the glow in front of the bezel as the casting swells.
      bell.center.set(0,sealLift(id),.245*scale*sign).applyQuaternion(hinge.quaternion)
      bell.center.add(spark.copy(body.position).applyQuaternion(hinge.quaternion)).add(hinge.position)
        .applyQuaternion(anchor.quaternion).add(anchor.position)
      const ctr=bell.center, pulse=.86+.14*sin(time*4.7+id)
      flecks.glint(ctr,.285,hue,(.072+.073*night)*glow+.116*focus*pulse)
      if(focus>.021||glow>.021){
        for(let j=0;j<3;j++){
          const angle=time*1.97+TAU*j/3
          spark.copy(ctr).addScaledVector(flecks.x,.177*cos(angle)).addScaledVector(flecks.y,.177*sin(angle))
          flecks.glint(spark,.054+.026*sin(3*angle+time),white,(.34*glow+1.32*focus)*pulse*(1-fault),true)
        }
      }
      if(age<.632){
        const f=age/.632
        const tone=bell.wrong?error:hue
        flecks.ripple(ctr,.124+(bell.wrong?.143:.423)*sqrt(f),tone,(1-f)**2*1.742)
        for(let j=0;j<7;j++){
          const a=j*2.4+id,side=sin(a)*(bell.wrong?.229+.082*f:.127+.237*f)
          const y=bell.wrong?-.095-.494*f*f-.153*f+.105*cos(a):.164*cos(a)+f*(.351+.149*sin(a))
          spark.copy(ctr).addScaledVector(flecks.x,side).addScaledVector(flecks.y,y)
          if(bell.wrong)spark.addScaledVector(orient,.076*sign)
          flecks.glint(spark,(bell.wrong?.077:.061)*(1-f),tone,1.73*(1-f),true)
        }
      }
    }
    if(near){
      for(let i=0;i<3;i++){
        const p=buds[i*2+(eyeLocal.z>.2?1:0)]
        const pulse=.78+.169*sin(3.29*time+i)
        if(i<count)flecks.glint(p,.171,dawn,pulse*.86)
        if(fizzle<.51)flecks.glint(p,.12,error,.49*(1-fizzle/.51))
      }
      if(celebrate<2.64){
        for(let i=0;i<42;i++){
          const t=clamp((celebrate-(i%9)*.062)/2.081)
          const angle=i*2.442+t*3.3,b=(i%3-1)*.751
          spark.set(b+.619*sin(angle)*t,-.121+(.87+.5*sin(i*1.911))*t+.191*sin(PI*t),
            .102-.492*t+.286*cos(angle)*t)
          flecks.glint(spark,.05+.053*sin(2.61*i)**2,i%2===0?white:bells[i%3].hue,2.152*sin(PI*t),true)
        }
      }
    }
    flecks.finish()
  }
  show(0)
  return {tick,show}
}
