import * as T from 'three'
import {ground,home,HOME} from './map.ts'
import {landSurface} from './land.ts'
import {clamp,smooth,mix} from './math.ts'
import {treadAt,treadRun} from './walk.ts'
import type {footSample,Joint,person,PersonPose} from './people.ts'
import {stepTransfer} from './step-transfer.ts'
import {motionBeats} from './motion-beats.ts'
import type {Look} from './recipe.ts'
import type {World} from './world.ts'
import {penumbra} from './shade.ts'

type Height=(x:number,z:number)=>number
type Figure=ReturnType<typeof person>
const {sin,cos,min,max}=Math
const up=new T.Vector3(0,1,0)

// Keep the short, diffuse loss of skylight separate from the sun's long
// shadow. Sample that same shadow atlas so the two never stack at full
// strength. A boot receives no cast from its own contact patch.
function contactMaterial(){
  const m=new T.ShadowMaterial({depthWrite:false,blending:T.MultiplyBlending,premultipliedAlpha:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,fog:false})
  m.customProgramCacheKey=()=>'boot contact'
  m.onBeforeCompile=program=>{
    program.vertexShader='attribute vec3 sole; varying vec4 tread;\n'+program.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntread.xyz=sole;')
      .replace('#include <project_vertex>','#include <project_vertex>\ntread.w=1.-smoothstep(10.,14.5,length(mvPosition.xyz));')
    program.fragmentShader='varying vec4 tread;\n'+program.fragmentShader
      .replace('#include <shadowmask_pars_fragment>','')
      .replace('#include <shadowmap_pars_fragment>',penumbra)
      .replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );',`
        // A rounded heel, a narrower waist and a broader ball. Height
        // is interpolated independently along the sole as the foot rolls.
        float width=.049+.009*smoothstep(.01,.078,tread.y);
        vec2 d=vec2(abs(tread.x),tread.y-clamp(tread.y,-.032,.121));
        float edge=max(0.,length(d)-width*.78);
        float air=max(0.,tread.z);
        float contact=.39*exp(-1480.*edge*edge)+.184*exp(-345.*edge*edge);
        float occlusion=contact*exp(-27.*air)*(1.-smoothstep(.077,.148,air));
        occlusion*=tread.w*mix(.71,1.,islandShadow());
        gl_FragColor=vec4(1.-occlusion*vec3(.94,1.,.97),1.);
      `)
  }
  return m
}

// Both boots share one draw. A small grid conforms to the actual ground
// triangles, which can meet at a different slope under heel and toe.
const nx=8,nz=12,count=(nx+1)*(nz+1)
function patches(body:T.Group){
  const g=new T.BufferGeometry(),indices:number[]=[]
  const positions=new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
  const sole=new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
  const normal=new T.BufferAttribute(new Float32Array(count*6),3)
  for(let i=0;i<2;i++)for(let z=0;z<=nz;z++)for(let x=0;x<=nx;x++){
    const a=i*count+x+z*(nx+1),b=a+nx+1
    normal.setXYZ(a,0,1,0)
    sole.setXYZ(a,.304*(x/nx-.5),-.184+.456*z/nz,0)
    if(z<nz&&x<nx)indices.push(a,b,a+1,b,b+1,a+1)
  }
  g.setIndex(indices)
  g.setAttribute('position',positions)
  g.setAttribute('normal',normal)
  g.setAttribute('sole',sole)
  g.boundingSphere=new T.Sphere(new T.Vector3(),1.15)
  const mesh=new T.Mesh(g,contactMaterial())
  mesh.name='Sole contact'
  mesh.receiveShadow=true
  body.add(mesh)
  return {mesh,positions,sole}
}

// Retain only the rigid, low tread of the fitted geometry. The ankle
// and the characteristic roll axes are common to all four field cuts.
function tread(figure:Figure,sign:number){
  const mesh=figure.mesh,foot=mesh.skeleton.getBoneByName('Boot '+sign) as Joint
  const {position:p,skinIndex:j,skinWeight:w}=mesh.geometry.attributes
  const points:number[]=[],guards:number[]=[]
  for(let i=0;i<p.count;i++){
    if(p.getY(i)>.052*figure.fit.scale||j.getX(i)!==foot.slot||w.getX(i)<.9999)continue
    const row=p.getY(i)<.00015*figure.fit.scale?points:guards
    if(row===guards&&p.getY(i)>=.005*figure.fit.scale&&p.getZ(i)<.14*figure.fit.scale)continue
    row.push(p.getX(i)-foot.rest.x,p.getY(i)-foot.rest.y,p.getZ(i)-foot.rest.z)
  }
  return {foot,points,guards,sign,tilt:new T.Quaternion(),offset:0,step:undefined as ReturnType<typeof footSample>|undefined}
}

function stepOnTread(step:ReturnType<typeof footSample>,k:number,dz:number,scale:number){
  step.z*=scale
  // Place the forefoot first on the way up. On the way down the
  // toes overhang the lip, so keep the heel on until push-off.
  if(step.pitch*dz>0){
    const pivot=step.pitch>0?.161:-.072
    step.lift+=k*(.087*(1-cos(step.pitch))-pivot*sin(step.pitch))
    step.pitch=step.roll=0
  }
}

export function bootContact(w:World,body:T.Group,figure:Figure,_id:number,look:Look){
  const field=look.outfit>=6&&look.outfit<=9
  const feet=field?[tread(figure,-1),tread(figure,1)]:[]
  const shadow=field?patches(body):undefined
  const land=w.root.getObjectByName('Cape and shallows')?landSurface(w).height:ground
  const q=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ')
  const n=new T.Vector3(),v=new T.Vector3()
  const k=figure.fit.scale
  const plant=stepTransfer(body,figure.fit)
  const last=new T.Vector3()
  let bearing=NaN,surface:Height|undefined,travel=NaN

  return (time:number,dt:number,pose:PersonPose,height:Height)=>{
    const h=body.scale.y,c=cos(body.rotation.y)*h,s=sin(body.rotation.y)*h
    const centre=body.position,terrain=height===ground,floor=terrain?land:height
    const sample=(x:number,z:number)=>
      (floor(centre.x+x*c+z*s,centre.z-x*s+z*c)-centre.y)/h
    if(!shadow){
      pose.ground=(x,z)=>clamp(sample(x,z),-.161,.163)
      return figure.tick(time,dt,pose)
    }
    const aboard=!terrain&&body.parent===w.root&&centre.y>0
    const stair=aboard?home.local(centre.x,centre.z)[1]:0
    const steps=stair>HOME.deck-.6
    const dx=steps?sin(HOME.angle-body.rotation.y)*h:0
    const dz=steps?cos(HOME.angle-body.rotation.y)*h:0
    // The jump supplies an airborne reference plane for the skeleton.
    // Never project a dark patch onto that invisible plane.
    const jump=steps&&(stair>HOME.end||Math.abs(centre.y-(stair>HOME.deck?treadAt(stair):HOME.y))>.003)
    // Ease into a repeating four-tread cycle during the jump. Keep the
    // phase adjustment local to this pose so route and ship timing agree.
    if(aboard&&stair>HOME.deck-1.4){
      const cycle=figure.fit.cycle,down=cos(HOME.angle-body.rotation.y)>0
      const travel=down?stair-HOME.deck-.19:HOME.end-.165-stair
      const lap=Math.floor((pose.stride-travel/h)/cycle)
      const target=(travel/(4*treadRun)+lap+.5)*cycle
      const weight=(down?1:smooth(-1.25,0,travel))*smooth(HOME.deck-1.4,HOME.deck-.6,stair)
      pose.stride=mix(pose.stride,target,weight)
      // Hold the current step if the visitor blocks the stairway.
      if(steps&&!jump)pose.speed=max(.36,pose.speed)
    }
    const accent=motionBeats(time,pose,figure.fit,look.outfit)
    // At a stop the last shallow frames of a crouch can still pull
    // both boots towards neutral as speed decays. Let the walking
    // solver settle one at a time, retaining the recorded torso.
    const b=pose.beat
    const settle=travel===pose.stride&&b?.grounded&&b.grounded.depth<.03&&!b.run&&!b.dance
    travel=aboard?NaN:pose.stride
    if(!aboard)pose.stride=plant.resume(pose.stride,pose.speed,!!accent&&!settle)
    const near=!jump&&w.camera.position.distanceToSquared(centre)<225
    // Conversations still animate the body and both legs. Reuse the
    // contact plane and the mesh upload while the stance holds still.
    // Distant stationary boots still need the same support plane. On
    // returning to the shadow radius, rebuild the mesh before showing it.
    const idle=!aboard&&(near||terrain)&&pose.speed<=.011&&!accent
    let reuse=idle&&(!near||shadow.mesh.visible)&&height===surface&&body.rotation.y===bearing&&last.equals(centre)
    bearing=idle?body.rotation.y:NaN
    if(idle){last.copy(centre);surface=height}
    pose.plant=(left,right)=>{
      feet[0].step=left;feet[1].step=right
      if(steps&&!jump){
        // A four-tread cycle covers the same physical distance for every
        // height. Changing just the timing leaves long legs sliding back.
        const scale=4*treadRun/(h*figure.fit.cycle)
        stepOnTread(left,k,dz,scale);stepOnTread(right,k,dz,scale)
      }
      if(aboard)plant.reset()
      else if(plant.apply(left,right,dt,pose.stride,pose.speed))reuse=false
    }
    pose.ground=(x,z,side)=>{
      // During a tight pivot the hips can travel across the supporting
      // boot. Its ankle X is no longer a reliable left/right identifier.
      const sole=feet[+(side>0)]
      if(reuse)return sole.offset
      const {tilt,sign,points,guards}=sole
      tilt.identity()
      if(aboard&&(!steps||jump))return sample(x,z)
      // Probe the exact settled ankle from the pending IK solve.
      const step=sole.step!
      const {yaw,pitch}=step
      const f=cos(yaw),r=sin(yaw)
      if(!aboard){
        const under=(a:number,b:number)=>sample(x+k*(a*f+b*r),z+k*(b*f-a*r))
        const across=(under(.045,.039)-under(-.045,.039))/(.09*k)
        const along=(under(0,.152)-under(0,-.067))/(.219*k)
        const strength=min(1,.39/Math.max(.001,Math.hypot(across,along)))
        n.set(-strength*(across*f+along*r),1,strength*(across*r-along*f)).normalize()
        tilt.setFromUnitVectors(up,n)
      }
      q.setFromEuler(angles.set(pitch,yaw,0)).premultiply(tilt)
      // Remove only the planted part of the authored lift.
      const pivot=pitch>0?.161:-.072
      const planted=k*(.087*cos(pitch)+pivot*sin(pitch))
      let support=-Infinity
      if(steps){
        // Project the ball back to its take-off tread, then interpolate
        // the lift to the landing tread. The curved toe guard must clear
        // the 18 mm overhang even before the first lug reaches the rise.
        const phase=(pose.stride/figure.fit.cycle+(sign>0?.5:0)+4)%1
        const flight=clamp((phase-.548)/.452),arc=sin(Math.PI*flight)
        const unroll=step.roll*(r*dx+f*dz)
        // Recover authored swing from the actual ankle rather than
        // assuming an interpolation curve that the take might not use.
        const ease=clamp((z-step.roll*f)*h/(4*treadRun)+phase-.274)
        const down=dz>0,span=(down?1:-1)*4*treadRun
        const start=stair+x*dx+z*dz-unroll-(down?.07:.14)-span*ease
        const y0=start>HOME.deck?treadAt(start):HOME.y
        const y1=start+span>HOME.deck?treadAt(start+span):HOME.y
        support=(mix(y0,y1,ease)+min(down?.23:.18,Math.abs(y1-y0)*.55)*arc-centre.y)/h+planted
        for(const shape of [points,guards])for(let j=0;j<shape.length;j+=3){
          v.fromArray(shape,j).applyQuaternion(q)
          const d=stair+(x+v.x)*dx+(z+v.z)*dz-.018
          const y=d<=HOME.deck?HOME.y:treadAt(d)
          support=max(support,(y-centre.y)/h-v.y)
        }
      }else for(let j=0;j<points.length;j+=3){
        v.fromArray(points,j).applyQuaternion(q)
        support=max(support,sample(x+v.x,z+v.z)-v.y)
      }
      const y=support-planted+.0001
      sole.offset=!aboard?clamp(y,-.161,.163):clamp(y,-.64,.64)
      return sole.offset
    }
    figure.tick(time,dt,pose)
    for(const {foot,tilt} of feet)foot.quaternion.premultiply(tilt)
    const {mesh,sole,positions}=shadow
    mesh.visible=near
    if(!near||reuse)return
    let gap=Infinity
    for(let i=0;i<2;i++){
      const {foot}=feet[i],a=foot.position
      let air=0
      for(let j=i*count;j<(i+1)*count;j++){
        const u=sole.getX(j),t=sole.getY(j)
        v.set(k*u,-.087*k,k*t).applyQuaternion(foot.quaternion).add(a)
        const floorY=sample(v.x,v.z)
        const outside=steps&&stair+v.x*dx+v.z*dz>HOME.end+.018
        positions.setXYZ(j,v.x,floorY+(aboard?.0036:.00048),v.z)
        // Measure lift on the centreline once per row. The lateral
        // falloff still conforms to the ground below every vertex.
        if(j%(nx+1)===0){
          v.set(0,-.087*k,k*clamp(t,-.072,.161)).applyQuaternion(foot.quaternion).add(a)
          air=(v.y-sample(v.x,v.z))/k
        }
        const drop=outside||(steps&&Math.abs(floorY-a.y+.087*k)>.12)
        sole.setZ(j,drop?1:max(0,air))
        gap=min(gap,sole.getZ(j))
      }
    }
    mesh.visible=gap<.148
    positions.needsUpdate=sole.needsUpdate=true
  }
}
