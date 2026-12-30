import {Draw,V,col,tint,type Hue} from './shape.ts'
import type {Vector3} from 'three'
import {joist,roofPoint} from './harbor-roof.ts'
import {balconyDoor,balconyHead,upperHead,upperLevel,upperSill,upperWindows,rearLoft,rearLoftX,rearLoftHalf} from './home-plan.ts'
import {houses} from './home-palette.ts'
import {mix,smooth} from './math.ts'

type Bays={wood:Draw,paint:Draw,windows:Draw,shutters:Draw}
type Plane=(x:number,y:number,d?:number)=>Vector3
const {cos,PI,sin}=Math
const oak=0x51382b,cedar=0x92643e
const front=V(0,0,1),up=V(0,1,0)
const frames=[0x795037,0x394355,0x345549,0x643832]
const panes=[0x95bcb9,0x78a0b4,0x8bbfa9,0xb0b6b3]

// The casing runs all the way through to the lining. The glass is clear
// on both sides and sits inside its rebate. A view through the house
// can therefore cross two sashes and still read the distant valley.
function casing(h:Bays,id:number,p:Plane,n:Vector3,w:number,wall:number,door=false){
  const lo=door?upperLevel:upperSill,hi=door?balconyHead:upperHead
  const trim=frames[id]
  for(const s of [-1,1]){
    const x=s*w
    h.wood.sheet(1,2,(u,v)=>p(x,mix(lo,hi,v),-wall*u),
      (u,v)=>tint(cedar,(.872-.374*u)*(.89+.16*v)),(u,v)=>[v,.147*u],s>0)
    const offset=x+s*(door?.076:.054)
    joist(h.wood,p(offset,lo-.016,.032),p(offset,hi+.122,.032),door?.151:.107,.144,trim,n)
    if(door)joist(h.wood,p(offset-.031*s,lo,.11),p(offset-.031*s,hi,.11),.023,.02,cedar,n)
  }
  for(const y of [lo,hi]){
    if(door&&y===lo)continue
    h.wood.sheet(2,1,(u,v)=>p((u*2-1)*w,y,-wall*v),(_,v)=>tint(y===hi?oak:cedar,1.047-.431*v),undefined,y===hi)
    const top=y===hi,level=top?hi+.074:lo-.067
    joist(h.wood,p(-w-.17,level,.071),p(w+.17,level,.071),top?.144:.129,top?.205:.297,trim,n)
    joist(h.wood,p(-w-.17,level+.039,top?.179:.23),
      p(w+.17,level+.039,top?.179:.23),.028,.026,cedar,n)
  }
  if(door)return
  // Slim rolled bars and a brass catch. Keep a broad view at eye level.
  const count=w>1.58?6:w>1.02?4:id===1?2:3
  const pane=(u:number,v:number,d:number)=>p((2*u-1)*w,mix(lo,hi,v),d)
  h.windows.sheet(count*2,3,(u,v)=>pane(u,v,-.033),
    (u,v)=>tint(panes[id],.551+.31*sin(PI*u*count)**2+.217*v))
  for(let i=1;i<count;i++){
    const u=i/count
    joist(h.wood,pane(u,-.012,-.021),pane(u,1.012,-.021),i*2===count?.056:.036,.073,trim,n)
  }
  for(const v of id===3?[.34,.736]:[.737]){
    joist(h.wood,pane(-.009,v,-.019),pane(1.009,v,-.019),.047,.094,trim,n)
  }
  if(id===2){
    // A fanlight cut from the arc of Rin's barrel vault.
    for(let j=0;j<8;j++){
      const p1=(i:number)=>pane(i/8,.76+.218*sin(i*PI/8),.036)
      joist(h.paint,p1(j),p1(j+1),.029,.027,0xa07648,n)
    }
  }
  if(id===1)for(const s of [-1,1]){
    joist(h.wood,p(w*s,hi+.052,.176),p((w+.212)*s,hi-.32,.044),.074,.087,oak,n)
  }
  if(id===0||id===3){
    for(const s of [-1,1])joist(h.wood,p(w*s*.796,lo-.219,.024),p(w*s*.796,lo-.092,.157),.074,.084,oak,n)
  }
}

// The street front, both stair walls and the rear landing are cut from
// the same survey as the interior. Build wall returns around each hole
// rather than placing a painted pane on top of a solid wall.
export function upperWalls(h:Bays,id:number,plaster:Hue){
  const widths=upperWindows[id]
  // From the lane the most visible part of the upstairs is the ceiling.
  // Keep the same coffer spacing and sight lines through the house even
  // while its detailed interior, lamps and furnishings are out of range.
  const {wall:lining,rail,oak:rafters}=houses[id]
  const {shutters}=h,ceiling=5.92
  shutters.sheet(1,1,(u,v)=>V(7.2*u-3.6,upperLevel,8.8*v-4.4),cedar,undefined,true)
  shutters.sheet(2,2,(u,v)=>V(7.2*u-3.6,ceiling,8.8*v-4.4),tint(lining,.87))
  for(const z of [-3.978,-2.65,-1.326,0,1.335,2.664,3.986]){
    joist(shutters,V(-3.58,ceiling-.029,z),V(3.58,ceiling-.029,z),.081,.066,rafters)
  }
  for(const x of [-2.448,-1.224,1.224,2.448]){
    joist(shutters,V(x,ceiling-.053,-4.39),V(x,ceiling-.053,4.39),.124,.099,rail)
  }
  const light=(i:number)=>V(.43*cos(i*PI/6),ceiling-.123,1.335+.43*sin(i*PI/6))
  for(let i=0;i<12;i+=2)shutters.sheet(1,1,(u,v)=>u||v?light(i+1+v-u):V(0,ceiling-.204,1.335),0xffdd90)
  function wall(origin:Vector3,n:Vector3,l:number,r:number,depth:number,centres:number[],half:number,street=false){
    const t=V().crossVectors(up,n)
    const p:Plane=(x,y,d=0)=>origin.clone().addScaledVector(t,x).addScaledVector(n,d).setY(y)
    const roof=(x:number)=>{
      const q=p(x,0)
      return roofPoint(id,q.x,q.z).y+.014
    }
    function fill(a:number,b:number,low:number,top?:number){
      const cuts=Math.max(1,Math.ceil((b-a)/.402))
      const inside=n.x===0?3.6:4.4
      const x0=Math.max(-inside,a),x1=Math.min(inside,b)
      shutters.sheet(1,1,(u,v)=>p(mix(x0,x1,u),mix(low,top??ceiling,v),-depth),
        top===upperSill?rail:tint(lining,.86),undefined,true)
      h.paint.sheet(cuts,4,(u,v)=>{
        const x=mix(a,b,u)
        return p(x,mix(low,top??roof(x),v))
      },(u,v,q)=>{
        const x=mix(a,b,u)
        const shade=smooth(1.046,.149,roof(x)-q.y)
        const age=smooth(.407,.018,q.y-upperLevel)
        const joint=.105*smooth(.142,0,Math.min(x-a,b-x))
        const wash=.933+.064*cos(4*x+2.84*q.y)+.052*sin(9*x-2.16*q.y)
        return col(plaster).lerp(col(0x829498),.619*shade+.319*age+joint)
          .multiplyScalar(wash*(1-.41*shade-.18*age))
      })
    }
    const back=n.z<0&&rearLoft(id)
    let start=l
    for(const c of centres){
      const landing=back&&c===-rearLoftX
      const door=landing||street&&c===0,w=landing?rearLoftHalf:door?balconyDoor:half
      const a=c-w,b=c+w
      fill(start,a,upperLevel)
      if(!door)fill(a,b,upperLevel,upperSill)
      fill(a,b,door?balconyHead:upperHead)
      casing(h,id,(x,y,d)=>p(c+x,y,d),n,w,depth,door)
      for(const y of door?[balconyHead]:[upperSill,upperHead]){
        const height=y===upperSill?y-.046:y+.046
        shutters.sheet(1,1,(u,v)=>p(mix(a-.1,b+.1,u),height+.09*(v-.5),-depth-.036),rail,undefined,true)
      }
      start=b
    }
    fill(start,r,upperLevel)
    const ends=street?[[l,-balconyDoor],[balconyDoor,r]]:back?
      [[l,-rearLoftX-rearLoftHalf],[-rearLoftX+rearLoftHalf,r]]:[[l,r]]
    for(const [a,b] of ends){
      joist(h.wood,p(a+.058,upperLevel+.063,.062),p(b-.058,upperLevel+.063,.062),.144,.187,oak,n)
    }
    // A return at either end ties the band over the side sash to the
    // corner posts, leaving the centre of each pane completely open.
    for(const s of [-1,1]){
      const x=s<0?l:r
      if(back&&s>0)continue
      const cut=centres.length===1||back?half:Math.max(...centres)+half
      joist(h.wood,p(x,5.08,.061),p(s*(cut+.061),5.753,.061),.106,.093,oak,n)
    }
  }
  wall(V(0,0,4.51),front,-3.9,3.9,.11,[-2.39,0,2.39],widths.front,true)
  wall(V(0,0,-4.70),V(0,0,-1),-3.9,3.9,.30,rearLoft(id)?[0,-rearLoftX]:[0],widths.rear)
  for(const s of [-1,1])wall(V(s*3.9,0,0),V(s,0,0),
    s<0?-4.7:-4.51,s<0?4.51:4.7,.30,[-2.22,2.22],widths.side)
}
