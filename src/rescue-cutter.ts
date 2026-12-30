import * as T from 'three'
import {Draw,V,col,tint} from './shape.ts'
import type {Point,Hue} from './shape.ts'
import {TAU,clamp,mix,smooth} from './math.ts'

const {sin,cos,PI,abs,max,min}=Math
const linen=0xfff0cc,ivory=0xfff8e4,dove=0xbbc5bc,steel=0x71838a,slate=0x3a525d,
  ink=0x122735,deck=0x73878a,navy=0x193b52,orange=0xf75924,marigold=0xffac4d,
  ochre=0xb44021,rubber=0x17212a,black=0x0b151c

function box(d:Draw,x:number,y:number,z:number,w:number,h:number,l:number,c:Hue,bevel=.12){
  d.beam([x,y,z-l*.5],[x,y,z+l*.5],w,h,c,[0,1,0],bevel)
}
function rod(d:Draw,a:Point,b:Point,r:number,c:Hue,n=7){
  d.stroke([a,b],r,c,n,1)
}
type Face=(u:number,v:number)=>T.Vector3

function station(u:number){
  // Pronounced bow sheer with flare above a fine entry, broad square run aft.
  const turn=clamp((u-.47)/.53)
  return {
    z:mix(-5.58,6.075,u),
    beam:1.632+.164*sin(u*PI*1.13)-1.544*turn**2.31,
    rail:1.285+.086*cos(u*PI*2)+.438*u**4
  }
}
function shell(s:number,u:number,h:number,proud=0){
  const {beam,z,rail}=station(u),bow=u**5
  const chine=smooth(.23,-.47,h)
  const flare=1-(1-h)*(.088+.092*bow)-.604*chine
  return V(s*(beam*flare+proud),rail*h,z-.76*bow*(1-h)-.28*chine*bow)
}
function sheer(s:number,u:number,y:number,out=0){
  const {beam,z,rail}=station(u)
  return V(s*(beam+out),rail+y,z)
}
// A small compass rose painted into the diagonal band. Take the bearing
// and rim from the same flared surface so the far side foreshortens too.
function compass(d:Draw,s:number){
  const u=.707,h=.449,rail=station(u).rail
  const point=(a:number,r:number,depth:number)=>shell(s,u+r*sin(a)/11.655,
    h+r*cos(a)/rail,depth)
  const disc=d.add(point(0,0,.017),navy)
  for(let i=0;i<24;i++){
    const a=i*TAU/24,k=d.add(point(a,.202,.017),navy)
    d.add(point(a,.205,.017),linen)
    d.add(point(a,.23,.017),linen)
    const next=i===23?disc+1:k+3
    d.indices.push(disc,k,next)
    d.quad(k,k+1,next+1,next)
    d.quad(k+1,k+2,next+2,next+1)
  }
  for(let i=0;i<8;i++){
    const a=i*PI/4
    for(const hand of [-1,1]){
      const color=hand===1?ivory:marigold
      const k=d.add(point(0,0,.023),color)
      d.add(point(a,i%2?.12:.188,.023),color)
      d.add(point(a+hand*PI/8,.061,.023),color)
      d.indices.push(k,k+1,k+2)
    }
  }
}
function hull(d:Draw){
  for(const s of [-1,1]){
    const strake=(a:number,b:number,low:number,high:number)=>{
      d.sheet(48,1,(u,v)=>shell(s,u,mix(a,b,v)),
        (u,v)=>tint(v?high:low,.91+.1*cos(u*8.2)),undefined,s>0)
    }
    strake(-.54,.106,0x101c2e,navy)
    strake(.106,.154,ochre,orange)
    strake(.154,.83,0xc1cdcb,ivory)
    strake(.83,.98,0x849498,linen)
    strake(.98,1,slate,steel)
    d.sheet(48,2,(u,v)=>{
      const p=sheer(s,u,-.014*v)
      p.x*=1-v
      return p
    },(u,v)=>v?deck:dove,undefined,s>0)
    for(const [u0,width,hue] of [[.59,.019,navy],[.622,.084,orange]]){
      d.sheet(12,8,(u,v)=>shell(s,u0+width*u+v*.099,.153+.68*v,.006),
        (u,v)=>tint(hue,.82+.19*v))
    }
    compass(d,s)
    for(const [h,r,hue] of [[.864,.119,rubber],[.88,.084,slate],[.715,.014,steel],[.955,.025,orange]]){
      const line=Array.from({length:35},(_,i)=>shell(s,i/34,h,r===.084?.067:.013))
      d.stroke(line,r,hue,9,62)
    }
  }
  for(const u of [0,1]){
    d.sheet(12,16,(v,t)=>{
      const h=mix(-.54,1,t),p=shell(1,u,h)
      p.x*=2*v-1
      return p
    },(v,t)=>t<.44?navy:t<.87?dove:slate,undefined,!u)
  }
  d.sheet(48,2,(u,v)=>{
    const p=shell(1,u,-.54)
    p.x*=2*v-1
    p.y-=.152*sin(PI*v)*sin(PI*u)
    return p
  },0x101c2e,undefined,true)
}

function panel(d:Draw,glass:Draw,p:Face,wiper=false){
  // The cool reflection runs under the warm brow. The transmitted light
  // still lets the observer see through to the console and opposite panes.
  glass.sheet(8,6,p,(u,v)=>{
    const sky=col(0x123447).lerp(col(0x618b99),smooth(.07,.86,v))
    sky.lerp(col(0xffd897),.57*smooth(.53,.92,v)*smooth(1,.89,v))
    return sky.multiplyScalar(.66+.29*sin(PI*v)+.24*smooth(.68,.81,v-.14*u))
  })
  for(const v of [0,1]){
    rod(d,p(0,v),p(1,v),.047,v?slate:navy)
    rod(d,p(v,0),p(v,1),.047,navy)
  }
  for(const q of [.13,.194,.73]){
    const width=q===.194?.056:.012
    glass.sheet(1,1,(u,v)=>p(q+width*u+.164*v,.15+.77*v),q===.194?0xb1d1d0:0xfff2cb)
  }
  if(wiper){
    const shoulder=p(.53,.998),foot=p(.34,.315)
    shoulder.z+=.068;foot.z+=.076
    rod(d,shoulder,foot,.012,ink)
    rod(d,shoulder.clone().add(V(.045,0,0)),foot.clone().add(V(.045,0,0)),.009,ink)
    rod(d,foot.clone().add(V(-.246,.058,0)),foot.clone().add(V(.262,-.062,0)),.015,black)
    rod(d,p(.54,.99),shoulder,.036,rubber)
  }
}

// At the end of the turn the pilot is framed by a single side pane.
// Keep the cap and shoulder panels legible through its warm reflection.
function pilot(d:Draw,helm:T.Vector3){
  const coat=0x263949,skin=0xf3a875,shade=0x8d4f36
  const at=(x:number,y:number,z:number)=>V(helm.x+x,y,z)
  d.stroke([at(0,2.54,.85),at(0,2.84,.935),at(0,2.961,.978),at(0,3.019,.996)],
    [.162,.217,.221,.115],coat,10,6,.66)
  for(const s of [-1,1]){
    // The jacket folds over the shoulder. A reflective tape crosses
    // the front pad, one sleeve stripe leads out to the grip.
    d.stroke([at(s*.124,2.727,1.067),at(s*.129,2.928,1.088),
      at(s*.141,3.007,.964),at(s*.143,2.905,.836)],
      [.061,.078,.069,.046],(_,v)=>v>.16&&v<.32?linen:v>.56?orange:marigold,7,8,.7)
    const a=s>0?1.32:-.962
    const hand=helm.clone().add(V(.222*sin(a),.202*cos(a),.091*cos(a)))
    d.stroke([at(s*.16,2.977,.959),at(s*.228,2.905,1.027),at(s*.249,2.717,1.193),
      hand.clone().add(V(s*.018,-.03,-.064)),hand],
      [.074,.084,.067,.046,.032],(_,v)=>v>.839?navy:v>.69?linen:v>.41?ochre:orange,7,9)
    d.stroke([hand.clone().add(V(0,-.029,-.035)),hand,hand.clone().add(V(-s*.019,.035,.017))],
      [.029,.047,.031],rubber,6,3)
  }
  // The skipper leans over the binnacle, looking toward the survivor.
  const face=(x:number,y:number,z:number)=>at(.026+x,y,1.052+z)
  rod(d,at(0,2.973,.981),face(0,3.103,0),.069,shade)
  const first=d.count
  d.stroke([face(0,3.048,.028),face(0,3.09,.012),face(0,3.157,0),face(0,3.241,-.008)],
    [.052,.087,.105,.087],(_,v)=>v<.22?shade:skin,10,6,1.05)
  rod(d,face(0,3.148,.084),face(0,3.119,.132),.022,skin,5)
  for(const s of [-1,1]){
    rod(d,face(s*.035,3.151,.098),face(s*.064,3.15,.082),.009,ink,5)
    rod(d,face(s*.092,3.144,-.011),face(s*.099,3.109,-.007),.019,skin,5)
  }
  d.stroke([face(0,3.16,-.01),face(0,3.21,-.01),face(0,3.252,-.012),face(0,3.269,-.01)],
    [.114,.118,.086,.033],(_,v)=>v<.28?navy:marigold,12,5)
  d.stroke([face(-.104,3.178,.058),face(0,3.172,.125),face(.104,3.178,.058)],
    [.017,.052,.017],navy,6,5,.24)
  return {first,count:d.count-first,pivot:face(0,3.067,0)}
}

// Follow the changing bearing as the launch swings alongside. Keep the
// gloved hands planted and update only the head range in the hull batch.
function lookout(g:T.BufferGeometry,{first,count,pivot}:ReturnType<typeof pilot>){
  const point=V(),angle=new T.Euler(0,0,0,'YXZ'),rotation=new T.Quaternion()
  const start=first*3
  const parts=['position','normal'].map(key=>{
    const attr=g.attributes[key] as T.BufferAttribute
    return {attr,rest:attr.array.slice(start,start+3*count),position:key==='position'}
  })
  let previous=-1
  return (t:number)=>{
    const turn=smooth(12.9,16,t)
    if(turn===previous)return
    previous=turn
    rotation.setFromEuler(angle.set(.044+.11*turn,.68*turn,0))
    for(const {attr,rest,position} of parts){
      for(let i=0;i<count;i++){
        point.fromArray(rest,3*i)
        if(position)point.sub(pivot)
        point.applyQuaternion(rotation)
        if(position)point.add(pivot)
        attr.setXYZ(first+i,point.x,point.y,point.z)
      }
      attr.clearUpdateRanges()
      attr.addUpdateRange(start,count*3)
      attr.needsUpdate=true
    }
  }
}

function cabin(d:Draw,glass:Draw){
  box(d,0,1.751,-.22,2.533,1.145,4.995,linen,.065)
  box(d,0,2.175,-.244,2.558,.164,5.03,orange)
  box(d,0,2.31,-.23,2.616,.097,5.06,slate)
  box(d,0,2.365,-.205,2.593,.048,5.08,ivory)
  box(d,0,2.395,-.2,2.443,.047,4.89,navy)
  function wall(s:number,z:number,v:number){
    return V(s*(1.252-.113*v),2.387+1.054*v,z)
  }
  const nose=(u:number,v:number)=>{
    const a=2*u-1
    return wall(a,2.487+.244*v-.243*abs(a),v)
  }
  d.sheet(12,3,(u,v)=>{
    const p=nose(u,0)
    return V(p.x,2.088+.297*v,mix(2.265,p.z,v))
  },(u,v)=>v<.16?slate:v<.48?orange:linen)
  for(let j=0;j<3;j++){
    panel(d,glass,(u,v)=>nose((j+u)/3,v),true)
    const end=nose(j/3,0),top=nose(j/3,1)
    rod(d,end,top,.066,linen)
  }
  for(const s of [-1,1]){
    for(const [a,b] of [[-2.681,-1.836],[-1.836,-.851],[-.851,.028],[.028,1.027],[1.027,2.244]]){
      panel(d,glass,(u,v)=>wall(s,mix(a,b+(b>2?.244*v:0),u),v))
      rod(d,wall(s,a,0),wall(s,a,1),.064,a===.028||a===-.851?orange:linen)
    }
    rod(d,nose(s<0?0:1,0),nose(s<0?0:1,1),.072,ivory)
    rod(d,wall(s,-2.68,1),wall(s,2.48,1),.055,ivory)
    // Narrow sliding door and step, drain grilles and a folding handhold.
    box(d,1.276*s,1.852,-.411,.043,.969,.887,slate)
    box(d,1.308*s,1.874,-.411,.03,.89,.816,dove)
    box(d,1.327*s,1.902,-.411,.023,.74,.682,linen)
    box(d,1.352*s,2.12,-.59,.041,.112,.16,navy)
    rod(d,[1.406*s,2.139,-.631],[1.406*s,2.139,-.403],.024,ivory)
    for(const y of [1.60,2.19])box(d,1.357*s,y,-.017,.044,.12,.052,steel)
    box(d,1.41*s,1.461,-.41,.394,.073,1.129,slate)
    d.stroke([[s*1.297,1.74,.118],[s*1.43,1.817,.118],[s*1.425,2.371,.118],[s*1.25,2.458,.118]],.025,ivory,7,9)
    for(let j=0;j<6;j++)box(d,1.275*s,1.651+j*.068,-2.314,.058,.039,.609,slate)
    for(const z of [-2.16,1.32]){
      box(d,s*1.265,1.72,z,.033,.237,.403,slate)
      box(d,s*1.29,1.741,z,.043,.121,.29,black)
    }
  }
  panel(d,glass,(u,v)=>wall(u*2-1,-2.69,v))
  // Two pilot seats, binnacle, instrument hood and a six-spoke helm.
  box(d,0,2.483,1.862,2.224,.287,.58,slate)
  box(d,0,2.628,1.844,2.286,.067,.626,ink)
  for(const s of [-1,1]){
    box(d,.552*s,2.698,1.93,.45,.166,.324,rubber)
    box(d,.554*s,2.476,.786,.603,.165,.63,0x623e2d)
    box(d,.554*s,2.777,.538,.607,.689,.16,0x603629)
    box(d,.554*s,3.111,.547,.423,.212,.189,0x3c2725)
  }
  const helm=V(.536,2.709,1.432)
  d.ring(helm,[0,.45,-1],.222,.019,rubber,18,6)
  rod(d,helm,[.536,2.569,1.831],.061,steel)
  for(let j=0;j<6;j++)rod(d,helm,helm.clone().add(V(.22*sin(j*PI/3),.2*cos(j*PI/3),.09*cos(j*PI/3))),.009,steel)
  const head=pilot(d,helm)
  // Strong roof sandwich gives the glazing an eave shadow even without
  // a shadow map on the cutscene camera.
  box(d,0,3.455,-.07,2.736,.108,5.657,ink)
  box(d,0,3.548,-.056,2.803,.161,5.697,ivory,.27)
  box(d,0,3.572,-.048,2.82,.046,5.704,orange)
  box(d,0,3.636,-.05,2.649,.069,5.552,dove)
  return head
}

function buoy(d:Draw,s:number,y:number,z:number){
  // Four reflective bindings, grab line and a pair of upper clips.
  const x=1.802*s
  box(d,x,y,z,.046,.574,.109,slate)
  d.sheet(56,9,(u,v)=>{
    const a=u*TAU+PI/8,b=v*TAU,r=.318+.082*cos(b)
    return V(x+.079*sin(b),y+r*cos(a),z+r*sin(a))
  },(u,v)=>tint((u*4)%1<.24?ivory:orange,.92+.1*cos(v*TAU)))
  const line=Array.from({length:49},(_,i)=>{
    const a=i*TAU/48,r=.423+.03*cos(a*4)
    return V(x+.026*s,y+r*cos(a)-.017,z+r*sin(a))
  })
  d.stroke(line,.012,creamCord,5,54)
  for(let j=0;j<4;j++){
    const a=j*PI*.5+PI*.25
    rod(d,[x,y+.361*cos(a),z+.361*sin(a)],[x+s*.028,y+.424*cos(a),z+.424*sin(a)],.019,dove)
  }
  for(const j of [-1,1])rod(d,[s*1.638,y-.23,z+j*.191],[x,y+.29,z+j*.182],.021,steel)
}
const creamCord=0xe6c68e

function handrails(d:Draw){
  for(const s of [-1,1]){
    for(const [a,b,n] of [[.019,.293,4],[.374,.995,8]]){
      const top=(u:number)=>.779-.121*smooth(.67,1,u)
      for(let i=0;i<=n;i++){
        const u=mix(a,b,i/n),p=sheer(s,u,.023,-.066),q=sheer(s,u,top(u),-.045)
        rod(d,p,q,.024,steel)
        rod(d,p,sheer(s,u,.092,-.066),.049,navy)
        rod(d,q,sheer(s,u,top(u)+.021,-.045),.03,linen)
      }
      for(const level of [.49,1]){
        const line=Array.from({length:2*n+1},(_,i)=>{
          const u=mix(a,b,i/(2*n))
          return sheer(s,u,top(u)*level,-.05)
        })
        d.stroke(line,level===1?.026:.015,level===1?0xe4d3b3:steel,7,3*n)
      }
    }
    // The open gate receives a folding swim ladder, no break in the hull.
    for(const z of [-2.02,-1.45]){
      const x=s*1.958
      d.stroke([[s*1.722,1.89,z],[s*1.912,1.842,z],[x,1.266,z],[x,.56,z]],.033,dove,7,10)
      rod(d,[s*1.629,.606,z],[x,.606,z],.045,slate)
    }
    for(let j=0;j<4;j++){
      const y=.603+.277*j
      box(d,1.967*s,y,-1.739,.119,.056,.594,steel)
      box(d,1.981*s,y+.028,-1.739,.127,.015,.465,rubber)
    }
    for(const u of [.076,.158,.235,.457,.625,.765,.845,.909]){
      const a=sheer(s,u,.065,-.15)
      box(d,a.x,a.y-.031,a.z,.099,.052,.225,steel)
      for(const k of [-1,1])rod(d,V(a.x,a.y,a.z+.052*k),V(a.x,a.y+.078,a.z+.095*k),.022,slate)
      rod(d,V(a.x,a.y+.077,a.z-.153),V(a.x,a.y+.077,a.z+.153),.026,dove)
    }
    for(const u of [.135,.274,.459,.559,.654]){
      // Scuppers with a bright lower lip, following the varying chine.
      const p=shell(s,u,.61,.012)
      box(d,p.x,p.y,p.z,.027,.075,.265,navy)
      box(d,p.x,p.y-.047,p.z,.034,.015,.264,dove)
    }
    for(const u of [.119,.255,.48,.773]){
      const p=shell(s,u,.902,.161)
      p.y+=.067*sin(42*u)
      const rope=sheer(s,u,.735,-.061)
      const x=s*(station(u).beam+.176)
      d.stroke([rope,sheer(s,u,.226,.055),[x,p.y+.255,p.z]],.015,creamCord,5,5)
      d.stroke([[x,p.y+.278,p.z],[x,p.y+.133,p.z],[x,p.y-.26,p.z],[x,p.y-.43,p.z]],
        [.039,.126,.131,.047],(v,t)=>t<.12||t>.82?navy:0xded4ba,11,11)
      for(let i=0;i<3;i++)d.ring([x,p.y+.074-.04*i,p.z],[0,1,0],.128,.007,dove,12,4)
    }
    buoy(d,s,2.039,-3.62)
    buoy(d,s,2.123,.917)
  }
  // Recessed anchor rollers and a bronze bow eye.
  for(const s of [-1,1]){
    const normal=V(.78*s,0,.63).normalize(),center=shell(s,.938,.603,.036)
    rod(d,center.clone().addScaledVector(normal,-.133),center,.171,slate,16)
    d.ring(center,normal,.153,.032,steel,18,6)
    rod(d,center,center.clone().addScaledVector(normal,.012),.122,black,16)
  }
  rod(d,[0,1.202,5.637],[0,1.207,5.868],.053,steel)
  d.ring([0,1.207,5.911],[1,0,0],.081,.022,creamCord,14,6)
}

// The starboard end of the after locker is a seat. The soles rest on
// the rubber mat, with a clear aisle between the boots and tow spool.
export const aftSeat={x:.943,y:1.811,z:-4.12}
function rescueDeck(d:Draw){
  // The aft tub carries a ready float, a tow spool and a canister raft.
  box(d,0,1.395,-4.987,3.037,.356,1.035,slate)
  box(d,0,1.608,-4.95,3.056,.108,1.04,dove)
  d.stroke([[-1.062,1.977,-4.843],[-.902,1.977,-4.843],[.902,1.977,-4.843],[1.062,1.977,-4.843]],
    [.19,.335,.335,.19],linen,24,15)
  for(const x of [-.706,0,.706]){
    d.ring([x,1.977,-4.843],[1,0,0],.339,.025,slate,24,6)
    box(d,x,1.639,-4.843,.116,.076,.892,rubber)
  }
  const {x,y,z}=aftSeat
  box(d,x,1.505,z,.791,.402,.543,ivory)
  box(d,x,1.682,z,.808,.054,.556,slate)
  box(d,x,y-.056,z,.818,.112,.562,navy,.32)
  box(d,x,y-.047,z,.821,.012,.567,steel)
  box(d,x,1.324,z+.523,.745,.054,.479,rubber)
  for(let i=0;i<11;i++)d.sheet(1,1,(u,v)=>[x+.718*(u-.5),1.352,z+.323+i*.04-.019*v],slate)
  // The first mate can pull the pin without reaching under the cushion.
  box(d,x,1.587,z+.278,.191,.081,.017,slate)
  rod(d,[x-.053,1.581,z+.298],[x+.053,1.581,z+.298],.016,dove,6)
  for(const x of [-.337,.337])rod(d,[x,1.33,-3.58],[x,1.927,-3.58],.057,slate)
  rod(d,[-.376,1.708,-3.58],[.376,1.708,-3.58],.143,steel)
  for(let i=0;i<14;i++)d.ring([.267-.041*i,1.708,-3.58],[1,0,0],.235,.022,i%2?orange:marigold,15,5)
  for(const s of [-1,1]){
    rod(d,[.28*s,1.708,-3.58],[.311*s,1.708,-3.58],.315,navy,22)
    // Paired outboards in deep charcoal with a thin orange cowl line.
    const x=s*.646
    box(d,x,.493,-5.772,.496,1.011,.367,ink)
    box(d,x,1.138,-5.857,.733,.695,.751,slate,.44)
    box(d,x,1.361,-5.827,.752,.117,.818,orange,.4)
    box(d,x,1.437,-5.862,.716,.082,.786,rubber,.36)
  }
  box(d,0,1.587,3.419,1.397,.226,1.576,linen,.22)
  box(d,0,1.734,3.391,1.311,.083,1.445,slate,.2)
  box(d,0,1.797,3.392,1.176,.059,1.336,dove)
  for(const s of [-1,1]){
    rod(d,[.209*s,1.576,4.75],[.209*s,1.846,4.75],.112,navy)
    rod(d,[.209*s,1.83,4.75],[.209*s,1.89,4.75],.15,steel)
    for(let i=0;i<5;i++)d.ring([.209*s,1.777-i*.03,4.75],[0,1,0],.122,.017,creamCord,16,5)
  }
}

function signalDeck(d:Draw,lamps:Draw){
  // A compact A-frame, swept aft to clear the rotating search scanner.
  for(const s of [-1,1]){
    const x=s*.855
    box(d,x,3.711,-.986,.273,.134,1.195,slate)
    for(const z of [-1.41,-.571]){
      rod(d,[x,3.735,z],[s*.364,4.756,-1.459],.057,linen,9)
      rod(d,[x,3.735,z],[s*.79,3.871,mix(z,-1.459,.134)],.071,steel,9)
    }
    // Tensioned stays and two unequal whip aerials.
    rod(d,[s*.968,3.666,-2.72],[s*.374,4.782,-1.482],.009,ink,5)
    rod(d,[s*.968,3.666,1.483],[s*.371,4.717,-1.422],.009,slate,5)
    rod(d,[s*1.011,3.532,-1.766],[s*1.011,3.968,-1.766],.041,navy)
    d.stroke([[s*1.011,3.966,-1.766],[s*1.019,4.515,-1.813],[s*1.054,5.892+.277*s,-1.945]],
      [.023,.014,.009],ink,6,3)
    // Guarded port and starboard running lights.
    box(d,s*1.17,3.686,1.851,.251,.082,.465,slate)
    box(d,s*1.081,3.779,1.851,.055,.189,.419,linen)
    rod(lamps,[s*1.19,3.729,1.907],[s*1.19,3.844,1.907],.069,s<0?0xff5435:0x79ffca,10)
    box(d,s*1.15,3.854,1.888,.231,.043,.284,navy)
    // Fore-facing floodlights and their protective cowls, tucked under the roof.
    box(d,s*.968,3.425,2.552,.452,.135,.248,slate)
    box(lamps,s*.968,3.421,2.683,.36,.071,.017,0xffdb85)
  }
  box(d,0,4.773,-1.469,1.624,.094,.356,steel)
  box(d,0,4.832,-1.462,1.566,.034,.325,linen)
  rod(d,[0,4.83,-1.463],[0,6.041,-1.606],.031,dove)
  rod(d,[-.658,5.468,-1.542],[.442,5.468,-1.542],.026,ink)
  rod(lamps,[0,6.012,-1.605],[0,6.116,-1.61],.048,creamCord)
  rod(d,[0,6.103,-1.609],[0,6.129,-1.609],.059,slate)
  for(const x of [-.684,.684]){
    rod(d,[x,4.781,-1.48],[x,4.897,-1.48],.078,slate,10)
    rod(lamps,[x,4.872,-1.48],[x,4.993,-1.48],.071,0xffad40,10)
  }
  // Sea radar pedestal, direction finder and foghorn.
  box(d,0,3.757,.367,1.56,.221,1.309,linen,.23)
  box(d,0,3.836,.366,1.567,.027,1.32,slate)
  rod(d,[0,3.813,.306],[0,4.182,.306],.322,ivory,22)
  d.ring([0,4.017,.306],[0,1,0],.323,.025,slate,20,6)
  rod(d,[0,4.16,.306],[0,4.281,.306],.126,rubber)
  rod(d,[-.629,3.841,.948],[-.629,4.04,.948],.042,steel)
  d.stroke([[-.629,3.997,.86],[-.629,3.997,1.201],[-.629,3.997,1.354]],[.053,.066,.129],linen,13,7)
  rod(d,[-.629,3.997,1.354],[-.629,3.997,1.361],.116,ink,13)
  // Fluted signal lamp at the leading edge of the wheelhouse.
  box(d,0,3.704,2.316,.553,.114,.471,slate)
  rod(d,[0,3.749,2.316],[0,3.832,2.316],.188,ink,20)
  rod(d,[0,3.825,2.316],[0,4.029,2.316],.159,orange,20)
  rod(d,[0,4.029,2.316],[0,4.059,2.316],.158,ochre,20)
}

function signals(root:T.Group){
  const scanner=new Draw(),beacon=new Draw()
  box(scanner,0,0,0,1.585,.139,.215,ivory,.27)
  box(scanner,0,-.016,0,1.596,.052,.22,orange)
  const bar=scanner.build(root,'paint')
  bar.position.set(0,4.319,.306)
  bar.name='Radar sweep'
  rod(beacon,[0,3.861,2.316],[0,4.009,2.316],.163,0xffbb42,24)
  const flash=new T.MeshBasicMaterial({vertexColors:true})
  const lamp=beacon.build(root,flash,false,false)
  lamp.name='Forward amber beacon'
  const pulse={value:0}
  const flare=new T.Mesh(new T.PlaneGeometry(1.64,1.12),new T.ShaderMaterial({
    uniforms:{pulse},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 p;
      void main(){
        vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
        centre.xyz+=vec3(position.xy,.2);
        p=uv*2.-1.;
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float pulse;
      void main(){
        float light=exp(-8.*dot(p,p))*.32+exp(-430.*p.y*p.y-5.*p.x*p.x)*.24;
        gl_FragColor=vec4(1.,.5,.092,pulse*light);
        #include <colorspace_fragment>
      }`
  }))
  flare.name='Beacon halo'
  flare.position.set(0,3.934,2.316)
  root.add(flare)
  const pennant=new Draw()
  pennant.sheet(19,5,(u,v)=>[0,5.86+(.28-.21*u)*(v-.5),-1.589-u*1.149],
    (u,v)=>u>.17&&u<.34?ivory:u>.83?marigold:orange)
  const flag=pennant.build(root,'paint')
  flag.name='Rescue pennant'
  const pos=flag.geometry.attributes.position as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  return (t:number,speed:number)=>{
    bar.rotation.y=t*1.52+1.65
    pulse.value=max(0,cos(TAU*t*.72))**8
    flash.color.setScalar(.89+2.02*pulse.value)
    for(let i=0;i<pos.count;i++){
      const u=(i%20)/19,v=Math.floor(i/20)/5
      const gust=sin(7.4*u+.7*v-4.1*t)
      pos.setX(i,u*(.261+.146*gust))
      pos.setY(i,5.86+(.28-.21*u)*(v-.5)+u*(.051*gust-.182+.143*speed))
    }
    pos.needsUpdate=true
    flag.geometry.computeVertexNormals()
  }
}

// Two pressure waves hugging the chine, a divergent pair, central prop
// wash and a scattering of spray all share one transparent batch. Project
// onto the same Earth swell as the ocean, independent of hull roll.
function whiteWater(root:T.Group){
  const data:number[]=[],uv:number[]=[],indices:number[]=[]
  function patch(n:number,m:number,shape:(u:number,v:number)=>Point){
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m,p=shape(u,v),k=data.length/3
      data.push(...(p instanceof T.Vector3?p.toArray():p))
      uv.push(u,v)
      if(i*j)indices.push(k-n-2,k-1,k-n-1,k-1,k,k-n-1)
    }
  }
  for(const s of [-1,1]){
    patch(10,60,(u,v)=>{
      const p=shell(s,1-v,.03,-.084)
      return [s*max(.002,s*p.x),s,p.z]
    })
    patch(9,48,(u,v)=>[s*(1.67+v*6.93),s*2,-5.03-16.35*v])
    for(let j=0;j<48;j++)patch(1,1,()=>[s*(.01+j/48),s*4,0])
  }
  patch(14,50,(u,v)=>[0,3,-5.69-16.8*v])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  const clock={value:0},drive={value:0},foam={value:0}
  const m=new T.ShaderMaterial({
    uniforms:{clock,drive,foam},transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      varying vec4 wash;
      uniform float clock, drive, foam;
      void main(){
        float side=sign(position.y),mode=abs(position.y);
        float t=uv.y,u=uv.x,high=0.,strength=0.;
        vec3 p=vec3(position.x,0.,position.z);
        if(mode<1.5){
          float crest=exp(-pow(abs(t-.125)*6.8,2.));
          float edge=sin(3.14159*clamp(u*1.4,0.,1.));
          float curl=sin(28.*t+.8*side-5.*clock)+.63*sin(61.*t-7.4*clock);
          float nearBow=smoothstep(0.,.082,t);
          p.x+=side*(u*(.49+drive*(.98+.58*t))-.055);
          p.z+=(.31+.18*drive)*u*crest;
          high=(.059+drive*(.105+.31*crest))*(.89+.21*curl)*(.18+.82*edge)
            *(1.-.72*t)*nearBow;
          strength=(.62+.37*drive)*(.7+.3*nearBow);
        }else if(mode<2.5){
          p.x+=side*(u-.5)*(.91+t*2.81);
          high=foam*(.145+.148*sin(3.14159*u))*(1.-t);
          strength=foam*(1.-smoothstep(.06,.97,t));
        }else if(mode<3.5){
          p.x+=(u-.5)*(3.17+t*3.6);
          high=.09*foam*(1.-t);
          strength=foam*(1.-smoothstep(.24,.98,t));
        }else{
          float seed=abs(position.x);
          float age=fract(seed*17.65+clock*1.51+side*.25);
          float r=.011+.058*fract(seed*73.391);
          p.x=side*(.61+.71*seed+age*(.52+1.19*drive))+(u-.5)*r;
          p.z=4.74-seed*1.76-age*1.51;
          high=drive*(.19+.51*fract(seed*37.)+.31*age)*sin(3.14159*age)+(t-.5)*r*1.68;
          strength=drive*sin(3.14159*age);
        }
        vec4 world=modelMatrix*vec4(p,1.);
        vec2 q=world.xz;
        world.y=.043+high+.023*sin(1.75*q.x+.87*q.y-clock*1.53)
          +.026*sin(-.44*q.x+2.28*q.y+clock*1.83)
          +.012*sin(.61*q.x+4.34*q.y-clock*2.69);
        wash=vec4(u,t,mode,strength);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec4 wash;
      uniform float clock, drive;
      void main(){
        float x=wash.x,t=wash.y,k=wash.z;
        float flow=t*(k<1.5?32.:23.)-clock*(1.62+2.86*drive);
        float ripple=sin(6.*x+flow)+.6*sin(13.*x+2.63*flow)+.32*sin(22.*x-5.63*flow);
        float q=x+.048*ripple;
        float border=smoothstep(0.,.105,x)*(1.-smoothstep(.58,1.,x));
        float crest=(1.-smoothstep(.02,.26,abs(q-.34)))*(.56+.35*ripple);
        float edge=smoothstep(.27,.81,sin(34.*q+flow)+ripple*.41);
        float lather=smoothstep(.09,.48,crest+.24*edge);
        if(k>2.5)lather=smoothstep(-.34,1.3,ripple+edge);
        float opacity=wash.w*border*(.39+.69*lather);
        if(k>3.5){lather=1.;opacity=wash.w*(1.-smoothstep(.22,.47,length(wash.xy-.5)));}
        vec3 colour=mix(vec3(.116,.39,.398),vec3(1.,.874,.703),lather);
        gl_FragColor=vec4(colour,opacity);
        #include <colorspace_fragment>
      }`
  })
  m.forceSinglePass=true
  const mesh=new T.Mesh(g,m)
  mesh.frustumCulled=false
  mesh.name='Bow lift and trailing foam'
  root.add(mesh)
  let last=-Infinity
  return (t:number,dt:number,speed:number)=>{
    const push=clamp(speed/7.4)
    if(t<last||t-last>.45||dt<=0)foam.value=push
    else if(t!==last)foam.value=mix(foam.value,push,1-Math.exp(-dt*1.6))
    drive.value=push
    clock.value=last=t
  }
}

// Long pigment washes follow the hull. Filter the dry-brush strokes out
// before they shrink below a pixel on the distant approach.
function enamel(){
  const finish=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  finish.name='Salt-worn enamel'
  finish.customProgramCacheKey=()=> 'cutter-enamel'
  finish.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 boat;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nboat=position;')
    shader.fragmentShader='varying vec3 boat;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 paint=vec2(boat.z+.68*boat.x,boat.y);
        float grain=sin(dot(paint,vec2(6.,41.))+.68*sin(12.*paint.x-2.*paint.y));
        float wash=sin(1.6*paint.x+.47*sin(9.*paint.y));
        float dry=1.-smoothstep(.024,.093,length(fwidth(paint)));
        float brush=smoothstep(.4,.7,sin(9.*paint.x+87.*paint.y+grain));
        diffuseColor.rgb*=1.+.038*wash+dry*(.024*grain+.049*brush);
        diffuseColor.rgb*=.84+.16*smoothstep(.05,.64,paint.y+.025*grain);
        // The aft deck is seen at arm's length during the pickup. Bake
        // the contact wash and the canister's curved reflective band in
        // boat coordinates so neither swims as the hull pitches.
        if(boat.z < -3.05 && boat.y > 1.18){
          vec2 seat=boat.xz-vec2(.943,-4.12);
          float foot=length(max(abs(seat)-vec2(.384,.277),0.));
          float winch=length(max(abs(boat.xz-vec2(0.,-3.58))-vec2(.36,.142),0.));
          float low=1.-smoothstep(1.349,1.398,boat.y);
          float occlusion=low*(1.-smoothstep(.0,.19,min(foot,winch)));
          float pad=length(seat*vec2(2.9,4.4));
          occlusion+=.76*(1.-smoothstep(.42,1.12,pad))*(1.-smoothstep(.03,.07,abs(boat.y-1.811)));
          diffuseColor.rgb*=mix(vec3(1.),vec3(.41,.52,.64),occlusion);
          if(boat.z < -4.465 && boat.y > 1.7 && abs(boat.x)<.696){
            float level=boat.y-1.977;
            float tape=1.-smoothstep(.024,.028,abs(level+.035));
            float buckle=1.-smoothstep(.029,.035,abs(boat.x));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.153,.041),tape*(1.-buckle)*dry);
          }
        }
      `)
  }
  return finish
}

/** Earth cutter in metres. The water is y=0, stem +Z, starboard +X.
 * Travel and swell belong to the shot so framing is reproducible on seek. */
export function rescueCutter(){
  const root=new T.Group(),d=new Draw(),glass=new Draw(),lights=new Draw()
  root.name='Coastal rescue · sunrise'
  hull(d)
  const head=cabin(d,glass)
  handrails(d)
  rescueDeck(d)
  signalDeck(d,lights)
  const sweep=signals(root)
  const foam=whiteWater(root)
  const boat=d.build(root,enamel())
  boat.name='Rescue hull and wheelhouse'
  const look=lookout(boat.geometry,head)
  const panes=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.59,depthWrite:false})
  panes.forceSinglePass=true
  glass.build(root,panes,false,false).name='Wheelhouse glazing'
  lights.build(root,'sun',false,false).name='Navigation lights'
  return {root,tick:(t:number,dt:number,speed:number,still:boolean)=>{
    const clock=still?16:t
    look(clock)
    sweep(clock,still?0:clamp(speed/7.4))
    foam(clock,still?0:dt,still?0:speed)
  }}
}
