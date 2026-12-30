import * as T from 'three'
import {Draw,col,tint,V} from './shape.ts'
import {TAU} from './math.ts'
import {silkSurface,vane} from './silk-wing.ts'

/** The two tame cousins have very different jobs. The red one keeps a
 * glowing abdomen, the sail mender keeps its original needle contact. */
export function mothling(parent:T.Group,kind:'lantern'|'loom'){
  const lamp=kind==='lantern'
  const form=new Draw(),honey=0xffba50,cream=0xffedbe,umber=0x533045
  const {mat,stroke}=silkSurface(kind)
  if(lamp){
    const light=new Draw()
    light.egg([0,-.011,0],[.016,.026,.017],0xffdf77,12,7)
    light.build(parent,'sun',false,false).name='을(를) 부른 뒤 같은 유리 원판으로 돌아와라.'
  }else{
    // The working tip stays at the stitches in the moving sail's frame.
    form.stroke([[0,.047,.06],[0,-.083,-.068],[0,-.047,-.148]],[.008,.006,.003],honey,6,9)
  }
  // Author the markings and tufts in the same space for both bodies.
  const scale=lamp?.29:1
  const start=form.count
  const tip=lamp?0x9c302d:0x187472
  const seamBehind=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI)
  const feather=(u:number,v:number)=>col(tip).lerp(col(cream),.11+.81*v+.07*Math.cos(32*u))
  if(!lamp)form.egg([0,.026,-.022],[.039,.054,.084],(u,v)=>tint(honey,.82+.15*Math.cos(6*TAU*v)),15,10,seamBehind)
  form.egg([0,.061,.024],[.053,.053,.061],feather,18,12,seamBehind)
  form.egg([0,.092,.059],[.029,.033,.043],cream,19,12,seamBehind,(p,u,v)=>{p.x*=.71+.39*v})
  form.ring([0,.024,0],[0,1,0],.047,.006,honey,14,5)
  for(const s of [-1,1]){
    form.stroke([[s*.008,.064,.064],[s*.012,.048,.086],[s*.009,.029,.081]],[.009,.013,.0006],feather,7,5)
    const p=V(.016*s,.094,.091)
    form.egg(p,[.007,.013,.012],(u,v)=>col(0xb34a1a).lerp(col(0x1a182a),Math.min(1,v*2.7)),11,7,seamBehind)
    form.egg(p.clone().add(V(.001*s,.005,.01)),[.003,.004,.002],cream,5,3)
    const feeler=[V(.012*s,.113,.081),V(.045*s,.151,.075),V(.101*s,.16,.084),V(.117*s,.148,.085)]
    const axis=new T.CatmullRomCurve3(feeler)
    form.stroke(feeler,[.0036,.0024,.001],honey,4,9)
    for(let i=0;i<6;i++){
      const u=.172+.104*i,f=axis.getPoint(u)
      form.stroke([f,f.clone().add(V(.018*s,-.002,.004)),f.clone().add(V(.019*s,-.026+.002*i,.001))],
        [.0018,.0023,.00037],honey,3,3)
    }
    for(let i=0;i<3;i++){
      const a=V(s*.021,.062,.049-.032*i)
      form.stroke([a,V(s*(.057+.014*i),.018,a.z+.017),V(s*.076,-.031,.066-.037*i)],
        [.0045,.0027,.0008],umber,4,5)
      const b=V(.018*s,.077,.052)
      form.stroke([b,V(s*(.051+.006*i),.091-.014*i,.067-.013*i),
        V(s*(.058+.011*i),.031-.01*i,.064-.011*i)],[.009,.013,.0004],feather,6,5)
    }
  }
  for(let i=3*start;i<form.pos.length;i++)form.pos[i]*=scale
  form.build(parent,'paint',false).name=lamp?'Lantern · amber combs':'Loom moth'
  const pair=[-1,1].map(s=>{
    const wing=vane(s,2)
    for(let i=0;i<wing.count;i++){
      const r=3*i,k=wing.uv[2*i+1]>.36
      wing.pos[r]*=lamp?.033:.075
      wing.pos[r+1]*=(lamp?.046:.091)*(k?.66:1)
      wing.pos[r+2]*=lamp?.055:.094
    }
    const m=wing.build(parent,mat,false,false)
    m.name=lamp?'Lantern · cinnabar wing':'Spotted wing'
    m.position.set((lamp?.012:.019)*s,lamp?.01:.05,0)
    return m
  })
  return (angle:number,t:number,calm:boolean)=>{
    stroke.set(calm?0:13*t,calm?0:scale*.035,.49+.23*angle)
    pair[0].rotation.set(-.094,-angle,-.226,'YXZ')
    pair[1].rotation.set(-.094,angle,.226,'YXZ')
  }
}
