import * as T from 'three'
import {Draw,V,col,tint} from './shape.ts'
import {TAU,clamp,smooth,mix} from './math.ts'
import type {Gait} from './gait.ts'

const {sin,cos,PI,abs,exp,min,max,floor}=Math

/**
 * A folded reed flag for each side of the bow. One repeated section has
 * an embroidered sprouting moon above a border of tiny running stitches.
 * The pattern is stored in the warp and weft of the fabric. Neither the
 * surface nor its shadow needs a camera-facing decal.
 */
function loom(){
  const w=192,h=192,thread=new Uint8Array(w*h*4)
  const deep=col(0x164357),wave=col(0x229189),foam=col(0xbdecbe)
  const coral=col(0xcd522d),sun=col(0xffb53e),milk=col(0xffe794)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=(i+.5)/w,v=(j+.5)/h,k=4*(i+j*w),x=abs(u-.5)*2
    const ink=deep.clone().lerp(wave,.65*smooth(.06,.83,v)+.19*cos(TAU*u+.7*v))
    const b=.697-.164*x*x
    const seed=x/.18+abs(v-.494)/.121
    const tip=abs(v-(.595-.277*sin(PI*(x-.069)*.727)))
    if(v>b)ink.lerp(deep,.87)
    if(abs(v-b)<.021)ink.copy(sun)
    if(abs(v-b+.067)<.01)ink.copy(wave)
    if(seed<1.15)ink.copy(sun)
    if(seed<.58)ink.copy(milk)
    if(tip<.049*sin(PI*(x-.157)/.698)&&x>.157&&x<.855)ink.copy(foam)
    if(abs(v-.361)+abs(x-.426)*.46<.04)ink.copy(milk)
    if(v>.827)ink.copy(coral)
    if(abs(v-.819)<.022||v>.951)ink.copy(sun)
    if(v>.866&&v<.91&&cos(12*PI*u)>.31)ink.copy(milk)
    const weave=.966+.041*cos(i*2.17)+.047*cos(j*2.31)+.013*sin(i*.86+j*1.33)
    const threadLight=weave+.12*sin(2.17*(i+j))*smooth(.39,.92,ink.r)
    thread[k]=255*clamp(ink.r*threadLight)
    thread[k+1]=255*clamp(ink.g*threadLight)
    thread[k+2]=255*clamp(ink.b*threadLight)
    thread[k+3]=255
  }
  const page=new T.DataTexture(thread,w,h)
  page.wrapS=T.RepeatWrapping
  page.magFilter=T.LinearFilter
  page.minFilter=T.LinearMipmapLinearFilter
  page.generateMipmaps=true
  page.needsUpdate=true
  return page
}

// Match the five straight intervals of the bent beam in cabin.roof.
function rafter(x:number){
  const f=(x/5.31+.5)*5,i=floor(f)
  return 2.419+.098*mix(sin(PI*i/5),sin(PI*(i+1)/5),f-i)
}

function fall(u:number,bow:boolean,s:number){
  const l=sin(PI*u),t=cos(TAU*(bow?5:3)*u+.05*s)
  const length=bow?.11+.164*l+.081*u+.015*s*l:.132+.148*l
  return length+.016*(1-t)
}

export function seedcloth(room:T.Group,gait?:Gait){
  const cloth=new Draw(),rail=new Draw()
  const lift:number[][]=[[],[]]
  for(const s of [-1,1])for(const bow of [true,false]){
    const repeat=bow?5:3,cols=16*repeat,rows=9
    const warp=(u:number,v:number)=>{
      const fold=.016*sin(u*TAU*repeat+.34*s+.79*v)+.008*cos(27*u+2*v)
      const x=s*(.08+u*1.795)
      const y=(bow?rafter(x)-.058:2.378)-v*fall(u,bow,s)
      const drape=smooth(0,.52,v)
      if(bow)return V(x,y,-1.915+(-.038+fold)*drape)
      return V((2.345+(-.004+fold*.81)*drape)*s,y,mix(-.743,.55,u))
    }
    if(!bow){
      // A curved dowel mortised into the two crossbeams.
      rail.stroke([[2.345*s,2.397,-.756],[2.345*s,2.383,-.122],[2.345*s,2.397,.558]],
        [.036,.026,.036],0x834130,9,12)
      for(const z of [-.652,.453]){
        rail.ring([2.345*s,2.392,z],V(0,0,1),.031,.009,0xf5aa4d,14,5)
      }
    }
    // All attachments are part of the stationary roof.
    for(const u of [0,1]){
      const anchor=warp(u,0)
      if(bow)anchor.z=-1.794
      else anchor.x=2.318*s
      rail.egg(anchor,[.034,.034,.025],(u,v)=>tint(0xef9940,.83+v*.73),14,7)
    }
    cloth.sheet(cols,rows, (u,v)=>{
      const p=warp(u,v)
      const weight=v*v*(.72+.28*sin(PI*u))
      // A pair of phase-shifted rest shapes gives the hem a travelling
      // lift. The first row is pinned, even at maximum steering lock.
      for(let k=0;k<2;k++){
        const a=5.11*u+k*PI*.5+1.77*s+(bow?0:1.21)
        const motion=weight*.009*sin(a)
        lift[k].push(bow?0:s*motion,-.005*cos(a)*weight,bow?motion:0)
      }
      return p
    },(u,v)=>{
      const shadow=.37+.59*smooth(.04,.43,v)+.14*v
      const light=.977+.17*cos(u*TAU*repeat+.52*v)+.071*sin(32*u+.77*v)
      return tint(0xffffff,shadow*light)
    },(u,v)=>[u*repeat,v])
  }
  // Lighting and shadows on moving cloth use the same per-vertex
  // material domain as the fibres, while the hem never enters the view ray.
  const mat=new T.MeshLambertMaterial({map:loom(),vertexColors:true,side:T.DoubleSide})
  mat.name='paint'
  const flag=cloth.build(room,mat,false)
  flag.name='Seedcloth'
  const g=flag.geometry
  g.morphTargetsRelative=true
  g.morphAttributes.position=lift.map(d=>new T.Float32BufferAttribute(d,3))
  flag.updateMorphTargets()
  const folds=flag.morphTargetInfluences!
  let force=0
  return {rail,update(t:number,dt:number){
    const pulse=.83*t+.24*sin(.67*t)
    const pilot=gait?.pilot
    const motor=pilot?.speed??0,rudder=pilot?.rudder??0
    force=mix(force,min(1,motor+.65*abs(rudder)),1-exp(-dt*3.88))
    const ease=.59+.36*force
    folds[0]=ease*sin(pulse+.33*force)
    folds[1]=ease*cos(pulse-.29*force)
  }}
}
