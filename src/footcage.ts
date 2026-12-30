import type {Cage} from './form.ts'
import type {Fit,Joint} from './people.ts'
import {TAU,mix,smooth} from './math.ts'
import {V} from './shape.ts'

const {sin,cos,abs,max,min,PI}=Math

export function barePivot(a:number,f:Fit){
  return .001*(a>0?(f.name==='Isao'?158.13+3.88*a:154.76+3.79*a):
    f.name==='Isao'?-17.17+a*(159.49+488.71*a):-16.8+a*(153.77+465.13*a))
}

/** Bare feet roll on the heel and then on the toe pad, both inside the
 * boot sole. These pitch-dependent pivots (mm) bound the subdivided
 * contact surface within 0.05 mm over the full walking cycle. Keep the
 * swing height and compensate both axes of the original boot motion. */
export function plantBareFoot(step:{pitch:number,lift:number,roll:number},f:Fit){
  const a=step.pitch
  if(!a)return
  const shift=(barePivot(a,f)-(a>0?.161:-.072))*f.scale
  step.lift+=shift*sin(a)
  step.roll+=shift*(1-cos(a))
}

// Cross-sections turn from shin to forefoot. The dorsal and plantar
// rails are independent so the Achilles, heel pad and instep take their
// own curves. Values in mm are relative to the ankle's vertical axis.
type Rail=[number,number,number,number,number,number,number,string?]
const sections:Rail[]=[
  // top Y,Z / bottom Y,Z / half width / centre X / circumference
  [76.8,43.5,73.2,-45.8,30.8,-.66,16],
  [74.5,47.1,64.4,-46.7,29.8,-.39,16,'Malleoli'],
  [72.6,51.5,53.4,-49.8,28.9,.25,16],
  [70.4,57.3,40.4,-54.8,28.6,.83,16],
  [67.2,64.1,24.3,-58.4,29.1,1.53,16],
  [63.5,70.6,10,-56.1,29.8,2.01,16,'Heel'],
  [59.5,77.3,1.7,-48.3,30.3,2.76,16],
  [55.5,83.8,0,-36.4,30.6,3.51,16],
  [51.4,90.3,0,-19.7,30.9,4.34,16],
  [47.5,96.5,0,-1.1,31.1,4.7,24],
  [43.8,102.2,3.3,19.2,33.7,4.22,24],
  [41.1,107.7,8.3,39.4,36.4,3.64,24,'Arch'],
  [39.3,112.9,7.6,59.3,39.8,1.65,32],
  [37.1,117.9,2.9,77.6,43.5,-1.66,32],
  [35.6,123,0,94.4,46.6,-3.37,32,'Metatarsals'],
]
const bell=(q:number)=>Math.exp(-q*q)

// Dimensions are in the same pattern space as the lower leg. The fit in
// form.ts subsequently narrows the upper foot and rolls the medial arch.
const seams=[-52.5,-25.9,-6.8,10.2,25.6,39.6]
const crease=[151.2,155.7,152.6,146.8,139.2,133.4]
const toes=[
  // root Z, tip Z, half width, nail crown, joint height, drift X
  [154,184.6,13.01,19.8,24.2,1.82],
  [154.4,181.1,9.31,15.5,20.4,1.76],
  [150.2,174.5,8.29,14.3,18.7,1.31],
  [144.1,164.8,7.44,13.3,17.3,.64],
  [136.8,152.4,6.51,11.9,15.8,-.32],
]

// Keep the number and order of the loops fixed. Their density follows
// the knuckle, the nail bed and the underside of each pressure pad.
const stations=[
  // run, girth, dorsal height, pad centre, pad rim, nail width factor
  [.159,.993,1.119,.103,.223,0],
  [.278,1.002,1.164,.138,.284,0],
  [.365,.982,1.135,.086,.228,0],
  [.459,.963,1.071,.039,.154,0],
  [.523,.952,1.021,.006,.05,.43],
  [.585,.968,1.028,0,0,.826],
  [.704,.983,.995,0,0,1],
  [.807,.932,.921,0,0,.978],
  [.881,.822,.806,.043,.105,.831],
  [.934,.639,.675,.137,.206,.297],
  [.978,.36,.531,.262,.315,0],
]
export function footCage(c:Cage,f:Fit,s:number,foot:Joint,ring:number[]){
  const unit=.001*f.scale
  const breadth=(c.positions[ring[4]].x-foot.rest.x)*s/unit-28.1
  const place=(x:number,y:number,z:number)=>c.vertex(V(foot.rest.x+s*x*unit,y*unit,z*unit),[[foot,1]])
  // Start on the medial rim. Each bend in the path keeps the same
  // dorsal, lateral, plantar and medial landmarks.
  let current=ring.map((_,i)=>ring[(i+13)%16])
  for(const [j,[top,zTop,bottom,zBase,half,offset,n,label]] of sections.entries()){
    const poles=n===current.length?[]:n===24?[1,5,9,13]:[3,7,15,19]
    const centers=poles.map((i,k)=>i+2*k+1)
    const flat=smooth(6,15,j)
    const next=Array.from({length:n},(_,i)=>{
      const t=(i-n/4+1)*4/n
      const a=TAU*t*.25,r=sin(a),v=cos(a)
      const u=t<=1?t:2-t,x=mix(r,u,.68*flat)
      const edge=abs(u)
      const h=mix(v,Math.sign(v)*Math.sqrt(max(0,1-u*u)),.62*flat)
      const roll=.5+.5*h
      const heel=smooth(2,6,j)
      const pad=.062+.117*bell((j-7.7)/1.64)+.059*bell((j-14)/1.22)
      const height=mix(roll,max(0,(roll-pad)/(1-pad)),heel)
      let z=mix(zBase,zTop,roll)-9.7*u*flat
      // Paired diamonds increase the circumference on the broad, low
      // flexion surfaces of the arch. Their tips turn away from the pad.
      if(centers.length){
        const k=min(...centers.map(center=>abs(center-i)))
        const advance=mix(6.4,1.53,roll)
        z+=(k===0?1:k===1?-.38:0)*advance
      }

      // The outside ankle bone sits lower and further back. The Achilles
      // tightens above the calcaneus and fans out where it meets the pad.
      const inside=max(0,-x),outside=max(0,x),back=max(0,-v),up=max(0,v)
      const insideBone=bell((j-.35)/1.06),outsideBone=bell((j-1.24)/1.54)
      const tendon=bell((x-.041)/.31)*back*smooth(4.22,.25,j)
      const groove=bell((j-1.86)/1.62)*bell((back-.606)/.335)
      z+=3.2*insideBone*inside**4-6.65*outsideBone*outside**4-3.16*tendon+1.01*groove
      const bone=inside**4*insideBone*4.32+outside**4*outsideBone*6.01
      const arch=smooth(-8,41,z)*smooth(107,54,z)
      const rise=arch*(19.3*inside-5.88*outside)*(1-height)
      const ridge=6.42*smooth(1,6,j)*smooth(14,9,j)
      const outsidePad=bell((j-11.7)/1.51)*outside**4
      const width=half+breadth*smooth(4,0,j)+bone-6.68*groove-arch*inside*5.21+outsidePad*.71
      const waist=.68*bell((j-4.47)/1.85)*back*edge
      const y=mix(bottom,top,height)+rise-ridge*x*up+waist-1.86*outsidePad

      // The extensor lines travel from the shin across the higher,
      // medial half of the dorsum, then spread toward the individual rays.
      const fan=smooth(4,15,j)
      const crest=bell((u+.241+.259*fan)/.119)
      const slip=bell((u+.041+.101*fan)/.093)
      const third=bell((u-.138)/.088)
      const flex=up**2*(2.94*crest+1.79*slip+1.16*third)
      const cuneiform=bell((j-5.4)/2.81)*bell((u+.437)/.295)
      const bump=flex*(.42+.58*smooth(1,9,j))+1.71*cuneiform
      const slope=bell((j-8.46)/1.98)*bell((u+.356)/.271)*up
      z+=bump*(1-.73*heel)+2.51*slope
      return place(offset+width*x,max(0,y+bump*(.5+.5*heel)+1.29*slope),z)
    })
    if(label)c.name(label+' '+s,next)
    let k=0
    for(let i=0;i<current.length;i++){
      if(poles.includes(i)){
        c.quad(current[i],next[k+2],next[k+1],next[k])
        k+=2
      }
      c.quad(current[i],current[(i+1)%current.length],next[(k+1)%n],next[k])
      k++
    }
    current=next
  }

  // Each pair of toes meets across two recessed web faces. Top and
  // bottom continue into the ball of the foot as one 32-edge loop.
  const top:number[]=[],sole:number[]=[],side:number[][]=[]
  for(const [i,[z,,,,high]] of toes.entries()){
    const x=(seams[i]+seams[i+1])*.5
    side.push([])
    for(let j=0;j<3;j++){
      if(j===1){
        top.push(place(x,high,z-.72))
        sole.push(place(x,3.16-.24*i,z+.35))
        continue
      }
      const a=i+j/2,sign=j-1
      const d=crease[a],outside=a===0||a===5
      const u=seams[a]-sign*(outside?2.37:1.72)
      top.push(place(u,high*.825,d-.65))
      sole.push(place(u,5.92-.312*i,d+.07))
      side[i].push(place(seams[a]+sign*(outside?1.08:-.82),high*.546,d+(outside?.91:1.37)))
    }
    if(i>0){
      const j=3*i,l=side[i-1][1],r=side[i][0]
      c.quad(top[j-1],top[j],r,l)
      c.quad(l,r,sole[j],sole[j-1])
    }
  }
  const fold=[...top,side[4][1],...sole.slice().reverse(),side[0][0]]
  c.name('Toe creases '+s,fold)
  let prev=current
  for(const t of [.31,.58,.793]){
    const row=current.map((id,j)=>{
      const p=c.positions[id].clone().lerp(c.positions[fold[j]],t)
      const i=j<15?j:30-j
      const u=(i-7)/8
      // The dominant head forms the inner shoulder of the ball. Its pad
      // bears weight in the folded-leg pose as well as under the arch.
      const swell=sin(t*PI)
      const head=bell((u+.718)/.203)
      const outside=bell((u-.811)/.165)
      p.x+=s*unit*swell*(u<0 ? 5.04*u : 1.11*u)
      if(j<15){
        const crest=i%3===1 ? 1 : 0
        const cap=2.61*head+1.83*outside
        p.y+=unit*(swell*(cap-.65)+crest*(1.76+.79*t)-1.56*bell((t-.807)/.19))
      }
      if(j>15&&j<31){
        const sulcus=bell((u+.448)/.144)
        const edge=max(0,abs(u)-.69)
        const toe=smooth(.414,.898,t)*(i%3===1?1.64:3.31)
        p.y=unit*max(0,16.11*edge+1.89*sulcus*swell+toe-.424)
      }
      return c.vertex(p,[[foot,1]])
    })
    c.band(prev,row)
    prev=row
  }
  c.band(prev,fold)

  for(const [i,[start,end,r,height,,drift]] of toes.entries()){
    const x=(seams[i]+seams[i+1])*.5
    const j=i*3
    let border=[top[j+1],top[j+2],side[i][1],sole[j+2],sole[j+1],sole[j],side[i][0],top[j]]
    const name=(i===0?'Hallux':'Toe '+(i+1))+' '+s
    c.name(name,border)
    const web=border.map(id=>c.positions[id].z/unit-start)
    for(const [row,[t,w,crest,pad,edge,nail]] of stations.entries()){
      const toe=Array.from({length:8},(_,a)=>{
        const side=a<4 ? 1 : -1
        const q=min(a,8-a)
        const bend=bell((t-.336)/.112)
        const pressure=smooth(.387,.641,t)*smooth(1.014,.823,t)
        const turn=smooth(.12,.899,t)
        const tipBlend=smooth(.86,.974,t)
        const spread=q===2 ? 1 : q===1 ? .812-.162*nail+.043*tipBlend :
          q===3 ? mix(.773-.202*pressure,.841-.113*pressure,tipBlend) : 0
        const dx=r*w*spread*side
        const cork=(i===0?-.27:.17*i)*bell((t-.36)/.267)-(.23+i*.24)*smooth(.724,1,t)
        // The crown sits between two softer nail folds. The proximal
        // and distal edges follow different arcs on the same skin loop.
        const yTop=crest*height+(i===0?-.59:.78)*bend
        const roof=q===1 ? height*(.174-.106*nail-.07*tipBlend)+side*(i===0?-.66:.43+.188*i)*nail : 0
        const y=q<2 ? yTop-roof : q===2 ? mix(height*pad,yTop,.46) : height*(q===3?edge:pad)
        const tip=sin(PI*t)
        const slant=(.043+.061*i)*dx*tip
        const crown=q===0 ? mix(-.52,.58,smooth(.535,.881,t))*nail : 0
        const z=mix(start,end,t)+web[a]*(1-t)*smooth(.899,.315,t)-slant+crown
        return place(x+dx+drift*turn+cork,max(0,y),z)
      })
      if(row===2)c.name(name+' joint',toe)
      for(let h=0;h<8;h++){
        const k=(h+1)%8
        const polish=(h===0||h===7)&&row>=5&&row<=8
        c.quad(border[h],border[k],toe[k],toe[h],polish?'nail':'skin')
      }
      border=toe
    }
    const tip=place(x+drift-.23-i*.24,.397*height,end)
    for(let h=0;h<8;h+=2)c.quad(border[h],border[h+1],border[(h+2)%8],tip)
  }
}
