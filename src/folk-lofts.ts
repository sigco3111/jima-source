import {tint,V,type Draw} from './shape.ts'
import {limePanel} from './folk-plaster.ts'
import {box,turn,panel,lathe,flower,copper,ivory,gold,sea,glass} from './luma-draw.ts'
import {folkDyes} from './folk-roof.ts'
import {floorRise,groundHomes} from './folk-plan.ts'
import {sideDoor} from './folk-spans.ts'
import {TAU} from './math.ts'

const {sin,cos,PI}=Math
const oak=0x85422b,heart=0x5f352c,cedar=0xb86c40,reed=0xeeba71
const sides=[-1,1],portal=1.01

// The same cutting goes into water downstairs in the stillroom and hangs
// by the stem upstairs. Each leaf folds along a different side of the stem.
function cutting(t:Draw,x:number,y:number,z:number,h:number,i:number){
  const lean=.067*sin(i*2),tip=V(x+lean,y+h,z+.04)
  t.stroke([[x,y,z],tip],.014,0x6a7939,4,1)
  for(let j=0;j<7;j++){
    const a=j*2.4+i,k=.06+.086*j
    t.sheet(2,3,(u,v)=>{
      const w=.146*(u-.5)*sin(PI*v),r=(.22-.011*j)*v,f=k+v*.32
      return [x+lean*f+r*cos(a)-w*sin(a),y+h*f+.035*sin(PI*u)*sin(PI*v),z+.04*f+r*sin(a)+w*cos(a)]
    },(u,v)=>tint(j%2?0x54864d:0xa8ba43,.64+.34*v+.22*u))
  }
  flower(t,tip.x,tip.y,tip.z,.119,[0xf07642,ivory,0xc16c91][i%3],5)
}

// Glazed shoulders, cork stoppers and a slip of paper around the belly.
function tinctures(t:Draw,y:number,n:number){
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*.326,h=[.294,.433,.325,.386][i%4],r=i%3?.098:.119
    const c=[0xce652a,sea,0x81954a,0xa34544][i%4]
    lathe(t,x,y,.386,[[r*.83,0],[r,.032],[r,h*.57],[.044,h*.74],[.052,h*.86],
      [.036,h*.88],[.04,h],[0,h]],(u,v)=>v>.7?reed:tint(c,.74+.37*v+.23*sin(TAU*u)),8)
    t.sheet(4,1,(u,v)=>[x+(r+.006)*sin(2*u-1),y+h*(.21+v*.243),.386+(r+.006)*cos(2*u-1)],ivory)
  }
}

type Work='mortar'|'tinctures'|'drying'|'press'|'transit'|'chart'
function apothecary(d:Draw,t:Draw,y:number,work:Work){
  if(work==='mortar'){
    // A ceramic mortar and pestle share the sill with two fresh samples.
    for(const s of sides){
      lathe(t,s,y,.37,[[.091,0],[.146,.12],[.069,.217],[.083,.254],[.046,.254],[.043,.18]],
        (_,v)=>v>.54?gold:sea,9)
      cutting(t,s,y+.201,.37,.451,s+1)
    }
    lathe(t,-.14,y,.4,[[.138,0],[.207,.151],[.224,.23],[.184,.23],[.142,.088],[0,.069]],
      (_,v)=>v>.61?heart:v>.22?copper:oak,12)
    t.stroke([[-.205,y+.091,.4],[.162,y+.413,.408]],.047,reed,7,1)
    return
  }
  for(const s of sides)box(d,1.226*s,y+.669,.19,.106,1.338,.239,oak)
  box(d,0,y+1.364,.264,2.661,.11,.39,oak)
  if(work==='press'){
    // Yesterday's pressings hang from little wooden pegs above the bottles.
    for(let i=-1;i<=1;i++){
      const x=i*.733,h=y+.839
      panel(t,x,h,.217,.646,.922,ivory,.88)
      box(t,x,y+1.303,.23,.078,.158,.071,copper)
      box(t,x,h-.381,.225,.377,.031,.013,reed)
      t.stroke([[x,h-.334,.226],[x+.091*i,h+.334,.226]],.011,0x657137,4,1)
      for(let j=0;j<6;j++){
        const s=j%2?-1:1,k=-.26+j*.088
        t.sheet(2,3,(u,v)=>[x+.136*i*k+s*(.225-.017*j)*v,
          h+k+.141*v+(u-.5)*.128*sin(PI*v),.233+.004*sin(PI*u)],u=>tint(0x638334,.69+.6*u))
      }
      flower(t,x+.091*i,h+.324,.233,.089,i?0xd55043:gold,5)
    }
    tinctures(t,y,4)
  }else if(work==='drying'){
    // Hemp loops pass over a pole resting on the two end brackets.
    for(const s of sides)box(d,1.226*s,y+1.124,.337,.112,.094,.522,copper)
    box(d,0,y+1.213,.474,2.68,.085,.085,reed)
    for(let i=0;i<5;i++){
      const x=.478*(i-2),h=1.08-.115*cos(2*i)
      box(t,x,y+(h+1.22)*.5,.42,.02,1.22-h,.029,heart)
      box(t,x,y+h,.42,.081,.055,.061,i%2?ivory:copper)
      cutting(t,x,y+h,.42,-.596+.082*sin(3*i),i)
    }
    for(const s of sides)lathe(t,.79*s,y,.382,[[.145,0],[.216,.159],[.182,.159],[.148,.056],[0,.049]],
      (_,v)=>v>.51?heart:sea,8)
  }else{
    box(d,0,y+.536,.313,2.452,.089,.488,cedar)
    tinctures(t,y,7)
    tinctures(t,y+.581,5)
  }
}

// Akio records the same little star chain in ink and on the hanging
// chart. The transit sights through the broad right-hand pane.
function skyDesk(d:Draw,t:Draw,y:number,rear:boolean){
  const ink=0x234a67
  if(rear){
    box(t,-.438,y+.017,.38,1.137,.034,.489,heart)
    for(const s of sides)box(t,-.438+s*.266,y+.039,.38,.518,.014,.452,ivory)
    t.stroke([[-.059,y+.06,.221],[.191,y+.06,.571]],.015,copper,5,1)
    const axis=V(.65,.36,-.429),at=(u:number)=>V(.386,y+.422,.588).addScaledVector(axis,u)
    for(let i=0;i<3;i++){
      const a=i*TAU/3
      d.beam([.711+.231*sin(a),y,.374+.2*cos(a)],at(.5),.052,.053,oak)
    }
    d.stroke([at(0),at(1)],.067,sea,9,1)
    t.stroke([at(.7),at(1.01)],.098,copper,10,1)
    for(const u of [.059,.31,.73,.973])t.ring(at(u),axis,u>.6?.097:.068,.015,gold,10,4)
    t.stroke([at(1.009),at(1.022)],.083,glass,10,1)
  }else{
    for(const h of [.193,1.511])box(d,0,y+h,.131,2.53,.086,.127,copper)
    panel(d,0,y+.852,.149,2.302,1.329,ink,.54)
    for(const r of [.303,.553])t.ring([0,y+.852,.157],[0,0,1],r,.009,reed,32,3)
    for(const s of sides){
      t.stroke([[.678*s,y+.086,.356],[1.193*s,y+.086,.356]],.086,ivory,8,1)
      t.ring([.922*s,y+.086,.356],[1,0,0],.086,.018,sea,8,4)
    }
  }
  const chain=[[-.89,.072],[-.54,.272],[-.21,.124],[.09,.303],[.354,-.097],[.819,-.25]]
  const points=chain.map(([x,h])=>rear?V(-.694+x*.241,y+.05,.38-h*.408):V(x,y+.854+h,.178))
  const r=rear?.019:.042
  t.stroke(points,r*.19,rear?ink:reed,3,10)
  for(const p of points)t.egg(p,[r,r,r],rear?ink:ivory,6,3)
}

// In this frame +Z points into the room. The bench and everything on it
// occupy one bay, within 68 cm of the wall and 1.48 m of its centre.
function bench(d:Draw,t:Draw,y:number,paint:number,work:Work){
  box(d,0,y+.07,.362,2.552,.14,.46,heart)
  box(d,0,y+.443,.357,2.661,.612,.506,oak)
  box(d,0,y+.794,.378,2.793,.092,.578,cedar)
  for(let i=-2;i<=2;i++){
    const x=i*.513
    box(t,x,y+.441,.611,.487,.501,.036,paint)
    box(t,x,y+.532,.64,.129,.043,.049,gold)
  }
  if(work==='chart'||work==='transit')skyDesk(d,t,y+.84,work==='transit')
  else apothecary(d,t,y+.84,work)
}

// A shallow fanlight is carried on the transom. Space the mullions either
// side of the middle view in the broad rear windows.
function casement(d:Draw,t:Draw,glasswork:Draw,far:Draw,x:number,y:number,w:number,paint:number){
  for(const s of sides){
    box(d,x+s*(w+.036)*.5,y+1.65,0,.101,1.508,.196,oak)
    box(d,x,y+1.65+s*.705,.014,w+.224,.124,.219,paint)
  }
  box(d,x,y+.882,.062,w+.332,.087,.333,cedar)
  box(d,x,y+1.963,0,w,.063,.094,oak)
  const n=w>2?3:w>1.2?2:1
  for(let i=1;i<n;i++)box(d,x+w*(i/n-.5),y+1.65,0,.058,1.326,.124,oak)
  for(let i=0;i<n;i++){
    const centre=x+w*((i+.5)/n-.5)
    t.sheet(10,1,(u,v)=>[centre+(.47*w/n-.029*v)*cos(PI*u),
      y+1.966+(.347-.036*v)*sin(PI*u),.027],(_,v)=>v?gold:copper)
  }
  glasswork.sheet(2,2,(u,v)=>[x+w*(u-.5),y+.95+v*1.4,.001],(u,v)=>tint(0xb3e5eb,.39+.61*v+.11*u))
  panel(far,x,y+1.65,.014,w,1.4,glass,.53)
  panel(far,x,y+.929,.023,w+.19,.137,paint)
}

function passage(d:Draw,t:Draw,far:Draw,x:number,y:number,paint:number,accent:number){
  // The painted jambs are the inside edge of the clear 2.02 m passage.
  for(const s of sides){
    const a=x+s*(portal+.089)
    box(d,a,y+1.202,0,.178,2.404,.224,heart)
    box(t,a,y+.191,0,.177,.382,.259,paint)
    box(t,a,y+.374,0,.176,.048,.274,copper)
    box(far,a,y+1.201,0,.178,2.402,.142,heart)
    box(t,x,y+2.584,.134*s,2.468,.049,.033,copper)
    turn(t,x,0,s===1?0:PI,()=>flower(t,0,y+2.548,.149,.132,accent,6))
  }
  box(d,x,y+2.54,0,2.371,.28,.246,paint)
  box(far,x,y+2.55,0,2.407,.3,.148,paint)
}

// A woven rose between the benches. The two herb rooms use flowers and
// the surveyor's room uses a wind rose. No furniture on the crossing.
function workshopRug(t:Draw,y:number,sky:boolean,drying:boolean){
  const dye=sky?0x23527a:drying?0x9b4739:0x147272
  const silk=sky?0x8bd6e3:drying?0xf8bb71:0x8bc692
  const edge=1.82
  t.sheet(6,18,(u,v)=>[(u-.5)*edge*2,y+.01,(.5-v)*edge*2],
    (u,v)=>tint(dye,.75+.28*sin(PI*u)+.078*cos(v*39)))
  for(let i=0;i<4;i++){
    const a=PI*i/2
    // Mirrored mitres meet at the corners and leave a narrow dark hem.
    for(const [inset,w,color] of [[.051,.029,reed],[.182,.063,silk],[.27,.018,ivory]]){
      t.sheet(1,1,(u,v)=>{
        const r=edge-inset-v*w,x=(2*u-1)*r
        return [x*cos(a)-r*sin(a),y+.014,r*cos(a)+x*sin(a)]
      },color)
    }
    for(let k=-4;k<=4;k++){
      t.sheet(2,1,(u,v)=>{
        const r=edge-.123+(v-.5)*(u===.5?.076:.004),x=.352*k+.217*(u-.5)
        return [x*cos(a)-r*sin(a),y+.014,r*cos(a)+x*sin(a)]
      },k%2?reed:ivory,undefined,true)
    }
  }
  for(const [radius,w,color] of [[.023,.125,reed],[.18,.036,ivory],[1.23,.044,reed],[1.319,.02,silk]]){
    t.sheet(40,1,(u,v)=>[cos(TAU*u)*(radius+w*v),y+.014,sin(TAU*u)*(radius+w*v)],color)
  }
  const count=drying?6:8
  for(let i=0;i<count;i++){
    const a=TAU*i/count
    for(const side of sides){
      // Offset each leaf's vein, splitting the dye into light and shade.
      t.sheet(sky?2:6,1,(u,v)=>{
        const r=.24+u*(sky&&i%2?.591:.93)
        const w=sky?(u===.5?.174:.003):.004+.246*sin(PI*u)*(.69+.49*u)
        const x=w*(side*v+(sky?0:.27))
        return [cos(a)*r-sin(a)*x,y+.014,sin(a)*r+cos(a)*x]
      },side<0?silk:i%2?reed:ivory,undefined,side>0)
    }
  }
}

export function folkLofts(d:Draw,t:Draw,glasswork:Draw,far:Draw,site:number){
  if(site!==4&&site!==5)return
  const {half,edge}=groundHomes[site],sky=site===5
  const [,paint,lime,accent]=folkDyes[site]
  for(let level=1;level<=(sky?1:2);level++){
    const y=level*floorRise,wash=tint(lime,level===1?.94:.873)
    // Continuous soffit and sawn boards. Change the wash across each
    // board, keeping every point of the walking face on the floor plane.
    box(d,0,y-.085,0,2*half,.154,2*edge,heart)
    // The fascia laps the base wall without sharing its outer faces.
    box(far,0,y-.085,0,2*half+.02,.17,2*edge+.02,heart)
    for(let i=0;i<30;i++){
      const k=.854+.105*sin(2.39*i+level)
      d.sheet(2,2,(u,v)=>[half*(2*u-1),y,edge*(1-(i+v)/15)],
        (u,v)=>tint(cedar,k*(.756+.246*sin(PI*u)+.12*sin(PI*v))),
        (u,v)=>[cos(13*i)+u*half*.68,v*.19+i*.327])
    }
    workshopRug(t,y,sky,level===2)
    for(const z of [-2.31,0,2.31])box(d,0,y+2.818,z,half*2,.18,.166,oak)
    function wall(x:number,z:number,angle:number,w:number,c?:number){
      const rear=z<0,side=x!==0
      function build(){
        const fill=(a:number,b:number)=>{
          limePanel(d,(a+b)*.5,y,b-a,wash,'wall',true)
        }
        function window(a:number,b:number){
          const mid=(a+b)*.5,width=rear&&c===undefined?(sky?4.62:3.26):(b-a)*.602
          // Only mirror a continuous bay where there is no door. The
          // offset bridge openings need the plaster to stop at each jamb.
          const paired=side&&c===undefined
          const left=mid-width/2,right=mid+width/2
          if(!paired||mid<0)fill(a,left)
          if(!paired||mid>0)fill(right,b)
          if(paired&&mid<0)fill(right,-right)
          limePanel(d,mid,y,width,wash,'apron',true)
          limePanel(d,mid,y,width,wash,'head',true)
          casement(d,t,glasswork,far,mid,y,width,paint)
          if(!sky&&z>0&&(mid>0)===(level===1)){
            for(const s of sides)box(t,mid+s*.39,y+.67,.224,.069,.233,.389,heart)
            box(t,mid,y+.759,.332,1.224,.229,.244,oak)
            box(t,mid,y+.861,.332,1.28,.061,.291,copper)
            for(let i=-1;i<=1;i++)cutting(t,mid+i*.401,y+.877,.322,.344-.059*i,level+i)
          }
        }
        function base(a:number,b:number){
          const mid=(a+b)/2
          box(d,mid,y+.147,.008,b-a,.294,.204,paint)
          box(t,mid,y+.306,.008,b-a,.049,.227,copper)
          panel(far,mid,y+1.37,0,b-a,2.74,wash)
        }
        if(c!==undefined){
          // Recess the plaster ends inside the timber to keep the jamb
          // reveals free of coplanar faces on the way through the door.
          window(-w,c-portal-.1)
          window(c+portal+.1,w)
          base(-w,c-portal-.155)
          base(c+portal+.155,w)
          passage(d,t,far,c,y,paint,accent)
        }else{
          base(-w,w)
          if(rear)window(-w,w)
          else{
            const split=1.433
            window(-w,-split)
            window(split,w)
          }
          const work=sky?(rear?'transit':'chart'):rear?'mortar':level===1?'tinctures':x>0?'drying':'press'
          turn(d,0,0,PI,()=>turn(t,0,0,PI,()=>bench(d,t,y,sky?sea:paint,work)))
        }
        if(!side)for(const s of sides)for(const batch of [d,far]){
          box(batch,s*w,y+1.393,0,.256,2.786,.26,oak)
        }
        box(d,0,y+2.778,0,2*w+(side?.21:.267),side?.252:.264,.235,heart)
        box(t,0,y+2.665,0,2*w+(side?.202:.245),side?.039:.045,.257,copper)
        panel(far,0,y+2.782,.032,w*2,.257,heart)
      }
      turn(d,x,z,angle,()=>turn(t,x,z,angle,()=>turn(glasswork,x,z,angle,()=>turn(far,x,z,angle,build))))
    }
    wall(0,edge,0,half,0)
    wall(0,-edge,PI,half,level===2?0:undefined)
    // Positive local X along the right wall runs toward negative house Z.
    wall(half,0,PI/2,edge,sky?-sideDoor(site):undefined)
    wall(-half,0,-PI/2,edge,!sky&&level===1?sideDoor(site):undefined)
  }
}
