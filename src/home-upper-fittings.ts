import * as T from 'three'
import {at,Draw,lance,tint,V,type Point} from './shape.ts'
import {mix,smooth,TAU} from './math.ts'
import {upperLevel,type Placement} from './home-plan.ts'
import {Fittings} from './home-props.ts'
import type {Cue,Update,World} from './world.ts'

const {cos,sin,PI}=Math
const up=V(0,1,0),front=V(0,0,1),gold=0xe89b43,flax=0xffe6b3
const cedar=0xa34c2d,oak=0xc9793c,root=0x652e2b,ink=0x422232
const west=-PI/2,east=PI/2
const atPlan=(x:number,z:number,yaw:number):Placement=>({x,z,yaw})

// A seated visitor faces the light. The view down the stair landing
// and along the spine to the balcony belongs to the whole household.
const plans=[
  {desk:atPlan(2.889,2.2,west),seat:atPlan(2.731,.13,west+.39),press:atPlan(-2.35,3.646,PI)},
  {desk:atPlan(2.36,3.643,PI),seat:atPlan(2.782,.767,west+.36),press:atPlan(2.918,-.96,west)},
  {desk:atPlan(-2.866,2.14,east),seat:atPlan(-2.711,-.149,east-.39),press:atPlan(2.35,3.646,PI)},
  {desk:atPlan(2.81,2.3,west),seat:atPlan(2.732,.08,west+.39),press:atPlan(-2.35,3.646,PI)}
]

type Block=(x:number,z:number,r:number)=>void
type Motion={point:Point,label:string,cue:Cue,time:number,pose:(phase:number)=>void}

// A shell on the brass cradle gathers the sound of the bay. Its mouth
// flares from a narrow pipe, with scalloped enamel on both faces.
function listeningShell(f:Fittings):Motion{
  const d=f.paint,[dark,lagoon,foam,edge,coral]=f.palette
  const base=V(-.142,.272,.06)
  // The pedestal flares sharply at the lip. Keep the flat lid's normal
  // independent so the rim cannot shade upward through the curved side.
  const rim=.233,sides=22
  d.stroke([[-.142,0,.06],base],[.291,.311,.221,.188,.172,rim],dark,sides,9,1,false)
  const centre=d.add(base,dark,.5,.5)
  for(let j=0;j<sides;j++){
    const t=j*TAU/sides,x=cos(t),z=-sin(t)
    d.add(V(base.x+rim*x,base.y,base.z+rim*z),dark,.5+.5*x,.5+.5*z)
    d.indices.push(centre,centre+1+j,centre+1+(j+1)%sides)
  }
  for(const y of [.047,.171,.249])d.ring([-.142,y,.06],up,y<.08?.292:y>.19?.215:.185,.019,edge,22,5)
  d.stroke([base,[-.456,.317,-.056],[-.509,.671,-.224],[-.299,.775,-.267],[-.179,.733,-.146]],
    [.062,.066,.071,.091,.119],gold,9,13)
  d.ring([-.442,.347,-.068],[0,1,0],.074,.01,edge,12,4)
  for(const s of [-1,1]){
    d.stroke([[-.142,.135,.069],[-.142+s*.307,.354,.071],[-.142+s*.365,.712,.062]],
      [.037,.029,.015],lagoon,7,7)
    d.egg([-.142+s*.365,.712,.062],[.036,.036,.036],edge,8,5)
  }
  const spiral=new Draw()
  const horn=(u:number,v:number)=>{
    const a=TAU*u+.677*v
    const q=sin(11*TAU*u),r=.088+(.299+.029*q)*v*v+.033*v
    return V(r*cos(a)+.109*v*v,r*sin(a)*.93+.077*v,-.203+.429*v+.031*q*v)
  }
  spiral.sheet(66,10,horn,(u,v)=>tint(v<.252?coral:v<.51?0xffad68:flax,.842+.238*sin(11*TAU*u)+.126*v))
  const mouth=Array.from({length:67},(_,i)=>horn(i/66,1))
  spiral.stroke(mouth,.013,edge,5,66,1,false)
  for(let j=0;j<11;j++){
    const u=(j+.75)/11
    spiral.stroke([horn(u,.079),horn(u,.51),horn(u,1)],[.004,.009,.017],j%3?gold:lagoon,5,8)
    spiral.egg(horn((j+.25)/11,.883),[.018,.018,.019],j%3?lagoon:coral,6,4)
  }
  spiral.egg([0,0,-.197],[.102,.102,.023],dark,14,6)
  spiral.stroke(Array.from({length:23},(_,i)=>{
    const r=.086*(1-i/22),a=i*.58
    return V(r*cos(a),r*sin(a),-.173)
  }),.008,foam,5,23)
  const shell=spiral.build(at(f.group,[-.142,.712,.062]))
  shell.name='Listening conch'
  // A pair of washed tide stones still resting in the collecting bowl.
  d.stroke([[.553,0,.076],[.553,.129,.076]],[.123,.165,.187],lagoon,14,4)
  d.ring([.553,.127,.076],up,.186,.013,edge,16,5)
  d.egg([.569,.131,.071],[.119,.064,.078],foam,10,5)
  d.egg([.513,.146,.135],[.071,.066,.058],coral,10,5)
  f.contact(-.142,0,.06,.438,.392)
  f.contact(.553,0,.076,.251,.216)
  return {point:[-.101,.741,.184],cue:'burble',label:'Listen to the shell',time:3.6,pose(t){
    shell.rotation.z=-.271+.947*sin(PI*t)**2
    shell.rotation.x=-.063-.151*sin(PI*t)**2
  }}
}

// The watchkeeper's horizon stays fixed while the sun and moon travel
// around the blue globe on a wheel nested inside the outer brass arms.
function observatory(f:Fittings):Motion{
  const d=f.paint,[dark,lapis,glass,edge,rust]=f.palette
  const pivot=V(0,.569,0)
  d.stroke([[0,0,0],[0,.157,0]],[.396,.401,.354,.204,.212],dark,24,5,.84)
  for(const s of [-1,1]){
    d.stroke([[0,.093,0],[s*.402,.2,0],[s*.533,.441,0],[s*.512,.58,0]],
      [.064,.049,.024,.054],gold,8,10)
    d.egg([s*.511,.58,0],[.055,.055,.056],edge,9,5)
    d.egg([s*.511,.58,.043],[.032,.032,.025],lapis,8,5)
  }
  d.ring(pivot,front,.475,.034,dark,38,6)
  d.ring(pivot.clone().setZ(.03),front,.475,.012,edge,38,5)
  for(let i=0;i<24;i++){
    const a=TAU*i/24
    const p=(r:number)=>V(r*sin(a),.569+r*cos(a),.037)
    d.stroke([p(.456),p(i%3?.483:.511)],i%3?.004:.009,edge,5,1)
  }
  d.egg([0,1.046,0],[.067,.067,.041],rust,11,6)
  for(let i=0;i<8;i++){
    const a=i*TAU/8,r=i%2?.078:.113
    lance(d,[0,1.049,.043],[r*cos(a),1.049+r*sin(a),.043],.022,[0,0,.016],front,edge,flax,4)
  }
  const dial=new Draw()
  dial.ring([0,0,0],front,.351,.013,edge,32,6)
  dial.ring([0,0,0],[.386,.873,.259],.352,.027,lapis,30,6)
  dial.ring([0,0,0],[-.718,.338,.261],.257,.013,edge,28,6)
  for(let i=0;i<4;i++){
    const a=i*TAU/4
    dial.stroke([[0,0,0],[.351*cos(a),.351*sin(a),0]],.009,gold,5,1)
  }
  for(let i=0;i<12;i++){
    const a=(i+.5)*TAU/12
    dial.egg([.351*cos(a),.351*sin(a),0],[.021,.021,.021],i%2?glass:flax,7,4)
  }
  dial.egg([0,0,0],[.149,.149,.149],(u,v)=>tint(lapis,.57+.43*v+.167*sin(u*TAU*5+v*7)),18,10)
  dial.ring([0,0,0],[0,.814,.191],.147,.011,edge,24,5)
  dial.egg([0,.351,0],[.079,.079,.075],0xffa737,13,7)
  dial.egg([0,.351,.051],[.048,.048,.037],flax,10,6)
  dial.egg([0,-.351,0],[.063,.063,.063],glass,12,6)
  const orbit=dial.build(at(f.group,pivot))
  orbit.name='Night watch · orbits'
  f.contact(0,0,0,.501,.402)
  return {point:[0,.569,.149],cue:'chime',label:'Turn the sky',time:4.47,pose(t){
    orbit.rotation.z=.514+TAU*smooth(0,1,t)
  }}
}

// A miniature propagator. Three thin enamel grooves and a pair of
// reflected glints describe the cover, leaving the cutting legible
// without a second transparent surface in front of the window glass.
function propagator(f:Fittings):Motion{
  const d=f.paint,[dark,leaf,pale,edge,pink]=f.palette
  d.stroke([[0,0,0],[0,.157,0]],[.267,.291,.342,.338],dark,24,6)
  d.ring([0,.133,0],up,.343,.023,edge,25,5)
  d.egg([0,.156,0],[.289,.019,.279],0x783830,16,5)
  d.stroke([[0,.149,0],[-.033,.263,0],[.044,.379,0],[0,.473,0]],
    [.019,.014,.011],leaf,6,8)
  for(let i=0;i<6;i++){
    const a=i*TAU/6,p=V(.231*cos(a),.294+.056*sin(i*5),.221*sin(a))
    lance(d,[0,.179+.009*i,0],p,.071,[0,.078,0],up,i%2?dark:leaf,i%2?leaf:pale,5)
  }
  for(let j=0;j<2;j++)for(let i=0;i<6;i++){
    const a=(i+.5*j)*TAU/6,r=.182-.072*j,h=.486+.063*j
    lance(d,[0,.446,0],[r*cos(a),h,r*sin(a)],.069,[0,-.079,0],[0,-1,0],
      j?0xff823c:pink,j?0xffe793:0xff976c,6)
  }
  d.egg([0,.466,0],[.071,.076,.071],edge,10,7)
  d.egg([0,.528,0],[.041,.041,.041],0xfffaca,9,5)
  for(const s of [-1,1]){
    d.stroke([[s*.548,.016,0],[s*.428,.791,0],[s*.361,1.231,0],[0,1.434,0]],
      [.053,.024,.019,.031],leaf,7,14)
    d.stroke([[s*.531,.021,.041],[s*.417,.79,.021],[s*.342,1.23,.024],[0,1.43,.03]],.009,edge,5,13)
    d.stroke([[s*.545,0,0],[s*.546,.078,0]],[.095,.078,.082],gold,10,4)
    for(const [x,y] of [[.474,.443],[.423,.811],[.371,1.152]]){
      lance(d,[s*x,y,0],[s*(x+.208),y+.267,0],.082,[0,.089,.022],front,dark,pale,5)
    }
  }
  // The foot ring rides two bronze guides. No hanging stem passes
  // through the glass dome or the open space beneath it as it rises.
  for(const s of [-1,1]){
    const x=.36*s
    d.stroke([[x,.102,0],[x,.741,0]],.008,gold,6,1)
    d.stroke([[x,.725,0],[s*.441,.725,0]],.014,leaf,6,1)
    d.stroke([[s*.319,.093,0],[x,.102,0]],.02,edge,6,1)
  }
  d.egg([0,1.438,0],[.047,.066,.045],gold,8,5)
  const canopy=new Draw()
  for(const s of [-1,1]){
    canopy.stroke([[s*.315,.163,0],[s*.354,.163,0]],.011,edge,6,1)
    canopy.ring([s*.36,.163,0],up,.015,.006,edge,9,4)
  }
  const glass=(a:number,t:number)=>V(.312*cos(a)*t,.617+.249*Math.sqrt(1-t*t),.312*sin(a)*t)
  canopy.ring([0,.163,0],up,.312,.022,edge,26,5)
  canopy.ring([0,.209,0],up,.312,.006,0xbce8ce,24,4)
  canopy.ring([0,.617,0],up,.312,.011,0xa5d6b8,26,5)
  canopy.ring([0,.826,0],up,.167,.009,edge,22,4)
  for(let i=0;i<5;i++){
    const a=i*TAU/5+.933
    canopy.stroke([[.312*cos(a),.161,.312*sin(a)],glass(a,1),
      glass(a,.86),glass(a,.49),glass(a,.126),[0,.869,0]],.009,i%2?edge:0xc7ffe3,5,14)
  }
  for(const [a,b] of [[.624,.714],[.75,.772],[2.493,2.545]]){
    canopy.sheet(2,5,(u,v)=>[.316*cos(mix(a,b,u)),.264+.271*v+.046*u,.316*sin(mix(a,b,u))],
      (_,v)=>tint(0xd6fff4,.74+.341*v))
  }
  canopy.stroke([[0,.841,0],[0,.886,0]],[.094,.064,.039,.041],gold,10,5)
  canopy.egg([0,.894,0],[.035,.022,.035],pale,8,5)
  const bell=canopy.build(f.group)
  bell.name='Bell jar · lifting frame'
  f.contact(0,0,0,.491,.406)
  return {point:[0,.574,.248],label:'Lift the bell jar',cue:'seed',time:3.97,pose(t){
    bell.position.y=.448*(smooth(0,.319,t)-smooth(.641,1,t))
  }}
}

// A length of pieced sailcloth has become a kite. The spine turns
// in a brass ferrule while the frame stays clamped to the table.
function kite(f:Fittings):Motion{
  const d=f.paint,[plum,teal,peach,edge,coral]=f.palette
  const silk=new Draw(),pivot=V(-.14,.763,-.095)
  d.stroke([[-.14,0,-.236],[-.14,.761,-.236],pivot],[.031,.022,.031],gold,8,8)
  d.stroke([[-.14,0,-.236],[-.14,.118,-.236]],[.126,.123,.082,.065],plum,12,5)
  silk.egg([0,0,0],[.052,.052,.052],gold,10,6)
  for(const side of [-1,1]){
    const edgeAt=(u:number,v:number)=>V(side*u*.62*(1-.09*v),mix(.449-.388*u,-.46+.639*u-.139*u*u,v),
        .024+.094*sin(PI*u)*sin(PI*v))
    const band=(u:number,v:number)=>edgeAt(u,v+.085*sin(PI*u*2)*(1-Math.abs(2*v-1)))
    silk.sheet(18,16,band,(u,v)=>tint(v<.188?plum:v<.25?edge:v<.377?coral:v<.625?teal:v<.75?peach:plum,
      .91+.109*sin(7*u)+.072*cos(16*v)))
    for(const v of [0,.272,.687,1])silk.stroke(Array.from({length:13},(_,i)=>band(i/12,v)),
      v===0||v===1?.013:.008,v<.5?flax:edge,5,15)
    const eye=band(.45,.488)
    silk.egg(eye,[.105,.1,.024],plum,14,6)
    silk.ring(eye.clone().setZ(eye.z+.019),front,.087,.009,edge,17,5)
    silk.egg(eye.clone().setZ(eye.z+.035),[.049,.044,.013],teal,10,5)
    silk.egg(eye.clone().add(V(.021,.012,.043)),[.019,.017,.016],flax,7,5)
    const tie=(v:number)=>V(side*(.056+.356*v+.055*sin(v*TAU)),-.406-.166*v+.077*sin(v*TAU),.063+.118*v)
    silk.stroke(Array.from({length:16},(_,i)=>tie(i/15)),.009,edge,5,18)
    for(const v of [.45,.926])for(const q of [-1,1]){
      const p=tie(v)
      lance(silk,p,p.clone().add(V(.038*q,-.098*q,0)),.041,[0,0,.019],front,coral,peach,4)
    }
  }
  silk.stroke([[0,.465,.024],[0,-.46,.024]],.014,gold,6,1)
  silk.egg([0,0,.041],[.041,.064,.024],edge,10,5)
  const flying=silk.build(at(f.group,pivot))
  flying.name='Sailcloth kite'
  // The sewing caddy uses a planed keel and two curved gunwales.
  for(const s of [-1,1]){
    const edgeOf=(u:number,v:number)=>V(.535+(u-.5)*.571,.006+v*(.154+.05*cos(u*TAU)),
      .203+s*sin(PI*u)*(.073+.063*v))
    f.wood.sheet(12,3,edgeOf,cedar)
    d.stroke(Array.from({length:11},(_,j)=>edgeOf(j/10,1)),.011,edge,5,12)
  }
  for(const [x,c] of [[.458,coral],[.602,teal]]){
    d.stroke([[x,.023,.203],[x,.216,.203]],.057,c,10,4)
    d.stroke([[x,.205,.203],[x,.238,.203]],.065,edge,10,1)
    d.egg([x,.239,.203],[.015,.006,.015],ink,6,4)
  }
  f.contact(.53,0,.212,.338,.184)
  return {point:[-.14,.767,-.04],label:'Test the kite',cue:'flutter',time:3.87,pose(t){
    flying.rotation.z=.126+.159*sin(TAU*t*2)*sin(PI*t)**2
    flying.rotation.y=.007+.203*sin(TAU*t*3)*sin(PI*t)**2
  }}
}

// Quiet corner at the head of the stairs. The rug is woven right to
// its scalloped edge and sits flat enough for a visitor to step across.
function easySeat(f:Fittings,id:number){
  const t=f.wood,d=f.paint,[dark,main,pale,band,dye]=f.palette
  const petals=[11,8,7,4][id],height=[1.042,1.316,1.117,.961][id]
  const hem=(u:number,r:number,y:number)=>{
    const a=TAU*u,edge=r*(.967+.033*cos(a*petals))
    return V(.884*sin(a)*edge,y,.48+1.02*cos(a)*edge)
  }
  const border=[dark,main,pale,main,band,dark,main]
  const stops=[0,.25,.659,.68,.731,.748,.898,1]
  for(let j=0;j<border.length;j++){
    d.sheet(44,1,(u,v)=>hem(u,mix(stops[j],stops[j+1],v),.009),
      (u,v)=>tint(border[j],.742+.098*sin(12*TAU*u)+.111*v))
  }
  for(let j=0;j<petals;j++){
    const u=j/petals
    lance(d,hem(u,.308,.013),hem(u,.606,.013),.054,[0,.001,0],[0,.06,0],dark,j%2?pale:band,4)
    d.egg(hem(u,.82,.014),[.041,.004,.038],j%2?pale:dye,6,3)
  }
  f.contact(0,.014,.036,.646,.586,.59)
  // Bent side rails take the back load. The oldest chair has high
  // wings around the ears. The sail loft's is a low, striped canvas.
  const back=(u:number,v:number)=>{
    const b=2*u-1
    const rake=[.118,.097,.097,.176][id]
    const curl=id===1?.151:.06
    const h=height-.147*b*b+(id===0?.044*cos(5*PI*b):id===2?.051*cos(3*PI*b):id===3?.191*b*b:0)
    return V(b*(.311+.034*v),mix(.39,h,v),-.224-rake*v+curl*b*b+.048*sin(v*PI))
  }
  for(const s of [-1,1]){
    const x=.31*s
    for(const q of [-1,1]){
      const z=.276*q
      const start=V((.291+(id===3?.03*q:0))*s,.046,z)
      const end=V(x,.427,.217*q)
      if(id===3){end.z*=-1;end.x+=.03*q*s}
      t.stroke([start,end],[.036,.026,.046],cedar,8,3)
      d.stroke([start.clone().setY(.009),start.clone().setY(.056)],[.045,.041],band,9,1)
    }
    const side=back((s+1)/2,1)
    t.stroke([[x,.328,-.221],[x,.662,-.236],side],[.033,.025,.039],cedar,8,9)
    d.egg(side,[.04,.05,.04],band,8,6)
    if(id===3)continue
    t.stroke([[x,.337,.217],[s*.35,.643,.231],[s*.367,.654,-.007],[x,.661,-.229]],
      [.03,.043,.041,.03],oak,8,9)
    d.ring([s*.342,.576,.243],up,.045,.01,band,10,4)
    if(id===2)lance(d,[x,.474,.239],[s*.401,.695,.062],.051,[0,.046,0],[s,0,.47],main,pale,6)
  }
  t.stroke([[0,.309,0],[0,.378,0]],[.354,.372,.351],root,22,3,.938)
  d.egg([0,.4,.045],[.357,.106,.313],(u,v)=>tint(main,.79+.22*v+.083*cos(u*7*TAU)),20,8)
  const seam=Array.from({length:25},(_,i)=>V(.357*sin(TAU*i/24),.406,.045+.313*cos(TAU*i/24)))
  d.stroke(seam,.009,band,5,24,1,false)
  const stripe=[dark,main,main,main,main,pale,main,main,main,dye]
  d.sheet(30,7,back,(u,v)=>{
    const panel=sin(u*TAU*(id===0?10:5)),rim=1-Math.abs(u*2-1)
    if(id===3)return tint(stripe[Math.round(u*30)%10],.873+.117*v)
    const tone=rim<.129?dark:id===2&&panel<0?pale:main
    return tint(tone,.811+.196*v+.106*panel)
  })
  for(const v of [.04,.899,1]){
    const path=Array.from({length:33},(_,j)=>back(j/32,v))
    d.stroke(path,v===1?.02:.009,v===1?dark:band,5,id===0?32:18,1,false)
  }
  if(id===2){
    for(let i=1;i<6;i++){
      const u=i/6
      lance(d,back(.49,.095),back(u,.839),.063,[0,0,.058],front,dark,pale,6)
    }
  }else if(id!==3){
    for(let i=-1;i<=1;i++){
      const p=back(.5+i*.213,.581)
      d.egg(p,[.03,.037,.023],dark,8,5)
      d.egg(p.setZ(p.z+.021),[.017,.024,.013],band,7,4)
    }
  }
}

// Clothes air on a narrow open shelf, with rounded ends on the folds.
function linenPress(f:Fittings,id:number){
  const t=f.wood,d=f.paint,[dark,main,pale,band,dye]=f.palette
  const h=id===1?.854:.666
  f.contact(0,0,0,1.027,.519,.59)
  for(const side of [-1,1]){
    const x=.732*side
    t.beam([x,.035,-.286],[x,.035,.286],.124,.07,root)
    t.beam([x,.073,0],[x,h-.031,0],.092,.649,cedar)
    d.beam([x,.087,.32],[x,h-.052,.32],.053,.032,dark)
    d.egg([x,h*.72,.351],[.023,.024,.014],band,7,4)
  }
  const shelf=h*.343
  t.beam([-.718,h*.47,-.297],[.718,h*.47,-.297],.047,h*.791,root)
  t.beam([-.72,shelf,0],[.72,shelf,0],.631,.058,cedar)
  t.beam([-.823,h-.039,0],[.823,h-.039,0],.715,.078,oak,up,.318)
  d.beam([-.819,h-.034,.359],[.819,h-.034,.359],.011,.019,band)
  t.beam([-.701,shelf*.649,0],[.701,shelf*.649,0],.599,shelf*.707,root)
  const stack=(x:number,sign:number,n:number)=>{
    for(let j=0;j<n;j++){
      const y=shelf+.039+.083*j
      const tone=[dark,pale,main,dye][(j+id+(sign===1?0:1))%4]
      const fold=(u:number,v:number)=>{
        const a=v*PI
        return V(x+.559*(u-.5)+sign*.018*cos(j*2),
          y+.043*(1-cos(a))+.011*sin(13*u+j),.233+.067*sin(a)+.017*cos(11*u+j))
      }
      d.sheet(11,5,fold,(u,v)=>tint(tone,(u>.759&&u<.849?.613:.841)+.16*v+.097*cos(13*u)))
      d.beam([x-.267,y+.043,-.004],[x+.267,y+.043,-.004],.481,.081,tone)
      for(const u of [0,1])d.sheet(1,5,(t,v)=>{
        const p=fold(u,v)
        p.z=mix(.166,p.z,t)
        return p
      },tint(tone,.814))
      for(const u of [.152,.818]){
        d.stroke(Array.from({length:6},(_,i)=>fold(u,i/5)),.007,band,4,5)
      }
    }
  }
  for(const s of [-1,1]){
    stack(.345*s,s,s===1&&id!==1?2:id===1?4:3)
    const y=.64*shelf
    d.beam([.016*s,y,.307],[.67*s,y,.307],.026,shelf*.556,main)
    d.egg([s*.343,y,.331],[.043,.043,.026],band,9,6)
    d.egg([s*.344,y,.352],[.021,.021,.013],dark,8,5)
  }
  keepsakes(f,id,h)
  for(const s of id===0?[-1,1]:id===1?[1]:[]){
    const z=s*.116,c=.282+s*.116
    d.stroke([[c,h,z],[c,h+.022,z]],.149,main,15,1)
    d.stroke([[c,h+.022,z],[c,h+.134,z]],[.058,.069,.091,.088],flax,14,4)
    d.ring([c,h+.134,z],up,.09,.007,dye,15,5)
    d.egg([c,h+.134,z],[.083,.004,.083],0x94442a,12,4)
    f.contact(c,h,z,.205,.213,.36)
  }
}

// Bedside objects tell four different stories. Nao serves tea for two.
// Isao has binoculars and one cup on watch, Rin brings in garden fruit,
// and Kei pins a paper sail to a piece of the family's midnight cloth.
function keepsakes(f:Fittings,id:number,h:number){
  const d=f.paint,[dark,main,pale,band,dye]=f.palette
  if(id===1){
    for(const s of [-1,1]){
      const x=-.218+.129*s
      d.stroke([[x,h+.125,.159],[x,h+.125,-.162]],[.125,.104,.087,.061,.067],dark,13,7)
      for(const [z,r] of [[.125,.109],[-.131,.067]])d.ring([x,h+.125,z],front,r,.012,band,13,5)
      d.egg([x,h+.125,.157],[.105,.105,.018],main,13,6)
      d.egg([x-.037,h+.153,.174],[.029,.026,.006],pale,8,4)
    }
    d.stroke([[-.347,h+.125,-.029],[-.089,h+.125,-.029]],.024,gold,7,1)
    d.stroke([[-.218,h+.125,-.081],[-.218,h+.125,.027]],.041,main,9,1)
    f.contact(-.217,h,0,.39,.25)
    return
  }
  if(id===2){
    const x=-.331
    d.stroke([[x,h,.032],[x,h+.318,.032]],[.104,.157,.141,.08,.071,.077],(_,v)=>tint(main,.841+.259*v),14,7)
    d.ring([x,h+.301,.032],up,.075,.012,band,13,5)
    for(let j=-1;j<=1;j++){
      const p=V(x+j*.223,h+.791-.149*j*j,.036*j)
      d.stroke([[x,h+.315,.032],[x+j*.068,h+.496,.032],p],[.012,.009,.004],dark,5,6)
      for(const s of [-1,1]){
        lance(d,[x+j*.066,h+.482,.032],[x+j*.077+.142*s,h+.592,.046],
          .046,[s*.03,.046,.031],front,dark,pale,4)
      }
      for(let k=0;k<5;k++){
        const a=k*TAU/5+j*.34
        lance(d,p,p.clone().add(V(.121*cos(a),.107*sin(a),.029)),.045,[0,0,-.027],front,dye,j?flax:band,4)
      }
      d.egg(p.clone().setZ(p.z+.018),[.037,.035,.025],gold,8,4)
    }
    d.stroke([[.298,h,0],[.298,h+.128,0]],[.126,.223,.242],dark,16,4)
    d.ring([.298,h+.126,0],up,.241,.012,band,16,4)
    for(const [x,y,z] of [[.184,.157,-.036],[.367,.159,.081],[.381,.153,-.119],[.264,.294,.006]]){
      d.egg([x,h+y,z],[.095,.089,.1],(_,v)=>tint(0xff8736,.72+.386*v),10,6)
      lance(d,[x,h+y+.088,z],[x+.111,h+y+.096,z],.036,[0,.029,.02],up,dark,main,4)
    }
    for(const x of [-.321,.311])f.contact(x,h,0,.283,.222)
    return
  }
  if(id===3){
    const cloth=(u:number,v:number)=>V(-.528+1.036*u,h+.009+.006*sin(21*u+2*v),.273-.542*v)
    d.sheet(23,4,cloth,(u,v)=>tint(v===0||v===1?main:dark,.98+.169*cos(21*u)))
    for(const s of [-1,1]){
      const point=(u:number,v:number)=>V(-.082+.353*u*(1-v)*s,h+.02+.014*sin(PI*u),.214-.473*v)
      d.sheet(8,4,point,s===1?flax:pale)
      d.stroke([point(1,0),point(0,1)],.006,dye,5,1)
      for(const p of [point(1,0),point(.109,.154)]){
        d.stroke([p,p.clone().add(V(.018*s,.051,0))],.004,band,5,1)
        d.egg(p.clone().add(V(.018*s,.051,0)),[.019,.02,.021],dye,7,4)
      }
      const x=.411+.052*s
      d.ring([x,h+.019,.138],up,.046,.009,band,12,5)
      lance(d,[x,h+.019,.094],[.411-.032*s,h+.019,-.204],.022,[0,.009,0],up,0x789192,flax,4)
    }
    d.egg([.411,h+.034,-.092],[.014,.011,.014],band,7,4)
    f.contact(0,h,0,.651,.328,.41)
    return
  }
  const x=-.288
  d.stroke([[x,h,0],[x,h+.044,0]],[.279,.302],dark,18,2,.76,false)
  d.sheet(18,1,(u,v)=>[x+.302*v*cos(TAU*u),h+.044,.302*.76*v*sin(TAU*u)],dark)
  d.stroke([[x,h+.044,0],[x,h+.273,0]],[.129,.182,.197,.179,.116],(_,v)=>tint(main,.81+.35*v),18,7)
  d.ring([x,h+.266,0],up,.117,.015,band,17,5)
  d.egg([x,h+.278,0],[.116,.039,.116],dye,14,6)
  d.egg([x,h+.325,0],[.028,.03,.028],band,8,6)
  d.stroke([[x-.11,h+.121,0],[x-.247,h+.177,0],[x-.312,h+.303,0]],[.091,.041,.048],main,10,8)
  d.stroke([[x-.312,h+.303,0],[x-.314,h+.316,0]],.053,band,10,1)
  d.egg([x-.317,h+.321,0],[.039,.007,.039],ink,9,4)
  d.stroke([[x-.17,h+.214,0],[x-.173,h+.445,0],[x,h+.52,0],[x+.174,h+.443,0],[x+.168,h+.229,0]],
    .017,gold,7,15)
  f.contact(x,h,0,.383,.304)
}

// One planked top, with a continuous chamfer along both half-rounds.
// Project the grain in desk space so it doesn't fan out at either end.
function deskTop(t:Draw){
  const bevel=.108*.5*.374
  const rim=(u:number,y:number,cut:number)=>{
    const i=Math.round(u*18)%18,s=i<9?1:-1,a=(i%9)*PI/8
    return V(s*(.746+(.137-cut)*sin(a)),y,-s*(.4395-cut)*cos(a))
  }
  for(const top of [true,false]){
    const y=top?0:-.108,sign=top?-1:1
    const face=tint(oak,1.12),center=t.add(V(0,y,0),face)
    for(let i=0;i<18;i++){
      const p=rim(i/18,y,bevel),next=center+1+(i+1)%18
      const index=t.add(p,face,p.x*.32,p.z*.64)
      t.indices.push(center,top?next:index,top?index:next)
    }
    const cut=(u:number,v:number)=>rim(u,y+sign*v*bevel,bevel*(1-v))
    t.sheet(18,1,cut,oak,(u,v)=>{
      const p=cut(u,v)
      return [p.x*.32,p.z*.64]
    },!top)
  }
  t.sheet(18,1,(u,v)=>rim(u,mix(bevel-.108,-bevel,v),0),tint(oak,1.12),
    (u,v)=>[u*1.4,v*.061],true)
}

function desk(f:Fittings,id:number):Motion{
  const t=f.wood,d=f.paint,[dark,main,pale,band]=f.palette
  const height=[.681,.733,.608,.681][id]
  f.group.position.y=height
  f.contact(0,-height,0,1.09,.64,.56)
  deskTop(t)
  for(const s of [-1,1]){
    const x=.746*s
    t.beam([x*.825,-height+.042,-.38],[x*.825,-height+.042,.38],.133,.084,root,up,.31)
    for(const q of [-1,1]){
      const p=V(.617*s,-height+.064,.292*q),b=V(.627*s,-.09,.313*q)
      const cross=id===1||id===2
      if(cross){
        b.x*=-1
        p.z+=.042*s;b.z+=.042*s
        if(s===1){
          d.stroke([[0,-height*.5,.215*q],[0,-height*.5,.388*q]],.034,root,8,1)
          d.egg([0,-height*.5,.385*q],[.043,.043,.02],band,9,5)
        }
      }
      t.stroke([p,p.clone().lerp(b,.53).add(V(0,.018,cross?0:.055*q)),b],[.059,.039,.053],cedar,8,6)
      d.ring(p.clone().setY(-height+.087),up,.057,.01,band,10,4)
    }
    if(id===0||id===3){
      t.beam([.014*s,-.235,0],[.553*s,-.235,0],.682,.249,root)
      d.beam([.031*s,-.233,.356],[.539*s,-.233,.356],.041,.187,main)
      d.egg([.298*s,-.231,.386],[.071,.052,.031],dark,10,6)
      d.ring([.298*s,-.257,.413],front,.047,.009,band,14,5)
    }
  }
  for(const s of [-1,1])d.beam([-.739,-.071,s*.441],[.739,-.071,s*.441],.009,.015,pale)
  return [listeningShell,observatory,propagator,kite][id](f)
}

/** The four heirlooms play once and come back to their original rest
 * position. Their moving parts share one pivot each. No per-frame
 * rebuilding, additional textures or persistent inventory state. */
export function upperFittings(w:World,id:number,block:Block):Update{
  const collection=new Fittings(w.root,id,[0,upperLevel,0]),plan=plans[id]
  collection.group.name='Upper retreat'
  function piece(label:string,p:Placement,r:number,length:number){
    const {x,z,yaw}=p
    const f=new Fittings(collection.group,id,[x,0,z],yaw)
    f.group.name=label
    const n=Math.ceil((length-r)*2/r)
    for(let j=0;j<=n;j++){
      const dx=n?(length-r)*(2*j/n-1):0
      block(x+cos(yaw)*dx,z-sin(yaw)*dx,r+.044)
    }
    if(n)for(const s of [-1,1])for(const q of [-1,1]){
      const u=(length-.113)*s,v=(r-.071)*q
      block(x+cos(yaw)*u+sin(yaw)*v,z-sin(yaw)*u+cos(yaw)*v,.144)
    }
    return f
  }
  const table=piece('Heirloom',plan.desk,.483,.887)
  const m=desk(table,id)
  table.finish(collection)
  const seat=piece('Easy seat',plan.seat,.465,.465)
  easySeat(seat,id)
  seat.finish(collection)
  const press=piece('Linen press',plan.press,.367,.832)
  linenPress(press,id)
  press.finish(collection)
  collection.wood.build(collection.group,'wood').name='Upper joinery'
  collection.paint.build(collection.group).name='Upper enamel'
  collection.shade.build(collection.group,new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true,transparent:true,blending:T.MultiplyBlending,
    depthWrite:false,forceSinglePass:true,premultipliedAlpha:true
  }),false,false).name='Upper contact'
  const anchor=at(table.group,m.point),eye=V()
  let elapsed=m.time
  const enabled=()=>elapsed>=m.time&&w.root.visible&&
    w.root.worldToLocal(w.camera.getWorldPosition(eye)).y>=upperLevel+.7
  anchor.name=m.label
  w.addAction({anchor,label:m.label,radius:.29,reach:2.33,enabled,use(){
    if(!enabled())return
    elapsed=0
    w.sound(m.cue,anchor.getWorldPosition(V()))
  }})
  m.pose(0)
  return (_,dt)=>{
    if(elapsed>=m.time)return
    elapsed=Math.min(m.time,elapsed+dt)
    m.pose(elapsed>=m.time?0:elapsed/m.time)
  }
}
