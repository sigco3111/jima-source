import * as T from 'three'
import {homeFurniture} from './home-furniture.ts'
import {upperFittings} from './home-upper-fittings.ts'
import {allFittings,isFittingSwitch} from './home-props.ts'
import {windowShade} from './home-shade.ts'
import {homeShell} from './home-shell.ts'
import {partitions,upperLevel} from './home-plan.ts'
import {acrossScreen} from './room-floor.ts'
import {glaze,type Art} from './paint.ts'
import type {Action,Update,World} from './world.ts'

// The entrance lamps always come in pairs. A divider lamp needs a real
// screen to rest on. Fade its outer penumbra through the central aisle.
const reflectedLight=`
{
  vec3 point=(uRoomFromWorld*vec4(wpos,1.)).xyz;
  vec3 facing=mat3(uRoomFromWorld)*N;
  vec3 p=vec3(abs(point.x),point.y,point.z);
  vec3 n=vec3(sign(point.x)*facing.x,facing.y,facing.z);
  vec3 a=vec3(2.398,2.246,sign(p.z)*.352)-p;
  vec3 b=vec3(2.118,2.246,4.078)-p;
  float aa=dot(a,a),bb=dot(b,b);
  float panel=mix(uSconces.x,uSconces.y,smoothstep(-1.08,1.08,point.x));
  float lamp=panel*(.32+.68*max(0.,dot(a,n)*inversesqrt(.027+aa)))/(1.+1.56*aa)
            +(.32+.68*max(0.,dot(b,n)*inversesqrt(.027+bb)))/(1.+1.56*bb);
  float hour=nightAmount();
  float amber=.068+.687*sunsetAmount()+1.245*hour;
  vec3 flame=vec3(1.54,.709,.216)*amber*lamp;
  // The cupboard already has its own painted, switchable light map.
  // Return the same warm pulse onto the adjacent joinery and silk.
  #ifndef USE_EMISSIVEMAP
    vec3 toPearl=uHarbourPearl.xyz-point;
    float d2=dot(toPearl,toPearl);
    float scatter=.24+.76*max(0.,dot(toPearl,facing)*inversesqrt(d2+.083));
    float pool=scatter*(1.-smoothstep(.88,3.98,d2))/(1.+1.35*d2);
    flame+=uHarbourPearl.w*(.117+.73*amber)*pool*vec3(1.53,.543,.159);
  #endif
  // Second bounce on the side panels and a cool return from the glass.
  float above=smoothstep(3.18,3.82,p.y);
  vec3 window=vec3(3.64,mix(2.03,4.97,above),2.2)-vec3(p.xy,abs(p.z));
  float sky=1./(1.+.636*dot(window,window));
  // The shade stays on the left of the entrance, even in the glasshouse.
  sky*=1.-.86*uShade*(1.-above)*smoothstep(.1,1.4,-point.x)*smoothstep(0.,1.1,point.z);
  vec3 portal=p-vec3(0.,2.1,-4.78);
  sky+=1./(1.+.39*dot(portal,portal));
  vec3 upperDoor=p-vec3(0.,4.91,4.63);
  sky+=above*1.47/(1.+.52*dot(upperDoor,upperDoor));
  // A ribbed light in the coffer and a pair of low wall lights warm
  // the upper room. Their falloff shares the downstairs paint shader.
  vec3 globe=p-vec3(0.,5.67,1.335);
  vec3 pier=p-vec3(3.47,5.11,0.);
  float warm=.63/(1.+.46*dot(globe,globe))+.49/(1.+1.98*dot(pier,pier));
  flame+=above*amber*warm*vec3(1.1,.583,.253);
  float room=(1.-smoothstep(2.9,4.9,p.y))*smoothstep(-4.8,.21,p.z);
  vec3 fill=vec3(.067,.049,.041)+hour*room*vec3(.073,.036,.018);
  fill+=sky*mix(uDayGlass,vec3(.067,.201,.418),hour);
  outgoingLight+=diffuseColor.rgb*(flame+fill);
}
#include <opaque_fragment>
`

/** Sun, shadows, air and wind stay in island space. The lamp falloff uses
 * the same rigid house transform as the fittings, including on a turn. */
function paintRoom(root:T.Group,art:Art,pearl:T.Vector4,shade:{value:number},id:number){
  glaze(root,art)
  const screens=partitions[id]
  const sconces=new T.Vector2(+screens.some(p=>p.x1<0),+screens.some(p=>p.x0>0))
  // Linear reflected light from nacre, blue leaded glass, green panes
  // and sunlit canvas. All rooms share one shader and the same night sky.
  const glass=new T.Vector3().fromArray([
    [.154,.167,.122],[.069,.132,.248],[.136,.258,.153],[.236,.153,.102]
  ][id])
  const done=new Set<T.Material>()
  const outside={value:new T.Vector4(0,-100,0,0)}
  const roomFromWorld=new T.Matrix4()
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!(m instanceof T.MeshLambertMaterial)||done.has(m))continue
      done.add(m)
      const finish=m.onBeforeCompile,key=m.customProgramCacheKey()
      m.customProgramCacheKey=()=>key+'-haven'
      m.onBeforeCompile=(shader,renderer)=>{
        finish.call(m,shader,renderer)
        Object.assign(shader.uniforms,{uHouse:outside,uRoomFromWorld:{value:roomFromWorld},uHarbourPearl:{value:pearl},uShade:shade,
          uSconces:{value:sconces},uDayGlass:{value:glass}})
        shader.fragmentShader='uniform vec2 uSconces;\nuniform vec3 uDayGlass;\nuniform mat4 uRoomFromWorld;\nuniform vec4 uHarbourPearl;\nuniform float uShade;\n'+
          shader.fragmentShader.replace('#include <opaque_fragment>',reflectedLight)
      }
    }
  })
  return ()=>{
    root.updateWorldMatrix(true,false)
    roomFromWorld.copy(root.matrixWorld).invert()
  }
}

/** Mount the furnished group on the island after its shared paint pass.
 * Blocks and the tick's eye are local. Levers read the island camera and
 * send their anchor's world position straight to the island soundscape. */
export function homeStage(w:World,id:number,art:Art){
  const root=new T.Group(),localEye=new T.Vector3()
  const actions:Action[]=[],blocks:{x:number,z:number,r:number}[]=[],upperBlocks:typeof blocks=[]
  const upstairs=(x:number,z:number,r:number)=>upperBlocks.push({x,z,r})
  const local:World={
    root,camera:w.camera,addAction:a=>actions.push(a),sound:w.sound,
    ground:()=>0,path:()=>0,clear:()=>true,rock:()=>false
  }
  const shade={value:0}
  const shell=homeShell(local,id,shade)
  const pearl=new T.Vector4()
  const furniture=homeFurniture(local,id,(x,z,r)=>blocks.push({x,z,r}),pearl,upstairs)
  const retreat=upperFittings(local,id,upstairs)
  const roll=windowShade(local,id,shade)
  const switches=actions.filter(isFittingSwitch)
  // A line across an open aisle can still reach a switch. Only the actual
  // screens in this house obstruct it, even after the room is rotated.
  const from=new T.Vector3(),target=new T.Vector3()
  for(const s of switches)s.enabled=()=>{
    if(!root.visible)return false
    root.worldToLocal(w.camera.getWorldPosition(from))
    return from.y<upperLevel-1.44&&!acrossScreen(from,
      root.worldToLocal(s.anchor.getWorldPosition(target)),partitions[id])
  }
  const record=()=>switches.reduce((bits,s)=>bits|s.readFlag(),0)
  // Settle a saved motion directly at its intended stop, including the
  // lamp's reflected light and the action labels. No sound is played.
  const restore=(bits:number)=>{
    if(!Number.isInteger(bits)||bits<0||bits>allFittings)bits=0
    for(const s of switches)s.restoreFlag(bits)
    furniture(0,0,localEye)
    roll(0)
  }
  const light=paintRoom(root,art,pearl,shade,id)
  const tick:Update=(t,dt,eye)=>{
    localEye.copy(eye)
    light()
    roll(dt)
    shell(t,dt,eye)
    furniture(t,dt,eye)
    retreat(t,dt,eye)
  }
  tick(0,0,localEye)
  return {root,actions,tick,blocks,upperBlocks,record,restore}
}
