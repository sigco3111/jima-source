import * as T from 'three'
import {Draw,V,col,tint,material} from './shape.ts'
import {oval} from './botany.ts'
import {smooth,TAU} from './math.ts'
import {box} from './luma-draw.ts'
import {Court,arc,bench,lantern,line,mount,polar,post,shift,up,face,deep,tide,plum,shell,straw,rose,honey,clay,oak,cedar,type P} from './settlement-craft.ts'

const {sin,cos,PI,sqrt,max}=Math

// A hollow louvre draws warm air out through the centre of the roof.
// Every rafter meets the same curved ring, including the long end bays.
function canopy(h:Court){
  const {paint,wood,fine}=h
  const roof=(a:number,v:number)=>{
    const flute=sin(8*a)**2
    const lip=1+.049*flute*v*v
    return V((1.02+4.02*v)*lip*sin(a),3.153+1.608*(1-v)**2+.151*v**4+.244*cos(2*a)*v-.154*flute*v,
      (.741+2.549*v)*lip*cos(a))
  }
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=3.74*s,z=1.906*t,a=Math.atan2(x/5.04,z/3.29)
      post(h,x,z,3.169,tide)
      const foot=V(x,1.927,z)
      for(const sign of [-1,1]){
        const elbow=V(x+.126*sign,2.753,z)
        wood.stroke([foot,elbow,roof(a+.364*sign,.956)],[.123,.093,.146],cedar,8,9)
      }
      line(wood,[foot,roof(a,.614)],.107,oak)
    }
    post(h,s*4.476,0,3.152,rose)
    wood.stroke([[s*3.74,3.04,-1.906],[s*4.476,2.917,0],[s*3.74,3.04,1.906]],.144,oak,9,13)
    const beam=(u:number)=>V((u-.5)*7.59,3.019+.535*sin(u*PI),s*1.906)
    line(h.distant,arc(5,beam),.138,oak,4)
    line(wood,arc(16,beam),.138,cedar)
    for(const t of [-1,1]){
      const p=V(3.74*t,1.93,1.906*s),q=beam(t===1?.73:.27)
      wood.stroke([p,shift(p,-.47*t,.832),q],[.117,.091,.14],oak,8,8)
      paint.stroke([shift(p,0,.14,.084*s),shift(p,-.47*t,.828,.098*s),shift(q,0,0,.1*s)],.032,straw,5,9)
    }
    const lace=(u:number)=>shift(beam(u),0,-.18-.44*sin(PI*u))
    line(paint,[beam(0),...arc(16,lace),beam(1)],.023,straw)
    for(let j=0;j<7;j++){
      const u=(j+1)/8
      lantern(h,lace(u),j%2?.29:.413,j%2?.109:.147,j%2?tide:rose)
    }
  }
  wood.sheet(64,7,(u,v)=>roof(TAU*u,v),(u,v)=>tint(0xa45d3d,.67+.29*v+.137*cos(TAU*u*16)),(u,v)=>[1.66*v,9*u])
  for(const v of [0,.38,.735,1]){
    line(wood,arc(64,u=>roof(TAU*u,v)),.113,oak)
    line(paint,arc(64,u=>shift(roof(TAU*u,v),0,-.098)),.027,v===1?honey:straw,3)
  }
  // Three overlapping courses of cured flower scales. The edge stitches
  // are painted on the same fold as the dyed shell above each one.
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    const dye=[0xc64137,0xe45432,0xef773b,0xd14a34][i%4]
    // Keep each folded eave in silhouette from below the bridge.
    h.distant.sheet(2,5,(u,v)=>shift(roof(a+u*TAU/16,v),0,.135),
      (u,v)=>tint(v<.34?0xf39538:dye,.78+.18*sin(u*PI)+.212*v))
    line(wood,arc(10,v=>shift(roof(a,v),0,-.078)),.092,cedar)
    line(paint,arc(12,v=>shift(roof(a,v),0,.137)),.042,straw)
    for(let j=0;j<3;j++){
      const tile=(u:number,v:number)=>shift(roof(a+u*TAU/16,(j+v*(1+.102*sin(PI*u)))/3),0,.076+.09*v+.035*sin(u*PI))
      paint.sheet(7,4,tile,(u,v)=>tint(j===0?0xf39538:dye,.692+.306*sin(u*PI)+.314*v))
      paint.sheet(7,1,(u,v)=>shift(tile(u,1),0,-.089*v),(_,v)=>tint(clay,1-.489*v))
      fine.sheet(7,1,(u,v)=>shift(tile(u,.879+v*.058),0,.011),j===2?shell:honey)
      if(j!==1)fine.sheet(2,6,(u,v)=>shift(tile(.5+.166*sin(v*PI)*(u*2-1),.132+.685*v),0,.012),
        (_,v)=>tint(j===0?rose:straw,.722+.327*v))
    }
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    const foot=roof(a,0)
    const top=V(.882*sin(a),5.426,.611*cos(a))
    line(wood,[foot,top],.063,cedar)
    paint.sheet(4,2,(u,v)=>shift(foot.clone().lerp(top,v),.225*u*cos(a),.027*u,-.225*u*sin(a)),tide)
  }
  const cap=(a:number,v:number)=>V(sin(a)*1.394*v,5.37+1.048*(1-v)**1.731+.104*v**4,cos(a)*.972*v)
  h.distant.sheet(12,1,(u,v)=>roof(TAU*u,0).lerp(cap(TAU*u,.65),v),0x296465)
  h.distant.sheet(16,3,(u,v)=>cap(TAU*u,v),deep)
  paint.sheet(36,8,(u,v)=>cap(TAU*u,v),(u,v)=>tint(deep,.782+.134*cos(u*TAU*12)+.433*v))
  for(let i=0;i<12;i++)line(paint,arc(8,v=>cap(TAU*i/12,v)),.037,honey)
  line(wood,arc(36,u=>cap(TAU*u,1)),.085,cedar)
  const heart=V(0,6.396,0)
  h.glimmer(heart,.166,.278,.8)
  h.flame.egg(heart,[.166,.278,.166],honey,10,6)
  for(let i=0;i<6;i++){
    const a=TAU*i/6
    oval(h.leaf,shift(heart,0,-.19),polar(heart,a,.538,.261+.22*cos(3*a)),.169,up,.054,tide,0xe4e765,5)
  }
}

function boardwalk(h:Court){
  box(h.distant,0,-.034,0,7.94,.119,5.38,0xb47245)
  box(h.distant,0,.031,0,4.556,.014,3.26,0x357275)
  for(let i=0;i<22;i++){
    const z=(i-10.5)*.247
    const r=4.564*sqrt(1-(z/3.147)**2)
    const tone=[0xd89a5f,0xe1a16b,0xd19155,0xc8824c][i%4]
    h.wood.beam([-r,-.034,z],[r,-.034,z],.244,.119,tone)
    for(const s of [-1,1])h.fine.egg([s*(r-.113),.025,z],[.021,.006,.021],oak,6,2)
  }
  // The family runner ends just before the serving aisle. Flat fringe
  // and contrasting weft describe the weave without a new texture.
  h.paint.beam([-2.278,.031,0],[2.278,.031,0],3.26,.014,0x357275)
  for(const s of [-1,1]){
    for(const [off,col] of [[.032,straw],[.116,rose],[.181,straw]]){
      h.fine.sheet(1,1,(u,v)=>[s*(2.278-off-.045*u),.04,(v-.5)*3.24],col)
      h.fine.sheet(1,1,(u,v)=>[(v-.5)*4.149,.041,s*(1.63-off-.045*u)],col)
    }
    for(let i=0;i<31;i++){
      const z=(i-15)*.101
      h.fine.sheet(1,1,(u,v)=>[s*(2.269+.126*u),.028+.012*(1-u),z+.045*v+.031*u],i%3?shell:honey)
    }
  }
}

// Broad bands of slip and turned rims share the vessel wall. The last
// sector joins the first so the glaze has no hard vertical seam.
function turned(d:Draw,p:P,n:number,rows:number[][],scale=1){
  const start=d.count
  for(const [r,y,dye] of rows){
    const row=d.count
    for(let j=0;j<n;j++){
      const a=j*TAU/n
      const k=d.add(polar(p,a,r*scale,y*scale),tint(dye,.97+.11*sin(3*a+y)+.06*cos(7*a-y)),.4,.5)
      const next=j===n-1?row:k+1
      if(row!==start)d.quad(k-n,next-n,next,k)
    }
  }
}

// Pink salt bulbs with a bent neck and a raised vein on each clove.
function bulb(d:Draw,p:P,r:number){
  const phase=17*p.z+9*p.x
  const tip=polar(p,phase,r*.215,1.05*r)
  const shade=col(0x982f56),pink=col(0xff91a2),light=col(shell)
  d.sheet(10,5,(u,v)=>{
    const a=TAU*u
    const w=[0,.78,1,.879,.302,0][Math.round(v*5)]
    return polar(polar(p,phase,r*.226*v**3),a+phase+.21*v,r*w*(.925+.078*cos(5*a)),r*(2.1*v-.926))
  },(u,v)=>shade.clone().lerp(pink,v*.91).lerp(light,(.27+.27*cos(5*TAU*u))*sin(v*PI*.825)))
  for(let j=0;j<4;j++){
    const a=j*2.4+phase
    oval(d,tip,polar(tip,a,(j?.69:.448)*r,(j?.092:.574)*r),.224*r,up,.253*r,0x136250,0xbccc49,2)
  }
}

function bowl(h:Court,p:P,r:number,dye:number){
  const {paint,fine}=h
  const lip=shift(p,0,r*.828)
  turned(paint,p,14,[[.46,0,plum],[.496,.081,deep],[.466,.112,honey],[.68,.226,dye],
    [.886,.48,dye],[.97,.716,dye],[1.029,.779,straw],[1.014,.856,shell],
    [.927,.853,shell],[.898,.716,clay],[0,.715,clay]],r)
  turned(fine,p,14,[[.921,.764,0xcd5720],[.808,.795,0xffb03d],[0,.798,0xffd76a]],r)
  for(let i=0;i<3;i++){
    const q=polar(lip,i*2.4,.43*r,-r*.032)
    if(i===1)fine.egg(q,[r*.184,r*.09,r*.155],rose,6,3)
    else oval(fine,q,polar(q,i+1.12,.522*r,.04*r),.124*r,up,.063*r,0x286749,0xa9c63f,2)
  }
}

function bread(h:Court,p:P,r:number){
  const {fine}=h
  fine.egg(p,[r,.728*r,.77*r],(_,v)=>col(0xa64b25).lerp(col(0xffc656),v),11,6)
  for(const i of [-1,0,1]){
    const score=(u:number,v:number)=>{
      const x=i*.412+.294*(u-.5)+.111*(v-.5),z=.566*(u-.5)
      return shift(p,x*r,.741*r*sqrt(max(0,1-x*x-(z/.77)**2)),z*r)
    }
    fine.sheet(5,1,score,shell)
  }
}

function supper(h:Court){
  const {paint,wood,fine,flame}=h
  const z=-.13,y=.777
  box(h.distant,0,y-.063,z,3.766,.126,1.082,cedar)
  box(h.distant,0,.346,-1.145,3.428,.102,.361,0x96453d)
  for(const s of [-1,1]){
    box(h.distant,s*1.518,.328,z,.138,.656,.52,oak)
    box(h.distant,s*1.344,.212,.889,.632,.35,.361,s<0?rose:tide)
  }
  h.distant.stroke([[0,y,z],[0,y+.528,z]],[.35,.46,.245],(_,v)=>v>.5?rose:deep,7,3)
  h.rail(-1.361,z,1.361,z,.571)
  for(let i=0;i<5;i++){
    const off=z+.217*(i-2)
    wood.beam([-1.883,y-.063,off],[1.883,y-.063,off],.214,.126,i%2?cedar:0xe48f4e)
  }
  for(const s of [-1,1]){
    const x=1.518*s
    wood.beam([x,.619,z-.536],[x,.619,z+.536],.15,.14,oak)
    for(const t of [-1,1]){
      wood.beam([x,.041,z+.414*t],[x,.612,z-.117*t],.111,.136,cedar)
      paint.egg([x+.074*s,.606,z+.39*t],[.021,.031,.031],honey,6,3)
    }
    bench(h,s*1.344,.889,.632,s<0?.353:.431,s<0?rose:tide)
  }
  // A high back and a low tread for the littlest bowl.
  for(const s of [-1,1]){
    const x=-1.344+.229*s
    wood.beam([x,.283,1.028],[x,.846,1.107],.068,.072,cedar)
    paint.egg([x,.854,1.105],[.051,.053,.051],honey,7,4)
  }
  for(const y of [.556,.724]){
    wood.beam([-1.59,y,1.083],[-1.088,y,1.083],.093,.064,cedar,face)
  }
  paint.egg([-1.344,.716,1.107],[.132,.119,.044],rose,10,5)
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    oval(fine,V(-1.344,.716,1.154),V(-1.344+.114*sin(a),.716+.091*cos(a),1.143),.021,face,.008,honey,shell,3)
  }
  wood.beam([-1.573,.17,.647],[-1.116,.17,.647],.177,.053,cedar)
  wood.beam([-1.62,.278,z],[1.62,.278,z],.123,.111,oak)
  bench(h,0,-1.145,3.428,.397,rose)
  for(const s of [-1,1]){
    const offset=z+s*.306
    for(const [index,x] of [-1.406,-.777,.799,1.371].entries()){
      const colour=[tide,0xe97142,0x484986,0x95bd52][index]
      const r=x< -1&&s>0?.109:.142
      fine.beam([x-.267,y+.006,offset],[x+.259,y+.006,offset],.375,.01,colour)
      bowl(h,V(x,y+.011,offset),r,x>0?0x488485:0xaf4e44)
      const spoon=V(x+.187,y+.021,offset-.077*s)
      fine.egg(spoon,[.035,.013,.054],straw,7,3)
      line(fine,[spoon,shift(spoon,.008,.004,.22*s)],.012,cedar)
    }
    const tray=V(s*1.069,y+.016,z)
    paint.egg(tray,[.512,.029,.142],straw,12,4)
    for(let i=0;i<4;i++){
      const p=shift(tray,(i-1.5)*.212,.079)
      if(i===1)bulb(fine,p,.078)
      else bread(h,p,.11)
    }
  }
  const center=V(0,y,z)
  // A glazed shell sits in a cradle above the last coals.
  paint.stroke([center,shift(center,0,.143)],[.346,.399],deep,19,1)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    flame.sheet(4,2,(u,v)=>polar(center,a+.132*(2*u-1)*sin(PI*v),.38+.039*v,.024+.101*v),0xf47629)
  }
  const rim=shift(center,0,.478)
  turned(paint,center,24,[[.371,.132,plum],[.399,.151,clay],[.412,.166,honey],[.418,.178,deep],
    [.446,.219,deep],[.464,.298,0x247c84],[.459,.363,0x51beb0],[.455,.387,tide],[.46,.392,clay],
    [.462,.407,straw],[.451,.42,honey],[.424,.43,deep],[.416,.452,deep],
    [.43,.468,clay],[.427,.493,0xf58344],[.407,.503,straw],[.377,.489,honey],[.372,.438,oak]])
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    for(const sign of [-1,1]){
      const base=polar(center,a,.451,.241)
      const tip=polar(center,a+.172*sign,.459,.344)
      oval(fine,base,tip,.022,V(sin(a),0,cos(a)),.007,honey,shell,3)
    }
    oval(fine,polar(center,a,.451,.241),polar(center,a,.46,.358),.02,V(sin(a),0,cos(a)),.009,clay,honey,3)
  }
  for(const s of [-1,1])paint.ring(shift(rim,.501*s,-.089),face,.092,.029,
    (u,v)=>tint(0xd55e32,.78+.39*sin(TAU*u)+.22*cos(TAU*v)),12,5)
  const broth=shift(rim,0,-.024)
  paint.egg(broth,[.396,.014,.396],0xf2942d,22,4)
  for(let i=0;i<13;i++){
    const p=polar(broth,i*2.4,.276*sqrt((i+.5)/13),-.017)
    if(i%4===0)bulb(fine,p,.069)
    else if(i%3)fine.egg(p,[.071,.051,.039],i%2?0xf5d36a:0xe46336,7,4)
    else oval(fine,p,shift(p,.117,.061,.033),.036,up,.063,0x29664e,0x89b44d,4)
  }
  const hinge=shift(rim,0,.037,-.408)
  line(paint,[shift(hinge,-.081),shift(hinge,.081)],.048,honey)
  const lid=new Draw()
  const dome=(a:number,v:number)=>polar(V(0,0,.408),a,.412*v,.172*(1-v*v))
  lid.sheet(28,6,(u,v)=>dome(TAU*u,v),(u,v)=>tint(rose,.72+.51*sin(PI*v)+.141*cos(8*TAU*u)))
  lid.ring(V(0,0,.408),up,.413,.019,honey,28,4)
  for(let i=0;i<8;i++){
    lid.sheet(3,5,(u,v)=>shift(dome(i*PI/4+.114*(u*2-1)*sin(PI*v),.292+.508*v),0,.007),straw)
  }
  turned(lid,V(0,0,.408),12,[[.093,.162,clay],[.085,.178,honey],[.047,.19,straw],
    [.051,.213,deep],[.085,.251,tide],[.078,.277,deep],[.034,.293,honey],[0,.308,shell]])
  const cover=mount(h.root,lid,'paint','Hinged stew lid')
  cover.position.copy(hinge)
  const lever=h.action('stew','Lift the stew lid',shift(rim,0,.096),'burble',8.5,.481,2.622)
  const steam=new Draw()
  for(let i=0;i<4;i++){
    const p=polar(broth,2.4*i,.117+.029*i)
    steam.sheet(3,15,(u,v)=>polar(shift(p,(u-.5)*(.094+.237*v),.778*v),i+7*v,.052+.049*v),
      (u,v)=>tint(0xffdeb1,sin(PI*u)*sin(v*PI)))
  }
  const mist=material('sun')
  mist.blending=T.AdditiveBlending
  mist.transparent=mist.forceSinglePass=true
  mist.depthWrite=false
  const vapour=mount(h.detail,steam,mist,'Steam over the soup',false,false)
  h.motion.push((t,calm)=>{
    const age=t-lever.start
    const open=smooth(0,calm?.83:.461,age)*smooth(8.5,7.66,age)
    cover.rotation.x=-open*1.784
    vapour.visible=open>.02
    vapour.position.y=calm?0:.098+.064*sin(4*t)
    vapour.rotation.y=calm?0:.213*sin(t*2.4)
    mist.opacity=open*(calm?.413:.392+.092*sin(t*4.1))
  })
}

// Bent cedar staves around a recessed bed of packing leaves. The hoops
// follow the same taper as the staves from the floor up to the rolled lip.
function harvestBasket(h:Court,x:number,z:number,r:number){
  const {wood,fine}=h
  const p=V(x,.025,z),n=16
  const lip=shift(p,0,1.63*r)
  h.block(x,z,r)
  const bevel=[0,.086,.94,1]
  for(let j=0;j<n;j++){
    const tone=[0xc25f34,0xe18b4d,0xc8713e,0xdc7739,0xa84e2e][j%5]
    wood.sheet(3,2,(u,v)=>{
      const a=TAU*(j+bevel[Math.round(3*u)])/n
      return polar(p,a,r*((u===0||u===1?.748:.78)+.22*v+.034*sin(PI*v)),r*1.63*v)
    },(u,v)=>tint(tone,(v===.5?1.19:.71)*(u===0||u===1?.42:1)),
    (u,v)=>[v*r+.34*j,.17*j+.09*u])
  }
  for(const t of [.064,.361,.762]){
    const w=.78+.22*t+.034*sin(PI*t)
    const y=t*1.63
    turned(fine,p,n,[[w-.02,y-.058,oak],[w+.033,y-.05,oak],[w+.049,y-.024,t===.361?deep:clay],
      [w+.051,y+.035,t===.361?tide:straw],[w-.006,y+.055,honey]],r)
  }
  turned(fine,lip,n,[[.976,-.089,oak],[1.037,-.056,clay],[1.048,.021,straw],
    [1.01,.049,shell],[.934,.036,honey],[.913,-.049,oak],[.907,-.193,plum],
    [.661,-.147,0x563d31],[.28,.034,0x664833],[0,.074,oak]],r)
  // Fold over the binding before drooping. Each blade starts between
  // two bulbs and bears on the same lip, even on the smaller basket.
  const lined=r<.391
  const length=lined?1.53:1.217
  const blade=[[.36,-.024,0],[.77,.185,.82],[1.077,.128,1],[length,-.253,0]]
  for(let j=0;j<9;j++){
    const a=(j+.5)*TAU/9+x
    const shade=col(0x175647),tip=col(j%3?0x86ba44:0xb3c756)
    const width=lined?.32:.119
    h.leaf.sheet(2,3,(u,v)=>{
      const [reach,y,w]=blade[Math.round(v*3)]
      const high=lined?sin(PI*v)*.159:.016
      const drop=v===1?.074*cos(a*3.21):0
      return polar(lip,a+(2*u-1)*w*width+.079*v,reach*r,r*(y+high+drop+(u===.5?w*width*.35:0)))
    },(u,v)=>shade.clone().lerp(tip,v*.89).multiplyScalar(u===.5?1.22:.93))
  }
  if(lined){
    for(let j=0;j<5;j++){
      const a=j*TAU/5
      const q=polar(lip,a,.28*r,.186*r)
      oval(h.leaf,lip,shift(q,0,.05),.071,up,.043,0x256443,0xb6de55,3)
      bulb(fine,q,r*(j%2?.189:.215))
    }
  }else{
    for(let j=0;j<9;j++){
      const a=j*TAU/9+x
      bulb(fine,polar(lip,a,.658*r,r*(.037+.017*cos(j*1.41))),r*(.233+.012*sin(j*2)))
    }
    for(let j=0;j<3;j++)bulb(fine,polar(lip,j*TAU/3,.264*r,r*(.161+.049*j)),.269*r)
  }
}

function oven(h:Court){
  const p=V(-3.04,0,-.591),q=(x:number,y:number,z=0)=>shift(p,x,y,z)
  h.block(p.x,p.z,.846)
  const {wood,paint,flame,fine}=h
  const body=(a:number,v:number)=>polar(p,a,.739+.044*sin(v*PI),.033+v*.849)
  h.distant.stroke([q(0,.033),q(0,1.692)],[.738,.78,.79,.639,.12],(_,v)=>v<.6?clay:0xeab980,8,4)
  line(h.distant,[q(0,1.579),q(0,1.884),q(.514,2.57,-.089),q(2.666,3.977,-.153),q(3.04,4.765,.03)],.161,deep,4)
  paint.sheet(22,5,(u,v)=>body(TAU*u,v),(_,v)=>tint(0xd88951,.612+.433*v))
  for(const y of [.093,.631,.856])paint.ring(q(0,y),up,.743,.061,clay,24,4)
  paint.egg(q(0,.867),[.796,.826,.796],(_,v)=>col(clay).lerp(col(0xf8d489),v),24,14)
  for(let j=0;j<16;j++){
    const a=TAU*j/16
    line(paint,arc(8,v=>polar(q(0,.867),a,.8*cos(PI*.433*v),.826*sin(PI*.433*v))),.017,clay)
  }
  // A clay throat and a hood of brass carry heat up under the louvre.
  paint.stroke([q(0,1.579),q(0,1.884),q(.514,2.57,-.089),q(1.526,3.182,-.213),q(2.666,3.977,-.153),q(3.04,4.765,.03)],
    [.208,.134,.149,.145,.167,.167],deep,10,16)
  for(const y of [1.661,1.823])paint.ring(q(0,y),up,.159,.029,honey,12,4)
  const hatch=(u:number,v:number)=>q(.436*(2*u-1),.743+v*(.127+.441*sin(PI*u)**.684),.826)
  paint.sheet(18,3,hatch,plum)
  // The doorway is mortared back into the curved oven shell.
  paint.sheet(18,3,(u,v)=>shift(hatch(u,1),0,-.071*v,-.529*v),(_,v)=>tint(clay,.91+.143*v))
  for(const u of [0,1])paint.sheet(1,2,(a,b)=>shift(hatch(u,a),0,0,-.514*b),clay)
  line(wood,[hatch(0,0),...arc(18,u=>hatch(u,1)),hatch(1,0)],.095,oak)
  line(paint,arc(18,u=>shift(hatch(u,1),0,0,.092)),.022,honey)
  wood.beam(q(-.531,.736,.887),q(.531,.736,.887),.489,.086,oak)
  for(let i=0;i<9;i++){
    const x=(i-4)*.086,y=.121+.245*h.seed()
    flame.sheet(4,5,(u,v)=>q(x+.057*(2*u-1)*(1-.98*v)+.038*sin(v*4),.774+y*v,.84),
      (_,v)=>col(honey).lerp(col(0xe85037),v))
  }
  for(let i=-1;i<=1;i++)bread(h,q(i*.253,.823,.986),.125)
  for(const s of [-1,1]){
    wood.beam(q(.414*s,.701,.968),q(.414*s,.379,.572),.074,.106,oak)
  }
  h.halo.sheet(14,4,(u,v)=>q(.638*v*sin(TAU*u),.877+.514*v*cos(TAU*u),1.052),
    (_,v)=>tint(0xff7b3d,(1-v)**2))
  h.block(p.x,p.z+.846,.425)
  // Small salt-bulb baskets sit inside the open side of the hall.
  harvestBasket(h,3.087,-.888,.512)
  harvestBasket(h,3.774,-.296,.401)
  harvestBasket(h,2.961,.137,.367)
}

// The smallest hand can reach the tassel. The dinner chime turns the
// clapper and the blades of the flower in opposite directions. A run of
// little illuminated swallowtails opens along the lintel in reply.
function dinnerBell(h:Court){
  const {wood,paint}=h
  const top=V(2.918,2.45,2.18)
  wood.stroke([[3.74,1.936,1.906],[3.589,2.348,2.032],top,shift(top,-.124,.118)],
    [.114,.116,.074,.052],cedar,7,9)
  const brace=V(3.74,1.716,1.906)
  wood.stroke([brace,shift(brace,-.206,.384,.104),shift(top,.251,-.009,-.064)],
    [.083,.057,.078],oak,7,6)
  turned(paint,brace,12,[[.128,-.085,oak],[.155,-.061,honey],[.152,-.037,deep],
    [.15,.033,tide],[.155,.05,straw],[.126,.077,clay]])
  line(paint,[shift(top,-.067),shift(top,.071)],.1,tide,10)
  for(const s of [-1,1])paint.ring(shift(top,s*.056),[1,0,0],.099,.013,honey,10,3)
  paint.ring(shift(top,0,-.093),face,.078,.014,honey,12,4)
  const hinge=shift(top,0,-.142)
  const brass=new Draw()
  // Cast the rolled lip and the dark inner skirt in one piece. A flower
  // of raised pale grains follows the six flutes around the shoulder.
  const skirt=[[0,0,oak],[.066,.003,honey],[.081,.021,straw],[.082,.038,deep],[.117,.057,tide],
    [.158,.117,deep],[.166,.125,honey],[.171,.143,shell],[.169,.152,clay],
    [.18,.182,0xf7ad46],[.193,.279,honey],[.2,.304,clay],[.203,.318,rose],[.206,.327,clay],
    [.215,.362,0xd37922],[.251,.414,honey],[.277,.421,straw],[.281,.451,honey],
    [.248,.46,clay],[.23,.421,0x9d4829],[.172,.305,oak],[0,.138,0x331928]]
  const cast=(a:number,r:number,y:number)=>polar(V(),a,r*(1+.04*cos(6*a)),-y+.019*cos(6*a)*(y/.46)**2)
  const section=(v:number)=>skirt[Math.round(v*(skirt.length-1))]
  brass.sheet(24,skirt.length-1,(u,v)=>cast(u*TAU,section(v)[0],section(v)[1]),
    (u,v)=>tint(section(v)[2],.94+.214*cos(6*u*TAU)+.12*sin(3*u*TAU)),()=>[.4,.5])
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    for(const j of [-1,0,1]){
      const start=cast(a,.196,.288)
      const tip=cast(a+j*.304,j?.182:.177,j?.209:.168)
      oval(brass,start,tip,.017,V(sin(a),0,cos(a)),.002,j?tide:straw,j?deep:shell,3)
    }
  }
  const bell=mount(h.root,brass,'paint','Supper bell')
  bell.position.copy(hinge)
  const knot=new Draw()
  line(knot,[V(),V(0,-.831,0)],.016,straw,5)
  turned(knot,V(),10,[[.017,-.39,deep],[.059,-.413,clay],[.076,-.459,rose],[.073,-.493,rose],
    [.068,-.501,straw],[.062,-.514,honey],[.034,-.545,clay],[.019,-.554,deep]])
  knot.ring(V(0,-.907,0),face,.092,.024,(u,v)=>tint(honey,.89+.25*cos(TAU*v)+.14*sin(TAU*u)),16,5)
  for(const y of [-.793,-1.012])turned(knot,V(0,y,0),8,[[.021,.036,clay],[.032,.016,honey],
    [.034,.007,tide],[.033,-.016,deep],[.026,-.029,straw]])
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    knot.stroke([V(0,-1.016,0),polar(V(),a,.032,-1.084),polar(V(),a+.19,.059,-1.193-.026*cos(3*a))],
      [.013,.025,.032],(_,v)=>v===1?honey:i%2?rose:clay,4,3)
  }
  const clapper=mount(h.root,knot,'paint','Braided dinner pull')
  clapper.position.copy(hinge)
  h.block(top.x,top.z,.236)
  const call=h.action('supper','Ring for supper',shift(hinge,0,-.692),'chime',8.2,.318,2.48)
  const anchor=V(0,2.984,2.328)
  for(const s of [-1,1]){
    const end=shift(anchor,s*3.656)
    line(wood,[shift(end,0,0,-.441),end],.056,oak)
    paint.egg(end,[.071,.076,.063],honey,7,4)
  }
  line(paint,[shift(anchor,-3.656),shift(anchor,3.656)],.021,straw)
  const cloth=new Draw(),shine=new Draw()
  for(let i=0;i<15;i++){
    const x=(i-7)*.458
    const height=.366+.143*cos(i*PI)+.057*cos(i*PI*.5)
    const colour=[rose,tide,0xeb883d,0x3c6590][i%4]
    const pennant=(u:number,v:number)=>V(x+.396*(u-.5)*(1-.416*v)+.061*v,
      -v*(height-.11*sin(u*PI)),.033*cos(PI*u*2)+.081*v*v)
    cloth.sheet(6,4,pennant,(u,v)=>tint(v>.914?straw:colour,.871+.173*sin(u*PI)))
    shine.sheet(2,5,(u,v)=>shift(pennant(.5+.233*(2*u-1)*sin(PI*v),.146+.489*v),0,0,.011),honey)
  }
  const flags=mount(h.root,cloth,'paint','Gathering flags',false)
  const kites=mount(h.root,shine,'sun','Stitched lights',false,false)
  flags.position.copy(anchor)
  kites.position.copy(anchor)
  h.motion.push((t,calm)=>{
    const age=t-call.start
    const raised=smooth(0,.881,age)*smooth(8.2,7.027,age)
    const pulse=Number.isFinite(age)?sin(age*10.04)*Math.exp(-age*.87):0
    const turn=calm?.123*raised:pulse
    bell.rotation.z=-.279*turn
    clapper.rotation.z=.421*turn
    flags.scale.y=kites.scale.y=.109+.891*raised
    flags.rotation.x=kites.rotation.x=calm?0:.264*turn
    h.lightLift=raised*.48
  })
}

export function longTable(h:Court){
  boardwalk(h)
  canopy(h)
  oven(h)
  supper(h)
  dinnerBell(h)
}
