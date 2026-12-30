import type {Group,Vector3} from 'three'
import {V,Draw,col,tint,type Hue} from './shape.ts'
import {TAU,mix} from './math.ts'
import {oval,rosette} from './botany.ts'
import {nursery,nurseryMid} from './plaza.ts'
import type {World} from './world.ts'

type Trim=(d:Draw,points:Vector3[],r:number,hue:Hue,sides?:number)=>void
interface Loom {
  root:Group
  paint:Draw
  lamp:Draw
  cloth:Draw
  halo:(point:Vector3,r:number,color:Hue,axis?:Vector3)=>void
  block:(x:number,z:number,r:number)=>void
  seed:()=>number
}
type Rig=Loom & {tie:(p:Vector3[],r:number,tone?:Hue,sides?:number)=>void}
const {cos,sin,PI,abs,max,sqrt}=Math
const up=V(0,1,0), ochre=0xf8ae42, flax=0xf4c07c, bone=0xffebbf
const bark=0x6b3430, copper=0xb85433, sea=0x368b84, rose=0xe34f3d, blue=0x365688
const point=(p:Vector3,x=0,y=0,z=0)=>p.clone().add(V(x,y,z))
const steps=(n:number,f:(u:number)=>Vector3)=>Array.from({length:n+1},(_,i)=>f(i/n))

// A shared line, in meters. Pegs and the top edge of the clothes evaluate
// the same sag so they stay pinned even when the hem blows out to sea.
function cord(h:Rig,a:Vector3,b:Vector3,sag:number,r=.018) {
  const tangent=b.clone().sub(a).setY(0)
  const length=tangent.length()
  tangent.normalize()
  const normal=V().crossVectors(tangent,up)
  const at=(u:number)=>a.clone().lerp(b,u).addScaledVector(up,-4*sag*u*(1-u))
  h.tie(steps(19,at),r,0xbc7941,5)
  return {at,tangent,normal,length}
}
type Line=ReturnType<typeof cord>

// The old sail spars have brass ferrules, then a much newer coat of paint
// tapering off above the lashings. One end of each yard is a reused prow.
function spar(h:Rig,a:Vector3,b:Vector3,paint:number,grounded=false,inlay=false) {
  const curve=(u:number)=>point(a.clone().lerp(b,u),.042*sin(u*PI),0,.039*sin(u*PI))
  const radius=grounded?.112:.087
  const surface=(angle:number,v:number,extra=0)=>{
    const w=mix(radius,.054,v)+extra
    return point(curve(v),w*sin(angle),0,w*cos(angle))
  }
  h.paint.sheet(inlay?16:8,8,(u,v)=>surface(TAU*u,v),
    (u,v)=>tint(v<.73?copper:paint,.776+.22*v+.13*sin(u*6*PI)))
  if(inlay){
    // Twenty shell inlays, gathered into four bands. The oldest have
    // faded almost to the color of the spar beneath them.
    for(let i=0;i<20;i++){
      const y=.562+.027*i+.054*Math.floor(i/5)
      const height=i%5===4?.019:.011
      const width=i%5===4?1.91:1.267+.145*sin(i)
      h.paint.sheet(6,1,(u,v)=>surface(3.268+(u-.5)*width,
        (y+height*v+.012*u*sin(i*7))/(b.y-a.y),.004),col(0xb27445).lerp(col(bone),.39+.61*i/19))
    }
  }
  for(const v of [.105,.773,.918]){
    const p=curve(v)
    h.paint.stroke([point(p,0,-.052),point(p,0,.052)],mix(radius,.056,v)+.015,
      v>.8?ochre:flax,8,1)
    h.paint.ring(p,up,mix(radius,.056,v)+.015,.012,bark,8,3)
  }
  h.paint.egg(b,[.087,.115,.087],ochre,8,4)
  if(grounded){
    h.block(a.x,a.z,.166)
    // Wrapped near the foot to stop the old grain splitting in the salt.
    h.paint.stroke([a,curve(.086)],[.143,.128],paint,8,1)
  }
  return curve(.918)
}

function lamp(h:Rig,line:Line,u:number,drop:number,r=.113) {
  const p=line.at(u),q=point(p,0,-drop)
  h.tie([p,q],.013)
  h.lamp.sheet(10,5,(a,t)=>{
    const w=r*(.573+.469*sin(t*PI))*(1+.066*cos(a*10*PI))
    return point(q,w*sin(a*TAU),2.84*r*(t-.5),w*cos(a*TAU))
  },(a,t)=>col(0xe8402d).lerp(col(0xffec97),.918*sin(t*PI)).multiplyScalar(.93+.12*cos(a*10*PI)))
  for(const s of [-1,1]){
    const y=r*s*1.36
    h.paint.stroke([point(q,0,y-.023),point(q,0,y+.023)],.707*r,bark,8,1)
  }
  const tassel=point(q,0,-1.59*r)
  h.paint.stroke([tassel,point(tassel,-.014,-.081,.009)],[.018,.044],rose,5,1)
  for(const n of [line.normal,line.tangent])h.halo(q,r*3.8,0xff8a25,n)
}

// Each little shell is pressed in flutes, tied by the narrow end and
// coloured at the lip. The two valves face opposite sides of the line.
function shells(h:Rig,line:Line,t:number,reach:number) {
  const p=line.at(t)
  h.tie([p,point(p,0,-reach)],.009)
  for(const s of [1,-1]){
    const q=point(p,0,-reach*(s===1?.39:.94))
    h.paint.egg(q,[.033,.042,.033],s===1?ochre:sea,5,3)
    h.paint.sheet(12,3,(u,v)=>{
      const a=(u-.5)*1.76,w=v*(.181+.013*cos(TAU*u*6))
      return point(q,0,-w*cos(a)).addScaledVector(line.tangent,w*sin(a)*s)
        .addScaledVector(line.normal,w*(.29+.144*sin(PI*u)+.155*cos(TAU*u*6))*s)
    },(u,v)=>tint(v===1?0xffad8b:bone,.855+.255*cos(TAU*u*6)))
  }
}

// The crease down each kite and its ribbons share wind coordinates.
// This keeps the fold sharp as the two trailing ends separate in a gust.
function kite(h:Rig,line:Line,t:number,size:number,primary:number,edge:number) {
  const p=line.at(t)
  const phase=t*4.73
  const at=(u:number,v:number)=>{
    const bulge=v<.4?v*2.5:(1-v)/.6
    return point(p,-v*.072*size,-size*v,.069*v*size)
      .addScaledVector(line.tangent,(u*.399+.083)*size*bulge)
      .addScaledVector(line.normal,(.092*bulge*(1-abs(u))+.047*u*v*bulge)*size)
  }
  for(const s of [-1,1])for(const top of [true,false]){
    const atV=(v:number)=>top?.4*v:.4+.6*v
    h.cloth.sheet(3,2,(u,v)=>at(s*u,atV(v)),
      (u,v)=>tint(u>.88?bone:(s===1)===top?edge:primary,.89+.12*v),
      (_,v)=>[phase+.346*atV(v),.46*atV(v)])
  }
  for(const s of [-1,1])h.cloth.sheet(1,6,(u,v)=>point(at(0,1),-.113*v*size,-v*(.328+.047*s)*size,.077*v)
    .addScaledVector(line.tangent,size*(.057*(u-.5)+s*.081*v+.036*sin(6.71*v))),
    (_,v)=>v>.81?bone:s===1?primary:edge,(_,v)=>[phase+.346+.63*v,.46+.52*v])
}

// Hollow paper swimmers have a folded mouth, painted scales and a
// swallowtail cut from the same sheet. Only the hoop stays taut.
function swimmer(h:Rig,line:Line,t:number,len:number,tone:number,scale:number) {
  const top=line.at(t), p=point(top,.047,-.279,.028)
  const along=V(-.768,-.364,.536).normalize()
  const side=V(.536,0,.768).normalize()
  const height=V().crossVectors(along,side)
  const phase=t*5.37
  const skin=(a:number,v:number,extra=0)=>{
    const w=len*(.121+.043*sin(v*5.3)-.015*v)+extra
    return p.clone().addScaledVector(along,v*len*.941)
      .addScaledVector(height,cos(a)*w-len*.039*sin(v*4.2))
      .addScaledVector(side,sin(a)*w*.831+len*.058*sin(5.2*v))
  }
  const weave=(v:number):[number,number]=>[phase+v*.821,v*.82]
  for(const s of [1,-1])h.tie([top,skin(.5*PI*s,0)],.009)
  h.cloth.sheet(10,11,(u,v)=>skin(TAU*u,v),(u,v)=>{
    const base=v===0||v>.963?bone:v<.241?tone:(v*11+Math.round(u*10))%3<.5?scale:tone
    return tint(base,.88+.18*cos(TAU*u))
  },(_,v)=>weave(v))
  h.cloth.sheet(4,2,(u,v)=>skin(0,.369+.327*u).addScaledVector(height,.083*len*sin(PI*u)*v)
    .addScaledVector(along,v*.089*len),(_,v)=>v===1?bone:scale,(u)=>weave(.369+.327*u))
  for(const s of [1,-1]){
    for(const inner of [false,true])h.cloth.sheet(8,1,(u,v)=>{
      const r=v*(inner?.022:.043)
      return skin(s*PI*.5+r*7.91*sin(TAU*u),.158+r*cos(TAU*u),inner?.023:.016)
    },inner?bark:bone,(u,v)=>weave(.158+v*(inner?.022:.043)*cos(u*TAU)))
    for(const f of [-1,1])h.cloth.sheet(2,4,(u,v)=>skin(s*(.5+.471*f*u)*PI,1)
      .addScaledVector(along,(.124+.178*u+.029*sin(PI*u))*v*len)
      .addScaledVector(height,-f*len*(.193*u-.024)*v)
      .addScaledVector(side,-s*.024*v*len),
      (u,v)=>v===1?bone:u===0?scale:tone,(_,v)=>[phase+.821+.362*v,.82+.34*v])
  }
}

function wash(h:Rig,line:Line) {
  // Coordinates measured from the peg. Patches, hems, pockets and sleeves
  // have the very same pleats and wind weights as the linen beneath them.
  function cloth(t:number,w:number,height:number,shade:number){
    const phase=t*3.127
    const at=(x:number,y:number,z=0)=>{
      const pleat=.035*sin(x*7.83+phase)+.018*cos(x*14.17+y*1.78)
      return point(line.at(t+x*.5*w/line.length),-.093*y*y,
        -height*y+.021*sin(x*4.1)*y,.056*y)
        .addScaledVector(line.normal,(.27+.73*y)*pleat+.112*y*y+z)
    }
    const panel=(n:number,m:number,left:number,right:number,top:number,bottom:number,
      hue:number,z=0,cut=0)=>{
      const x=(u:number,v:number)=>mix(left,right,u)+cut*v
      const y=(v:number)=>mix(top,bottom,v)
      h.cloth.sheet(n,m,(u,v)=>at(x(u,v),y(v),z),
        (u,v)=>tint(hue,.866+.121*sin(x(u,v)*8+phase)+.135*v),
        (u,v)=>[phase+.163*x(u,v)+.062*y(v),y(v)*.91])
    }
    const patch=(x:number,y:number,s:number,r:number,dye:number)=>{
      for(const side of [-1,1]){
        panel(4,3,x-s,x+s,y-r,y+r,dye,.017*side,.071)
        for(let i=0;i<3;i++){
          const k=x-s+s*(.09+.647*i)
          panel(1,1,k,k+s*.384,y-.78*r,y-.633*r,bone,.025*side)
        }
      }
    }
    const peg=(x:number)=>{
      const p=at(x,0)
      h.paint.beam(point(p,0,-.053),point(p,.014,.059),.038,.04,0xe99a4b)
    }
    const coat=(contrast:number)=>{
      panel(10,4,-.62,.62,0,.5,shade)
      panel(10,3,-.62,.62,.5,.847,shade)
      panel(10,1,-.62,.62,.847,.913,contrast)
      panel(10,1,-.62,.62,.913,1,shade)
      for(const s of [-1,1]){
        panel(3,3,s*.62,s,0,.375,shade)
        panel(3,1,s*.62,s,.375,.5,contrast)
        for(const side of [-1,1])panel(2,3,s*.288,s*.119,0,.331,contrast,.014*side,-.21*s)
        peg(s*.56)
      }
      patch(-.286,.627,.183,.117,contrast)
    }
    return {panel,patch,peg,coat}
  }
  cloth(.165,.883,.733,blue).coat(0xffcb68)
  const folded=cloth(.382,.719,.642,0xf0924a)
  folded.panel(12,6,-.783,.783,0,1,0xe37b43)
  folded.patch(.311,.49,.431,.224,0xad3d38)
  for(const s of [-1,1]){
    folded.peg(.823*s)
    folded.panel(1,6,.783*s,.867*s,0,1,bone)
    folded.panel(1,6,.867*s,s,0,1,0xe37b43)
  }
  for(const t of [.528,.59]){
    const sock=cloth(t,.144,.382,sea)
    sock.peg(0)
    sock.panel(3,1,-1,1,0,.226,rose)
    sock.panel(3,3,-1,1,.226,.82,bone)
    sock.panel(3,1,-1,1,.82,1,sea)
    sock.panel(2,1,1,1.926,.82,1,sea)
  }
  const shorts=cloth(.717,.506,.541,sea)
  shorts.panel(8,1,-1,1,0,.177,bone)
  shorts.panel(8,2,-1,1,.177,.441,sea)
  for(const s of [-1,1]){
    shorts.panel(4,4,0,s,.441,1,sea,0,s*.166)
    shorts.peg(.823*s)
  }
  shorts.patch(-.577,.727,.259,.123,0x82c2ac)
  cloth(.888,.514,.486,rose).coat(bone)
}

function basket(h:Rig,line:Line,t:number,len:number,r:number,shade:number) {
  const p=line.at(t),q=point(p,0,-len)
  const at=(a:number,v:number)=>{
    const w=r*(.664+.33*v+.078*sin(PI*v))
    return point(q,w*sin(a),r*1.31*v,w*cos(a))
  }
  for(let j=0;j<3;j++)h.tie([p,at(j*TAU/3,.91)],.011,flax)
  h.paint.sheet(12,7,(u,v)=>at(u*TAU,v),(u,v)=>tint(0xc67b3b,
    .749+.24*cos(PI*7*v)+.106*cos(12*PI*u+7*v*PI)))
  const rim=point(q,0,r*1.306)
  h.paint.ring(rim,up,r,.017,flax,12,4)
  h.paint.egg(q,[r*.666,.034,r*.666],bark,9,3)
  h.paint.egg(rim,[r,.032,r],bark,10,3)
  for(let j=0;j<5;j++){
    const b=point(rim,.584*r*sin(j*2.421),r*(j===4?.32:.016),.518*r*cos(j*2.421))
    h.paint.egg(b,[r*.413,r*.336,r*.39],(_,v)=>tint(j%3?shade:ochre,.574+.677*v),6,3)
  }
}

// A short row of salt bulbs. The plant stores water in a segmented pearl.
// Each of the broad leaves twists around it in the same direction.
function saltBulb(h:Rig,p:Vector3,r:number,seed:number) {
  rosette(h.paint,h.seed,p,r*.986,7,0xa4c445,0x28634d,.069,3)
  const stem=(v:number)=>point(p,.369*r*sin(PI*v+seed)*v,r*v*1.794,.161*r*v*v)
  h.tie(steps(4,stem),r*.081,0x52813d,5)
  for(let j=0;j<6;j++){
    const v=.15+.146*j,a=seed+2.4*j
    const b=stem(v),s=r*(.849-.462*v)
    oval(h.paint,b,point(b,s*sin(a),.434*r,s*cos(a)),r*.236,up,.152*r,sea,0xd3d741,4)
  }
  const c=stem(1)
  h.paint.sheet(12,6,(u,v)=>{
    const a=u*TAU+v*.67
    const w=r*(.334+.055*cos(12*PI*u))*sqrt(max(0,sin(v*PI)))*(1.167-.388*v)
    return point(c,w*sin(a),r*(v-.18)*.971,w*cos(a))
  },(u,v)=>col(rose).lerp(col(0xffdf6b),v).multiplyScalar(.878+.219*cos(u*12*PI)))
  for(let j=0;j<5;j++){
    const a=seed+TAU*j/5
    const bract=(u:number,v:number)=>{
      const w=r*(.636*sin(PI*.94*v)+.236*v)
      const angle=a+1.14*v+.434*sin(v*PI)*(u-.5)
      return point(c,w*sin(angle),r*(v*(1.168+.147*cos(a))-.209+.056*sin(PI*u)),w*cos(angle))
    }
    h.paint.sheet(2,6,bract,(u,v)=>col(0x196751).lerp(col(0xd7e856),v).multiplyScalar(u===.5?1.25:.86))
    h.lamp.egg(bract(.5,.969),[.026,.034,.026],0xffdf78,5,2)
  }
}

function shelter(h:Rig,left:Vector3,right:Vector3,ceiling:number) {
  const a=left.clone().setY(ceiling+.316),b=right.clone().setY(ceiling+.196)
  const posts=cord(h,a,b,.067)
  const n=posts.normal
  const canopy=(u:number,v:number)=>posts.at(u)
    .addScaledVector(n,v*.842).addScaledVector(up,-.251*abs(v)-.097*sin(abs(v)*PI))
  for(const u of [0,1]){
    // The knee and basket rail land on the bent rafter, one timber
    // thickness under the canvas. Pin the selvage on both end rafters.
    const rafter=(v:number)=>point(canopy(u,v),0,-.038)
    h.tie([-.651,-.3255,0,.33,.5,.75,1].map(rafter),.052,bark,6)
    const knee=point(posts.at(u),0,-.514)
    h.tie([knee,rafter(.75)],.036,copper,5)
  }
  // Two lengths of different sailcloth meet along a sail needle seam.
  for(const end of [-.651,1]){
    h.tie(steps(7,u=>canopy(u,end)),.036,copper,5)
    for(let i=0;i<7;i++){
      const shade=end<0?i%2?0x998280:rose:i%2?0x388480:0x68aca2
      h.cloth.sheet(4,4,(u,v)=>point(canopy((i+u)/7,v*end),0,.024*sin(u*PI)),
        (u,v)=>tint(u===1?bone:shade,.862+.18*v),(u,v)=>[(i+u)*.39,v*(1-v)*Math.min(1,i+u,7-i-u)])
      if(end>0)h.cloth.sheet(4,3,(u,v)=>point(canopy((i+u)/7,1),0,-v*(.126+.056*sin(u*PI)),.031*v),
        (_,v)=>v===1?bone:shade,(u,v)=>[(i+u)*.39,.37*v])
    }
  }
  const start=point(a,0,-.674),finish=point(b,0,-.618)
  const net=cord(h,start,finish,.219)
  const mesh=(u:number,v:number)=>point(net.at(u),0,-.927*v-.224*sin(PI*u)*v)
    .addScaledVector(n,-.162-.117*sin(v*PI)*sin(u*PI))
  // The loops alternate so the mesh ends on a knot on both sides.
  for(const s of [-1,1])for(let i=-5;i<=21;i+=2){
    const pts:Vector3[]=[]
    for(let j=0;j<=5;j++){
      const k=i+s*j
      if(k>=0&&k<=16)pts.push(mesh(k/16,j/5))
    }
    if(pts.length>1)h.tie(pts,.011,flax,3)
  }
  for(const v of [0,1])h.tie(steps(12,u=>mesh(u,v)),.021,v?flax:bark)
  for(const u of [0,1])h.tie([net.at(u),mesh(u,0),mesh(u,1),point(net.at(u),0,-.917)],.022)
  for(let i=1;i<8;i++)h.paint.egg(mesh(i/8,0),[.073,.079,.068],i%2?bone:rose,6,3)
  const rack=cord(h,point(canopy(0,.33),0,-.038),point(canopy(1,.33),0,-.038),.077)
  basket(h,rack,.207,1.328,.211,0x88b963)
  basket(h,rack,.496,1.618,.234,0xe57b4a)
  basket(h,rack,.784,1.343,.193,0xb381a2)
  lamp(h,posts,.344,.547,.138)

  // A damaged tender serves as a nursery. Keep the pots and the lowest
  // portion of the nets directly above its collision envelope.
  const center=(u:number)=>left.clone().lerp(right,u).addScaledVector(n,.062)
  const edges=(u:number,v:number,s:number)=>{
    const p=center(u)
    const waist=.151+.224*sqrt(max(0,sin(PI*u)))
    return point(p,0,.018+(.53+.124*(1-sin(u*PI)))*v).addScaledVector(n,s*waist*(.67+.333*v))
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const hue=[bark,copper,sea,0x56968a][i]
      h.paint.sheet(14,2,(u,v)=>edges(u,(i+v)/4,s),(_,v)=>tint(hue,.683+.396*v))
    }
    h.tie(steps(12,u=>edges(u,1,s)),.041,flax,5)
    for(const u of [.26,.672])h.tie([edges(u,0,s),edges(u,1,s)],.03,copper)
  }
  for(const u of [0,1])h.paint.sheet(3,3,(x,v)=>edges(u,v,2*x-1),bark)
  h.paint.sheet(14,2,(u,v)=>edges(u,.97,2*v-1),0x543432)
  for(let i=0;i<=7;i++){
    const q=center(i/7)
    h.block(q.x,q.z,.357+.124*sin(PI*i/7))
  }
  for(let j=0;j<6;j++){
    const p=point(center(.138+.145*j),0,.551)
    if(j===0||j===4)saltBulb(h,p,j===0?.354:.326,j)
    else rosette(h.paint,h.seed,p,.318,9,j%2?0xd5cf45:0x85bc47,0x245947,.168,3)
  }
}

export function dressOrchard(w:World,loom:Loom,homes:Group[],trim:Trim) {
  // Four batches for the whole rig. Only the small fabric batch changes
  // each frame. Work in the orchard's local frame, even for hill feet.
  const h:Rig={
    root:loom.root,paint:loom.paint,cloth:loom.cloth,lamp:loom.lamp,seed:loom.seed,
    block:(x,z,r)=>loom.block(x,z,r),halo:(p,r,hue,n)=>loom.halo(p,r,hue,n),
    tie:(pts,r,tone=flax,sides=4)=>trim(loom.paint,pts,r,tone,sides)
  }
  const anchor=(i:number,x:number,y:number,z:number)=>V(x,y,z).applyQuaternion(homes[i].quaternion)
    .add(homes[i].position).sub(h.root.position)
  const foot=(x:number,z:number)=>V(x,w.ground(x,z)-.089,z).sub(h.root.position)
  // The beacon rail carries the central junction. Each line comes off
  // a named corner post, so moving a house carries its tackle with it.
  const hook=(a:number)=>anchor(1,1.489*sin(a),8.81,1.489*cos(a)+2.015)
  const west=spar(h,anchor(0,-3.86,3.267,4.458),anchor(0,-4.2,5.981,4.97),rose)
  // The back corner keeps the line west of the spring room's eaves.
  const east=spar(h,anchor(2,3.86,3.267,-4.458),anchor(2,4.137,6.221,-4.977),sea)
  const loft=spar(h,anchor(3,3.86,3.267,4.458),anchor(3,4.02,5.618,4.948),blue)
  const loftLine=cord(h,loft,west,.56)
  shells(h,loftLine,.218,.466)
  lamp(h,loftLine,.386,.391)
  kite(h,loftLine,.582,.827,sea,ochre)
  lamp(h,loftLine,.783,.388)
  const seaLine=cord(h,west,hook(-PI/4),.873)
  lamp(h,seaLine,.116,.372)
  swimmer(h,seaLine,.279,1.018,rose,ochre)
  shells(h,seaLine,.391,.468)
  kite(h,seaLine,.497,.692,blue,ochre)
  kite(h,seaLine,.573,.378,sea,bone)
  swimmer(h,seaLine,.724,.798,blue,0x7dbeb6)
  lamp(h,seaLine,.821,.388,.126)
  const hillLine=cord(h,hook(PI*.5),east,.728)
  shells(h,hillLine,.16,.434)
  kite(h,hillLine,.283,.497,rose,bone)
  lamp(h,hillLine,.43,.421,.127)
  swimmer(h,hillLine,.723,.883,sea,0xffc461)
  kite(h,hillLine,.868,.586,ochre,rose)

  const stern=spar(h,anchor(0,-3.867,3.216,-.031),anchor(0,-4.354,5.071,-.021),sea)
  // The line crosses the beds overhead. Keep both feet behind the last row
  // so neither the watering path nor the reedlings' run is obstructed.
  const plinth=foot(nursery.x-4.15,nursery.rows[1]+.47)
  const peak=point(plinth,.084,3.761,-.067)
  peak.y=max(peak.y,4.469)
  const south=spar(h,plinth,peak,blue,true,true)
  wash(h,cord(h,stern,south,.337))
  const crossed=point(south,.459,-.271)
  h.tie([point(south,-.226,-.249),crossed],.047,bark,6)
  h.tie([point(south,0,-.62),point(crossed,-.101)],.031,copper,5)
  lamp(h,cord(h,point(south,0,-.25),crossed,.008,.009),.86,.432,.132)
  // The dock walk turns here. Tuck the pot round the end of the row
  // rather than sitting its leaves over the first wharf flagstone.
  const p=foot(nursery.x-4.62,nursery.rows[1]-.158)
  h.block(p.x,p.z,.321)
  h.paint.stroke([p,point(p,0,.473)],[.195,.298,.249],(u,v)=>tint(sea,.721+.32*v+.09*cos(TAU*u*6)),13,6)
  h.paint.ring(point(p,0,.461),up,.254,.026,flax,13,4)
  saltBulb(h,point(p,0,.462),.432,.616)

  // The retired tender shades seedlings beside the cistern. Face the
  // baskets west across the beds, clear of the gate and the glasshouse.
  const a=foot(41.28,nurseryMid-1.41),b=foot(41.52,nurseryMid+1.41)
  const ceiling=max(0,a.y,b.y)+3.105
  spar(h,a,a.clone().setY(ceiling+.606),sea,true)
  spar(h,b,b.clone().setY(ceiling+.451),rose,true)
  shelter(h,a,b,ceiling)
}
