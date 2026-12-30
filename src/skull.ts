import {Surface,curve,pad,lerp3,type XYZ} from './surface.ts'
import {clamp,mix,smooth} from './math.ts'

const {sin,cos,abs,max,min,PI,pow,hypot,sqrt}=Math
//    y   lateral  facial plane   z at temple   occiput    undercut
// Measured without the projected ears, bridge, lips, or the throat.
const section=[
 [143,  0, 735,735,735,143],
 [144, 18, 753,735,718,144],
 [147, 38, 775,735,694,147],
 [152, 57, 795,735,670,152],
 [161, 80, 823,735,642,161],
 [178,109, 855,735,611,178],
 [198,132, 883,735,585,198],
 [221,151, 905,734,564.5,221],
 [249,167, 924,733,546.5,249],
 [276,178, 937,731,535,276],
 [309,185, 945,729,524,309],
 [342,186.6, 948.5,727,520,342],
 [371,184.6,948,724,520,371],
 [386,182.6,945,723,521.5,386],
 [404,178.5,937.5,724,524.3,404],
 [420,174.4,931,730,528,420],
 [436,169.94,928,740,533.4,436],
 [452,165.5,927,756,540,452],
 [467,161.65,927.3,774,548,467],
 [479,158.63,928,789,555,479],
 [499,152.9,932,806,568.2,499],
 [519,147.6,935,812,583.4,519],
 [537,142.2,935.6,815,595.8,537],
 [552,136.2,936.8,816,599,552],
 [566,130.96,937.2,818,606,565],
 [577,126.3,936.5,822,614,575],
 [590,119.1,935.3,826,627,583],
 [602,109,932.3,831,650,591],
 [612,99.1,929.4,837,671,597],
 [624,84.6,927.6,845,709,604],
 [637,66.6,927.1,855,747,617],
 [647,50.8,924.7,866,776,630],
 [655,37,920.2,877,800,643],
 [661,26,914.8,887,815,647],
 [666,15.73,907.5,892,838,651],
 [668.2,8.36,901.9,894,862,660],
 [668.8,0,894,894,894,668.8],
]

// Projection of the ridge and the distinct return into the philtrum.
const bridge=[
 [367,948,46],[390,945.1,35],[415,939,26],[426,938,25],[440,939,22],
 [454,944,20],[467,950.5,19.6],[480,960,18.3],[490,970.25,19.1],[498,978.6,20.89],
 [503,980.21,21.99],[508,979.21,21.16],[512,977.37,19.6],[517,973.22,17.41],
 [522,967.25,14.46],[526,961.18,12.56],[530,955.61,11.54],[535,951.17,13.42],
 [542,948.1,18.23],[549,947,20.7],[560,949.1,27],[573,938.7,31],[590,931,30],
]
// Interpolate the crown on sqrt(height). Uniform steps in height
// alone flatten the pole and leave long, faceted meridians at the top.
const vault=section.map(([y,...q])=>[sqrt(y-143),...q])
const crown=(y:number,k:number)=>y<270?curve(vault,sqrt(max(0,y-143)),k):curve(section,y,k)
export const widthAt=(y:number)=>crown(y,1)
/** The crowd portrait samples the same temple, occiput and undercut as the close rig. */
export const skullDepth=(y:number):XYZ=>[curve(section,y,3),crown(y,4),curve(section,y,5)]
const bell=(v:number)=>1-smooth(.87,1,abs(v))

export function faceZ(x:number,y:number){
  const w=max(.0001,widthAt(y)),h=abs(x),u=h/w
  const r=sqrt(max(0,1-u*u))
  const front=crown(y,2),hinge=curve(section,y,3)
  let z=mix(hinge,front,r)
  const temple=pad((y-253)/74)
  // A softly squared temporal plane matches the quarter view while
  // keeping both measured orthographic extrema stationary.
  z+=34.9*r*(1-r)*temple*smooth(149,222,y)
  if(y<265||u>=1)return z
  // The zygomatic arch and the cheek are full even where the outline
  // turns down sharply under them towards the mandible.
  const forehead=pad((y-349)/102)
  const canted=pad((y-426)/49)
  const jaw=pad((y-548)/66)
  let lift=(56.*forehead+26.*canted-14*jaw)*r*(1.-r)
  lift+=1.72*pad((h-81)/44,(y-476)/44)+1.9*pad((h-123)/42,(y-478)/32)
  lift-=2.32*pad((h-67)/46,(y-488)/34)
  lift-=2.84*pad((h-37)/19,(y-449)/31)
  lift+=3.14*pad((h-80)/57,(y-378)/19)
  lift-=14.4*pad((h-88)/50,(y-422)/28)
  lift-=8.3*pad((h-52)/18,(y-425)/36)
  lift+=2.3*pad((h-126)/33,(y-419)/47)
  lift+=r*(1-r)*(51.7*pad((y-481)/66)+29.1*pad((y-395)/36))*smooth(.362,.78,u)
  lift+=2.11*pad(h/61,(y-544)/28)
  lift+=.57*pad(h/25,(y-635)/19)
  lift*=smooth(265,340,y)*(1-smooth(583,666,y))
  z+=lift
  z-=6.38*pad((h-49)/28,(y-573)/19)+2.63*pad((h-48.6)/9,(y-573)/4.62)
  if(y<368||y>577||h>90)return z
  const height=curve(bridge,y)-front
  const width=curve(bridge,y,2)
  const round=pad(h/(width*1.18))*.715+.285*pad(h/(width*1.74))
  // The alar lobe rolls up into the cheek, and has a separate
  // highlight from the tip. Shallow depression where the nostril returns.
  const roll=pad((h-21.04)/9.38,(y-518.1)/11.05)
  const channel=pad((h-31.25)/4.9,(y-518)/11.16)
  const tipWidth=pad((h-9)/13,(y-504)/10)
  const nose=height*round + 13.69*roll-2.33*channel+1.34*tipWidth
    -.79*pad((h-20)/11,(y-532)/5.51)
    -.68*pad(h/6.93,(y-548)/9.21)+.52*pad((h-9.5)/6,(y-548)/9.3)
  // The nostril is carved into the underside of the wing. Its edge
  // catches the soft source even with all surface inks switched off.
  const arch=524-.18*(h-15)+.067*(h-14)*(h-14)
  return z+(nose+.57*pad((h-11)/5.6,(y-arch+4.3)/3.61))*smooth(368,397,y)*(1-smooth(558,577,y))*bell(h/90)
}
export function skinAt(s:Surface,[x,y,z]:XYZ){
  const h=abs(x),front=smooth(719,882,z)
  const oil=pad(h/66,(y-522)/37)
  const cheek=pad((h-101)/59,(y-492)/39)
  const orbit=pad((h-80)/65,(y-420)/35)
  const arch=524-.18*(h-15)+.058*(h-14)*(h-14)
  const nostril=pad((h-13.2)/5.24,(y-arch)/2.8)
  const side=pad((h-26)/8.86,(y-525)/8)
  const alar=pad(h/21,(y-531)/6.1)
  let rgb=lerp3(s.skin,[215,98,80],.205*cheek*front+.132*oil*front)
  rgb=lerp3(rgb,[126,59,50],.18*orbit*front+.084*side*front+.084*alar*front)
  rgb=lerp3(rgb,[106,51,27],.59*pad((h-48)/5.5,(y-573)/3.8)*front)
  return lerp3(rgb,[68,22,14],nostril*front*.19)
}

// Anatomical openings. Each boundary starts at its left corner,
// follows the upper arc and returns along the lower arc.
const cuts=[
  {a:14,b:74,top:362,bottom:482},
  {a:-74,b:-14,top:362,bottom:482},
  {a:-60,b:60,top:544,bottom:616},
  {a:1,b:18,top:512,bottom:536},
  {a:-18,b:-1,top:512,bottom:536}
]
export function cranium(s:Surface) {
  const front=92,back=86, n=2*front+back
  const rows=Array.from({length:49},(_,j)=>143+214*(1-cos(PI*(j+1)/98)))
  for(let y=362;y<482;y+=4)rows.push(y)
  for(let y=482;y<498;y+=2)rows.push(y)
  for(let y=498;y<539;y+=1)rows.push(y)
  rows.push(539,541.5)
  for(let y=544;y<616;y+=3)rows.push(y)
  rows.push(616,620,624,628,632,636,640,644,648,652,656,659,662,664.5,666.4,667.8,668.5)
  const grid:number[][]=[]
  const shoulder={a:front+9,b:front+back-9,top:539,bottom:624}
  const apertures=[...cuts,shoulder]
  const peak=s.point([0,143,735])
  for(const y of rows){
    const ring:number[]=[]
    const w=widthAt(y),edge=curve(section,y,3),rear=crown(y,4)
    for(let i=-front;i<front+back;i++){
      if(apertures.some(c=>y>c.top&&y<c.bottom&&i>c.a&&i<c.b)){
        ring.push(-1)
        continue
      }
      let p:XYZ
      if(i>front){
        const t=(i-front)/back*PI
        const q=sin(t)
        const turn=smooth(574,624,y)
        const inner=curve([
          [578,589,811],[596,616,818],[612,637,824],[624,645,833],[636,648,842],
          [647,651,854],[655,655,863],[661,661,874],[666,666,882],[668.8,668.8,894]
        ],y)
        const inset=curve([[577,812],[606,822],[624,833],[637,845],[648,857],[655,866],[661,874],[666,884],[668.8,894]],y)
        const underside=edge-.87*w*q*(1.-q)+(inset-edge)*q*q
        p=[w*cos(t),mix(y,mix(curve(section,y,5),inner,turn),q*q),mix(edge-(edge-rear)*q-53.1*q*(1-q)*pad((y-288)/133)*smooth(143,243,y),underside,turn)]
      }else{
        const u=i/front,t=PI*.5*(.50+.5*abs(u))*u
        const x=sin(t)*w
        p=[x,y,faceZ(x,y)]
      }
      // The ear bowl recess belongs to the skull. Tuck in the temporal
      // plane behind the projected cartilage, ending under the tragus.
      if(abs(p[0])>101){
        const z=p[2]
        const recess=17.1*Math.exp(-pow((z-694)/32,4)-pow((y-449)/42,4))
          +12.4*Math.exp(-pow((z-704)/27,4)-pow((y-489)/27,4))
        p[0]-=Math.sign(p[0])*recess
      }
      ring.push(s.point(p,skinAt(s,p)))
    }
    if(grid.length){
      const a=grid[grid.length-1]
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        if(min(a[i],ring[i],a[j],ring[j])>=0)s.quad(a[i],ring[i],ring[j],a[j])
      }
    }
    grid.push(ring)
  }
  const chin=s.point([0,668.8,894])
  const first=grid[0],last=grid[grid.length-1]
  for(let i=0;i<n;i+=2){
    const j=(i+2)%n
    s.quad(peak,first[i],first[i+1],first[j])
    s.quad(chin,last[j],last[i+1],last[i])
  }
  const holes=apertures.map(({a,b,top,bottom})=>{
    const first=rows.indexOf(top),last=rows.indexOf(bottom),center=(first+last)/2
    const list:number[]=[]
    for(let j=center;j>first;j--)list.push(grid[j][front+a])
    for(let i=a;i<b;i++)list.push(grid[first][front+i])
    for(let j=first;j<last;j++)list.push(grid[j][front+b])
    for(let i=b;i>a;i--)list.push(grid[last][front+i])
    for(let j=last;j>center;j--)list.push(grid[j][front+a])
    if(list.some(i=>!(i>=0)))throw Error('Broken seam')
    return list
  })
  s.loops.nape=holes.pop()!
  return holes
}
