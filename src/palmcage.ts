import * as T from 'three'
import type {Cage,Weight} from './form.ts'
import type {Fit,Joint,Tailor,Influence} from './people.ts'
import {TAU,mix,smooth,clamp} from './math.ts'
import {V} from './shape.ts'
import {fingerCurl,replyArc,replyHand,replySpread,replyCup,thumbCounterpose} from './hand-motion.ts'

const {cos,sin,abs,max,PI}=Math
type XYZ=[number,number,number]
type Digit={name:string,root:XYZ,span:XYZ,radius:number}
// Millimetres from the wrist. X points out of the back of the right hand.
// The stagger across the knuckles lets the little finger fold into the heel.
const hand:Digit[]=[
  {name:'Index', root:[1.3,-78.5,27.45],span:[37,22.6,18.6],radius:8.48},
  {name:'Middle',root:[1.8,-81.8,9.36],span:[40.3,24.7,19.5],radius:8.83},
  {name:'Ring',  root:[.82,-78.6,-8.87],span:[38,23.2,18.25],radius:8.24},
  {name:'Little',root:[-1.45,-69.8,-25.68],span:[30.7,18.6,16.4],radius:7.48},
  {name:'Thumb', root:[-7.18,-34.6,32.9],span:[30.6,24.4,19.7],radius:10.35},
]
// Offsets beside an open hand and joint response at rest, from index
// through little finger. Keep the tables outside the per-frame solver.
const supportArc=[0,0,.0184,.054]
const fanAngles=[-.204,-.058,.068,.205]
const drift=[-.012,-.007,-.025,-.065],splay=[-.035,.027,-.039,.019]
const relaxed=[[.587,.863,.933,.779],[.619,.888,.932,.793],[.574,.496,.514,.536]]
// Root, middle and distal arcs of the hanging fingers.
const restCurve=[[.627,.803,.862,.754],[1.048,1.25,1.281,1.061],[.823,.926,.958,.695]]
const restingFan=[.029,.009,-.001,.019]
const opening=[[.014,.039,.067,.056],[.009,.022,.024,.056]]
const lateralArc=[.47,.133,-.426,-.244,0]
const nailDepth=[0,11.77,8.99,5.42,2.73,1.46,.48]
const nailCrown=[0,.23,.726,.691,.835,.49,.26]

// Add two edges at each marked point of a ring. The diamond takes the
// pole off the bending creases, leaving an ordinary quad strip beyond it.
function widen(c:Cage,a:number[],b:number[],at:number[]){
  let k=0
  for(let i=0;i<a.length;i++){
    if(at.includes(i)){
      c.quad(a[i],b[k+2],b[k+1],b[k])
      k+=2
    }
    c.quad(a[i],a[(i+1)%a.length],b[(k+1)%b.length],b[k])
    k++
  }
}

export function palmCage(c:Cage,g:Tailor,f:Fit,s:number,wrist:Joint,loop:number[],skin:Influence){
  const keeper=+(f.name==='Nao')
  const unit=.001*f.scale,broad=+(f.name==='Isao')
  const mm=(x:number,y:number,z:number)=>V(s*x*unit,y*unit,z*unit)
  const jointPoint=(p:T.Vector3,w:Weight[])=>c.vertex(p.clone().add(wrist.rest),w)
  function palm(x:number,y:number,z:number,thumbLock=0){
    const p=mm(x,y,z)
    // Give a flexed wrist room to turn through the heel before the
    // knuckles. The same carpal support continues into the thumb web.
    const [a,b,t,u,h=0,v,k=0]=skin(p.x,.712*p.y,p.z)
    const q=1-thumbLock
    const w:Weight[]=[[a,(1-t-h-k)*q],[b,t*q]]
    if(u)w.push([u,h*q])
    if(v)w.push([v,k*q])
    if(thumbLock>0)w.push([chains[4].bones[0],thumbLock])
    return jointPoint(p,w)
  }
  const chains=hand.map(({name,root,span},i)=>{
    // Oppose the thumb with a turned nail bed. Its three joints bend
    // in this local plane, even when the wrist is fully supinated.
    const axis=new T.Quaternion()
    if(i===4)axis.setFromEuler(new T.Euler(-1.035,0,-s*.148,'XYZ'))
    const origin=mm(...root)
    const at=(x:number,t:number,z:number)=>mm(x,-t,z).applyQuaternion(axis).add(origin)
    let distance=0
    const bones=span.map((length,j)=>{
      const node=g.joint(name+' '+s+' '+j,at(0,distance,0).add(wrist.rest))
      distance+=length
      return node
    })
    return {at,bones,axis,inv:axis.clone().invert()}
  })

  // Re-index the same 16 carpal vertices from the little-finger edge.
  const rim=loop.map((_,i)=>loop[(23-i)%16])
  const rx=abs(c.positions[loop[4]].x-c.positions[loop[12]].x)*.5/unit
  const rz=abs(c.positions[loop[0]].z-c.positions[loop[8]].z)*.5/unit
  // Raise the little-finger heel and leave the radial side inset. Keep
  // the original carpal stations for smooth wrist influence.
  const heel=rim.map((_,j)=>{
    const a=TAU*(j-3)/16,u=cos(a),v=sin(a)
    const flex=max(-u,0),ulna=max(-v,0)
    return palm((19.6+.63*(rx-21)+.81*ulna-.75*flex)*u,-6.6,
      (29.44+.45*(rz-30)+1.15*ulna)*v)
  })
  c.band(rim,heel)
  // Changes to the section in mm, from the ulnar edge, across the back,
  // around the thumb opening and back across the palm. Four skimming
  // extensor ridges run into a fan above the wrist. The opposed muscles
  // meet much farther down, leaving a diagonal hollow in the palm.
  const relief=[
    [-.4,-.6,-.6,-.68,-1.2,-.42,-.45,-.65,-.28,0,-.15,-.55,-.88,-.49,.89,1.2,-1.12,-1.35,-.7,-.2],
    [-.8,-.84,-1.3,-.63,-1.8,-.7,-1.22,-.72,-.35,0,-.61,-.66,-.69,-.55,1.54,2.67,-.75,-2.06,-1.22,-.63],
    [-1.4,-.34,-2.13,-.61,-2.73,-.18,-1.72,-.21,-.87,0,-1.86,-1.15,-1.11,-.78,2.89,3.4,.37,-2.03,-2.34,-1.05],
    [-1.77,.16,-2.31,-.45,-3.06,.22,-1.75,.62,-.74,0,-1.28,-1.61,-1.82,.44,2.94,3.42,.97,-.93,-1.83,-.75],
  ]
  const rows=[
    [14.2,19.55+.32*(rx-21),30.9+.3*(rz-30),.06],[23.2,19.8,34.4,.17],
    [36.7,19.5,38.6,.38],[51.5,17.8,40.5,.65]
  ].map(([d,rx,rz,t],k)=>Array.from({length:20},(_,j)=>{
    if(k===2&&j===9)return -1 // inside the opening for the thumb
    const a=TAU*(j-4)/20,x=cos(a),z=sin(a)
    const u=clamp((j<=9?j-4:14-j)/4.65,-1,1)
    let width=mix(z,u,t)
    const pad=smooth(-12,-42,-d)*smooth(-.24,.82,width)
    const hollow=max(0,-x)*(1-width*width)
    let px=Math.sign(x)*abs(x)**(1-.45*t)*rx
    px+=t*(6.2*hollow-4.15*smooth(-.18,-.96,width))-6.66*pad*smooth(.45,-.31,x)
    let y=-d+5*t*smooth(-.3,-.92,width)
    if(k===0)y+=j===4||j===14?-4:j===3||j===5||j===13||j===15?1.2:0
    if(j===9){px=-3.8*pad;if(k===1)y+=3.2;if(k===3){y+=1.9;width*=.933}}
    const support=k<1?0:k===1?.09:k===2?.24:.33
    const weight=j>=8&&j<=10?(j===9?1:.63)*support:0
    px+=relief[k][j]*(.894+.042*broad-.286*broad*smooth(.25,.55,width)*max(-x,0))
    const cut=smooth(-.43,-.98,width)
    const size=rz+[.22,.28,.17,.68][k]*cut+.35*broad
    return palm(px,y,width*size,weight)
  }))
  widen(c,heel,rows[0],[3,11])
  c.band(rows[0],rows[1])
  for(let k=1;k<=2;k++)for(let j=0;j<20;j++){
    if(j===8||j===9)continue
    const n=(j+1)%20
    c.quad(rows[k][j],rows[k][n],rows[k+1][n],rows[k+1][j])
  }
  c.name('Thenar '+s,rows[1])
  const thumb=[rows[2][8],rows[1][8],rows[1][9],rows[1][10],
    rows[2][10],rows[3][10],rows[3][9],rows[3][8]]

  // A 26-edge saddle. Three extra pairs of edges leave room for the
  // webs so that no pair of fingers shares a pinched six-way vertex.
  const saddle=Array.from({length:26},(_,j)=>{
    const q=j<13?j:24-j
    const u=(q-5.5)/6.5
    const curve=smooth(-.29,-.92,u)
    // Round the heel across its diamond. Recess the opposite edge under
    // the web so the opposing thumb clears it on both diagonals.
    const flank=j===0||j===24
    const z=39.4*u+(j===25?2.5:flank?-1.22:j===12?-3.88:0)
    const h=(flank?11.9:16.8)*Math.sqrt(max(0,1-abs(u)**2.35))
    const x=(j<13?h:-h)-3.5*curve+(j>12?2.3*(1-u*u):0)
    let d=65.2-7.5*curve-2.6*smooth(.4,.99,u)
    if(j===6||j===18||j===25)d+=4
    if(j===5||j===7||j===17||j===19)d-=2.8
    if(flank)d-=1.6
    // The radial corner tucks beneath the index. Dorsal tendons follow
    // the middle of each ray.
    const crest=q%3===1
    const ridge=j<12?(crest?1:-.728)*(1+.088*broad):
      j===12||j===25?0:crest?.148:1.2
    return palm(x+ridge,-d,z)
  })
  c.name('Metacarpals '+s,saddle)
  widen(c,rows[3],[...saddle.slice(1),saddle[0]],[4,14,19])

  // The valley is deeper on the back. A sloped web continues well
  // past the knuckle on the palm side, like the heel of a bent finger.
  const boundary=[-34.9,-17.28,.15,18.43,36.24]
  const crease=[-75,-79.6,-87.2,-87.9,-84.9]
  const front:number[]=[],back:number[]=[],web:number[][]=[]
  for(let j=0;j<4;j++){
    const i=3-j
    const [x,y,z]=hand[i].root
    const base=chains[i].bones[0]
    // At each saddle the skin belongs partly to the adjacent ray.
    // The web shares the most motion, the pads move independently.
    const write=(dx:number,py:number,pz:number,t:number,next=i,bridge=0)=>{
      const w:Weight[]=[[wrist,1-t],[base,t*(1-bridge)]]
      if(bridge>0)w.push([chains[next].bones[0],t*bridge])
      return jointPoint(mm(x+dx,py,pz),w)
    }
    const side:number[]=[]
    web.push(side)
    for(let h=0;h<3;h++){
      if(h===1){
        front.push(write(12.31+.234*broad,y-5.87,z,.431))
        back.push(write(-12.9,y-11.23,z,.357))
        continue
      }
      const edge=j+h/2
      const outer=edge===0||edge===4
      const sign=h===0?-1:1
      const depth=crease[edge]
      const u=boundary[edge]-(outer?1.53:1.8)*sign
      const other=i-sign
      front.push(write(7.87,depth-.43,u,.515,other,outer?0:.116))
      back.push(write(-8.4,depth-(edge===1?2.66:4.51),u,.426,other,outer?0:.161))
      side.push(write(-.81,depth-(outer?3.12:edge===1?4.2:6.58),boundary[edge]+(outer?1.6:-1.04)*sign,.68,
        other,outer?0:.31))
    }
    if(j>0){
      const a=3*j,b=web[j-1][1]
      c.quad(front[a-1],front[a],side[0],b)
      c.quad(b,side[0],back[a],back[a-1])
    }
  }
  const fold=[...front,web[3][1],...back.slice().reverse(),web[0][0]]
  const ridge=fold.map((id,i)=>{
    const k=i<13?i:24-i,middle=k%3===1
    const p=c.positions[saddle[i]].clone().lerp(c.positions[id],.52)
    const x=i<12?(middle?3.021-.55*keeper:1.039+.32*keeper):i===12||i===25?0:middle?-1.97:-2.22
    p.x+=s*unit*x
    if(i===12||i===25)p.z+=unit*(i===12?1.12:-.96)
    const digit=i===12||i===25?-1:3-Math.floor(k/3)
    if(digit<0)return c.vertex(p,[[wrist,1]])
    const lock=.108*(i>12?.62:1)
    return c.vertex(p,[[wrist,1-lock],[chains[digit].bones[0],lock]])
  })
  c.band(saddle,ridge)
  c.band(ridge,fold)

  const tipOffset=V()
  for(let i=0;i<5;i++){
    const {span,radius:r,name}=hand[i],label=name+' '+s
    const {at,bones}=chains[i]
    const j=3-i,v=j*3,isThumb=i===4
    let border=isThumb?thumb:[front[v+1],front[v+2],web[j][1],back[v+2],back[v+1],back[v],web[j][0],front[v]]
    c.name(label+' knuckle',border)
    const a=span[0],b=a+span[1],end=b+span[2]
    // Station, lateral, dorsal and volar radii. The longer proximal
    // cushion rolls beneath the first joint. A distinct shorter pad takes
    // the contact at the tip. Keep weights on the original axial stations.
    const sections=[
      ...(isThumb?[[21.8,1.136,.993,1.11],[26.6,1.064,1.019,1.057]]:
        [[i===3?17.4:15.9,1.037,1.01,1.027],[19.9,1.01,.964,1.102],
         [a-6.7,.974,.962,1.059],[a-2.6,1.009,1.019,1.001]]),
      [a+1.3,1.002,1.023,.953],[a+4.38,.972,.974,1.008],
      [(a+b)*.5,.912,.902,1.007],[b-4.92,.874,.862,.95],
      [b-1.85,.89,.876,.873],[b+1.15,.887,.845,.839],
      [b+3.56,.846,.777,.892],[end-11.27,.825,.701,.945],
      [end-8.72,.801,.694,1.026],[end-5.89,.74,.668,1.046],
      [end-3.34,.663,.597,.946],[end-1.65,.542,.404,.773],[end-.48,.319,.211,.438]
    ]
    for(const [k,[t,side,back,belly]] of sections.entries()){
      const remain=end-t
      const n=k+7-sections.length
      const ring=Array.from({length:8},(_,h)=>{
        const a0=h*PI/4,u=cos(a0),z=sin(a0)
        const volar=max(-u,0),dorsal=max(u,0)
        const joint=smooth(4.2,.1,Math.min(abs(t-a-1),abs(t-b-1)))
        const terminal=smooth(16,7,remain)
        const crest=h===1||h===7
        const arc=smooth(4,23,t)*smooth(3,27,remain)
        const sweep=lateralArc[i]*arc
        const heft=1+broad*(.032*smooth(16,25,t)*(1-terminal)+.013*joint)
        // The index and thumb contact pads keep their dimensions.
        const contact=i===0||isThumb
        const trim=keeper*(contact?smooth(7,15,remain):1)
        const taper=trim*smooth(8,23,t)*smooth(.7,7,remain)
        const width=side*r*heft*(1-(isThumb?.093:i===1?.118:.104)*taper)
        const pad=(back*dorsal*(1-(.056+.035*joint)*taper)-belly*volar)*r*heft
        let x=pad+.375*volar*joint-.122*arc
        let y=t+.63*joint*volar+.43*terminal*volar
        let lateral=width*z*(1-trim*.183*smooth(6,-.5,remain))
        if(!isThumb&&k<2)y+=(k===0?(i===3?2.37:3.42):1.26)+.76*volar
        if(n>=1){
          // A rounded cuticle, flatter keratin plate and a short lip
          // at the end. Vary the length for the little finger and thumb.
          const length=span[2]/18.6
          const inset=nailDepth[n]
          const crown=nailCrown[n]
          y=end-inset*length+(h===0?(n<3?-.86:n===4?.75:0):.29*volar)
          if(crest){
            x+=crown*r*.153
            lateral*=n<5?.884:.934
          }
          if(h===0&&n===1)x-=.236
          if(h===0&&n===4)x+=.19
          // Centre the subdivided pad on the existing contact socket.
          if(n===6){x-=.346;y+=.162*(1-volar)}
        }
        const p=at(x,y,lateral+sweep)
        // A longer blend inside the fold prevents the two flanks from
        // trading places when the joint closes. The nail stays rigid.
        const range=r*(.962+.91*volar)
        const jointB=r*(.95+.694*volar)
        const w=smooth(a-range,a+range,t),d=smooth(b-jointB,b+jointB,t)
        const root=isThumb?smooth(6,31,t)-.095*(1-z)*smooth(a,21.7,t):smooth(-1.8,22.3,t)
        return jointPoint(p,[[wrist,1-root],[bones[0],root*(1-w)],[bones[1],root*(w-d)],[bones[2],root*d]])
      })
      if(t===a+1.3)c.name(label+' middle',ring)
      if(t===b+1.15)c.name(label+' distal',ring)
      if(t===end-11.27)c.name(label+' nail',ring)
      for(let h=0;h<8;h++){
        const n=(h+1)%8
        const nail=(h===0||h===7)&&t>=end-8.72&&t<=end-3.34
        c.quad(border[h],border[n],ring[n],ring[h],nail?'nail':'skin')
      }
      border=ring
    }
    // A two-by-two quad patch closes the fingertip.
    const center=jointPoint(at(-.83,end+.19,0),[[bones[2],1]])
    for(let h=0;h<8;h+=2)c.quad(border[h],border[h+1],border[(h+2)%8],center)
    if(i===0)tipOffset.copy(at(-.83,end,0)).add(wrist.rest).sub(bones[2].rest)
  }

  const delta=V(),angles=new T.Euler(0,0,0,'YXZ'),turn=new T.Quaternion()
  function fingers(curl:number,fan:number,point:number,pinch:number,display=0,digits?:readonly number[],weight=0,travel=0){
    const wave=replyHand(weight),rest=1-wave
    // Thumb opposition rolls at the root, then flexes across the palm.
    // Index and thumb share a contact pose independent of the other digits.
    const touch=smooth(.04,1,pinch)
    const hold=smooth(.23,.96,curl)*(1-touch)*rest
    // Let the index lead, the ring carry the most weight and the little
    // finger fall away. Fade out at a planted hand, a full grip or pinch.
    const loose=smooth(.14,.254,curl)*(1-smooth(.57,.91,curl))*(1-touch)*(1-point)*rest
    // Only the fit pose opens into the display gesture.
    const release=keeper*display
    // Carry the thumb closer to the fingers at rest, then turn the pad
    // towards the index in a full grasp. The planted hand and the pinch
    // have their own contact angles.
    const wrap=smooth(.77,1,curl)*(1-touch)*(1-point)*rest
    const ease=smooth(.133,.321,curl)*(1-smooth(.451,.748,curl))*(1-point)*(1-touch)
      *smooth(.009,.161,fan)*smooth(.519,.322,fan)*rest
    // The two shorter rays settle onto the shared support plane.
    const brace=(1-smooth(.034,.129,curl))*smooth(.317,.578,fan)*(1-smooth(.636,.828,fan))*(1-touch)*(1-point)*rest
    const open=smooth(.646,.975,fan)*(1-smooth(.16,.57,curl))*(1-touch)*(1-point)
    const thumb=wave*(.204*thumbCounterpose(curl,fan)-.275*wave)
    // The thumb rotates through three joints. Bound their shared travel
    // when an unladen palm passes back through the resting fan.
    const oppose=ease/(1+1.25*ease)
    for(let i=0;i<5;i++){
      const {bones,axis,inv}=chains[i]
      const bend=fingerCurl(curl,i,digits,weight,travel)*(1-.55*release)*(i===0?1-.9*point:1)
      let parent=wrist
      const close=i===0?touch:0
      for(let j=0;j<3;j++){
        if(i===4){
          if(j===0)angles.set(mix(-.73-.163*fan,-.446,touch)+.119*loose+.258*oppose+.039*wrap+.164*release-thumb,-s*(.116+.067*touch+.071*oppose),
            -s*(mix(.323,.514,touch)+hold*.281+.106*loose+.015*brace-.236*oppose-.074*wrap-.326*release+.053*wave),'XZY')
          if(j===1)angles.set(mix(.202,-.04,touch)-.082*oppose-.082*wave,-s*(.173+.575*touch+.228*oppose+.26*wrap-.09*release),
            -s*(.215+.304*touch+.28*hold-.052*loose+.16*oppose+.133*wrap-.188*release),'YXZ')
          if(j===2)angles.set(.096+.049*oppose-.121*wave,-s*(.156*oppose+.16*wrap),
            -s*(.125+.249*touch+.15*hold-.174*loose+.339*oppose+.315*wrap-.044*release),'YXZ')
        }else if(j===0){
          const spread=mix((i-1.4)*.021,fanAngles[i],fan)*(1-.53*bend)+drift[i]*loose+splay[i]*open+restingFan[i]*ease+release*(.032*i-.071)
          const base=.015+bend*(.602+.103*i)*mix(mix(1,relaxed[0][i],loose),restCurve[0][i],ease)+brace*supportArc[i]
          const arc=replyArc(base,bend,0,wave,fan)+replyCup(i,wave,bend)
          angles.set(mix(replySpread(spread,i,wave,fan,bend),-.056,close),(1.48-i)*.02*s,-s*mix(arc,.528,close),'YXZ')
        }else{
          const flex=j===1?1.057+.084*i:.587+.074*i
          const arc=brace*supportArc[i]*(j===1?.25:.076)+open*opening[j-1][i]+bend*flex*mix(mix(1,relaxed[j][i],loose),restCurve[j][i],ease)
          angles.set(0,0,-s*mix(replyArc(arc,bend,j,wave,fan),j===1?1.206:.68,close),'YXZ')
        }
        const bone=bones[j]
        delta.subVectors(bone.rest,parent.rest).applyQuaternion(parent.quaternion)
        bone.position.copy(parent.position).add(delta)
        bone.quaternion.copy(parent.quaternion)
        if(i===4&&j>0)bone.quaternion.multiply(axis)
        bone.quaternion.multiply(turn.setFromEuler(angles))
        if(i===4)bone.quaternion.multiply(inv)
        parent=bone
      }
    }
  }
  const last=chains[0].bones[2]
  const fingertip=(out=V())=>out.copy(tipOffset).applyQuaternion(last.quaternion).add(last.position)
  return {fingers,fingertip}
}
