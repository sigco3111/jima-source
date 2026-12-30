import {Float32BufferAttribute,type Group,type Vector3} from 'three'
import {Draw,V,col,tint} from './shape.ts'
import {mix,smooth} from './math.ts'
import {joist} from './harbor-roof.ts'
import {deckLevel} from './thresholds.ts'
import {rearLoftX as x,rearLoftHalf as half,rearLoftWidth,rearLoftSteps,
  rearLoftBack,rearLoftTop,rearLoftGround,upperLevel as y,balconyHead} from './home-plan.ts'

const oak=0x623c2c,amber=0xd89949,bronze=0xe7b659
const opening=[0,0,0,0]
export const rearEntry=(id:number)=>opening[id]??0
export function resetRearEntry(id:number,open:boolean){opening[id]=Number(open)}

/** Four leaves roll into a single narrow pocket between the back window
 * and the landing. Every vertex of a leaf has one rigid displacement.
 * The material and lighting are shared by both faces of the screens. */
function screens(root:Group,id:number,trim:number){
  const b=new Draw(),delta:number[]=[]
  const w=half*.5,lo=y+.006,hi=balconyHead-.008
  for(let i=0;i<4;i++){
    const left=x-half+i*w,z=-4.657+.069*i
    const p=(u:number,v:number,k=0)=>V(left+w*u,mix(lo,hi,v),z+k)
    // Hide the change of fabric under the middle rail. The three inset
    // cross-strips sit flush on both faces of the silk.
    b.sheet(2,3,(u,v)=>p(-.018+1.036*u,[0,.306,.32,1][Math.round(v*3)]),
      (u,v)=>tint(v<.5?trim:id===1?0xefd299:0xebc4a3,.75+.247*Math.sin(Math.PI*u)+.12*v))
    for(const a of [.036,.964])
      joist(b,p(a,0),p(a,1),.029,.039,oak,V(0,0,1))
    for(const a of [.015,.988])joist(b,p(.069,a),p(.931,a),.043,.032,oak)
    for(const s of [-1,1]){
      const k=.014*s
      for(const a of [.284,.32,.859])
        b.sheet(1,1,(u,v)=>p(.069+.862*u,a+.02*(v-.5),k*1.21),a===.284?amber:oak)
      for(const u of [.357,.643])b.sheet(1,1,(a,v)=>p(u+.036*a,.32+.539*v,k),oak)
      b.sheet(1,1,(u,v)=>p(.5+.321*(u-v),.153+.074*(u+v-1),k),bronze)
      b.sheet(1,1,(u,v)=>p(.5+.228*(u-v),.153+.052*(u+v-1),k*1.21),trim)
      if(i===0)b.egg(p(.192,.46,k),[.029,.093,.011],bronze,6,4)
    }
    while(delta.length<b.count*3)delta.push((4-i)*w+.026,0,0)
  }
  const screen=b.build(root,'paint',false)
  screen.name='Rear pocket screen '+id
  screen.geometry.morphTargetsRelative=true
  screen.geometry.morphAttributes.position=[new Float32BufferAttribute(delta,3)]
  screen.updateMorphTargets()
  resetRearEntry(id,false)
  return (dt:number,eye:Vector3)=>{
    // Eye and house position are in Haven's shared frame. Only the two
    // north-facing entrances (both yaw zero) have this landing.
    const dx=Math.abs(eye.x-root.position.x-x),dz=Math.abs(eye.z-root.position.z+4.55)
    const target=smooth(1.64,.876,dx)*smooth(2.63,1.1,dz)*smooth(.025,.91,eye.y-root.position.y-y)
    // Open with the visitor's approach, close gently behind them.
    const value=Math.max(target,opening[id]-Math.max(0,dt)*2.22)
    screen.morphTargetInfluences![0]=opening[id]=value
  }
}

// A watch light for the keeper, a canvas rain cover pieced from spare
// sailcloth at the loft. Each light hangs above the rail, clear of the
// open screen and the walking lane. The head of the cloth stays on its spar.
type Landing={root:Group,wood:Draw,paint:Draw,cloth:Draw,lamp:Draw,halo:(p:Vector3,r:number,hue:number,n:Vector3)=>void}
function landingShelter(h:Landing,id:number){
  const {wood,paint,cloth}=h
  const {sin,cos,PI}=Math
  const watch=id===1
  const height=balconyHead+.072
  const r=rearLoftWidth*.5-.07
  for(const sign of watch?[1]:[-1,1]){
    const p=(z:number,h=0)=>V(x+sign*r,height+h,z)
    joist(wood,p(-4.695),p(-5.58),.096,.117,watch?0x354c7b:oak)
    joist(wood,p(-4.73,-.404),p(-5.2,-.032),.071,.074,oak)
    joist(paint,p(-5.503),p(-5.572),.12,.14,bronze)
    if(watch||sign<0){
      const radius=watch?.166:.122
      const at=(dy:number)=>p(-5.426,-.55+dy)
      const glass=(u:number,v:number,rim=0)=>{
        const a=2*PI*u,w=radius*(.65+.35*sin(PI*v))+rim
        return at(radius*2.48*(v-.5)).add(V(w*cos(a),0,w*sin(a)))
      }
      joist(paint,at(.51),at(radius*1.24),.024,.024,oak)
      h.lamp.sheet(12,4,glass,(_,v)=>col(0xcd6f32).lerp(col(0xffefa6),sin(PI*v)**.64))
      for(let k=0;k<12;k+=2)paint.sheet(1,4,(u,v)=>glass((k+1+.19*(u-.5))/12,v,.005),oak)
      for(const s of [-1,1])joist(paint,at(s*radius*1.18),at(s*radius*1.38),1.4*radius,1.4*radius,bronze)
      paint.ring(at(-radius*1.59),[0,0,1],.255*radius,.009,amber,8,3)
      h.halo(at(0).add(V(0,0,-radius)),radius*2.85,0xff902b,V(0,0,-1))
    }
  }
  if(watch)return
  const point=(u:number,v:number)=>V(x+(u-.5)*2.102,
    height+.087+.168*(1-v)-.067*sin(v*PI)-.034*sin(u*PI),-4.702-.85*v)
  for(const side of [0,1]){
    const a=point(0,side),b=point(1,side)
    joist(wood,a,b,.082,.092,oak)
  }
  for(let i=0;i<7;i++){
    const at=(t:number)=>(i+t)/7
    const hue=[0xb44633,0xffcd7e,0x307675,0x428980,0x307675,0xffcd7e,0xb44633][i]
    cloth.sheet(4,2,(u,v)=>point(at(u),v),
      (u,v)=>tint(hue,.74+.32*v-.104*cos(2*PI*u)),(u,v)=>[at(u),.56*v*(1-v)])
    // A scalloped, double-turned hem curls out from the timber.
    const hem=(u:number,v:number)=>point(at(u),1).add(V(0,.024-(.13+.048*sin(u*PI))*v,-.039-.031*v))
    cloth.sheet(4,1,hem,(u,v)=>tint(hue,.61+.39*v+.087*sin(PI*u)),(u,v)=>[at(u),.15*v])
    cloth.sheet(4,1,(u,v)=>hem(u,.76+.105*v).add(V(0,0,-.004)),0xffe1a6,
      (u,v)=>[at(u),.15*(.76+.105*v)])
  }
}

/** The same four half-going boundaries as the walking solver, including
 * the narrow plank that meets the upper path at grade. */
export function harborEntry(h:Landing,id:number){
  const {root,wood,paint}=h
  const trim=id===1?0x344e6b:0x7e4032
  landingShelter(h,id)
  const r=rearLoftWidth*.5,low=rearLoftGround-deckLevel
  const run=(rearLoftTop-rearLoftBack)/rearLoftSteps,rise=(y-low)/rearLoftSteps
  const railZ=rearLoftTop-.5*run
  const plank=(i:number,z0:number,z1:number,h:number,width:number)=>{
    const z=(z0+z1)*.5
    joist(wood,V(x-width,h-.067,z),V(x+width,h-.067,z),z1-z0-.002,.134,
      [0xa9653c,0xad7545,0xb97c4c,0xb56d41][i%4])
    paint.sheet(1,1,(u,v)=>[x+width*(1.99*u-.995),h+.002,z0+.017+.025*v],0xd69754)
  }
  for(let i=0;i<rearLoftSteps;i++){
    const z=rearLoftBack+run*i
    plank(i,i===0?z:z-run*.5,z+run*.5,low+rise*i,r)
    const face=z+run*.5
    wood.sheet(1,1,(u,v)=>[x+r*(2*u-1),low+rise*(i+v)-.01,face+.006],oak)
  }
  for(let i=0;i<8;i++)plank(i,mix(railZ,-4.696,i/8),mix(railZ,-4.696,(i+1)/8),y,r)
  plank(8,-4.696,-4.4,y,half)
  for(const sign of [-1,1]){
    const a=x+sign*(r-.07)
    const p=(z:number,h:number)=>V(a,h,z)
    joist(wood,p(-4.66,y-.184),p(railZ,y-.184),.142,.203,oak)
    joist(wood,p(railZ,y-.184),p(rearLoftBack,low-.184),.142,.203,oak)
    joist(wood,p(-4.68,y-.896),p(-5.72,y-.21),.131,.13,oak)
    for(const [z,h] of [[-4.93,y],[railZ,y],[rearLoftBack+.077,low]]){
      joist(wood,p(z,h-.246),p(z,h+1.04),.125,.125,trim)
      joist(paint,p(z,h+1.033),p(z,h+1.089),.156,.156,bronze)
    }
    for(const h of [.303,.917]){
      joist(wood,p(-4.704,y+h),p(railZ,y+h),.104,.097,oak)
      joist(wood,p(railZ,y+h),p(rearLoftBack,low+h),.104,.097,oak)
    }
    for(let i=1;i<=4;i++){
      const z=mix(-4.93,railZ,i/5)
      paint.sheet(1,1,(u,v)=>p(z+.051*(u-.5),y+.303+v*.614),trim)
    }
  }
  return screens(root,id,trim)
}
