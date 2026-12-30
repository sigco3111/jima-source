import * as T from 'three'
import {orbit} from './face-eye.ts'
import {col, Draw} from './shape.ts'
import {clamp, mix, smooth, TAU} from './math.ts'

// Local millimetres from the neck socket, +Z toward the gaze. A section
// specifies height, half-width and the front and back limits. The last
// eight stations hold the cranial vault under each style's foundation.
type Row=[number,number,number,number]
const vault:Row[]=[
  [226,111,118,-125],[249,104,110,-110],[272,88,97,-94],
  [289,70,74,-77],[306,36,29,-51],[312.4,16,7,-27],[313.6,8,-1,-17],[314,0,-9,-9],
]
// A taller vault above the occiput and a quieter angle where it
// meets the brow. The sparse stations near the top trace an ellipse.
const crown:Row[]=[
  [226,109,117,-130],[249,103,109,-123],[272,92,95,-112],
  [291,75,73,-96],[308,52,44,-71],[316,31,16,-48],[318.9,14,-2,-30],[319.5,0,-16,-16],
]
const shore:Row[]=[
  [27.4,0,89,89],[28.56,11,98,74],[31.8,21,105,57],
  [37.5,32,109,36],[51.3,54,113,-14],[70.2,73,117,-61],
  [94,88.7,119,-89],[119,98,120,-107],[151,104,115,-124],
  [177,109,118,-130],[201,111,121,-132],...crown,
]
const sumac:Row[]=[
  [18.31,0,93,93],[19.01,11,101,81],[20.88,20.4,107,64],
  [25.77,33,110,35],[34,46,113,-6],[52,65.5,116,-49],
  [74,82,119,-86],[96,92,121,-111],[126,100,119,-117],
  [153,107,116,-124],[178,110,119,-130],[201,111,121,-132],...crown,
]
const opal:Row[]=[
  [31,0,84,84],[31.87,10,94,69],[34.2,17,100,52],[39.8,28,105,35],
  [48,46,108,4],[65.5,71,114,-48],[85,89,117,-82],[107,99,118,-109],
  [129,104,117,-126],[153,108,115,-133],[181,111,118,-135],[205,113,121,-130],...vault,
]
const umber:Row[]=[
  [28.4,0,87,87],[29,9,96,71],[31.4,17,103,56],[37,27,107,34],
  [48,46,111,3],[63,68,115,-44],[83,87,119,-82],[109,102,119,-113],
  [129,106,118,-128],[152,109,115,-132],[181,112,118,-135],[205,113,121,-131],...vault,
]
const guide:Row[]=[
  [24,0,87,87],[24.8,10,97,74],[26.7,20,103,55],[32,33,109,29],
  [45,52,113,-12],[62,70,116,-46],[80,84,119,-75],
  [103,95,121,-104],[126,102,119,-120],[154,108,116,-130],
  [179,111,119,-134],[201,113,121,-132],...vault,
]
const island:Row[]=[
  [17,0,79,79],[17.35,6,84,69],[18.4,13,89,59],[20,18,92,49],
  [28,35,102,14],[42,54,109,-21],[60,74,112,-63],[80,92,115,-92],
  [108,104,117,-115],[129,110,118,-127],[156,112,117,-134],
  [177,112,119,-136],[202,113,121,-132],...vault,
]
const {abs,cos,sin,exp,PI}=Math
const bell=(x:number,y:number)=>exp(-x*x-y*y)

// One vertex per angular sample, and a single pole at either end.
// Adjacent pairs of fan triangles form quads across each cap. Blender
// and the browser read the same seam and welded vertex order.
function closedShell(d:Draw,n:number,m:number,
  sample:(u:number,v:number)=>[number,number,number],
  colour:(u:number,v:number,p:T.Vector3)=>T.Color, pinna=false, flip=false) {
  const first=d.count, p=new T.Vector3()
  const quad=(a:number,b:number,c:number,e:number)=>{
    if(flip)d.quad(c,b,a,e)
    else d.quad(a,b,c,e)
  }
  for(let j=0;j<=m;j++) {
    const v=j/m, pole=j===0||j===m
    for(let i=0;i<(pole?1:n);i++) {
      const u=i/n
      p.fromArray(sample(u,v))
      d.add(p,colour(u,v,p),pinna?u+2:u,v)
    }
  }
  const last=d.count-1
  for(let i=0;i<n;i+=2){
    const j=first+1, k=last-n, next=(i+2)%n
    quad(j+next,j+i+1,j+i,first)
    quad(k+i,k+i+1,k+next,last)
  }
  for(let j=0;j<m-2;j++)for(let i=0;i<n;i++) {
    const row=first+1+j*n, a=row+i, b=row+(i+1)%n
    quad(a,b,b+n,a+n)
  }
}

// Sculpt each pinna as a single rolled surface. The helix wraps behind
// the ear and the antihelix forks around the concha. The join under the
// cheek is buried in the head. A UV flag keeps the eye ink off this fold.
function ear(d:Draw,x:number,base:T.Color,side:number,role:number) {
  const value=base.clone().multiply(new T.Color(.968,.737,.647))
  const warm=value.clone().multiply(new T.Color(.417,.195,.164))
  const height=role===4?33.1:role===5?29:role===6?34:31
  const width=role===4?26:role===5?25:role===6?20:23
  const sections=[
    [0,-1,.48],[.156,-.31,.41],[.291,1.7,.284],[.395,3.8,.273],
    [.467,4.21,.52],[.536,6.3,.822],[.585,5.6,.637],
    [.654,4.4,.45],[.747,9.18,.94],[.812,10.74,1],[.874,10.91,1],
    [.939,10,.964],[1,6.5,.89],[1.012,1,.86],
    [.976,-4.5,.81],[.81,-12.5,.71],[.42,-17,.67],[0,-18,.55],
  ]
  const {round}=Math
  closedShell(d,34,sections.length-1,(u,v)=>{
    const [r,profile]=sections[round(v*(sections.length-1))]
    const a=TAU*u, up=cos(a), wing=sin(a)
    const pad=smooth(.18,.83,-up)*smooth(.27,.74,r)
    const ridge=bell((wing+.71)/.34,(up+.058)/.72)
    const curl=bell((wing-.29)/.69,(up-.79)/.36)
    const h=r*(width*wing*(1+.104*up)+8.8*up-1.2*wing*up)-1.65*(1-r*r)
      -2.5*bell((wing-.165)/.34,(up-.978)/.51)*r
    const y=r*(height*up-3*wing+1.5*wing*wing)
      +2.2*bell((wing+.5)/.41,(up+.77)/.34)*r
    const helix=bell((h-7.4-.128*y)/4.7,(y-2)/11.4)
    const upper=bell((h-1)/8,(y-11.8-.195*h)/3.3)
    const depth=profile+pad*(11-profile)*.774+(role===4?1.38:2.75)*(1-smooth(.18,.68,r))
      +8.3*curl*bell((r-.489)/.12,0)+5.2*ridge*bell((r-.44)/.131,0)
      +(role===4?11.6:9.3)*bell((h+11)/7,(y+6)/8)+3.6*helix+4.2*upper
    const low=role===4?2:role===5?1:role>=6?-8:2
    const front=role>=6?10:role===4?-4:role===5?-3:8
    return [side*(x+h*.696+depth*.724),130+y-low,front-h*.724+depth*.696]
  },(u,v)=>{
    const [r,,intensity]=sections[round(v*(sections.length-1))]
    const lower=smooth(.21,.74,-cos(TAU*u))*smooth(.15,.56,r)
    const wing=sin(u*TAU)*r, up=cos(u*TAU)*r
    const notch=bell((wing+.47)/.22,(up+.087)/.44)
    const curl=bell((wing-.12)/.34,(up-.545)/.158)
    const inner=bell((wing-.4)/.31,(up-.214)/.433)
    const arch=bell((wing-.234-.51*up)/.21,(up+.095)/.3)
    const hollow=bell((wing+.081)/.16,(up+.182)/.178)
    const brow=bell((wing-.031)/.35,(up-.375-.12*wing)/.103)
    const ridge=bell((wing+.103)/.22,(up-.18)/.101)
    const c=warm.clone().lerp(value,clamp(.213+mix(intensity,.909,lower*.931)*.831
      +notch*.314+curl*.39-inner*.39+arch*.437-hollow*.285+brow*.42-ridge*.226))
    return c.lerp(base,.286*smooth(.56,.86,r)*(1-smooth(.9,.994,r)))
  },true,side<0)
}

export const earCenter=(role:number)=>[109,115,104,110,109,110,106,109][role]

function drawFace(role:number, hair:number, complexion:number, dark:T.Color, dye:T.Color) {
  const d=new Draw()
  const nao=role===0, keeper=role===1, scribe=role===2, pilot=role===3
  const jade=role===4, sable=role===5, study=role>=4
  const glass=role===6, chestnut=role===7, modern=glass||chestnut
  const rows=glass?opal:chestnut?umber:jade?shore:sable?sumac:nao?guide:island
  const base=col(complexion)
  const rose=base.clone().multiply(modern?new T.Color(1.17,.353,.398):new T.Color(1.13,.392,.334))
  const shade=base.clone().multiply(new T.Color(.61,.344,.315))
  const roots=dark.clone().lerp(dye,.61)
  // A cubic profile retains the rounded cheek, even on the short jaw.
  // Cache the section once per latitude. Concentrate the longitude rings
  // around the nose so the contour survives the last ten degrees of a turn.
  let width=0,front=0,rear=0,y=0
  closedShell(d,104,80,(u,v)=>{
    if(!u){
      const taper=clamp((v-.911)/.089)
      const k=v-.087*(1-exp(-9*v))*(1-v)+.033*(smooth(.19,.247,v)-smooth(.247,.38,v))
        +.089*taper*taper*(1-taper)
      y=mix(rows[0][0],rows[rows.length-1][0],k+.118*(smooth(.607,1,k)-smooth(.113,.607,k)))
      let i=1
      while(i<rows.length-1 && rows[i][0]<y)i++
      const a=rows[Math.max(0,i-2)],b=rows[i-1],c=rows[i],e=rows[Math.min(i+1,rows.length-1)]
      const span=c[0]-b[0], t=clamp((y-b[0])/span)
      const at=(j:number)=>mix(b[j],c[j],t*t*(3-2*t))
        +t*(1-t)*span*((1-t)*(c[j]-a[j])/(c[0]-a[0])-t*(e[j]-b[j])/(e[0]-b[0]))
      width=at(1)*(keeper?1.055+.161*bell((y-57)/38,0):pilot?1.017+.108*bell((y-58)/37,0)
        :scribe?.962+.17*bell((y-22)/22,0):1)
      front=at(2);rear=at(3)
    }
    const s=u*2-1, angle=s*(.947+(PI-.947)*s*s)
    const x=sin(angle)*width, fx=abs(x),r=cos(angle)
    let z=mix(rear,front,.5+.5*r)
    if(r>0) {
      const jaw=1-smooth(43,97,y), atSide=z
      const plane=keeper?58:sable?47+8*jaw:pilot?52:jade?42:nao?44:48
      // At the bottom of the chin the depth available to flatten the
      // face shrinks quickly. A smooth cap keeps dz/dr positive so a
      // second edge cannot overtake the centreline in three-quarter view.
      const depth=.451*(front-rear)
      const flatten=Math.min(depth,plane)-Math.max(0,18-abs(plane-depth))**2/72
      z+=r*(1-r)*flatten
      z+=(study?2.5:3.37)*bell((fx-58)/33,(y-114)/24)
      z-=1.93*bell((fx-44)/34,(y-160)/21)
      z+=2.61*bell((fx-44)/32,(y-185)/13)
      // Continuous implant from brow to tip. Allow the bridge to grow
      // in profile while the broad plane across the eyes stays quiet.
      const bridge=[6.3,13.2,4.8,9.8,3.98,8.79,4.3,7.8][role]
      const height=y-[115,111,118,114,110,112,104,109][role]
      z+=bridge*bell(x/(keeper?14:11),(y-142)/(scribe?23:29))
      z+=[13.1,27.8,10.4,18.4,10.78,16.82,9.77,15.22][role]*bell(x/(keeper?17:12.5),height/(height<0?10.9:17))
      z+=(keeper?8.8:sable?4.4:2.3)*bell((fx-(keeper?15:10))/8,(height+7)/6)
      if(!study&&!nao)z+=4.9*bell(x/26,(y-79)/11)+2.73*bell(x/22,(y-70)/6)
      z-=(jade||nao?.418:study?1.12:1.77)*bell(x/20,(y-59)/7)
      z+=(study?1.01:2.3)*bell(x/20,(y-46)/9)
      if(jade||nao||sable) {
        const lid=smooth(2,25,fx)*(1-smooth(78,94,fx))
          *smooth(111,134,y)*(1-smooth(178,213,y))
        z=mix(z,orbit(fx,y),lid)
        z+=(nao?4.13:sable?3.58:5.04)*bell((fx-57)/29,(y-109)/22)
        if(jade) {
          z+=1.04*bell((fx-7.13)/5.12,(height+3.38)/5.39)
          z+=1.26*bell(x/8.42,(height-1.85)/5.84)
        }
        // A short nasal sill connects the two wings and rolls back
        // above the lip. Keep it shallow to preserve a clean profile.
        const sill=sable?1.87:nao?1.12:1.03
        z+=sill*bell(x/4.43,(height+7.13)/3.96)
        z-=1.11*sill*bell((fx-7.31)/3.56,(height+6.43)/2.82)
        z+=.58*sill*bell((fx-10.46)/4.26,(height+3.11)/5.12)
        if(sable)z-=.82*bell(x/8.6,(y-36.17)/6.46)
        const seam=nao?74:sable?72:76
        z+=2.54*bell(x/23,(y-seam-6)/6.41)-1.12*bell(x/18,(y-seam)/3.11)
        z+=1.58*bell(x/18,(y-seam+5)/5.62)+.591*bell(x/21,(y-47)/9.84)
      }
      if(modern){
        // Tuck the almond into a shallow socket. The broad cheek rolls
        // back under the lower lid. The nose ends at a small septum.
        const lid=smooth(0,32,fx)*(1-smooth(82,104,fx))
          *smooth(105,136,y)*(1-smooth(175,215,y))
        z=mix(z,orbit(fx,y),lid)
        z+=(chestnut?3.8:1.42)*bell((fx-9.23)/4.53,(height+4.7)/5.8)
        z+=(chestnut?2.8:1.32)*bell(x/4.41,(height+7.8)/4.7)
        z-=(chestnut?2.43:.95)*bell((fx-5.9)/3.3,(height+7.1)/2.44)
        z+=2.12*bell((fx-57)/29,(y-110)/17)
        const mouth=y-(glass?71:76)
        z+=(glass?2.44:3.61)*bell(x/(glass?14:21),(mouth-1.73)/4.81)
        z+=(glass?2.46:4.14)*bell(x/(glass?13:18),(mouth+4.22)/4.68)
        z-=(glass?.73:1.47)*bell(x/18,mouth/2.31)
        z-=(glass?1.37:1.87)*bell(x/20,(mouth+11.42)/5.87)
        z+=1.6*bell(x/23,(y-42)/12)
      }
      if(nao)z+=1.55*bell(x/31,(y-37)/16)
      if(scribe)z-=4.3*bell(x/44,(y-31)/26)
      z=mix(atSide,z,smooth(0,.293,r)*smooth(0,52,width))
    }
    // The angle below the ear rises towards the mastoid. The chin
    // retains its level, leaving a clear silhouette against the collar.
    const turn=(1-smooth(22,107,z))*(1-smooth(42,107,y))
    const tuck=jade||nao||sable?4.37*bell((z-34)/26,(y-48)/36)-1.09*bell((z-73)/21,(y-36)/23)
      :modern?3.6*bell((z-31)/28,(y-42)/23):0
    const throat=jade||nao||sable?(13.8+5.29*smooth(39,96,fx))*turn
      +12.7*(1-smooth(-103,11,z))*(1-smooth(56,172,y))
      :(modern?11.52:5)*turn*(1-.25*smooth(27,93,fx))
    const temple=jade||nao||sable?1-.032*bell((y-159)/22,(z-73)/28)*smooth(72,93,fx)+(sable?.027:.043)*bell((y-107)/27,(z-59)/32)
      -.032*bell((y-132)/38,(z-8)/23):1
    return [x*temple,y+tuck+throat+(scribe?3:0)*(1-smooth(17,71,y)),z]
  },(_u,_v,p)=>{
    const x=abs(p.x), y=p.y
    const surface=smooth(-20,78,p.z)
    const cheek=modern?bell((x-59)/37,(y-115)/25):bell((x-65)/36,(y-120)/27)
    const nose=bell(x/19,(y-(modern?105:113))/14)
    const socket=bell((x-43)/31,(y-165)/23)
    const part=(hair>=5?262:hair<2?251:232)-16*smooth(12,82,x)-42*(1-smooth(30,108,p.z))
    const flush=glass?.391:chestnut?.428:jade?.344:sable?.258:keeper?.263:nao?.36:.418
    return base.clone().lerp(rose,surface*(flush*cheek+.178*nose))
      .lerp(shade,surface*((modern?.249:nao?.162:.12)*socket+.086*bell(x/16,(y-(modern?99:103))/5)))
      .lerp(shade,.26*(1-surface)+.084*(1-smooth(18,54,y)))
      .lerp(roots,hair===7?0:smooth(part-4,part+5,y))
  })
  for(const side of [-1,1])ear(d,earCenter(role),base,side,role)
  return d
}

/** Placement in the fitting kit. The offset is added to the bare
 * skeleton's head pivot in metres, after scaling the portrait. */
export function headFit(body:number,bald:boolean){
  const scale=bald?(body===1?.878:.828):(body===1?.984:.972)
  return {scale,offset:bald?-.029:-.026}
}

export function sculptFace(role:number,hair:number,skin:number,dark:T.Color,dye:T.Color) {
  return drawFace(role,hair,skin,dark,dye).geometry().scale(.001,.001,.001)
}

/** Closed neutral sculpt in neck-socket metres. Y points up, gaze points
 * along +Z and the actor's right ear lies on negative X. The cranium and
 * each ear have separate watertight shells, stable across all face IDs. */
export function headCage(faceID:number){
  const white=new T.Color(0xffffff)
  const d=drawFace(faceID,7,0xffc4a8,white,white)
  const positions:[number,number,number][]=[]
  const quads:[number,number,number,number][]=[]
  const region:string[]=[]
  const metres=(v:number)=>Math.fround(Math.fround(v)*.001)
  for(let i=0;i<d.pos.length;i+=3)
    positions.push([metres(d.pos[i]),metres(d.pos[i+1]),metres(d.pos[i+2])])
  for(let i=0;i<d.indices.length;i+=6) {
    const a=d.indices[i], b=d.indices[i+1], c=d.indices[i+4], e=d.indices[i+2]
    quads.push([a,b,c,e])
    region.push(d.uv[a*2]>1.5?(positions[a][0]<0?'ear.R':'ear.L'):'head')
  }
  return {positions,quads,region}
}
