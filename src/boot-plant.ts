import type {Group} from 'three'
import type {Fit,footSample} from './people.ts'
import {clamp,mix,smooth} from './math.ts'

type Step=ReturnType<typeof footSample>
const {sin,cos,abs,hypot}=Math
const wrap=(a:number)=>Math.atan2(sin(a),cos(a))
const anchor=()=>({x:0,z:0,yaw:0,pitch:0,air:0,dx:0,dz:0,turn:0,flight:0})
const contact=.0025 // World metres. Stored air is in unscaled rig space.

function sameFrame(previous:Group['parent']|undefined,current:Group['parent']){
  if(previous===current)return true
  if(!previous||!current)return false
  // A porch changes floor samplers two metres before the door, but
  // still uses street coordinates. Translated rooms need fresh anchors.
  previous.updateWorldMatrix(true,false)
  current.updateWorldMatrix(true,false)
  return previous.matrixWorld.equals(current.matrixWorld)
}

// Store the unrolled tread in the parent's coordinates. A porch, an
// interior and the island all have different frames. The leg solver
// still owns ankle roll, pelvis height, knee bend and fitted lengths.
export function bootPlant(body:Group,fit:Fit){
  const feet=[anchor(),anchor()]
  const k=fit.scale
  let frame:Group['parent']|undefined,stride=0,bearing=0,x=0,z=0,pace=0,lead=0
  let moving=-1,progress=0,duration=0,lift=0
  let settled=false,offset=0,pivoting=-1,paused=false,restart=false
  const from=anchor()
  let leaving=-1,liftoff=0
  const reset=()=>{frame=undefined;moving=leaving=-1;settled=paused=restart=false;offset=0}

  return {reset,
    resume(distance:number,speed:number){
      // A stopped walker can have frozen a tick before heel strike.
      // Once both shoes are down, restart with the supporting leg
      // underneath the hips and enough swing left for the next step.
      // Shift only the phase origin, keeping the same lead foot, route
      // distance, cadence and measured travel, lift and roll curves.
      const delta=distance+offset-stride
      if(delta<-.0001||delta>=.42)reset()
      restart=settled&&speed>.011||paused&&pace<.11&&delta>=.0001
      if(restart){
        const cycle=fit.cycle
        // On the first step into a turn, lift the inside foot and
        // pivot over the outside leg at the centre of its support.
        const turn=wrap(body.rotation.y-bearing)
        let next=stride===0&&abs(turn)>.01?
          (turn<0?.774:.274)*cycle:(.258+.5*Math.floor(2*stride/cycle))*cycle
        // A stationary pivot can still have a boot in the air. Continue
        // that boot's swing. With a trailing support shorten the first
        // step so the rear leg can release before it pulls the hips down.
        if(!settled&&moving>=0){
          const shoe=feet[1-moving],yaw=body.rotation.y
          const dz=(sin(yaw)*(shoe.x-x)+cos(yaw)*(shoe.z-z))/body.scale.y
          const phase=clamp(.274-dz/cycle,.208,.295)
          next=(Math.floor(stride/cycle)+(moving?0:.5)+phase)*cycle
        }
        offset+=next-stride
        stride=next
      }
      return distance+offset
    },
    apply(left:Step,right:Step,dt:number,distance:number,speed:number){
      const root=body.position,yaw=body.rotation.y,h=body.scale.y
      const c=cos(yaw),s=sin(yaw)
      const valid=sameFrame(frame,body.parent)&&dt<=.16&&distance>=stride&&distance-stride<.42&&
        hypot(root.x-x,root.z-z)<.36&&abs(wrap(yaw-bearing))<.84
      // A menu redraw has no new route tangent. Reuse the solved treads
      // without advancing a stopping step or re-aiming a swing at atan2(0,0).
      if(valid&&dt===0&&distance===stride&&speed===pace&&yaw===bearing&&root.x===x&&root.z===z){
        for(let i=0;i<2;i++){
          const a=feet[i],b=i?right:left
          const u=(a.x-x)/h,v=(a.z-z)/h
          b.x=c*u-s*v
          b.z=s*u+c*v
          b.yaw=a.yaw-yaw
          b.pitch=a.pitch
          const pivot=k*(a.pitch>0?.161:-.072)
          b.roll=pivot*(1-cos(a.pitch))+.087*k*sin(a.pitch)
          b.lift=.087*k*cos(a.pitch)+pivot*sin(a.pitch)+a.air
        }
        return false
      }
      const still=valid&&abs(distance-stride)<.0001&&(speed<=.011||speed<pace||moving>=0)
      // Aim the arriving shoe along the tangent at mid-stance. On a
      // curve the outside leg travels farther and the inside leg less.
      // Estimate curvature in radians per metre, not per rendered pose.
      const reach=.274*fit.cycle
      // A sharp turn can interrupt the settling step a few ticks before
      // heel strike. Shorten just that swing to land under the new heading.
      if(!valid||still)pivoting=leaving=-1
      else if(moving>=0&&abs(wrap(yaw-bearing))>dt*1.5)pivoting=moving
      const turn=valid&&distance-stride>.001&&speed>(pivoting>=0?.12:.36)?
        clamp(reach*wrap(yaw-bearing)/(distance-stride),-.51,.51):0
      lead=valid&&!still?mix(lead,turn,1-Math.exp(-dt*16)):0
      if(!still)moving=-1
      let dirty=false
      if(still&&moving<0){
        // At a stop, land the airborne shoe first. During a pivot, move
        // the shoe furthest from its resting position first. Both paths
        // keep the opposite leg planted until a new support is ready.
        let best=.017
        for(let i=0;i<2;i++){
          const a=feet[i],b=i?right:left
          const u=root.x+h*(c*b.restX+s*b.restZ),v=root.z+h*(c*b.restZ-s*b.restX)
          const reach=hypot(a.x-u,a.z-v)
          const score=reach+.1*abs(wrap(a.yaw-yaw-(i?1:-1)*.126))+a.air*8
          if(score>best){
            best=score;moving=i;progress=0
            duration=.147+.123*smooth(.013,.275,reach)
            lift=k*(.012+.029*smooth(.026,.229,reach))
            Object.assign(from,a)
          }
        }
      }
      if(moving>=0&&dt>0){
        // Predict where the stationary heel will be relative to the
        // hips at touchdown. Exchange support a little sooner if the
        // turn would twist that leg well across the centre line.
        const support=feet[1-moving]
        const u=(support.x-root.x)/h,v=(support.z-root.z)/h
        const direction=moving?-1:1
        const landing=yaw+clamp(wrap(yaw-bearing)*duration*(1-progress)/dt,-1.2,1.2)
        const end=direction*(cos(landing)*u-sin(landing)*v)
        const spin=smooth(.016*k,-.085*k,end)
        progress=clamp(progress+dt/mix(duration,Math.min(.244,duration),spin))
      }
      let free=-1
      for(let i=0;i<2;i++){
        const a=feet[i],b=i?right:left,sign=i?1:-1
        const phase=distance/fit.cycle+i*.5
        const flight=clamp((phase-Math.floor(phase)-.548)/.452)
        const pivot=i===pivoting
        const landed=(pivot||abs(lead)>.01)&&a.flight>.90&&a.air*h<contact
        if(still){
          const swing=i===moving
          // As soon as the descending sole touches, keep its world
          // footprint. Chasing the turning rest pose after contact
          // drags the tread further at higher animation frequencies.
          const airborne=swing&&(progress<.6||a.air*h>contact)
          const start=airborne?from:a
          if(swing&&!airborne)progress=1
          if(airborne)free=i
          const u=(start.x-root.x)/h,v=(start.z-root.z)/h
          const t=airborne?smooth(0,1,progress):0
          b.x=mix(c*u-s*v,b.restX,t)
          b.z=mix(s*u+c*v,b.restZ,t)
          const turn=sign*.126
          b.yaw=turn+wrap(start.yaw-yaw-turn)*(1-t)
          b.pitch=start.pitch*(airborne?1-t:Math.exp(-23*dt))
          const pivot=k*(b.pitch>0?.161:-.072)
          b.roll=pivot*(1-cos(b.pitch))+.087*k*sin(b.pitch)
          const air=airborne?start.air*(1-t)+lift*sin(Math.PI*progress)**1.5:0
          b.lift=.087*k*cos(b.pitch)+pivot*sin(b.pitch)+air
          dirty||=swing||abs(b.pitch)>.00001
          a.dx=a.dz=a.turn=0
        }else if(valid&&(landed||flight===0&&a.flight===0)){
          const u=(a.x-root.x)/h,v=(a.z-root.z)/h
          const dx=c*u-s*v-b.x,dz=s*u+c*v-b.z
          // Release excessive twist on a hairpin rather than crossing
          // the knees. Swing absorbs the correction before the next heel.
          const scale=Math.min(1,.14*k/Math.max(.00001,hypot(dx,dz)))
          a.dx=dx*scale;a.dz=dz*scale
          a.turn=clamp(wrap(a.yaw-yaw-b.yaw),-.57,.57)
          b.x+=a.dx;b.z+=a.dz;b.yaw+=a.turn
        }else if(valid){
          if(flight)free=i
          const u=flight||1
          const retain=smooth(.89,0,u)
          if(abs(lead)>.00001){
            const travel=reach/lead-b.x,advance=smooth(.19,.94,u)
            b.x+=advance*(1-cos(lead))*travel
            b.z+=advance*(sin(lead)*travel-reach)
            b.yaw+=advance*lead
            if(pivot)b.z*=1-.3*advance*smooth(0,.38,abs(lead))
          }
          b.x+=a.dx*retain;b.z+=a.dz*retain;b.yaw+=a.turn*retain
          if(!flight)a.dx=a.dz=a.turn=0
        }else a.dx=a.dz=a.turn=0
        // A restart aligns the supporting foot with mid-stance. Its partner
        // is still on the ground, even though that phase normally samples
        // the top of a swing. Lift from the settled footprint, aim at the
        // next heel strike and meet the authored roll before touchdown.
        if(valid&&!still&&restart&&flight){
          leaving=i
          liftoff=flight
          Object.assign(from,a)
        }
        if(leaving===i){
          if(flight<liftoff||flight>=1)leaving=-1
          else{
            const t=(flight-liftoff)/(1-liftoff),heel=smooth(.32,.84,t)
            const arc=sin(Math.PI*t)
            const u=(from.x-root.x)/h,v=(from.z-root.z)/h
            const reachZ=reach+.452*(1-flight)*fit.cycle
            // The route can have a new tangent while the torso is still
            // completing a pivot. Aim this step at the travelling line,
            // then let the next one use the usual curvature estimate.
            const aim=clamp(wrap(Math.atan2(root.x-x,root.z-z)-yaw),-.42,.42)
            const lateral=sign*fit.leg*.88
            const push=smooth(.06,.927,t)
            b.x=mix(c*u-s*v,lateral+.55*reachZ*sin(aim)*smooth(.22,.907,t),push)
            b.z=mix(s*u+c*v,reachZ,push)
            const target=aim+sign*.041
            b.yaw=target+wrap(from.yaw-yaw-target)*(1-push)
            const air=Math.max(0,b.lift-k*(.087*cos(b.pitch)+(b.pitch>0?.161:-.072)*sin(b.pitch)))
            b.pitch=mix(from.pitch+.051*arc*arc,b.pitch,heel)
            const pivot=k*(b.pitch>0?.161:-.072)
            b.roll=pivot*(1-cos(b.pitch))+.087*k*sin(b.pitch)
            b.lift=.087*k*cos(b.pitch)+pivot*sin(b.pitch)+mix(from.air*(1-push)+.042*k*arc**1.48,air,heel)
          }
        }
        if(pivot&&!flight)pivoting=-1
        if(pivot&&flight>.80&&!landed&&leaving!==i){
          // Blend out of the interrupted footfall without teleporting
          // the ankle. The captured lift and roll remain intact.
          const u=(a.x-root.x)/h,v=(a.z-root.z)/h
          const dx=b.x-(c*u-s*v),dz=b.z-(s*u+c*v)
          const keep=1-Math.min(1,3.4*dt/Math.max(.001,hypot(dx,dz)))
          b.x-=dx*keep;b.z-=dz*keep
        }
        // The planted outside boot travels farther when the actor turns
        // over it. Roll through its toe earlier instead of pulling the
        // pelvis down to meet a flat sole that is already far behind.
        if(valid&&!still&&b.z<-.18*k&&b.pitch>=0){
          const turn=smooth(.016,.14,-a.dz/k)
          const extra=.31*turn*smooth(.18,.365,-b.z/k)
          const pivot=.161*k,heel=.087*k
          const height=(a:number)=>heel*cos(a)+pivot*sin(a)
          b.lift+=height(b.pitch+extra)-height(b.pitch)
          b.pitch+=extra
          b.roll=pivot*(1-cos(b.pitch))+heel*sin(b.pitch)
        }
        a.flight=still?0:flight
        const width=-.045+.084*smooth(0,.55,a.flight)
        b.x=sign*Math.max(width*k,sign*b.x)
      }
      // Make space with the unloaded leg, keeping the planted heel
      // fixed. Angled shoes need more lateral clearance at mid-swing.
      if(free>=0){
        const b=free?right:left,f=feet[free].flight
        const gap=right.x-left.x
        const width=still?.12-.055*smooth(.09*k,.24*k,abs(right.z-left.z)):
          .12+.08*smooth(.18,.78,abs(left.yaw)+abs(right.yaw))
        const swing=free===leaving?(f-liftoff)/(1-liftoff):f
        const weight=still?1:smooth(.045,.42,swing)*smooth(.955,.58,swing)
        b.x+=(free?1:-1)*Math.max(0,k*width-gap)*weight
      }
      for(let i=0;i<2;i++){
        const a=feet[i],b=i?right:left
        a.x=root.x+h*(c*b.x+s*b.z)
        a.z=root.z+h*(c*b.z-s*b.x)
        a.yaw=yaw+b.yaw;a.pitch=b.pitch
        a.air=Math.max(0,b.lift-k*(.087*cos(b.pitch)+(b.pitch>0?.161:-.072)*sin(b.pitch)))
      }
      if(progress===1)moving=-1
      paused=still
      settled=still&&!dirty&&speed<=.011
      frame=body.parent;stride=distance;bearing=yaw;x=root.x;z=root.z;pace=speed
      return dirty
    }
  }
}
