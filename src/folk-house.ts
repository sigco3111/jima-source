import type {Group} from 'three'
import {CasementGlass} from './casement.ts'
import {at,Draw,tint,V} from './shape.ts'
import {limePanel} from './folk-plaster.ts'
import {box,turn,panel,lathe,copper,gold,ivory,glass} from './luma-draw.ts'
import {shutters} from './luma-gallery.ts'
import {villagePaint} from './village-paint.ts'
import {LitSkyline} from './haven-distance.ts'
import {distanceFade} from './visibility.ts'
import {skyPhase} from './atmosphere.ts'
import {random,TAU} from './math.ts'
import {folkLofts} from './folk-lofts.ts'
import {familyRoof,folkDyes} from './folk-roof.ts'
import {householdPorch} from './folk-porch.ts'
import {folkHomes,floorRise,flight,doorHalf} from './folk-plan.ts'

const {PI,sin,cos,abs}=Math
const oak=0x85422b,heart=0x5f352c,leaf=0x47762e
const signs=[-1,1]

// The vine roots in a pocket of split cocohusk at the beam end. Old stems
// wind down the outer post. Young stems reach for the light along the rail.
function woodbine(d:Draw,x:number,y:number,z:number,side:number,seed:number,long:boolean){
  const rand=random(seed+413)
  const from=V(x,y,z)
  // Husk and two copper ties keep the old root seated against the post.
  d.egg([x,y-.025,z+.056],[.179,.129,.136],(u,v)=>tint(0x875330,.67+.49*v+.16*sin(31*u)),10,5)
  for(const dy of [-.065,-.018])d.ring([x,y+dy,z+.059],[0,1,0],.158,.018,copper,10,4)
  for(let j=0;j<3;j++){
    const height=(j===2?(long?2.86:1.15):.21+.094*j)*(.79+.21*rand())
    const run=side*(j===0?-1.86:j===1?-1.115:.061)*(.84+.16*rand())
    const p=(u:number)=>from.clone().add(V(u*run+.062*sin(u*8),-height*u-.051*cos(13*u),.082+.041*cos(u*10)))
    const reach=Array.from({length:7},(_,i)=>p(i/6))
    d.stroke(reach,.026,heart,4,6,1,false)
    const count=13+Math.floor(rand()*6)
    let bloom=1+Math.floor(rand()*3)
    for(let i=0;i<count;i++){
      const pos=p((i+rand())/count),s=i%2?1:-1
      const a=(.216+rand()*.138)*(j===2&&s===-side?.39:1),h=rand()*.275+.062
      const dye=[0x436637,0x92ae31,0x6c9736,0x739e27,0xacc03a][i%5]
      d.sheet(2,4,(u,v)=>{
        const w=(u-.5)*.182*(.014+sin(v*PI)**.71)
        return [pos.x+a*s*sin(v*1.64)+w*.57*s,pos.y-h*v+w+.063*sin(PI*v),
          pos.z+.091*v+(u===.5?.019*sin(PI*v):0)]
      },(u,v)=>tint(dye,.55+u*.56+v*.3))
      if(i===bloom){
        bloom+=3+Math.floor(rand()*3)
        // Pairs of scarlet or lilac bracts overlap towards a pale tip.
        // The centre fold carries a warm line of reflected sky.
        for(let k=0;k<5;k++){
          const hand=k%2?1:-1,scale=(1-.143*k)*(.8+.22*rand())
          d.sheet(4,3,(u,v)=>{
            const w=(u-.5)*.192*scale*(v===0?.19:v===1?.12:1)
            return [pos.x+w+hand*v*scale*.074,
              pos.y-.047*k-v*scale*.145-.024*sin(PI*u),
              pos.z+.047+.092*sin(u*PI*.92)*v+.018*k]
          },(u,v)=>tint(k===4?ivory:seed%2?0xff9554:0xd795cf,.53+.52*v+.27*sin(u*PI*1.5)))
        }
      }
    }
  }
}

// The ribs stay opaque. Only the paper carries a wick, brightest at the
// equator. Reuse the skyline's fourth colour channel in the façade batch.
function oilLamp(d:Draw,...args:Parameters<Draw['egg']>){
  const start=d.count
  d.egg(...args)
  if(d instanceof LitSkyline)d.light(start,v=>.1+.89*sin(PI*v)**2)
}

function portico(d:Draw,t:Draw,site:number,x:number,y:number,z:number,paint:number,accent:number){
  // Overhead only. Folded suncloth for the dyers, weather pennants on
  // Fumi's tower, a bronze bell chorus to mark the hour at the foundry.
  if(site===3){
    for(let j=-1;j<=1;j++){
      const a=x+j*.49,h=y-.426-.12*cos(j*PI)
      box(t,a,(y+h)/2,z,.034,y-h,.034,heart)
      lathe(t,a,h,z,[[.2,0],[.139,.059],[.118,.224],[.056,.27],[0,.272]],
        (u,v)=>v<.12?gold:tint(copper,.85+u*.47),9)
      t.egg([a,h-.04,z],[.056,.074,.056],gold,6,4)
    }
  }else if(site===0||site===1||site===2){
    for(let i=0;i<4;i++){
      const hue=i%3===1?accent:site===0?0x34739b:paint
      const cloth=(u:number,v:number,k=0)=>{
        const dh=site===1?.43*(1-abs(2*u-1)):.173+.124*sin(PI*u)
        return V(x+(i+u-2)*.439,y-(.219+dh)*v,z+.088*v+.034*sin(u*8+i*.84)+k)
      }
      t.sheet(6,2,cloth,(u,v)=>tint(hue,.75+.21*v+.32*cos(8*u)))
      for(const j of [.748,.84])t.sheet(6,1,(u,v)=>cloth(u,j+v*.051,.013),ivory)
    }
  }else{
    const h=y-.367
    box(t,x,y-.14,z,.034,.31,.034,heart)
    oilLamp(d,[x,h,z],[.157,.216,.15],(u,v)=>tint(0xffc35c,.74+.31*sin(PI*v)+.23*cos(8*TAU*u)),16,7)
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      t.sheet(1,6,(u,v)=>[x+.162*cos(a+u*.081)*sin(PI*v),h+.223*cos(PI*v),z+.157*sin(a+u*.081)*sin(PI*v)],copper)
    }
    for(const j of signs)t.ring([x,h+j*.152,z],[0,1,0],.114,.028,heart,9,4)
    box(t,x,h-.226,z,.16,.063,.168,paint)
  }
}

// Bulbs and medicines at Kaede's, seedlings and kitchen herbs elsewhere.
// The raised folds and petal cups face the lane at different angles.
function garden(d:Draw,x:number,y:number,z:number,w:number,seed:number,accent:number){
  const rand=random(seed+82)
  box(d,x,y-.145,z,w,.2,.228,oak)
  box(d,x,y-.058,z,w+.047,.046,.277,copper)
  box(d,x,y-.021,z,w-.09,.03,.176,leaf)
  for(const s of signs){
    const peg=x+s*w*.32
    box(d,peg,y-.19,z-.014,.067,.29,.291,heart)
    d.egg([peg,y-.146,z+.132],[.023,.023,.013],gold,6,3)
    d.beam([peg,y-.308,z-.138],[peg,y-.171,z+.096],.052,.049,oak,[1,0,0])
  }
  const n=Math.ceil(w*15)
  for(let i=0;i<n;i++){
    const u=(i+rand())/n-.5,a=x+u*w*.946,b=z+.05*rand()
    const h=.122+.25*rand(),dx=(i%2?-1:1)*(.073+rand()*.175)
    const fall=i%4===1?.366:.07+rand()*.156
    d.sheet(2,6,(v,t)=>{
      const width=(.003+.071*sin(PI*t)**.72)*(2*v-1)
      return [a+dx*(1-cos(.5*PI*t))+width,y+h*sin(1.77*t)-fall*t*t+.46*Math.sign(dx)*width,b+.147*t+.026*sin(PI*v)*sin(PI*t)]
    },(v,t)=>tint([0x55893b,0x74972c,0x92af37,0x417442][i%4],.56+t*.42+.37*v))
    if(i%4===2){
      const px=a+dx*.38,py=y+h+.013,pz=z+.147
      const spin=rand()*TAU,size=.079+.036*rand(),tip=.24+.55*rand()
      const hue=i%8===2?ivory:accent
      d.stroke([[a,y,b],[px,py,pz]],.011,leaf,4,1)
      // Two paired folds per petal, with a sunlit rolled outer lip.
      d.sheet(20,2,(u,t)=>{
        const angle=u*TAU+spin,lobe=.5+.5*cos(5*TAU*u)
        const r=t===0?.014:t===.5?size*.53:size*(.47+.53*lobe)
        const across=cos(angle)*r,up=sin(angle)*r
        return [px+across,py+up*cos(tip)+.021*t,pz-up*sin(tip)+t*.036+.016*(1-lobe)*t]
      },(u,t)=>t===0?0xce6128:tint(hue,.64+.67*t+.19*cos(TAU*u+spin)))
      d.egg([px,py+.009,pz+.013],[.022,.023,.021],gold,6,3)
    }
  }
}

// Window heads are sheltered on the street, while the side and rear
// windows have their own little folded rain caps and drying shutters.
function sash(d:Draw,t:Draw,glasswork:Draw,x:number,y:number,w:number,
  seed:number,street:boolean,paint:number,accent:number,site:number){
  const bottom=y+.93,top=y+2.24,mid=(top+bottom)/2
  for(const s of signs){
    box(d,x+s*(w+.036)/2,mid,.012,.096,1.45,.195,heart)
    box(d,x,mid+s*.665,.014,w+.19,.132,.216,paint)
  }
  box(d,x,bottom-.051,.086,w+.317,.131,.29,oak)
  box(d,x,mid,.01,.067,1.27,.109,oak)
  box(d,x,mid+.231,.016,w,.069,.093,oak)
  glasswork.sheet(2,2,(u,v)=>[x+w*(u-.5),bottom+v*1.31,.007],
    (u,v)=>tint(0xa7d7ec,.39+.64*v+.15*u))
  for(const s of signs){
    box(t,x+s*w*.25,mid+.424,.014,.034,.37,.064,copper)
  }
  if(!street){
    shutters(t,x,mid,.014,w,1.29,w+1.64,seed,paint)
    if(site===1){
      // Half-sun vents under the pilot's eaves. Louvres sit just on
      // the plaster, above the glass and free of the outer shutters.
      const arch=(u:number,v:number)=>V(x+.48*w*cos(PI*u)*v,top+.041+.337*sin(PI*u)*v,.112)
      d.sheet(12,1,arch,tint(paint,.68))
      d.stroke(Array.from({length:13},(_,i)=>arch(i/12,1)),.037,copper,5,12)
      for(let i=1;i<6;i++)t.stroke([arch(i/6,.04),arch(i/6,1)],.017,gold,4,1)
    }else if(seed%3!==0){
      d.sheet(4,2,(u,v)=>[x+(u-.5)*(w+.6),top+.194-.137*v+.056*(2*u-1)**4,.083+v*.378],
        (u,v)=>tint(paint,1-.21*v+.12*cos(19*u)))
      box(t,x,top+.064,.452,w+.64,.077,.075,copper)
    }
  }
  if(seed%4===1||street&&seed%2===0)garden(t,x,bottom,.223,w+.012,seed,accent)
  else if(seed%4===2){
    const c=seed%5?ivory:accent
    // Curtains part in the centre and sit on the inside of the beads.
    for(const s of signs)t.sheet(6,3,(u,v)=>[x+s*w*(.476-u*(.14+.29*v**3)),bottom+.06+v*1.21+.061*cos(7*u),-.071-.027*cos(u*PI*4)],
      (u,v)=>tint(c,.51+.26*v+.17*cos(u*PI*4)))
  }
}

// Architecture shares the site's floor transform with the stairs and doors.
// Local +Z faces the covered gallery. The windows are cut through the wall,
// including the rear window on the centre line of each sleeping compartment.
// The herb room is also the village entrance from the picking shed.
// A lacquered hood over the through-door, tied flowers and two oil lamps
// make this face legible from the near end of the orchard crossing.
function pickingPorch(d:Draw,t:Draw,y:number,edge:number){
  const jade=0x286657
  const hood=(u:number,v:number)=>{
    const x=(u-.5)*2.97
    return V(x,y+2.79+.34*(1-Math.cos(x*1.05))-.27*v**.75,edge+.12+.71*v)
  }
  for(let i=0;i<12;i++){
    d.sheet(2,4,(u,v)=>hood((i+u)/12,v),(u,v)=>tint(jade,.93+.32*u+.29*v-.07*(i%3)))
    t.stroke(Array.from({length:5},(_,k)=>hood(i/12,k/4)),.019,heart,4,4,1,false)
  }
  for(const s of signs){
    const x=s*1.34
    d.beam([x,y+2.78,edge+.085],[x,y+2.73,edge+.764],.096,.126,oak)
    d.beam([x,y+2.24,edge+.082],[x,y+2.69,edge+.714],.099,.089,heart)
    const a=x*.954,h=y+2.124,z=edge+.655
    box(t,a,h+.289,z,.031,.553,.031,heart)
    oilLamp(d,[a,h,z],[.146,.25,.146],(u,v)=>tint(0xffc05f,.89+.56*sin(PI*v)+.13*cos(u*TAU*8)),16,9)
    for(const k of signs){
      box(t,a,h+k*.219,z,.163,.068,.163,jade)
      t.ring([a,h+k*.131,z],[0,1,0],.125,.012,copper,12,4)
    }
    t.stroke([[a,h-.23,z],[a,h-.302,z],[a+.024*s,h-.445,z]],[.016,.029,.04],0xb63e32,6,3)
    garden(t,2.196*s,y+.833,edge+.266,1.402,s+2,s>0?0xf89d7e:0xe58bbe)
    woodbine(t,s*3.114,y+2.91,edge+.175,s,s+7,s<0)
  }
  for(const [depth,radius,dye] of [[.971,.089,heart],[1,.043,copper]])
    t.stroke(Array.from({length:19},(_,k)=>hood(k/18,depth)),radius,dye,6,18,1,false)
}

// The observatory's east wall faces the walk up from the market.
// Echo the orbit chart over the desk in fired blue and embossed brass.
function starDial(t:Draw,y:number){
  const dial=[
    [.889,.063,heart],[.889,.145,oak],[.84,.19,copper],[.806,.198,gold],
    [.78,.155,0x174456],[.62,.155,0x276376],[.603,.17,gold],
    [.582,.17,copper],[.569,.151,0x182d5a],[.041,.151,0x376c92]
  ]
  const n=dial.length-1
  t.sheet(48,n,(u,v)=>{
    const [r,z]=dial[Math.round(v*n)]
    return [r*cos(u*TAU),y+r*sin(u*TAU),z]
  },(_,v)=>dial[Math.round(v*n)][2])
  for(let i=0;i<24;i++){
    const a=i*TAU/24
    t.sheet(2,1,(u,v)=>{
      const r=.697+(u-.5)*(i%2?.076:.132),w=(v-.5)*(u===.5?(i%2?.034:.079):.004)
      return [r*cos(a)-w*sin(a),y+r*sin(a)+w*cos(a),.164]
    },i%2?copper:ivory)
  }
  for(const [r,a,hue] of [[.5,.65,ivory],[.34,-2.46,0x69d6ce]]){
    t.sheet(40,1,(u,v)=>[(r-.014*v)*cos(u*TAU),y+(r-.014*v)*sin(u*TAU),.161],gold)
    t.egg([r*cos(a),y+r*sin(a),.17],[.071,.071,.042],hue,8,4)
  }
  for(let j=0;j<8;j++){
    const a=j*PI/4
    t.sheet(1,2,(u,v)=>{
      const r=.115+u*(j%2?.137:.315),w=(v-.5)*(u?.006:.167)
      return [r*cos(a)-w*sin(a),y+r*sin(a)+w*cos(a),v===.5?.203:.176]
    },(_,v)=>v===0?copper:v===.5?ivory:gold)
  }
  t.egg([0,y,.205],[.155,.155,.084],gold,12,6)
}

export function folkHouse(root:Group,site:number){
  const homes=folkHomes.filter(h=>h.site===site)
  const {half,back,front,edge}=homes[0]
  const small=homes.length===1,H=(site===5?2:3)*floorRise
  const [,paint,lime,accent]=folkDyes[site]
  const close=at(root),near=at(close),skyline=at(root)
  close.name='Haven façades '+site
  skyline.name='Haven roofs '+site
  const d=small?new LitSkyline():new Draw(),t=new Draw(),r=new Draw(),glasswork=new Draw(),far=new Draw()
  const z=(front+back)/2,side=(front-back)/2
  const wallHeight=homes.length*floorRise-(small?.13:0)
  box(far,0,wallHeight/2,z,2*half,wallHeight,2*side,lime)
  if(small)folkLofts(d,t,glasswork,far,site)
  if(site===4)turn(d,0,0,PI,()=>turn(t,0,0,PI,()=>pickingPorch(d,t,floorRise*2,edge)))
  if(site===5){
    // Set the dial towards the corner so the almond leaves frame it
    // as the player comes around the bend at the bell maker's stairs.
    turn(t,-half,.593,-PI/2,()=>starDial(t,floorRise+1.51))
    turn(t,-half,2.64,-PI/2,()=>garden(t,0,floorRise+.833,.192,1.463,37,0x99b8fc))
  }
  familyRoof(r,t,site,H,half,edge)
  familyRoof(far,undefined,site,H,half,edge)
  for(const h of homes){
    const y=h.height
    // Back rows turn through pi, so room numbering is reversed from the
    // street but the centers still follow each apartment's room count.
    const step=2*half/h.roomCount
    const rear=h.rooms.map(room=>-room.x)
    const sides=small?[-2.2,1.4]:[-3.15,1.02]
    const wall=(face:number,x:number,v:number,a:number,w:number,windows:number[])=>{
      const street=face===0
      const wash=tint(lime,.98-.064*h.level+.028*cos(site*2+h.level))
      if(site===1||site===3)wash.lerp(tint(paint,.84),[.55,.24,.015][h.level])
      const make=()=>{
        const holes=windows.map(c=>({c,width:street?small?1.08:1.78:face===2?Math.min(1.55,step-.89):1.27,door:false}))
        if(street)holes.push({c:0,width:2*doorHalf,door:true})
        holes.sort((a,b)=>a.c-b.c)
        let last=-w
        function infill(a:number,b:number){
          if(b-a<.003)return
          limePanel(d,(a+b)/2,y,b-a,wash,'wall')
        }
        for(let i=0;i<holes.length;i++){
          const {c,width,door}=holes[i],left=c-width/2,right=c+width/2
          infill(last,left)
          last=right
          limePanel(d,c,y,width,wash,door?'door':'head')
          if(door){
            for(const s of signs){
              // Leave a reveal at both jambs. Sliding screens sit behind
              // the wall, so the returns are also seen from the passage.
              box(d,s*.886,y+1.137,.033,.16,2.274,.193,heart)
              box(t,s*.886,y+.16,.047,.171,.31,.226,paint)
              box(t,s*.887,y+.346,.136,.145,.049,.049,copper)
            }
            box(d,c,y+2.361,.045,2.11,.221,.215,paint)
            box(t,c,y+2.467,.065,2.249,.057,.248,copper)
            box(far,c,y+1.162,.086,1.79,2.324,.044,heart)
          }else{
            limePanel(d,c,y,width,wash,'apron')
            sash(d,t,glasswork,c,y,width,h.home*13+face*7+i,street,paint,accent,site)
            panel(far,c,y+1.59,.026,width,1.34,glass,.46)
            panel(far,c,y+.873,.038,width+.18,.112,paint)
          }
        }
        infill(last,w)
        // Sea walls have wider blind bays where the plan changes from
        // three sleeping rooms to two. Brace the full height of the bay.
        if(!street&&windows.length===2&&!small){
          const mid=(windows[0]+windows[1])/2
          const span=Math.min(.864,abs(windows[1]-windows[0])*.5-1.036)
          box(d,mid,y+1.526,.09,.156,2.322,.143,oak)
          for(const s of signs){
            d.beam([mid+s*.056,y+1.74,.106],[mid+s*span,y+2.71,.106],.124,.12,oak,[0,0,1])
            if(site===3)t.beam([mid+s*.056,y+1.109,.106],[mid+s*span,y+.297,.106],.113,.101,paint,[0,0,1])
          }
          if(site===3){
            t.ring([mid,y+1.408,.175],[0,0,1],.293,.048,copper,16,5)
            t.egg([mid,y+1.408,.18],[.146,.146,.069],gold,8,5)
          }
        }
        // Long joints break at the threshold. Cut the plinth below each
        // jamb to keep the full sliding opening and level floor accessible.
        for(const s of signs){
          const a=street?.964:0,b=w-.012
          box(d,s*(a+b)/2,y+.158,.077,b-a,.313,.046,paint)
          box(t,s*(a+b)/2,y+.326,.104,b-a,.055,.058,copper)
          box(d,s*(w-.064),y+1.453,.036,.157,face%2?2.884:2.9,.182,oak)
          box(far,s*(w-.059),y+1.512,.043,.145,3.03,.101,heart)
          const j=s*(w-.108)
          t.beam([j,y+2.014,.096],[j-s*.84,y+2.78,.096],.093,.097,oak,[0,0,1])
        }
        // Keep the stairs shaded and emphasise the timber load lines.
        // Let the girt on each end cap the return instead of drawing two
        // horizontal faces at exactly the same height on the corner.
        box(d,0,y+2.775,.004,2*w,face%2?.19:.21,.222,oak)
        box(d,0,y+(small?2.944:2.96),.015,2*w+.036,face%2?.169:.183,.197,heart)
        box(t,0,y+2.663,.11,2*w,.056,.067,copper)
        box(far,0,y+2.891,.03,2*w,.31,.126,oak)
      }
      turn(d,x,v,a,()=>turn(t,x,v,a,()=>turn(glasswork,x,v,a,()=>turn(far,x,v,a,make))))
    }
    wall(0,0,front,0,half,[-half*.585,half*.585])
    wall(1,half,z,PI/2,side,sides.map(a=>z-a))
    wall(2,0,back,PI,half,rear)
    wall(3,-half,z,-PI/2,side,sides.map(a=>a-z))
    const span=small||h.level===homes.length-1
    const spacing=small?1.15:flight.half
    // Preserve the diagonal stair and the two open ground-floor landings
    // in the skyline. Solid storey-wide railings read as an extra floor.
    box(far,0,y-.083,z,half*2,.183,front-back,oak)
    for(const s of signs){
      const x=s*(spacing+half)/2
      box(far,x,y-.083,(front+edge)/2,half-spacing,.183,edge-front,oak)
      if(small||h.level>0){
        box(far,x,y+.43,edge-.082,half-spacing,.842,.146,tint(paint,.71))
        box(far,x,y+.926,edge-.082,half-spacing,.113,.166,copper)
      }
    }
    if(!span){
      far.sheet(1,1,(u,v)=>[flight.half*(2*u-1),y+floorRise*u-(1-v)*(h.level?.14:floorRise*u),edge-.09],oak)
      far.sheet(1,1,(u,v)=>[flight.half*(2*u-1),y+floorRise*u+.81+.14*v,edge-.09],copper)
      for(let i=0;i<8;i++)box(far,spacing*((i+.5)*.25-1),y+floorRise*(i+.5)/8+.42,edge-.09,.097,.865,.104,paint)
    }
    for(const s of signs)for(const k of [spacing,half-.11]){
      const x=s*k
      box(far,x,y+1.501,edge-.083,.195,3.053,.21,oak)
      // Mortised heads flare into the beam. Leave the whole landing
      // clear of hanging pieces below two metres.
      for(const a of site===1?[]:k===spacing?(span?signs:[s]):[-s]){
        t.beam([x+.069*a,y+2.248,edge-.105],[x+.741*a,y+2.837,edge-.105],.148,.152,paint,[0,0,1])
        box(t,x+.139*a,y+2.567,edge-.023,.263,.412,.041,oak)
      }
      box(d,x,y+2.784,edge-.081,.424,.149,.32,paint)
      box(t,x,y+2.692,edge-.081,.345,.052,.269,copper)
      box(t,x,y+2.557,edge+.062,.126,.126,.042,gold)
    }
    for(const x of span?[0]:[-(half+spacing)/2,(half+spacing)/2]){
      const run=span?2*half:half-spacing
      box(d,x,y+2.863,edge-.081,run+.22,.166,.272,oak)
      box(t,x,y+2.937,edge+.061,run+.18,.05,.043,copper)
      if(span||site===3&&x<0&&!h.level)portico(d,t,site,x,y+2.823,edge+.07,paint,accent)
    }
    householdPorch(d,t,site,h.level,y,edge)
    const s=site===3||site===0||(site+h.level)%2?1:-1
    if(site===3||site===4||site===0&&!h.level||site===2&&h.level===1)
      woodbine(t,s*(half-.154),y+2.939,edge+.015,s,h.home,site===3)
    if(site===4)woodbine(t,-s*(half-.154),y+2.939,edge+.015,-s,14+h.level,false)
  }
  d.build(close)
  const roof=r.build(close)
  t.build(near,'paint',false)
  villagePaint(close)
  villagePaint(roof,'roof')
  const glaze=new CasementGlass()
  glasswork.build(close,glaze,false,false)
  far.build(skyline,'paint',false,false)
  villagePaint(skyline)
  const trim=distanceFade(near,46,59)
  const ready=distanceFade(close,76,90)
  const distant=distanceFade(skyline,76,90,true)
  skyline.visible=false
  return (distance:number,exposure=1)=>{
    distant(distance,exposure)
    if(!ready(distance,exposure))return
    trim(distance,exposure)
    const dusk=skyPhase.value
    glaze.color.setRGB(1+dusk*1.9,1-.12*dusk,1-.74*dusk)
    glaze.opacity=.17+.1*dusk
  }
}
