import {Draw,V,col,tint,type Hue} from './shape.ts'
import {TAU,mix,random,smooth} from './math.ts'
import {lumaPlan,opening} from './luma-plan.ts'
import {turn,type Marks} from './luma-draw.ts'

const {abs,cos,sin,PI,max,min}=Math
const clay=[0xd19869,0xc3835c,0xd59d77,0xc68b67,0xd9a06a]
const stone=[0xe5b98a,0xedc89d,0xe7be90,0xf0ca90,0xeebb83,0xf4cf9a]
const lagoon=0x418683,bronze=0xb77545,shell=0xffdf9d
const axis=-34.5

// The whole walk shares one painted mesh. Across the road u is the
// mason's course, v the direction of travel. Heights are in metres above
// the shelf. Leave the shop sills and the tea stand on the original floor.
export function street({mass:d}:Marks){
  const rng=random(55179)
  const pick=(set:number[])=>set[Math.floor(set.length*rng())]
  function panel(l:number,r:number,a:number,b:number,h:number,c:Hue,edge:Hue=c):void{
    if(l>r)return panel(r,l,a,b,h,edge,c)
    d.quad(d.add(V(l,h,a),c),d.add(V(l,h,b),c),d.add(V(r,h,b),edge),d.add(V(r,h,a),edge))
  }
  // A chipped shoulder and a lighter, offset rubbed patch on the face.
  // Individual stones are flush. Use colour for the shallow edge wear.
  function flag(l:number,r:number,a:number,b:number,h:number,c:Hue,wear:number,broken=false,plain=false){
    const w=r-l,n=b-a
    const grain=min(w,n),jitter=broken?.18:.015
    const p=grain*(.012+(.117+jitter)*rng()**2),q=grain*(.018+(.091+jitter)*rng()**2)
    // Alternate the cut so two opposite missing corners do not draw
    // repeating diamonds. Rubbed faces keep their lighter centre.
    const flip=rng()<.5,mirror=(x:number)=>flip?r-x:l+x
    const add=(x:number,y:number,value:number)=>d.add(V(mirror(x),h,y),tint(c,value))
    const cx=w*(.31+.29*rng()),cy=mix(a,b,.34+.24*rng())
    // Side lanes save the extra central vertex and three triangles.
    const j=plain?d.count:add(cx,cy,1.04+.147*wear)
    const nick=grain*jitter
    add(p*.21,a+p,.81)
    add(nick*rng(),b-nick*rng(),.91+.12*rng())
    add(w-q,b-.17*q,.96)
    if(!plain)add(w-.15*q,b-q,1.08)
    add(w-nick*rng(),a+nick*rng(),.91)
    add(p,a,.85+.24*rng())
    for(let i=0;i<(plain?3:6);i++){
      const f=j+1+i,g=j+1+(i+1)%6
      d.indices.push(j,flip?g:f,flip?f:g)
    }
  }
  // Fine scuffs along the tread and shell splinters in the verge.
  function chip(u:number,v:number,h:number,r:number,c:Hue){
    const w=r*(.14+.21*rng()),s=r*(rng()-.5)
    d.quad(d.add(V(u-w,h,v),tint(c,.812)),d.add(V(u+s,h,v+r),c),
      d.add(V(u+w+.27*s,h,v+.27*r),c),d.add(V(u-s,h,v-r),tint(c,1.16)))
  }
  // A thin stain of iron and moss where the curbs shed water. Break
  // the outline with a few wedges so it never forms a second kerb.
  function damp(l:number,r:number,a:number,b:number,s:number,h:number){
    const length=b-a,span=min(.327,length*.42)
    if(span<.04)return
    d.sheet(1,length<1.5?1:2,(u,v)=>{
      const drip=.34+.66*sin(mix(l,r,v)+2.7*mix(a,b,v))**2
      return V(mix(l,r,v)+s*u*span*drip,h,mix(a,b,v))
    },(u,v)=>u===0?tint(0x967743,.89):0x9dba52,undefined,s>0)
  }
  const doors:{v:number,w:number,side:number,road:number}[]=[]
  // Table bays widen into the street, leaving the centre of the threshold
  // visible behind the people who work there. Rear lanes are narrower.
  for(const lot of lumaPlan)for(const front of [true,false]){
    const gap=opening(lot,front)
    if(!gap)continue
    const s=front?lot.face:-lot.face
    const start=lot.z+s*lot.d/2
    const road=[-60,axis,-9].find(z=>(z-start)*s>0&&abs(z-start)<17)
    const end=road===undefined ? start+s*1.29 : road-s*(road===axis?3.55:2.3)
    const tea=lot.name==='Tea steps'
    const garden=road===axis&&abs(220-lot.x)<9
    // Four garden paths land on the court, between tree beds and piers.
    const stop=((garden?axis-s*4.9:end)-start)*s
    const flare=garden?1.06:lot.open?2.82:tea?2.47:front?1.74:1.26
    if(road!==undefined&&!garden)doors.push({v:lot.x+(tea?.65:0),side:s,road,w:flare})
    if(stop<.45){
      if(stop>.29)turn(d,lot.x,start,s===1?0:PI,()=>panel(-.49*gap,.49*gap,.289,stop,.004,bronze))
      continue
    }
    const n=Math.ceil(stop/.9)
    turn(d,lot.x,start,s===1?0:PI,()=>{
      const edge=(t:number)=>mix(.48*gap,flare,t*t)
      const drift=(t:number)=>tea?.65*t:0
      const sill=lot.open?.04:.289
      for(let i=0;i<n;i++){
        const u=i/n,v=(i+1)/n
        const a=mix(sill,stop,u),b=mix(sill,stop,v),l=edge(u),r=edge(v)
        const x=drift(u),y=drift(v),w=max(2,Math.ceil((l+r)*.99))
        const shade=1-.28*(1-u)**3-.13*u*u
        const grout=tint(0xb18865,shade)
        d.quad(d.add(V(x-l,.002,a),grout),d.add(V(y-r,.002,b),grout),
          d.add(V(y+r,.002,b),grout),d.add(V(x+l,.002,a),grout))
        for(let k=0;k<w;k++){
          const left=x-l+2*l*k/w,right=left+2*l/w
          const lo=y-r+2*r*k/w,hi=lo+2*r/w
          const tone=tint(pick(tea||lot.open||garden?stone:clay),shade)
          const seam=.009
          d.quad(d.add(V(left+seam,.004,a+seam),tint(tone,.88)),d.add(V(lo+seam,.004,b-seam),tone),
            d.add(V(hi-seam,.004,b-seam),tint(tone,1.13)),d.add(V(right-seam,.004,a+seam),tone))
        }
        // Greenish fired borders beside the two shelves of an open hall.
        if(tea||lot.open)for(const e of [-1,1]){
          const j=x+e*(l-.136),k=y+e*(r-.136)
          d.quad(d.add(V(j-.069,.006,a+.012),bronze),d.add(V(k-.069,.006,b-.012),lagoon),
            d.add(V(k+.069,.006,b-.012),lagoon),d.add(V(j+.069,.006,a+.012),shell))
        }
        for(const side of [-1,1]){
          damp(x+side*l,y+side*r,a,b,side,.0017)
          if(garden||stop<1.2||sin(i*32.1+side*lot.x)<.12)continue
          const m=mix(a,b,.48+.12*cos(i*7+lot.x))
          const u=(x+y)*.5+side*((l+r)*.5+.098)
          chip(u,m,.0048,.083+.08*sin(i+lot.z)**2,tint(0xe4b870,.82))
          chip(u+.114*side,m+.096,.0067,.063,0x927344)
        }
      }
    })
  }
  // A darker circle under the feet of the tea stand. Use its three
  // spreading toes as the centre of a small sunplum seal.
  turn(d,182.82,-38.12,0,()=>{
    const seal=(r:number,R:number,h:number,inside:Hue,outside:Hue)=>{
      d.sheet(28,1,(u,v)=>V(cos(TAU*u)*mix(r,R,v),h,sin(TAU*u)*mix(r,R,v)),(u,v)=>v?outside:inside)
    }
    seal(.001,.595,.008,0x9c5742,0xd9a478)
    seal(.595,.678,.008,0x5d7766,0x859978)
    seal(.678,.703,.008,shell,bronze)
    for(let i=0;i<6;i++)turn(d,0,0,i*TAU/6,()=>{
      d.sheet(2,5,(u,v)=>V((u-.5)*(.015+.209*sin(PI*v)),.01,.132+.403*v),
        (u,v)=>tint(0xe9b972,.74+.17*u+.18*v),undefined,true)
    })
  })
  // Each interrupted gutter is a shallow glazed runnel edged with shell.
  // A worn cover stone spans it where people cross or push a market cart.
  function verge(c:number,from:number,to:number,span:number,main:boolean,east:boolean,s:number){
    const width=main?.66:.43
    const u=span-width
    const openings=doors.filter(a=>east&&a.road===c&&s===a.side)
    if(east)for(const v of [189,220,251])openings.push({v,w:v===220?3.35:2.32,side:s,road:c})
    const cuts=[from,to]
    for(const a of openings)for(const sign of [-1,1]){
      const p=a.v+sign*a.w
      if(p>from&&p<to)cuts.push(p)
    }
    cuts.sort((l,r)=>l-r)
    for(let i=0;i<cuts.length-1;i++){
      const a=cuts[i],b=cuts[i+1],len=b-a
      if(len<.04)continue
      const covered=openings.some(p=>abs((a+b)*.5-p.v)<p.w)
      const stoneLeft=covered?u:u+width*.46
      if(!covered){
        const start=east?a:a+.34,end=east?b:b-.34
        for(let k=0,n=Math.ceil((end-start)/2.22);k<n;k++){
          damp(span*s,span*s,mix(start,end,k/n),mix(start,end,(k+1)/n),s,.0024)
        }
        panel(u*s,(u+width*.46)*s,a,b,.005,0x79483a,0xb18a59)
        panel((u+.047)*s,(u+width*.38)*s,a,b,.007,main?0x498e8b:0x718780,0x245560)
        panel((u+.012)*s,(u+.047)*s,a,b,.007,0xc17b49,shell)
      }
      const n=Math.ceil(len/(covered?.88:main?1.26:1.78))
      for(let k=0;k<n;k++){
        const p=a+len*k/n,q=p+len/n
        const l=s*stoneLeft,r=s*span
        const tone=covered?pick(stone):pick(clay)
        if(main&&q-p>.09){
          flag(min(l,r)+.008,max(l,r)-.008,p+.01,q-.01,covered?.006:.008,tone,.47)
          if(!covered&&k%3===1){
            const v=mix(p,q,.34+.27*rng())
            for(const y of [-.107,0,.107])panel((u+.036)*s,(u+.274)*s,v+y-.026,v+y+.026,.009,bronze,shell)
          }
        }else panel(l,r,p+.011,q-.011,.006,tone,tint(tone,.81))
        if(covered||!main)continue
        // The old curb crumbles into the planted earth in small pockets.
        const edge=(span+.04+rng()*.113)*s
        chip(edge,mix(p,q,.23+.32*rng()),.004,.056+.11*rng(),pick(clay))
        chip((span-.14)*s,mix(p,q,.34+.38*rng()),.011,.031+.055*rng(),shell)
        if(k%3===0&&q-p>.86){
          // Light catches a lip of celadon on the chipped side of the drain.
          const center=(u+.121)*s
          const r=.127+.28*rng()
          const mid=(p+q)*.5
          d.quad(d.add(V(center-.023,.0085,mid-.19),0x34807e),d.add(V(center-.013,.0085,mid+r),0x54b1a3),
            d.add(V(center+.019,.0085,mid+.196),0x90cfac),d.add(V(center+.02,.0085,mid-.082),0x66b89c))
        }
      }
    }
  }
  function lane(c:number,from:number,to:number,half:number,east:boolean){
    const main=half>3,edge=half-(main?.66:.43),count=main?5:3
    turn(d,east?0:c,east?c:0,east?PI/2:0,()=>{
      const outer=main?0xc18e68:0xb68e70
      panel(-half,half,from,to,.003,outer)
      for(const s of [-1,1])verge(c,from,to,half,main,east,s)
      for(let j=0;j<count;j++){
        const l=edge*(2*j/count-1),r=edge*(2*(j+1)/count-1),u=(l+r)/2
        let a=from
        while(a<to){
          const n=main?.95+.81*rng():1.24+.84*rng()
          const b=to-a<n+.42?to:a+n
          // A broad worn track drifts through the middle. Sand settles
          // near the drain. Neither pattern needs a camera-space texture.
          const step=abs(u-.38*sin(.21*a+.53*c))/edge
          const wear=1-smooth(.14,1,step)
          const tone=col(pick(stone)).lerp(col(0xc99372),.52*(1-wear))
            .multiplyScalar(.88+.155*wear+.046*sin(.81*a+2*u))
          const gap=.006+.005*rng()
          flag(l+gap,r-gap,a+gap,b-gap,.006,tone,wear,false,!main)
          if(main&&rng()<.62){
            const p=l+.2+.57*rng(),q=mix(a,b,.34+.33*rng())
            chip(p,q,.0085,.089+.108*rng(),tint(tone,.82+.44*rng()))
            chip(p+.15,q+.05,.0105,.033+.036*rng(),tint(tone,1.18))
          }
          a=b
        }
      }
    })
  }
  // Stop each cross street at the edge of the next. Flushing all six
  // routes through each other used to require six stacked sheets.
  for(const z of [-60,-9])lane(z,166,276,2.3,true)
  for(const x of [189,220,251]){
    const h=x===220?3.325:2.275,middle=x===220?9.57:3.55
    for(const [a,b] of [[-80,-62.3],[-57.7,axis-middle],[axis+middle,-11.3],[-6.7,10]])lane(x,a,b,h,false)
  }
  lane(axis,166.78,210.43,3.55,true)
  lane(axis,229.57,275.22,3.55,true)
  // Where the path becomes a street the first flags are half buried in
  // the track. Their broken arcs feather the join instead of a cut line.
  for(const s of [-1,1])turn(d,s===1?166.78:275.22,axis,s*PI/2,()=>{
    const w=3.55
    for(let j=-5;j<=5;j++){
      const u=j*2*w/11,l=u-w/11,r=u+w/11
      const reach=.56+.89*(u/3.55)**2+.61*rng()
      const n=1+Math.floor(reach*1.2)
      panel(l,r,-reach,0,.003,abs(j)<4?0xdcb28a:0xb98560)
      for(let i=0;i<n;i++){
        const a=-reach*i/n,b=-reach*(i+1)/n
        flag(l+.013,r-.013,b+.012,a-.012,.005,tint(pick(stone),1-.20*abs(u)/w),.45,i===n-1)
      }
      const t=reach+.14+.3*rng()
      flag(l+.034+.136*rng(),r-.054,-t-.18-rng()*.28,-t,.006,pick(stone),.5,true)
      for(let k=0;k<6;k++){
        const x=mix(l+.08,r-.08,rng()),v=-t-.55-rng()**2*(abs(u)<2?.91:.45)
        chip(x,v,.0055+.0009*k,.028+.079*rng(),rng()<.47?pick(clay):pick(stone))
      }
    }
  })
  mosaic(d)
}

// At the crown the same glaze points down the four drains. Rings are
// laid from separate pieces with short etched lines at the expansion joints.
function mosaic(d:Draw){
  const point=(a:number,r:number,h:number)=>V(220+r*sin(a),h,axis+r*cos(a))
  const ring=(r0:number,r1:number,h:number,c:Hue,n=80)=>{
    d.sheet(n,1,(u,v)=>point(u*TAU,mix(r0,r1,v),h),c,undefined,true)
  }
  function centre(n:number,r:(a:number)=>number,h:number,c:Hue){
    const j=d.add(V(220,h,axis),c)
    for(let i=0;i<n;i++){
      const a=TAU*i/n
      d.add(point(a,r(a),h),c)
      d.indices.push(j,j+1+i,j+1+(i+1)%n)
    }
  }
  const rng=random(298)
  centre(80,()=>10.84,.027,0xc08968)
  for(const [r,R,n] of [[1.25,3.42,24],[3.42,6.55,36],[6.55,9.53,48],[9.53,10.83,64]]){
    for(let j=0;j<n;j++){
      const v=.012/r
      const c=col(stone[Math.floor(rng()*stone.length)])
      d.sheet(2,1,(u,t)=>point((j+u)*TAU/n+v*(1-2*u),mix(r+.008,R-.008,t),.032),
        (u,t)=>tint(c,.92+.078*t+.038*sin(PI*u)),undefined,true)
    }
  }
  for(const r of [1.24,3.35,9.44,10.53])ring(r,r+.116,.034,0xa46348)
  for(const r of [1.37,9.64,10.37])ring(r,r+.081,.034,lagoon)
  for(let i=0;i<12;i++){
    const angle=i*TAU/12
    const head=i%3===0,base=head?0x226173:0xba7447
    const tip=head?0x77bdac:0xe6ac67
    // Each pair of glazed leaves is divided by a narrow unglazed vein.
    for(const sign of [-1,1]){
      d.sheet(2,10,(u,v)=>{
        const r=mix(1.65,head?9.32:8.76,v)
        const bell=sin(PI*v)**.81
        const a=.058/r+(.003+.172*bell)*u
        return point(angle+sign*a,r,.036)
      },(u,v)=>col(base).lerp(col(tip),.11+.67*v+.11*sign).multiplyScalar(u===1?.77:1.01),undefined,sign===1)
    }
    const jewel=(r:number,radius:number,c:Hue)=>{
      const q=point(angle,r,.036)
      const p=d.add(q,c)
      for(let i=0;i<8;i++){
        d.add(q.clone().add(V(radius*sin(TAU*i/8),0,radius*cos(TAU*i/8))),tint(c,.96+.14*cos(TAU*i/8)))
        d.indices.push(p,p+i+1,p+1+(i+1)%8)
      }
    }
    if(!head)jewel(9.05,.188,bronze)
    jewel(10.04,.216,head?lagoon:bronze)
  }
  centre(48,()=>1.237,.032,lagoon)
  ring(.958,1.04,.034,shell,48)
  centre(64,a=>.79-.36*sin(4*a)**2,.034,shell)
}
