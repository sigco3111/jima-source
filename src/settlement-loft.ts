import {Draw,V,col,tint} from './shape.ts'
import {oval,rosette} from './botany.ts'
import {TAU} from './math.ts'
import {box} from './luma-draw.ts'
import {Court,arc,lantern,line,mount,polar,post,shift,up,face,deep,tide,shell,straw,rose,honey,clay,oak,cedar} from './settlement-craft.ts'

const {PI,sin,cos}=Math

// The shop was built under the upturned ribs of a hull. Its longer
// windward sail gives a shadowed bay for the silk and a sunny edge for
// sharpening. A free span between the two keeps the walk to the well open.
function shelter(h:Court){
  const {wood,paint,fine}=h
  const ridge=-.921
  const height=(z:number)=>4.872+.286*cos(z*.781)-.082*z
  const panel=(s:number,u:number,v:number)=>{
    const z=3.14*(u*2-1)
    const tail=.167*cos(PI*u*2)
    const span=4.967-ridge*s
    return V(ridge+s*span*v,height(z)*(1-v)+v*(3.346+tail+.109*s)-
      (.374+.083*s)*sin(PI*v)+.262*v**6+.033*sin(PI*u*14)*sin(PI*v),z*(1+.044*sin(PI*v)))
  }
  for(const s of [-1,1]){
    const edge=(z:number)=>panel(s,z/6.28+.5,.888)
    for(const t of [-1,1]){
      const x=edge(2.09*t).x,z=2.09*t
      post(h,x,z,edge(z).y-.08,deep)
      wood.stroke([[x,2.123,z],[x-s*.231,2.846,z],shift(panel(s,z/6.28+.5,.616),0,-.083)],[.143,.11,.112],cedar,8,7)
      wood.stroke([[x,2.195,z],[x,2.863,z-t*.314],shift(edge(z-t*1.168),0,-.079)],[.112,.087,.105],oak,7,6)
      line(wood,[V(x,2.58,z),panel(s,t>0?1:0,1)],.089,cedar)
    }
    for(const v of [.228,.531,.888,1]){
      line(wood,arc(16,u=>shift(panel(s,u,v),0,v===1?-.069:-.129)),v>.88?.115:.072,oak)
    }
    for(let j=0;j<7;j++){
      const tone=[0x327784,0x39a193,0x58b99f,0x62c7b4,0x489e97,0x278585,0x315b77][j]
      const sheet=(u:number,v:number)=>shift(panel(s,(j+u)/7,v),0,.063*sin(u*PI))
      h.distant.sheet(2,5,sheet,tone)
      paint.sheet(6,12,sheet,(u,v)=>tint(v>.905?deep:tone,.801+.26*sin(PI*u)+.109*sin(v*PI)))
      line(wood,arc(12,v=>shift(sheet(0,v),0,-.073)),.061,cedar)
      line(paint,arc(12,v=>shift(sheet(0,v),0,.029)),.027,straw)
      for(const t of [.032,.781,.834,.938]){
        fine.sheet(6,1,(u,v)=>shift(sheet(u,t+.017*v),0,.014),t===.834?rose:shell)
      }
      const flap=(u:number,v:number)=>shift(sheet(u,1),.041*v*s,-v*(.238+.267*sin(PI*u)))
      h.distant.sheet(2,1,flap,tone)
      paint.sheet(6,3,flap,(u,v)=>tint(v>.83?straw:tone,.722+.32*sin(PI*u)))
      line(fine,arc(7,u=>flap(u,1)),.017,clay)
    }
    for(const u of [0,1]){
      const frame=(v:number)=>panel(s,u,v)
      line(h.distant,arc(6,frame),.146,cedar,4)
      line(wood,arc(19,frame),.146,cedar,9)
      const trim=(v:number)=>shift(frame(v),0,.019,u===1?.135:-.135)
      line(paint,arc(19,trim),.035,honey)
      for(let j=0;j<16;j++){
        const f=(a:number,b:number)=>shift(trim((j+a)/16),0,-b*(.196+.169*sin(a*PI)))
        paint.sheet(4,2,f,(_,v)=>v===1?straw:j%3===1?rose:deep)
      }
    }
  }
  line(wood,arc(18,u=>panel(1,u,0)),.173,oak,9)
  for(const z of [-2.09,2.09]){
    const a=panel(-1,z/6.28+.5,.888),b=panel(1,z/6.28+.5,.888)
    const y=(a.y+b.y)*.5-.173
    const mid=V(ridge,height(z),z),tie=V(ridge,y+.207,z)
    wood.beam([a.x,y,z],[b.x,y,z],.207,.194,cedar,up,.174,.21)
    box(h.distant,(a.x+b.x)*.5,y+.11,z,b.x-a.x,.194,.207,cedar)
    line(wood,[mid,tie],.109,oak)
    for(const s of [-1,1])line(wood,[mid,shift(tie,1.961*s,-.062)],.084,cedar)
    for(const x of [-3.42,3.27])lantern(h,V(x,y+.073,z),.546,.179,tide)
    if(z>0)lantern(h,tie,.572,.215,rose)
  }
  box(h.distant,0,-.034,0,8.78,.119,5.24,0xbb754c)
  for(let i=0;i<21;i++){
    const z=(i-10)*.251
    const r=4.635-.418*(z/2.51)**6
    wood.beam([-r,-.034,z],[r,-.034,z],.249,.119,i%3?0xcd874f:0xe19e5b)
    for(const s of [-1,1])fine.egg([s*(r-.138),.025,z],[.022,.007,.022],oak,6,2)
  }
}

// A seed turbine tells the menders when to test a newly patched sail.
// The axle passes through the front spar, clear of the stitching below.
function windRose(h:Court){
  const hub=V(-.921,4.884,3.521)
  const a=shift(hub,0,-.334,-.926)
  line(h.distant,[a,hub],.138,oak,5)
  h.wood.stroke([a,shift(hub,0,-.073,-.565),hub],[.151,.133,.104],oak,9,7)
  line(h.wood,[shift(hub,0,-.591,-.425),shift(hub,0,0,-.213)],.085,cedar)
  line(h.paint,[shift(hub,0,-.435,-.365),shift(hub,0,-.369,-.346)],.107,honey,9)
  line(h.paint,[shift(hub,0,0,-.191),shift(hub,0,0,.043)],.157,honey,11)
  const wheel=new Draw()
  wheel.ring(V(),face,.503,.036,clay,28,5)
  for(let j=0;j<7;j++){
    const a=j*TAU/7
    const blade=(u:number,v:number)=>{
      const turn=a+.267*v+.493*(u-.5)
      const r=.149+v*(.977+.246*sin(PI*u))
      return V(r*sin(turn),r*cos(turn),.264*(u-.5)*v+.063*sin(v*PI))
    }
    const dye=(u:number,v:number)=>col(j%2?0x228375:0xed6343).lerp(col(straw),v*.431+.378*sin(PI*u))
    wheel.sheet(4,7,blade,dye)
    h.distant.sheet(2,2,(u,v)=>blade(u,v).add(hub),dye)
    line(wheel,arc(8,v=>blade(0,v)),.021,oak)
    line(wheel,arc(6,u=>blade(u,1)),.018,shell)
    wheel.sheet(3,2,(u,v)=>shift(blade(u,.733+.076*v),0,0,.015),shell)
  }
  wheel.egg(V(),[.231,.231,.173],deep,14,8)
  wheel.egg(V(0,0,.131),[.147,.147,.104],honey,10,5)
  const pin=mount(h.root,wheel,'paint','The sail tester')
  pin.position.copy(hub)
  h.motion.push((t,calm)=>{pin.rotation.z=calm?.387:t*.531+.213*sin(t*1.17)})
}

function dyeBaskets(h:Court){
  for(const s of [-1,1]){
    const root=V(s*3.552,.017,1.922)
    h.block(root.x,root.z,.348)
    h.paint.sheet(16,7,(u,v)=>polar(root,u*TAU,.188+.147*sin(PI*v)+.073*v,.635*v),
      (u,v)=>tint(s<0?rose:tide,.62+.482*v+.054*cos(TAU*u*5)))
    for(const [y,r] of [[.089,.264],[.13,.294],[.62,.28]])h.fine.ring(shift(root,0,y),up,r,.023,straw,14,4)
    const cup=shift(root,0,.604)
    rosette(h.leaf,h.seed,cup,.587,13,0xd2db65,0x21624f,.073)
    for(let j=0;j<8;j++){
      const a=2.4*j
      const tip=polar(cup,a,.321*h.seed(),.331+.412*h.seed())
      line(h.paint,[cup,tip],.014,tide)
      for(let i=0;i<5;i++){
        const t=i*TAU/5
        oval(h.leaf,tip,shift(tip,.145*cos(t),.146*sin(t),.065),.062,face,.012,honey,j%3?0xff734f:shell,3)
      }
      h.paint.egg(tip,[.047,.053,.046],honey,7,3)
    }
  }
}

export function sailLoft(h:Court){
  shelter(h)
  windRose(h)
  dyeBaskets(h)
}
