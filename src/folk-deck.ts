import {InstancedMesh,Matrix4,type Group} from 'three'
import {at,Draw,material,tint,type Hue} from './shape.ts'
import {box as block,copper,gold,lathe} from './luma-draw.ts'
import {distanceFade} from './visibility.ts'
import {villagePaint} from './village-paint.ts'
import {folkDyes} from './folk-roof.ts'
import {flight,floorRise,folkHomes,doorHalf,type FolkHome} from './folk-plan.ts'
import {joined} from './folk-spans.ts'
import {folkVisitor} from './folk-floor.ts'
import {smooth} from './math.ts'

const oak=0x86462a,heart=0x63382c,cedar=0xb06d41,elm=0xce945d
const signs=[-1,1]
const {half,steps,back,front}=flight
const run=2*half/steps,rise=floorRise/steps

// A sawn piece has one long grain axis. Start each board at a different
// place on the sheet so mirrored knots cannot form stripes up a wall.
function box(d:Draw,x:number,y:number,z:number,w:number,h:number,l:number,tone:Hue){
  const start=d.uv.length
  const p=x*7.513+y*16.27+z*3.814
  const o=.86*Math.sin(p+3.17),q=.93*Math.sin(1.62*p)
  const length=.317+q*.046,across=.785+o*.139
  block(d,x,y,z,w,h,l,tint(tone,.969+.059*o),.79+.064*q)
  for(let i=0;i<6;i++){
    const along=i>3?l>w:h>(i%2?l:w)
    for(let j=start+i*8;j<start+(i+1)*8;j+=2){
      const u=d.uv[j],v=d.uv[j+1]
      d.uv[j]=o+(along?v:u)*length
      d.uv[j+1]=q+(along?u:v)*across
    }
  }
}

// A single solid soffit under each span. Flat plank faces use one quad per
// course, including a narrower last course where the boards meet a post.
function boards(d:Draw,y:number,a:number,b:number,start:number,end:number){
  const n=Math.ceil((end-start)/.254),w=(end-start)/n
  // Rebate the soffit just behind the wall's outer fascia. Its side must
  // not be coplanar with the ends of the beams along the front elevation.
  box(d,(a+b)*.5,y-.095,(start+end)*.5,b-a-.016,.15,end-start,heart)
  for(let i=0;i<n;i++){
    const z=start+(i+1)*w,c=tint(cedar,.865+.144*Math.sin(i*2.44+a*.37))
    const axis=Math.sin(i*17.437+y*2.917+a),offset=Math.cos(z*8.52+a)
    d.sheet(1,1,(u,v)=>[a+(b-a)*u,y,z-.002-v*(w-.004)],c,
      (u,v)=>[axis+u*(b-a)*(.334+.035*axis),offset+.77*v*w])
  }
}

// The horizontal guard protects the through lane behind the stairs. Keep
// its post line separate from the inclined rail on the stair itself.
function guard(d:Draw,x:number,z:number,to:number,end:number,y:number,paint:number){
  const dx=to-x,dz=end-z,n=Math.ceil(Math.hypot(dx,dz)/.275)
  d.beam([x,y+.96,z],[to,y+.96,end],.1,.087,cedar)
  d.beam([x,y+.199,z],[to,y+.199,end],.068,.099,paint)
  for(let i=0;i<=n;i++){
    const solid=!i||i===n||i%5===0,t=i/n,u=x+t*dx,v=z+t*dz
    const a=solid?.085:.036
    box(d,u,y+(solid?.471:.586),v,a,solid?.94:.69,a,solid?paint:oak)
    if(solid)box(d,u,y+.865,v,a+.009,.052,a+.009,copper)
  }
}

// What grows out of the closed cheek depends on the trade downstairs.
// Keep everything within the stair's shadow and the setback of its rail.
function underStair(d:Draw,site:number,paint:number){
  const z=front-.039,x=1.484
  d.beam([-2.388,.089,z],[2.804,2.907,z],.089,.105,paint,[0,0,1])
  if(site===0){
    // Fresh-dyed lengths cooling on a reed. The hems overlap at the
    // hanging folds and show the undyed bands where the thread was tied.
    box(d,x,1.604,z+.027,2.037,.048,.061,elm)
    const dyes=[0x98503b,0xe09b48,0x295372,0x45746c,0xb64839]
    for(let j=0;j<5;j++){
      const h=[1.033,1.147,.783,1.26,.92][j]
      d.sheet(9,20,(u,v)=>[x+(j-2)*.363+.348*(u-.5)+.027*Math.sin(v*5+j)*v,
        1.637-h*v+.033*Math.sin(j+5*u)*v*v,z+.073+.019*Math.cos(12*u+.61*v+j)+.016*v],
        (u,v)=>tint(v>.812&&v<.936?0xffca7d:dyes[j],.78+.16*Math.cos(12*u+.61*v+j)))
    }
  }else if(site===1){
    // The pilot family have re-used the round opening from a little ferry.
    const y=1.105
    d.sheet(32,1,(u,v)=>[x+.581*v*Math.sin(2*Math.PI*u),y+.581*v*Math.cos(2*Math.PI*u),z+.008],
      (u,v)=>tint(0x306472,.7+.19*Math.cos(2*Math.PI*u)*v))
    d.ring([x,y,z+.023],[0,0,1],.587,.049,paint,32,5)
    d.ring([x,y,z+.065],[0,0,1],.583,.021,copper,32,5)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      d.beam([x,y,z+.026],[x+Math.sin(a)*.558,y+Math.cos(a)*.558,z+.026],.037,.036,oak,[0,0,1])
    }
    d.egg([x,y,z+.052],[.088,.088,.036],gold,9,5)
  }else if(site===2){
    // Hinged ventilator to the cool bread cupboard.
    box(d,x,.832,z,2.039,1.093,.062,heart)
    box(d,x,.842,z+.051,.096,1.146,.089,paint)
    for(const s of signs){
      const a=x+s*.489
      for(let i=0;i<7;i++)block(d,a,.441+i*.126,z+.053,.914,.102,.055,elm,.56)
      for(const k of signs){
        if(k===s)box(d,a+k*.471,.842,z+.047,.068,1.146,.089,paint)
        box(d,a,.846+k*.504,z+.058,.934,.09,.088,paint)
        box(d,a+s*.351,.84+k*.349,z+.091,.281,.049,.023,heart)
        box(d,a+s*.242,.84+k*.349,z+.105,.028,.032,.011,gold)
      }
    }
  }else{
    // The bell-makers leave a row of bronze cups to cool on a peg rack.
    const rail=z+.041,cord=rail+.104
    box(d,x,1.516,z,2.064,.125,.093,paint)
    box(d,x,1.551,rail,2.074,.019,.034,elm)
    for(const s of signs){
      box(d,x+.957*s,1.517,rail,.071,.153,.042,heart)
      d.egg([x+.957*s,1.513,rail+.024],[.024,.024,.014],copper,7,4)
    }
    for(let i=0;i<5;i++){
      const a=x+(i-2)*.384,y=1.028-.112*i,r=.081+.012*i
      // Leave air behind the skirt and bring both strands over the peg.
      const neck=y+.282,patina=i%2?0x326969:0x295354
      d.stroke([[a,1.503,rail],[a,1.503,cord+.032]],.028,heart,8,1)
      d.egg([a,1.503,cord+.037],[.041,.041,.014],gold,8,4)
      for(const s of signs){
        d.stroke([[a+.028*s,1.51,cord],[a+s*.013,neck,cord]],.009,
          s===1?0xffd784:0xa95b31,5,1)
      }
      d.ring([a,neck-.006,cord],[0,0,1],.033,.012,copper,10,4)
      lathe(d,a,y,cord,[[.83*r,.036],[.87*r,0],[1.05*r,0],[r,.032],
        [.81*r,.082],[.635*r,.202],[.54*r,.225],[.211*r,.25],[.11*r,.26]],
        (u,v)=>tint(v<.21?heart:v<.36?gold:v>.72&&v<.81?patina:i%2?0x9c6235:0xdf9345,
          .85+.3*v+.28*Math.sin(6.28*u)),12)
      d.ring([a,y+.071,cord],[0,1,0],r*.86,.009,patina,12,4)
      d.stroke([[a,y+.192,cord],[a,y,cord]],.011,heart,5,1)
      d.egg([a,y-.013,cord],[.031,.048,.031],heart,7,4)
    }
  }
}

function stairs(d:Draw,y:number,paint:number){
  const centre=(back+front)/2
  for(let i=0;i<steps;i++){
    // Centre the physical tread on the motion ramp, sharing a half rise
    // with each landing. Maximum shoe error is half a riser.
    const u=-half+i*run,top=y+(i+.5)*rise
    // Recessed riser, light-catching nosing and a dark edge line.
    box(d,u+run*.5,top-.051,centre,run-.002,.102,1.182,oak)
    box(d,u+.037,top-.132,centre,.055,.087,1.124,heart)
    box(d,u+.015,top-.024,centre,.075,.046,1.198,elm)
  }
  for(const z of [back+.071,front-.095]){
    d.beam([-half,y-.043,z],[half,y+floorRise-.043,z],.118,.242,heart)
    d.beam([-half,y+1.021,z],[half,y+floorRise+1.021,z],.096,.092,cedar)
    d.beam([-half,y+.255,z],[half,y+floorRise+.255,z],.063,.089,paint)
    for(let k=1;k<steps;k++){
      const x=-half+k*run,v=y+k*rise,big=k%3===0,w=big?.078:.043
      box(d,x,v+.539,z,w,.963,w,big?paint:oak)
      if(big)box(d,x,v+.85,z,.09,.05,.09,copper)
    }
    for(const s of signs)if(z<4)box(d,s*half,y+.503+(s>0?floorRise:0),z,.102,1.042,.107,paint)
  }
  if(y===0){
    // The closed stair cheek is also the street-side barrier beneath the
    // first run. No phantom room or passage with inadequate headroom.
    const edge=front-.088
    d.sheet(1,1,(u,v)=>[-half+u*2*half,v*(u*floorRise+.014)-.045,edge],oak)
    for(let i=0;i<steps;i++){
      const x=-half+(i+.5)*run,h=(i+.45)*rise-.034
      box(d,x,h*.5-.036,edge-.013,run-.007,h+.045,.04,tint(oak,.82+.16*Math.sin(i)))
    }
    box(d,0,.083,edge+.006,2*half,.174,.121,paint)
  }
}

function terrace(d:Draw,h:FolkHome,paint:number){
  const {edge,half:w,height:y}=h,small=h.site>=4
  const outer=w-.11,post=small?1.15:half
  boards(d,y,-w,w,h.back,small?edge:back)
  for(const s of signs){
    if(!small){
      boards(d,y,s<0?-w:half,s<0?-half:w,back,edge)
      if(!h.level)box(d,s*(half+outer)/2,-.019,edge+.053,outer-half-.176,.034,.125,elm)
    }
    // Front columns sit under the brackets built into the façade.
    for(const k of [post,outer]){
      const x=s*k,z=edge-.085
      box(d,x,y+1.402,z,.169,2.84,.171,oak)
      box(d,x,y+.127,z,.199,.303,.19,paint)
      box(d,x,y+.297,z,.203,.047,.197,copper)
      box(d,x,y+2.532,z,.205,.214,.194,heart)
    }
    if(!joined(h.site,h.level,'side',s))guard(d,s*outer,h.front+.1,s*outer,edge-.131,y,paint)
    if(small||h.level>0&&!joined(h.site,h.level,'street',s))guard(d,s*(post+.08),edge-.085,s*(outer-.08),edge-.085,y,paint)
    if(!small&&((s>0&&h.level===0)||(s<0&&h.level===2)))
      guard(d,s*half,back+.089,s*half,edge-.136,y,paint)
  }
  if(small)box(d,0,-.019,edge+.053,2.126,.034,.125,elm)
  else {
    guard(d,-half,back-.059,half,back-.059,y,paint)
    if(h.level<2)stairs(d,y,paint)
  }
  // Small brass and shell cuts in each lintel, above the clear opening.
  // The family on the floor above shares a carpenter, but has its own cut.
  const finish=[elm,copper,0xffdf96][h.level],n=3+(h.home+1)%4
  const beamZ=h.front+.16
  for(const s of signs){
    const center=s*.598
    box(d,center,y+2.347,beamZ,.696,.087,.021,heart)
    for(let i=0;i<n;i++){
      const a=center+s*((i+.5)/n-.5)*.686
      d.sheet(6,1,(u,v)=>[a+s*(u-.5)*.55/n,
        y+2.347+.032*Math.sin(Math.PI*u)*(2*v-1)+.074*(u-.5)*(h.level-1),beamZ+.014],
        (u,v)=>tint(finish,.74+.44*v))
    }
  }
  box(d,0,y+.006,h.front,1.651,.018,.174,elm)
}

// Narrow paired screens disappear behind the wall lining. Every household
// can open independently while all six leaves share a single submission.
function screens(parent:Group,homes:FolkHome[],paint:number,accent:number){
  const d=new Draw(),pose=new Matrix4()
  const site=homes[0].site
  // The outside stile runs behind the jamb. Without that overlap a
  // glancing view sees daylight between the screen and the wall lining.
  box(d,-.034,1.166,0,doorHalf+.067,2.319,.039,oak)
  box(d,-.432,1.143,0,.072,2.27,.049,paint)
  block(d,0,1.556,0,.672,1.168,.045,[0xffe0a1,0xc1ddd2,0xffd58d,0xf6d8a1,0xffeda8,0xbfcdd4][site],.69)
  for(const s of signs)box(d,s*.368,1.135,0,.069,2.25,.056,paint)
  const uprights=[[-.183,0,.183],[0],[-.22,.22],[-.138,.138],[-.216,0,.216],[0]]
  const bars=[[1.23,1.5,1.77,2.04],[1.22,1.91],[1.39,1.48,1.98],[1.19,1.57,1.67],[1.25,1.84],[1.134,1.21,1.89,1.97]]
  for(const x of uprights[site])box(d,x,1.552,0,.026,1.176,.057,heart)
  for(const y of bars[site])box(d,0,y,0,.672,.031,.062,heart)
  if(site===1||site===5)for(const s of signs)
    d.ring([0,1.562,s*.029],[0,0,1],site===1?.237:.177,.018,copper,16,4)
  for(const y of [.123,.898,2.205])box(d,0,y,0,.696,.093,.06,paint)
  for(let j=-2;j<=2;j++)box(d,j*.129,.501,0,.122,.622,.048,tint(cedar,.76+.064*j))
  for(const s of signs){
    box(d,.288,.91,s*.031,.069,.291,.025,accent)
    box(d,.288,.91,s*.047,.031,.183,.02,gold)
  }
  const leaves=new InstancedMesh(d.geometry(),material('paint'),homes.length*2)
  leaves.castShadow=leaves.receiveShadow=true
  parent.add(leaves)
  const drawers=homes.map(h=>{
    const stain=tint([0xfff7ee,0xffefe1,0xe1eeff][h.level],1.08)
    leaves.setColorAt(2*h.level,stain)
    leaves.setColorAt(2*h.level+1,stain)
    let hold=0,q=0
    function set(){
      const opening=.5*doorHalf+.858*smooth(0,1,q)
      for(const s of signs){
        pose.makeRotationY(s<0?0:Math.PI)
        pose.setPosition(s*opening,h.height,h.front-.108)
        leaves.setMatrixAt(2*h.level+(s<0?0:1),pose)
      }
      leaves.instanceMatrix.needsUpdate=true
    }
    set()
    return (dt:number,x:number,eye:number,z:number)=>{
      const close=Math.abs(h.height+1.6-eye)<1.12&&Math.abs(x)<1.37&&Math.abs(z-h.front)<1.24
      hold=(folkVisitor(h.home)||close)?.48:Math.max(0,hold-dt)
      // A restored player can already occupy the threshold on frame one.
      const crossing=close&&Math.abs(x)<.84&&Math.abs(z-h.front)<.38
      const next=crossing?1:hold>0?Math.min(1,q+dt*5.7):Math.max(0,q-dt*2.85)
      if(q===next)return
      q=next
      set()
    }
  })
  leaves.computeBoundingSphere()
  if(leaves.boundingSphere)leaves.boundingSphere.radius+=.88
  return drawers
}
export function folkDeck(parent:Group,site:number){
  const root=at(parent),d=new Draw(),homes=folkHomes.filter(h=>h.site===site)
  const [,paint,,accent]=folkDyes[site]
  for(const h of homes)terrace(d,h,paint)
  for(let i=0;i<d.uv.length;i+=2){
    d.uv[i]+=.471*site
    d.uv[i+1]+=.263*site
  }
  d.build(root,'wood')
  let detail:ReturnType<typeof distanceFade>|undefined
  if(site<4){
    const trim=new Draw()
    underStair(trim,site,paint)
    detail=distanceFade(trim.build(root,'paint',false),39,52)
  }
  const slides=screens(root,homes,paint,accent)
  villagePaint(root)
  const show=distanceFade(root,76,90)
  return (distance:number,dt:number,x:number,y:number,z:number,exposure=1)=>{
    if(!show(distance,exposure))return
    detail?.(distance,exposure)
    for(const slide of slides)slide(dt,x,y,z)
  }
}
