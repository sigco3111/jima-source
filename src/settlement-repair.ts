import * as T from 'three'
import {mothling} from './mothling.ts'
import {Draw,V,at,col,tint,material} from './shape.ts'
import {mix,smooth,TAU} from './math.ts'
import {box} from './luma-draw.ts'
import {Court,arc,line,mount,shift,up,face,deep,tide,foam,shell,straw,rose,honey,oak,cedar,type P} from './settlement-craft.ts'

const {PI,sin,cos,floor}=Math

function workbench(h:Court,x:number){
  const {wood,paint,fine}=h
  const z=-1.491
  // The tool rack and loom read as a shaded wall under the sail from the water.
  box(h.distant,x,.693,z,3.09,.102,.877,cedar)
  box(h.distant,x,.298,z,2.58,.268,.584,deep)
  h.rail(x-1.141,z,x+1.141,z,.484)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const q=x+1.347*s,v=z+.331*t
      wood.beam([q,.012,v],[q,.754,v],.139,.145,oak)
      paint.beam([q,.117,v],[q,.178,v],.146,.153,tide)
    }
    wood.beam([x-1.37,.659,z+.328*s],[x+1.37,.659,z+.328*s],.111,.142,cedar)
    const height=x<0?2.343+s*.063:2.317
    box(h.distant,x+1.442*s,height*.5,z-.364,.13,height,.137,cedar)
    wood.beam([x+1.442*s,.019,z-.364],[x+1.442*s,height,z-.364],.13,.137,cedar)
  }
  for(const y of [.693,.203])for(let i=-1;i<=1;i++){
    const off=z+i*.294
    wood.beam([x-1.545,y,off],[x+1.545,y,off],.289,.102,i===0?0xd89258:cedar)
  }
  if(x>0){
    // Trays of used tool handles in three sizes. The high lip stops
    // the round ones from rolling off the lower slats.
    for(let i=0;i<3;i++){
      const center=V(x+(i-1)*.763,.254,z)
      paint.beam(shift(center,-.331,.099),shift(center,.331,.099),.608,.193,[tide,0x91403d,deep][i])
      fine.beam(shift(center,-.078,.136,.307),shift(center,.078,.136,.307),.041,.027,honey,face)
      wood.beam(shift(center,-.327,.209,.198),shift(center,.327,.209,.198),.093,.057,oak)
      for(let k=0;k<5;k++){
        const a=shift(center,-.22+.104*k,.227,-.174+.049*(k%2))
        line(wood,[a,shift(a,.118,.046,.426)],.032+.007*i,k%2?straw:cedar,6)
      }
    }
  }else for(let i=0;i<4;i++){
    const hue=[tide,straw,0xb2413e,0x41577a][i]
    const start=V(x-1.081+.559*i,.414,z+.282)
    line(paint,[shift(start,0,0,-.624),start],.161,hue,13)
    for(const r of [.057,.109,.142])h.fine.ring(shift(start,0,0,.004),face,r,.009,straw,13,3)
    for(const v of [-.126,-.449])paint.ring(shift(start,0,0,v),face,.161,.017,honey,13,4)
  }
}

// A hand crank and a clamp on a real pivot. As the clamp descends the
// edge of the lower blade meets the upper tangent of the whetstone.
function sharpener(h:Court){
  const x=2.054,z=-1.396
  workbench(h,x)
  box(h.distant,x,1.669,z-.468,2.758,1.284,.081,oak)
  const {wood,fine,paint}=h
  const crock=V(x+1.126,.744,z-.026)
  paint.stroke([crock,shift(crock,0,.317)],[.121,.137],tide,12,1)
  paint.ring(shift(crock,0,.295),up,.137,.018,straw,13,4)
  for(let j=0;j<7;j++){
    const a=j*2.4,tip=shift(crock,.151*sin(a),.426+.207*h.seed(),.153*cos(a))
    line(wood,[shift(crock,0,.051),tip],.016,j%2?straw:cedar)
    line(fine,[tip,shift(tip,0,.056)],.023,honey)
    fine.egg(shift(tip,0,.094),[.027,.066,.027],j%2?deep:rose,6,3)
  }
  for(let j=0;j<6;j++){
    const y=1.124+.218*j
    wood.beam([x-1.379,y,z-.468],[x+1.379,y,z-.468],.208,.081,j%2?oak:0x975335,face)
  }
  // Tools arranged largest to smallest above the apprentices' work.
  for(let j=0;j<4;j++){
    const top=V(x+.421+.272*j,2.116,z-.374)
    const grip=shift(top,0,-.46+.067*j)
    line(wood,[top,grip],.035,cedar)
    line(fine,[grip,shift(grip,0,.101)],.047,j%2?tide:rose,7)
    if(!j)paint.beam(shift(top,-.143),shift(top,.143),.122,.132,straw)
    else{
      const p=shift(top,0,-.107)
      paint.stroke([p,top,shift(top,0,.104)],[.037,.075,.101],0x8798a4,8,5,.417)
      line(fine,[p,shift(p,0,.036)],.052,honey)
    }
    const peg=shift(top,0,-.164)
    line(fine,[shift(peg,0,0,-.054),shift(peg,0,0,.046)],.023,deep)
    fine.egg(shift(peg,0,0,.044),[.038,.038,.017],honey,7,4)
  }
  const hub=V(x-.591,1.167,z)
  const r=.367
  for(const s of [-1,1]){
    const ax=shift(hub,0,0,s*.167)
    for(const t of [-1,1]){
      wood.beam(shift(ax,.217*t,-.429),ax,.091,.094,oak)
    }
    paint.ring(ax,face,.076,.033,honey,12,4)
  }
  const stone=new Draw()
  line(stone,[V(0,0,-.106),V(0,0,.106)],r,0x819299,32)
  for(const s of [-1,1]){
    stone.ring(V(0,0,s*.103),face,.327,.019,0xc9d6d5,28,4)
    stone.ring(V(0,0,s*.106),face,.109,.029,deep,16,4)
  }
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    stone.sheet(3,5,(u,v)=>{
      const f=a+.107*(2*u-1)*sin(v*PI)+.236*v
      const span=.127+.178*v
      return [sin(f)*span,cos(f)*span,.109]
    },i%2?0xd7b995:0xc6d7d1)
  }
  line(stone,[[0,0,-.217],[0,0,.253]],.057,deep,9)
  line(stone,[[0,0,.25],[.217,.122,.25]],.038,honey,7)
  line(stone,[[.217,.122,.22],[.217,.122,.391]],.046,rose,8)
  const wheel=mount(h.root,stone,'paint','Cranked whetstone')
  wheel.position.copy(hub)
  const pivot=V(x,hub.y+r+.016,z)
  line(wood,[[x,.724,z-.131],shift(pivot,0,0,-.133)],.077,cedar,8)
  line(paint,[shift(pivot,0,0,-.199),shift(pivot,0,0,.108)],.039,deep,8)
  paint.egg(shift(pivot,0,0,.116),[.072,.072,.033],honey,9,5)
  const shears=new Draw()
  for(const s of [-1,1]){
    const blade=(u:number,v:number)=>V(-.812*v,.066*u*(1-v*v)+.084*(s+1)*v+.021*sin(PI*v),s*.025+.018*u)
    shears.sheet(3,9,blade,u=>u<.32?shell:u>.68?deep:0x97c0cb)
    line(shears,[V(0,.034,s*.027),V(.326,-.087*s,s*.029)],.023,deep)
    shears.ring(V(.384,-.083*s,s*.026),face,.084,.024,s>0?rose:tide,13,5)
  }
  const clamp=mount(h.root,shears,'paint','Hedge shears')
  clamp.position.copy(pivot)
  const spark=new Draw()
  const sparks=Array.from({length:18},()=>{
    const start=spark.sheet(1,2,(u,v)=>[v,(2*u-1)*.01*(1-v),0],
      (_,v)=>col(shell).lerp(col(honey),v).multiplyScalar(1-v*.58))
    return {start,phase:h.seed(),x:-1.62-1.683*h.seed(),y:.007+1.853*h.seed(),z:.819*h.seed()-.135}
  })
  const flash=material('sun')
  const filings=mount(h.detail,spark,flash,'Hot filings',false,false)
  filings.position.copy(hub).addScaledVector(up,r)
  filings.geometry.boundingSphere=new T.Sphere(V(-.318,.031,.04),.626)
  const vertices=filings.geometry.getAttribute('position') as T.BufferAttribute
  vertices.setUsage(T.DynamicDrawUsage)
  const turn=h.action('shears','Hone the shears',shift(hub,.144,.138,.147),'chime',3.39,.58,2.662,true)
  h.motion.push((t,calm)=>{
    const age=t-turn.start
    const roll=smooth(0,3.338,age)
    const contact=smooth(.18,.875,age)*smooth(2.834,2.392,age)
    wheel.rotation.z=TAU*(calm?1:4)*roll
    clamp.rotation.z=-.27+.303*contact
    filings.visible=contact>.956
    if(!filings.visible)return
    // Follow through the point of contact, then cool and fall. The
    // leading corner and the taper share the same short ballistic arc.
    for(const particle of sparks){
      const phase=(particle.phase+(calm?0:age*4.55))%1
      const scale=calm?.571:1
      for(let k=0;k<3;k++){
        const t=scale*Math.max(0,.22*phase-.018*k)
        const spread=.009*(1-phase**3)*(1-k*.5)
        const x=t*particle.x,y=t*(particle.y-4.91*t),z=t*particle.z
        const i=particle.start+2*k
        vertices.setXYZ(i,x,y-spread,z)
        vertices.setXYZ(i+1,x,y+spread,z)
      }
    }
    vertices.needsUpdate=true
  })
}

export function repair(h:Court){
  sail(h)
  sharpener(h)
}

// The loom moth anchors a gold thread in the corners of a tear. Cloth
// and stitch geometry emerge in the same order as the moving shuttle.
function silkMoth(h:Court,tip:(u:number)=>P,progress:(t:number)=>number){
  const flight=at(h.detail)
  const fan=mothling(flight,'loom')
  h.motion.push((t,calm)=>{
    const u=progress(t),f=sin(PI*u)
    flight.position.copy(tip(u))
    flight.position.z+=.136
    flight.position.y+=calm?.031:.037+.027*sin(t*4.11)+f*.041*sin(11*PI*u)
    flight.rotation.z=calm?0:.143*sin(t*2.78)+f*.24
    const wave=calm?.212:.496+(.26+f*.185)*sin(t*12.82)
    fan(-wave,t,calm)
  })
}

function sail(h:Court){
  const x=-2.054,z=-1.794
  workbench(h,x)
  const {wood,paint,fine}=h
  const p=(u:number,v:number)=>V(x+2.582*(u-.5),.926+v*1.263+.117*u,
    z+.064*sin(PI*v)*sin(PI*u)+.023*sin(PI*v)*sin(6*PI*u))
  const rip=(u:number)=>.434+.126*sin(7.17*u+.43)+.047*sin(21*u)
  const cut=(u:number,s:number)=>rip(u)+s*.073*smooth(.148,.251,u)*smooth(.868,.775,u)
  const edge=(u:number,s:number)=>p(u,cut(u,s))
  for(const s of [-1,1]){
    const top=s>0
    const loom=(u:number,v:number)=>p(u,mix(cut(u,s),top?1:0,v))
    h.distant.sheet(4,2,loom,(_,v)=>v>.83?(top?tide:rose):shell)
    paint.sheet(28,9,loom,(u,v)=>tint(v>.828?(top?tide:rose):shell,.86+.087*sin(6*PI*u)+.061*v))
    line(fine,arc(28,u=>shift(edge(u,s),0,0,.007)),.012,0xaf6743)
    const margin=(u:number)=>p(u,top?1:0)
    const beam=(u:number)=>shift(margin(u),0,s*.084)
    line(wood,[beam(-.087),beam(1.087)],.053,oak)
    for(let i=0;i<12;i++){
      const u=(i+.4)/12,a=shift(margin(u),0,-s*.024,.012)
      fine.ring(a,face,.024,.007,honey,8,3)
      line(fine,[a,shift(beam(u),0,.021*s,.047),shift(beam(u),0,.057*s),shift(beam(u),0,0,-.047),shift(a,0,0,-.021)],.012,straw)
    }
    for(let j=0;j<5;j++){
      const a=j*.2+.1
      fine.sheet(3,5,(u,v)=>shift(loom(a+.042*(2*u-1)*sin(PI*v),.711+.264*v),0,0,.012),top?honey:tide)
    }
    for(const u of [0,1]){
      line(paint,[margin(u),shift(margin(u),u===0?-.15:.15,s*.054)],.022,straw)
    }
  }
  // Two older hands left their work on either side of the new tear.
  // A faded patch with running stitch, and a child's crooked sun.
  for(const [x,y,r,hue] of [[.198,.263,.057,0xab6845],[.699,.674,.069,0x568b88]]){
    const patch=(u:number,v:number)=>shift(p(x+r*(2*u-1)+r*(v-.5)*.31,
      y+r*1.63*(2*v-1)-r*(u-.5)*.23),0,0,.012)
    fine.sheet(5,5,patch,(u,v)=>tint(hue,.861+.232*sin(PI*u)*sin(PI*v)))
    for(let i=0;i<6;i++){
      const a=i*.161+.049
      for(const t of [.076,.924]){
        line(fine,[patch(t,a),patch(t,a+.084)],.006,shell)
        line(fine,[patch(a,t),patch(a+.084,t)],.006,shell)
      }
      fine.sheet(3,4,(u,v)=>{
        const turn=i*TAU/6+.733*(u-.5)*sin(PI*v)
        return shift(patch(.5+.316*v*sin(turn),.5+.316*v*cos(turn)),0,0,.004)
      },straw)
    }
    fine.egg(patch(.5,.5),[.023,.023,.008],shell,7,3)
  }
  const trigger=h.action('sail','Mend the sail',shift(p(.5,.52),0,0,.125),'flutter',3.512,.661,2.824,true)
  const seam=new Draw(),stitches=28
  const along=(u:number)=>.125+.75*u
  const needle=(u:number)=>shift(p(along(u),rip(along(u))),0,0,.027)
  for(let i=0;i<stitches;i++){
    const u0=i/stitches,u1=(i+1)/stitches
    seam.sheet(1,3,(a,v)=>{
      const u=along(mix(u0,u1,a))
      return shift(p(u,rip(u)+.107*(v*2-1)),0,0,.017)
    },(_,v)=>v===0||v===1?deep:i%2?0x4e9b99:tide)
    for(const s of [-1,1]){
      line(seam,[shift(needle(u0),0,.098*s),shift(needle(u1),0,-.098*s)],.008,s>0?honey:shell)
    }
  }
  const mend=mount(h.root,seam,'paint','The woven patch',false)
  const stride=mend.geometry.index!.count/stitches
  const progress=(time:number)=>Number.isFinite(trigger.start)?smooth(.138,3.378,time-trigger.start):0
  h.motion.push(t=>{mend.geometry.setDrawRange(0,stride*floor(progress(t)*stitches))})
  silkMoth(h,needle,progress)
  for(let i=0;i<5;i++){
    const a=V(x-.982+i*.194,.739,-1.333)
    const b=shift(a,0,.167+.129*h.seed())
    line(paint,[a,b],.071,[tide,rose,honey,0x515879,foam][i],10)
    for(const p of [a,b])line(wood,[p,shift(p,0,.024)],.093,cedar,9)
    for(let j=1;j<5;j++)fine.ring(a.clone().lerp(b,j/5),up,.071,.007,straw,10,3)
  }
  for(let j=0;j<3;j++){
    const k=V(x+.746,.789+.09*j,-1.428)
    paint.beam(shift(k,-.401),shift(k,.372),.438,.088,[deep,rose,straw][j],up,.521)
    for(const s of [-1,1])fine.beam(shift(k,s*.214),shift(k,s*.244),.447,.093,shell,up,.68)
  }
}
