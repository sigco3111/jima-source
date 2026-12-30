import {fitNormals} from './fit-normals.ts'
import type * as T from 'three'
import type {Look} from './recipe.ts'
import {mm,pivot,pad,type XYZ} from './surface.ts'
import {orb} from './socket.ts'
import {mix,smooth} from './math.ts'

/** ID 8 is an internal sculpt. Kei retains the same saved recipe and
 * the weather reader keeps her original geometry at face 7. */
export const portraitID=(look:Pick<Look,'body'|'face'>)=>look.body===1&&look.face===7?8:look.face

/** The photographer (5) and Kei (8) use the same drawing as Estuary.
 * Positive Y points down. Carry the wet margins, dental surfaces and
 * lashes through one field so all corrective keys stay registered. */
export function headPoint(x:number,y:number,z:number,faceID:number):XYZ {
  if((faceID!==5&&faceID!==8)||y<=321||z<=649||y>=718)return [x,y,z]
  const h=Math.abs(x), side=Math.sign(x)
  const weight=smooth(321,359,y)*smooth(649,776,z)*smooth(718,691,y)
    *(1-smooth(566,655,y)*smooth(845,808,z))
  if(!weight)return [x,y,z]
  const kei=faceID===8
  const front=smooth(761,848,z)

  // The jaw widens at the angle under the masseter, then tapers early
  // towards a rounded chin. The corners continue back towards the ears.
  const lower=smooth(426,527,y)*smooth(712,816,z-.36*(y-556))
  const cheek=pad((h-118)/47,(y-473)/44)
  const hollow=pad((h-111)/47,(y-540)/54)
  const corner=pad((h-117)/42,(y-586)/49)
  const tip=pad(x/51,(y-636)/33)*front
  const jaw=.044-.009*smooth(488,568,y)+.016*smooth(540,593,y)
    +.157*smooth(587,667,y)+.181*smooth(631,684,y)
  let dx=x*(jaw*lower+.012*cheek-.003*hollow+.006*corner)
  let dy=lower*(2.49+10.55*smooth(512,650,y)-4.62*smooth(611,671,y))+1.2*corner
  let dz=8.12*tip+1.38*corner+1.82*cheek-3.28*hollow-1.36*front*pad(x/42,(y-611)/11.8)

  // The undercut climbs behind the chin. This plane keeps the cheek
  // and chin volume off the throat and its normal sharing neighbours.
  const plane=758+90*smooth(527,635,y)
  const relief=smooth(330,354,y)
  // A broad fade across the masseter leaves room for the live volume controls.
  const mask=smooth(plane,plane+82,z)*relief
  if(mask>0){
    // Reserve the underside of the jaw for the nape. The chin has a
    // short flat foot and a straight rise into the cheek on either side.
    const shelf=pad((h-137)/39,(y-425)/45)
    const base=smooth(544,625,y)
    const chin=smooth(595,663,y),foot=smooth(635,684,y)
    const sweep=kei?-.034+.018*base+.026*chin+.098*foot:-.029-.039*base+.165*chin+.38*foot
    dx+=mask*(x*(sweep*smooth(424,494,y)-(kei?.014:.004)*hollow-.017*cheek+.071*pad((y-649)/39))-side*1.21*shelf)
    dy+=mask*((kei?5.12:.61)*smooth(514,656,y)+.99*corner-3.19*pad(x/46,(y-663)/24)
        +(kei?1.62:5.13)*pad((h-66)/57,(y-648)/29))
    dz+=mask*((kei?4.31:5.24)*tip+.37*hollow-1.09*cheek+1.99*pad(x/51,(y-613)/20))
  }

  // Carry the cheekbone into the angle of the jaw as one continuous
  // line in three-quarter views, even on the fitted shoulder rig.
  if(!kei&&y>418){
    const plane=smooth(418,463,y)*relief*smooth(758+94*smooth(535,636,y),855+54*smooth(535,636,y),z)
    const angle=pad((h-118)/44,(y-580)/57)
    const padHigh=pad((h-105)/58,(y-495)/44)
    dx-=plane*side*(2.14*angle+1.61*padHigh)
    const cheekLine=pad((h-129)/41,(y-506)/31)
    dx-=plane*side*(2.86*cheekLine-1.95*pad((h-115)/41,(y-548)/34))
    dz-=plane*(1.82*cheekLine-1.54*pad((h-116)/48,(y-541)/34))
    dy-=plane*(2.34*angle+6.8*pad(x/42,(y-668)/19))
    // Keep the photographer's chin behind his lower lip. Ease the
    // central bulge into a straighter plane above the turn of the jaw.
    const chinFace=smooth(600,617,y)*pad(x/54,(y-631)/22)
    dz+=plane*(1.81*angle-4.28*padHigh+1.04*tip-7.1*chinFace)
  }

  if(y<539&&front>0){
    // One near-affine meridian carries the lashes, lid and outer edge of
    // the lens. The small turn at each end keeps the wet margin rounded
    // as the upper lid closes over it.
    const a=(h-89.1)/43.7
    const u=Math.abs(a)<.96?a:Math.sign(a)*(.96+.24*Math.tanh((Math.abs(a)-.96)/.24))
    const aperture=kei?.224:.224
    const eyeX=-side*(kei?5.48+5.68*u:9.84+5.14*u)
    const a1=Math.min(1,Math.max(-1,a))
    const d=y-(429.635-9.265*a1+8.25*(1-a1*a1))
    const turn=.32*d*pad(d/.82)*smooth(.9,.996,Math.abs(a))
    const section=y<452?y-425:27+15*Math.tanh((y-452)/15)
    const eyeY=(kei?-5.64:-4.43)-aperture*section+(kei?1.46:2.6)*u-.7*u*u+turn
    const eyeZ=(kei?-1.82:-2.86)+(kei?1.67:2.81)*u+1.32*u*u
    const orbit=front*smooth(10,40,h)*smooth(180,135,h)*smooth(361,401,y)*smooth(530,453,y)
    const contact=h>12&&h<159&&y>374&&y<483?
      front*smooth(12,42,h)*smooth(159,134,h)*smooth(383,398,y)*smooth(483,452,y)*smooth(29,6,z-orb(x,y)):0
    const arch=367.86+.00242*(h-111)**2+.00388*Math.max(0,h-115)**2
    const ridge=front*pad((y-arch)/29)*smooth(10,30,h)*smooth(174,144,h)
    const axisY=kei?357.87+.00257*(h-96)**2+.00421*Math.max(0,h-113)**2:
      358.68+.00448*(h-85)**2+.00231*Math.max(0,h-110)**2
    const brow=(axisY-arch)+(y-arch)*(kei?-.119:.076)
    const bone=2.21*pad((h-65)/54,(y-380)/33)-1.33*pad((h-89)/49,(y-451)/17)
    let browY=ridge*(brow-(kei?1.1+2.73*pad((h-92)/44):1.31+1.91*pad((h-86)/48))*side)
    let browZ=front*bone+.94*ridge
    // Retain the skull cap and its normal field at the hairline.
    if(relief<1){
      const cap=375.9+.103*(104-h)+.00511*Math.max(0,h-106)**2+4.5*pad((h-31)/14)
      const arch0=front*pad((y-arch)/21.25)*smooth(10,30,h)*smooth(170,148,h)
      const tilt=(cap-arch)+(y-arch)*(.066-.112*smooth(68,135,h))
      const bone0=4.46*pad((h-65)/54,(y-382)/29)-2.23*pad((h-82)/46,(y-457)/12)
      browY=mix(arch0*(tilt-(.68+2.25*pad((h-92)/39))*side),browY,relief)
      browZ=mix(front*bone0+2.2*arch0,browZ,relief)
    }

    dx=mix(dx+orbit*eyeX-side*(kei?2.2:2.2+.125*Math.max(0,h-81))*ridge*relief,eyeX,contact)
    dy=mix(dy+orbit*eyeY+browY,eyeY,contact)
    dz=mix(dz+orbit*eyeZ+browZ,eyeZ,contact)
  }

  // A narrow transition behind the mouth leaves the nape fixed, even in speech.
  const muzzle=relief*smooth(848,883,z)
  if(front>0&&h<121){
    // A longer, more prominent bridge in profile distinguishes Kei from
    // the photographer even without a change of hairstyle or colour.
    const bridge=pad(x/31,(y-431)/46)
    const dorsum=pad(x/27,(y-463)/36)
    const ala=pad(x/42,(y-522)/22)
    const nose=pad(x/38,(y-502)/31)
    dx+=x*front*(mix(.187,kei?.042:-.116,muzzle)*ala+mix(.145,kei?.082:.017,muzzle)*bridge)
    dy+=front*mix(7.53,kei?7.63:.19,muzzle)*nose
    dz+=front*(mix(5.27,kei?5.58:1.19,muzzle)*bridge+mix(12.3,kei?16.89:3.49,muzzle)*dorsum+mix(.76,kei?12.17:-6.38,muzzle)*nose)
  }

  if(front>0&&y>486){
    const lips=pad(x/83,(y-577)/45)*smooth(486,529,y)
    const line=pad(x/55,(y-578)/31)
    const lowerLip=pad(x/31,(y-592)/14)
    const smile=pad((h-48)/23,(y-574)/19)
    dx+=x*front*(mix(.106,kei?.16:.273,muzzle)*lips+mix(.153,.122,muzzle)*pad(x/31,(y-589)/37))
    const roll=.74*pad(x/8.2,(y-576)/9)-.84*pad((h-14)/8.61,(y-577)/11)
      +.49*pad((h-34)/9,(y-576)/13)
    dy+=front*(lips*(1.81-.271*(y-576))-smile*(2.46+2.43*side)-1.12*lowerLip
      -2.81*pad(x/24,(y-599)/10.37)+.17*roll)
    dy+=muzzle*(lips*((kei?-.83:-5.3)-(kei?.043:.128)*(y-576))+smile*((kei?1.11:-4.13)+1.23*side)-(kei?1.72:2.97)*lowerLip)
    if(!kei)dz-=muzzle*(2.36*line+3.16*lowerLip)
    dz+=front*(-.92*line-mix(1.28,2.61,muzzle)*lowerLip-1.94*smile-1.31*pad((h-58)/8,(y-573)/11))
  }

  return [x+dx*weight,y+dy*weight,z+dz*weight]
}

/** Sculpt once after performanceKeys and before the mesh is mounted. */
export function headshape(g:T.BufferGeometry,part:string,faceID:number):void {
  const p=g.getAttribute('position') as T.BufferAttribute
  if(!g.hasAttribute('drawing'))g.setAttribute('drawing',p.clone())
  if((faceID!==5&&faceID!==8)||part==='Collar'||g.userData.pilotSculpt)return
  // Three geometry clones share userData until one reassigns it.
  g.userData={...g.userData,pilotSculpt:true}
  const drawing=g.getAttribute('drawing') as T.BufferAttribute
  // Seat the final few millimetres of the lower dental arch against
  // the inner cheek on the wider jaw. Its biting edge stays mobile.
  const arch=part==='Palate'?g.getAttribute('atlas'):undefined
  const map=(x:number,y:number,z:number,index:number)=>{
    const h=Math.abs(x)/mm
    if(arch?.getX(index)===1)x+=mm*Math.sign(x)*3.84*smooth(33.7,44.7,h)
    const v=headPoint(x/mm,pivot[1]-y/mm,pivot[2]+z/mm,faceID)
    v[0]*=mm
    v[1]=(pivot[1]-v[1])*mm
    v[2]=(v[2]-pivot[2])*mm
    return v
  }
  const original=drawing.array
  for(let j=0;j<original.length;j+=3){
    const v=map(original[j],original[j+1],original[j+2],j/3)
    p.array[j]=v[0];p.array[j+1]=v[1];p.array[j+2]=v[2]
  }
  p.needsUpdate=true
  fitNormals(g)
  // Arc is a corrective delta at half closure. Mapping it as a separate
  // expression would miss the lid at the midpoint of the new eyelid path.
  const keys=g.morphAttributes.position??[],normals=g.morphAttributes.normal??[]
  if(keys.length){
    const neutral=g.getAttribute('normal').array
    const tilt=new Float32Array(p.array.length)
    const ids=g.index!.array
    const displaced=new Float32Array(p.array.length)
    const pairs=keys.map(k=>k.name.startsWith('Arc.')?
      keys.findIndex(b=>b.name==='Blink.'+k.name.slice(4)):-1)
    const lids=keys.map((k,i)=>pairs.includes(i)?k.array.slice():undefined)
    const morph=(key:number)=>{
      const target=keys[key],offset=target.array
      const full=pairs[key],blink=lids[full]
      const moved=blink?keys[full].array:undefined
      displaced.set(p.array)
      for(let j=0;j<original.length;j+=3){
        const x=offset[j]+.5*(blink?.[j]??0)
        const y=offset[j+1]+.5*(blink?.[j+1]??0)
        const z=offset[j+2]+.5*(blink?.[j+2]??0)
        if(x===0&&y===0&&z===0&&(!blink||!(blink[j]||blink[j+1]||blink[j+2])))continue
        const v=map(original[j]+x,original[j+1]+y,original[j+2]+z,j/3)
        if(target.name==='Speak'){
          // Follow the lower lip's roll into an open vowel. Releasing
          // its sides evens out the arc without lifting the dental line.
          const u=Math.abs(v[0])/mm, h=pivot[1]-v[1]/mm
          if(u<69&&h>569&&h<665){
            const depth=smooth(889,915,pivot[2]+v[2]/mm)
            const side=1.52*pad((u-27)/16.2,(h-591)/10)
            const centre=3.47*pad(u/28,(h-616)/16)
            v[1]+=mm*depth*(centre-side)
            // The pilot sculpt compresses the resting lower lip. As the
            // jaw drops, carry the outer roll with the seam so the centre
            // doesn't stretch into a point. Leave the teeth and gap alone.
            const y=pivot[1]-original[j+1]/mm
            if(part.endsWith('facial loops')&&y>577&&y<634){
              const skin=pad(u/34)*smooth(912,930,pivot[2]+original[j+2]/mm)
              const roll=skin*smooth(577,597,y)*smooth(634,599,y)
              v[1]+=mm*roll*(faceID===5?8.9:7.2)
              v[2]-=mm*skin*3.6*smooth(577,590,y)*smooth(610,591,y)
            }
          }
        }
        for(let a=0;a<3;a++){
          const k=j+a
          const lid=.5*(moved?.[k]??0)
          offset[k]=v[a]-p.array[k]-lid
          displaced[k]=p.array[k]+offset[k]+lid
        }
      }
      target.needsUpdate=true
      if(!normals[key])return
      // Accumulate the same area-weighted normals as the base mesh. Avoid
      // resetting and reading three temporary BufferAttributes per face.
      tilt.fill(0)
      for(let j=0;j<ids.length;j+=3){
        const a=ids[j]*3,b=ids[j+1]*3,c=ids[j+2]*3
        const ax=displaced[a]-displaced[b],ay=displaced[a+1]-displaced[b+1],az=displaced[a+2]-displaced[b+2]
        const cx=displaced[c]-displaced[b],cy=displaced[c+1]-displaced[b+1],cz=displaced[c+2]-displaced[b+2]
        const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax
        tilt[a]+=x;tilt[a+1]+=y;tilt[a+2]+=z
        tilt[b]+=x;tilt[b+1]+=y;tilt[b+2]+=z
        tilt[c]+=x;tilt[c+1]+=y;tilt[c+2]+=z
      }
      const ordinary=normals[key].array,lid=normals[full]?.array
      for(let j=0;j<tilt.length;j+=3){
        const x=tilt[j],y=tilt[j+1],z=tilt[j+2]
        const inverse=1/(Math.sqrt(x*x+y*y+z*z)||1)
        for(let k=j;k<j+3;k++)ordinary[k]=Math.fround(tilt[k]*inverse)-neutral[k]-.5*(lid?.[k]??0)
      }
      normals[key].needsUpdate=true
    }
    for(let i=0;i<keys.length;i++)if(pairs[i]<0)morph(i)
    for(let i=0;i<keys.length;i++)if(pairs[i]>=0)morph(i)
  }
  // Use the reshaped cornea itself as the local paint chart. The lamp
  // stays level and the iris rises under a relaxed upper eyelid.
  if(part.startsWith('Cornea.')){
    const kei=faceID===8
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)/mm, y=pivot[1]-p.getY(i)/mm
      const dx=Math.abs(x)-(kei?81.24:75.39),dy=y-(kei?418.22:419.88)
      const w=1-smooth(1.53,2.87,Math.hypot(dx/18.82,dy/19.26))
      drawing.setX(i,mix(drawing.getX(i),mm*Math.sign(x)*(83.8+dx*(kei?1.083:1.096)),w))
      drawing.setY(i,mix(drawing.getY(i),mm*(pivot[1]-422.82-dy*(kei?1.265:1.229)),w))
    }
    drawing.needsUpdate=true
  }
  if(faceID===5&&part.endsWith('brows and lashes')){
    const ink=g.getAttribute('pigment'),atlas=g.getAttribute('atlas')
    for(let i=0;i<p.count;i++){
      const brow=atlas.getX(i)>2.9
      const tone=brow?.156:atlas.getX(i)===1?.089:.284
      const k=brow?.052:.21
      ink.setXYZ(i,mix(tone,ink.getX(i),k),mix(.63*tone,ink.getY(i),k),mix(.542*tone,ink.getZ(i),k))
    }
    ink.needsUpdate=true
  }
  if(part.endsWith('facial loops')){
    const atlas=g.getAttribute('atlas'),ink=g.getAttribute('pigment')
    for(let i=0;i<p.count;i++){
      const x=drawing.getX(i)/mm, y=pivot[1]-drawing.getY(i)/mm, z=pivot[2]+drawing.getZ(i)/mm
      if(y<376||z<786||(y>664&&(z<851||y>668.9)))continue
      const h=Math.abs(x)
      const fall=smooth(786,860,z)
      const blush=pad((h-105)/49,(y-488)/31)+.59*pad(x/52,(y-505)/24)
      const socket=pad((h-80)/52,(y-457)/13)+.72*pad((h-64)/46,(y-387)/19)
      const wind=smooth(539,617,y)*(1-smooth(639,667,y))*(1-.64*pad(x/39,(y-581)/26))
      if(Math.abs(atlas.getX(i))>1)continue
      const warm=atlas.getX(i)===0&&atlas.getY(i)>0?.023*smooth(.52,.78,ink.getX(i))*smooth(.73,.44,atlas.getY(i))*smooth(.125,.284,atlas.getY(i)):0
      const r=warm+fall*(.011*blush-.033*socket-.036*wind)
      const tg=1.31*warm+fall*(-.014*blush-.037*socket-.022*wind)
      const b=1.04*warm+fall*(-.002*blush-.019*socket+.006*wind)
      // Warm the outer temple and jaw without tinting the neck join.
      const wash=smooth(848,884,z)
      const uplight=pad((h-137)/42,(y-420)/55)
      const red=wash*(.023*socket+.029*wind+.001*blush+.017*uplight)
      const amber=wash*(.018*socket+.014*wind+.004*blush+.006*uplight)
      const blue=wash*(.004*socket-.028*wind-.008*blush-.005*uplight)
      // Small clusters sit in the rest drawing, so they travel with
      // a smile and never crawl across an animated cheek.
      const n=atlas.getY(i)
      const dust=y>=457&&y<511&&wash?(faceID===8?
        .075*pad((x-79)/2.44,(y-477)/2.24)+.053*pad((x-88)/2.21,(y-485)/2.13):
        .11*pad((x-99)/2.65,(y-481)/2.39)+.099*pad((x-114)/2.19,(y-488)/2.1)+.091*pad((x-107)/1.78,(y-478)/2.29)
       +.149*pad((x+91)/2.13,(y-482)/2.4)+.123*pad((x+106)/2.51,(y-479)/2.15)+.099*pad((x+83)/1.93,(y-492)/2.19)
       +.081*pad((x+39)/1.97,(y-473)/2.04)+.109*pad((x-48)/2.1,(y-476)/2.06)):0
      const lip=atlas.getX(i)===0&&n!==0?smooth(.46,.71,ink.getX(i))*smooth(.02,.27,Math.abs(n)):0
      // The short shadow under the photographer's chin rolls over
      // the edge in profile. Keep the underside clear of the neck.
      let stubble=0
      if(faceID===5&&y>599&&wash>0){
        const t=x*(.94-.0019*(y-638))+.131*(y-641)+.91*Math.sin(1.8*y+.33*x)
        const grain=Math.sin(.183*t+1.14*Math.sin(.827*t))*.53+.39*Math.sin(2.19*t+.844)+.08*Math.sin(7.13*t)
        const edge=650+.00081*h*h-5.2*pad(h/21)-10.2*pad((h-51)/16)
        const growth=smooth(edge-8.21,edge+9.4,y+7.44*grain)
        const stroke=smooth(828,905,z)*smooth(103,64,h)
        stubble=wash*stroke*(.09*smooth(612,649,y)+growth*(.57+.22*grain))
      }
      // Follow the actual vermilion border inward to a narrow line,
      // leaving the wet return and the inside of the mouth alone.
      const rim=faceID===5&&atlas.getX(i)===0&&n!==0&&h<61?
        smooth(560,571,y)*smooth(603,580,y)*smooth(.839,1.011,Math.abs(n)+.0071*h):0
      const reduce=lip*(faceID===5?.86:0)
      ink.setXYZ(i,
        mix(mix(ink.getX(i)+r+red+.039*lip-.54*stubble-dust,.881,reduce),.17,rim),
        mix(mix(ink.getY(i)+tg+amber+.05*lip-.31*stubble-.91*dust,.57,reduce),.078,rim),
        mix(mix(ink.getZ(i)+b+blue+.025*lip-.186*stubble-.74*dust,.421,reduce),.043,rim))
    }
    ink.needsUpdate=true
  }
  if(g.boundingBox)g.computeBoundingBox()
  if(g.boundingSphere)g.computeBoundingSphere()
}
