import type {Vector3} from 'three'
import type {Art} from './paint.ts'
import type {Action,World,Update} from './world.ts'
import type {islanders} from './islanders.ts'
import {homeStage} from './home-stage.ts'
import {balconyDoor,partitions,upperLevel,rearLoft,rearLoftX,rearLoftHalf,rearLoftWidth,
  rearLoftBack,rearLoftTop,rearLoftGround,rearLoftSteps} from './home-plan.ts'
import {rearEntry,resetRearEntry} from './harbor-entry.ts'
import {names} from './resident.ts'
import {acrossScreen,blocked,radius} from './room-floor.ts'
import {leavingPerson} from './passing-words.ts'
import {homeWalk} from './home-walk.ts'
import {homeLevel,homeResume,homeStep,stairFoot,rearLane,type HomeLevel} from './home-levels.ts'
import {clamp,mix} from './math.ts'
import {at,Draw,V} from './shape.ts'
import {deckLevel,doors} from './thresholds.ts'
import type {porches} from './porches.ts'
import type {Circle} from './lanes.ts'

type Crew=ReturnType<typeof islanders>
type Address={id:number,x:number,z:number,yaw:number,pitch:number,level?:HomeLevel}

// Each address is a frame in the island. Only fixtures, collision volumes
// and the journal use room coordinates. The camera always stays in metres.
export function dwellings(w:World,art:Art,crew:Crew,gates:ReturnType<typeof porches>,calm:()=>boolean,roadside:Circle[]=[],
  furnished:readonly ReturnType<typeof homeStage>[]=[]){
  let id=-1,rise=0,approach=1
  const ring=doors.map(()=>0)
  const shutters=doors.map((_,i)=>w.root.getObjectByName('haven-shutters-'+i))
  const eyeLocal=V()
  const cache=doors.map((door,i)=>{
    const stage=furnished[i]??homeStage(w,i,art)
    stage.root.name='haven-interior-'+i
    const [x,z]=door.global(0,0)
    stage.root.position.set(x,deckLevel,z)
    stage.root.rotation.y=door.angle
    w.root.add(stage.root)
    stage.root.updateMatrixWorld(true)
    crew.attach(i,stage.root)
    // Keep the outdoor crates, trees and planters solid across the band
    // where the swept entrance geometry takes over from street movement.
    for(const p of roadside){
      const [u,v]=door.local(p.x,p.z)
      if(Math.abs(u)<5+p.r&&Math.abs(v)<6+p.r)
        stage.blocks.push({x:u,z:v,r:p.r})
    }
    if(i){
      stage.blocks.push({x:1.119,z:4.08,r:.17})
      const peg=at(stage.root,[1.119,1.688,4.08])
      const post=new Draw()
      post.stroke([[0,0,.35],[0,0,.019],[0,-.04,-.01]],()=>.022,0x79422c,10,10)
      post.build(peg,'paint',true,true)
      const chime=at(peg),d=new Draw(),gold=0xedb55d
      d.ring([0,0,0],[0,0,1],.071,.019,gold,32,10)
      d.stroke([[0,-.066,0],[0,-.206,0]],()=>.012,0xa6592a,10,3)
      d.stroke([[0,-.184,0],[0,-.328,0]],t=>.013+.082*t*t,gold,20,12)
      d.ring([0,-.327,0],[0,1,0],.093,.013,0x924934,38,10)
      d.stroke([[0,-.315,0],[0,-.42,0]],t=>.012+.029*Math.sin(t*Math.PI),0x67d2cf,12,12)
      d.build(chime,'paint',true,true)
      const anchor=at(peg,[0,-.296,0])
      anchor.name='Ring for '+names[i]
      stage.actions.push({anchor,radius:.24,reach:2.36,
        enabled:()=>crew.available(i)&&!crew.owner(i)&&crew.state(i).task!=='visit'&&ring[i]<.15,
        use:()=>{
          if(crew.knock(i)){
            w.sound('chime',anchor.getWorldPosition(V()))
            ring[i]=1.35
          }
        }})
      const tick=stage.tick
      stage.tick=(t,d,eye)=>{
        ring[i]=Math.max(0,ring[i]-d)
        chime.rotation.z=calm()?0:.27*ring[i]*Math.sin(13*ring[i])
        tick(t,d,eye)
      }
    }
    for(const action of stage.actions)w.addAction(action)
    stage.root.visible=false
    return stage
  })
  function visit(i:number,height=0,z=0){
    if(id!==i||(rise>0)!==(height>0))crew.visit(i,height>0)
    id=i;rise=height
    // Both ends of the outside flight belong to the upper floor. Keep
    // its short pitch separate from the long stair down to the shop.
    approach=rearLoft(i)?clamp((z-rearLoftBack)/(rearLoftTop-rearLoftBack)):1
  }
  function locate(eye:Vector3){
    // The upper floor can extend beyond the footprint of its entrance.
    // Only the lower landing rejoins the street-level location test.
    if(rise>0)return
    visit(doors.findIndex(d=>{
      const [x,z]=d.local(eye.x,eye.z)
      return Math.abs(x)<3.6&&Math.abs(z)<=4.4
    }))
  }
  function canSee(from:Vector3,to:Vector3,a:Action){
    if(rise>0){
      if(rise<upperLevel||to.y<deckLevel+upperLevel)return false
      const d=doors[id],[x,z]=d.local(from.x,from.z),[u,v]=d.local(to.x,to.z)
      if((z< -4.4)!==(v< -4.4)){
        if(!rearLoft(id))return false
        const edge=rearLoftX-rearLoftHalf
        for(const plane of [-4.73,-4.4]){
          const a=x+(u-x)*clamp((plane-z)/(v-z))
          if(a<=edge||a>=edge+2*rearLoftHalf*rearEntry(id))return false
        }
      }
      if((z<4.4)===(v<4.4))return true
      return Math.abs(x+(u-x)*(4.4-z)/(v-z))<balconyDoor
    }
    for(let i=0;i<doors.length;i++){
      const d=doors[i]
      const [x,z]=d.local(from.x,from.z),[u,v]=d.local(to.x,to.z)
      const inside=Math.abs(x)<3.6&&Math.abs(z)<=4.4
      const there=Math.abs(u)<3.6&&Math.abs(v)<=4.4
      if(!inside&&!there)continue
      if(there&&to.y>=deckLevel+upperLevel)return false
      if(acrossScreen({x,z},{x:u,z:v},partitions[i]))return false
      if(inside===there||gates[i].anchor===a.anchor)continue
      const gap=.982*gates[i].panel.open
      if(!gap||Math.max(z,v)<4.4||z===v)return false
      // Check the whole depth of the reveal. A grazing ray may pass the
      // inner arch and still hit the return or a partly retracted leaf.
      for(const depth of [4.28,4.49,4.6]){
        const t=Math.min(1,Math.max(0,(depth-z)/(v-z)))
        if(Math.abs(x+(u-x)*t)>=(depth===4.49?gap:.982))return false
      }
    }
    return true
  }
  const extras:Circle[]=[]
  function move(x:number,z:number,dx:number,dz:number,slip?:object){
    for(let i=0;i<doors.length;i++){
      const d=doors[i],[u,v]=d.local(x,z)
      if(rise>0?id!==i:Math.abs(u)>4.44||v>5.21||v+Math.abs(dx)+Math.abs(dz)<rearLoftBack)continue
      const [tx,tz]=d.local(x+dx,z+dz)
      // Enter only through the foot of the stair. The outside of each
      // railing remains part of the street, including the bank below.
      const entering=!rise&&rearLoft(i)&&v<=rearLoftBack&&tz>rearLoftBack&&
        Math.min(Math.abs(u-rearLoftX),Math.abs(tx-rearLoftX))<=rearLane
      if(!rise&&!entering&&v< -5.28)continue
      extras.length=0
      if(!entering&&rise<upperLevel*.5)for(const p of crew.positions()){
        if(p===slip||Math.abs(p.x-x)>1.6||Math.abs(p.z-z)>1.6||leavingPerson(p,radius,x,z,dx,dz))continue
        const [a,b]=d.local(p.x,p.z)
        extras.push({x:a,z:b,r:p.r})
      }
      // A glancing step can slide along the inside of a post. Only
      // clip the part over the wood, never the start out in the lane.
      const startX=entering?clamp(tx,rearLoftX-rearLane,rearLoftX+rearLane):u
      const startZ=entering?rearLoftBack:v
      const next=homeStep(i,startX,startZ,tx-startX,tz-startZ,entering?upperLevel:rise,
        gates[i].panel.open,cache[i],extras,rearEntry(i))
      if(next.rise>0&&next.z<=rearLoftBack)visit(-1)
      else if(next.rise>0||rise>0)visit(i,next.rise,next.z)
      return d.global(next.x,next.z)
    }
  }
  const tick:Update=(t,dt,eye)=>{
    for(let i=0;i<cache.length;i++){
      const stage=cache[i],gate=gates[i]
      gate.tick(t,dt,eye)
      const [x,z]=doors[i].local(eye.x,eye.z)
      // Street views through the upper sashes use the low-cost lining. Swap
      // it in the same tick as the furnished room, without a distance cut.
      stage.root.visible=id===i||gate.panel.open>0||rearEntry(i)>0
      const shade=shutters[i]
      if(shade)shade.visible=!stage.root.visible
      if(stage.root.visible||ring[i]>0)stage.tick(t,dt,eyeLocal.set(x,eye.y-deckLevel,z))
    }
  }
  function record(eye:Vector3,yaw:number,pitch:number){
    let place:Address|undefined
    if(id>=0){
      const [x,z]=doors[id].local(eye.x,eye.z)
      place={id,x,z,yaw:yaw-doors[id].angle,pitch}
      if(rise>0)place.level=homeLevel(rise)
    }
    return {place,fixtures:cache.map(s=>s.record()),open:gates.map(g=>g.panel.latched)}
  }
  // A walker on the street side of the sill can still overlap a guest
  // standing inside. Compare in the same local frame as ordinary steps.
  function occupants(i:number){
    return crew.positions().map(person=>{
      const [x,z]=doors[i].local(person.x,person.z)
      return {x,z,r:person.r}
    })
  }
  function restore(data?:unknown,canEnter=true){
    visit(-1)
    const d=data as {place?:Address,fixtures?:number[],open?:boolean[]}|undefined
    for(let i=0;i<doors.length;i++){
      cache[i].restore(d?.fixtures?.[i]??0)
      gates[i].restore(d?.open?.[i]===true,i>0&&crew.state(i).crossing)
      if(rearLoft(i))resetRearEntry(i,false)
      ring[i]=0
    }
    const p=d?.place
    if(!canEnter||!p||!Number.isInteger(p.id)||!doors[p.id]||
      ![p.x,p.z,p.yaw,p.pitch].every(Number.isFinite)||Math.abs(p.pitch)>1.53)return
    const door=doors[p.id]
    if(p.level===undefined&&p.z>4.17&&p.z<=4.4&&Math.abs(p.x)<.73)gates[p.id].restore(gates[p.id].panel.latched,true)
    const landing=homeResume(p.id,p.x,p.z,p.level,gates[p.id].panel.open,cache[p.id],occupants(p.id))
    if(!landing)return
    const [x,z]=door.global(landing.x,landing.z)
    if(rearLoft(p.id)&&landing.rise===upperLevel&&Math.abs(landing.z+4.55)<1.12)
      resetRearEntry(p.id,true)
    visit(p.id,landing.rise,landing.z)
    return {x,z,yaw:p.yaw+door.angle,pitch:p.pitch}
  }
  function resumeStreet(eye:Vector3){
    // A pre-expansion outdoor save can now lie under a house. Offer
    // the same street landing as a fallback only for those positions.
    for(const [i,d] of doors.entries()){
      const [x,z]=d.local(eye.x,eye.z)
      // An outside save from before the high doors could lie in the
      // bank beneath a plank. New deck saves restore by floor above.
      if(rearLoft(i)&&z>rearLoftBack&&z<=-4.73&&Math.abs(x-rearLoftX)<rearLoftWidth/2+.14){
        const [u,v]=d.global(rearLoftX,rearLoftBack-.57)
        return {...d,x:u,z:v,yaw:d.angle+Math.PI}
      }
      if(Math.abs(x)>=3.95||z<=-4.73||z>4.87)continue
      if(z>=4.4&&Math.abs(x)<.73){
        if(z<4.81)gates[i].restore(gates[i].panel.latched,true)
        const people=occupants(i)
        if(!blocked(x,z,people))return
        // Keep an outside save on the street side, even when a taller
        // resident now occupies the spot where the guest was standing.
        const solids=cache[i].blocks.concat(people)
        const [u,v]=homeWalk(x,z,0,0,gates[i].panel.open,solids,undefined,partitions[i])
        if(v<4.4||blocked(u,v,solids))return d
        const [px,pz]=d.global(u,v)
        return {...d,x:px,z:pz}
      }
      if(z<4.6)return d
    }
  }
  return {interiors:cache.map(s=>s.root),locate,canSee,tick,move,record,restore,resumeStreet,exit:()=>visit(-1),
    get support(){
      if(approach<1)return mix(rearLoftGround,deckLevel+upperLevel,Math.round(approach*rearLoftSteps)/rearLoftSteps)
      return rise>0?deckLevel+stairFoot(id,rise):undefined
    },
    get stairEye(){
      if(approach<1)return mix(rearLoftGround,deckLevel+upperLevel,approach)
      return rise>0?deckLevel+rise:undefined
    },
    get current(){return cache[id]},get id(){return id},openness:(i:number)=>gates[i].panel.open}
}
