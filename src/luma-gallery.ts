import {col,tint,V,type Draw,type Hue} from './shape.ts'
import {Marks,box,lathe,panel,plum,copper,gold,sea,ivory,dye} from './luma-draw.ts'
import {crest} from './luma-shop.ts'
import {lumaHalls,type LumaLot} from './luma-plan.ts'
import {TAU} from './math.ts'

const {sin,cos,abs,min,max,PI}=Math
const umber=0x804035,reed=0xdf9855,lagoon=0x228888,rose=0xde5947
const cloth=[rose,lagoon,0xf7b34e,0xffce81,0xb44348,sea]
const timber=[umber,0x216775,0xaf5938,0x33766a,0x934442,0x674040]

// A lime wash darkens under the oversailing roof and where water travels
// down each corner. Paint this into the wall, so it survives the long view.
export function upperStorey(b:Marks,w:number,z:number,bottom:number,h:number,wash:Hue,seed:number,wood:number,narrow:boolean){
  const top=bottom+h,n=Math.ceil(w*.4)+1
  const course=[0,.31,.77,1],light=[.65,1.01,1.065,.51]
  const facing=col(wash).lerp(col(0xffc28c),.09+.09*sin(seed))
  b.mass.sheet(n,3,(u,v)=>{
    const rag=sin(seed+u*23.7)*.043*sin(v*PI)
    return [w*(u-.5),bottom+h*(course[3*v]+rag),z]
  },(u,v)=>{
    const run=.93+.042*sin(u*28+seed)+.046*cos(14*u+v*4+seed)
    return tint(facing,light[3*v]*run*(1-.237*(2*u-1)**8))
  },(u,v)=>[u*w,v*h])
  if(narrow)return
  // The fascia dips through the centre of the span. Its underside curves
  // back into a bead of fired clay over the heads of the window frames.
  const lip=[.003,.14,.235,.265],drop=[.321,.315,.231,.154]
  const tones=[plum,wood,wood,reed]
  b.trim.sheet(4,3,(u,v)=>{
    const a=2*u-1
    return [a*(w*.5-.008),top-drop[v*3]+.055*a**4,z+lip[v*3]]
  },(u,v)=>tint(tones[v*3],.8+.21*v+.079*cos(30*u+seed)))
  for(const s of [-1,1]){
    const x=s*(w*.5-.132)
    b.trim.sheet(1,2,(u,v)=>[x+(u-.5)*(.147+.074*v),top-.486+.22*v,z+.101+.048*v*v],
      (u,v)=>v===.5?copper:wood)
  }
}

// A shutter is thickest on the hinged side, with a sun-faded outside
// edge. Leave room at the corners for the posts of the neighbouring wall.
export function shutters(d:Draw,x:number,y:number,z:number,w:number,h:number,pitch:number,seed:number,accent:number){
  const width=min(.412,(pitch-w)*.5-.462)
  if(width<.113)return
  for(const s of [-1,1]){
    const end=s*(w*.5+.115)
    const c=col(timber[seed%6]).lerp(col(accent),.34)
    const reach=.064+.053*cos(seed*2.53+s)
    const point=(u:number,v:number,lift=0)=>V(x+end+s*width*u,y+h*(v-.5)+.067*(1-v),z+.137+reach*u+lift)
    d.sheet(2,1,(u,v)=>point(u,v),(u,v)=>tint(c,(.76+.29*v)*[.65,1.18,.84][2*u]))
    d.sheet(1,1,(u,v)=>point(1,v,-.068*u),c)
    d.sheet(1,1,(u,v)=>point(0,v,-.137*u),umber)
    for(const v of [.184,.813]){
      d.sheet(1,1,(u,t)=>point(u,v+t*.05,.012),umber)
      d.sheet(1,1,(u,t)=>point(.142+.123*u,v+.012+.025*t,.023),gold)
    }
  }
}

// A morning roller blind shades the glass. The tapes wind around the
// roll and the pull hangs on just one side, clear of the opening.
function blind(d:Draw,x:number,y:number,z:number,w:number,depth:number,seed:number,dye:number){
  const r=.076,drop=(u:number)=>depth+.045*sin(PI*u)+.035*cos(seed)*u
  const point=(u:number,v:number,lift=0)=>V(x+w*(u-.5),y-drop(u)*v,z+.239+.073*v+.029*sin(v*PI)+lift)
  const c=col(dye).lerp(col(ivory),.24)
  d.sheet(3,3,(u,v)=>point(u,v),(u,v)=>tint(c,.75+.3*v+.068*cos(v*14)+.047*sin(u*9)))
  for(const v of [.645,.769])d.sheet(3,1,(u,t)=>point(u,v+.053*t,.009),v===.645?umber:ivory)
  d.sheet(3,5,(u,v)=>point(u,1).add(V(0,r*sin(v*TAU),r*cos(v*TAU))),
    (u,v)=>tint(dye,.95+.24*sin(v*TAU)))
  for(const q of [.126,.874]){
    const left=q-.025/w
    d.sheet(1,1,(u,v)=>point(left+.05*u/w,v,.084),umber)
    d.sheet(1,4,(u,v)=>point(left+.05*u/w,1).add(V(0,.082*sin(v*PI*1.5),.082*cos(v*PI*1.5))),umber)
  }
  const p=point(seed%2?.126:.874,1,.085)
  panel(d,p.x,p.y-.147,p.z,.021,.29,reed)
  d.sheet(3,1,(u,v)=>[p.x+(u-.5)*(.028+.103*v),p.y-.272-.145*v,p.z+.036*sin(u*PI)],
    (u,v)=>tint(dye,1+.19*sin(4*u)-.26*v))
}

// A pair of curtains is drawn against the jambs and tied at unequal
// heights. The bottom of each pleat curls away from the pane.
function curtains(d:Draw,x:number,y:number,z:number,w:number,h:number,seed:number,dye:number){
  for(const s of [-1,1]){
    const pinch=.58+.052*sin(seed+s)
    const point=(u:number,v:number,lift=0)=>{
      const at=(v-pinch)/(v<pinch?pinch:1-pinch)
      const span=.067+.11*at*at+.217*max(0,-at)
      const fold=sin(PI*4.5*u)
      return [x+s*w*(.489-u*span),y-h*v-.055*sin(PI*u)*v,z+.255+.048*fold*(.4+.6*abs(at))+.037*sin(v*TAU)+lift] as [number,number,number]
    }
    d.sheet(6,4,(u,v)=>point(u,v),(u,v)=>tint(dye,.939+.211*sin(PI*4.5*u)-.28*sin(PI*v)))
    d.sheet(6,1,(u,v)=>point(u,.923+.032*v,.018),ivory)
    box(d,x+s*w*.451,y-h*pinch,z+.245,w*.107,.064,.135,gold)
  }
}

// Leave some windows completely open. Vary the light protection by
// household, floor and bay, retaining the view of a warm lamp at dusk.
export function shade(b:Marks,a:LumaLot,kind:number,x:number,y:number,z:number,w:number,h:number,seed:number,first:boolean){
  const d=b.trim
  if(kind===0){
    const r=w*.5+.059
    d.sheet(10,1,(u,v)=>[x+(r+.044*v)*cos(u*PI),y+h*(.22+.28*sin(u*PI))+.017+.049*v,z+.052],
      (u,v)=>v?reed:umber)
  }
  if(kind===3){
    // The projecting bay already has a sun hood and two diagonal braces.
    panel(d,x,y+h*.5,z+.651,w+.116,.041,reed)
    for(const s of [-1,1])panel(d,x+s*w*.438,y,z+.656,.058,h-.126,timber[a.colour])
    return
  }
  if(kind===1||!first&&seed%5!==1)return
  const pull=kind!==2&&(a.name==='Tea steps'||a.open&&seed%2===0||seed%4===3)
  const c=a.name==='Tea steps'?0xe8744c:cloth[(a.colour+seed%4)%cloth.length]
  const top=y+h/2+.113
  box(d,x,top,z+.159,w+.113,.086,.318,umber)
  panel(d,x,top+.02,z+.324,w+.116,.028,copper)
  if(pull)curtains(d,x,top,z,w,h*.887,seed,c)
  else blind(d,x,top,z,w*(kind===0?.834:.962),(.247+.279*((seed%7)/6))*h,seed,seed%3?reed:c)
}

// Slips of mint and two long, asymmetric spillers grow out over a
// coiled reed pot. All the foliage is made of small, folded blades.
function basket(d:Draw,x:number,y:number,z:number,seed:number,accent:number){
  const dark=0x20574b,moss=0x569837,sun=0xb1cd58
  const pot=col(umber).lerp(col(accent),.31)
  lathe(d,x,y,z,[[.025,.528],[.312,.564],[.483,.79],[.512,.842],[.493,.902],[.432,.876],[.016,.884]],
    (u,v)=>v>.79?dark:v>.48?reed:tint(pot,.818+.183*cos(31*u)+.45*v),10,.411)
  for(const s of [-1,1]){
    const u=x+s*.233
    // Hooks wrap the back lip of the basket onto the timber handrail.
    box(d,u,y+.904,z-.198,.055,.046,.373,umber)
    box(d,u,y+.846,z-.36,.057,.163,.06,copper)
  }
  const leaf=(x:number,y:number,z:number,dx:number,dy:number,dz:number,w:number,c:number)=>{
    const a=d.add(V(x,y,z),dark)
    const edge=(s:number,v:number)=>d.add(V(x+dx*v-s*w*dy,y+dy*v+s*w*dx+.034,z+dz*v),tint(c,s<0?.81:1))
    const f=d.add(V(x+.52*dx,y+.51*dy+.047,z+.047+dz*.51),tint(c,1.16))
    const b=edge(-1,.29),g=edge(1,.36),l=edge(-.7,.69),r=edge(.66,.63)
    const tip=d.add(V(x+dx,y+dy,z+dz),c)
    d.indices.push(a,b,f,a,f,g,b,l,f,f,r,g,l,tip,f,f,tip,r)
  }
  for(let j=0;j<12;j++){
    const t=j*2.399+seed,s=sin(t),c=cos(t)
    leaf(x+.21*s,y+.873,z+.065*c,.383*s,.114+.331*abs(c),.208*c,.274,j%3?moss:sun)
  }
  for(const s of [-1,1]){
    const length=.816+.163*sin(seed+1.27*s)
    const vine=(v:number)=>V(x+s*(.214+.099*sin(7*v+s)+.189*v),y+.948-v*length,z+.256+.018*sin(8*v))
    d.sheet(1,7,(u,v)=>vine(v).add(V(.021*(u-.5),0,0)),dark)
    d.sheet(1,2,(u,v)=>vine(0).add(V(.025*(u-.5),.032*v-.095*v*v,-.166*v)),moss)
    for(let j=0;j<8;j++){
      const v=(j+.12)/8,p=vine(v),k=1-.542*v
      leaf(p.x,p.y,p.z,(j%2?-.204:.218)*k,-(.177+.064*cos(j*4.63+s))*k,.081*k,.232,j%3?0x439450:sun)
    }
  }
  for(const j of [-1,0,1]){
    const cx=x+.246*j,cy=y+1.151+.085*sin(2*j+seed),cz=z+.21
    d.sheet(1,1,(u,v)=>[cx+.021*(u-.5),cy+v*(y+.881-cy),cz-.138*v],moss)
    d.sheet(10,1,(u,v)=>{
      const r=.014+v*(.084+.024*cos(5*u*TAU))
      return [cx+r*cos(u*TAU),cy+r*sin(u*TAU),cz-.043*v]
    },(u,v)=>v?accent:gold)
  }
}

export function gallery(b:Marks,a:LumaLot,w:number,y:number,z:number,front:boolean,side:number,seed:number){
  const t=b.trim,[,,,flag]=dye[a.colour],wood=timber[a.colour]
  const banner=front&&(a.roof===2||a.open),hall=lumaHalls.indexOf(a)
  // A dark tongue beneath the rail and a bevel along the front edge
  // locate the floor in shadow. A pair of capped end posts carries it.
  t.sheet(4,2,(u,v)=>[(w-.397)*(u-.5),y-.068+.138*v,z+.763+.027*sin(PI*v)],
    (u,v)=>v===.5?tint(wood,1.39+.234*cos(12*u)):plum)
  box(t,0,y+.208,z+.758,w-.57,.063,.046,wood)
  for(const s of [-1,1]){
    const x=s*(w/2-.346)
    box(t,x,y+.414,z+.722,.104,.913,.108,wood)
    box(t,x,y+.907,z+.714,.163,.096,.16,reed)
    // A hooked bracket locks the top rail to the end posts.
    t.sheet(5,1,(u,v)=>[x-s*(.363*(1-u)**2+.087*v),y+.794-.319*u*u-.025*v,z+.767],
      (u,v)=>v?copper:wood)
  }
  if(banner){
    const at=.14*w
    const point=(u:number,v:number,lift=0)=>V(at+2*u-1,y+.878-v*(1.153+.075*sin(PI*u)),z+.842+.083*sin(PI*v)+.033*sin(9*u)+lift)
    t.sheet(8,2,(u,v)=>point(u,0).lerp(V(at+2*u-1,y+.897,z+.669),v).add(V(0,.044*sin(PI*v),0)),flag)
    t.sheet(8,5,(u,v)=>point(u,v),(u,v)=>tint(flag,.96+.124*cos(9*u)-.104*v))
    for(const v of [.059,.878]){
      t.sheet(8,1,(u,t)=>point(u,v+.027*t,.017),ivory)
      t.sheet(16,1,(u,t)=>point(u,v+.039+.025*t+.017*cos(u*PI*16),.019),gold)
    }
    crest(t,at,y+.287,z+.973,a.open?hall:a.colour%3+4,.341)
  }
  // The west end of the kitchen rail is seen from Mio's tea stand.
  if(a.name==='Sunplum Kitchen'&&side===-1){
    basket(t,w/2-1.059,y,z+1.035,seed,rose)
    basket(t,w*.154,y,z+1.035,seed+3,gold)
  }
  if(!front)return
  if(a.open)basket(t,-w*.316,y,z+1.035,seed,seed%2?0xff8066:gold)
  else if(!banner&&w>4.9)basket(t,min(.289*w,w/2-1.127),y,z+1.035,seed,seed%2?rose:gold)
  else if(a.name==='Tea steps')basket(t,w/2-.942,y,z+1.035,seed,0xfa6b54)
}
