import * as T from 'three'
import {Draw,V,col,tint,type Hue} from './shape.ts'
import {oval,rosette} from './botany.ts'
import {mix,random,smooth,TAU} from './math.ts'
import {atmosphere,skyPhase,lightDirection} from './atmosphere.ts'
import {airlight} from './airlight.ts'
import {distanceFade} from './visibility.ts'
import {bridgeLevel,courtX,ford,riverAxis,riverRadius,tailShift,waterLevel} from './stream-bed.ts'
import {sailSill,workshopSill} from './home-sites.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'

const {sin,cos,PI,abs,sqrt,min,max,hypot}=Math
const {x:X,z:Z,span:L,rail,parapet}=ford
const shoulderEnd=1.224
const slate=[0x87897a,0x8c988a,0x677774,0xaaa48d,0x889282,0x949385]
const limestone=[0xc5b698,0xbabbac,0xcdc8ad,0xe3c89d,0xd3bf9c]
const mortar=0x65584e
const level=(u:number,v:number)=>bridgeLevel(X+u,Z+v)
const pt=(u:number,y:number,v:number)=>V(X+u,y,Z+v)

// A damp joint feeds a low cushion of moss. Follow the actual triangle
// from the crown to its eased lip, then curl down the cut face. Both
// ends of the cross section sink back into the stone.
function moss(d:Draw,crown:T.Vector3,a:T.Vector3,b:T.Vector3,c:T.Vector3,e:T.Vector3,
  side:number,rand:()=>number,size:number){
  const n=size>.6?9:6,phase=TAU*rand(),span=(.36+.51*rand())*size
  const start=(1-span)*rand()**3
  for(let i=0;i<=n;i++){
    const t=i/n,u=start+t*span
    const width=size*(.045+.91*sin(PI*t)**.42)*(.77+.34*sin(phase+11*t)+.24*rand())
    const lip=a.clone().lerp(b,u),edge=c.clone().lerp(e,u)
    const reach=width*(.32+.19*rand())
    const trail=width*(.014+.012*sin(t*14+phase)+.035*rand())
    const chalk=.73+.29*rand()+.14*cos(t*9+phase)
    const k=d.add(lip.clone().lerp(crown,reach).sub(V(0,.001,0)),0x436448)
    d.add(lip.clone().lerp(crown,reach*.58).add(V(0,.007*width,0)),tint(0xacac5a,chalk))
    d.add(lip.add(V(0,.01*width,.004*width*side)),tint(0x799547,chalk))
    d.add(edge.clone().add(V(0,0,.008*width*side)),tint(0x4b7a44,chalk))
    d.add(edge.add(V(0,-trail,-.002*side)),0x264941)
    if(i)for(let j=k;j<k+4;j++)d.quad(j-5,j-4,j+1,j)
  }
  // Flakes of pale lichen break away from the mat on the same plane.
  for(let j=0;j<4;j++){
    const u=.07+.86*(start+span*rand()),v=.21+.31*rand()
    const r=(.054+.065*rand())*(j?.63:1)
    const at=(t:number,w:number)=>a.clone().lerp(b,u+.44*r*t).lerp(crown,v+r*w)
    const center=d.add(at(0,0).add(V(0,.0036,0)),j===2?0xd3bd73:0xafbc66)
    for(let i=0;i<6;i++){
      const angle=i*TAU/6+phase,q=.73+.5*rand()
      const k=d.add(at(q*cos(angle),q*sin(angle)).sub(V(0,.0009,0)),0x708047)
      d.indices.push(center,k,i===5?center+1:k+1)
    }
  }
}

// The courses follow the camber, even on the sloping caps. Use separate
// cut faces for the top and eased edge, with small variations in each cut.
function block(d:Draw,x:number,z:number,xr:number,zr:number,h:number,thick:number,
  color:Hue,cut=.025,support?:World['ground']|'kerb'|'rail'){
  const pad=typeof support==='function'?support:undefined
  const finish=typeof support==='string'?support:undefined
  const rim=[
    [xr-cut,-zr],[cut-xr,-zr],[-xr,cut-zr],[-xr,zr-cut],
    [cut-xr,zr],[xr-cut,zr],[xr,zr-cut],[xr,cut-zr]
  ]
  const base=col(color)
  const top=rim.map(([a,b])=>[a*(1-cut*.39/xr),b*(1-cut*.39/zr)])
  const rimY=h-min(thick*.31,cut*.42)
  const pier=!pad&&abs(z)===rail&&xr<.16
  const p=([a,b]:number[],y:number)=>{
    if(pad)return V(x+a,pad(x+a,z+b)+y,z+b)
    return pt(x+a,(pier?level(x,z):level(x+a,z+b))+y,z+b)
  }
  const worn=([u,v]:number[])=>{
    const k=sin(7.1*(x+u)+3.87*(z+v))+.32*sin(21.5*(x+u)-6.47*(z+v))
    const tone=tint(base,.97+.08*k).lerp(col(0x6b8342),.35*smooth(.72,1.15,k))
    if(finish==='rail'&&v*z<0)tone.lerp(col(0xffe6bd),.35)
    if(finish==='kerb')tone.lerp(col(0x485f40),.53*smooth(-.15,.09,v*Math.sign(z))+.14)
    return tone
  }
  const center=p([0,0],h),cap=finish==='rail'
  const crown=d.add(center,cap?base.clone().lerp(col(0xffe6b1),.19):base)
  const shadow=d.add(p([0,0],h-thick),tint(base,.63))
  for(let i=0;i<8;i++){
    const j=(i+1)%8,color=tint(base,i%2?1.047:.9)
    const start=p(top[i],h),end=p(top[j],h)
    const a=d.add(start,worn(top[i])),b=d.add(end,worn(top[j]))
    d.indices.push(crown,a,b)
    const edge=tint(base,cap?1.36:1.13)
    const from=p(rim[i],rimY),to=p(rim[j],rimY)
    const c=d.add(from,edge),e=d.add(to,edge)
    d.quad(a,c,e,b)
    const f=d.add(from,color),g=d.add(to,color)
    const toe=tint(color,finish?.59:.8)
    const k=d.add(p(rim[i],h-thick),toe),l=d.add(p(rim[j],h-thick),toe)
    d.quad(f,k,l,g)
    d.indices.push(shadow,l,k)
    if(finish&&(i===0||i===4)){
      const side=i===0?-1:1,outside=z*side>0
      const rand=random(Math.round(x*56843+z*23927+side*7531+h*1173))
      // The walker polishes the inside of the rail. Leave the longer
      // trailing patches low on the kerb, out of reach of hands.
      if(cap&&!outside)continue
      if(rand()<(outside?.4:.52))continue
      moss(d,center,start,end,from,to,side,rand,cap?.43:outside?1:.81)
    }
  }
}

// The same fan-shell is inlaid in the rail caps and in the keystone.
// Each petal crests independently so its edge catches the evening light.
function shell(d:Draw,o:T.Vector3,n:T.Vector3,r:number){
  const side=V(n.z<0?-1:1,0,0),rise=V().crossVectors(n,side)
  const foot=o.clone().addScaledVector(rise,-.46*r)
  d.ring(o,n,r,.117*r,0xb28a55,14,4)
  for(let i=-2;i<=2;i++){
    const a=i*.51
    const tip=o.clone().addScaledVector(side,r*.815*sin(a)).addScaledVector(rise,r*.81*cos(a))
    oval(d,foot,tip,r*.14,n,r*.14,0x8a5733,i%2?0xf6bc62:0xffdfa6,3)
  }
  d.egg(foot,[.2*r,.2*r,.2*r],0x4cac98,6,3)
}

// A few blossom petals collect against the raised kerb. Keep the middle
// well worn and clear. This scatter has its own seed, independent of rocks.
function petals(d:Draw){
  const rand=random(421)
  for(const sign of [-1,1])for(const x of [-1.21,-.7,.67,1.25]){
    const center=x+rand()*.16
    for(let j=0;j<7;j++){
      const u=center+.43*(rand()-.5)
      const v=sign*(.89-rand()**3*.66)
      const y=level(u,v)+.019
      const a=TAU*rand(),r=.018+.016*rand()
      const p=pt(u,y,v)
      const end=p.clone().add(V(r*cos(a),0,r*sin(a)))
      oval(d,p,end,r*.32,V(0,1,0),.003,0xd88873,j%3?0xffebdd:0xffb9a1,2)
    }
  }
}

function bridge(stone:Draw,trim:Draw,b:Boundaries,random:()=>number,ground:World['ground']){
  const tone=(chips:number[])=>chips[Math.floor(random()*chips.length)]
  const flat=(u:number,v:number)=>pt(u,level(u,v)-.043,v)
  const spring=.814
  const arch=(u:number)=>.212+.704*sqrt(max(0,1-(u/spring)**2))
  stone.sheet(32,3,(s,t)=>flat((2*s-1)*L,(2*t-1)*1.09),mortar,undefined,true)
  stone.sheet(48,3,(s,t)=>{
    const a=PI*s
    return pt(-spring*cos(a),.212+.704*sin(a),(2*t-1)*1.09)
  },(u,v)=>tint(0x736e62,.64+abs(v-.5)))
  // Matching header and stretcher courses over both approaches. Vary
  // the colour of individual slabs without offsetting their joints.
  const edges=[-.936,-.561,-.177,.177,.561,.936]
  for(let i=0;i<edges.length-1;i++){
    const v=(edges[i]+edges[i+1])*.5
    const row=i%2?[0,.481,.97,1.48,1.97,2.44,2.91,3.29]:[.231,.701,1.214,1.726,2.234,2.755,3.22]
    const joints=row.filter(x=>x>0).map(x=>-x).reverse().concat(row)
    for(let j=1;j<joints.length;j++){
      const x=joints[j-1],end=joints[j]
      block(stone,X+(x+end)/2,Z+v,(end-x)*.5-.006,(edges[i+1]-edges[i])*.5-.004,.013+.004*random(),.087,
        tint(tone(limestone),.795+.214*random()),.018+.027*random(),ground)
    }
  }
  for(const s of [-1,1]){
    const v=s*rail
    shell(trim,pt(0,1.073,s*1.201),V(0,0,s),.102)
    stone.sheet(52,1,(u,t)=>{
      const x=1.067*(2*u-1)
      return pt(x,mix(arch(x),level(x,v)-.016,t),1.09*s)
    },(u,t)=>tint(0x696859,.69+.29*t),undefined,s===-1)
    // Tapered voussoirs meet above the water, each with a painted edge.
    for(let i=0;i<11;i++){
      const key=i===5,stoneColor=key?0xd9b27b:limestone[abs(i-5)%limestone.length]
      const tile=(u:number,t:number,depth:number)=>{
        const a=(i+.015+.97*u)*PI/11
        return pt(-(spring+.229*t)*cos(a),.212+(.704+(key?.308:.235)*t)*sin(a),depth*s)
      }
      const lip=key?1.198:1.152+.008*abs(i-5)
      stone.sheet(3,2,(u,t)=>tile(u,t,lip),(u,t)=>tint(stoneColor,.574+.377*t),undefined,s===-1)
      for(const end of [0,1]){
        stone.sheet(3,1,(u,t)=>tile(u,end,mix(1.079,lip,t)),tint(stoneColor,end?1:.59))
        stone.sheet(1,1,(u,t)=>tile(end,u,mix(1.079,lip,t)),tint(stoneColor,.66))
      }
    }
    // The outer stones bear on two stepped abutments. Dark mineral
    // courses sit below the spring line and green at the water's edge.
    for(const side of [-1,1]){
      for(let j=0;j<4;j++){
        const a=side*(.922+j*.008)
        block(stone,a,v*1.041,.147-j*.008,.178-j*.011,-.832+j*.222,.221,
          [0x3d5153,0x617353,0x67776a,0x7f826f][j],.023)
      }
      // The high parapet stops at the water. A low return covers the
      // mortar over the springer and meets the earth at the corner.
      const start=parapet+.003,end=shoulderEnd
      block(stone,side*(start+end)*.5,v,(end-start)*.5,.105,.043,.261,
        0x9a9984,.026,'kerb')
    }
    for(let i=0;i<4;i++){
      const u=(i-1.5)*parapet*.5
      const outer=i===0||i===3
      block(stone,u,v,parapet*.25-.003,.13,.117,.262,outer?0x838979:0x948c79,.025,'kerb')
      block(stone,u,v,parapet*.25-.003,.112,.592,.109,outer?0xc1b698:0xd2c29e,.024,'rail')
    }
    for(let i=-3;i<=3;i++)b.block(X+i*.237,Z+v,.144)
    for(const u of [-.711,0,.711]){
      const end=u!==0
      const radius=end?.113:.086
      block(stone,u,v,radius,radius,.555,.489,0x768177,.026)
      block(stone,u,v,radius+.016,radius+.016,.175,.092,0xb7ac8e)
      block(stone,u,v,radius+.016,radius+.016,.515,.068,0xb7ac8e)
      if(end){
        block(stone,u,v,.142,.143,.665,.102,0xdbcca6,.042)
        block(stone,u,v,.098,.098,.697,.048,0xb8ad91,.031)
        shell(trim,pt(u,level(u,v)+.705,v),V(0,1,0),.061)
      }
    }
  }
}

// Old flags lead the eye round the turn and straight on to each door.
// The stones are sunk into the same sloping ground that supports feet.
function courts(w:World,stone:Draw,b:Boundaries){
  const rand=random(4684)
  for(const [side,door] of [[-1,sailSill.z],[1,workshopSill.z]]){
    const z=Z+side*ford.half,u=courtX(z)
    // A shallow return wall keeps the exposed creek bank from eroding
    // the edge of the pavement where the two approaches turn.
    const edge=u-side*.881
    const footing=(x:number,q:number)=>max(w.ground(u,q),w.ground(x,q))
    // Flare the first course beneath the turning flags so the arch
    // abutments carry their inner edge, even where the bank drops away.
    const paving=(x:number,q:number)=>mix(bridgeLevel(x,q),footing(x,q),
      smooth(ford.half-.08,ford.half+.6,abs(q-Z)))
    // Bury the bottom course below the waterline even where the creek
    // sweeps away from the path. Keep the cap square across it.
    const bank=edge+side*.12
    const seat=(_x:number,q:number)=>max(paving(bank,q),w.ground(bank,q))
    // A continuous bed closes the seam between the path and the wall
    // where the first two rows of paving project over the channel.
    for(let j=0;j<2;j++)
      block(stone,u-side*.625,z+side*j*.46,.214,.229,-.014,.318,0x858776,.029,paving)
    for(let j=0;j<3;j++){
      const at=Z+side*(1.39+.44*j)
      block(stone,edge,at,.118,.216,-.295,.666,0x617565,.023,seat)
      block(stone,edge,at,.112,.216,-.089,.209,0x7b8c75,.023,seat)
      block(stone,edge,at,.124,.217,.059,.15,limestone[j],.034,seat)
      b.block(edge,at,.118)
    }
    // Set out the flags from the edge of the bridge to the sill.
    const run=abs(door-z)-.39,rows=Math.round(run/.461)+1,step=run/(rows-1)
    // Split the inner corner of the first flag around the shoulder,
    // with a small square behind it to carry the joint to the bank.
    const end=X+side*shoulderEnd,start=bank+side*.01
    const lower=rail+.116,upper=ford.half+step*.5-.021
    block(stone,(start+end)/2,Z+side*(lower+upper)/2,abs(end-start)/2,
      (upper-lower)/2,.023,.144,0xb7ae96,.031,paving)
    for(let i=0;i<rows;i++){
      const y=z+side*i*step
      const width=min(.728,.694+.076*cos(i*1.6)+.053*rand())
      const breaks=i%2?[-width,-.19,.296,width]:[-width,-.074*side,width]
      if(!i)breaks[side<0?2:0]=end+.007*side-u
      for(let j=1;j<breaks.length;j++){
        const x=courtX(y)+.5*(breaks[j-1]+breaks[j])
        const radius=.5*(breaks[j]-breaks[j-1])-.018*rand()
        const stoneHue=tint(limestone[Math.floor(rand()*limestone.length)],.846+.195*rand())
        block(stone,x,y,radius,step*.5-.012-.012*rand(),.018+.008*rand(),.113,stoneHue,.04+.08*rand(),i<3?paving:w.ground)
      }
    }
  }
}

const palette=[
  [0x6266ae,0x899cf5,0xceeeff], // cornflower
  [0xb14f66,0xf37e83,0xffe2c4], // coral
  [0x8260ad,0xcc9ceb,0xffe1f5], // lilac
  [0x986543,0xffb251,0xffdf97]
]

// A clustered flower reads as one dark globe from the helm, then as
// four-petalled florets with a spark of pollen by the player's hand.
function hydrangea(plant:Draw,leaf:Draw,rand:()=>number,foot:T.Vector3,height:number,hue:number){
  const [shade,mid,tip]=palette[hue]
  rosette(leaf,rand,foot.clone().add(V(0,.28*height,0)),height*.72,10,0x74a442,0x215454,.11,3)
  for(let j=0;j<3;j++){
    const p=foot.clone().add(V((j-1)*.35,1-.128*j,(j===1?.2:-.09)+.24*rand()).multiplyScalar(height))
    const r=height*(.208+.057*rand())
    plant.stroke([foot,p],[.014,.008],0x335839,4,2)
    rosette(leaf,rand,foot.clone().lerp(p,.53),r*1.78,6,0x82b847,0x215454,.08,3)
    plant.egg(p,[r*.82,r*.8,r*.8],(u,v)=>col(shade).lerp(col(mid),v*.84),7,4)
    for(let i=0;i<20;i++){
      const a=2.4*i+4*j,b=2.19*sqrt(i/20)
      const n=V(cos(a)*sin(b),cos(b),sin(a)*sin(b))
      const petal=p.clone().addScaledVector(n,r*(.814+.09*rand()))
      const tangent=V(-sin(a),0,cos(a)),side=V().crossVectors(n,tangent)
      const color=col(mid).lerp(col(tip),.12+.44*rand()+.3*n.y)
      const center=plant.add(petal,col(mid).lerp(col(0xffe590),.33))
      const radius=r*(.365+.094*rand()),phase=rand()*TAU
      for(let k=0;k<=16;k++){
        const theta=phase+TAU*k/16,scale=k%4?radius*(k%2?.94:1.09):radius*.35
        const edge=petal.clone().addScaledVector(tangent,cos(theta)*scale)
          .addScaledVector(side,sin(theta)*scale).addScaledVector(n,.37*scale)
        const at=plant.add(edge,k%4?color:mid)
        if(k)plant.indices.push(center,at-1,at)
      }
    }
  }
}

function banks(w:World,b:Boundaries,stone:Draw,plant:Draw,leaf:Draw,water:Draw,rand:()=>number){
  // The weathered cuts on the outside of the bend are broader. Sink
  // each toe into the bank and give its wet lower ledge a cool glaze.
  function rock(x:number,y:number,z:number,r:number,h:number,moss:boolean){
    const phase=TAU*rand(),tone=col(slate[Math.floor(rand()*slate.length)])
    const dark=col(0x344850),top=col(0x9aa945)
    stone.egg([x,y,z],[r,h,.844*r],(u,v,p)=>{
      const c=dark.clone().lerp(tone,smooth(.06,.74,v))
      const growth=.75+.098*sin(2*TAU*u+phase)+.06*sin(7*p.x)
      if(moss)c.lerp(top,smooth(growth-.037,growth+.025,v))
      return c.multiplyScalar(.911+.116*sin(3*TAU*u+phase)+.088*v)
    },8,5,undefined,(p,u)=>{
      const t=TAU*u
      const k=1+.161*cos(3*t+phase)+.119*sin(5*t-2*phase)
      p.x=p.x*k+.096*p.y
      p.z*=k
      p.y=.88*p.y+.13*p.x-.144*p.z
    })
  }
  for(const sign of [-1,1]){
    for(let z=-3.86;z<17.4;){
      const r=(.243+.231*rand())*(z<0?.83:1)
      const x=riverAxis(z)+sign*riverRadius(z)*(1+.176*rand())
      const y=w.ground(x,z),high=waterLevel(z)
      // Momo's foremost foot still has to settle on the west bank.
      const reserved=sign===-1&&(hypot(x-12.74,z-2.8)<6.09+r||hypot(x-17.86,z-5.44)<1.27+r
        ||hypot(x-13.86,z-9.49)<1.69+r)
      const court=abs(x-courtX(z))<.816+r
      if(!reserved&&!court&&abs(z-Z)>ford.half+r*.31&&x+r<26.04){
        const h=min(.64,.82*r+.085*rand()+max(0,y-high-.24)*.42)
        rock(x,mix(y,high,.33),z,r,h,true)
        b.block(x,z,r*.92)
        if(rand()<.62){
          const xx=x-sign*r*(.9+.376*rand())
          rock(xx,high-.048,z+.24,r*.74,h*.56,false)
        }
        if(rand()<.77){
          const p=V(x+.216*sign*r,y+h*.49-.066,z-.066)
          rosette(leaf,rand,p,r*.86,7,rand()<.4?0xc6cd50:0x82aa42,0x215751,.094,3)
        }
      }
      z+=r*(1.04+.74*rand())
    }
  }
  // A little freshwater spring leaks through the old foundation.
  // A split bronze trough carries its water over the upper stones.
  const lip=V(24.9,1.04,-3.14)
  for(let j=-2;j<=2;j++){
    const x=lip.x+.296*j
    rock(x,.783,-3.884,.36,.603+rand()*.28,true)
    b.block(x,-3.88,.327)
  }
  plant.stroke([[24.91,1.184,-4.03],[24.91,1.102,-3.56],lip],.122,0x54776b,11,6)
  plant.ring([24.91,1.074,-3.37],[0,-.14,1],.122,.036,0xc27a39,13,5)
  plant.ring(lip,[0,-.14,1],.118,.022,0xdeaa5b,13,5)
  water.sheet(8,15,(u,t)=>lip.clone().add(V((u-.5)*(.19-.07*t)-.19*t,-.658*t*t-.072*t,.52*t)),
    0xffffff,(u,t)=>[(u-.5)*1.2,-8+t])
  for(const [original,z,r,k] of [
    [19.43,.52,.63,0],[21.94,-1.54,.525,2],[22.31,-2.31,.531,1],
    [23.84,.364,.678,1],[24.46,-.15,.52,0],[25.92,-2.59,.55,2],
    [21.03,3.685,.623,0],[20.57,3.87,.472,2],
    [19.84,3.92,.563,1],[21.74,5.24,.5,2],
    [19.43,6.94,.608,1],[16.64,9.2,.682,3],[19.5,12.45,.7,2],
    [16.53,13.22,.646,0],[16.81,14.07,.494,1]
  ]){
    const x=original-tailShift(z)
    const p=V(x,w.ground(x,z)-.044,z)
    hydrangea(plant,leaf,rand,p,r,k)
    b.block(x,z,r*.344)
  }
  // The damp sides of the crown keep their own small hanging gardens.
  for(const side of [-1,1])for(const u of [-.69,.68]){
    const v=side*1.159,o=pt(u,level(u,v)+.045,v)
    rosette(leaf,rand,o,.182+rand()*.17,8,0xc5d754,0x2b673c,.13,3)
    for(let j=0;j<3;j++){
      const q=o.clone().add(V(.12*(j-1),0,.022*side))
      const height=.19+.33*rand()
      const stem=Array.from({length:6},(_,i)=>q.clone().add(V(.073*sin(1.27*i+j),-height*i/5,.042*side)))
      plant.stroke(stem,[.011,.006],0x3b6d38,3,6)
      for(let i=0;i<6;i++){
        const tip=stem[i].clone().add(V((i%2?1:-1)*.074,-.068,.021*side))
        oval(leaf,stem[i],tip,.041,V(0,.41,side),.023,0x467042,0xaec747,2)
      }
    }
  }
}

// Both the noise tile and the wet edge are fixed to the stream. Only
// the reflected brush strokes travel downstream, narrowing at the lip.
function brook(clock:{value:number}){
  const noise=new Uint8Array(128*128),rand=random(798)
  for(let j=0;j<noise.length;j++)noise[j]=rand()*256
  const grain=new T.DataTexture(noise,128,128,T.RedFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.minFilter=T.LinearMipmapLinearFilter
  grain.magFilter=T.LinearFilter
  grain.generateMipmaps=true
  grain.needsUpdate=true
  return new T.ShaderMaterial({
    uniforms:{uHour:skyPhase,clock,grain:{value:grain},sun:{value:lightDirection}},side:T.DoubleSide,
    transparent:true,forceSinglePass:true,
    vertexShader:`
      varying vec2 reach;
      varying vec2 river;
      varying vec3 place;
      void main(){
        reach=uv;
        river=position.xz;
        place=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      uniform float clock;
      varying vec2 reach;
      varying vec2 river;
      varying vec3 place;
      uniform vec3 sun;
      ${atmosphere}
      ${airlight}
      float dab(vec2 q){return texture2D(grain,q/128.).r-.5;}
      void main(){
        vec2 p=reach;
        float t=p.y-clock*.64;
        float bend=dab(vec2(p.x*4.,t*1.47));
        float wake=dab(vec2(p.x*5.11+.74*bend,t*16.36+.54*bend));
        float mark=dab(vec2(p.x*9.7,p.y*4.7));
        float edge=abs(p.x)+.12*bend+.05*mark;
        float shallow=smoothstep(.45,1.0,edge+.23*mark);
        float rapid=smoothstep(.22,.5,abs(p.y-10.1));
        float under=smoothstep(1.17,1.78,abs(p.y-2.13)+.1*mark);
        vec3 water=mix(vec3(.009,.215,.26),vec3(.18,.644,.498),shallow);
        water=mix(water,vec3(.167,.524,.666),.55*smoothstep(-.22,.065,bend+.61*wake));
        water*=.97+.213*mark+.19*bend;
        float foam=smoothstep(.357,.49,wake+.32*bend+.224*shallow+.239*(1.-rapid));
        float stroke=smoothstep(.351,.46,dab(vec2(p.x*5.37,(p.y-.42*clock)*34.67))+.33*wake);
        float radius=length((river-vec2(24.73,-2.67))*vec2(1.,.91))+.043*wake;
        float spill=1.-smoothstep(.084,.213,radius+.05*bend);
        float rings=smoothstep(.49,.94,cos(radius*33.-clock*5.4))*(1.-smoothstep(.16,.57,radius));
        stroke=max(stroke,max(spill,rings));
        vec3 paint=mix(water,vec3(.782,.955,.899),max(.82*foam,stroke));
        if(p.y< -6.)paint=mix(vec3(.094,.53,.677),vec3(.84,1.,.99),
          smoothstep(-.14,.43,dab(vec2(17.*p.x,3.*t))+.31*abs(p.x)));
        paint*=mix(vec3(.39,.48,.54),vec3(1.),under);
        paint*=mix(vec3(1.),vec3(1.16,.75,.715),sunsetAmount());
        paint*=mix(vec3(1.),vec3(.11,.214,.39),nightAmount());
        // Let the sea underpaint the mouth before the tidal ripples rise
        // through it. Feather by the running water, never by the camera.
        float clear=1.-smoothstep(16.04,17.75,p.y+.14*mark+.21*bend+.14*shallow);
        if(clear<.001)discard;
        gl_FragColor=vec4(islandAir(paint,place,sun),clear);
        #include <colorspace_fragment>
      }`
  })
}

export function villageStream(w:World,b:Boundaries,reduce:()=>boolean):Update{
  const stone=new Draw(),water=new Draw(),leaf=new Draw(),plant=new Draw(),rand=random(589)
  const group=new T.Group()
  group.name='Spring bridge'
  w.root.add(group)
  bridge(stone,plant,b,rand,w.ground)
  courts(w,stone,b)
  banks(w,b,stone,plant,leaf,water,rand)
  petals(plant)
  water.sheet(3,172,(u,v)=>{
    const z=mix(-4.4,20.31,v)
    return V(riverAxis(z)+(2*u-1)*riverRadius(z)*1.22,waterLevel(z),z)
  },0xffffff,(u,v)=>[(2*u-1)*1.22,mix(-4.4,20.31,v)],true)
  const span=stone.build(group,'stone'),flowers=plant.build(group,'paint')
  const foliage=leaf.build(group,'leaves',false)
  span.name='Crossing stone'
  flowers.name='Spring flowers'
  foliage.name='Spring foliage'
  const clock={value:0}
  water.build(group,brook(clock),false,false).name='Spring current'
  // From the sea, keep the channel and the span long after the banks
  // become too small to read. The small moving water batch fills a cut in
  // the ground, so leave it in the frustum even beyond the bridge.
  const stoneFade=distanceFade(span,83,116)
  const bloomFade=distanceFade(flowers,43,59)
  const leafFade=distanceFade(foliage,47,64)
  const middle=V(X,1,Z)
  return (time,_dt,eye)=>{
    const d=eye.distanceTo(middle)
    stoneFade(d)
    bloomFade(d)
    leafFade(d)
    clock.value=reduce()?0:time
  }
}
