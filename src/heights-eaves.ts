import {V,col,tint} from './shape.ts'
import {joist,pavilionPoint} from './harbor-roof.ts'
import {arc,line,type Court,type P} from './settlement-craft.ts'
import {mix,TAU} from './math.ts'

const {cos,sin,PI,abs}=Math
const oak=0x6f4030, bark=0x442d2c,cedar=0xac6037,heart=0xd28540,brass=0xf7c36f
const ivory=0xffebbf,marine=0x234455
type Wall=(x:number,y:number,d?:number)=>P

// Hew the underside of the beam as a pair of quarter arches. The bearing
// lands on the post, with a thin reveal and a lighter bead on its arris.
function lintel(h:Court,p:Wall,w:number){
  const lower=(u:number)=>2.636-.617*(1-Math.sqrt(1-u*u))
  for(const s of [-1,1]){
    const profile=(t:number)=>sin(t*PI*.5)
    const x=(t:number)=>s*w*profile(t),y=(t:number)=>lower(profile(t))
    for(const d of [-.065,.065]){
      h.wood.sheet(11,2,(u,v)=>p(x(u),mix(y(u),2.807,v),d),
        (u,v)=>col(0xa0572e).lerp(col(0x543137),.68*v+.21*u),
        (u,v)=>[x(u)*.346,v*.124])
    }
    h.wood.sheet(11,1,(u,v)=>p(x(u),y(u),.13*(v-.5)),bark,(u,v)=>[x(u)*.346,v*.055])
    line(h.wood,arc(12,t=>p(x(t),y(t)+.013,.063)),.035,cedar,5)
    line(h.fine,arc(12,t=>p(x(t)*.994,y(t)+.069,.07)),.014,brass)
    // The two round treenails sit back from the profile.
    for(const dy of [2.552,2.671])
      line(h.fine,[p(.961*s*w,dy,.061),p(.961*s*w,dy,.128)],.024,heart,6)
  }
}

// Folded rust-coloured sailcloth is laced to a pair of stays. Repeated
// woven panels keep the valance legible when seen across the valley.
function shade(h:Court,p:Wall,w:number){
  const bays=7
  const span=(u:number)=>w*.944*(u*2-1)
  const awning=(u:number,v:number)=>p(span(u),2.776-v*.304-.076*sin(PI*v)
    -.054*sin(PI*u)-.027*sin(PI*u*bays)**2,.142+v*.811)
  for(const sign of [0,1]){
    const base=p(span(sign),2.097,.059)
    joist(h.wood,base,awning(sign,1),.056,.062,oak)
    joist(h.wood,awning(sign,0),awning(sign,1),.061,.079,bark)
  }
  line(h.wood,arc(9,u=>awning(u,1)),.037,oak,5)
  for(let j=0;j<bays;j++){
    const linen=j%2?0xb44b2e:0xcd5633
    const flap=(u:number,v:number,d=0)=>{
      const a=awning((j+u)/bays,1)
      return p(span((j+u)/bays),a.y+.016-v*(.15+.052*sin(u*PI)),.959+.037*v+.01*sin(PI*u)+d)
    }
    h.paint.sheet(3,5,(u,v)=>awning((j+u)/bays,v),
      (u,v)=>tint(linen,.75+.39*v-.126*sin(PI*u)))
    h.paint.sheet(5,2,flap,(u,v)=>tint(linen,.62+.41*v+.13*sin(PI*u)))
    for(const [a,b,dye] of [[.745,.819,brass],[.909,1,ivory]]){
      h.fine.sheet(5,1,(u,v)=>flap(u,mix(a,b,v),.004),dye)
    }
    // Double-stitched pale seams across the roof.
    for(const s of [.043,.91]){
      h.paint.sheet(1,5,(u,v)=>awning((j+s+.043*u)/bays,v).add(V(0,.004,0)),ivory)
    }
  }
}

export function openBays(h:Court,a:number,b:number,tea:boolean){
  const front:Wall=(x,y,d=0)=>V(x,y,b+d)
  const east:Wall=(x,y,d=0)=>V(a+d,y,-x)
  const west:Wall=(x,y,d=0)=>V(-a-d,y,x)
  lintel(h,front,a)
  lintel(h,east,b)
  lintel(h,west,b)
  if(tea)shade(h,east,b)
  for(const x of [-a,a])for(const z of [-b,b]){
    const v=(y:number)=>V(x,y,z)
    // A broad tenoned foot flares into a thin copper collar. The upper
    // course takes the ends of the pieces running out below the gallery.
    for(const [y,size,depth,stain] of [[.293,.264,.057,marine],[.389,.251,.038,oak],
      [2.038,.251,.117,oak],[2.104,.252,.027,heart],[2.665,.341,.145,cedar],[2.761,.441,.074,bark]]){
      joist(h.wood,v(y-depth*.5),v(y+depth*.5),size,size,stain)
    }
  }
}

// A deep sill and a separate face of leaded glass catch different colours
// of the sky. The little bright cuts travel across panes in one direction.
function sash(h:Court,p:Wall,x:number,w:number,y:number,height:number,lit:boolean){
  const pane=(u:number,v:number,d=0)=>p(x+w*(u-.5),y+height*v,d)
  const rim=col(lit?0xffcf78:0x87c6bc)
  // Split at the glazing bar. One luminous panel faces both the steps
  // and the worktable, with no opaque backing hiding it from indoors.
  const mullion=lit?.453:0
  h.paint.sheet(4,lit?3:4,(u,t)=>pane(u,mix(mullion,1,t)), (u,t)=>{
    const v=mix(mullion,1,t)
    const cool=col(0x284054).lerp(col(0x5891a2),.81*(1-v))
    return cool.lerp(rim,(1-v)**2).multiplyScalar(.63+.85*u*(1-u)+.47*sin(PI*v))
  })
  if(lit)h.flame.sheet(2,1,(u,v)=>pane(u,v*mullion),
    (u,v)=>tint(0xffbb58,1.19-.63*v-.24*abs(u-.5)))
  // Diagonal reflections fall behind the sash bars. Keep their silhouette
  // coarse enough to read beyond the stair foot.
  const glint=.083+.081*sin(9*x)
  for(const [a,b,span] of [[glint,.586,.176],[glint+.193,.552,.033]]){
    h.paint.sheet(1,1,(u,v)=>pane(a+u*span+v*.133,b+v*.243,.013),
      (u,v)=>col(0x598698).lerp(col(0xa9d4ba),.34+.53*u*v))
  }
  const n=pane(.5,0,1).sub(pane(.5,0))
  joist(h.wood,pane(.5,0),pane(.5,1),.037,.086,cedar,n)
  joist(h.wood,pane(0,.453),pane(1,.453),.045,.114,oak,n)
  if(height>1)joist(h.wood,pane(0,.811),pane(1,.811),.032,.099,heart,n)
}

// The bronze hoops surround a lens on the sea side. Above the tea room
// the same opening admits air between seven cedar vanes.
function fanlight(h:Court,tea:boolean,p:Wall,center:number,r:number){
  const q=(x:number,y:number,d:number)=>p(x*r,center+y*r,d)
  const circle=(a:number,radius:number,d:number)=>q(radius*sin(a),radius*cos(a),d)
  const n=q(0,0,1).sub(q(0,0,0))
  h.wood.ring(q(0,0,.022),n,r,.079,oak,32,6)
  h.paint.ring(q(0,0,.107),n,r*.927,.022,heart,32,4)
  if(tea){
    for(let j=-3;j<=3;j++){
      const y=.233*j,span=Math.sqrt(.91-y*y)
      joist(h.wood,q(-span,y,.075),q(span,y,.075),.077,.055,cedar,n)
      line(h.fine,[q(-span,y+.06,.105),q(span,y+.06,.105)],.009,brass)
    }
    return
  }
  // The cut-glass fan rises out of three wave-shaped glazing bars.
  h.paint.sheet(16,1,(u,v)=>circle(PI*(u+.5),v,.039),(_,v)=>tint(marine,1.28-v*.87))
  for(let j=-3;j<3;j++){
    h.paint.sheet(3,2,(u,v)=>circle((j+u)*PI/6,.274+v*.726,.039),
      (u,v)=>col(0xffc876).lerp(col(j%2?0x3c778b:0x6b9a90),v).multiplyScalar(.78+.29*u))
    line(h.paint,[circle(j*PI/6,.265,.039),circle(j*PI/6,.914,.039)],.014,brass)
  }
  h.flame.sheet(18,1,(u,v)=>circle(PI*(u-.5),v*.274,.039),0xffbb4e)
  for(let i=0;i<3;i++){
    const span=.926-i*i*.056
    line(h.wood,arc(12,u=>q(span*(2*u-1),-.243*i+.082*sin(3*PI*u+i),.039)),.021,i===0?brass:heart)
  }
}

// A fold-out slatted shutter shades the tea leaves. It is carried by the
// central jambs, pitched well clear of the flowers on the sill below.
function dryer(h:Court,p:Wall,w:number,y:number){
  const hinge=(u:number,v:number)=>p(w*(2*u-1),y-.318*v-.07*sin(v*PI),.091+v*.796)
  const rib=V(0,1,0)
  for(let i=0;i<15;i++){
    h.wood.sheet(1,3,(u,v)=>hinge((i+u)/15,v),(u,v)=>tint(i%2?cedar:heart,.57+.47*v+.26*u))
  }
  for(const s of [0,1]){
    joist(h.wood,hinge(s,0),hinge(s,1),.076,.088,oak,rib)
    joist(h.wood,p(w*(2*s-1),y-.878,.086),hinge(s,.945),.052,.051,bark,rib)
  }
  joist(h.wood,hinge(0,1),hinge(1,1),.067,.104,oak)
  line(h.fine,[hinge(0,1).addScaledVector(rib,.052),hinge(1,1).addScaledVector(rib,.052)],.015,brass)
}

// Work in the plane of a wall. Tea looks east up the stairs, the reading
// room faces south. Side infill follows the actual pitched tile courses.
export function clerestory(h:Court,tea:boolean,sx:number,sy:number,sz:number){
  const half=tea?1.85:1.95,end=tea?2.18:1.74,post=tea?4.88:3.93
  const frame=(x:number,y:number,z:number)=>tea?V(z,y,-x):V(x,y,z)
  const edge=(x:number,z:number)=>pavilionPoint(tea?3:0,x/sx,z/sz).y*sy-.016
  // Clear span from deck to ridge. Put the rear tie over the desk so
  // its hanging lamp has a real fixing, even where the ridge turns east.
  const tie=tea?end/3:end/2
  for(const z of [-tie,tie]){
    const point=(x:number,y:number)=>frame(x,y,z)
    const under=(x:number)=>point(x,edge(x,z)-.088)
    joist(h.wood,point(-half,2.95),point(half,2.95),.128,.163,oak)
    joist(h.wood,point(0,2.988),under(0),.106,.108,cedar)
    for(const s of [-1,1]){
      const x=s*half
      joist(h.wood,point(x,2.95),under(x),.116,.121,oak)
      joist(h.wood,point(x*.496,2.95),point(x,3.66),.086,.088,cedar)
      // House the sloping timbers in the ridge. Two square-cut ends
      // extended all the way to the axis would share a sliver of face.
      for(let i=0;i<3;i++)
        joist(h.wood,under(i?x*i/3:s*.062),under(x*(i+1)/3),.122,.142,oak)
    }
  }
  joist(h.wood,frame(0,edge(0,-end)-.074,-end),frame(0,edge(0,end)-.074,end),.18,.16,bark)
  for(const side of [-1,1])for(const gable of [false,true]){
    const p:Wall=(x,y,d=0)=>gable?frame(x,y,side*(end+d)):frame(side*(half+d),y,x)
    const w=gable?half:end
    const cap=(x:number)=>(gable?edge(x,end*side):edge(side*half,x))+.021
    const n=p(0,0,1).sub(p(0,0))
    const cross=(x0:number,x1:number,y:number,d:number,size:number,c:number)=>
      joist(h.wood,p(x0,y,d),p(x1,y,d),size,size*1.4,c,n)
    const glassBottom=3.094,glassTop=post-.219
    const bays=tea?3:4,width=w*2/bays
    for(let i=0;i<bays;i++){
      const x=-w+(i+.5)*width
      sash(h,p,x,width,glassBottom,glassTop-glassBottom,i===(side>0?0:bays-1))
      if(i)joist(h.wood,p(x-width*.5,3,.036),p(x-width*.5,post,.036),.099,.159,oak,n)
    }
    cross(-w-.13,w+.13,3.045,.043,.128,oak)
    cross(-w,w,2.969,-.048,.081,bark)
    cross(-w-.14,w+.14,3.102,.074,.041,heart)
    cross(-w-.192,w+.192,post-(gable?.163:.151),.019,.176,bark)
    cross(-w-.167,w+.167,post-.222,.122,.035,cedar)
    const center=post+.481,r=tea?.431:.528
    // Stop the limewash at the circular opening. The same perimeter
    // joins the hoop on the outside and reveals its glass from below.
    const plaster=(n:number,horizontal:(u:number)=>number,arc=0)=>{
      h.paint.sheet(n,3,(u,v)=>{
        const x=horizontal(u),y=center+arc*r*cos((u-.5)*PI)
        return p(x,mix(arc>0?y:post-.132,arc<0?y:cap(x),v),-.012)
      },(u,_v,q)=>{
        const x=horizontal(u),v=(q.y-post+.132)/(cap(x)-post+.132),t=(x/w+1)*.5
        return col(ivory).lerp(col(0x706276),.66*v*v+.16*abs(t-.31))
          .multiplyScalar(.93+.069*cos(33*t)*cos(5*v))
      })
    }
    if(gable&&side>0)for(const s of [-1,1]){
      plaster(6,u=>s*mix(r,w,u))
      plaster(16,u=>r*sin((u-.5)*PI),s)
    }else plaster(16,u=>w*(2*u-1))
    if(!gable){
      for(let j=-1;j<=1;j++){
        const x=.59*w*j
        joist(h.wood,p(x,post-.13),p(x,cap(x)),.079,.089,bark,n)
      }
      continue
    }
    // Carry the slate overhang on a gently flared barge truss. A golden
    // lower arris catches a few warm strokes under the cool eave.
    for(const s of [-1,1]){
      const bar=(u:number)=>p(s*w*u,cap(s*w*u)-.085,.049)
      for(let i=0;i<4;i++)joist(h.wood,bar(i/4),bar((i+1)/4),.119,.142,oak,n)
      const jamb=w*.592*s
      joist(h.wood,p(jamb,post-.125,.038),p(jamb,cap(jamb)-.11,.038),.113,.141,bark,n)
      const base=post-.032
      line(h.wood,arc(6,u=>p(s*w*(.207+.375*u),base+(cap(jamb)-base-.148)*u*u,.047)),.043,cedar,5)
    }
    if(side>0){
      fanlight(h,tea,p,center,r)
      if(tea)dryer(h,p,w/3,post-.193)
    }else joist(h.wood,p(0,post-.117,.033),p(0,cap(0)-.085,.033),.11,.143,oak,n)
  }
}
