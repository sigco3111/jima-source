import {Draw,V,col,tint} from './shape.ts'
import {mix,TAU} from './math.ts'
import {homeStairsPlan,upperLevel} from './home-plan.ts'

type Palette={oak:number,dark:number,pale:number,clay:number,rail:number,deep:number,opal:number,lining:number}
const bronze=0xc27a39,gold=0xf6c367

// A turned foot, a painted neck and a polished seed. The shoulder of
// the post catches the rail so the small copper rings can sit clear.
function newel(wood:Draw,finish:Draw,c:Palette,x:number,z:number,foot:number,rail:number){
  const band=(a:number,b:number,u:number,v:number,hue:number)=>{
    finish.sheet(10,1,(i,j)=>{
      const r=mix(u,v,j)
      return V(x+r*Math.cos(i*TAU),mix(a,b,j),z+r*Math.sin(i*TAU))
    },(_i,j)=>tint(hue,.78+.31*j),undefined,true)
  }
  wood.beam([x,foot,z],[x,rail+.042,z],.083,.083,c.rail,[0,0,1],.48)
  band(foot,foot+.134,.071,.066,c.deep)
  band(foot+.134,foot+.156,.066,.056,bronze)
  band(rail-.12,rail-.092,.058,.071,bronze)
  band(rail-.092,rail+.06,.071,.071,c.deep)
  band(rail+.06,rail+.08,.071,.064,gold)
  band(rail+.08,rail+.099,.064,.036,c.lining)
  const rim=col(c.deep),glaze=col(c.opal)
  finish.egg([x,rail+.129,z],[.045,.056,.045],(_u,v)=>rim.clone().lerp(glaze,v),10,6)
  finish.egg([x,rail+.176,z],[.025,.014,.025],gold,8,4)
}

/** The walking surface interpolates between the two landings. Split the
 * first and last goings so the centre of each board sits on that line. */
export function homeStairs(id:number,wood:Draw,finish:Draw,c:Palette){
  const {bottomX,topX,z,width,steps}=homeStairsPlan[id]
  const sign=Math.sign(topX-bottomX)
  const span=Math.abs(topX-bottomX),run=span/steps,rise=upperLevel/steps
  const x=(s:number)=>bottomX+sign*s
  const slope=(s:number)=>s*upperLevel/span
  const h=width/2-.072,rail=.995
  const warm=col(c.pale).lerp(col(c.clay),.48)
  const worn=col(c.clay).lerp(col(c.pale),.24)
  const stain=col(c.dark).lerp(col(c.oak),.31)
  const board=(s:number,y:number,w:number,d:number,tone:number|ReturnType<typeof col>,bend=.21)=>
    wood.beam([x(s),y,z-h],[x(s),y,z+h],w,d,tone,[0,1,0],bend)
  board(run*.25,.002,run*.5,.004,c.oak)
  for(let i=1;i<=steps;i++){
    // Seat the next riser on the board, beyond its rounded rear edge.
    // This overlap keeps daylight out when looking up from below.
    const a=(i-.5)*run,b=Math.min(span,(i+.5)*run+.034),y=i*rise
    const lip=.016,thick=.051
    // Deeply recessed riser shadow, then a bevel catching window light.
    board(a+.023,y-(rise+thick)/2,.046,rise-thick+.004,stain)
    board(a+.005,y-thick-.013,.014,.023,c.dark)
    board((a-lip+b)/2,y-thick/2,b-a+lip,thick,tint(worn,.956+.058*Math.sin(i*7.51+id)),.27)
    board(a-lip,y-.019,.013,.026,warm,.54)
    for(const side of [-1,1]){
      const near=z+side*(h-.043),far=z+side*(h-.131)
      finish.beam([x(a+.026),y+.0006,near],[x(a+.026),y+.0006,far],.014,.002,bronze)
      finish.egg([x(a+.026),y+.001,far],[.013,.003,.013],gold,6,3)
    }
  }

  // Two sloping skirts carry the treads to the header. The dark reveal
  // below each cap draws a continuous diagonal when seen from the door.
  for(const side of [-1,1]){
    const p=z+side*h
    const edge=(dy:number,w:number,d:number,tone:number,offset=0)=>{
      const start=Math.max(0,(d*.65-dy)*span/upperLevel)
      wood.beam([x(start),slope(start)+dy,p+side*offset],
                [x(span-.059),slope(span-.059)+dy,p+side*offset],w,d,tone)
    }
    edge(-.048,.122,.269,c.oak)
    edge(.094,.129,.048,c.deep)
    edge(-.164,.124,.028,c.dark)
    edge(.058,.014,.015,gold,.063)
    // The post at the foot lands directly on the floor. At the crown
    // posts are fixed into the header, clear of the route around the end.
    newel(wood,finish,c,x(.074),p,0,rail+slope(.074))
    newel(wood,finish,c,x(span-.074),p,upperLevel-.13,rail+slope(span-.074))
    for(let i=1;i<steps;i++){
      const s=i*run,y=slope(s),heavy=i%5===0
      wood.beam([x(s),y+.073,p],[x(s),y+rail,p],heavy?.065:.039,.041,
        heavy?c.deep:c.rail,[0,0,1],.53)
      finish.stroke([[x(s),y+.74,p],[x(s),y+.779,p]],heavy?.044:.031,heavy?gold:bronze,7,1)
    }
    const slat=(dy:number,w:number,d:number,tone:number)=>
      wood.beam([x(.074),slope(.074)+dy,p],[x(span-.074),slope(span-.074)+dy,p],w,d,tone,[0,1,0],.46)
    slat(.29,.057,.047,c.deep)
    slat(.815,.056,.05,c.rail)
    slat(rail-.055,.074,.056,c.deep)
    slat(rail,.104,.079,c.oak)
    slat(rail+.053,.058,.013,c.pale)
  }

  // Return the upper guard round the open, descending end of the slot.
  // A sailor's eye, a needle, a sprout or a bent sail in every other bay.
  const guard=(ax:number,az:number,bx:number,bz:number,n:number)=>{
    const point=(t:number,height:number)=>V(mix(ax,bx,t),upperLevel+height,mix(az,bz,t))
    for(const [level,w,d,color] of [[.048,.108,.108,c.deep],[.227,.051,.047,c.rail],
      [.791,.052,.043,c.rail],[rail-.05,.076,.047,c.deep],[rail,.11,.079,c.oak],[rail+.04,.057,.012,c.pale]]){
      wood.beam(point(0,level),point(1,level),w,d,color,[0,1,0],.41)
    }
    for(let i=1;i<n;i++){
      const t=i/n
      wood.beam(point(t,.09),point(t,rail-.045),.042,.045,c.rail,[0,0,1],.54)
      if(i%2)continue
      for(const s of [-1,1]){
        const leaf=([.72,.49,.79,.58][id]+s*[0,.07,0,.18][id])/n
        const bend=t+s*leaf
        finish.stroke([point(t,.236),point(bend,.425),point(mix(t,bend,.72),.64),point(t,.794)],
          [.018,.024,.016,.012],c.rail,5,7,1,false)
      }
      finish.egg(point(t,.543),[.043,.086,.043],c.opal,8,5)
      finish.egg(point(t,.632),[.032,.019,.032],gold,7,4)
    }
  }
  const front=z+width/2+.066,back=z-h
  const low=x(-.068),high=x(span-.074)
  for(const [a,b] of [[low,front],[high,front],[low,back]]){
    newel(wood,finish,c,a,b,upperLevel,upperLevel+rail)
  }
  guard(low,front,high,front,20)
  guard(low,back,low,front,6)
}
