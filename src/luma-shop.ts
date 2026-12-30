import {type Draw,tint,V,lance} from './shape.ts'
import {random,TAU} from './math.ts'
import {type LumaLot,lumaHalls} from './luma-plan.ts'
import {Marks,box,panel,lathe,dye,plum,copper,cedar,gold,sea,ivory,flower} from './luma-draw.ts'
const {sin,cos,PI}=Math

// Embroidery on household textiles.
export function crest(d:Draw,x:number,y:number,z:number,kind:number,r:number){
  const pen=(a:number,b:number)=>V(x+r*a,y+r*b,z)
  const stroke=(f:(v:number)=>ReturnType<typeof V>,width=.08,c=ivory)=>
    d.stroke(Array.from({length:15},(_,i)=>f(i/14)),width*r,c,5,14)
  if(kind===0){
    // Paired cotyledons grow from the seam of an orange stone.
    d.egg(pen(0,-.237),[r*.544,r*.576,r*.165],0xff962e,11,7)
    for(const s of [-1,1])lance(d,pen(0,.272),pen(s*.716,.707),r*.217,[0,.163*r,0],[0,0,1],gold,ivory,5)
    stroke(v=>pen(.34*sin(v*1.32),-.49+.39*v),.048)
  }else if(kind===1){
    stroke(v=>pen(.78*sin(TAU*v),.62*sin(TAU*v*2)),.128)
    stroke(v=>pen(.69*sin(TAU*v*2),.76*cos(TAU*v)),.062,gold)
  }else if(kind===2){
    d.egg(pen(0,0),[.608*r,.699*r,.172*r],gold,11,6)
    for(const s of [-1,1]){
      box(d,x,y+s*.644*r,z,.739*r,.152*r,.14*r,plum)
      stroke(v=>pen(s*.424*sin(v*PI),1.29*(v-.5)).add(V(0,0,.16*r)),.052)
    }
    d.ring(pen(0,.758),[0,0,1],.209*r,.047*r,ivory,9,4)
  }else if(kind===3){
    for(let i=-3;i<=3;i++){
      const a=i*.349
      lance(d,pen(0,-.57),pen(.93*sin(a),1.34*cos(a)-.57),.171*r,[0,.01,.06],[0,0,1],gold,i%2?ivory:0xffb791,5)
    }
    d.egg(pen(0,-.58),[.235*r,.205*r,.175*r],ivory,7,5)
  }else flower(d,x,y,z,r,ivory,kind+1)
}

function shoots(d:Draw,x:number,y:number,z:number,seed:number,count:number){
  const rng=random(seed)
  for(let j=0;j<count;j++){
    const p=V(x+(rng()-.5)*.21,y,z+(rng()-.5)*.128)
    const a=TAU*j/count,r=.173+.173*rng(),h=.09+.277*rng()
    const target=p.clone().add(V(r*sin(a),h,r*cos(a)))
    lance(d,p,target,.091,[0,.12,0],[0,0,1],0x235b49,rng()>.45?0xbcc84a:0x63a14a,3)
    if(j%3===0)d.egg(target,[.067,.089,.067],rng()>.5?0xf56741:gold,5,3)
  }
}

export function shop(b:Marks,a:LumaLot){
  const {w,d,colour,open}=a
  const q=b.trim,m=b.mass,z=d/2
  const family=lumaHalls.indexOf(a)
  const [,,tile,flag]=dye[colour]
  const variant=Math.round(a.x+a.z*2+92)%5
  const seed=Math.trunc(a.x*354+a.z)
  if(open){
    // Keep the threshold clear between both work counters.
    for(let i=0;i<9;i++){
      const v=z+.162+.307*i
      box(m,0,.002,v,w-.12,.037,.302,tint(copper,.68+.165*(i%3)))
      for(const s of [-1,1])box(q,s*1.46,.025,v,.068,.009,.295,ivory)
    }
    for(let j=-3;j<=3;j++)box(m,j*.428,.009,z+3.08,.41,.021,.703,0xe3b786)
    for(const s of [-1,1]){
      const x=s*(w+2.3)*.25
      box(q,x,.453,z+.371,2.61,.762,.645,cedar)
      box(q,x,.829,z+.371,2.72,.103,.773,plum)
      for(let j=0;j<8;j++)panel(q,x+(j-3.5)*.316,.444,z+.707,.298,.583,j%2?copper:cedar)
      for(const y of [.167,.673])box(q,x,y,z+.719,2.653,.083,.046,tile)
      // A small sample of today's work sits under a second rain blind.
      for(let j=-2;j<=2;j++){
        const u=x+j*.498
        if(s<0){
          shoots(q,u,.868,z+.358,seed+j,8)
        }else{
          lathe(q,u,.871,z+.424,[[.181,0],[.242,.196],[.206,.23],[.217,.176],[.02,.163]],(u,v)=>v<.3?tile:gold,7)
          if(family===1)q.ring([u,1.091,z+.42],[0,1,0],.153,.065,j%2?ivory:sea,9,4)
          else q.egg([u,1.106,z+.421],[.182,.126+.101*(family===2?1:0),.181],j%2?flag:gold,8,5)
        }
      }
      for(const side of [-1,1]){
        box(q,x+side*1.393,1.824,z+.184,.102,3.622,.141,cedar)
        q.beam([x+side*1.393,2.423,z+.174],[x+side*1.393,2.922,z+.953],.099,.099,plum)
      }
      m.sheet(8,3,(u,v)=>[x+(u-.5)*3,3.271-.361*v+.064*sin(PI*v),z+.06+v*.964],(u,v)=>tint(tile,1+u*.31-v*.31))
      box(q,x,2.872,z+1.02,3.03,.11,.108,gold)
      for(let j=0;j<7;j++)panel(q,x+(j-3)*.369,2.717,z+1.018,.331,.23,j%2?ivory:flag)
    }
  }else if(w>5.4){
    // The different household screens break the run of windows along a
    // single side street. The frame and foliage stay close to the sill.
    for(const s of [-1,1]){
      const x=s*(w+2.3)*.25,width=(w-4)*.35
      if(variant===0||variant===2){
        box(q,x,.831,z+.214,width+.213,.247,.297,tile)
        for(let i=0;i<3;i++)shoots(q,x+width*(i-1)*.321,.945,z+.227,seed+i,5)
      }else if(variant===1){
        for(let i=-3;i<4;i++)panel(q,x+width*.136*i,1.81,z+.124,.035,1.761,copper)
      }else{
        q.sheet(10,4,(u,v)=>[x+width*(u-.5),2.711-(.43+.103*sin(PI*u))*v,z+.158+.044*cos(20*u)],
          (u,v)=>tint(flag,.77+.111*cos(20*u)+.214*v))
        box(q,x,2.712,z+.137,width+.2,.08,.125,copper)
      }
    }
    if(a.levels>1&&variant!==1){
      const x=-w*.29
      for(const s of [-1,1])box(q,x+.636*s,4.484,z+.829,.033,.491,.06,ivory)
      box(q,x,4.348,z+.868,1.427,.267,.264,copper)
      for(let i=-1;i<=1;i++)shoots(q,x+i*.417,4.457,z+.873,seed+i,7)
    }
  }
}
