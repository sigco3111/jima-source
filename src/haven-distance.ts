import {BufferAttribute,BufferGeometry,Mesh,type Group,type Vector3} from 'three'
import {Draw,V,tint} from './shape.ts'
import {distanceFade} from './visibility.ts'
import {villagePaint} from './village-paint.ts'
import {hallPlan,hallTread} from './hall-stairs.ts'
import {teaDeck,bookDeck} from './heights-ground.ts'
import {joist,pavilionPoint,roofPoint} from './harbor-roof.ts'
import {balconies,upperHead,upperLevel,upperSill,upperWindows,
  rearLoft,rearLoftX,rearLoftHalf,rearLoftBack,rearLoftWidth,rearLoftGround,rearLoftTop,balconyHead} from './home-plan.ts'
import {deckLevel} from './thresholds.ts'
import {mix,TAU} from './math.ts'
import {coastalIndex} from './shore-detail.ts'

const {abs,cos,sin}=Math
const cedar=0x674333,ink=0x483537,plaster=0xf1d5a2,amber=0xf1ad50
const sides=[-1,1]

// The opaques always render solid. Their spare colour component retains
// firelight without separate translucent panes, textures or per-frame work.
export class LitSkyline extends Draw{
  private lights:number[]=[]
  light(start:number,amount:number|((v:number)=>number)){
    for(let i=start;i<this.count;i++)
      this.lights[i]=typeof amount==='number'?amount:amount(this.uv[i*2+1])
  }
  override geometry(){
    const geo=super.geometry()
    const rgba=new Float32Array(this.count*4)
    for(let i=0;i<this.count;i++){
      rgba[i*4]=this.colors[i*3]
      rgba[i*4+1]=this.colors[i*3+1]
      rgba[i*4+2]=this.colors[i*3+2]
      rgba[i*4+3]=1-(this.lights[i]??0)
    }
    geo.setAttribute('color',new BufferAttribute(rgba,4))
    return geo
  }
}

// On the approach we can keep the actual cedar, glazing, flower boxes and
// slate instead of substituting a flat façade. Share the vertex streams,
// collapsing only fine details in the largest rigid exterior batches.
function approach(root:Group,start:number,end:number){
  const updates:((d:number)=>void)[]=[]
  for(const m of root.children){
    if(!(m instanceof Mesh)||m.children.length||m.material.transparent||
      !['wood','paint','leaves'].includes(m.material.name))continue
    const g:BufferGeometry=m.geometry
    if(!g.index||g.index.count<15000||g.morphAttributes.position)continue
    const indices=coastalIndex(g,m.material.name==='leaves'?.088:.128)
    if(indices.length>.77*g.index.count)continue
    const reduced=new BufferGeometry()
    for(const key of Object.keys(g.attributes))reduced.setAttribute(key,g.attributes[key])
    reduced.setIndex(new BufferAttribute(indices,1))
    // Traversal can no longer release a parked index. Its owning geometry
    // already retains the shared attributes and controls their lifetime.
    g.addEventListener('dispose',()=>reduced.dispose())
    const middle=new Mesh(reduced,m.material)
    middle.name='Approach · '+(m.name||m.material.name)
    middle.matrixAutoUpdate=false
    middle.matrix=m.matrix
    middle.receiveShadow=m.receiveShadow
    middle.visible=false
    middle.raycast=()=>{}
    // Walk the near mask backwards first, then forwards at the skyline.
    // Its complement always belongs to exactly one of the other levels.
    const fine=distanceFade(m,0,1,true),coarse=distanceFade(middle,0,1)
    const handoff=Math.min(m.material.name==='wood'?57:51,start-4)
    updates.push(d=>{
      const blend=(handoff-d)/9
      fine(blend)
      // Keep the simplified index out of the walkable building. A collapsed
      // lintel can otherwise span a doorway in geometry queries even with
      // visibility off. The fine pass warms the same material and mask.
      if(coarse(Math.max(blend,(d-start)/(end-start)))){
        if(!middle.parent){
          // Both levels index the very same positions.
          if(!g.boundingSphere)g.computeBoundingSphere()
          reduced.boundingSphere=g.boundingSphere
          root.add(middle)
          middle.matrixWorldNeedsUpdate=true
        }
      }else if(middle.parent)middle.removeFromParent()
    })
  }
  return (d:number)=>{for(const f of updates)f(d)}
}

// The close buildings still own all animation, collision and interaction.
// Keep the replacement in the same coordinate frame, outside the detailed
// group so its materials and its visibility remain fully independent.
export function skyline(roots:Group[],draw:Draw,near:number,far:number){
  const reference=roots[0]
  const shell=draw.build(reference.parent!,'paint',false,false)
  shell.name='Haven skyline · '+reference.name
  shell.position.copy(reference.position)
  shell.quaternion.copy(reference.quaternion)
  shell.visible=false
  shell.raycast=()=>{}
  villagePaint(shell,draw instanceof LitSkyline?'skyline':undefined)
  const focus=reference.position.clone().lerp(roots[roots.length-1].position,.5)
  const middle=roots.map(root=>approach(root,near,far))
  const details=roots.map(root=>distanceFade(root,near,far))
  const silhouette=distanceFade(shell,near,far,true)
  return (eye:Vector3)=>{
    const d=eye.distanceTo(focus)
    silhouette(d)
    for(const fade of details)fade(d)
    for(const fade of middle)fade(d)
    return reference.visible
  }
}

// Follow the survey. A few painted panels replace each window assembly
// and register with its physical casing throughout the transition.
function homeWalls(d:LitSkyline,id:number){
  const lime=[0xe9cf9f,0xe4dcc9,0xe2e1bc,0xd9bc96][id]
  const trim=[0x516354,0x33475b,0x426251,0x774831][id]
  const {front,side,rear}=upperWindows[id]
  for(const [nx,nz,depth,left,right] of [[0,1,4.51,-3.9,3.9],[0,-1,4.7,-3.9,3.9],
    [1,0,3.9,-4.51,4.7],[-1,0,3.9,-4.7,4.51]]){
    const at=(x:number,y:number,w=0)=>V(x*nz+nx*(depth+w),y,-x*nx+nz*(depth+w))
    const strip=(a:number,b:number,lo:number,hi:number,w:number,hue:number,shade=1)=>
      d.sheet(1,1,(u,v)=>at(mix(a,b,u),mix(lo,hi,v),w),(_,v)=>tint(hue,mix(1,shade,v)))
    strip(left,right,-1.62,.34,0,cedar)
    strip(left,right,.34,1.04,0,trim,1.19)
    strip(left,right,.912,1.049,.072,cedar)
    strip(left,right,1.04,3.41,0,lime,.52)
    strip(left,right,3.41,5.84,0,lime,.64)
    strip(left,right,3.29,3.57,.031,ink)
    strip(left,right,5.82,5.99,.041,ink)
    const steps=nz?12:4
    d.sheet(steps,1,(u,v)=>{
      const p=at(mix(left,right,u),5.84)
      p.y=mix(5.84,roofPoint(id,p.x,p.z).y+.015,v)
      return p
    },(_,v)=>tint(id===2?0x73969a:lime,1-.67*v))
    for(const x of [left+.118,right-.118])strip(x-.105,x+.105,-.17,5.98,.07,ink)
    // Glints sit on the upper sashes. The lower ones read as a dark
    // cool arch, with the warm interior and a planter at the sill.
    const window=(x:number,half:number,lo:number,hi:number,ground=false)=>{
      const arch=(t:number)=>hi-(ground?[.154,.052,.369,.068][id]*t*t:0)
      const count=half>1.7?6:4
      d.sheet(count,1,(u,v)=>at(x+(half+.093)*(2*u-1),mix(lo-.111,arch(2*u-1)+.102,v),.054),ink)
      for(let i=0;i<count;i++){
        const shade=ground?0x405e61:i===1||(nx<0&&i===2)?0xd6b58b:0x91b3b1
        const pane=d.sheet(1,3,(u,v)=>{
          const t=2*(i+.05+.9*u)/count-1
          return at(x+half*t,mix(lo,arch(t),v),.091)
        },(u,v)=>tint(ground?(v<.38?0xb17a44:shade):v<.375?0xd2caa6:shade,
          (v>.9?.625:.96)*(u?.85:1.045)))
        d.light(pane,v=>ground?v<.32?.517+.085*(i%3):0:v<.84?.093+.016*(i%3):0)
      }
      // A light-catching sill and transom still divide the dark panes
      // from the balcony. Both sit proud of the glass, even at grazing angles.
      strip(x-half-.112,x+half+.112,lo-.092,lo-.015,.167,0xbd804b,.73)
      const cross=lo+.33*(hi-lo)
      strip(x-half,x+half,cross,cross+.054,.139,ink)
      if(ground){
        strip(x-half-.15,x+half+.15,.91,1.138,.157,0x5f583e)
        if(nz||nx<0&&x<0){
          d.sheet(9,1,(u,v)=>at(x+(u-.5)*1.589*half,.946+v*(.347+.113*sin(38*u)),.213),
            (u,v)=>tint(v&&cos(19*u)>.42?0xeeb069:0x637037,v?1.16:.55))
          for(const t of [-.472,-.193,.34,.493]){
            const p=x+t*half
            strip(p-.047,p+.047,1.198,1.313,.32,t<0?0xffcf91:amber)
          }
        }
        if(id!==2)for(const s of sides){
          const a=x+(half+.346)*s
          strip(a-.177,a+.177,1.212,2.767,.055,cedar)
          strip(a-.113,a+.113,1.246,2.707,.117,0x24434a)
        }
        strip(x-half-.226,x+half+.226,hi+.123,hi+.253,.146,cedar)
      }
    }
    if(nz<0){
      window(0,id===3?2.27:rear,1.11,3.013,true)
      window(0,rear,upperSill,upperHead)
      if(rearLoft(id)){
        const x=-rearLoftX,a=x-rearLoftHalf,b=x+rearLoftHalf
        strip(a-.105,b+.105,upperLevel,balconyHead+.086,.129,ink)
        strip(a,b,upperLevel,balconyHead,.158,trim)
        for(let i=0;i<4;i++){
          const pane=strip(mix(a,b,(i+.05)/4),mix(a,b,(i+.95)/4),upperLevel+.662,balconyHead-.06,.19,0xd9ae76,.5)
          d.light(pane,.185)
        }
        const foot=-rearLoftBack-depth,top=-rearLoftTop-depth
        const point=(u:number,v:number,h:number)=>at(x+u*rearLoftWidth*.5,
          mix(upperLevel,rearLoftGround-deckLevel,Math.max(0,(v-top)/(foot-top)))+h,v)
        for(const [l,r] of [[0,top],[top,foot]]){
          d.sheet(1,1,(u,v)=>point(2*u-1,mix(l,r,v),0),0xb07048)
          for(const s of sides){
            d.sheet(1,1,(u,v)=>point(s,mix(l,r,u),v*.18-.18),cedar)
            d.sheet(1,1,(u,v)=>point(s,mix(l,r,u),v*.107+.847),ink)
            d.sheet(1,1,(u,v)=>point(s,r-u*.135,v*.98),trim)
          }
        }
      }
    }else if(nz>0){
      strip(-2.115,2.115,0,2.715,.062,ink)
      strip(-.99,.99,0,2.511,.113,trim)
      strip(-.81,.81,upperLevel,5.76,.074,cedar)
      for(const s of sides){
        strip(s*.431-.341,s*.431+.341,4.28,5.64,.126,0x8d9a94,.641)
        strip(2.938*s-.619,2.938*s+.619,1.047,2.675,.156,0x534543,.608)
        strip(2.938*s-.478,2.938*s+.478,1.368,2.416,.21,0xd6a464,.52)
      }
      for(const s of sides)window(2.39*s,front,upperSill,upperHead)
    }else{
      for(const s of sides){
        window(2.22*s,1.21,1.13,2.99,true)
        window(2.22*s,side,upperSill,upperHead)
      }
      strip(-.112,.112,.29,5.94,.073,cedar)
    }
    if(nz){
      for(const s of sides)d.sheet(1,1,(u,v)=>at((2.161+1.617*u)*s,5.778-.509*u+.109*v,.117),cedar)
      if(id===2){
        for(let i=-4;i<=4;i++){
          const x=i*.75
          strip(x-.055,x+.055,6.01,roofPoint(id,x,4.56).y-.155,.105,ink)
          if(i!==4){
            const transom=strip(x+.08,x+.66,6.022,6.662,.097,0xba945a,.517)
            if(i%2===0)d.light(transom,.345)
          }
        }
      }else if(id===3){
        for(const s of sides){
          window(s*1.961,.774,6.489,7.207)
          strip(s*2.225-.073,s*2.225+.073,5.964,8.332,.102,ink)
        }
      }else if(id===1){
        window(0,1.552,6.19,7.299)
        d.light(strip(-1.674,1.674,6.264,6.543,.16,0xcd8035),.381)
      }else{
        for(const s of sides)window(s*1.46,1.19,5.93,6.38)
      }
    }
  }
  const {half,front:z}=balconies[id]
  const y=upperLevel-.1
  joist(d,V(-half,y,(z+4.51)/2),V(half,y,(z+4.51)/2),z-4.51,.224,cedar)
  joist(d,V(-half,y+1,z),V(half,y+1,z),.114,.107,ink)
  for(const x of [-half,half]){
    joist(d,V(x,y,z),V(x,y+1,z),.12,.132,ink)
    joist(d,V(x,y+1,z),V(x,y+1,4.56),.126,.113,ink)
  }
  for(let i=1;i<8;i++)d.sheet(1,1,(u,v)=>V(half*(i/4-1)+.076*(u-.5),y+.112+.838*v,z-.021),ink)
  d.sheet(8,2,(u,v)=>V((u-.5)*4.74,3.21-.55*v-.079*sin(v*Math.PI),4.57+1.263*v),
    (u,v)=>tint(trim,.83+.25*cos(8*Math.PI*u)+.28*v),undefined,true)
  d.sheet(16,1,(u,v)=>V((u-.5)*4.74,2.66-v*(.118+.06*cos(16*Math.PI*u)),5.833),
    (_,v)=>v?0xd49651:trim)
}

// The watch cone, kiln, dome and split drying sails remain legible on
// the horizon. Their sections line up with the full roof attachments.
function crowns(d:LitSkyline,id:number){
  const z=id===1?2.015:2.266
  const course=(y:number,r:number,top:number,tip:number,dye:number)=>
    d.sheet(12,1,(u,v)=>V(sin(TAU*u)*mix(r,tip,v),mix(y,top,v),z+cos(TAU*u)*mix(r,tip,v)),
      (u,v)=>tint(dye,(.89+.12*cos(6*TAU*u))*(.73+.29*v)))
  if(id===0){
    joist(d,V(-2.347,6.762,.785),V(-2.347,9.077,.785),1.088,.693,0xbba280)
    joist(d,V(-2.347,9.077,.785),V(-2.347,9.164,.785),1.23,.813,cedar)
    for(const s of sides)joist(d,V(-2.347+.254*s,9.164,.785),V(-2.347+.254*s,9.49+.085*s,.785),.24,.24,cedar)
  }else if(id===1){
    course(7.864,1.48,8.742,1.49,ink)
    course(8.742,2.31,9.532,1.16,0x9d503b)
    course(9.532,1.23,10.974,.95,plaster)
    course(10.974,1.57,11.207,1.57,cedar)
    d.light(course(11.207,.976,12.787,.978,0xc98a4d),.938)
    course(12.787,1.542,14.006,.105,0x814032)
    course(14.006,.1,14.764,.043,ink)
    course(10.392,1.126,10.543,1.102,cedar)
    d.sheet(1,1,(u,v)=>V(-2.04*u,14.317+.118*v-.137*u,z),0x365878)
    for(let i=0;i<8;i++)d.sheet(1,1,(u,v)=>{
      const a=TAU*(i+.35*u)/8
      return V(sin(a)*1.109,11.264+.822*v,z+cos(a)*1.109)
    },cedar)
    for(let i=0;i<8;i++){
      const p=(y:number)=>V(sin(i*TAU/8)*1.03,y,z+cos(i*TAU/8)*1.03)
      joist(d,p(11.207),p(12.92),.089,.097,cedar)
    }
  }else if(id===2){
    course(7.214,1.798,8.496,2.208,0x375d55)
    for(let i=0;i<12;i++){
      d.sheet(1,6,(u,v)=>{
        const a=TAU*(i+u*.163)/12+.276*v+.041*sin(TAU*v)
        const cap=Math.max(0,(v-.625)/.375)
        const r=v<.625?1.866-.814*(v/.625)**2.624:.09+.962*Math.max(0,1-cap**2.17)**.71
        return V(r*sin(a)+.139*v*v,8.485+3.047*v,z+r*cos(a)+.086*v*v)
      },i%2?0xcaa270:0x638684)
    }
    course(9.283,1.793,9.394,1.757,amber)
    course(10.364,1.081,10.452,1.062,amber)
  }else{
    for(let i=0;i<15;i++)d.sheet(1,1,(u,v)=>V(-4.044-1.122*v,3.557-.619*v,8.036*(.5-(i+u)/15)),i%2?0xc26437:0xefd89c)
    joist(d,V(-.288,7.413,1.359),V(-.288,10.295,1.359),.129,.138,cedar)
    d.sheet(3,1,(u,v)=>V(-.288+1.121*u,9.146+1.03*v-.25*u,1.359+.225*sin(u*Math.PI)),plaster)
  }
}

export function homeDistance(root:Group,id:number){
  const d=new LitSkyline()
  homeWalls(d,id)
  const tile=[0x82503f,0x465465,0x3b6262,0x5a6161][id]
  const roof=(u:number,v:number)=>{
    const p=roofPoint(id,8.94*(u-.5),10.72*(.5-v))
    p.y+=.052
    return p
  }
  // Pick out the staggered slate courses with the existing vertex grid.
  // Keeping their wash in the skyline draw avoids extra tile instances.
  d.sheet(16,8,roof,(u,v)=>tint(tile,.95+.12*cos(10*u)+.09*sin(19*v)
    +.095*cos(16*Math.PI*u)+.054*sin(75*u+42*v)),(u,v)=>[u*3,v*7])
  for(const u of (id===3?[.25,.75]:[.5])){
    const e=id===0?.219:.496
    joist(d,roof(u,.5-e),roof(u,.5+e),.171,.157,ink)
  }
  for(const s of [0,1]){
    const rim=(p:Vector3,t:number)=>p.setY(p.y-.194*t)
    d.sheet(12,1,(u,v)=>rim(roof(u,s),v),ink,undefined,!s)
    d.sheet(8,1,(u,v)=>rim(roof(s,u),v),cedar,undefined,!!s)
  }
  crowns(d,id)
  // Stagger adjacent roofs slightly so the approach does not engage
  // four high-detail exteriors on the same frame.
  const reach=[68,72,81,60][id]
  return skyline([root],d,reach,id===0?78:reach+15)
}

export function hallDistance(root:Group){
  const d=new LitSkyline()
  const {front,back,deck,west,east,flight,end,top}=hallPlan
  const roof=(u:number,v:number)=>{
    const t=abs(2*u-1)
    return V(6.62*(u-.5),8.012-3.39*t+1.471*t*t+.391*t**9+.197*(2*v-1)**4,
      mix(front+.399,back-.403,v))
  }
  d.sheet(10,6,roof,(u,v)=>tint(0x466777,.87+.13*cos(19*u+4*v)))
  joist(d,V(-2.831,deck-.173,(front+back)/2),V(2.831,deck-.173,(front+back)/2),
    front-back,.349,cedar)
  for(const z of [0,-1.858]){
    for(const x of [-2.48,2.48])joist(d,V(x,-.38,z),V(x,3.54,z),.417,.46,cedar)
    d.stroke(Array.from({length:9},(_,i)=>V(2.44*cos(i*Math.PI/8),1.018+2.354*sin(i*Math.PI/8),z)),
      .195,0x955131,6,8)
  }
  for(const s of sides){
    const z=s>0?front:back,wall=s>0?west:east
    const at=(x:number,y:number,w=0)=>V(s*x,y,wall+s*w)
    d.sheet(10,1,(u,v)=>roof(u,s>0?0:1).sub(V(0,.224*v,0)),ink,undefined,s<0)
    d.sheet(6,1,(u,v)=>roof(s>0?1:0,u).sub(V(0,.224*v,0)),ink,undefined,s>0)
    d.sheet(10,1,(u,v)=>{
      const x=5.644*(u-.5)
      return at(x,mix(deck,roof(.5+x/6.62,.5).y,v))
    },(_,v)=>tint(plaster,1-.61*v))
    d.sheet(1,1,(u,v)=>V(2.82*s,mix(deck,6.394,v),mix(west,east,.5+(u-.5)*s)),plaster)
    for(const x of [-2.03,-1.014,0,1.014,2.03]){
      d.sheet(1,1,(u,v)=>at(x+.918*(u-.5),4.01+1.74*v,.043),ink)
      const pane=d.sheet(1,2,(u,v)=>at(x+.78*(u-.5),4.12+1.481*v,.074),
        (_,v)=>tint(x===0?0xffdd97:v?0x4b7486:0xc57740,.924-.241*v))
      d.light(pane,v=>x===0?.116:(1-v)*.212)
      d.sheet(1,1,(u,v)=>at(x+.87*(u-.5),4.682+.055*v,.116),cedar)
    }
    joist(d,V(-2.8,6.021,wall),V(2.8,6.021,wall),.204,.196,cedar)
    joist(d,V(-2.8,4.557,z),V(2.8,4.557,z),.123,.133,cedar)
    for(const x of [-2.673,2.673]){
      joist(d,V(x,deck,z),V(x,6.17,z),.143,.139,cedar)
      joist(d,V(x,5.527,z),V(.167*x,7.696,z),.114,.138,ink)
    }
    for(let j=-4;j<=4;j++)d.sheet(1,1,(u,v)=>V(j*.574+.066*u,deck+.764*v,z),ink)
    for(const x of [-.598,.598])d.sheet(1,1,(u,v)=>at(x+.169*(u-.5),deck+.114+1.95*v,.16),0xe8af64)
    for(const t of sides){
      const foot=s>0?.226:-2.084
      joist(d,V(2.571*t,.039,foot),V(2.525*t,3.497,foot),.101,.087,0xa46b3c)
    }
    for(const x of [-1.73,1.73]){
      d.sheet(5,1,(u,v)=>V(x+1.418*(u-.5),3.86+.382*v,z+.127*s),(_,v)=>v?0xa68a45:0x4d5533)
    }
    const rose=d.count
    d.stroke([at(0,6.758,.04),at(0,6.758,.24)],.469,0xb25f3b,8,1)
    d.light(rose,.175)
  }
  // Retain the enclosed side stair. Its rising blue canopy identifies
  // the door on the long approach from the west, even at sea level.
  const base=hallTread(0)-root.position.y
  const canopy=(u:number,v:number)=>V(flight+.91*(2*u-1),
    mix(base,deck,v)+2.52+.251*sin(Math.PI*u),mix(end+.226,top,v))
  d.sheet(4,1,canopy,0x215568)
  d.sheet(4,1,(u,v)=>canopy(u,1).sub(V(0,0,v*1.681)),0x215568)
  joist(d,V(flight,deck-.135,top),V(flight,base-.135,end),1.37,.27,0x763b30)
  for(const s of sides){
    const x=flight+s*.68
    d.sheet(1,1,(u,v)=>V(x,mix(-.18,mix(base,deck,u),v),mix(end,top,u)),0xa46a45)
    for(const rise of [.88,2.41])joist(d,V(x,base+rise,end),V(x,deck+rise,top),.112,.121,cedar)
    for(let i=0;i<=5;i++){
      const z=mix(end,top,i/5)
      joist(d,V(x,-.174,z),V(x,mix(base,deck,i/5)+2.552,z),.101,.123,cedar)
    }
  }
  // Keep the same light, ragged crown at every distance. Its single batch
  // of cutout sprays is already economical, unlike the flowering bough.
  const sprays=root.getObjectByName('Apricot sprays')
  if(sprays?.parent===root){
    sprays.position.applyQuaternion(root.quaternion).add(root.position)
    sprays.quaternion.premultiply(root.quaternion)
    root.parent!.add(sprays)
  }
  d.stroke([[3.415,-.31,-.57],[3.63,2.41,-.18],[3.81,3.82,-.759],[3.65,5.424,-1.28],
    [3.68,6.816,-.801],[2.842,8.37,-.767],[1.195,9.537,.348],[-.803,10.134,1.127]],
    [.57,.49,.45,.41,.36,.31,.27,.101],cedar,7,10)
  for(const [x,y,z] of [[-3.377,10.716,1.838],[6.953,8.687,.754],[4.061,10.797,-1.322],
    [1.344,9.018,2.395],[1.806,11.824,1.343],[5.826,7.03,-.615]]){
    d.stroke([x<0?[-.803,10.134,1.127]:[3.68,6.816,-.801],[x,y,z]],[.174,.043],cedar,5,2)
  }
  return skyline([root],d,77,93)
}

// Two open pavilions share one far draw, and the real cliff and steps
// remain beneath them. Sample their slate sections in the local roof frame.
export function pavilionDistance(tea:Group,books:Group){
  const d=new LitSkyline()
  for(const root of [tea,books]){
    const high=root===tea
    const offset=root.position.clone().sub(tea.position)
    const at=(x:number,y:number,z:number)=>V(x,y,z).add(offset)
    const a=high?2.18:1.95,b=high?1.85:1.74
    const {halfX:w,halfZ:l}=high?teaDeck:bookDeck
    const roof=(u:number,v:number)=>{
      const p=pavilionPoint(high?3:0,8.94*(u-.5),10.72*(.5-v))
      return high?at(.66*p.z,.81*p.y,-.684*p.x):at(.733*p.x,.867*p.y,.554*p.z)
    }
    d.sheet(8,4,roof,high?0x60615b:0x4e6166)
    joist(d,at(-w,-.128,0),at(w,-.128,0),2*l,.243,cedar)
    d.sheet(1,1,(u,v)=>at(a*(u*2-1),v*2.82,-b),plaster,undefined,true)
    for(const i of [-1,0,1]){
      d.sheet(1,1,(u,v)=>at(i*a*.5+.1*(u-.5),v*2.82,-b-.048),cedar)
    }
    for(const s of sides){
      const x=a*s,z=b*s
      d.sheet(8,1,(u,v)=>roof(u,s>0?0:1).sub(V(0,.151*v,0)),cedar,undefined,s<0)
      d.sheet(4,1,(u,v)=>roof(s>0?1:0,u).sub(V(0,.151*v,0)),ink,undefined,s>0)
      d.sheet(8,1,(u,v)=>{
        const t=.5+(u-.5)*(high?.605:.594)
        const q=roof(t,s>0?.191:.809)
        q.y=mix(offset.y+2.823,q.y,v)
        return q
      },(_,v)=>tint(plaster,1-.53*v),undefined,s<0)
      for(const t of sides)joist(d,at(x,0,b*t),at(x,high?4.87:3.91,b*t),.231,.218,cedar)
      joist(d,at(-a-.16,2.853,z),at(a+.16,2.853,z),.181,.25,ink)
      joist(d,at(x,2.804,-b-.184),at(x,2.804,b+.184),.18,.231,cedar)
      d.sheet(1,1,(u,v)=>at(s*(w-.12)*(u*2-1),.71+.165*v,s*(l-.11)),0x965330)
      const pane=d.sheet(1,1,(u,v)=>at(x*(u*2-1),2.992+.782*v,z),0x35535a)
      d.light(pane,v=>v?0:.293)
      for(const i of [-1,0,1])d.sheet(1,1,(u,v)=>at(i*a*.5+.109*(u-.5),2.995+1.32*v,z+s*.046),cedar)
    }
    d.sheet(1,1,(u,v)=>at(a*(u*2-1),2.339+.41*v,b+.031),high?0xac4f3d:0x346871)
  }
  return skyline([tea,books],d,72,88)
}
