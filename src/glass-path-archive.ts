import {Draw,V,at,tint,lance,material,type Hue} from './shape.ts'
import {line,mount,arc,up,face} from './settlement-craft.ts'
import {TAU} from './math.ts'
import type {Group} from 'three'

const {sin,cos,PI}=Math
const brass=0xecac58,cream=0xffe3a5,rust=0xb65837,oak=0x803f38,plum=0x482737
const lapis=0x15364c,water=0x246374,tide=0x338f91,jade=0x54b799,shell=0xffefc3
const mint=0x80ffed
const step=PI/8,center=-5.5*cos(step)
const edge=(i:number,r=5.5,h=0)=>V(r*sin((i*2+1)*step),h,center+r*cos((i*2+1)*step))
export const edges=Array.from({length:8},(_,i)=>edge(i))
export const landings=[[2.16,.17,.5],[-2.16,.17,.5],[4.22,-.53,.67],[-4.22,-.53,.67]]

// A folded lotus roof. Each standing seam follows a rib down to a pier.
// The last course turns up at the tip to hold a drop of glass.
function canopy(d:Draw,light:Draw){
  const ribs=[.76,2.21,3.81,5.55,6.19],heights=[8.26,7.26,6.37,5.86,5.94]
  const panel=(i:number,u:number,v:number)=>{
    const k=Math.round(v*4),a=(i+u+.5)*step,r=ribs[k]
    const h=heights[k]+(.14+.34*v)*cos(TAU*u)+.16*v*cos((i+u+.5)*PI)
    return V(r*sin(a),h,center+r*cos(a))
  }
  for(let i=0;i<16;i++){
    d.sheet(8,4,(u,v)=>panel(i,u,v),(u,v)=>tint(i%2?water:tide,.81+.31*v-.16*cos(TAU*u)))
    const points=arc(4,t=>panel(i,0,t))
    line(d,points,.073,i%2?brass:jade)
    line(d,arc(8,u=>panel(i,u,1)),.093,brass)
    const p=points[4]
    d.egg(p,[.125,.17,.125],cream,7,4)
    line(d,[p,V(p.x,p.y-.52,p.z)],.022,rust)
    light.egg([p.x,p.y-.59,p.z],[.088,.19,.088],0xffcd69,5,3)
  }
  for(const [h,r,width,c] of [[5.67,5.57,.21,lapis],[5.47,5.51,.085,brass],
    [8.09,.81,.18,oak],[8.21,.81,.078,brass]]){
    d.ring([0,h,center],up,r,width,c,32,5)
  }
  d.egg([0,8.09,center],[.87,.5,.87],jade,16,6)
  d.sheet(32,1,(u,v)=>[5.19*sin(TAU*u),5.34+1.07*v,center+5.19*cos(TAU*u)],lapis)
  d.stroke([[0,8.21,center],[0,11.41,center]],[.22,.14,.062],brass,8,3)
  for(const s of [-1,1])d.ring([0,10.01,center],[.25,s*.76,1],1.24,.072,brass,38,6)
  light.egg([0,10.01,center],[.55,.55,.55],0xffd872,12,8)
  d.egg([0,11.5,center],[.15,.31,.15],cream,8,4)
}

// An octagonal shell built around the same vertices as the collision edges.
function rotunda(d:Draw,trim:Draw,light:Draw){
  canopy(d,light)
  for(let i=0;i<8;i++){
    const a=edges[i],b=edges[(i+1)%8]
    const wall=(y:number,depth:number,h:number,c:Hue)=>
      d.beam(V(a.x,y,a.z),V(b.x,y,b.z),depth,h,c,up,.035)
    if(i<7){
      wall(2.71,.45,5.72,i%2?water:0x24566b)
      wall(.41,.59,1.04,lapis)
      wall(.93,.58,.08,brass)
      const m=a.clone().lerp(b,.5),n=m.clone().sub(V(0,0,center)).normalize()
      for(const side of [-1,1]){
        const p=m.clone().addScaledVector(n,.24*side);p.y=3.26
        const across=V(n.z,0,-n.x)
        if(side<0&&i>=2&&i<=4){
          const mural=(x:number,y:number,inset=.013)=>
            p.clone().addScaledVector(across,x).addScaledVector(up,y-3.26).addScaledVector(n,-inset)
          // The archive preserves a single tide painted across the rear bays.
          for(let j=0;j<3;j++){
            const wave=(u:number)=>1.87-.24*j+.16*sin(u*TAU+j+2*i)+.072*cos(u*3*TAU)
            trim.sheet(32,1,(u,v)=>mural((u-.5)*3.63,1+(wave(u)-1)*v,.012+j*.015),[tide,water,lapis][j])
            line(trim,arc(32,u=>mural((u-.5)*3.63,wave(u),.017+j*.015)),.018,j===0?cream:jade)
          }
          for(let j=0;j<16;j++){
            const r=j%4?.017:.035
            light.egg(mural(1.67*cos(j*6.711+i),3.06+.89*sin(j*4.31+i)),[r,r,r],j%3?cream:mint,5,3)
          }
          if(i===3)light.sheet(30,1,(u,v)=>{
            const a=u*PI
            return mural(-.71+.37*cos(a),3.51+sin(a)*(.37-.19*v))
          },shell)
          continue
        }
        trim.ring(p,n,1.31,.067,brass,24,4)
        trim.ring(p,n,1.19,.045,jade,24,4)
        for(let j=0;j<8;j++){
          const k=j*PI/4,t=p.clone().addScaledVector(across,.99*sin(k)).addScaledVector(up,.99*cos(k))
          lance(trim,p,t,.12,n.clone().multiplyScalar(side*.13),n,tide,j%2?jade:cream,3)
        }
        light.egg(p,[.19,.19,.19],0xffce73,8,5)
      }
    }
    wall(4.93,.64,1.54,i===7?water:tide)
    wall(4.2,.69,.114,brass)
    wall(5.5,.78,.21,plum)
    const p=V(a.x,0,a.z)
    for(const [height,r,high,c] of [[2.81,.325,5.84,oak],[.45,.48,1.04,lapis],[1.02,.42,.14,brass],
        [4.38,.39,.12,brass],[5.31,.46,.54,rust]]){
      d.beam(V(p.x,height-high*.5,p.z),V(p.x,height+high*.5,p.z),r*1.8,r*1.8,c,V(0,0,1),.45)
    }
  }
  // Above the sliding seal the chamber closes around the full perimeter.
  d.beam([-2.11,3.81,0],[2.11,3.81,0],.53,1.04,oak)
  for(const side of [-1,1]){
    const x=side*2.16
    d.beam([x,0,.3],[x,5.61,.3],.64,.51,rust)
    d.beam([x,.59,.569],[x,4.61,.569],.145,.067,brass)
    for(const h of [.35,3.45,4.2,5.11])d.beam([x,h-.1,.24],[x,h+.1,.24],.83,.85,h===.35?plum:brass)
    d.stroke([[x,3.38,.48],[x*.81,4.27,.48],[x*.45,4.94,.48],[0,5.18,.48]],.17,oak,8,12)
    line(d,arc(12,t=>V(side*2.14*cos(t*PI*.5),3.4+1.75*sin(t*PI*.5),.67)),.071,brass)
    // Twin rain collectors on the approach.
    const cx=side*4.22,cz=-.53
    d.stroke([[cx,-.16,cz],[cx,2.44,cz]],[.68,.61,.31,.39,.26,.61],water,8,7)
    for(const h of [.54,2.41])d.ring([cx,h,cz],up,.56,.075,brass,16,5)
    light.egg([cx,2.72,cz],[.29,.43,.29],0xffd975,9,6)
    for(let j=0;j<7;j++){
      const a=j*TAU/7
      lance(trim,[cx,2.21,cz],[cx+.7*sin(a),3.02,cz+.7*cos(a)],.29,
        [0,-.24,0],[sin(a),0,cos(a)],jade,cream,5)
    }
  }
  for(const [y,width,h,c] of [[3.45,.66,.28,plum],[3.61,.71,.058,brass],[5.48,.74,.24,rust]]){
    d.beam([-2.49,y,.29],[2.49,y,.29],width,h,c)
  }
  // A rising sun spans the carved lintel, echoed by the ship's bowsprit.
  for(let i=-5;i<=5;i++){
    const a=i*PI/12,r=i%2?1.36:1.07
    lance(trim,[.25*sin(a),3.69+.25*cos(a),.68],[1.21*r*sin(a),3.69+r*cos(a),.68],
      .117,[0,0,.12],face,rust,cream,4)
  }
  light.egg([0,3.72,.68],[.446,.44,.17],0xffcd72,16,7)
  d.ring([0,3.72,.7],face,.49,.061,brass,32,5)
  // Keep the floor below the walking camera and above the ridge grass.
  d.sheet(8,1,(u,v)=>edge(u*8,5.59*v,.015),0x234960)
  for(const r of [1.98,3.42,4.57])trim.ring([0,.024,center],up,r,.018,brass,48,4)
  for(let j=0;j<16;j++){
    const a=TAU*j/16
    lance(trim,[1.98*sin(a),.025,center+1.98*cos(a)],
      [3.41*sin(a),.025,center+3.41*cos(a)],.13,[0,.016,0],up,water,jade,3)
  }
}

const pin=(d:Draw,x:number,y:number,z:number,r:number,c:Hue)=>{
  for(const s of [-1,1]){
    d.sheet(1,2,(u,v)=>[x+s*(1-Math.abs(v*2-1))*r*u,y+(2*v-1)*r,z+(1-u)*.024],c)
  }
}

function lock(root:Group,marks:number[]){
  const panel=at(root),device=at(panel),work=new Draw(),glow=new Draw(),rays=new Draw()
  panel.name='Counterweighted seal'
  // The bronze face sits .1 m in front of the sill.
  work.beam([-1.99,1.69,0],[1.99,1.69,0],.37,3.41,lapis,up,.022)
  for(let i=-5;i<=5;i++){
    const x=i*.338
    work.beam([x,.09,.192],[x,3.32,.192],.321,.036,i%2?water:0x225369)
    for(const y of [.43,2.94]){
      pin(work,x,y,.236,.074,brass)
      line(work,[[x,y-.22,.226],[x,y+.22,.226]],.013,brass)
    }
  }
  for(const y of [.17,.82,2.24,3.21]){
    work.beam([-1.93,y,.241],[1.93,y,.241],.072,.091,brass)
    work.beam([-1.93,y-.065,.219],[1.93,y-.065,.219],.07,.051,oak)
  }
  for(const s of [-1,1])work.beam([1.83*s,.06,.238],[1.83*s,3.31,.238],.084,.077,brass)
  const pointers=marks.map((mark,i)=>{
    const x=(i-1)*1.18,y=1.53
    const p=at(panel,[x,y,.32]),needle=new Draw(),gold=new Draw()
    p.name='Brass needle '+(i+1)
    work.egg([x,y,.24],[.572,.572,.081],lapis,28,8)
    for(const [r,t,c] of [[.56,.027,brass],[.508,.014,rust],[.371,.011,tide],[.344,.011,brass]]){
      work.ring([x,y,.295],face,r,t,c,32,5)
    }
    for(let j=0;j<24;j++){
      const a=TAU*j/24,s=sin(a),c=cos(a)
      if(j%6===0){
        work.ring([x+.44*s,y+.44*c,.319],face,.061,.014,cream,14,4)
        work.egg([x+.44*s,y+.44*c,.31],[.05,.05,.03],water,8,4)
      }else line(work,[[x+.403*s,y+.403*c,.31],[x+.476*s,y+.476*c,.31]],.008,brass)
    }
    // All hands point up before rotating the entire assembly. The tail
    // is deliberately round so only the gold tip points to a target.
    needle.beam([0,-.238,.038],[0,.193,.038],.067,.046,rust)
    needle.egg([0,-.212,.052],[.063,.061,.036],brass,9,5)
    for(const s of [-1,1]){
      gold.sheet(1,1,(u,v)=>[s*.103*u*(1-v),.073+.072*(1-u)*(1-v)+.248*v,.081-.033*u],s>0?cream:0xffac48)
    }
    needle.egg([0,0,.078],[.092,.092,.047],brass,12,6)
    gold.egg([0,0,.111],[.051,.051,.026],shell,10,5)
    mount(p,needle,'paint','Axle and counterweight',false)
    const hand=material('sun')
    mount(p,gold,hand,'Pointer',false,false)
    const a=mark*PI/2,u=x+.44*sin(a),v=y+.44*cos(a)
    const proof=new Draw()
    glow.egg([u,v,.358],[.08,.08,.076],mint,12,6)
    glow.egg([u-.022,v+.021,.425],[.03,.03,.016],0xf2ffff,8,4)
    proof.ring([x,y,.322],face,.515,.023,mint,32,4)
    for(const s of [-1,1])pin(proof,x+s*.186,y+.56,.345,.053,cream)
    const lit=mount(device,proof,'sun','Sealed circuit',false,false)
    return {p,lit,hand}
  })
  mount(device,glow,'sun','Lens projection',false,false)
  // The lens throws a brief fan of light from the middle eye across the seal.
  for(let j=0;j<24;j++){
    const a=j*TAU/24,reach=.76+.23*sin(j*3.2)
    rays.sheet(1,1,(u,v)=>{
      const r=.24+v*reach
      return [sin(a)*1.68*r+(u-.5)*.042*cos(a),cos(a)*r-(u-.5)*.042*sin(a),.025*v]
    },j%3?mint:cream)
  }
  const wave=mount(device,rays,'sun','Refraction',false,false)
  wave.position.set(0,1.53,.454)
  wave.material.transparent=true
  wave.material.depthWrite=false
  wave.material.forceSinglePass=true
  mount(panel,work,'paint','Hammered bronze and blue enamel')
  const shutter=new Draw()
  shutter.beam([-1.99,1.69,0],[1.99,1.69,0],.37,3.41,lapis,up,.022)
  const shut=mount(root,shutter,'paint','Far seal',false)
  let raised=true,distant=false
  function show(){
    panel.visible=raised&&!distant
    shut.visible=raised&&distant
  }
  const collar=new Draw()
  collar.ring([0,1.53,.43],face,.157,.028,0xffcd70,22,5)
  const socketLight=material('sun')
  const socket=mount(panel,collar,socketLight,'Lens socket',false,false)
  return {
    project(on:boolean,phase:number){
      device.visible=on;socket.visible=!on
      wave.visible=phase<1
      wave.scale.setScalar(.03+.97*phase)
      wave.material.opacity=.76*(1-phase)
    },
    socket:(on:boolean)=>socketLight.color.setScalar(on?1.5:1),
    focus:(i:number,on:boolean)=>pointers[i].hand.color.setScalar(on?1.57:1),
    dial(i:number,digit:number,right:boolean){
      pointers[i].p.rotation.z=-digit*PI/2
      pointers[i].lit.visible=right
    },
    open(t:number){panel.position.y=-3.53*t;raised=t<1;show()},
    far(on:boolean){distant=on;show()}
  }
}

export function archive(root:Group,marks:number[]){
  const shell=new Draw(),trim=new Draw(),lights=new Draw(),detail=at(root)
  rotunda(shell,trim,lights)
  mount(root,shell,'paint','The tide observatory')
  mount(root,lights,'sun','Lantern glass',false,false)
  mount(detail,trim,'paint','Folded bronze leaves',false)
  return {...lock(root,marks),detail}
}
