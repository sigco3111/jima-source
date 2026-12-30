import {V,tint,col} from './shape.ts'
import {TAU} from './math.ts'
import {citrusSpots} from './fields-plan.ts'
import {Field,offset,ray,jade,fern,lemon,oak,ivory,sprig,flowers} from './fields-bed.ts'
import type {Vector3,Color} from 'three'

const {sin,cos,PI}=Math

// Bow a leaf wash over the live branches. The small solid heart casts a
// shadow, leaving the fragile tips visible from the path and from the bay.
function tuft(f:Field,p:Vector3,r:number,h:number,a:number,mid:Color,light:Color){
  const low=col(0x1c5648)
  const dye=(u:number,v:number)=>v>.46?mid.clone().lerp(light,(v-.46)*1.89):low.clone().lerp(mid,v*1.94)
  const m=f.crown?.68:.95
  f.leaves.egg(p,[r*m,h*m,r*m*.92],dye,7,4,undefined,(p,u,v)=>{
    const q=TAU*u+a
    p.multiplyScalar(1+sin(v*PI)*(.12*cos(q*3)+.061*sin(q*6)))
    p.y+=h*.13*(sin(q*2+a)+.39*cos(q*5))*sin(v*PI)
  })
  if(!f.crown)return
  for(let k=0;k<(f.small?5:7);k++){
    const s=a+k*2.399
    const tilt=k===0?1.25:k===1?-1.06:.28*cos(4*s)
    const towards=V(cos(s)*cos(tilt),sin(tilt),sin(s)*cos(tilt))
    const side=V(-sin(s),0,cos(s)),up=V().crossVectors(side,towards)
    f.wash.sheet(f.small?2:3,2,(u,v)=>{
      const x=2*u-1,y=2*v-1
      const q=side.clone().multiplyScalar(x*1.06)
        .addScaledVector(up,y*.87+x*.16*cos(a))
        .addScaledVector(towards,.94-.34*x*x-.27*y*y)
      return offset(p,q.x*r,q.y*h,q.z*r)
    },(u,v)=>dye(u,.18+.68*v+.13*tilt+.05*cos(s)),(u,v)=>[4+u,v],true)
  }
}

// Birds leave one side of the seed lantern bitter green. A pinched base
// and four pointed bracts echo the ripe fruit in the market below.
export function citrus(f:Field,p:Vector3,a:number,r:number,close=false){
  const {paint:d}=f
  const red=col(0xe85931),yellow=tint(0xffbc39,1.3)
  d.egg(p,[r,r*1.16,r],(u,v)=>red.clone().lerp(yellow,v*.89+.16*sin(u*TAU+a)),close?13:7,close?7:4,
    undefined,(v,u,t)=>{
      const fold=(1+.079*sin(u*TAU*4))*(.83+.38*t)
      v.x*=fold;v.z*=fold
    })
  const top=offset(p,0,r*1.14,0)
  for(let j=0;j<4;j++)sprig(d,top,a+PI*j/2,r*(j===2?1.11:.84),r*(j===2?.33:-.16),r*.25,jade,fern)
  d.egg(ray(p,a,r*.87,r*.61),[r*.137,r*.113,r*.13],ivory,4,2)
  if(close){
    d.stroke([top,ray(top,a,.121*r,.28*r)],.008,oak,4,1)
    const side=cos(a)<0?PI:0
    d.egg(ray(p,side-.3,.915*r,.58*r),[.008,.014,.009],ivory,6,3)
  }
}

/** Orchard trees are grafted low for picking. Each fruit descends from
 * one of the longer twigs under the sunlit shell of the canopy. */
function tree(f:Field,x:number,z:number,scale:number){
  const {wood,leaves,seed:rand}=f
  const p=f.at(x,z)
  // Preserve the same trunk and collision footprint at either quality.
  const a=x*2.126-z*.743
  const fork=ray(p,a,.2*scale,1.35*scale)
  const stem=offset(p,0,-.21,0)
  wood.stroke([stem,ray(p,a,-.07,.54*scale),fork,ray(fork,a+.8,.25,1.21*scale)],
    t=>scale*(.264-.204*t),oak,7,6,1,false)
  f.block(stem,.246*scale,fork)
  for(let j=0;j<4;j++){
    const s=a+TAU*j/4,r=scale*.61
    const tip=f.at(x+r*cos(s),z+r*sin(s),-.07)
    wood.stroke([offset(p,0,.25,0),ray(p,s,r*.46,.066),tip],[.105,.102,.032],0x694238,4,3,1,false)
  }
  const n=f.small?6:8
  for(let j=0;j<n;j++){
    const q=a+j*2.399
    const u=j/(n-1)
    const len=(1.52-u*.86+rand()*.3)*scale
    const join=ray(fork,a+.8,.23*u,.96*scale*u)
    const elbow=ray(join,q+.36,len*.46,.514*scale)
    const end=ray(join,q,len,(.88+u*.33)*scale)
    wood.stroke([join,elbow,end],[.114*scale,.065,.022],0x794538,5,4,1,false)
    const size=(.81+rand()*.19)*scale
    const light=col(j%3===1?0x95be34:0xc0d143)
    const mid=col(j%2?0x499037:0x638f23)
    tuft(f,end,size,size*.77,q,mid,light)
    // Fan on both levels. The broken skirt gives a recognisable silhouette
    // against both the sea below the orchard and the sky behind the road.
    for(let k=0;k<(f.small?6:9);k++){
      const s=q+k*2.4
      const h=rand()-.55
      const base=ray(end,s,size*(.64-.48*h*h),size*h)
      for(let i=-1;i<=1;i++){
        const l=rand()*.21+.24
        sprig(leaves,base,s+i*.47,l*size,(.22*h-.042+.08*sin(s+i))*size,
          (i?.069:.092)*size,h>0?mid:jade,h>0?light:i===0?fern:mid,.59)
      }
    }
    if(j<n-2){
      const tip=ray(end,q-.46,size*.71,-size*.67)
      wood.stroke([end,ray(end,q-.51,size*.5,-size*.35),tip],[.038,.026,.009],0x6c4a27,4,2,1,false)
      citrus(f,offset(tip,0,-.11,0),q,.113)
      if(j%2===0){
        const other=ray(tip,q+.92,.176,.034)
        wood.stroke([tip,offset(other,0,.113,0),other],[.011,.012,.008],0x6c4a27,3,2,1,false)
        citrus(f,other,q-.6,.092)
      }
    }
  }
  flowers(f,p,3)
}

export function orchard(f:Field){
  for(const [x,z,r] of citrusSpots)tree(f,x,z,r)
}
