import * as T from 'three'
import {V,col,tint,type Hue,type Draw} from './shape.ts'
import {TAU,clamp,smooth,mix} from './math.ts'
import type {Joint,Tailor,Surface,Influence} from './people.ts'
import type {Jacket,Sleeve} from './expedition.ts'
import {sleeveFold} from './sleeve-fold.ts'

const {PI,floor,max,min,abs,sin,cos,exp}=Math
const hill=(x:number,peak:number,width:number)=>exp(-(((x-peak)/width)**2))
type Dye=T.Color
type Stitch=(a:number,v:number)=>[T.Vector3,Dye]
type Path=(v:number)=>T.Vector3

// All pattern dimensions use metres on the unscaled body. Project the
// necklace onto the finished knit before scaling either piece.
function cut(g:Tailor,root:Joint,k:number,bind:Influence){
  return (stock:Surface,draw:(d:Draw)=>void)=>{
    g.stock(stock)
    g.piece(root,d=>{
      const start=d.pos.length
      draw(d)
      for(let i=start;i<d.pos.length;i++)d.pos[i]*=k
    },bind)
  }
}
type Make=ReturnType<typeof cut>

// The loops share the first vertex across the seam. Rows can be packed
// close to a rolled edge without spending the same density on flat wool.
function knit(d:Draw,cols:number,steps:number,stitch:Stitch){
  for(let j=0;j<=steps;j++)for(let i=0;i<cols;i++){
    const u=i/cols,v=j/steps
    const [p,c]=stitch(TAU*u,v)
    const a=d.add(p,c,u,v)
    if(j){
      const b=i===cols-1?a+1-cols:a+1
      d.quad(a-cols,b-cols,b,a)
    }
  }
}
function row(table:number[][],v:number){
  const last=table.length-1,f=clamp(v)*last,i=min(last-1,floor(f)),t=f-i
  const a=table[max(0,i-1)],b=table[i],c=table[i+1],e=table[min(last,i+2)]
  return b.map((p,j)=>p+.5*t*(c[j]-a[j]+t*(2*a[j]-5*p+4*c[j]-e[j]+t*(3*(p-c[j])+e[j]-a[j]))))
}
function sew(d:Draw,fn:Path,r:number,c:Hue,steps=36){
  const course=Array.from({length:steps+1},(_,i)=>fn(i/steps))
  const closed=course[0].distanceToSquared(course[steps])<=1e-14
  const sides=4,start=d.pos.length
  d.stroke(course,r,c,sides,steps,1,!closed)
  if(closed){
    // Transport around the sleeve returns with a slightly rotated frame.
    // Share the end section in bind space so both UV edges get identical weights.
    const last=d.pos.length-3*(sides+1)
    for(let i=0;i<3*(sides+1);i++)
      d.pos[start+i]=d.pos[last+i]=(d.pos[start+i]+d.pos[last+i])*.5
  }
}
function wool(base:Hue,trim:Hue,val:number){
  return tint(base,clamp(.82*val,.247,1.09)).lerp(col(trim),.049+.153*smooth(.914,.24,val))
}


// The dropped shoulder is the seam where sleeve and yoke meet. Keep the
// edge below the armhole and fully weighted to the upper arm on both sides.
function drop(s:number,a:number){
  const x=sin(a),z=cos(a)
  return V(.062*x+s*(.007+.031*smooth(.05,.978,-s*x)),
    -.147-.006*s*x-.0043*cos(a+s*.78),.065*z+.0015)
}
const sleeveCount=52

export function pullover({g,f,hip,neck,ribs,sleeves}:Jacket){
  const k=f.scale,H=(f.head-f.hip)/k,W=f.chest/k,A=f.waist/k
  const broad=smooth(.88,1,A/W)
  const red=f.coat,shade=f.scarf
  const dye=(t:number)=>wool(red,shade,t)
  const waist:Influence=(_x,py)=>{
    const y=py/k
    const rise=mix(smooth(.055,.265,y),1,smooth(.151,H-.232,y))
    return [hip,ribs,rise]
  }
  // The yoke shares its first course with the torso. Give the following
  // courses distinct shoulder weights, keeping the final course on the arm.
  const arms:ReturnType<Influence>[]=[]
  let index=0
  const make=cut(g,hip,k,(x,y,z)=>arms[index++]??waist(x,y,z))
  const skin=cut(g,hip,k,(_x,y)=>[ribs,neck,smooth(H-.065,H+.026,y/k)])
  neckSkin(skin,H,f.skin)

  const floorY=H-.226
  const base=[
    // Fill the inside of the sash, leaving two millimetres of ease at
    // its sloping top. Taper the tucked portion below the visible knit.
    [.057,A-.003,.094,0,.42],[.08,A+.004,.100,0,.537],
    [.094,A+.004,.100,0,.649],[.103,A+.004,.100,.001,.829],
    [.109,A+.003,.100,.002,.939],[.111,A+.001,.099,.003,.934],
    [.121,A+.005,.101,.005,1.012],[.143,A+.002,.103,.005,.98],
    [.169,A-.003,.101,.003,.914],[mix(.169,floorY,.36),mix(A,W,.4)-.011,.103,.004,.899],
    [mix(.169,floorY,.68),W-.016,.109,.006,.936],[floorY,W-.012,.116,.006,.978],
  ]
  const shell=(a:number,y:number,w:number,b:number,bias:number,light:number):[T.Vector3,Dye]=>{
    const x=sin(a),z=cos(a),side=abs(x)
    const skirt=.01*z*smooth(.164,.108,y)
    const gather=smooth(.098,.124,y)*smooth(.319,.163,y)
    const fall=.011*sin(5*a+.69)+.006*cos(8*a-.819)+.0028*sin(13*a+.51)
    const wind=y+.027*cos(3*a+.39)+.017*sin(6*a-2.06*y)
    const twist=wind+.034*x-.044*z
    const bunch=.0051*sin(83*wind-.9)+.0044*sin(116*twist+.427)-.0059*hill(twist,.191,.019)
    const drag=.0071*hill(twist,.253,.03)-.0057*hill(twist,.227,.02)
    const vertical=.0057*sin(7*a+14*wind+.831)+.0036*cos(12*a-8*y)+.00186*sin(17*a+3.29*y)
    const crimp=.0055*hill(side,.741,.075)-.0074*hill(side,.832,.062)
    const dart=crimp*hill(y,H-.17,.077)
    const crease=.008*hill(y-H+.115-.026*x*x+.007*sin(4*a),0,.012)*
      smooth(.733,.209,side)*max(z,0)
    const fold=(bunch+.46*vertical)*gather+.77*vertical*hill(y,.209,.11)+drag*hill(y,.24,.106)
    const amount=smooth(.1,.132,y)*smooth(H-.034,H-.088,y)
    const rad=amount*(.71*fold+dart+.78*crease+.0021*sin(5*a+21*y))
    // Continue the underarm hollow down to the lowest sleeve course.
    const armhole=side**5*(.027*hill(y,H-.228,.073)+.011*hill(y,H-.287,.059))
    // Let the back of the shoulder fall away from the neck. The first
    // yoke course follows this slope before turning down into the sleeve.
    const slope=.01*smooth(.044,.131,side*w)*smooth(H-.167,H-.044,y)
    const p=V((w+rad-armhole)*x,
      y+skirt+fall*hill(y,.134,.029)*.814+.0067*x*gather+.032*side**2*hill(y,H-.216,.082)-slope,
      bias+(b+rad)*z)
    const cloth=light-.235*hill(y,H-.099+.026*x*x,.018)*smooth(.82,.207,side)+11*vertical*hill(y,.206,.08)+gather*bunch*10
      -.28*side**5*hill(y,H-.214,.066)+crease*11+12*dart
    return [p,dye(cloth)]
  }
  let depth!:Depth,neckline!:Path
  make('knit',d=>{
    const offset=d.count,start=d.indices.length
    const half=sleeveCount/2,res=42
    const frontEdge:number[][]=[[],[]],backEdge:number[][]=[[],[]]
    let previous:number[][]=[]
    const low=41
    // Split the front and back along two openings and join the sides again
    // above the shoulder. Every opening has as many vertices as the sleeve.
    for(let j=-low;j<=half;j++){
      const angle=max(0,j)*PI/half,u=.45*(1-cos(angle))+.1*max(j,0)/half
      const span=PI*.5-.776*sin(angle)
      const course:number[][]=[[],[]]
      const closed=j<=0||j===half
      for(const side of [0,1]){
        for(let i=0;i<=res;i++){
          if(side&&closed&&(i===0||i===res)){
            course[1].push(course[0][res-i])
            continue
          }
          const a=PI*side+span*(2*i/res-1)
          let point:[T.Vector3,Dye]
          if(j<0){
            const [y,w,b,bias,light]=row(base,(j+low)/low)
            point=shell(a,y,w,b,bias,light)
          }else{
            const w=W-.012+.022*smooth(0,.47,u)-(W-.079)*smooth(.59,1,u)
            const b=.118+.004*sin(PI*u)-.09*u**2
            const bias=.006-.012*u*u
            const y=floorY+.183*u-.013*cos(a)*u*u+.0027*sin(3*a-.61)*u
            point=shell(a,y,w,b,bias,1.004-.157*smooth(.649,.948,u))
          }
          course[side].push(d.add(...point))
        }
        if(previous.length){
          const a=previous[side],b=course[side]
          // Follow the opening as it widens. The opposite diagonal can
          // cross the fabric where a new underarm course turns the corner.
          for(let i=0;i<res;i++){
            if(j>0&&(i<res/2)!==(j<=half/2))d.quad(a[i+1],b[i+1],b[i],a[i])
            else d.quad(a[i],a[i+1],b[i+1],b[i])
          }
        }
      }
      if(j>=0){
        frontEdge[0].push(course[0][0]);frontEdge[1].push(course[0][res])
        backEdge[0].push(course[1][res]);backEdge[1].push(course[1][0])
      }
      previous=course
    }
    // The tucked fabric continues inwards beneath the high neck.
    const [a,b]=previous
    for(let i=0;i<res;i++){
      if(i<res-1)d.indices.push(a[i],a[i+1],b[res-1-i])
      if(i>0)d.indices.push(a[i],b[res-1-i],b[res-i])
    }
    for(const side of [0,1]){
      const {shoulder,cap}=sleeves[side],s=side?1:-1
      const edge=frontEdge[side].concat(backEdge[side].slice(1,-1).reverse())
      const n=edge.length
      let prior=edge
      for(let layer=1;layer<=14;layer++){
        const t=layer/14,q=1-t,next:number[]=[]
        for(let i=0;i<n;i++){
          const theta=i*TAU/n,phase=s*(theta-PI*.5),z=sin(theta)
          const top=smooth(.1,.965,-cos(theta)),pit=smooth(.126,.966,cos(theta))
          // Transfer the lift gradually to avoid buckling the crown in
          // an overhead stretch. Leave a little room in front for reach.
          const arm=t**(1.16+top*(.16-.24*smooth(.39,.8,t)))
          const upper=(.62+.045*top)*smooth(.01,.46,t)*(1-arm)
          const v=edge[i]*3
          const a=V(d.pos[v],d.pos[v+1],d.pos[v+2])
          const b=drop(s,phase).add(V(W*s,H-.105,0))
          // When the waist is as wide as the chest, open the lower bridge
          // outwards before the front panel turns around the lifted arm.
          const bridge=broad*pit
          // Roll the first courses up and out at the front, then relax
          // towards the sleeve. Keep both ends of this Bézier fixed so
          // a narrow shoulder can swing back without inverting the knit.
          const roll=pit*smooth(.1,.68,z)
          const control=a.clone().add(V(s*(.047+.043*top-.034*pit+.025*bridge+roll*(.033*z-.0195)),
            .009*top-.018-.004*bridge+roll*(.0092-.0043*z),-.011*z+roll*(.0064*z-.0012)))
          const c=b.clone().add(V(s*(.0093*roll-.002),.061+.132*top-.04*pit-.0023*roll,
            .006*z-.0039*roll))
          const p=a.multiplyScalar(q*q*q).addScaledVector(control,3*q*q*t).addScaledVector(c,3*q*t*t).addScaledVector(b,t*t*t)
          const pull=(.0047*hill(t,.58+.12*z,.113)-.0036*hill(t,.721+.144*z,.062))*smooth(1,.842,t)
          // A little extra depth across the crown keeps the knit from
          // flattening as the elbow rises. Both sewn ends stay fixed.
          p.z+=pull*z*(.853+.163*s)+(.008*(z**5-bridge)+.018*top*z)*sin(PI*t)
          const ease=sin(PI*t)*(.5+t)*smooth(.27,.82,z)
          p.x+=.006*s*ease
          p.y-=.008*ease
          const val=new T.Color(d.colors[v],d.colors[v+1],d.colors[v+2])
          const h=d.add(p,val.lerp(dye(1.02+18*pull-.28*pit),smooth(0,.36,t)))
          next.push(h)
          arms[h-offset]=[ribs,cap,upper,shoulder,arm]
        }
        for(let i=0;i<n;i++){
          const j=(i+1)%n
          if(s>0)d.quad(prior[i],next[i],next[j],prior[j])
          else d.quad(prior[j],next[j],next[i],prior[i])
        }
        prior=next
      }
    }
    neckline=funnel(d,H,dye)
    depth=front(d,start,H)
  })
  necklace(cut(g,hip,k,waist),H,depth,neckline)
  g.stock('cloth')
}


function neckSkin(skin:Make,H:number,base:Hue){
  skin('skin',d=>{
    const rows=[
      [-.081,.052,.048,-.006],[-.054,.045,.045,-.007],
      [-.014,.041,.043,-.008],[.017,.042,.044,-.008],
      [.046,.043,.044,-.008],[.078,.044,.046,-.007],
    ]
    knit(d,44,24,(a,v)=>{
      const [y,x,z,bias]=row(rows,v)
      const chin=smooth(-.57,.499,cos(a))
      const cast=smooth(-.012,.001,y+.012*chin-.007*sin(2*a+.47))
      const c=tint(base,.923-.293*smooth(-.018,-.058,y))
      return [V(x*sin(a),H+y,z*cos(a)+bias),c.lerp(col(0xa6594a),cast*(.501+.427*chin))]
    })
  })
}

// Each raised rib crosses the top fold and dies into the shaded inner rim.
// The bottom turn follows a different curve, as the knit pools at the neck.
function funnel(d:Draw,H:number,dye:(t:number)=>Dye){
  const rows=[
    [-.092,.065,.064,.463],[-.082,.079,.079,.512],
    [-.078,.083,.082,.939],[-.072,.082,.079,.881],
    [-.069,.077,.076,.763],[-.065,.077,.076,.791],
    [-.061,.078,.078,.938],[-.055,.078,.077,.963],
    [-.044,.074,.074,.953],[-.032,.069,.069,.965],
    [-.022,.065,.065,1.055],[-.015,.063,.062,1.053],
    [-.012,.06,.059,1.041],[-.014,.055,.054,.881],
    [-.019,.053,.052,.648],[-.034,.052,.05,.441],
    [-.045,.051,.047,.411],[-.058,.045,.042,.383],
  ]
  const stitch:Stitch=(a,v)=>{
    const [y,w,b,light]=row(rows,v)
    const gather=.0032*sin(3*a+.774)+.00166*sin(6*a+v*3-.834)
    const crease=.0025*cos(4*a+v*3+.791)+.0015*sin(7*a+v*4.995)
    const course=48*(a+.015*cos(3*a-v*3.06)+.033*sin(2.57*v+.79))
    const rib=cos(course)*smooth(.261,.375,v)*smooth(.916,.693,v)
    const lift=crease+.00071*rib
    const drape=-.013*cos(a)-.0025*sin(2*a-.286)-.0037-.0027*sin(3*a-v*.763)
    const p=V((w+lift)*sin(a),H+y+drape+gather,(b+lift)*cos(a)-.0064)
    return [p,dye(light+.167*rib-.164*hill(v,.245,.031)+14.8*crease)]
  }
  knit(d,192,26,stitch)
  return (a:number)=>{
    const [p]=stitch(a,.513)
    return p.addScaledVector(V(sin(a),0,cos(a)),.00318)
  }
}


// Retain only front-facing projected triangles in the necklace's reach.
// This includes any change of chest width, collar roll or knitted fold.
type Depth=(x:number,y:number)=>number
function front(d:Draw,start:number,H:number):Depth{
  const faces:number[][]=[]
  for(let i=start;i<d.indices.length;i+=3){
    const [a,b,c]=[3*d.indices[i],3*d.indices[i+1],3*d.indices[i+2]]
    const p=d.pos,x=p[a],y=p[a+1],z=p[a+2]
    if(y<H-.313||abs(x)>.128||z<-.016)continue
    const ux=p[b]-x,uy=p[b+1]-y,vx=p[c]-x,vy=p[c+1]-y
    const det=ux*vy-uy*vx
    if(abs(det)<1e-10)continue
    faces.push([x,y,z,vy/det,-vx/det,-uy/det,ux/det,p[b+2]-z,p[c+2]-z])
  }
  return (x,y)=>{
    let height=0
    for(const f of faces){
      const dx=x-f[0],dy=y-f[1],u=dx*f[3]+dy*f[4]
      if(u<0||u>1)continue
      const v=dx*f[5]+dy*f[6]
      if(v>=0&&u+v<=1)height=max(height,f[2]+u*f[7]+v*f[8])
    }
    return height
  }
}

const gold=0xa86839,pale=0xeab475
type Place=(x:number,y:number,z:number)=>T.Vector3

function necklace(make:Make,H:number,depth:Depth,neckline:Path){
  // Fit the plane of the pendant to the knit and sit the backing on the
  // highest fold under the rim. The central stone faces the same direction.
  const y=H-.218,x=.003
  const slopeX=clamp((depth(x+.019,y)-depth(x-.019,y))/.038,-.37,.37)
  const slopeY=clamp((depth(x,y+.02)-depth(x,y-.02))/.04,-.47,.47)
  const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),V(-slopeX,-slopeY,1).normalize())
  const root=V(x,y,depth(x,y))
  const place:Place=(dx,dy,dz)=>V(dx,dy,dz).applyQuaternion(q).add(root)
  for(let i=0;i<24;i++){
    const a=TAU*i/24,p=place(.0175*sin(a),.022*cos(a),0)
    root.z+=max(0,depth(p.x,p.y)-p.z)
  }
  root.z+=.00094
  make('metal',d=>{
    const hook=place(0,.0181,.00357)
    for(const s of [-1,1]){
      const n=42,path:T.Vector3[]=[]
      const from=1.107,end=neckline(s*from)
      for(let i=0;i<=n;i++){
        const t=i/n,dx=mix(hook.x,end.x,t**.795)
        const dy=mix(hook.y,end.y,(t+.72*t**8*(1-t))*(1-.986*hill(t,0,.09)))
        const z=mix(hook.z,depth(dx,dy)+.00256,smooth(.012,.15,t))
        path.push(V(dx,dy,mix(z,end.z,smooth(.958,1,t))))
      }
      // Tension can lift the chain over a hollow but cannot pull it
      // through the cloth. The return follows the ribbing around the nape.
      for(let j=0;j<64;j++)for(let i=1;i<n;i++){
        path[i].z=max(path[i].z,.5*(path[i-1].z+path[i+1].z))
      }
      for(let i=1;i<=23;i++)path.push(neckline(s*mix(from,PI,i/23)))
      const curve=new T.CatmullRomCurve3(path)
      const count=2*Math.round(curve.getLength()/.00766)
      for(let j=0;j<count;j++){
        const t=(j+.5)/count,o=curve.getPointAt(t)
        const along=curve.getTangentAt(t)
        const across=V().crossVectors(along,V(s*.975*smooth(.41,.675,t),.015,1-1.958*smooth(.474,.955,t))).normalize()
        across.applyAxisAngle(along,j%2?.8:-.77)
        const out=V().crossVectors(along,across)
        const base=d.count,gauge=j<3?.000276:.00033
        // Alternating fine oval links. A tiny flat on the wire gives the
        // metal one short glint instead of a solid white line at a distance.
        for(let a=0;a<8;a++){
          const angle=TAU*a/8,c=cos(angle),b=sin(angle)
          for(let k=0;k<4;k++){
            const turn=TAU*k/4+.46,r=gauge*cos(turn)
            const p=o.clone().addScaledVector(along,(.00259+r)*c)
              .addScaledVector(across,(.00118+r)*b).addScaledVector(out,gauge*sin(turn))
            d.add(p,tint(j%2?gold:pale,.726-.133*k),t,0)
            const i=base+a*4+k,h=base+(a+1)%8*4+k,m=k===3?-3:1
            d.quad(i,h,h+m,i+m)
          }
        }
      }
    }
    setting(d,place)
  })
  make('glass',d=>garnet(d,place))
}


// The small brass setting borrows the four points on a compass rose.
// Each curled arm is part of the rim and meets the cabochon at its tip.
function setting(d:Draw,p:Place){
  const metal=[
    [.006,.0002,.462],[.0114,.00013,.447],[.0127,.001,.686],
    [.013,.0025,.877],[.0126,.0037,1.23],[.0113,.0041,.934],
    [.0111,.0033,.617],[.0101,.0032,.613],[.01,.0044,.981],
    [.0091,.0047,1.077],[.0087,.0031,.589],
  ]
  knit(d,36,12,(a,v)=>{
    const [r,z,val]=row(metal,v)
    const radius=r+.00081*cos(4*a)*smooth(.764,.353,v)
    return [p(radius*sin(a),-1.112*radius*cos(a),z),tint(gold,val)]
  })
  const bail=(a:number)=>p(.00182*sin(a),.0178+.00465*cos(a),.00312+.00282*sin(a))
  d.stroke(Array.from({length:17},(_,i)=>bail(TAU*i/16)),.00119,pale,6,16,1,false)
  for(const s of [-1,1]){
    const point=(x:number,y:number,z:number)=>p(s*x*.001,y*.001,z*.001)
    d.stroke([point(6,-9,2),point(10,1,3),point(15,3,3.2),point(16,6,3.6),point(15,7,4)],
      [.0011,.0019,.00132,.00093,.00043],gold,6,12)
    d.stroke([point(10,5,1),point(8,12,2),point(3,13.5,3.6),point(0,14.2,4.2)],
      [.00182,.00127,.00123,.00082],pale,6,9)
  }
  for(let i=0;i<4;i++){
    const a=PI*i/2,x=sin(a),y=-cos(a)
    const at=(w:number,h:number,z:number)=>p(.001*(x*h-y*w),.001*(y*1.118*h+x*w),.001*z)
    const b=d.count
    for(const [w,h,z,c] of [[0,8.46,5.27,1],[-2.2,12,3.7,.568],[0,i?14.75:16.26,3,.721],
      [2.2,12,3.7,.669],[0,11.36,5.87,1.12],[0,11.36,.8,.419]]){
      d.add(at(w,h,z),tint(pale,c))
    }
    for(let j=0;j<4;j++){
      const n=b+(j+1)%4
      d.indices.push(b+j,n,b+4,b+j,b+5,n)
    }
  }
}
function garnet(d:Draw,p:Place){
  const n=40,m=10,centre=d.add(p(0,0,.0102),0xbd192b,.5,.5)
  for(let j=1;j<=m;j++)for(let i=0;i<n;i++){
    const a=i*TAU/n,t=j/m*1.62,r=sin(t),x=r*sin(a),y=-r*cos(a)
    const ember=hill(y,-.456,.316)*hill(x,.162,.722)
    const gleam=hill(x,-.363,.228)*hill(y,.53,.213)
    const pigment=col(0xb5091b).lerp(col(0x4b0e2c),smooth(.44,1,r))
      .lerp(col(0xff7016),.876*ember).lerp(col(0xffecce),.857*gleam)
    const index=d.add(p(.00972*x,.01076*y,.0037+.0065*cos(t)),pigment,x*.5+.5,y*.5+.5)
    const next=i+1===n?index+1-n:index+1
    if(j===1)d.indices.push(centre,index,next)
    else d.quad(index-n,index,next,next-n)
  }
}


export function pulloverSleeve(spec:Sleeve){
  const {g,f,s,wrist,elbow,shoulder,rig}=spec
  const k=f.scale,arm=f.arm/k,bend=(elbow.rest.y-wrist.rest.y)/k
  const knitwear=cut(g,wrist,k,sleeveFold(spec,(x,y,z)=>{
    // The join around the upper arm is one knitted course split between
    // two meshes. Finish the elbow blend before the lowest point of drop()
    // so both halves of that course follow the same shoulder frame.
    const dy=y/k-bend,u=dy/(dy<0?.12:min(.13,arm-bend-.158))
    if(u<=-1)return rig.jacket(x,y,z)
    if(u>=1)return [elbow,shoulder,1]
    const t=u*(1.13-.13*u*u)
    return [rig.hinge,elbow,.25*(1-t)**2,shoulder,.25*(1+t)**2]
  }))
  const dye=(t:number)=>wool(f.coat,f.scarf,t)
  const palm=cut(g,wrist,k,rig.skin)
  palm('skin',d=>{
    const rows=[[.001,.02088,.02464],[.007,.02127,.02517],[.014,.02174,.02552],
      [.03,.02289,.0258],[.048,.0248,.0269]]
    knit(d,40,9,(a,v)=>{
      const [y,x,z]=row(rows,v)
      const colour=tint(f.skin,1-.679*smooth(.019,.044,y)).multiply(new T.Color(1.009,.996,.999))
      return [V(x*sin(a),y,z*cos(a)),colour]
    })
  })

  // Stitch the wristband separately. All the excess length of the sleeve
  // pools above it, creating long soft flutes and shorter creases inside.
  const band=[
    [.039,.022,.024,.461],[.02,.025,.027,.521],[.012,.024,.028,.698],
    [.009,.026,.03,.833],[.011,.029,.033,1.016],[.015,.03,.034,1.026],
    [.044,.033,.036,.946],[.061,.034,.037,.912],[.065,.035,.038,.886],
    [.067,.037,.039,.943],[.07,.036,.039,.677],[.076,.031,.035,.471],
  ]
  knitwear('knit',d=>{
    knit(d,96,15,(a,v)=>{
      const [y,w,r,light]=row(band,v)
      const twist=a+.023*sin(2*a+v)+.035*v
      const rib=smooth(.192,.39,v)*smooth(.914,.739,v)*cos(24*twist)
      const extra=.00063*rib+.00066*sin(3*a+v)
      return [V((w+extra)*sin(a),y*.849+.0045*cos(a+.65*s),(r+extra)*cos(a)),dye(light+.138*rib)]
    })
  })
  // Space the last rows relative to this arm. Fixed lengths sent the
  // crease below the piping back through the wool on shorter frames.
  const lower=(t:number)=>mix(.125,bend,t)
  const upper=(t:number)=>mix(bend,arm-.147,t)
  const folds=[
    [.068,.031,.035,.003,.536],[.059,.035,.038,.005,.659],
    [.055,.045,.045,.007,.735],[.064,.052,.053,.008,.949],
    [.077,.055,.055,.01,1.064],[.099,.054,.054,.013,.988],
    [.125,.053,.054,.017,.869],[lower(.22),.056,.057,.015,.943],
    [lower(.37),.061,.061,.017,1],[lower(.51),.063,.061,.02,1.058],
    [lower(.67),.057,.056,.015,.939],[lower(.79),.056,.057,.017,.916],
    [lower(.9),.064,.062,.019,1.027],[bend+.006,.065,.063,.018,.946],
    [upper(.19),.063,.062,.015,.88],[upper(.36),.066,.065,.012,.973],
    [upper(.54),.064,.066,.005,.952],[upper(.7),.066,.067,.002,1.02],
    [upper(.85),.066,.068,0,1.055],[upper(1),.065,.068,0,1.015],
  ]
  const section=(a:number,time:number,lift=0):[T.Vector3,number]=>{
    const v=time*2/3
    const [y,w,b,tilt,light]=row(folds,time)
    const x=sin(a),z=cos(a),u=s*a
    const turn=cos(u+.635),release=smooth(.018,.177,v)
    const twist=v+.024*sin(u+1.277)+.029*cos(2*u-.842+.6*s)
    const twist2=v-.054*sin(u-.47)+.025*sin(3*u+v*4.07+s)
    const line=v+.079*cos(u-.117)+.018*sin(2*u+.431*s)
    const stress=smooth(-.93,.661,turn)
    const crease=.12*hill(twist,.281,.035)-.155*hill(twist,.321,.019)
      +.091*hill(twist2,.409,.021)-.128*hill(twist2,.439,.025)
      +.12*hill(twist,.5,.026)-.111*hill(twist,.537,.021)
      -.129*hill(line,.614,.024)+.094*hill(line,.652,.035)
    const gathered=.076*sin(4*a+4.726*v+s)+.046*cos(7*a+v*6.07+.789*s)
      +.042*sin(9*a-v*2.34-.25)
    const tension=-.146*hill(line,.124,.022)+.117*hill(line,.171,.031)
    const dart=-.084*hill(twist2,.696,.034)+.081*hill(twist2,.734,.029)
    const pull=crease*(.338+.481*stress)+.76*tension+.79*dart
    const drape=gathered*(hill(v,.157,.163)+.485*hill(v,.48,.114))
    // Preserve the turned cuff and dropped yoke. Take up ease in the
    // forearm instead of stacking full-width rings along its entire length.
    const taper=smooth(.031,.202,time)*(1-smooth(.668,.969,time))
    const body=1-.2*taper+(.75*pull+.59*drape)*release-.053*hill(v,.359,.281)*smooth(-.339,-.934,s*x)
    const p=V((w*body+lift)*x+s*(.009*release+.015*smooth(.11,.91,-s*x)*smooth(.56,.826,time)),
      y+tilt*(1-.14*taper)*turn+release*.0067*sin(2*a+.691*s+v*6.815),
      (b*body+lift)*z+.004*release-.011*hill(v,.479,.146))
    const cross=smooth(.881,1,time)
    const end=drop(s,a).add(V(lift*x,arm+(time-1)*(arm-.147-bend)*2.85,lift*z))
    p.lerp(end,cross)
    const val=light+1.88*pull+1.36*drape-.268*smooth(.021,-.923,s*x)*release
    return [p,mix(val,1.016-.261*smooth(.124,.933,-s*x),cross)]
  }
  knitwear('knit',d=>{
    knit(d,sleeveCount,60,(a,v)=>{
      const [p,t]=section(a,v)
      return [p,dye(t)]
    })
    for(const [v,c] of [[.999,.423],[.989,1.115]]){
      sew(d,t=>section(t*TAU,v,.00064)[0],.00106,dye(c),sleeveCount)
    }
    sew(d,t=>section(-s*1.84+.148*sin(t*5.576),mix(.04,.996,t),.00049)[0],.0009,dye(.535),44)
  })
  g.stock('cloth')
}
