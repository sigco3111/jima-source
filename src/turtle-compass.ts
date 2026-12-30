import * as T from 'three'
import {Draw,tint,V} from './shape.ts'
import {TAU} from './math.ts'
import {wharf,type turtlePilot} from './turtle-route.ts'
import {keyWater} from './tide-key.ts'

// The pilot's chart uses map coordinates, even after folding the horizon.
// The turtle's bow points along local +Z. At the berth rest towards north.
type Helm=Pick<ReturnType<typeof turtlePilot>,'at'|'angle'>
function compassBearing({at,angle}:Helm,charted:boolean){
  const target=charted?keyWater:wharf.mooring
  const dx=target.x-at.x,dz=target.z-at.z
  return (dx||dz?Math.atan2(dx,dz):Math.PI)-angle
}

export const compassFoot={x:-.158,z:2.351}

// A turned cedar foot carries a tilted brass cup. Bake the case and the
// enamel rose into the existing trim. Only the jewelled needle turns.
export function deckCompass(trim:Draw,shell:T.Group){
  const {sin,cos}=Math
  const centre=V(compassFoot.x,1.123,compassFoot.z-.032),pitch=-.43
  const axis=V(1,0,0),up=V(0,1,0).applyAxisAngle(axis,pitch)
  const at=(x:number,y:number,z:number)=>V(x,y,z).applyAxisAngle(axis,pitch).add(centre)
  const radial=(a:number,r:number,h:number)=>at(r*sin(a),h,r*cos(a))
  const bronze=0xac542c,gold=0xf6b954,edge=0xffe4a2,umber=0x582d2b
  const foot=V(compassFoot.x,.78,compassFoot.z)
  const stain=[umber,umber,0x904029,umber,0x8e4125,bronze,umber,0x8e4125,bronze,gold]
  trim.stroke([foot,foot.clone().setY(centre.y-.057)],[.14,.149,.149,.145,.129,.119,.085,.074,.081,.085],
    (u,v)=>tint(stain[Math.round(v*9)],.8+.18*cos(TAU*u)+.06*sin(5*TAU*u)),16,9)
  trim.ring(foot.clone().setY(.888),[0,1,0],.141,.008,gold,20,4)
  for(const s of [-1,1]){
    const pin=foot.clone().add(V(s*.073,.147,-.1))
    trim.egg(pin,[.013,.013,.013],umber,6,4)
    trim.egg(pin.add(V(0,.003,-.005)),[.009,.009,.009],gold,6,4)
  }
  const profile=[
    [.002,-.102,umber],[.112,-.096,umber],[.176,-.072,bronze],[.191,-.05,gold],
    [.194,-.043,umber],[.193,-.021,bronze],[.199,-.014,gold],[.197,-.005,edge],
    [.188,0,gold],[.17,0,bronze],[.166,-.011,umber],[.16,-.012,0x103344],
    [.146,-.012,0x1a505d],[.075,-.012,0x367579],[0,-.012,0x1a4651]
  ]
  const n=profile.length-1
  trim.sheet(32,n,(u,v)=>{
    const [r,h]=profile[Math.round(v*n)]
    return radial(u*TAU,r,h)
  },(u,v)=>tint(profile[Math.round(v*n)][2],.94+.13*cos(u*TAU+.6)+.06*sin(u*TAU*5)))
  trim.ring(at(0,-.008,0),up,.126,.0028,0x80afa0,28,3)
  for(let i=0;i<32;i++){
    const a=i*TAU/32,major=i%4===0
    trim.stroke([radial(a,.156,-.008),radial(a,major?.13:.143,-.008)],
      major?.0045:.0022,major?edge:0x91bdac,4,1,1,false)
    if(!major)continue
    const r=i%8?.075:.114
    const tip=radial(a,r,-.006),base=radial(a,.016,-.006)
    for(const s of [-1,1]){
      const side=radial(a+s*.47,.044,-.006)
      trim.indices.push(trim.add(tip,s>0?0x94caba:0x4f9994),
        trim.add(side,0x336c78),trim.add(base,0x1f5966))
    }
    const bolt=radial(a,.181,.001)
    trim.egg(bolt,[.007,.006,.007],i%8?umber:edge,6,3)
  }
  const hand=new Draw()
  // A long bright spear and a short, dark split tail read even edge-on.
  for(const s of [-1,1]){
    const flank=hand.add(V(.034*s,.001,.053),s<0?0xf3ac56:0xfff0bd)
    const tip=hand.add(V(0,0,.148),0xfffee1)
    const ridge=hand.add(V(0,.011,.052),0xffe285)
    const heel=hand.add(V(0,.004,-.004),0xbc692e)
    hand.indices.push(flank,tip,ridge,flank,ridge,heel)
    hand.stroke([[0,0,0],[.024*s,0,-.078]],[.01,.006],0x619198,5,1)
  }
  hand.egg([0,.009,0],[.028,.013,.028],0x7b3422,12,5)
  hand.egg([0,.015,0],[.021,.013,.021],(_,v)=>v<.55?gold:edge,12,6)
  const needle=hand.build(shell,'ink',false,false)
  const enamel=needle.material as T.MeshBasicMaterial
  const shoal=new T.Color(0xffffff),home=new T.Color(0x80ffff)
  needle.name='Tide turtle · compass needle'
  needle.position.copy(centre)
  needle.rotation.set(pitch,Math.PI,0)
  return (helm:Helm,charted:boolean)=>{
    needle.rotation.y=compassBearing(helm,charted)
    enamel.color.copy(charted?shoal:home)
  }
}
