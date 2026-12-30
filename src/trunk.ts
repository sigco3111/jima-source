import type {BufferAttribute,BufferGeometry} from 'three'

type Frame={name:string,scale:number,hip:number,build?:number,fullness?:number}
const {abs,min,max,exp}=Math
const bell=(x:number)=>exp(-x*x)
const spot=(x:number,y:number)=>exp(-x*x-y*y)
function ease(a:number,b:number,x:number){
  const t=min(1,max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

/** A broad, continuous run from lower ribs to upper thigh. Measure
 * the rest pattern before adjusting proportions, so fitting from either end
 * of a slider applies the same field to the same body points. */
export function pilotTrunk(g:BufferGeometry,fit:Frame,rest:BufferAttribute,use:number[],f:Frame){
  if(f.name!=='Isao')return
  const {position,atlas}=g.attributes
  const mm=.001*f.scale
  const ids:number[]=[],delta:number[]=[]
  // h measures from the hip pivot in the neutral pattern's millimetres.
  // The arm channel is encoded at -2 minus its weight in the atlas.
  for(let i=0;i<use.length;i++){
    const j=use[i],h=(rest.getY(j)-f.hip)/mm
    if(h<=-254||h>=303||atlas.getX(i)<-2.02)continue
    const x0=rest.getX(j)/mm,x=abs(x0),z=rest.getZ(j)/mm
    const fade=ease(303,245,h)*ease(-254,-199,h)
    const wall=ease(0,124,x),front=ease(-14,69,z),back=ease(-9,-82,z)
    const side=x0<0?-1:1
    // Continue the ribcage below the chest. Let the lower oblique
    // turn in gently where the elastic compresses it above the iliac crest.
    const taper=10.91*bell((h-176)/84)+2.42*bell((h-123)/51)
    const contour=1.97*bell((h+11)/46)-5.04*bell((h+151)/78)
    const ridge=ease(23,109,x)*ease(-38,40,z)
    const hip=4.03*bell((h-11)/62)-3.59*bell((h+55)/26)
    const dx=wall*(taper+contour)+ridge*hip
    const abdomen=4.29*bell((h-181)/75)-3.71*bell((h-84)/45)
    const lumbar=10.5*bell((h-166)/78)-3.68*bell((h-41)/45)
    const flank=.8*spot((x-88)/26,(h-161)/51)
    // The upper leg emerges beneath one continuous pelvic shelf.
    // Round the contour over the front fold, rolling back to the
    // quadriceps instead of pinching into the very top of the thigh.
    const drape=18.45*bell((h+14)/58)+7.18*bell((h+90)/56)
    const bridge=spot((h-2)/49,(x-95)/53)
    const tendon=spot((h+58)/24,(x-119)/51)
    const seat=7.55*spot((h+43)/54,(x-63)/71)+2.62*spot((h+13)/39,(x-51)/34)
    const dz=front*(abdomen+flank+drape+3.87*bridge-10.17*tendon-1.07*bell((h+164)/45))-back*(lumbar+seat)
    // Lower the shared gusset under the joint. Taper the displacement
    // toward the outside and leave a slight dip at the belt centre.
    const center=bell(x/104)
    const dy=-(9.5+15.1*center)*ease(71,-24,h)*ease(-192,-48,h)+2.07*front*bell(x/75)*bell((h-84)/56)
    ids.push(i*3)
    delta.push(mm*fade*side*dx,mm*fade*dy,mm*fade*dz)
  }
  const points=Uint32Array.from(ids),field=Float32Array.from(delta),p=position.array
  return ()=>{
    // At high fullness on a broad build the existing hip already fills
    // the gap under the resting forearm. Preserve this clearance while
    // retaining the front and back contours through a seated bend.
    const b=fit.build??0,m=fit.fullness??0
    const room=1-ease(.1,.936,m*ease(-.31,.966,b))
    const wide=room*(1+.12*b-.13*m)-.21*(1-room)
    const deep=(.8+.2*room)*(1+.113*b-.08*m),drop=.88+.12*room
    for(let j=0,k=0;j<points.length;j++,k+=3){
      const i=points[j]
      p[i]+=field[k]*wide
      p[i+1]+=field[k+1]*drop
      p[i+2]+=field[k+2]*deep
    }
  }
}
