import type * as T from 'three'
import type {Look} from './recipe.ts'
import {mm,pivot,pad} from './surface.ts'
import {smooth,clamp,softMax} from './math.ts'
import {fitNormals} from './sculpt.ts'
import {fitSkull,portraitMass} from './portrait-mass.ts'

type FaceFit=Pick<Look,'body'|'face'|'fullness'|'muscle'|'build'|'shoulders'|'cheek'|'jaw'|'chin'|'chinWidth'|'nose'|'nostrils'|'lips'>
type Relief={points:Float32Array,weights:number[]}
const stride=30
const fields=new WeakMap<T.BufferGeometry,Relief>()
const signed=(a=0)=>Number.isFinite(a)?clamp(a,-1,1):0

// The original elevations are shared by every skull, even when the
// pilot has already widened the angle and eased the lower lip. Build
// displacements here and anchor them on that individual skull.
function measure(g:T.BufferGeometry){
  const {drawing:d,position:p}=g.attributes
  const points=new Float32Array(stride*d.count)
  let k=0
  for(let i=0;i<d.count;i++){
    const y=pivot[1]-d.getY(i)/mm,z=pivot[2]+d.getZ(i)/mm
    if(y<=375||z<=505||y>=700)continue
    const x=d.getX(i)/mm,h=Math.abs(x)
    // Approach the underside of the chin from the front, above the neck seam.
    const rear=713+.82*(y-520)
    const side=smooth(456,531,y)*smooth(rear,rear+89,z)
    const rim=smooth(597,641,y)
    const gate=32+29*smooth(468,554,y)
    const cheek=side*smooth(gate,119,h)
    const chin=side*rim
    const wing=43+27*smooth(456,498,y)
    const nasal=smooth(375,425,y)*smooth(550,522,y)*smooth(wing,26,h)*smooth(843,911,z)
    const mouth=smooth(543,559,y)*smooth(621,600,y)*smooth(51,34,h)*smooth(911,932,z)
    // Extra tissue wraps beneath the ear into the throat. Keep its
    // upper limit below the outer canthus and clear of both lip seams.
    const cheekSide=smooth(42,128,h)*smooth(704,791,z)*smooth(415,495,y)*smooth(605,503,y)
    const jowl=smooth(37,106,h)*smooth(704,791,z)*smooth(488,570,y)*smooth(672,589,y)
    const throat=smooth(509,617,y)*smooth(158,108,h)*smooth(882,774,z)*smooth(505,594,z)
    const floor=smooth(580,627,y)*smooth(688,638,y)*smooth(904,839,z)*smooth(741,821,z)*smooth(103,32,h)
    if(!cheek&&!chin&&!nasal&&!mouth&&!throat&&!cheekSide&&!jowl&&!floor)continue
    const direction=Math.sign(x)

    // Carry the cheek around the three-quarter view. The upper pad
    // projects toward the viewer. The lower one rounds the silhouette.
    const forward=smooth(791,903,z)
    const apple=cheek*pad((h-94)/66,(y-512)/67)
    const padLow=cheek*pad((h-134)/81,(y-550)/82)
    const sweep=cheek*pad((h-102)/57,(y-601)/64)
    const edge=chin*pad((h-68)/75,(y-632)/51)*smooth(0,63,h)
    const under=chin*pad(h/80,(z-856)/39)
    const fx=7.61*padLow+1.12*apple+2.54*sweep+6.76*edge
    const fy=1.83*padLow+1.41*sweep+2.85*edge+5.6*under
    const fz=(4.77*apple+2.33*padLow+2.74*sweep)*forward+1.95*edge

    // A firmer masseter sharpens the posterior corner without projecting
    // the whole jaw. A shallower plane above it picks up the cheekbone.
    const hollow=cheek*pad((h-124)/58,(y-532)/39)
    const jaw=cheek*pad((h-123)/62,(y-581)/43)*pad((z-827)/74)
    const mx=4.81*jaw-1.83*hollow+.78*edge
    const my=1.4*jaw-.74*hollow-1.32*under
    const mz=forward*(.56*apple-2.1*hollow)
    points[k++]=i*3
    points[k++]=p.getX(i);points[k++]=p.getY(i);points[k++]=p.getZ(i)
    points[k++]=direction*mm*fx;points[k++]=-mm*fy;points[k++]=mm*fz
    points[k++]=direction*mm*mx;points[k++]=-mm*my;points[k++]=mm*mz
    // Project along the upper cheek, flare below the hinge of the jaw,
    // and taper the chin below the lower lip. End before the neck loops.
    const bone=cheek*pad((h-126)/61,(y-513)/53)
    const angle=cheek*pad((h-116)/76,(y-582)/56)
    const end=chin*pad(h/63,(y-656)/37)*smooth(818,884,z)
    points[k++]=direction*mm*8.2*bone;points[k++]=mm*5.4*bone*forward
    points[k++]=direction*mm*(12.6*angle+9.2*edge)
    points[k++]=-mm*2.6*angle
    points[k++]=-mm*10.4*end;points[k++]=mm*5.8*end
    points[k++]=mm*.39*x*chin*pad(h/71,(y-658)/42)

    // Carry the full rolled nostril and its recess with the wing. Keep
    // bridge projection off the tear duct and width out of the profile.
    const bridge=6.8*pad(x/19,(y-451)/52)
    const tip=10.7*pad(x/27,(y-504)/33)
    points[k++]=mm*nasal*(bridge+tip)
    points[k++]=mm*nasal*.37*x*pad(x/41,(y-515)/37)

    // Give both lips the same forward motion along the closed seam.
    // Increase height only outside the line of contact so the relative
    // speech and smile keys can part and close the mouth as before.
    const dy=y-575
    const roll=Math.max(0,Math.abs(dy)-3)
    const cushion=mouth*pad(x/52,roll/(dy<0?15:22))
    const height=roll<4?roll*roll/8:roll-2
    points[k++]=-mm*cushion*.31*Math.sign(dy)*height
    points[k++]=mm*cushion*4.6
    // Carry the whole profile as a plane. The length field alone
    // would tip the underside instead of moving the front evenly.
    points[k++]=mm*smooth(597,616,y)*smooth(683,648,y)*smooth(839,910,z)*pad(x/54)
    points[k++]=direction*cheekSide;points[k++]=.43*cheekSide*forward
    points[k++]=direction*.79*jowl;points[k++]=-.42*jowl
    // Use the centre of the column, which lies behind the face pivot.
    points[k++]=mm*x*throat;points[k++]=mm*(z-689)*throat
    points[k++]=-mm*16*floor;points[k++]=mm*2.3*floor
  }
  return points.slice(0,k)
}

/** Apply to the original facial loops after identity sculpting. Pass
 * false if the joined body or collar rebuilds its normals afterwards.
 * Relative expressions and the painted drawing stay registered.
 * The collar can append new vertices without invalidating these IDs. */
export function faceVolume(g:T.BufferGeometry,look:FaceFit,normals=true):boolean {
  const broad=look.body===1,angle=broad?(look.face===5?1.18:1.1):.82
  const build=signed(look.build),muscle=signed(look.muscle)
  const fill=signed(look.fullness)+.43*build-.08*muscle*smooth(0,.45,muscle)
  const soft=(broad?.94:1)*fill*(.78+.34*smooth(-.42,.44,fill))/(1+.19*Math.abs(fill))
  const strength=muscle*(.59+.41*Math.abs(muscle))+.31*build
  const tone=angle*strength*(1-.22*smooth(.1,1,fill))/(1+.16*Math.abs(strength))
  const cheek=signed(look.cheek),jaw=signed(look.jaw),chin=signed(look.chin)
  const chinWidth=signed(look.chinWidth),nose=signed(look.nose),nostrils=signed(look.nostrils),lips=signed(look.lips)
  // On the photographer's straighter jaw the length control needs
  // less forward travel to follow the angle below the lower lip.
  const projection=look.face===5?.38*chin:chin
  // The pilot's neutral lip clears the chin by two drawing units.
  // Allow for the lip's 4.6 units of travel and the chin's 1.7 at
  // its most prominent point. Leave the seam and speech keys alone.
  const retreat=look.face===5?softMax(0,1.7*chin-4.6*lips-2,.4):0
  const size=portraitMass(look),scale=fitSkull(look.body).scale
  const round=size.cheek/(scale*size.width),lower=size.jaw/(scale*size.width)
  const breadth=size.neck/size.width-1,depth=.8*(size.neck/size.depth-1)
  const weights=[soft,tone,cheek,jaw,chin,chinWidth,nose,nostrils,lips,projection,retreat,round,lower,breadth,depth,size.bulk]
  let field=fields.get(g)
  if(!field){
    if(!weights.some(Boolean))return false
    fields.set(g,field={points:measure(g),weights})
  }else{
    if(field.weights.every((n,i)=>n===weights[i]))return false
    field.weights=weights
  }
  const a=field.points,p=g.attributes.position,raw=p.array
  for(let k=0;k<a.length;k+=stride){
    const j=a[k]
    raw[j]  =a[k+1]+soft*a[k+4]+tone*a[k+7]+cheek*a[k+10]+jaw*a[k+12]+chinWidth*a[k+16]+nostrils*a[k+18]
      +round*a[k+22]+lower*a[k+24]+breadth*a[k+26]
    raw[j+1]=a[k+2]+soft*a[k+5]+tone*a[k+8]+jaw*a[k+13]+chin*a[k+14]+lips*a[k+19]
      +lower*a[k+25]+size.bulk*a[k+28]
    raw[j+2]=a[k+3]+soft*a[k+6]+tone*a[k+9]+cheek*a[k+11]+projection*a[k+15]+nose*a[k+17]+lips*a[k+20]-retreat*a[k+21]
      +round*a[k+23]+depth*a[k+27]+size.bulk*a[k+29]
  }
  p.needsUpdate=true
  if(normals)fitNormals(g)
  if(g.boundingBox)g.computeBoundingBox()
  if(g.boundingSphere)g.computeBoundingSphere()
  return true
}
