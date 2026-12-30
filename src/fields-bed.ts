import {Draw,V,col,tint,type Hue} from './shape.ts'
import {mount} from './settlement-craft.ts'
import {gardenWind} from './garden-wind.ts'
import {villagePaint} from './village-paint.ts'
import {random,TAU,noise} from './math.ts'
import type {World} from './world.ts'
import type {Group,Vector3,Texture} from 'three'

const {sin,cos,max,min}=Math
export const umber=0x543335,oak=0x884531,sap=0xc7773e,straw=0xffc368,ivory=0xffe4a5
export const jade=0x26654e,fern=0x639535,lemon=0xc7da55
export const offset=(p:Vector3,x:number,y:number,z:number)=>V(p.x+x,p.y+y,p.z+z)
export const ray=(p:Vector3,a:number,r:number,h:number)=>offset(p,r*cos(a),h,r*sin(a))

/** One shaded batch per finish. Hard edges share their actual end points
 * with the movement test. The gap at a field gate really is a gap. */
export class Field {
  wood=new Draw()
  paint=new Draw()
  leaves=new Draw()
  grain=new Draw()
  rock=new Draw()
  wash=new Draw()
  crown?:Texture
  seed=random(19731)
  height:World['ground']
  small:boolean
  private edges:{x:number,z:number,dx:number,dz:number,inv:number,r:number}[]=[]
  constructor(height:World['ground'],small:boolean,crown?:Texture){
    this.height=height
    this.small=small
    this.crown=crown
  }
  at(x:number,z:number,h=0){return V(x,this.height(x,z)+h,z)}
  block(a:Vector3,r:number,b=a){
    const dx=b.x-a.x,dz=b.z-a.z
    this.edges.push({x:a.x,z:a.z,dx,dz,r,inv:1/(dx*dx+dz*dz||1)})
  }
  // Capture only the finished footprints, never the buffers used to build them.
  clearance(){
    const edges=this.edges
    return (x:number,z:number,r:number)=>{
      if(x+r<38||x-r>52||z+r< -28||z-r> -13)return true
      for(const e of edges){
        const u=x-e.x,v=z-e.z
        const t=max(0,min(1,(u*e.dx+v*e.dz)*e.inv))
        if((u-e.dx*t)**2+(v-e.dz*t)**2<(r+e.r)**2)return false
      }
      return true
    }
  }
  finish(root:Group){
    villagePaint(mount(root,this.wood,'wood','Pressed cedar'))
    villagePaint(mount(root,this.paint,'paint','Harvest and slate'))
    mount(root,this.rock,'stone','Sunfold steps')
    const crowns=mount(root,this.leaves,'tuft','Citrus crowns')
    const ears=mount(root,this.grain,'blade','Sunfold grain',false)
    const flex=[crowns,ears]
    const clock={value:0},force={value:.61}
    const canopy=this.crown&&mount(root,this.wash,gardenWind(clock,force,false,this.crown),'Sunfold leaf wash',false)
    if(canopy)flex.push(canopy)
    for(const mesh of flex){
      mesh.geometry.computeBoundingSphere()
      mesh.geometry.boundingSphere!.radius+=.56
    }
    return {canopy,breeze(time:number,quiet:boolean){
      clock.value=time
      force.value=quiet?0:.61
    }}
  }
}

/** A folded blade in two broad strokes. UV.y pins the joint to the stem
 * and controls the same travelling wind front as the meadow. */
export function sprig(d:Draw,p:Vector3,a:number,r:number,h:number,width:number,low:Hue,high:Hue,bend=.38){
  const centre=ray(p,a,r*.52,h*.58+r*.16)
  const k=d.add(p,low,.5,0)
  d.add(ray(centre,a+1.571,width,0),low,0,bend*.56)
  d.add(ray(p,a,r,h),high,.5,bend)
  d.add(ray(centre,a-1.571,width,0),high,1,bend*.56)
  d.add(offset(centre,0,width*.6,0),high,.5,bend*.56)
  d.indices.push(k,k+1,k+4,k+1,k+2,k+4,k+2,k+3,k+4,k+3,k,k+4)
}

/** Bent millet ears, planted parallel to the contour. The pale awn
 * and green leaf travel together instead of rotating the whole tuft. */
export function grain(f:Field,x:number,z:number,length:number,width:number,across=false,ripe=true){
  const {seed:rand,grain:d}=f
  const rows=Math.round(width/(f.small?.41:.32)),count=Math.round(length/(f.small?.29:.20))
  const base=col(ripe?0x7e7634:0x4d7b34),mid=col(ripe?0xe3a93c:0xa4bd38)
  const cream=col(ripe?0xffe992:0xf8ed80),tip=col(ripe?0xffc03e:0xd1dd52)
  for(let i=0;i<rows;i++){
    const row=i/rows
    const hue=.81+.25*rand()
    for(let j=0;j<count;j++){
      const u=(j+rand()*.75)*length/count
      const v=(row+rand()*.42/rows)*width+.12*sin(.74*u+row)
      const px=x+(across?v:u),pz=z+(across?u:v)
      const p=f.at(px,pz,-.055),a=TAU*rand()
      const h=.69+.26*rand()+.11*noise(px*.92,pz)+.06*sin(u*2.53)
      const span=f.small?.095:.062
      // A long arched flag leaf shades the gap to the next row.
      const leaf=ray(p,a,.26,h*.79),axis=ray(p,a,.096,h*.46)
      const k=d.add(ray(p,a-1.57,.034,0),base,0,0)
      d.add(ray(p,a+1.57,.034,0),base,1,0)
      d.add(ray(axis,a-1.57,span,0),mid,0,.5)
      d.add(ray(axis,a+1.57,span,0),mid,1,.5)
      d.add(leaf,cream,.5,.74)
      d.quad(k,k+1,k+3,k+2)
      d.indices.push(k+2,k+3,k+4)
      const q=ray(p,a+.5,.11,h*.72)
      const root=d.add(ray(p,a,.047,0),base,0,0)
      d.add(ray(p,a,-.047,0),base,1,0)
      d.add(ray(q,a,.017,0),tip,0,.73)
      d.add(ray(q,a,-.017,0),mid,1,.73)
      d.quad(root,root+1,root+3,root+2)
      const end=ray(q,a+.12,.124,h*.32)
      const fat=ray(q,a+.12,.073,h*.176)
      const ear=tint(tip,hue)
      const s=d.add(q,mid,.5,.73)
      d.add(ray(fat,a+1.57,.032,0),ear,0,.9)
      d.add(end,cream,.5,1)
      d.add(ray(fat,a-1.57,.032,0),ear,1,.9)
      d.add(ray(fat,a,.028,0),cream,.5,.91)
      d.indices.push(s,s+1,s+4,s+1,s+2,s+4,s+2,s+3,s+4,s+3,s,s+4)
      // Small spikelets share vertices with the ear. Their tips catch
      // the light individually as the gust passes from field to field.
      const e=d.add(ray(fat,a+1.13,.054,.106),cream,0,.98)
      d.add(ray(fat,a-1.13,.047,.054),ear,1,.968)
      d.indices.push(s,s+1,e,s,s+3,e+1)
      if(!f.small){
        const tip=d.add(ray(end,a+1.22,.035,.043),cream,.6,1)
        d.add(ray(end,a-1.22,.032,.023),cream,.4,1)
        d.indices.push(s+1,s+2,tip,s+3,s+2,tip+1)
      }
    }
  }
}

export function flowers(f:Field,p:Vector3,n:number){
  const {leaves:d,seed:rand}=f
  const dyes=[0xff6640,0xffebbd,0xff9191,0xffae44]
  for(let j=0;j<n;j++){
    const a=j*2.399
    const x=p.x+.38*cos(a)*rand(),z=p.z+.38*sin(a)*rand()
    const base=f.at(x,z,-.043)
    for(let k=0;k<4;k++)sprig(d,base,a+k*2.4,.14+rand()*.24,.16+rand()*.21,.07,jade,rand()<.4?lemon:fern,.28)
    const head=ray(base,a,.16,.38+.24*rand())
    const turn=Math.atan2(-17.1-z,43.5-x)+.83*cos(a)
    const face=ray(head,turn,.022,.028)
    const root=d.add(base,jade,0,0)
    d.add(ray(base,a,.04,0),fern,1,0)
    d.add(face,fern,.5,.5)
    d.indices.push(root,root+1,root+2)
    const dye=dyes[Math.floor(rand()*dyes.length)]
    // Tip the blossom's face into the path. A raised yellow centre and
    // folded petal still read as a flower when seen from underneath.
    const point=(q:number,r:number,h:number)=>{
      const u=r*cos(q),v=r*sin(q)
      return ray(ray(head,turn+1.571,u,.77*v),turn,h-.636*v,h*.77)
    }
    const middle=d.add(face,ivory,.5,.5)
    for(let i=0;i<5;i++){
      const q=a+i*TAU/5
      const k=d.add(point(q-.67,.023,.013),straw,.5,.5)
      d.add(point(q-.58,.077,.056),dye,1,.51)
      d.add(point(q-.19,.109,.042),tint(dye,1.24),.66,.51)
      d.add(point(q+.27,.105,.049),tint(dye,1.09),.33,.51)
      d.add(point(q+.59,.078,.061),dye,0,.51)
      const next=i===4?middle+1:k+5
      d.indices.push(k,k+1,k+2,k,k+2,next,next,k+2,k+3,next,k+3,k+4,middle,k,next)
    }
  }
}

// A strip of nectar flowers hangs over the lip of the yard. Their folded
// petals and the pale tips of the filaments face south into the light.
function floweringBank(f:Field){
  const d=f.leaves,rand=random(641)
  for(const [x,z] of [
    [44.61,-17.25],[45.14,-17.46],[45.67,-17.31],[46.41,-17.62],
    [47.29,-18.01],[49.65,-17.95],[50.07,-17.53],[41.51,-15.83]
  ]){
    const root=f.at(x,z,-.05)
    f.rock.egg(root,[.331,.163,.192],(u,v)=>tint(0xa48560,.78+.46*v),7,4)
    flowers(f,root,3)
    for(let k=0;k<9;k++){
      const q=k*2.399
      sprig(d,root,q,.24+.182*rand(),.09+rand()*.31,.089,jade,k%3?fern:lemon,.375)
    }
    for(let j=0;j<(f.small?1:2);j++){
      const p=offset(root,(j-.5)*.31,.49+.18*rand(),.174)
      // Pin the petal, filament and pollen to one point. Only the base
      // leaves bend independently in the breeze.
      f.paint.stroke([root,offset(p,0,-.23,-.06),p],.012,jade,3,2,1,false)
      const tone=j?0xf18546:0xd8342c
      const tilt=x*.74+j*1.6
      for(let k=0;k<5;k++){
        const a=tilt+TAU*k/5
        d.sheet(f.small?3:4,3,(u,v)=>{
          const turn=a+.74*(2*u-1)+.24*v
          const r=.145*v*(.72+.28*sin(Math.PI*u))+.01
          return offset(p,cos(turn)*r,sin(turn)*r*.95+.037*v,.13*v-.074*v*v-sin(turn)*r*.37+.023*v*cos(u*6))
        },(u,v)=>tint(tone,.42+v*.88+.27*sin(Math.PI*u)),(u,v)=>[u,0])
      }
      const tip=offset(p,.072*cos(tilt),.094,.139)
      f.paint.stroke([p,tip],.009,straw,3,1,1,false)
      for(let k=0;k<3;k++)f.paint.egg(ray(tip,k*2.1,.018,0),[.014,.021,.013],ivory,4,2)
    }
  }
}

// Broken clusters of soft grass settle the stones into the turf. The
// tall, stiff grain is kept to the beds while the small tips follow the
// walker's feet. Leave the patch around Latchback's paws undisturbed.
function verge(f:Field,stones:[number,number,number,number][]){
  const rand=random(119819),d=f.grain
  function clump(x:number,z:number,scale:number){
    const shade=tint(0x378145,.69+rand()*.4)
    for(let i=0;i<(f.small?4:6);i++){
      const a=2.399*i+2*rand()
      const p=f.at(x+.19*cos(a)*rand(),z+.16*sin(a)*rand(),-.03)
      const h=(.085+.112*rand())*scale
      const width=(.016+.015*rand())*scale
      const mid=ray(p,a,.031,h*.71)
      const light=rand()>.64?0xd5df50:0x96c545
      if(stones.some(([x,z,rx,rz])=>((x-p.x)/rx)**2+((z-p.z)/rz)**2<1))continue
      const k=d.add(ray(p,a+1.57,width,0),shade,0,0)
      d.add(ray(p,a-1.57,width,0),shade,1,0)
      d.add(ray(mid,a+1.57,width*.62,0),fern,0,.16)
      d.add(ray(mid,a-1.57,width*.62,0),light,1,.16)
      d.add(ray(mid,a,h*.46,h*.34),light,.5,.27)
      d.quad(k,k+1,k+3,k+2)
      d.indices.push(k+2,k+3,k+4)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<27;i++){
      const z=-16.35-i*.326-.127*rand()
      const outside=z< -21.3||z> -18.16
      const gap=outside?.78:.92
      const x=43.5+side*(gap+.54*rand())
      clump(x,z,outside?1:.58)
    }
  }
  for(let i=0;i<41;i++){
    const x=44.54+rand()*2.38
    const z=-16.46-.51*(x-44.54)-rand()*.66
    clump(x,z,.77+rand()*.52)
  }
  for(let i=0;i<13;i++)clump(44.21+rand()*1.75,-15.57+rand()*.73,.79)
}

/** Two-jointed split rails. Break the run into short bays so the fence
 * climbs rather than hovering over a hollow. */
export function fence(f:Field,x:number,z:number,dx:number,dz:number){
  const count=Math.ceil(Math.hypot(dx,dz)/1.85)
  let prev=f.at(x,z)
  for(let j=0;j<=count;j++){
    const a=f.at(x+dx*j/count,z+dz*j/count)
    const top=offset(a,.041*f.seed(),.77+f.seed()*.12,.032)
    f.wood.beam(offset(a,0,-.135,0),top,.117,.119,j%2?sap:oak)
    if(j){
      f.block(a,.087,prev)
      for(const h of [.31,.64]){
        f.wood.beam(offset(prev,0,h,0),offset(a,0,h-.03,0),.064,.077,h>.5?sap:oak)
      }
    }
    prev=a
  }
}

// Worn stepping stones lead away from the road through a break in the
// planted rows. Follow the actual triangles of the hillside with every
// edge. The 16 mm crown stays within the walker's contact tolerance.
export function gardenWalk(f:Field){
  const {rock:d}=f
  const rand=random(3217)
  const stones:[number,number,number,number][]=[]
  const slab=(x:number,z:number,run:number,width:number)=>{
    stones.push([x,z,run+.117,width+.117])
    const tone=tint(rand()>.64?0xbba280:0x9d9382,.84+.29*rand())
    const center=d.add(f.at(x,z,.016),tone)
    const turn=.41*rand()
    for(let j=0;j<8;j++){
      const a=j*TAU/8+turn
      const dx=run*cos(a)*(.91+.19*rand()),dz=width*sin(a)*(.94+.19*rand())
      const p=f.at(x+dx,z+dz,.012)
      const k=d.add(p,tint(tone,.94+.16*rand()))
      d.add(f.at(x+dx*1.09,z+dz*1.09,-.066),tint(tone,.51))
      const prev=j===0?center+15:k-2
      d.indices.push(center,k,prev)
      d.quad(prev,k,k+1,prev+1)
    }
  }
  for(let i=0;i<15;i++){
    const z=-16.2-.473*i,x=43.5+.11*sin(i*.37)
    slab(x,z,.37+.15*rand(),.192)
    if(i%3!==0)slab(x+(i%2?1:-1)*.59,z+.075,.102,.13)
    if(!f.small||i%2===1)slab(x+(i%2?-1:1)*(.49+rand()*.17),z-.143,.038+.046*rand(),.049)
    if(i===2||i===11||i===14)flowers(f,f.at(x-.87,z),4)
  }
  for(let i=0;i<5;i++){
    const x=44.15+i*.44,z=-16.24+.156*i
    slab(x,z,.18,.32)
  }
  floweringBank(f)
  verge(f,stones)
}
