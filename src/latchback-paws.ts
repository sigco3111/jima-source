import type {Bone} from 'three'
import {Draw,tint,V,col} from './shape.ts'
import {clamp,mix,smooth,TAU} from './math.ts'
import {profile,turn,grain} from './latchback-forms.ts'
import type {BearRig} from './latchback-rig.ts'

const {cos,sin,PI,hypot,max,abs,sqrt}=Math
const nail=(u:number,v:number)=>tint(0xdf9235,.85+.17*cos(u*TAU)+.14*v)
const carving=(a:number,y:number)=>.021*sin(5*a+4*y)+.007*sin(11*a-7*y)

// One continuous blank from shoulder to heel of the hand. Carve the
// thumb separately so its curl clears the latch through a full swing.
export function arms(rig:BearRig,body:Bone){
  const flanks:{s:number,shoulder:Bone,elbow:Bone,hand:Bone}[]=[]
  for(const s of [-1,1]){
    const shoulder=rig.joint(body,'Shoulder '+s,[.659*s,2.632,-.02])
    const elbow=rig.joint(shoulder,'Elbow '+s,[.305*s,-.502,-.013])
    const hand=rig.joint(elbow,'Hand '+s,[.469*s,-.618,.146])
    const arm=new Draw(),digits=new Draw(),claws=new Draw()
    const blank=profile([[1.191,.012,.162,.15,1.531],[1.242,.112,.287,.012,1.516],
      [1.31,.147,.37,-.079,1.494],[1.433,.175,.401,-.131,1.479],
      [1.544,.222,.374,-.174,1.405],[1.724,.273,.345,-.228,1.277],
      [1.916,.271,.293,-.262,1.167],[2.08,.245,.239,-.274,1.018],
      [2.219,.242,.238,-.285,.925],[2.397,.269,.258,-.295,.815],
      [2.56,.267,.251,-.288,.69],[2.674,.196,.217,-.224,.625],
      [2.77,.129,.138,-.149,.551],[2.814,.001,-.03,-.03,.541]])
    turn(arm,32,35,(v,a)=>{
      const p=blank.at(v,a,.38*carving(a,v*1.9)*sin(v*PI))
      p.x*=s
      return p
    },(u,v,p)=>{
      const a=(u-.5)*TAU,light=sin(5.8*a-2.8*sin(8*v)-3.1*v)
      const edge=col(0x91482b).lerp(col(0xce7742),smooth(-.66,.93,light))
      return edge.multiplyScalar((.68+.34*smooth(-.87,.57,sin(a)))*(.62+.38*smooth(1.09,1.38,p.y)))
    },(p,a,v)=>[1.38*(p.y-1.676-.056*s),.309*(a-.861-.382*s)-.089*sin(10*(v-.38))])
    rig.trace(elbow,arm,true,p=>p.y>1.85?[shoulder,smooth(1.915,2.384,p.y)]:[hand,smooth(1.728,1.38,p.y)])
    for(let i=0;i<4;i++){
      const z=.286-.103*i,x=1.417+.073*i,h=1.143-.041*sin(i*1.11)
      digits.stroke([[s*(1.444+.022*i),1.475,z-.033],[s*x,1.269,z-.024],[s*x,h+.071,z-.019],
        [(x-.018)*s,h+.014,z-.01]],[.031,.088,.076,.04],
        (u,v)=>tint(0xab592c,.74+.11*sin(u*TAU*2)+.19*sin(PI*v)),11,10)
      claws.stroke([[(x-.014)*s,h+.058,z],[(x-.024)*s,h+.014,z+.019],
        [(x-.049)*s,h-.035,z+.025],[(x-.076)*s,h-.07,z+.025]],[.024,.032,.02,.001],nail,10,9)
    }
    digits.stroke([[1.368*s,1.612,.154],[1.348*s,1.478,.209],[1.305*s,1.393,.259],
      [1.31*s,1.335,.254]],[.041,.113,.078,.043],0xab5932,14,10)
    claws.stroke([[1.31*s,1.369,.283],[1.305*s,1.322,.294],[1.293*s,1.259,.3]],[.028,.032,.001],nail,10,8)
    grain(digits,0,-.24*s)
    rig.trace(hand,digits);rig.trace(hand,claws,'gold')
    flanks.push({s,shoulder,elbow,hand})
  }
  return (phase:number,weight:number,rest:number,opening:number,breath:number)=>{
    for(const {s,shoulder,elbow,hand} of flanks){
      const sweep=weight*s*cos(phase*TAU-.14)
      shoulder.rotation.set(.238*sweep-.056*rest,s*.086*sweep,s*(.052*opening-.095*rest+.006*breath))
      elbow.rotation.set(-.099*sweep-.06*rest-.045*opening,0,s*.028*weight)
      hand.rotation.set(.065*sweep,s*(-.383+.055*opening),-.038*s*rest)
    }
  }
}

function footShape(rig:BearRig,foot:Bone,s:number){
  const wood=new Draw(),tips=new Draw()
  for(let i=-1.5;i<=1.5;i++){
    const x=i*.126,z=.49-.044*(abs(i)-.5)
    wood.stroke([[x*.74,.115,.092],[x,.112,z-.176],[x,.105,z-.057],[x,.084,z+.003],
      [x,.077,z+.029]],[.052,.097,.091,.076,.041],(u,v)=>tint(0xad6032,.8+.19*cos(2*TAU*u)+.14*v),14,12,1.09)
    tips.stroke([[x,.086,z-.042],[x+.003*s,.109,z+.025],[x+.012*s,.071,z+.068],
      [x+.026*s,.006,z+.082]],[.028,.042,.031,.003],nail,10,10)
  }
  for(let i=0;i<wood.count;i++)wood.pos[3*i+1]=max(.0015,wood.pos[3*i+1])
  grain(wood,0,.09*s)
  rig.bind(foot,wood,true);rig.bind(foot,tips,'gold')
}

export function paws(rig:BearRig,body:Bone,ground:(x:number,z:number)=>number){
  const legs:{s:number,x:number,z:number,foot:Bone,joint:Bone,offset:number,plant:boolean,lock:ReturnType<typeof V>}[]=[]
  for(const s of [-1,1]){
    const x=.535*s,z=-.067
    const foot=rig.joint(rig.root,'Paw Hind '+s,[x,0,z])
    const joint=rig.joint(rig.root,'Knee '+s,[x,.545,z])
    const leg=new Draw()
    const blank=profile([[.001,.001,-.05,-.05,.535],[.001,.238,.299,-.306,.535],
      [.019,.293,.386,-.344,.535],[.094,.306,.407,-.36,.535],
      [.18,.291,.364,-.337,.535],[.269,.264,.25,-.33,.535],[.445,.297,.256,-.338,.524],
      [.56,.353,.366,-.364,.485],[.693,.416,.417,-.419,.473],
      [.874,.447,.393,-.495,.474],[1.038,.453,.357,-.54,.463],
      [1.203,.408,.301,-.507,.451],[1.316,.309,.18,-.463,.447],
      [1.408,.175,.054,-.324,.483],[1.449,.002,-.13,-.13,.495]])
    turn(leg,36,34,(v,a)=>{
      const p=blank.at(v,a,.32*carving(a,v*1.8)*sin(v*PI))
      p.y=max(.0015,p.y)
      // Tuck under the rim and leave the cabinet completely clear behind it.
      const limit=sqrt(max(0,.73**2-(p.y-1.75)**2))
      p.x=s*mix(p.x,max(p.x,limit),smooth(-.21,-.12,p.z))
      return p
    },(u,v,p)=>{
      const a=(u-.5)*TAU,light=sin(6*a-3*sin(10*v))
      const pigment=col(0x914728).lerp(col(0xc5723b),smooth(-.85,.92,light))
      return pigment.multiplyScalar((.57+.45*smooth(.153,.612,abs(p.x)))*(1-.5*smooth(.851,1.216,p.y))*(.48+.52*smooth(.002,.091,p.y)))
    },(p,a,v)=>[p.y-.663+.021*s,.449*(a-.295-.088*s)+.062*sin((v-.561)*12)])
    rig.trace(joint,leg,true,p=>p.y<.567?[foot,smooth(.531,.209,p.y)]:[body,smooth(.613,1.204,p.y)])
    footShape(rig,foot,s)
    legs.push({s,x,z,foot,joint,offset:s>0?.5:0,plant:false,lock:V()})
  }
  return (phase:number,stride:number,weight:number,turn:number,rest:number,reset=false)=>{
    const {rotation,position:p}=rig.root,c=cos(rotation.y),a=sin(rotation.y)
    for(const l of legs){
      const {s,x,z,offset,foot,joint}=l
      const f=(phase+1-offset)%1,duty=.618-.103*smooth(1.24,1.97,stride)
      const flight=clamp((f-duty)/(1-duty)),up=sin(PI*flight)
      const swing=stride*(.5*duty-f+smooth(0,1,flight))*weight
      let fx=x+s*(.026*weight*up+.098*rest)+z*turn*swing
      let fz=z+swing*(1-turn*x)+.246*rest-.036*s*(1-rest)*(1-weight)
      const wx=p.x+fx*c+fz*a,wz=p.z+fz*c-fx*a
      const down=f<duty&&weight>.8
      if(!down||!l.plant||reset)l.lock.set(wx,0,wz)
      const dx=l.lock.x-wx,dz=l.lock.z-wz,pin=.093/max(.093,hypot(dx,dz))
      if(pin<1)l.lock.set(wx+dx*pin,0,wz+dz*pin)
      fx+=(dx*c-dz*a)*pin;fz+=(dx*a+dz*c)*pin
      l.plant=down
      const height=ground(l.lock.x,l.lock.z)-p.y,lift=.194*up*up*weight
      foot.position.set(fx,height+lift,fz)
      const yaw=s*(.109+.09*up*weight+.16*rest)
      const u=.14*sin(rotation.y+yaw),v=.14*cos(rotation.y+yaw),lx=l.lock.x,lz=l.lock.z
      const pitch=Math.atan2(ground(lx-u,lz-v)-ground(lx+u,lz+v),.28)
      const roll=Math.atan2(ground(lx+v,lz-u)-ground(lx-v,lz+u),.28)
      foot.rotation.set(clamp(pitch,-.42,.42)+.095*sin(TAU*flight)*weight*up,yaw,clamp(roll,-.42,.42),'YXZ')
      joint.position.set(mix(x,fx,.48)+s*(.031*weight*up+.123*rest),
        .545+.53*(height+lift)-.099*rest,z+.5*(fz-z)+.667*lift+.161*rest)
    }
  }
}
