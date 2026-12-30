import type {Group} from 'three'
import {at,tint,material} from './shape.ts'
import type {World,Update} from './world.ts'
import {skyPhase} from './atmosphere.ts'
import {Marks,box,lantern,panel,place,dye,ivory,gold,plum,copper,cedar,flower} from './luma-draw.ts'
import {lumaHomes,through,type LumaLot} from './luma-plan.ts'
import {fitout} from './luma-fitout.ts'
import {keepsake} from './luma-keepsake.ts'

const {abs,cos,sin,PI}=Math

function lightwell(b:Marks,x:number,width:number,id:number){
  const {mass:d,trim:t}=b,style=id%4,c=id%2?0xffcf8f:0xffe4b8
  const y=style===0?1.994:1.857,h=style===0?1.293:1.481
  if(style===1){
    const r=Math.min(width*.48,.821)
    for(const k of [0,1]){
      const len=r-.072*k,pane=k?b.lamp:d
      pane.sheet(16,1,(u,v)=>[x+len*cos(u*PI),y+(2*v-1)*len*sin(u*PI),.003+k*.009],
        (u,v)=>k?tint(c,.49+.38*v):plum)
    }
    for(const s of [-1,1]){
      panel(t,x+s*r*.33,y,.02,.048,r*1.78,cedar)
      panel(t,x,y+s*r*.299,.021,r*1.86,.045,copper)
    }
    return
  }
  panel(d,x,y,.003,width,h,plum)
  panel(b.lamp,x,y,.009,width-.121,h-.092,c,.44)
  if(style===2){
    for(let j=-2;j<=2;j++)panel(t,x,y+j*h*.165,.021,width,.045,cedar)
    panel(t,x,y,.022,.063,h,copper)
  }else{
    const n=style===0?2:1
    for(let j=-n;j<=n;j++)panel(t,x+width*.7*j/(2*n+1),y,.021,.043,h,cedar)
    panel(t,x,y+.153,.023,width,.051,copper)
  }
  box(t,x,y-h*.5,.034,width+.073,.084,.085,copper)
}

// Only the outer box, threshold and roof live in the street mesh. Even
// the shallowest mill has an exposed ceiling and a well-lit work surface.
function lining(b:Marks,a:LumaLot,id:number){
  const {mass:d,trim:t}=b,[base,,tile,flag]=dye[a.colour],{w}=a
  const bins=Math.ceil(a.d/.43),step=a.d/bins
  const boards=[0xd58649,0xd7aa70,0xe4ad72,0xb56843,0xe6af6b,0xd6925c]
  for(let i=0;i<bins;i++){
    const shade=.79+.14*cos(i*5.73+id)
    box(d,0,-.009,(i+.5)*step-a.d/2,w-.445,.026,step-.008,tint(boards[a.colour],shade))
  }
  const bays=Math.max(1,Math.round((a.d-.74)/2.53)),pitch=(a.d-.74)/bays
  for(let i=0;i<=bays;i++){
    const z=(i-bays*.5)*pitch
    box(d,0,3.276,z,w-.391,.252,.16,plum)
    for(const s of [-1,1]){
      const x=(w/2-.262)*s
      box(d,x,1.647,z,.117,3.291,.14,cedar,.48)
      t.beam([x,2.8,z],[x-.534*s,3.21,z],.079,.084,copper)
    }
  }
  for(const s of [-1,1]){
    box(t,s*(w*.22),3.34,0,.131,.14,a.d-.41,copper)
    place(b,s*(w/2-.24),0,-s*PI/2,()=>{
      // Waxed paper panels above the dye-safe kickboard. High transoms
      // admit the last light above tall shelves at the end of each room.
      for(let i=0;i<bays;i++){
        const x=(i+.5-bays*.5)*pitch,width=pitch-.34
        lightwell(b,x,width,id)
        if(bays>2&&id%4!==1)panel(b.lamp,x,2.874,.01,width-.13,.205,0xffcf83)
      }
      box(d,0,.075,.007,a.d-.46,.15,.08,plum)
    })
  }
  // Instead of painting another door onto the joined back walls, hang
  // a dyed household panel with a copper weight and a stitched border.
  if(!through(a)){
    const z=-a.d*.5+.244,r=Math.min(1.51,w*.16)
    panel(d,0,1.757,z,r*2,2.168,tile,.6)
    for(const s of [-1,1]){
      box(d,0,1.759+s*1.083,z+.019,2*r+.174,.065,.062,copper)
      panel(t,r*s*.881,1.758,z+.013,.042,2.063,base)
    }
    if(a.roof===3){
      // Mill and exchange households keep a spoke-wheel over the till.
      t.ring([0,1.8,z+.073],[0,0,1],.63,.047,flag,24,5)
      for(let i=0;i<8;i++){
        const theta=i*PI/4
        t.beam([0,1.8,z+.062],[.64*cos(theta),1.8+.64*sin(theta),z+.062],.046,.048,gold)
      }
      flower(t,0,1.8,z+.092,.211,ivory)
    }else if(a.name==='Post house'){
      // A winged envelope worked in narrow strips of gilt cloth.
      panel(t,0,1.792,z+.021,1.035,.643,ivory)
      for(const s of [-1,1]){
        t.beam([s*.515,2.1,z+.046],[0,1.719,z+.046],.048,.032,copper)
        for(let i=0;i<3;i++){
          const y=1.592+i*.197
          t.beam([s*.567,y,z+.044],[s*(.716+.098*i),y+.142,z+.044],.081,.032,gold)
        }
      }
      flower(t,0,1.722,z+.072,.149,flag)
    }else if(a.roof===0){
      for(const i of [-1,0,1]){
        const x=i*.435,y=2.173-.361*abs(i)
        t.beam([0,1.018,z+.032],[x,y,z+.032],.031,.028,gold)
        flower(t,x,y,z+.068,.293,i?ivory:flag,5+id%3)
      }
    }else{
      flower(t,0,1.8,z+.024,.691,flag,5+id%4)
      flower(t,0,1.8,z+.172,.427,ivory,5+id%4)
    }
  }
  lantern(b,0,2.929,0,.928,id%2?gold:0xffdfa6)
  if(bays>3)for(const s of [-1,1])lantern(b,0,2.973,s*a.d*.302,.753,0xffc77e)
}

type Built={root:Group,detail:{visible:boolean},tick:Update}
type Premise={a:LumaLot,id:number,room?:Built}

/** Build one approaching workshop at a time. A point restored directly
 * inside takes precedence. Panning or re-entering never re-registers
 * actions, and hidden rooms have no drawing or animation work. */
export function workshops(w:World,city:Group,reduced:()=>boolean,tell:(s:string)=>void,finish:(o:Group)=>void):Update{
  const lots:Premise[]=lumaHomes.map((a,id)=>({a,id}))
  const glow=material('sun'),paint=material('paint')
  function prepare(a:LumaLot,id:number):Built{
    const root=at(city,[a.x,0,a.z],a.face===1?0:PI)
    root.name=a.name
    const b=new Marks()
    lining(b,a,id)
    fitout(b,a,id)
    b.mass.build(root,paint,false)
    const detail=b.trim.build(root,paint,false)
    b.lamp.build(root,glow,false,false)
    const tick=keepsake(w,root,a,id,reduced,tell)
    finish(root)
    return {root,detail,tick}
  }
  return (time,dt,eye)=>{
    let next:Premise|undefined,nearest=25**2
    // Distance to a visible entrance, rather than to its lot centre.
    function distance(a:LumaLot){
      const x=abs(eye.x-a.x),z=(eye.z-a.z)*a.face,v=abs(z)-a.d/2
      if(v<0)return x<a.w/2?0:Infinity
      if(z<0&&!through(a)||x>2.4+6*v)return Infinity
      return x*x+v*v
    }
    for(const p of lots)if(!p.room){
      const r=distance(p.a)
      if(r<nearest){nearest=r;next=p}
    }
    if(next)next.room=prepare(next.a,next.id)
    glow.color.setScalar(.72+.35*skyPhase.value)
    paint.color.setScalar(1+.96*skyPhase.value)
    for(const p of lots){
      const room=p.room
      if(!room)continue
      const r=distance(p.a)
      const visible=r<23**2
      if(visible||room.root.visible)room.tick(time,dt,eye)
      room.root.visible=visible
      room.detail.visible=r<14**2
    }
  }
}
