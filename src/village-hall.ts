import {V,col,tint,type Point} from './shape.ts'
import {mix} from './math.ts'
import {springGate} from './map.ts'
import {Court,arc,lantern,line,shift} from './settlement-craft.ts'
import {hallRoof,hallGable} from './hall-rafters.ts'
import {hallPlan} from './hall-stairs.ts'
import {hallDistance} from './haven-distance.ts'
import {stairWing,readingRoom} from './hall-interior.ts'
import {villagePaint} from './village-paint.ts'
import {floweringBough,windowGarden} from './hall-bloom.ts'
import type {Boundaries} from './walk.ts'
import type {World,Update} from './world.ts'

// The meeting room straddles the road to the east rim, beyond the stalls
// and the turn to the nursery. Frame the sea between bent cedar ribs.
// +Z on the hall faces the bridge. These are Haven's local coordinates.
const {sin,cos,PI}=Math
const dark=0x4a3431,heart=0x773e26,oak=0x9d5730,rim=0xd89352
const patina=0x286064,brass=0xe9ae56
const plaster=0xffe4ac
const span=2.48,rearPost=-1.858
const {front:westRail,back:eastRail}=hallPlan

// Exposed ends are cut across the bundle of fibres. Give them their own
// radial grain, with a pith a little off centre, like the landing rail.
function endCut(h:Court,x:number,y:number,z:number,r:number,side:number){
  const offset=sin(3.41*x+.83*y),saw=.14+.17*offset
  const rings=[1,.898,.577,.308,0]
  const tone=[dark,0xc4854d,0x9d5c2e,0xbc7848,0x8f512d]
  h.wood.sheet(9,rings.length-1,(u,v)=>{
    const a=u*PI*2,rho=rings[Math.round(v*(rings.length-1))]
    const age=rho*(1+.046*sin(3*a+saw))
    return V(x+r*(cos(a)*age+.121*offset*v),y+r*(sin(a)*age+.124*v),z+side*r*.133*sin(v*2))
  },(u,v)=>tint(tone[Math.round(v*(rings.length-1))],.93+.14*sin(u*PI*2)),
  (u,v)=>[.465+.083*cos(u*2*PI)+saw,.331+.417*v+.031*sin(u*PI*2)])
}

// A chased brass rim and a peened button on the old treenails. The thin
// shoulder catches the sun on one side even when the front is in shade.
function button(h:Court,p:Point,r:number,s:number){
  const [x,y,z]=Array.isArray(p)?p:p.toArray()
  const face=[0,.073,.139,.36]
  const radius=[1,.913,.64,0]
  const tones=[0x87462b,0xffdc8e,0xa55524,0xffda93]
  const batch=r>.05?h.paint:h.fine
  batch.sheet(7,3,(u,v)=>{
    const a=u*2*PI,w=radius[3*v]*r
    return V(x+w*cos(a),y+w*sin(a),z+face[3*v]*s*r)
  },(_,v)=>tones[v*3])
}

// Three dressed stones below each post. Stop the weathered line at the
// corner of the face. The foot and the bearing stone slope inwards to
// shed spray. The smaller middle stone has had the most salt on it.
function plinth(h:Court,x:number,z:number){
  const foot=h.w.ground(...h.frame.global(x,z))-h.root.position.y
  const phase=2.153*x+4.76*z
  const layers=[
    [foot-.094,.106,.358,.34,0x756758],
    [.097,.416,.313,.284,0xb59c7f],
    [.405,.507,.333,.306,0xb88b5d]
  ]
  for(const [y0,y1,r0,r1,hue] of layers){
    const profile=[.877,1,.962,.848],light=[.47,.71,.88,1.276]
    // The rim and its cap share vertices. Wind the stone outwards so a
    // single smooth normal continues from the chamfer onto the top.
    const base=h.paint.sheet(12,3,(u,v)=>{
      const a=2*PI*u
      const r=mix(r0,r1,v)*profile[3*v]*(1+.023*sin(5*a+phase))
      const warp=.017*sin(a+phase)+.012*sin(3*a+1.2*phase)
      const cut=(w:number)=>Math.sign(w)*Math.pow(Math.abs(w),.58)
      return V(x+r*cut(cos(a)),mix(y0,y1,[0,.178,.792,1][v*3])+warp,z+r*cut(sin(a)))
    },(u,v)=>tint(hue,light[3*v]*(.953+.115*cos(4*PI*u+phase)+.05*sin(14*PI*u))),undefined,true)
    const top=base+3*13,center=h.paint.add(V(x,y1,z),tint(hue,1.044))
    for(let i=0;i<12;i++)h.paint.indices.push(center,top+i+1,top+i)
  }
}

// The bracket roots into the upright behind the beam. Two lobes of
// exposed wood follow the outward thrust of the balcony above it.
function bracket(h:Court,x:number,z:number,s:number){
  const {wood,paint}=h
  const reach=s===1?.663:.977
  const top=3.339
  for(const dx of [-.121,.121]){
    wood.sheet(11,3,(u,v)=>V(x+dx,top-(.632*(1-u)**2+.031)*v,z+s*(.151+reach*u)),
      (u,v)=>tint(0xc47844,.61+.17*u+.366*v),(u,v)=>[u*.324,v*.197])
  }
  wood.sheet(11,1,(u,v)=>V(x+.242*(v-.5),top-.632*(1-u)**2-.031,z+s*(.151+reach*u)),
    heart,(u,v)=>[u*.324,v*.107])
  wood.beam([x,top,z+.061*s],[x,top,z+s*(.201+reach)],.288,.122,heart)
  paint.beam([x,top,z+s*(.121+reach)],[x,top,z+s*(.187+reach)],.301,.136,patina)
  const toe=V(x,3.122,z+.213*s)
  treenail(h,toe,.172,.074,s)
}

function treenail(h:Court,p:ReturnType<typeof V>,r:number,depth:number,s:number){
  const inset=shift(p,0,0,depth*s)
  line(h.paint,[p,inset],r,dark,7)
  endCut(h,p.x,p.y,inset.z+.004*s,r*.912,s)
  button(h,shift(inset,0,0,r*.157*s),r*.43,s)
}

// A pair of tide fish set into lime above the arcade. Each fired piece
// follows the arch on its lower edge, leaving the open span for the sea.
// Jiro’s amber fish is the warm one. Its mate wears a deep sea glaze.
function tideFish(h:Court,z:number,face:number,s:number){
  const d=h.fine,amber=s===face
  const at=(x:number,y:number,depth:number)=>V(x*s,y+.029,z+face*depth)
  const fin=amber?0xb74524:0x184b59,glaze=amber?0xf99425:0x35908b
  const cream=0xffe5a0
  const flip=s!==face
  // The sea glass curls out of the weathered stone, just inside the
  // exposed timber. Leave the warm plaster at the top as open sky.
  const low=(x:number)=>.56+2.885*Math.sqrt(1-(x/(span+.187))**2)
  const sea=(u:number,v:number)=>{
    const x=mix(1.056,2.061,u)
    const crest=.245*u+.054*u*sin(14*u)+.057*sin(3*PI*u)**2
    return V(s*x,low(x)-.039+v*crest,z+face*(.006+.007*v))
  }
  d.sheet(23,6,sea,(u,v)=>tint([0x234955,0x387881,0x8cc3a9,0x338689,0x7cb3aa,0xf5cf75,0xb28044][Math.round(v*6)],
    .78+.28*u+.13*sin(11*u)),undefined,flip)
  // Fold the rim into the wall. The edge is visible when walking close
  // to a pier and looking back at a steep angle.
  function seat(n:number,edge:(u:number,v:number)=>ReturnType<typeof V>){
    for(const side of [0,1]){
      d.sheet(n,1,(u,v)=>{
        const p=edge(u,side)
        p.z=mix(z-face*.002,p.z,v)
        return p
      },dark,undefined,side===1?!flip:flip)
    }
  }
  seat(23,sea)
  // The lower fin and the forked tail are cut separately. Roll the
  // cross section to catch light at each fold instead of a flat decal.
  function blade(ax:number,ay:number,bx:number,by:number,curve:number,w:number,depth:number){
    const edge=(u:number,v:number)=>at(mix(ax,bx,u),
      mix(ay,by,u)+curve*sin(PI*u)+w*(2*v-1)*sin(PI*u)**.72,
      depth+.005*sin(PI*v)*sin(PI*u))
    seat(7,edge)
    d.sheet(7,3,edge,(u,v)=>
        col(v===0?fin:v===1?brass:glaze).lerp(col(cream),.46*u*u),undefined,flip)
  }
  blade(1.68,3.067,1.972,3.035,.056,.043,.019)
  blade(1.67,3.061,1.934,2.77,-.042,.052,.019)
  blade(1.489,3.186,1.728,3.159,.068,.035,.018)
  const flank=(u:number,v:number)=>{
    const belly=sin(PI*u)**.69*(.144-.096*u)
    return at(1.281+.482*u,3.176-.17*u*u+(2*v-1)*belly,.025+.014*sin(PI*v)*sin(PI*u))
  }
  seat(12,flank)
  d.sheet(12,6,flank,(u,v)=>tint([fin,cream,brass,glaze,glaze,fin,dark][Math.round(v*6)],.79+.33*sin(PI*u)),undefined,flip)
  blade(1.462,3.109,1.64,2.99,-.019,.029,.042)
  for(let n=0;n<3;n++){
    const u=.437+n*.088
    const p=flank(u,.594)
    d.egg(shift(p,0,0,.002*face),[.012,.018,.005],cream,6,3)
  }
  // Gilt gill, dark pupil and one small uncut catchlight.
  line(d,arc(5,t=>at(1.427+.022*sin(PI*t),3.085+.157*t,.041)),.006,cream,4)
  d.egg(at(1.365,3.179,.036),[.026,.025,.009],cream,9,4)
  d.egg(at(1.361,3.18,.044),[.017,.017,.006],dark,8,4)
  d.egg(at(1.356,3.187,.05),[.006,.006,.002],cream,6,3)
  for(let j=0;j<3;j++){
    const r=.022-.005*j
    d.egg(at(1.201-.066*j,3.245+.031*j,.002),[r,r,r*.65],j===1?brass:patina,8,3)
  }
}

// A shallow fan of limestone follows the line from plinth to plinth.
// Runners have worn the stone down in the middle. Small chips of blue
// and shell still show the pattern of the current on either side.
function tideSill(h:Court){
  const d=h.fine
  for(let i=-5;i<=5;i++){
    const age=sin(i*42.23+27.61),wear=i*i/25
    const lip=.007+.007*wear+.0016*age
    const p=(u:number,v:number,y=lip)=>{
      const x=.392*(i+.983*(u-.5))
      const z=.078*x*x-.316+(v-.5)*(.48+.031*age)
      return V(x,y,z)
    }
    const tone=col(0xd9ad7c).lerp(col(0x95846e),.194+.191*age+.143*wear)
    // Use the same fan coordinates for the inlaid tesserae and top,
    // with the bevel running down into the path all around the slab.
    const edge=[[0,.087],[0,.934],[.081,1],[.91,1],[1,.92],[1,.067],[.9,0],[.066,0]]
    const center=d.add(p(.5,.5),tint(tone,1.124)),start=d.count
    for(const [u,v] of edge){
      const cut=.055+.022*cos(u*12+v*7+i)
      d.add(p(mix(u,.5,cut),mix(v,.5,cut)),tint(tone,.932+.094*u+.069*v))
      d.add(p(u,v,-.012),tint(tone,.645))
    }
    for(let k=0;k<8;k++){
      const a=start+k*2,b=start+(k+1)%8*2
      d.indices.push(center,a,b)
      d.quad(a,a+1,b+1,b)
    }
    for(let k=0;k<7;k++){
      const leaf=(u:number)=>.5+.151*sin(PI*2*(k+u)/7)
      const x=(u:number)=>.053+.894*(k+u)/7
      const tile=col(i%3?0x4c8782:0x2a646e).lerp(tone,.45-.391*wear)
      d.sheet(1,2,(u,v)=>p(x(.05+.9*u),leaf(u)+.164*(v-.5),lip+.002),
        (u,v)=>v===1?0xfcdc91:tint(tile,.81+.288*u+.14*v),undefined,true)
    }
  }
}

function arcade(h:Court,z:number,front:boolean){
  const {wood,paint,fine}=h
  const side=front?1:-1
  const arch=(u:number,r:number,d:number)=>{
    const a=sin(PI*u)
    return V((span+r)*cos(PI*u),.521+(2.682+r)*a+.084*a**18,z+d)
  }
  const lo=-.203,hi=.187
  // Timber extends beyond the plaster on both faces. U follows the
  // curved beam so the grain reads as bent wood even from underneath.
  for(const k of [-1,1]){
    wood.sheet(32,6,(u,v)=>arch(u,mix(lo,hi,v),k*(.166+.024*sin(PI*v))),
      (u,v)=>tint([dark,heart,oak,0xc37a41,oak,0x633724,heart][v*6],
        .921+.167*cos(PI*u*2)+.068*sin(29*u)),
      (u,v)=>[u*2.81,.167+v*.433])
    wood.sheet(32,1,(u,v)=>arch(u,k===1?hi:lo,mix(-.169,.169,v)),
      k===1?heart:dark,(u,v)=>[u*2.81,v*.321])
  }
  // An ink-dark rebate helps the inside edge read against bright water.
  line(wood,arc(32,u=>arch(u,-.171,side*.187)),.046,0x512e26,5)
  for(const r of [-.109,.111])line(paint,arc(32,u=>arch(u,r,side*.19)),.016,r<0?rim:0xc18943,5)
  // Scrubbed away by rain, then touched up on the outside of the curve.
  for(const [start,len] of [[.035,.093],[.184,.027],[.328,.053],[.581,.071],[.835,.032],[.877,.065]]){
    fine.sheet(6,2,(u,v)=>arch(start+u*len,.104+.018*sin(7*u)+.022*v*sin(PI*u),side*.211),
      (u,v)=>tint(0xffcc76,.714+.269*v+.076*u))
  }
  for(let j=2;j<15;j++){
    if(j===8)continue
    const u=j/16
    const p=arch(u,-.016,side*.191)
    if(j%2===0){
      fine.sheet(4,4,(a,b)=>arch(u+.008*(a-.5),mix(lo,hi,b),side*(.201+.009*sin(a*PI))),
        (a,b)=>tint(patina,.466+.561*sin(b*PI)+.274*a))
      line(fine,[p,shift(p,0,0,side*.027)],.061,dark,8)
      button(h,shift(p,0,0,side*.029),.042,side)
    }else button(h,p,.028,side)
    // Inlaid apricot leaves point up from the foot towards the keystone.
    for(const dir of [-1,1]){
      fine.sheet(2,4,(a,b)=>{
        const u0=u+(j<8?1:-1)*(.008+.019*b)
        const w=(a-.5)*.052*sin(PI*b)**.66
        return arch(u0,-.016+dir*(.065*b+w),side*(.195+.005*sin(a*PI)))
      },(a,b)=>tint(dir===1?0xe8ad5a:0x97ad76,.656+.371*a+.117*b))
    }
  }
  for(const s of [-1,1]){
    const x=span*s
    const foot=h.w.ground(...h.frame.global(x,z))-h.root.position.y
    // Include the overhang of the intrados at head height.
    h.block(x,z,.545)
    plinth(h,x,z)
    wood.beam([x,foot+.48,z],[x,3.65,z],.377,.351,heart)
    for(const [y,width,height,dye] of [[.524,.533,.114,patina],[.59,.541,.036,rim],
      [.657,.471,.115,dark],[.719,.441,.034,brass],[2.926,.405,.079,rim],[3.12,.456,.308,dark],[3.33,.554,.16,oak]]){
      paint.beam([x,y-height*.5,z],[x,y+height*.5,z],width,width,dye)
    }
    for(const dir of [-1,1])button(h,[x+.127*dir,.653,z+.237*side],.029,side)
    const corner=(u:number,v:number)=>V(x*mix(.087,.977,u),
      mix(.57+2.8*Math.sqrt(1-(.087+.89*u)**2),3.52,v),z)
    paint.sheet(18,6,corner,(u,v)=>col(plaster).lerp(col(0x905f54),.456*v**3+.316*u**4)
      .multiplyScalar((.673+.475*sin(v*PI)**.53)*(.837+.173*sin(u*PI))))
    wood.beam([s*2.11,1.988,z],[s*2.11,3.53,z],.104,.122,oak)
    wood.beam([x,2.671,z],[s*1.774,3.483,z],.133,.103,heart)
    tideFish(h,z,side,s)
    bracket(h,x,z,side)
    if(front)lantern(h,V(x,3.32,z+.688),.758,.164,patina)
  }
  wood.beam([-2.93,3.48,z],[2.93,3.48,z],.395,.26,heart)
  const key=(u:number,v:number)=>V((u-.5)*(.261+.211*v),3.114+.462*v,
    z+side*(.229+.035*sin(PI*v)))
  paint.sheet(6,4,key,(_,v)=>tint(patina,.58+.824*v))
  for(const u of [0,1]){
    line(paint,arc(4,v=>key(u,v)),.018,0xbe7d37,5)
    paint.sheet(1,4,(w,v)=>shift(key(u,v),0,0,-.143*side*w),dark)
  }
  paint.sheet(1,1,(u,v)=>shift(key(u,0),0,0,-.143*side*v),dark)
  treenail(h,V(0,3.347,z+.241*side),.143,.046,side)
}

function floor(h:Court){
  const {wood,paint}=h
  for(let i=0;i<14;i++){
    const p=(z:number)=>V((i-6.5)*.411,3.636,z)
    wood.beam(p(eastRail-.151),p(westRail+.147),.152,.215,i%2?heart:oak)
    paint.beam(p(westRail+.012),p(westRail+.121),.172,.231,patina)
    paint.beam(p(westRail+.086),p(westRail+.111),.179,.235,rim)
    endCut(h,p(0).x,3.636,westRail+.149,.064+.005*sin(i*4.817),1)
  }
  // Set the plank ends inside the stringers. Leave a narrow seam over
  // a dark backing instead of coincident sides along the whole deck.
  const plank=(westRail-eastRail+.064)/22
  wood.sheet(1,1,(u,v)=>V(mix(-2.83,2.83,u),hallPlan.deck-.0052,mix(eastRail,westRail,v)),dark)
  for(let j=0;j<22;j++){
    const z=westRail+.032-plank*(j+.5)
    const shade=j<12?h.seed():.5+.5*sin(3.733*j)
    wood.beam([-2.821,3.748,z],[2.821,3.748,z],plank-.003,.108,tint(0xb66d42,.85+shade*.146),[0,1,0],.07)
  }
  for(const s of [-1,1]){
    wood.beam([s*span,3.41,westRail],[s*span,3.41,eastRail-.053],.211,.266,heart)
    wood.beam([s*2.855,3.726,westRail+.058],[s*2.855,3.726,eastRail-.039],.112,.162,dark)
    for(const z of [westRail-.15,eastRail+.143]){
      wood.beam([s*span,2.903,z>0?0:rearPost],[s*2.75,3.66,z],.143,.157,oak)
    }
  }
  // Exposed underside. Slender recessed runners connect both arch barrels.
  for(const x of [-2.07,-1.21,0,1.21,2.07]){
    wood.beam([x,3.576,.206],[x,3.576,rearPost-.226],.089,.11,rim)
  }
}

function veranda(h:Court,z:number,front:boolean){
  const {wood,paint,fine}=h
  const s=front?1:-1
  for(const [y,r,dye] of [[3.746,.18,heart],[3.86,.062,rim],[4.02,.053,oak],[4.509,.081,heart],[4.594,.062,rim]]){
    const half=2.884+.33*r
    wood.beam([-half,y,z],[half,y,z],r*1.41,r,dye)
  }
  for(let j=-12;j<=12;j++){
    const x=.234*j
    if(j%4===0){
      wood.beam([x,3.784,z],[x,4.704,z],.093,.093,dark)
      paint.beam([x,4.652,z],[x,4.736,z],.127,.127,brass)
    }else{
      line(fine,[[x,4.027,z],[x,4.509,z]],.024,oak,4)
    }
  }
  for(const dir of [-1,1]){
    const u=2.673*dir
    wood.beam([u,3.78,z],[u,6.064,z],.112,.124,oak)
    wood.beam([u,5.352,z],[dir*2.103,6.018,z],.067,.098,heart)
    const wall=front?hallPlan.west:hallPlan.east
    wood.beam([dir*2.805,4.567,z],[dir*2.805,4.567,wall],.094,.084,rim)
    for(let i=1;i<=3;i++){
      const depth=mix(z,wall,i/3)
      line(fine,[[dir*2.805,3.82,depth],[dir*2.805,4.575,depth]],.038,heart,5)
    }
    windowGarden(h,V(1.731*dir,3.99,z+.135*s),s)
  }
}

export function villageHall(w:World,bounds:Boundaries,reduce:()=>boolean):Update{
  const h=new Court(w,bounds,'The spring room',springGate[0],springGate[1],hallPlan.angle)
  arcade(h,0,true)
  arcade(h,rearPost,false)
  tideSill(h)
  floor(h)
  hallGable(h,1)
  hallGable(h,-1)
  veranda(h,westRail,true)
  veranda(h,eastRail,false)
  hallRoof(h)
  stairWing(h)
  readingRoom(h)
  floweringBough(h)
  const update=h.finish(reduce)
  for(const mesh of h.root.getObjectsByProperty('isMesh',true)){
    if(!('isInstancedMesh' in mesh))villagePaint(mesh)
  }
  const show=hallDistance(h.root)
  return (t,dt,eye)=>{
    if(show(eye))update(t,dt,eye)
  }
}
