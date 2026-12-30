import type {Bone} from 'three'
import {Draw,V,tint,col,type Tone} from './shape.ts'
import {TAU,smooth,clamp,mix} from './math.ts'
import type {BearRig} from './latchback-rig.ts'
import {treasures} from './latchback-treasures.ts'
import {castAcornKey} from './turtle-key.ts'

const {cos,sin,PI,sqrt}=Math
const axis=-.693,pin=.633,radius=.666
const shade=0x653419,brass=0xd78a32,light=0xffce66
const alloy=((_u,_v,p)=>col(0xb36823).lerp(col(light),.51+.28*sin(12*p.x+17*p.y)+.15*cos(17*p.z))) satisfies Tone
const circle=(u:number,r:number,z:number)=>V(r*cos(TAU*u),r*sin(TAU*u),z)
const face=(x:number,y:number,h=0)=>V(x,y,.644+.411*(1-(x*x+y*y)/(radius*radius))+h)

// Inset cabinet in the actual opening of the belly. Both sides of
// the turned door are solid, with a dished interior and a flat lip.
function cabinet(rig:BearRig,base:Bone){
  const wood=new Draw(),trim=new Draw()
  const rim=.647
  wood.sheet(64,3,(u,v)=>circle(u,rim,mix(-.085,.569,v)),
    (u,v)=>col(0x3d2019).lerp(col(0xb66029),v*v),(u,v)=>[v*.65,u*4])
  wood.sheet(64,2,(u,v)=>circle(u,rim*v,-.085),
    (u,v)=>tint(0x854425,1-.64*v*v),(u,v)=>[rim*v*sin(u*TAU),rim*v*cos(u*TAU)+1],true)
  for(let i=-2;i<=2;i++){
    const x=.223*i+.058,H=sqrt(rim*rim-x*x)
    wood.beam([x,-H,-.082],[x,H,-.082],.008,.004,0x46231c,[0,0,1])
  }
  wood.sheet(64,2,(u,v)=>circle(u,mix(rim,.705,v),mix(.569,.56,v)),
    0xedaf64,(u,v)=>[u*4,v*.061],true)
  trim.sheet(64,3,(u,v)=>circle(u,mix(.652,.737,v),.547+.038*sin(PI*v)),
    (u,v)=>tint(0xd68b36,.49+sin(PI*v)*.67),undefined,true)
  trim.ring([0,0,.58],[0,0,1],.694,.0135,alloy,56,5)
  trim.ring([0,0,.569],[0,0,1],.662,.008,light,56,4)
  // Rubber-darkened wood stop under the turned edge of the panel.
  trim.ring([0,0,.587],[0,0,1],.665,.015,shade,56,5)
  // Scribe the shelf to the circular wall, avoiding corners protruding
  // into the animal. Leave the last few centimetres for the stop.
  const ledge=(u:number,y:number,z:number)=>V((u*2-1)*sqrt(rim*rim-y*y),y,z)
  wood.sheet(7,1,(u,v)=>ledge(u,-.482,.535-.62*v),0xaf642c,(u,v)=>[u*.86,v*.62])
  wood.sheet(7,2,(u,v)=>ledge(u,-.551+.069*v,.535),0x995025,(u,v)=>[u*.86,v*.07])
  trim.stroke([[-.425,-.489,.539],[.425,-.489,.539]],.0065,brass,6,2)
  rig.bind(base,wood,true);rig.bind(base,trim,'gold')
}

function shell(wood:Draw,trim:Draw){
  // Keep the grain continuous through the centre with the knot just
  // below and to the right of the lock, independent of the hinge.
  const grain=(u:number,v:number):[number,number]=>{
    const x=radius*v*cos(TAU*u)-.225,y=radius*v*sin(TAU*u)+.239
    return [.997*y+.075*x,.997*x-.075*y]
  }
  wood.sheet(64,12,(u,v)=>face(radius*v*cos(TAU*u),radius*v*sin(TAU*u)),
    (u,v,p)=>tint(0xffbf79,1.01+.081*p.y-.14*v**4+.043*cos(12*p.x+2*p.y)),grain,true)
  wood.sheet(64,6,(u,v)=>circle(u,radius*v,.602+.232*(1-v*v)),0xb76c35,grain)
  wood.sheet(48,1,(u,v)=>circle(u,radius,.602+.042*v),shade,(u,v)=>[u*4,v*.042])
  trim.ring([0,0,.63],[0,0,1],radius,.013,alloy,56,5)
  for(const [r,w,c] of [[.658,.009,light],[.626,.0065,shade],[.63,.005,brass]]){
    trim.ring([0,0,face(r,0).z],[0,0,1],r,w,c,56,4)
  }
}

// Each oak leaf has a raised midrib and three pairs of carved lobes.
// Project every sample onto the curved surface, including both margins.
function foliage(d:Draw,s:number){
  const at=(a:number,r:number,h=.009)=>face(s*r*cos(a),r*sin(a),h)
  for(const sign of [-1,1]){
    const a0=sign*PI/2,a1=sign===1?.104:-.054
    const branch=(t:number)=>.59-.041*sin(PI*t)+.009*sin(TAU*t)
    const stem=(t:number,r:number,h:number)=>at(mix(a0,a1,t),branch(t)+r,h)
    const line=(r:number,h:number)=>Array.from({length:17},(_,j)=>stem(j/16,r,h))
    d.stroke(line(-.003,.011),t=>.016-.009*t,shade,4,16)
    d.stroke(line(.003,.022),t=>.011-.007*t,alloy,5,16)
    const leaves=sign===1?[.051,.289,.476,.661,.835]:[.199,.432,.571,.726,.85]
    for(const t of leaves){
      const a=mix(a0,a1,t),r=branch(t)
      for(const outside of [false,true]){
        const len=(outside?.097:.133)*(1-.21*t)
        const curve=(u:number,v:number,shadow=false)=>{
          const k=v*2-1,bulge=sqrt(Math.max(0,sin(PI*u)))
          const width=(outside?.014:.032)*bulge*(1-.24*cos(6*PI*u))*(.45+.77*u)*(shadow?1.2:1)
          const x=len*u+(outside?-.4:.69)*width*k,y=(outside?.031:-.071)*u+width*k
          return at(a-sign*x/.57,r+y-(shadow?.003:0),
            shadow?.006:.013+.017*(1-k*k)*bulge)
        }
        if(!outside)d.sheet(8,1,(u,v)=>curve(u,v,true),shade)
        d.sheet(outside?4:9,outside?2:4,curve,(u,v)=>tint(brass,[.35,1.22,1.62,1.01,.42][v*4]))
        if(!outside)d.stroke([curve(.077,.5),curve(.54,.5),curve(.9,.5)],.0038,light,4,3)
      }
    }
  }
  for(const [a,r,lean] of [[1.28,.542,-1],[.758,.508,-1],[-1.338,.522,1],[-1.026,.497,1]]){
    const stem=at(a,r,.017),tip=at(a+lean*.118,r-.076,.027)
    d.sheet(10,2,(u,v)=>at(a+lean*.061+.091*v*cos(TAU*u),r-.04+.044*v*sin(TAU*u),.006),
      (u,v)=>col(0x965026).lerp(col(0xd7813d),v*v))
    d.stroke([at(a-lean*.106,.573,.018),at(a-lean*.026,r+.017,.019),stem],.009,alloy,5,4)
    const curve=Array.from({length:6},(_,j)=>stem.clone().lerp(tip,j/5))
    d.stroke(curve,[.012,.034,.038,.034,.025,.002],(u,v)=>tint(0xdd8631,.82+.29*cos(5*TAU*u)+.16*v),9,5)
    const shell=stem.clone().lerp(tip,.32)
    d.stroke([stem,shell],t=>.015+.025*sqrt(t),0x864219,8,3)
    d.ring(shell,tip.clone().sub(stem),.039,.005,light,10,4)
  }
}

function hinges(fixed:Draw,moving:Draw){
  for(const y of [-.255,.255]){
    const plate=(d:Draw,x:number,X:number,z:number,Z:number)=>{
      d.beam([x,y,z],[X,y,Z],.158,.028,brass,[0,0,1],.31)
      for(const side of [-1,1]){
        const v=y+side*.053
        d.egg([(x+X)*.5,v,(z+Z)*.5+.016],[.014,.014,.011],alloy,7,4)
      }
    }
    // Seat each fixed leaf into the curved belly rather than leaving
    // its knuckle overhanging the narrower brass lip.
    fixed.beam([axis-.04,y,.397],[axis-.04,y,.59],.066,.151,0x85501c,[0,1,0],.41)
    plate(fixed,axis-.074,axis-.009,.588,.621)
    plate(moving,axis+.009,axis+.114,.623,.681)
    for(const j of [-1,0,1]){
      const p=y+j*.058,d=j===0?moving:fixed
      d.stroke([[axis,p-.028,pin],[axis,p+.028,pin]],.023,alloy,10,1)
      d.ring([axis,p+.021,pin],[0,1,0],.023,.003,light,10,4)
    }
  }
}

// A miniature of the actual long-necked fishing turtle, with the key in
// her beak. Coordinates here are millimetres across the curved door. All
// the inlay follows the door skin, including the two ends of each ripple.
function turtle(d:Draw){
  const sea=0x197e7a,deep=0x173743,mint=0x84e2c5,cream=0xffdfa0
  const p=(x:number,y:number,z=8)=>face(x*.001,y*.001,z*.001)
  const oval=(x:number,y:number,w:number,h:number,z:number,c:number)=>{
    d.sheet(18,3,(u,v)=>p(x+w*v*cos(TAU*u),y+h*v*sin(TAU*u),z+3*(1-v*v)),c,undefined,true)
  }
  function line(points:number[][],depth:number,r:number,c:number,steps=12){
    d.stroke(points.map(([x,y])=>p(x,y,depth)),.001*r,c,5,steps)
  }
  // Cut a darker groove around the wake before filling it with enamel.
  const ripples=[
    [[-346,-134],[-302,-141],[-269,-139]],
    [[-151,-229],[-132,-234],[-78,-229],[-1,-244],[52,-238]],
    [[45,-252],[113,-247],[147,-236],[205,-246],[277,-241]],
    [[-116,-267],[-88,-266],[-14,-278],[41,-272]],
    [[-26,-307],[4,-310],[29,-308]]
  ]
  for(const wave of ripples){
    line(wave,5,5.8,shade)
    line(wave,10,3.9,sea)
  }
  // The actual tide key is conformed to the panel, including its teeth.
  oval(-222,-81,48,48,5,shade)
  line([[-222,-115],[-222,-261]],5,11,shade,6)
  for(const [j,w] of [[-216,41],[-235,29],[-255,44]])line([[-220,j],[-222+w,j]],5,9,shade,2)
  const start=d.pos.length
  castAcornKey(d,true)
  for(let i=start;i<d.pos.length;i+=3){
    const x=-.222+.54*d.pos[i],y=-.042+.54*d.pos[i+1]
    d.pos[i]=x;d.pos[i+1]=y;d.pos[i+2]=face(x,y,.012+.44*d.pos[i+2]).z
  }

  const neck=[[-171,-18],[-140,-37],[-124,-96],[-88,-159],[-41,-177],[69,-174]]
  line(neck,4,31,deep,21)
  line(neck,10,25,sea,21)
  line([[-167,-32],[-154,-51],[-139,-110],[-101,-170],[-45,-195],[43,-194]],23,7.3,cream,18)
  for(let i=0;i<4;i++){
    const y=-56-i*23,x=-131+4*i+i*i*1.7
    line([[x-16,y],[x,y+6],[x+11,y+2]],36,2.2,light,5)
  }
  oval(-177,-17,57,37,29,deep)
  oval(-177,-15,51,30,34,sea)
  oval(-193,-30,40,14,39,cream)
  line([[-233,-31],[-211,-35],[-181,-28]],43,2.6,deep,7)
  oval(-185,-9,14,14,41,light)
  oval(-186,-9,10,11,46,0x1a1420)
  oval(-189,-6,4,4,51,0xfffbd9)
  oval(-218,-17,3,3,46,deep)

  // Turned ends and hexagonal scutes echo the rolled gunwales on the
  // turtle at the wharf. A broad flipper lies across the lower seam.
  const hull=(u:number,v:number)=>{
    const q=sin(PI*u),width=154+69*v
    return p(143+(u-.5)*width+12*(1-u),-215+v*65+(1-q)*(28+18*v)-25*(1-u)**4*v,37+6*q)
  }
  d.sheet(20,4,hull,(u,v)=>col(deep).lerp(col(sea),v))
  for(const edge of [0,1]){
    d.sheet(20,1,(u,v)=>hull(u,edge).add(V(0,0,-.05*v)),deep,undefined,!edge)
    d.sheet(4,1,(u,v)=>hull(edge,u).add(V(0,0,-.05*v)),deep,undefined,!!edge)
  }
  for(const v of [0,.47,1]){
    const path=Array.from({length:16},(_,j)=>hull(j/15,v).add(V(0,0,.004)))
    d.stroke(path,v===1?.01:.0037,v===1?light:brass,5,16)
  }
  for(const u of [0,1]){
    const {x,y}=hull(u,1).multiplyScalar(1000)
    oval(x,y,16,14,48,shade)
    oval(x,y,11,10,53,light)
    oval(x,y,5,5,58,shade)
  }
  for(let j=1;j<=4;j++){
    const u=j/5
    d.stroke([hull(u,.05),hull(u-.044,.46),hull(u+.036,.92)],.003,brass,5,5)
  }
  line([[174,-154],[192,-98],[230,-69],[296,-59]],22,4.5,shade)
  line([[175,-154],[194,-97],[230,-69],[296,-59]],26,3.2,light)
  d.stroke([p(296,-59,22),p(297,-81,18),p(297,-103,14)],.0021,deep,5,4)
  oval(297,-105,9,14,14,shade);oval(297,-101,6,9,20,cream)
  for(const [x,y,len,drop] of [[73,-184,88,46],[201,-175,87,42]]){
    const blade=(u:number,v:number)=>{
      const w=(v-.5)*(33*sin(u*PI)+18*(1-u))
      return p(x+len*u,y-drop*u-12*sin(PI*u)+w,50+7*sin(PI*v))
    }
    d.sheet(10,4,blade,(u,v)=>col(deep).lerp(col(mint),.14+.72*v))
    d.stroke([blade(0,.87),blade(.38,.81),blade(.69,.85),blade(.92,.74)],.0036,light,4,8)
  }
  // The same glint as the gold on the water, picked out with four cuts.
  for(const [x,y,r] of [[-282,65,25],[-155,130,15],[199,41,22],[291,-13,12],[-26,-340,11],
    [-120,229,18],[113,234,21],[0,314,39]]){
    d.sheet(16,2,(u,v)=>{
      const a=TAU*u,k=r*v*(.655+.345*cos(4*a))
      return p(x+k*cos(a),y+1.44*k*sin(a),4+14*(1-v))
    },(u,v)=>v===1?shade:u<.5?cream:0xe99923,undefined,true)
  }
}

// A pressed key turns the gilt surround into a working braid die.
function lock(rig:BearRig,lid:Bone){
  const jaw=rig.joint(lid,'Press',[-axis,.046,1.046-pin])
  const d=new Draw(),black=new Draw()
  const lobes=(a:number,r:number,z:number)=>{
    const scallop=r*(1+.101*cos(8*a)+.018*cos(16*a))
    return V(.096*cos(a)*scallop,(.122+.027*sin(a)**14)*sin(a)*scallop,z)
  }
  d.sheet(48,5,(u,v)=>lobes(u*TAU,v,.048-.021*v*v),
    (u,v,p)=>v<.7?alloy(u,v,p):v<.9?0x115058:0xb97930,undefined,true)
  d.sheet(48,1,(u,v)=>lobes(u*TAU,1,mix(-.032,.027,v)),shade)
  for(const [r,w,z,c] of [[1,.008,.029,0x884116],[.935,.006,.035,light],[.72,.005,.041,0x9b501d]]){
    d.stroke(Array.from({length:49},(_,j)=>lobes(TAU*j/48,r,z)),w,c,4,40)
  }
  for(const sign of [-1,1]){
    d.egg([0,sign*.11,.042],[.015,.024,.012],light,6,4)
    for(const s of [-1,1])d.egg([sign*.062,s*.058,.042],[.011,.011,.007],light,6,4)
  }
  black.egg([0,.023,.051],[.035,.036,.006],0x28171a,16,4)
  black.sheet(1,1,(u,v)=>[(2*u-1)*(.022+.007*v),.005-.077*v,.054],0x28171a)
  const line=Array.from({length:19},(_,i)=>circle(mix(-.146,.646,i/18),.039,.055).add(V(0,.023,0)))
  d.stroke([V(.03,-.073,.055),...line,V(-.03,-.073,.055),V(0,-.075,.055),V(.03,-.073,.055)],.006,light,5,26)
  rig.bind(jaw,d,'inlay');rig.bind(jaw,black)
  const reed=rig.joint(jaw,'Salt reeds',[0,-.031,.052]),braid=rig.joint(jaw,'Plait',[0,-.031,.052])
  for(const b of [reed,braid]){
    const cord=new Draw()
    for(let i=0;i<3;i++){
      cord.stroke(Array.from({length:15},(_,j)=>{
        const t=j/14,a=i*TAU/3+t*TAU*2
        return b===reed?V((i-1)*(.009+.067*t),t*(i-1)*.044,t*.165):V(.009*cos(a),.009*sin(a)-.083*t*t,t*.163)
      }),.008,b===reed?0xa89f51:0xfad980,4,b===reed?2:12)
    }
    rig.bind(b,cord)
  }
  return (press:number,knock:number)=>{
    jaw.rotation.z=.168*knock
    jaw.position.z=1.046-pin-.014*smooth(.36,.79,press)*smooth(1.41,1.18,press)-.008*knock
    reed.scale.setScalar(.0001+smooth(0,.19,press)*smooth(1.04,.86,press))
    braid.scale.setScalar(.0001+smooth(.84,1.03,press)*smooth(2,1.72,press))
  }
}

export function casket(rig:BearRig,body:Bone,showLeaf?:()=>boolean){
  const base=rig.joint(body,'Heartwood',[0,1.75,0])
  const lid=rig.joint(base,'Crown',[axis,0,pin])
  const wood=new Draw(),moving=new Draw(),fixed=new Draw()
  cabinet(rig,base)
  shell(wood,moving)
  const relief=new Draw()
  if(showLeaf)turtle(relief)
  for(const side of [-1,1])foliage(moving,side)
  hinges(fixed,moving)
  rig.bind(base,fixed,'gold')
  // Move the panel drawings into the hinge's bind frame only once.
  for(const d of [wood,moving,relief]){
    for(let j=0;j<d.pos.length;j+=3){d.pos[j]-=axis;d.pos[j+2]-=pin}
    rig.bind(lid,d,d===wood?true:d===moving?'gold':'inlay')
  }
  const pressDie=lock(rig,lid),store=treasures(rig,base,showLeaf)
  return (opening:number,press:number,units:number,knock=0,sway=0)=>{
    lid.rotation.y=-1.536*clamp(opening)
    pressDie(press,knock)
    store(units,sway)
  }
}
