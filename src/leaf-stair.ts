import {Mesh,type Vector3,type Group} from 'three'
import {V,at,Draw,col,material,lance} from './shape.ts'
import {line,up,arc} from './settlement-craft.ts'
import {TAU,smooth} from './math.ts'
import type {World,Update} from './world.ts'
import {crownleaf,leafWalk,porchHeight} from './leaf-stair-path.ts'
import {livingStair,growTime} from './leaf-stair-blades.ts'
import {daisies,orchardTree,ray} from './leaf-stair-tree.ts'
import {basket,treehouse} from './leaf-stair-porch.ts'

const {sin,cos,PI,min}=Math
const seed=V(.72,.88,-2.22)
const centre=V(crownleaf.x,crownleaf.y,crownleaf.z)
const honey=0xffc339,straw=0xffefaf,fern=0x76ad3a

function fiddleheads(parent:Group){
  const d=new Draw(),gold=new Draw()
  const side=ray(.32+PI/2,1,0),front=ray(.32,1,0)
  for(const s of [-1,1]){
    const high=s>0?1.627:2.02
    const p=(x:number,h:number)=>seed.clone().addScaledVector(side,s*x).addScaledVector(front,-.099).setY(h)
    const scroll=(t:number)=>{
      const a=t*PI*2.15,r=.323-.25*t
      return p(.553+r*cos(a),high+r*sin(a))
    }
    const start=[p(.155,.041),p(.412,.426),p(.806,high-.658),scroll(0)]
    const path=[...start,...arc(13,scroll).slice(1)]
    d.stroke(path,t=>.099-.058*t,(u,v)=>col(fern).lerp(col(honey),v*.87+.12*cos(u*19)),7,23)
    line(gold,path.map((q,i)=>q.clone().addScaledVector(front,.101-.056*i/16)),.015,honey)
    for(let i=0;i<3;i++){
      const q=p(.468+i*.137,.493+.245*i)
      const tip=q.clone().addScaledVector(side,s*.456).add(V(0,.36,0))
      lance(d,q,tip,.164,V(0,.154,0),front,0x418137,0xdac936,5)
    }
    daisies(d,p(.36,.517).addScaledVector(front,.18),.161,.32)
  }
  for(let i=0;i<11;i++){
    const a=TAU*i/11,p=seed.clone().add(V(0,-.553,0))
    lance(d,p,p.clone().add(ray(a,.524,.394+.208*sin(i*4.52))),.171,ray(a,.139,-.076),up,0x257241,0xc3cf3d,5)
  }
  // Fine capillaries follow a luminous seed coat.
  const kernel=at(parent,seed)
  const jewel=new Draw()
  jewel.egg([0,0,0],[.216,.339,.216],(u,v)=>col(0xe96736).lerp(col(straw),.71*v+.25*sin(PI*v)),12,9,
    undefined,(q,u,v)=>q.multiplyScalar(1.13-.33*v+.072*cos(TAU*u*6)))
  for(let i=0;i<6;i++){
    const a=TAU*i/6
    line(jewel,arc(9,t=>ray(a+.54*t,.223*sin(PI*t),-.338*cos(PI*t))),.015,honey)
  }
  jewel.build(kernel,'sun',false,false).name='Crownleaf · sleeping seed'
  d.build(parent,'paint',false,true).name='Crownleaf · fiddleheads'
  gold.build(parent,'sun',false,false).name='Crownleaf · curl'
  return kernel
}

function wingedSeeds(parent:Group){
  const d=new Draw()
  d.egg([0,0,0],[.079,.121,.071],0xea792c,7,5)
  for(const s of [-1,1]){
    lance(d,[0,.046,0],[.326*s,.227,.042],.106,V(0,.081,0),up,0xf8b638,straw,4)
    line(d,[[0,.046,0],[.138*s,.203,0],[.326*s,.227,.042]],.011,straw)
  }
  const geo=d.geometry(),finish=material('sun')
  const seeds=Array.from({length:7},()=>new Mesh(geo,finish))
  parent.add(...seeds)
  const duration=6.3
  let time=duration
  for(const m of seeds){m.visible=false;m.name='Crownleaf · winged seed'}
  function tick(dt:number,still:boolean){
    if(time===duration)return
    time=min(duration,time+dt)
    for(let i=0;i<seeds.length;i++){
      const m=seeds[i],u=still?.372:(time-.18*i)/5.1
      m.visible=time<duration&&u>0&&u<1
      if(!m.visible)continue
      const x=i-3
      m.position.copy(basket)
      m.position.x+=u*(4.1+x*2.93)+.28*sin(7*u+i)
      m.position.z-=u*(11.5+1.1*cos(i))
      m.position.y+=.92*sin(u*PI)+.49*sin(i*4.1+u*7)*smooth(0,.19,u)+4.3*u*u
      m.rotation.set(.18*sin(12*u+i),i+u*TAU*3,.312*sin(i+u*17))
      m.scale.setScalar((1+.33*u)*smooth(0,.09,u)*(1-smooth(.77,1,u)))
    }
  }
  return {tick,launch(){time=0},ready:()=>time===duration,reset(){time=0;tick(duration,false)}}
}

// The living stair and its airborne reward are local to this landmark.
// A save during germination restores the full path before player placement.
export function leafStair(w:World,reduced:()=>boolean,tell:(s:string)=>void){
  const root=at(w.root,centre),details=at(root)
  root.name='Crownleaf'
  orchardTree(root,details)
  treehouse(root,details)
  const kernel=fiddleheads(root)
  const {grow,show}=livingStair(root)
  const flight=wingedSeeds(root)
  let awake=false,elapsed=0,focus=false
  function restore(grown:boolean){
    awake=grown===true
    elapsed=awake?growTime:0
    leafWalk.count=grow(elapsed)
    show(true)
    kernel.scale.setScalar(awake?.44:1)
    kernel.position.y=seed.y-(awake?.228:0)
    flight.reset()
  }
  restore(false)
  const dir=V(),rayTo=V()
  function action(label:string,p:Vector3,enabled:()=>boolean,use:()=>void,highlight?:(on:boolean)=>void){
    const anchor=at(root,p),target=p.clone().add(centre),radius=.41,reach=2.79
    anchor.name=label
    w.addAction({anchor,label,reach,radius,enabled,focus:highlight,use(){
      if(!enabled())return
      const d=rayTo.subVectors(target,w.camera.position).length()
      const along=rayTo.dot(w.camera.getWorldDirection(dir))
      if(d>reach||along<0||d*d-along*along>(radius+.36*d)**2)return
      use()
      w.sound('flutter',target)
    }})
    return target
  }
  const sprout=action('Wake the crownleaf',seed,()=>!awake,()=>{
    awake=true
    tell('The leaves are opening into steps. Follow the golden rims around the trunk to the little house above.')
    w.sound('seed',seed.clone().add(centre))
    if(reduced())restore(true)
  },on=>{focus=on})
  const seeds=action('Scatter the winged seeds',basket,()=>leafWalk.count===crownleaf.steps&&flight.ready(),()=>{
    flight.launch()
    tell('Watch the seeds drift towards the valley. A single gust can plant a whole new orchard.')
  })
  const tick:Update=(time,dt,eye)=>{
    const dist=centre.distanceToSquared(eye)
    root.visible=dist<151**2
    details.visible=dist<39**2
    const still=reduced()
    if(awake&&elapsed<growTime){
      elapsed=still?growTime:min(growTime,elapsed+dt)
      const n=grow(elapsed)
      if(n>leafWalk.count&&dist<15**2){
        if(n===crownleaf.steps)w.sound('chime',basket.clone().add(centre))
        else if(n%7===2)w.sound('seed',seed.clone().add(centre))
      }
      leafWalk.count=n
    }
    show(dist<47**2)
    const scale=awake?1-.56*smooth(0,.88,elapsed):1+(focus?.135:0)+(still?0:.059*sin(time*2.1))
    kernel.scale.setScalar(scale)
    kernel.position.y=seed.y-(awake?.228*smooth(0,.88,elapsed):0)
    flight.tick(dt,still)
  }
  // Guide visitors to the first step before pointing to the basket on the upper landing.
  function guide(){
    const {x,z}=w.camera.position
    if(!awake)return {point:sprout,note:'Wake the great leaves in the orchard. Their upper branches look back across Luma.'}
    if((leafWalk.floor(x,z)??0)<crownleaf.y+porchHeight-.45)
      return {point:sprout,note:'Follow the golden leaf rims to the lookout above Luma.'}
    return {point:seeds,note:flight.ready()?'Scatter the winged seeds from the basket on the railing.':'Watch the seeds drift towards Luma.'}
  }
  return {tick,save:()=>awake,restore,guide}
}
