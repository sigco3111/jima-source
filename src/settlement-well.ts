import * as T from 'three'
import {Draw,V,col,tint,material,type Point} from './shape.ts'
import {barkMaterial,Cambium} from './cambium.ts'
import {oval,rosette} from './botany.ts'
import {smooth,TAU} from './math.ts'
import {Court,arc,bench,line,mount,polar,shift,up,face,deep,tide,foam,shell,straw,rose,honey,clay,oak,cedar,type P} from './settlement-craft.ts'

const {sin,cos,PI,abs}=Math
const rosewood=0x875039,willow=0x2b734b,lime=0xb3d459

// Families add a cup to the bough when a child is born. An old glaze
// survives in the lower bowls. Newer ones have cream rims and a handle.
function nameCup(h:Court,top:P,length:number,r:number,dye:number,old:boolean,lights:Draw){
  const lip=shift(top,0,-length),foot=shift(lip,0,-r*1.36)
  h.glimmer(shift(lip,0,-r*.47),r*.91,r*.62,.34)
  for(const s of [-1,1])line(h.paint,[top,shift(lip,r*s,0)],.011,straw)
  line(h.paint,[foot,shift(foot,0,-r*.23)],r*.43,deep,8)
  h.paint.sheet(12,4,(u,v)=>polar(foot,TAU*u,r*(.4+.58*sin(1.46*v)),r*v*1.36),
    (u,v)=>tint(dye,.47+.62*v+.09*cos(6*TAU*u)))
  h.paint.ring(lip,up,r,.089*r,old?honey:shell,12,4)
  lights.ring(shift(lip,0,-r*.47),up,r*.876,.064*r,old?foam:straw,12,3)
  lights.egg(shift(lip,0,-r*.08),[.93*r,.36*r,.93*r],(_,v)=>col(honey).lerp(col(shell),v),9,4)
  if(!old)h.fine.ring(shift(lip,r*.97,-.55*r),face,.36*r,r*.085,dye,10,4)
  for(let j=0;j<4;j++){
    const a=j*PI*.5
    h.fine.sheet(2,3,(u,v)=>polar(foot,a+.213*(2*u-1)*sin(v*PI),r*(.42+.58*sin(1.46*(.27+.39*v))),r*(.27+.39*v)*1.36),shell)
  }
}

// Cupped fans part along seven veins. The blue underside turns pink at
// the rim where the sheltered folds catch the last light over the sea.
function fan(h:Court,base:P,a:number,length:number,rise:number,width:number,bloom:boolean){
  const d=h.leaf,side=V(cos(a),0,-sin(a)),out=V(sin(a),0,cos(a))
  const bow=length*(.18+.12*h.seed())
  const mid=col(bloom?0xed515f:0x35896a),tip=col(bloom?0xffbc87:0xa6d96c),foot=col(bloom?0x923552:0x164e5a)
  const fold=(u:number,v:number)=>{
    const f=2*u-1
    const breadth=width*(.013+.987*sin(v*1.967)**.94)
    const roll=.08*cos(7*TAU*u)*v*v+.024*cos(14*TAU*u)*v
    return shift(base,0,bow*sin(v*PI)+rise*v+width*(f*f*.34+roll)*v)
      .addScaledVector(side,breadth*f)
      .addScaledVector(out,length*(v-.214*f*f*v*v-roll*.62))
  }
  h.distant.sheet(2,2,fold,(_,v)=>foot.clone().lerp(mid,Math.min(1,v*2)).lerp(tip,smooth(.61,1,v)))
  d.sheet(14,5,fold,(u,v)=>foot.clone().lerp(mid,smooth(.04,.58,v)).lerp(tip,smooth(.61,1,v))
    .multiplyScalar(1-.16*cos(7*TAU*u)-.12*abs(2*u-1)))
  for(let i=0;i<7;i++){
    const x=(i+.5)/7
    d.sheet(1,5,(u,v)=>shift(fold(x+(u-.5)*(.021-.01*v),.17+.815*v),0,.012),
      (_,v)=>col(bloom?honey:0xc6e676).lerp(col(bloom?shell:0xe3f7a1),v),(_,v)=>[x,.17+.815*v])
  }
}

function boughs(h:Court,lights:Draw){
  const bark=new Cambium(),{seed,paint,leaf}=h
  function arm(path:Point[],radii:number[],m=12,n=11){
    h.distant.stroke(path,radii,rosewood,5,path.length-1)
    const first=bark.count
    bark.stroke(path,radii,(u,v)=>tint(rosewood,.71+.48*v+.13*cos(4*TAU*u+5*v)),n,m)
    bark.wrapRings(first,n,m,seed()*4)
  }
  arm([[.26,-.04,-.08],[.11,.84,-.098],[-.29,1.84,-.18],[-.35,2.93,-.34],[.31,4.2,-.24],
    [.38,5.24,-.41],[-.16,6.14,-.27]],[.742,.609,.448,.377,.314,.218,.121],24,19)
  for(let i=0;i<8;i++){
    const a=i*2.4,root=polar(V(.13,0,-.14),a,.91+.32*seed(),.33)
    arm([V(-.24,1.89,-.18),polar(V(-.1,0,-.13),a,.427,1.11),shift(root,0,.19),shift(root,0,-.22)],[.215,.243,.17,.067],8,8)
    rosette(leaf,seed,shift(root,0,.12),.351,7,lime,willow,.034,3)
  }
  const limbs:[Point[],number,number][]=[
    [[[-.33,2.14,-.16],[-1.08,2.81,.05],[-2.13,3.06,.52],[-2.92,3.76,.84]],2.11,1.21],
    [[[.07,3.71,-.21],[1.06,3.58,.09],[2.16,3.83,.49],[2.85,4.86,.83]],.89,1.47],
    [[[.32,4.78,-.32],[-.89,4.96,-.53],[-1.78,5.51,-1.07]],4.15,1.48],
    [[[-.295,2.81,-.25],[.78,3.19,-1.31],[1.41,3.55,-2.03]],2.69,1.39],
    [[[-.21,3.21,-.33],[-1.14,3.54,-1.72],[-2.25,4.03,-2.11]],3.52,1.22],
    [[[.36,4.82,-.27],[.73,5.31,.67],[.17,5.64,1.68]],-.61,1.13],
    [[[.38,5.19,-.33],[.79,6.04,-1.14],[1.425,6.51,-1.18]],2.16,1.12],
    [[[.31,5.17,-.33],[-.18,5.99,-.31],[-.87,6.42,.14]],-.23,1.31],
  ]
  for(const [i,[pts,turn,r]] of limbs.entries()){
    arm(pts,[.267,.196,.159,.076])
    const p=pts[pts.length-1] as [number,number,number],root=V(...p)
    for(let j=0;j<7;j++){
      const a=turn+2.399*j
      const span=r*(.93+.59*seed())
      fan(h,root,a,span,r*(-.47+.076*j+.39*seed()),.34*r+.168*seed(),false)
    }
    rosette(leaf,seed,root,r*.89,13,0xcadd48,0x34765b)
    for(let j=0;j<5;j++){
      const a=turn+2.399*j
      fan(h,root,a,r*(.69+.343*seed()),r*(.632+.418*seed()),.384*r,i!==3)
    }
    for(let j=0;j<5;j++){
      const a=turn+2.4*j,tip=polar(root,a,.384*r,r*(.793+.55*seed()))
      line(paint,[root,tip],.018,straw)
      lights.egg(tip,[.047,.097,.047],honey,6,3)
    }
    // Slender flowering shoots drape over the underside of a fan.
    for(let j=0;j<4;j++){
      const a=turn+2.4*j
      const len=Math.min(root.y-2.66,.64+1.36*seed())
      const vine=(u:number)=>polar(root,a+.32*sin(4*u),r*(.24+.75*sin(1.431*u)),.233*sin(PI*u)-len*u**2)
      line(paint,[root,...arc(10,vine)],.018,willow)
      const tip=vine(1)
      lights.egg(tip,[.049,.085,.049],honey,6,3)
      for(const s of [-1,1])oval(leaf,tip,shift(tip,.128*s,-.213,.051),.071,face,.051,0xe54f45,0xffb14e,3)
      for(let k=0;k<10;k++){
        const b=vine(k/10),e=polar(b,a+(k%2?1:-1)*1.35,.138+.118*seed(),-.146)
        oval(leaf,b,e,.081,V(.3,1,.6),.064,willow,k%4?lime:0xffba51,3)
      }
    }
  }
  // Each end of a garland is bound to a fork, never to moving foliage.
  const ropes:Point[][]=[
    [[-2.92,3.76,.84],[.17,5.64,1.68],[2.85,4.86,.83]],
    [[-2.13,3.06,.52],[-.35,2.93,-.34],[2.16,3.83,.49]],
    [[-2.25,4.03,-2.11],[1.41,3.55,-2.03],[2.85,4.86,.83]]
  ]
  for(const [j,group] of ropes.entries()){
    for(let k=0;k<2;k++){
      const a=V(...group[k] as [number,number,number]),b=V(...group[k+1] as [number,number,number])
      const point=(u:number)=>shift(a.clone().lerp(b,u),0,-(j===1?.23:.56)*sin(PI*u),.27*sin(PI*u))
      line(h.paint,arc(14,point),.022,straw)
      for(let i=0;i<4;i++){
        const v=(i+.5)/4,colour=j===1?[deep,0x72405b,tide,honey]:[0xe57f35,rose,tide,0x494777]
        nameCup(h,point(v),.117+.267*seed(),.101+.053*seed(),colour[(i+k)%4],j===1,lights)
      }
    }
  }
  mount(h.root,bark,barkMaterial(),'The branches of the name tree')
}

function paving(h:Court){
  const {paint,seed}=h
  for(let i=0;i<39;i++){
    const a=i*TAU/39
    for(const r of [2.23,3.34,3.89]){
      if(seed()<.23)continue
      const u=a+.04*seed(),p=polar(V(),u,r+.147*seed(),-.019)
      const tintStone=[0x988779,0xc99f79,0xe7c695,0xb2a18c,0xd9b99b][i%5]
      paint.egg(p,[r*.09,.036+.024*seed(),.184+.149*seed()],(_,v)=>tint(tintStone,.57+.53*v),7,4,
        new T.Quaternion().setFromAxisAngle(up,u+.29*(seed()-.5)))
    }
  }
  for(const s of [-1,1]){
    const z=-3.073
    bench(h,s*2.58,z,1.76,s>0?.417:.327,s>0?rose:tide)
    // A younger visitor has left a little wooden sailing toy on the seat.
    const x=s*2.894,y=s>0?.49:.4
    h.wood.egg([x,y+.03,z],[.175,.048,.072],cedar,9,4)
    line(h.fine,[[x,y,z],[x,y+.277,z]],.012,oak)
    for(const t of [-1,1]){
      h.fine.sheet(3,3,(u,v)=>[x+t*u*.137*(1-.971*v),y+.083+.186*v,z+.036*sin(PI*u)*(1-v)],t===s?shell:tide)
    }
  }
}

// While a replacement cap is still wet, an elder and a child each
// press a hand into the slip. A few reedlings got there first.
function prints(d:Draw,a:number,mark:number){
  const pad=(turn:number,x:number,z:number,w:number,r:number,lean:number,colour:number)=>{
    const root=polar(V(),turn,1.675,.593)
    const along=V(cos(turn),0,-sin(turn)),out=V(sin(turn),0,cos(turn))
    d.sheet(8,1,(u,v)=>{
      const px=w*sin(TAU*u)*v,pz=r*cos(TAU*u)*v
      return root.clone().addScaledVector(along,x+px*cos(lean)+pz*sin(lean))
        .addScaledVector(out,z+pz*cos(lean)-px*sin(lean))
    },(_,v)=>tint(colour,.79+.18*v))
  }
  if(mark===2){
    for(const sign of [-1,1]){
      const angle=a+.061*sign
      pad(angle,0,.043,.046,.035,0,clay)
      for(let j=-1;j<=1;j++)pad(angle,j*.036,-.027+.011*j*j,.013,.024,-j*.194,clay)
    }
    return
  }
  for(const s of [-1,1]){
    const turn=a+.052*s,k=s===1?.974:.649
    const colour=mark===0?s>0?0xac5840:0xb13d3c:s>0?0x417571:0x1e7879
    pad(turn,0,.025*k,.052*k,.054*k,0,colour)
    pad(turn,.057*k,.014*k,.015*k,.039*k,-.761,colour)
    for(let j=0;j<4;j++){
      const len=[.029,.04,.044,.036][j]*k
      pad(turn,(j-1.5)*.03*k,-.034*k-len*.612,.011*k,len,(1.5-j)*.178,colour)
    }
  }
}

function basin(h:Court){
  const {paint,fine,leaf,seed}=h
  h.block(0,0,1.849)
  const p=V()
  const body=(a:number,r:number,y:number)=>polar(p,a,r,y)
  line(h.distant,[[0,-.072,0],[0,.439,0]],1.812,0x488383,16)
  h.distant.sheet(16,1,(u,v)=>body(u*TAU,1.839,.439+.15*v),0xefab68)
  h.distant.sheet(16,1,(u,v)=>body(u*TAU,1.839-.34*v,.589),0xf4c27b)
  // Three courses of glazed blocks meet a stone curb. Individual chips
  // and new caps break up the worn perimeter.
  line(paint,[[0,-.072,0],[0,.373,0]],1.763,deep,46)
  for(let i=0;i<24;i++){
    const a=(u:number)=>TAU*(i+.016+u*.968)/24
    const patina=i%5?0x488383:0x627573,cap=i%3?0xf4c27b:0xefab68
    for(const [y,r,dy,dye] of [[.068,1.853,.193,0x815758],[.289,1.784,.29,patina],[.514,1.839,.149,cap]]){
      const tone=tint(dye,.854+seed()*.209)
      paint.sheet(4,2,(u,v)=>body(a(u),r+.034*sin(PI*v),y+(v-.5)*dy),
        (u,v)=>tint(tone,(.67+.477*v)*(.82+.21*sin(PI*u))))
      paint.sheet(4,1,(u,v)=>body(a(u),r-.34*v,y+.5*dy),tone)
      if(y>.5)paint.sheet(4,1,(u,v)=>body(a(u),r-.34,y+.5*dy-v*.216),clay)
    }
    const incise=(u:number,v:number)=>body(a(u),1.832,.27+.081*sin(TAU*u)+.024*v)
    fine.sheet(8,1,incise,i%3?honey:shell)
    if(i%4===1||i%4===2)prints(fine,a(.5),i%3)
  }
  for(const r of [1.492,1.83])paint.ring(V(0,.532,0),up,r,.047,clay,48,5)
  paint.ring(V(0,.424,0),up,1.81,.034,honey,48,4)
  for(let j=0;j<4;j++){
    const a=TAU*j/4+1.017
    for(let k=0;k<5;k++){
      const pos=body(a+k*.126,1.534-.471*seed(),.436+.015*seed())
      const span=.08+.147*seed()
      oval(leaf,pos,polar(pos,a+.533*k,span,.057),span*.48,up,.037,willow,lime,3)
    }
  }
  const water=new Draw()
  water.sheet(48,8,(u,v)=>body(TAU*u,.27+1.28*v,.424+.005*sin(12*PI*u+v*11)),(u,v)=>
    col(deep).lerp(col(0x48cfce),.372+.35*sin(PI*v)+.14*sin(17*v+4*PI*u)+.101*cos(8*PI*u-8*v)))
  const glaze=material('sun')
  mount(h.root,water,glaze,'Collected rain',false,false)
  h.motion.push((_,_calm,dusk)=>glaze.color.setScalar(.82-.52*dusk))
}

// A half turn of the wheel feeds both dry channels. The mouth, falling
// stream and ripples use the same path and a single clock.
function feed(h:Court,lights:Draw){
  const {paint,wood}=h
  const hub=V(0,1.038,1.934)
  h.block(0,1.845,.367)
  wood.stroke([[0,.483,1.668],[0,1.122,1.624],[0,1.276,1.283]],[.171,.118,.104],cedar,9,6)
  paint.stroke([[0,1.028,1.6],hub],[.146,.104],deep,9,1)
  const wheel=new Draw()
  wheel.ring(V(),face,.326,.044,tide,28,7)
  wheel.ring(V(0,0,.039),face,.326,.011,honey,28,4)
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    const end=V(.367*sin(a),.367*cos(a),0)
    line(wheel,[V(),end],.029,honey,6)
    wheel.egg(end,[.061,.061,.07],i%2?rose:shell,8,4)
  }
  wheel.egg(V(),[.111,.111,.089],honey,12,6)
  wheel.egg(V(0,0,.071),[.077,.077,.042],foam,10,5)
  const handle=mount(h.root,wheel,'paint','Brass water gate')
  handle.position.copy(hub)
  const response=h.action('water','Water the name tree',hub,'splash',4.6,.48,2.71,true)
  const channels=new Draw(),fans=new Draw(),rings=new Draw()
  const starts:number[]=[]
  for(const s of [-1,1]){
    const foot=V(.07,.62,-.091)
    const lip=V(s*.76,1.947,.469)
    const mouth=shift(lip,0,0,.177)
    const spout=[foot,shift(foot,.26*s,.596),V(.522*s,1.674,.24),lip]
    wood.stroke(spout,[.177,.124,.111,.089,.081],cedar,9,12)
    paint.stroke([lip,mouth],[.118,.099],deep,11,1)
    paint.ring(mouth,face,.098,.023,honey,12,5)
    for(let i=0;i<5;i++){
      const a=i*TAU/5+PI*.25
      oval(h.leaf,lip,shift(lip,.262*cos(a),.272*sin(a),.154),.107,face,.081,0xaf3b51,0xff995b,4)
    }
    const pour=(v:number)=>shift(mouth,.101*s*v,-1.522*v*v,.351*v)
    starts.push(channels.count)
    channels.sheet(8,14,(u,v)=>{
      const r=.06*(1-.37*v+.085*sin(15*v))
      const f=.351/Math.hypot(.351,3.044*v)
      return shift(pour(v),r*sin(TAU*u),r*cos(TAU*u)*f,r*cos(TAU*u)*Math.sqrt(1-f*f))
    },(u,v)=>col(0x289dc5).lerp(col(0xc9fff8),.39+.289*cos(TAU*u*3)+.076*sin(v*PI)))
    const hit=pour(1)
    rings.egg(hit,[.134,.046,.108],0xacf7ec,9,4)
    for(let j=0;j<3;j++){
      rings.ring(shift(hit,0,.017),up,.114+.064*j,.011,0xe6fff0,13,3)
      const a=TAU*j/3
      fans.egg(polar(hit,a,.093,.114+.038*sin(a)),[.017,.039,.017],0xb9ffff,5,3)
    }
  }
  const light=material('sun'),flow=material('sun')
  mount(h.root,lights,light,'Lamps in the family cups',false,false)
  const fall=mount(h.root,channels,flow,'Water from the two cuttings',false,false)
  const ripples=mount(h.detail,rings,flow,'Twin ripples',false,false)
  const drops=mount(h.detail,fans,flow,'Spray',false,false)
  const colours=fall.geometry.getAttribute('color') as T.BufferAttribute
  const still=colours.array.slice()
  colours.setUsage(T.DynamicDrawUsage)
  h.motion.push((time,calm,dusk)=>{
    const age=time-response.start
    const open=smooth(0,.52,age)*smooth(4.65,3.97,age)
    handle.rotation.z=-(calm?.51:PI)*open
    const stretch=.041+.959*open
    fall.visible=open>0
    fall.scale.y=stretch
    fall.position.y=1.947*(1-stretch)
    drops.visible=ripples.visible=open>.95
    drops.position.y=calm?0:.063*sin(time*12.1)
    // Each longitudinal sample represents an equal flight interval.
    // White dashes accelerate as they travel down the arch of the jet.
    if(fall.visible){
      for(const start of starts)for(let j=0;j<=14;j++){
        const phase=calm?0:age*15.9
        const streak=Math.max(0,sin(j*1.261-phase+start*.047))**4
        for(let i=0;i<=8;i++){
          const k=start+9*j+i,l=3*k
          const light=streak*(.217+.163*cos(i*PI*.5))
          colours.setXYZ(k,still[l]+light,still[l+1]+light*.691,still[l+2]+light*.586)
        }
      }
      colours.needsUpdate=true
    }
    flow.color.setScalar(.923-.24*dusk)
    light.color.setRGB(.63+.36*dusk+open*.43,.49+.14*dusk+open*.73,.37+.082*dusk+open*1.1)
  })
}

export function nameTree(h:Court){
  const lights=new Draw()
  paving(h)
  basin(h)
  boughs(h,lights)
  feed(h,lights)
}
