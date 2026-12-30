import {V,col,tint} from './shape.ts'
import {Court,arc,lantern,line,shift,up,type P} from './settlement-craft.ts'
import {random,TAU} from './math.ts'
import {wharf,sillDepth,sillLevel} from './turtle-route.ts'
import {wharfSwash} from './wharf-swash.ts'
import {villagePaint} from './village-paint.ts'
import {LitSkyline,skyline} from './haven-distance.ts'
import {joist} from './harbor-roof.ts'
import type {Boundaries} from './walk.ts'
import type {Update,World} from './world.ts'

const {cos,sin,PI,abs}=Math
const ink=0x493432,cedar=0x985435,ochre=0xe7ad5a
const cord=0xe7b66e,ivory=0xffedb3,copper=0xbe5b34,blue=0x235666,pine=0x2e7167

// A stone path sweeps around the reed beds.
// The centreline follows the open strip between the nursery and Nao's wall.
function pathStones(h:Court){
  const rand=random(81038)
  const flag=(x:number,z:number,w:number,d:number,angle:number)=>{
    const c=cos(angle),s=sin(angle)
    const point=(a:number,b:number,y:number)=>{
      const X=x+a*c+b*s,Z=z-a*s+b*c
      return V(X-wharf.x,h.w.ground(X,Z)-wharf.y+y,Z-wharf.start)
    }
    const tone=col(0x997764).lerp(col(0xe9ce9c),rand())
    const center=h.paint.add(point(0,0,.032),tone)
    const n=8,start=h.paint.count
    for(let i=0;i<n;i++){
      const a=(i+.5)*TAU/n,rx=w*cos(a),rz=d*sin(a)
      const ux=rx*(1.02+.044*rand()),uz=rz*(1.02+.059*rand())
      h.paint.add(point(ux,uz,.028),tint(tone,.85+rand()*.29))
      h.paint.add(point(1.055*ux,1.055*uz,-.03),tint(tone,.66))
    }
    for(let i=0;i<n;i++){
      const a=start+i*2,b=start+((i+1)%n)*2
      h.paint.indices.push(center,b,a)
      h.paint.quad(a,b,b+1,a+1)
    }
  }
  const curve=[[84.93,13.39],[84.88,13.985],[84.88,14.59],[84.9,15.2],[84.98,15.812],
    [85.15,16.397],[85.532,16.909],[86.08,17.258],[86.684,17.304],[87.3,17.319],
    [87.91,17.223],[88.484,17.057],[89.123,16.975],[89.777,16.963]]
  curve.forEach(([x,z],i)=>{
    const [a,b]=curve[Math.max(i-1,0)],[c,d]=curve[Math.min(i+1,curve.length-1)]
    const theta=Math.atan2(c-a,d-b),offset=(i%2?.069:-.069)
    const width=.375+.134*rand()
    flag(x+offset*cos(theta),z-offset*sin(theta),x>88?.329:width,.284+.032*rand(),theta+.19*(rand()-.5))
  })
}

// The old flat black pegs read as holes. Leave a shallow forged crown
// in the ferrule, with its cool, darker edge let into the cedar.
function pin(h:Court,x:number,y:number,z:number,slope=0){
  const d=h.fine,cap=d.add(V(x,y+.005,z),0xba8250)
  for(let i=0;i<6;i++){
    const a=TAU*i/6+x+z,dz=.016*sin(a)
    const ring=d.add(V(x+.016*cos(a),y+slope*dz-.0004,z+dz),ink)
    d.indices.push(cap,i===5?cap+1:ring+1,ring)
  }
}

// A broad threshold cut to the full length of the first plank. Its
// lower arris is buried, while the wearing face follows the crossfall
// of the path. The deck end turns under the bevel of the first board.
function landingSill(h:Court,low:number,high:number,board:number){
  const d=h.wood,n=20
  const section=(x:number)=>{
    const slope=(board-(sillLevel(x+wharf.x,0)-wharf.y+.015))/sillDepth
    return {x,slope,top:(z:number)=>board+slope*Math.min(z,0)}
  }
  const cuts=Array.from({length:n+1},(_,i)=>section(low+(high-low)*i/n))
  const shape=[
    [-sillDepth,-.142,.56],[-sillDepth,-.009,.68],[-sillDepth+.012,0,.95],
    [-.011,0,1.21],[.003,-.012,.67],[.003,-.112,.51],[.068,-.117,.46],
    [.068,-.155,.42],[-sillDepth,-.142,.56]
  ]
  const point=(k:number,i:number)=>{
    const [z,drop]=shape[i],{x,top}=cuts[k]
    return V(x,top(z)+drop,z)
  }
  for(let i=0;i<shape.length-1;i++){
    d.sheet(n,1,(u,v)=>point(Math.round(u*n),i+v),
      (u,v)=>tint(0xbc7644,shape[i+v][2]*(1-.39*(2*u-1)**4+.055*sin(19*u))),
      (u,v)=>[.21+.793*u,.12+shape[i+v][0]*.82],true)
  }
  for(const k of [0,n]){
    for(let i=0;i<shape.length-1;i++){
      const mid=d.add(V(cuts[k].x,board-.136,-.038),0x714333,.4,.42)
      for(const j of [i,i+1]){
        const p=point(k,j)
        d.add(p,tint(cedar,shape[j][2]*.71),.4+p.y,.42+p.z)
      }
      if(k===0)d.indices.push(mid,mid+2,mid+1)
      else d.indices.push(mid,mid+1,mid+2)
    }
  }
  // Each strap bridges the joint and is pinned into both timbers.
  for(const sign of [-1,1]){
    const {x,top,slope}=section(sign*1.117)
    const straps=[[-.186,.024],[-.18,.026],[-.165,.047],[-.057,.047],[-.02,.051],[.025,.051],[.146,.047],[.165,.026],[.17,.024]]
    const edge=[-.011,.002,.007,.007,.002,-.011]
    const colour=[ink,0x704734,ochre,0x387674,0x704734,ink]
    h.paint.sheet(5,straps.length-1,(u,v)=>{
      const [z,w]=straps[Math.round(v*(straps.length-1))]
      const i=Math.round(u*5)
      return V(x+w*[-1,-1,-.86,.86,1,1][i],top(z)+(v===0||v===1?-.01:edge[i]),z)
    },(u,v)=>tint(colour[Math.round(u*5)],.77+.23*cos(10*v)),undefined,true)
    pin(h,x,top(-.137)+.007,-.137,slope)
    pin(h,x,board+.007,.117)
  }
}

function planking(h:Court,length:number,lamp:P){
  const rand=random(22319),count=Math.ceil(length/.281),pitch=length/count
  const salt=col(0x616465),bleach=col(0xd6ad82)
  for(let i=0;i<count;i++){
    const z=(i+.5)*pitch
    const low=-wharf.half-.017*rand(),high=wharf.half+.022*rand()
    const hue=col(0x985237).lerp(col(0xcf9667),rand()*.852)
    // A shallow crown sheds water from the walking line. Both ends
    // darken with salt spray, while the curve of the footpath wears
    // pale as it bends towards the open boarding side.
    const y=rand()*.007,crown=.00135+.00028*sin(13*z)
    if(i===0)landingSill(h,low,high,y)
    const scuff=-.55*Math.exp(-((z-(wharf.boarding.z-wharf.start))**2)/2.4)
    h.wood.beam([low,y-.056,z],[high,y-.056,z],pitch-.01,.112,(_,v,p)=>{
      const wet=(2*abs(v-.5))**3*(.53+.13*sin(12*z+p.x))
      const wear=.21*Math.max(0,1-abs(p.x-scuff)*1.27)
      const tone=p.y<y-.002?.365:p.z<z?.82:1.066
      return hue.clone().lerp(salt,wet).lerp(bleach,wear).multiplyScalar(tone*(1-.47*wet))
    },up,.248,crown)
    // A wash on each board shares the lantern's dusk fade. Following
    // the individual boards leaves their bevels and joints in shadow.
    if(abs(z-lamp.z)<1.82){
      h.halo.sheet(10,1,(u,v)=>V(low+(high-low)*u,y+.002+crown*sin(PI*u),z+(v-.5)*(pitch-.038)),
        (_,v,p)=>tint(0xff9b41,(v?.288:.245)*Math.max(0,1-((p.x-lamp.x)**2+(p.z-lamp.z)**2)*.321)**2))
    }
    // Paired pins and narrow salt scratches are kept in the near
    // batch. A worn edge catches the sun on only a few of the boards.
    for(const s of [-1,1]){
      const x=s*(.924+rand()*.019)
      for(const k of [-1,1])pin(h,x,y+crown*sin(PI*(x-low)/(high-low)),z+k*.063)
      if(rand()>.31){
        const len=.09+rand()**2*.79,from=rand()*.21
        // The last 14 mm on each edge turn down into the joint. Keep
        // both ends of a scratch on the flat, including its taper.
        const off=i%3===0?pitch*.5-.035:rand()*.187-.095
        const lift=.003+rand()*.009
        h.fine.sheet(4,1,(u,v)=>V(s*(1.19-from-u*len),y+.003,z+off+
          .009*u+(v-.5)*lift*sin(PI*u)),tint(i%3===0?ivory:ink,.86),undefined,s<0)
      }
    }
  }
  // Full-depth beams live on the landward part and the east edge. The
  // west boarding edge is suspended above the turtle's stroke envelope.
  for(const x of [-.924,.924]){
    const z=x<0?4.612:length
    h.wood.beam([x,-.20,.03],[x,-.20,z],.184,.204,ink)
  }
  for(const x of [-1,1]){
    const a=x*(wharf.half-.024)
    h.wood.beam([a,-.131,.03],[a,-.131,length],.069,.081,cedar)
    h.paint.beam([a,-.163,.03],[a,-.163,length],.073,.028,blue)
  }
}

// A forged socket wraps the exposed end grain down to the blue rail.
// The green bronze rises into a scallop above the through-bolt.
function socket(h:Court,x:number,z:number,r:number){
  const heights=[-.176,-.165,-.146,-.009,.029,.041,.108,.12,.13]
  const lip=[-.005,.024,.025,.025,.025,.016,.016,.019,-.008]
  const patina=[ink,blue,0x296060,0x302d30,0x614135,0x965637,0x237577,0xd69950,0x5a3931]
  const direction=x>0?PI:0
  h.paint.sheet(10,heights.length-1,(u,v)=>{
    const a=TAU*u,i=Math.round(v*(heights.length-1))
    const bulge=heights[i]>=.108?.037*Math.max(0,cos(a-direction))**6:0
    return V(x+(r+lip[i])*cos(a),heights[i]+bulge,z+(r+lip[i])*sin(a))
  },(u,v)=>tint(patina[Math.round(v*(heights.length-1))],.89+.18*cos(TAU*u*4+z)),undefined,true)
  // The washer and forged hex head share one profile. Only the side
  // facing the walkway needs a cap, the back seats inside the socket.
  const s=cos(direction),head=[.037,.036,.027,.022,0]
  const depth=[.002,.019,.02,.031,.033],metal=[ink,ink,copper,ochre,ivory]
  h.fine.sheet(6,4,(u,v)=>{
    const i=v*4,a=TAU*u
    return V(x+s*(r+depth[i]),.082+head[i]*cos(a),z+s*head[i]*sin(a))
  },(_,v)=>metal[v*4])
}

// Seat each little cup on its facet of the pile, with just the upper
// lip catching the light. They share the turtle shell's amber chalk.
function barnacles(h:Court,x:number,z:number,r:number){
  const rand=random(Math.round(1171*x+2871*z)),d=h.fine
  for(let i=0;i<3;i++){
    const a=TAU*(i/3+.07+.14*rand())+z+x
    const y=.044+.081*rand(),side=rand()<.5?1:-1
    for(const [turn,rise,size] of [[0,0,.027],[.31,.014,.018],[-.22,-.028,.016],[.16,-.027,.012],[-.29,.024,.014]]){
      if(size<.017&&rand()<.35)continue
      const theta=a+side*turn,c=cos(theta),s=sin(theta)
      const scale=size*(.83+.31*rand()),height=y+rise-wharf.y
      const face=PI/5*(Math.floor(theta*5/PI)+.5)
      const radius=1.09*r*cos(PI/10)/cos(theta-face)
      const at=(t:number,v:number,w:number)=>V(x+c*(radius+w)-s*t,height+v,z+s*(radius+w)+c*t)
      const core=d.add(at(0,0,.38*scale),0x352626),sides=size>.02?7:5
      for(let j=0;j<sides;j++){
        const b=j*TAU/sides+theta,t=cos(b)*scale,v=sin(b)*scale
        const k=d.add(at(t,v,-.49*scale),0x785743)
        d.add(at(.62*t,.62*v,scale*(.59+.16*(j%2))),v>0?0xffe8ac:0xc79d76)
        d.add(at(.33*t,.33*v,.55*scale),0x67422e)
        const next=j===sides-1?core+1:k+3
        d.quad(k,k+1,next+1,next)
        d.quad(k+1,k+2,next+2,next+1)
        d.indices.push(k+2,core,next+2)
      }
    }
  }
}

// Local Y is measured from the walking surface. The green stain follows
// the waterline, never the irregular heights of the pile heads.
function pile(h:Court,x:number,z:number,high:number,r:number){
  const foot=-wharf.y-1.86
  const profile=[foot,-wharf.y-.236,-wharf.y+.003,-wharf.y+.066,-wharf.y+.099,
    -wharf.y+.109,-wharf.y+.172,-.398,high<0?high:high-.01]
  const colors=[0x19272d,0x264f45,0x163f3e,0x50804b,0x758555,0x503831,0x512e2a,0x623931,0xa6653d]
  const radius=[1.18,1.142,1.112,1.103,1.09,1.08,1.061,1.027,.989]
  const stain=(u:number,i:number)=>profile[i]+(i>=3&&i<=5?.017*sin(u*TAU*3+z+11*x)+.012*cos(u*TAU*2+x+3*z):0)
  const point=(a:number,y:number,R=r)=>V(x+R*cos(a),y,z+R*sin(a))
  h.wood.sheet(10,8,(u,v)=>point(TAU*u,stain(u,8*v),r*radius[8*v]),
    (u,v)=>tint(colors[8*v],.86+.24*cos(3*TAU*u+z)+(v===.5?.54*cos(4*TAU*u+9*x+z):0)),
    (u,v)=>[.37*stain(u,8*v),u*.54+x],true)
  if(h.w.ground(wharf.x+x,wharf.start+z)<-.1)barnacles(h,x,z,r)
  if(high<0)return
  h.block(x,z,r*.98)
  socket(h,x,z,r)
  // Follow the shaft's exact taper at the arris. A cut bevel catches
  // the light around the end grain without an overhanging cap.
  const rim=r*radius[8]
  h.wood.sheet(10,1,(u,v)=>point(u*TAU,high-.01*v,rim-.009*(1-v)),tint(cedar,1.39))
  h.wood.sheet(10,1,(u,v)=>point(u*TAU,high,(rim-.009)*v),(_,v)=>tint(cedar,1.353-.601*v))
  line(h.paint,[point(0,high-.119,0),point(0,high-.043,0)],r+.006,blue,10)
  line(h.paint,[point(0,high-.083,0),point(0,high-.062,0)],r+.011,ochre,10)
  const y=high-.185
  line(h.fine,arc(30,t=>point(6*PI*t,y-.084*t,r+.012)),.018,cord,5)
  return V(x,y-.042,z)
}

function handline(h:Court,a:P,b:P){
  const length=b.distanceTo(a),sag=.077*length
  const p=(t:number)=>shift(a.clone().lerp(b,t),0,-sag*4*t*(1-t))
  // Three strands of laid hemp, sharing one indexed sleeve. Rotate by
  // one facet per row so the mesh diagonal follows the catenary and
  // the dark valleys wind around it without a longitudinal seam.
  const d=h.paint,steps=Math.ceil(length/.051),sides=9
  const strand=[0x875338,0xf0c47b,0xdca353]
  for(let j=0;j<=steps;j++){
    const t=j/steps,q=p(t)
    const dy=b.y-a.y-4*sag*(1-2*t),dz=b.z-a.z,inv=1/Math.hypot(dy,dz)
    for(let i=0;i<sides;i++){
      const theta=TAU*(i+j)/sides,r=i%3?.033:.028,lift=r*sin(theta)*inv
      const k=d.add(shift(q,r*cos(theta),lift*dz,-lift*dy),strand[i%3],.37*q.z,.46)
      if(j){
        const next=i===sides-1?k+1-sides:k+1
        d.quad(k-sides,next-sides,next,k)
      }
    }
  }
  // Spots of the repaired rope still retain the darker dyed wrapping.
  for(const u of [.086,.901]){
    // Keep the inside of each facet clear of the twisted hemp.
    line(h.fine,[p(u),p(u+.026)],.039,pine,9)
    line(h.fine,[p(u+.007),p(u+.012)],.043,ochre,9)
  }
  return p
}

// Painted corks threaded onto the seine's own headrope. Turn the end
// grain in to meet the cord, with a narrow cream stripe on each belly.
function seineFloat(h:Court,centre:P,tangent:P,dye:number){
  const rise=V(0,tangent.z,-tangent.y).normalize()
  const outward=rise.clone().cross(tangent)
  const along=[-.079,-.076,-.062,-.039,-.013,-.009,.009,.013,.039,.062,.076,.079]
  const width=[.009,.027,.041,.048,.05,.051,.051,.05,.048,.041,.027,.009]
  const paint=[ink,0x975527,0xf4b161,dye,dye,ivory,ivory,dye,dye,0xf4b161,0x975527,ink]
  const n=along.length-1
  h.paint.sheet(10,n,(u,v)=>{
    const i=Math.round(v*n),a=TAU*u
    return centre.clone().addScaledVector(tangent,along[i])
      .addScaledVector(rise,width[i]*cos(a)).addScaledVector(outward,width[i]*sin(a))
  },(u,v)=>tint(paint[Math.round(v*n)],.89+.22*cos(TAU*u)+.07*sin(TAU*(u*3+v))),undefined,true)
}

// A repaired seine drying over one handline. Lash the upper knots
// over the rail and draw the lower edge inward under its lead weights.
function seine(h:Court,p:(t:number)=>P){
  const warp=0x206862,weft=0x539b85,cols=14,rows=7
  const rail=(i:number)=>p(.111+.778*i/cols)
  const at=(i:number,j:number)=>{
    const u=i/cols,v=j/rows
    const drop=.137+.009*sin(19*u)
    return shift(rail(i),-.051+.238*v+.095*sin(PI*v)+.055*sin(17*u)*v,
      -drop*(1-v)-v*(.847+.090*sin(7*u)+.114*sin(PI*u)),(.145-.331*u)*v)
  }
  line(h.paint,arc(cols/2,t=>at(t*cols,0)),.013,warp,6)
  for(let i=0;i<=cols;i+=2){
    const top=rail(i),knot=at(i,0)
    const over=arc(7,t=>{
      const a=-.53+t*(PI+.64)
      return shift(top,.037*cos(a),.037*sin(a),.023*(t-.5))
    })
    line(h.paint,[knot,...over,knot],.0095,i%4?cord:weft,4)
    h.fine.egg(knot,[.022,.019,.022],warp,6,3)
    h.fine.ring(knot,V(0,.25,1),.02,.005,cord,7,3)
  }
  for(let j=0;j<rows;j++){
    const next=1-2*(j%2)
    for(let i=0;i<=cols;i+=2)for(const dir of [-1,1]){
      const start=i+j%2,end=start+dir
      if(start<=cols&&end>=0&&end<=cols)
        line(h.fine,[at(start,j),at(end,j+1)],.007,dir===next?warp:weft,3)
    }
  }
  for(const i of [0,cols])line(h.fine,arc(7,t=>at(i,t*rows)),.012,warp,4)
  line(h.fine,arc(cols,t=>at(t*cols,rows)),.015,warp,5)
  for(let i=1;i<=cols;i+=2){
    const a=at(i-1,0),b=at(i+1,0),tangent=b.clone().sub(a).normalize()
    seineFloat(h,a.lerp(b,.5),tangent,i%4===1?copper:ochre)
    h.fine.egg(at(i,rows),[.025,.031,.028],blue,6,4)
  }
}

function ropeCoil(h:Court,x:number,z:number){
  // A bight of line hanging from a peg above the splash line.
  const at=(u:number,y:number,v:number)=>V(x+u,y,z+v)
  line(h.paint,[at(-.183,.468,0),at(-.061,.422,0)],.036,ink,7)
  for(let i=0;i<3;i++){
    const loop=(a:number)=>at(-.122-.024*i,.256+.173*cos(a),.112*sin(a)*(1-.35*cos(a))+.007*i)
    line(h.paint,arc(17,t=>loop(TAU*t)),.018,cord,6)
  }
  const bind=(u:number)=>at(-.149+.055*cos(u),.361,.104*sin(u))
  line(h.fine,arc(10,t=>bind(t*TAU)),.015,pine,5)
}

function beacon(h:Court,x:number,z:number){
  // The lowest lantern fitting stays above visitors' heads.
  const at=(a:number,b:number,c=0)=>V(x+a,b+.303,z+c)
  const profile=[at(0,.56),at(.021,1.19),at(.088,1.993),at(.026,2.429),at(-.159,2.658),at(-.54,2.693)]
  h.wood.stroke(profile,[.094,.084,.067,.063,.049,.033],cedar,9,15)
  h.wood.stroke([at(.067,2.01),at(-.062,2.321),at(-.34,2.496),at(-.551,2.508)],
    [.044,.051,.038,.021],ink,7,9)
  for(const [x,y,r] of [[.023,1.248,.086],[.084,2.042,.074],[-.013,2.518,.066]]){
    line(h.paint,[at(x,y-.049),at(x,y+.048)],r+.011,blue,9)
    h.fine.ring(at(x,y-.028),up,r+.011,.009,ochre,9,4)
  }
  h.paint.ring(at(-.433,2.643),V(0,0,1),.106,.015,ochre,12,5)
  const hook=at(-.43,2.513)
  lantern(h,hook,.504,.168,copper)
  return hook
}

export function turtleWharf(w:World,bounds:Boundaries,reduce:()=>boolean):Update{
  const h=new Court(w,bounds,'Turtle landing',wharf.x,wharf.start,0)
  h.root.position.y=wharf.y
  const length=wharf.end-wharf.start
  const x=wharf.half-.102
  const brace=.926
  const stations=[.39,2.416,4.412,6.684,9.154,length-.276]
  pathStones(h)
  planking(h,length,beacon(h,x,stations[3]))
  // Preserve the dark waterline and boarding gap all the way home.
  // These distant planks retain the same shallow cantilever over the fins.
  const far=new LitSkyline(),zLamp=stations[3]
  joist(far,V(-wharf.half,-.061,length/2),V(wharf.half,-.061,length/2),length,.12,cedar)
  far.stroke([[x,.86,zLamp],[x+.062,2.51,zLamp],[x-.11,2.896,zLamp],[x-.52,2.98,zLamp]],
    [.085,.071,.064,.05],ink,4,4)
  const flame=far.count
  joist(far,V(x-.43,2.126,zLamp),V(x-.43,2.53,zLamp),.286,.289,ochre)
  far.light(flame,.84)
  let east:P|undefined,west:P|undefined
  for(const [i,z] of stations.entries()){
    const high=[1.039,.983,.969,1.011,.894,.773][i]
    const post=pile(h,x,z,high,.112)!
    const upright=(a:number,top:number)=>joist(far,V(a,-1.81,z),V(a,top,z),.219,.218,ink)
    upright(x,high)
    if(i<3)upright(-x,high-.054)
    else upright(brace,-.192)
    if(east){
      const rope=handline(h,east,post)
      if(i===4)seine(h,rope)
    }
    east=post
    if(i<3){
      const other=pile(h,-x,z,high-.054,.112)!
      if(west)handline(h,west,other)
      west=other
      h.wood.beam([-x,-.304,z],[x,-.304,z],.176,.157,cedar)
    }else{
      pile(h,brace,z,-.192,.104)
      h.wood.beam([-x,-.138,z],[x,-.138,z],.178,.091,ink)
      h.wood.beam([x,-.753,z],[.748,-.154,z],.103,.136,cedar)
    }
  }
  ropeCoil(h,x,stations[5])
  wharfSwash(h,stations,x,brace)
  const update=h.finish(reduce)
  villagePaint(h.root)
  const show=skyline([h.root],far,72,88)
  return (t,dt,eye)=>{
    if(show(eye))update(t,dt,eye)
  }
}
