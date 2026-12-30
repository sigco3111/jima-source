import type * as T from 'three'
import type {Fit} from './people.ts'
import {studioLight} from '../assets/figure-light.ts'
import {smooth,clamp} from './math.ts'

const {abs,exp,cos,sin,PI}=Math
const g=(x:number)=>exp(-x*x)
const P=(u:number,v:number)=>exp(-u*u-v*v)

// Follow the collar shelf and the diagonal turn from chest to arm in
// the same neutral millimetres as finishShoulders. A thin warm wash
// below the ridge breaks before the shoulder, even with the arm raised.
function shoulderWash(x:number,h:number,broad:boolean){
  const u=broad?x:x*1.23
  const d=h-72+.13*u-6*smooth(85,138,u)
  const shelf=smooth(9,21,u)*smooth(146,69,u)
  const neck=P((u-45+.53*h)/9,(h-36)/28)
  const hollow=P(u/11,(h-65)/10)
  const ridge=shelf*(.04*g((d+1)/6)-.046*g((d-8)/7)-.035*g((d+16)/17))
  const collar=ridge+.039*neck-.061*hollow
  if(!broad)return collar*.63
  const fan=P((x-68)/58,(h-131+.34*(x-62))/51)
  const seam=P((x-136-.37*(h-111))/13,(h-116)/41)
  const sternum=P(x/10,(h-153)/55)
  const arc=h-186+8*g(x/27)+22*smooth(85,145,x)
  const edge=g(arc/10)*smooth(4,41,x)*smooth(139,89,x)
  return collar+.024*fan-.044*seam-.018*sternum-.046*edge
}
const directions=Array.from({length:256},(_,i)=>{
  const yaw=(i%16)*PI/8,alt=((i>>4)/15-.5)*PI
  return [cos(yaw)*cos(alt),sin(alt),sin(yaw)*cos(alt)]
})

/** Compact warm and cool colour zones in neutral coordinates. They stay
 * on the same set of vertices through a fitting, a walk and a closeup. */
export function tissue(geo:T.BufferGeometry,source:T.BufferAttribute,use:number[],fit:Fit,style:number,bones:T.Bone[]){
  const {cavity,pigment,skinIndex,skinWeight,atlas}=geo.attributes
  const upper=bones.findIndex(j=>j.name==='Shoulder -1')
  const lower=bones.findIndex(j=>j.name==='Rib cage')
  const arms=bones.map((_,idx)=>idx>=upper&&idx<lower)
  const light=atob(studioLight[style]??'')
  const collar=34*192+768
  const extended=light.length===2*(use.length+collar)
  const valid=extended||light.length===2*use.length
  const k=fit.scale*.001
  const hip=fit.hip/k,head=fit.head/k,arm=fit.arm/k
  const knee=hip-(hip-87)*.522,elbow=83+arm*.531
  const base=fit.leg/k
  const navel=79+.243*(head-hip-269-79)
  for(let i=0;i<use.length;i++){
    const sourceID=use[i]
    const x=abs(source.getX(sourceID))/k,y=source.getY(sourceID)/k,z=source.getZ(sourceID)/k
    const h=head-y
    let sleeve=0
    for(let j=0;j<4;j++)if(arms[skinIndex.getComponent(i,j)])sleeve+=skinWeight.getComponent(i,j)
    const t=1-clamp(sleeve)
    // Encode sleeve membership continuously through the underarm.
    atlas.setX(i,-2-sleeve)
    const key=i*2
    const coverage=valid?light.charCodeAt(key)/255:0
    const dir=directions[light.charCodeAt(key+1)||0]
    const occlusion=coverage*(.68+.25*smooth(124,428,y))
    const bent=occlusion*(174*.738/255)
    const neutral=128/255
    cavity.setXYZW(i,occlusion,neutral+dir[0]*bent,neutral+dir[1]*bent,neutral+dir[2]*bent)
    if(y<78||h<6)continue
    const front=smooth(-2,46,z)
    const back=smooth(-7,-36,z)
    const outer=smooth(0,28,x-base)
    const ankle=g((y-105)/24)*t
    const kneecap=g((y-knee-2)/49)*t
    const blade=g((h-93)/62)
    const armFold=g((h-elbow)/35)*sleeve
    const stock=(h>arm+120?0:g((h-arm-68)/39))*sleeve
    const calf=g((y-knee+139)/102)*t
    const sun=.46*blade*smooth(51,146,x)+.25*calf*outer+.45*armFold
    const warm=.602*kneecap*(.33+.49*front+.27*back)+.44*ankle+.458*armFold+
      .36*stock+.23*blade*front+.11*calf
    const cool=.27*calf*back+.17*sleeve*g((h-elbow-85)/87)+.16*t*g((y-knee-177)/96)
    const pit=front*t*P(x/6.14,(y-hip-navel-1.9)/6.3)
    const navelRim=front*t*P(x/8,(y-hip-navel+5.8)/3)
    const soft=.39*t*g((y-knee-177)/161)*front+.45*t*g((y-hip-139)/90)*front
    const r=pigment.getX(i),v=pigment.getY(i),b=pigment.getZ(i)
    const shoulder=h<242&&x<180&&front?front*t*shoulderWash(x,h,style===1):0
    const shade=.215*pit-.022*navelRim-shoulder
    const edge=smooth(10,49,h)
    const lightLift=.051*soft
    pigment.setXYZ(i,
      clamp(r+(warm*.026+lightLift-r*(shade+.021*sun+.037*cool))*edge),
      clamp(v+(lightLift*1.28-v*(.103*warm+.073*sun+1.47*shade))*edge),
      clamp(b+(.023*warm+lightLift*1.25-b*(.093*warm+.011*sun+1.57*shade-.079*cool))*edge))
  }
  // The last 34 head loops and five reduction loops are baked against
  // this same figure. Crossfade from the face's fine occlusion near the jaw.
  return function collarLight(){
    if(!extended)return
    const start=cavity.count-collar
    for(let j=0;j<collar;j++){
      const i=start+j,key=(use.length+j)*2
      const t=smooth(1,25,Math.floor(j/192))
      const occlusion=light.charCodeAt(key)/255*.93
      const direction=directions[light.charCodeAt(key+1)]
      const bent=occlusion*(174*.738/255)
      cavity.setX(i,(1-t)*cavity.getX(i)+t*occlusion)
      for(let axis=0;axis<3;axis++){
        const v=128/255+bent*direction[axis]
        cavity.setComponent(i,axis+1,(1-t)*cavity.getComponent(i,axis+1)+t*v)
      }
    }
  }
}
