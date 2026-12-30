import * as T from 'three'
import {Draw,at,col,tint} from './shape.ts'
import {TAU,smooth} from './math.ts'

const {sin,cos,exp}=Math
const shadow=0x703b28,bronze=0xb86a29,gold=0xffbb47,glint=0xffed9f,amber=0xe7640b

// Both the carving and the key use the same casting. The wood only
// needs a finished front, while the pendant can swing either way.
export function castAcornKey(d:Draw,relief=false){
  const n=relief?20:36
  d.ring([0,-.072,0],[0,0,1],.07,.0155,
    (u,v)=>tint(0xa05324,.91+.21*cos(TAU*u)+.38*sin(TAU*v)),n,relief?5:8)
  // Raised rims on both faces of the bronze bow frame the amber seed.
  for(const s of relief?[1]:[-1,1]){
    d.ring([0,-.072,s*.012],[0,0,1],.077,.005,gold,n,4)
    d.ring([0,-.072,s*.012],[0,0,1],.063,.0035,glint,n,4)
    for(let i=0;i<12;i++){
      const a=i*TAU/12
      d.egg([.07*sin(a),-.072+.07*cos(a),s*.015],[.0044,.0044,.0036],i%3?gold:glint,5,3)
    }
  }
  // The seed is suspended within the open bow, with a pierced leaf on either side.
  d.egg([0,-.092,0],[.033,.044,.026],(u,v)=>tint(col(amber).lerp(col(glint),smooth(.06,.59,v)),
    (.88+.17*cos(5*TAU*u))*(1-.49*smooth(.48,.64,v))),relief?10:20,8,undefined,p=>{
    p.x*=1+4*p.y;p.z*=1+4*p.y
  })
  d.egg([0,-.062,0],[.041,.018,.031],(u,v)=>tint(col(shadow).lerp(col(gold),v*v),.94+.21*cos(9*TAU*u)),relief?12:24,7)
  d.stroke([[0,-.052,0],[-.002,-.038,0],[.015,-.025,0]],[.006,.007,.002],gold,6)
  for(const s of [-1,1]){
    d.stroke([[s*.015,-.128,0],[s*.045,-.098,0],[s*.057,-.085,0]],[.003,.009,.002],gold,6)
    d.egg([s*.069,-.071,0],[.011,.017,.016],gold,8,5)
    if(relief&&s<0)continue
    for(let i=-2;i<=2;i++){
      const x=i*.013
      d.egg([x,-.066,s*(.03-9*x*x)],[.005,.006,.005],glint,6,4)
    }
    d.egg([-.012,-.091,s*.025],[.006,.009,.003],0xfff4c7,7,4)
    d.egg([s*.069,-.071,s*.015],[.006,.011,.004],0x27a297,7,5)
  }
  d.stroke([[0,-.131,0],[0,-.407,0]],.017,(u)=>tint(bronze,1+.63*cos(u*TAU)),12,2)
  for(const y of [-.155,-.179,-.273,-.294,-.396]){
    d.stroke([[0,y-.01,0],[0,y+.01,0]],[.018,.026,.018],(_u,v)=>col(shadow).lerp(col(gold),v),12,4)
  }
  d.stroke([[-.009,-.184,.014],[-.009,-.267,.014]],.003,glint,5,2)
  for(const s of [-1,1]){
    d.stroke([[0,-.192,0],[s*.022,-.222,0],[0,-.254,0]],[.004,.007,.004],gold,6,8)
  }
  for(const [y,w] of [[-.322,.081],[-.358,.052],[-.392,.086]]){
    d.beam([0,y,0],[w,y,0],.026,.021,gold,[0,1,0],.36)
    d.beam([w-.009,y-.012,0],[w-.009,y+.012,0],.03,.018,bronze,[0,0,1])
    d.beam([w-.015,y+.008,0],[w,y+.008,0],.031,.004,glint,[0,1,0])
  }
  d.egg([0,-.41,0],[.017,.013,.017],gold,8,5)
}

/** The open bow hangs from the turtle's lip. Local Y points up,
 * Z through the face of the gem. */
export function acornKey(snout:T.Object3D){
  const root=at(snout),d=new Draw()
  root.name='Tide turtle · acorn key'
  castAcornKey(d)
  // At moonrise a Lambert surface turns almost black. Paint a warm
  // bevel and narrow bands of sky on the pendant alone. The matching
  // carving on the chest stays in the light of its room.
  const pendant=d.build(root,'ink',false,false)
  const {normal,position,color}=pendant.geometry.attributes
  for(let i=0;i<color.count;i++){
    const x=normal.getX(i),y=normal.getY(i),z=Math.abs(normal.getZ(i))
    const above=position.getY(i)>-.14
    const angle=above?.8*x+.6*y:x
    const band=exp(-32*(angle+.41)**2)+.51*exp(-46*(angle-.72)**2)
    const lit=.33+.27*z+.16*y+.39*band
    const wash=.17*band*(.38+.62*z)
    color.setXYZ(i,color.getX(i)*lit+wash,color.getY(i)*lit+.79*wash,color.getZ(i)*lit+.48*wash)
  }
  const brass=pendant.material as T.MeshBasicMaterial
  // A wet edge holds a bead or two after the larger splash has fallen away.
  const light=new Draw(),halo=at(root,[0,-.089,.037])
  for(const [x,y,z] of [[-.055,-.029,.015],[-.01,-.089,.026],[.017,-.15,.018],[.069,-.311,.011]]){
    light.egg([x,y,z],[.005,.006,.004],0xfff9d7,6,3)
  }
  for(const s of [-1,1]){
    light.egg([s*.069,-.071,.018],[.006,.011,.004],(_u,v)=>col(0x24cdbc).lerp(col(0x15455e),v),8,5)
  }
  // Repeat the two sea-glass studs in a lozenge on the shaft.
  light.egg([0,-.224,.017],[.014,.037,.006],(u,v)=>col(0x104457)
    .lerp(col(0x48d9bf),.4+.4*cos(TAU*u)+.19*sin(TAU*v)),6,2)
  light.egg([-.002,-.228,.023],[.004,.009,.002],0xd5ffe4,5,3)
  light.build(root,'ink',false,false)
  // A soft pool of amber and a fine cross glint share a single pass.
  const spark=new Draw()
  spark.sheet(24,11,(u,v)=>[.162*v*sin(TAU*u),.162*v*cos(TAU*u),0],
    (_u,v)=>tint(0xffa733,(1-v)**3))
  for(const s of [-1,1]){
    spark.stroke([[0,0,0],[s*.092,0,0]],[.009,.002,.0002],glint,4,3)
    spark.stroke([[0,0,0],[0,s*.13,0]],[.01,.002,.0002],0xffffeb,4,3)
  }
  const shine=spark.build(halo,'ink',false,false).material as T.MeshBasicMaterial
  shine.transparent=true
  shine.blending=T.AdditiveBlending
  shine.depthWrite=false
  const tilt=new T.Quaternion(),pose=new T.Euler()
  root.visible=false
  return (dive:number)=>{
    root.visible=dive>.39&&dive<.925
    if(!root.visible)return
    // Warm up as the teeth clear the water. Peak with the discovery
    // chime, then flash once on the rim as the turtle turns away.
    const flare=smooth(.029,0,Math.abs(dive-.705))
    const last=smooth(.032,0,Math.abs(dive-.879))
    const warmth=smooth(.515,.65,dive)+.36*flare
    brass.color.setRGB(.12+1.12*warmth,.25+.8*warmth,.46+.45*warmth)
    root.scale.setScalar(smooth(.39,.425,dive)*(1-smooth(.868,.925,dive)))
    const t=8*(dive-.515),swing=exp(-1.62*Math.abs(t))
    // Cancel the beak's pitch so the shaft seeks gravity independently.
    root.quaternion.copy(snout.parent!.quaternion).invert().multiply(
      tilt.setFromEuler(pose.set(-.28*swing*sin(9*t),.92+.34*sin(4*t)*swing,
        .39*swing*sin(9*t-.83)+.041*sin(4*t),'YXZ')))
    shine.opacity=.73*flare+last
    halo.visible=shine.opacity>0
    halo.position.x=-.052*last
    halo.position.y=-.089+.065*last
    halo.scale.setScalar(.48+.38*flare+.65*last)
    halo.rotation.z=t*1.57
  }
}
