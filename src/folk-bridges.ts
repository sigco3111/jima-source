import type {Group} from 'three'
import {at,Draw,tint,V} from './shape.ts'
import {copper,gold,ivory} from './luma-draw.ts'
import {villagePaint} from './village-paint.ts'
import {bookSteps,spans} from './folk-spans.ts'
import {flight,folkAxes,groundHomes} from './folk-plan.ts'
import {bellSill} from './heights-ground.ts'
import {distanceFade} from './visibility.ts'
import {TAU} from './math.ts'

const heart=0x63382c,cedar=0xb66c43,elm=0xd8955e,sea=0x25655d,oak=0x80442c
const {sin,cos,ceil,PI}=Math

// Cast as a single turning, the enamel seed and its two brass tenons
// share a centreline. The ends disappear into the foot and hand rails.
const spindle=[
  [.19,.036,copper],[.253,.018,gold],[.398,.014,copper],[.447,.049,gold],
  [.459,.054,0x175776],[.527,.078,0x39aca9],[.598,.054,0x95efe1],
  [.609,.047,gold],[.659,.014,copper],[.823,.018,gold],[.875,.036,copper]
]

// Upper paths are built sill to sill. Each board is cut to the fan of
// the two landings, so even a skew span has a square end at each wall.
export function folkBridges(parent:Group){
  const root=at(parent),d=new Draw(),t=new Draw()
  root.name='Sunfold • the high walks'
  for(const [i,s] of spans.entries()){
    const p=(u:number,x:number,y=0)=>{
      const v=s.point(u,x)
      return V(v.x,v.y+y,v.z)
    }
    const n=ceil(s.length/.237),bays=ceil(s.length/1.36)
    if(s.a===bookSteps){
      // A single rebated oak sill catches the cut ends of the steps.
      // Bronze shoes and pegs pick up the brass of the two end posts.
      const {x,y,z}=s.a,{half,back,tie,eye}=bellSill
      const edge=x+back-.15
      d.beam([edge,y-.081,z-half-.078],[edge,y-.081,z+half+.078],.3,.228,oak)
      t.beam([x+.108,y+.031,z-half],[x+.108,y+.031,z+half],.024,.012,gold)
      for(const sign of [-1,1]){
        const foot=z+sign*half
        // Stand the rope clear of the first spindle on the oblique side.
        t.stroke([[x,y+tie,foot],[x,y+tie,foot+sign*eye]],.057,copper,8,1)
        t.stroke([[x,y+tie,foot+sign*(eye-.022)],[x,y+tie,foot+sign*(eye+.01)]],.069,gold,8,1)
        t.beam([x,y+.025,foot],[x,y+.114,foot],.196,.196,copper)
        t.beam([x,y+.11,foot],[x,y+.133,foot],.171,.171,gold)
        for(const inset of [.175,.525]){
          const stud=z+sign*(half-inset)
          t.stroke([[x-.02,y+.027,stud],[x-.02,y+.042,stud]],.023,gold,8,1)
        }
      }
    }
    for(let j=0;j<n;j++){
      const color=tint(cedar,.88+.14*sin(j*2.3+i)+.07*cos(j*4.15))
      // From the lane below, follow the grain of each board above.
      // Keep the underside closed so the sky never shows at the joints.
      d.sheet(1,3,(u,v)=>p((j+v)/n,u*2-1,-.108),
        (_,v)=>tint(color,v===0||v===1?.255:.55),
        (u,v)=>[u*.79+.28*j,.31*i+.242*v],true)
      d.sheet(4,1,(u,v)=>p((j+.01+.98*v)/n,u*2-1),
        u=>tint(color,u===0||u===1?.68:1.065),
        (u,v)=>[u*.79+.28*j,.31*i+.242*v])
    }
    for(const side of [-1,1]){
      const q=(u:number,h:number,x=1)=>p(u,side*x,h)
      d.beam(q(0,-.142,.926),q(1,-.142,.926),.209,.25,heart)
      d.beam(q(0,-.076,1.04),q(1,-.076,1.04),.088,.136,sea)
      d.beam(q(0,.169),q(1,.169),.074,.107,sea)
      d.beam(q(0,.909),q(1,.909),.084,.133,oak)
      d.beam(q(0,.995),q(1,.995),.128,.066,elm)
      for(let j=0;j<=bays;j++){
        const u=j/bays
        d.beam(q(u,-.219),q(u,1.053),.129,.129,sea)
        t.beam(q(u,.759),q(u,.821),.15,.15,copper)
        t.beam(q(u,1.051),q(u,1.097),.174,.174,gold)
        if(j===bays)continue
        const middle=(j+.5)/bays
        for(const sign of [-1,1]){
          // The paired arcs echo the seed windows in the house above.
          const rail=Array.from({length:9},(_,k)=>q(middle+sign*sin(PI*k/8)*.149/bays,.528+.337*cos(k*PI/8)))
          t.stroke(rail,.024,sea,4,8,1,false)
          const v=middle+sign*.296/bays
          d.beam(q(v,.198),q(v,.876),.043,.057,oak)
        }
        const last=spindle.length-1
        t.sheet(6,last,(u,v)=>{
          const [h,r]=spindle[Math.round(v*last)]
          return q(middle,h).add(V(r*cos(TAU*u),0,-r*sin(TAU*u)))
        },(_,v)=>spindle[Math.round(v*last)][2])
        if(i===0&&j%2===(side<0?0:1)){
          // Pockets of lemon thyme over the orchard side. Keep the inner
          // face clear so hands and silhouettes read against the sea.
          const start=(j+.11)/bays,end=(j+.89)/bays
          d.beam(q(start,.64,1.135),q(end,.64,1.135),.255,.208,oak)
          t.beam(q(start,.741,1.135),q(end,.741,1.135),.275,.041,copper)
          for(let k=0;k<15;k++){
            const o=q(start+(end-start)*(k+.5)/15,.74,1.159+.062*cos(k*2.17))
            const a=k*2.4,h=.115+.088*sin(k*3.31)
            const flower=o.clone().add(V(.126*cos(a),h+.045,.122*sin(a)))
            t.stroke([o,flower],.009,sea,3,1)
            for(const hand of [-1,1])t.sheet(2,3,(u,v)=>{
              const w=(u-.5)*.093*sin(PI*v),b=a+hand*1.26
              return o.clone().add(V(.153*v*cos(b)+w*sin(b),.154*sin(2.6*v)+w*.47,.153*v*sin(b)-w*cos(b)))
            },(u,v)=>tint(k%2?0x749130:0x9eae35,.48+v*.54+.24*u))
            if(k%3)t.sheet(15,2,(u,v)=>{
              const r=(.055+.013*sin(TAU*5*u))*v
              return flower.clone().add(V(r*cos(TAU*u),r*sin(TAU*u),-.037*v))
            },(u,v)=>v===0?gold:k%2?ivory:0xfb7652)
          }
        }
      }
      // The last baluster is inset from the gallery post. Haunch the
      // knee out to that post, even where two spans share a corner.
      for(const end of [0,1]){
        const u=end+(end?-1:1)*Math.min(.4,1.23/s.length)
        const g=end?s.b:s.a,heel=q(end,-.74,.922)
        if(g.site>=0){
          const h=groundHomes[g.site],frame=folkAxes[g.site]
          const [x,z]=frame.local(heel.x,heel.z)
          const outer=h.half-.11,front=h.edge-.085
          const seat=(u:number,v:number,drop=.74)=>{
            const [X,Z]=frame.global(u,v)
            heel.set(X,g.y-drop,Z)
          }
          if(g.face==='street'&&z>0){
            const post=g.site>=4?1.15:Math.abs(x)>flight.landing?outer:flight.half
            seat(Math.sign(x)*post,front)
          }else if(g.site<4){
            if(z>flight.back)seat(g.sign*outer,front)
            else seat(g.sign*h.half,h.front-.064,.47)
          }else{
            // At a cottage wall, hang the bearing from the timber
            // girt, keeping the knee clear of the window below.
            const out=g.face==='side'?V(g.sign*g.dz,0,-g.sign*g.dx):V(g.dz,0,-g.dx)
            heel.addScaledVector(out,.144)
            heel.y=g.y-.45
            d.beam(heel.clone().add(V(0,-.115,0)),heel.clone().add(V(0,.343,0)),.212,.201,heart,out)
          }
        }
        d.beam(heel,q(u,-.168,.922),.135,.175,oak)
      }
    }
  }
  const boards=d.build(root,'wood')
  const trim=t.build(root,'paint',false)
  villagePaint(root)
  const detail=distanceFade(trim,45,58)
  const deck=distanceFade(boards,0,1)
  return (x:number,z:number,exposure:number)=>{
    deck(0,exposure)
    detail(Math.hypot(x-46,z+35),exposure)
  }
}
