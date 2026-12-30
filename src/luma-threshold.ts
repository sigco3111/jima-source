import type {Group} from 'three'
import {Draw,at,V,tint} from './shape.ts'
import type {World,Update} from './world.ts'
import {Marks,box,dye,plum,copper,cedar,gold,ivory} from './luma-draw.ts'
import {type LumaLot,type LumaScreen,screens} from './luma-plan.ts'

const {PI,sin,cos,abs}=Math

// Public shops hang short split cloths. On quieter streets the rail
// disappears into two pockets in the wall, leaving a level crossing.
export function threshold(b:Marks,a:LumaLot,gap:number,z:number,h:number,front:boolean){
  const {mass:d,trim:t}=b,[base,plaster,tile,flag]=dye[a.colour]
  const rail=front&&screens.some(p=>p.a===a)
  const y=front?2.85:2.65,span=(a.w-gap)/2
  box(d,0,(h+y)/2,z-.11,a.w,h-y,.22,plaster)
  for(const s of [-1,1]){
    const x=s*(gap+span)/2,j=s*gap/2
    box(d,x,y/2,z-.11,span,y,.22,plaster,.61)
    box(d,x,.43,z-.091,span,.86,.27,base,.52)
    box(d,x,.139,z-.09,span,.278,.285,plum)
    box(d,j,y/2,z-.101,.16,y,.34,cedar,.57)
    box(t,j,.174,z-.101,.178,.346,.359,plum)
    box(t,j,.362,z-.101,.179,.041,.366,copper)
    box(t,j,y-.219,z-.098,.176,.091,.368,tile)
  }
  box(d,0,y-.015,z-.097,gap+.51,.178,.392,plum)
  box(t,0,y+.083,z-.09,gap+.56,.034,.408,copper)
  box(d,0,-.032,z-.04,gap,.075,.66,rail?plum:copper)
  // Worn centre of the sill and the brass inlay visible from either side.
  box(t,0,.005,z-.08,gap*.62,.004,.586,0xeebb84)
  for(let i=0;i<5;i++){
    const u=.48*cos(i*5.31+a.x)
    box(t,u,.008,z-.093+.169*sin(i),.077+.043*sin(a.z+i),.002,.007,cedar)
  }
  for(const s of [-1,1])box(t,0,.007,z-.05+s*.232,gap,.004,.026,gold)
  if(rail){
    box(t,0,.008,z-.12,gap,.006,.063,plum)
    for(const s of [-1,1])box(t,0,y-.118,z-.12+s*.086,gap+.117,.09,.057,copper)
    return
  }
  const count=front?3+a.roof:3
  const style=(a.colour+a.roof)%3
  for(let k=0;k<count;k++){
    const cloth=(u:number,v:number)=>{
      const sag=style===0?.076*sin(PI*u):style===1?.035*cos(PI*2*u):.12*(.5-abs(2*u-1))
      const drop=front?.385+.065*sin(k*1.89):.306
      return V(gap*.91*((k+.02+u*.96)/count-.5),y-.066-v*(drop+sag),
        z-.089+.039*sin(3*PI*u+v)+.097*v*v)
    }
    const c=k%2?(style?tile:ivory):(front?flag:tile)
    // Weave a brass stripe into the pleat so it reads from both streets.
    const dyeing=(u:number,v:number)=>tint(c,.61+.36*v+.104*sin(PI*3*u))
    d.sheet(6,2,(u,v)=>cloth(u,v*.744),dyeing)
    d.sheet(6,1,(u,v)=>cloth(u,.744+.085*v),k%2?ivory:gold)
    d.sheet(6,1,(u,v)=>cloth(u,.829+.171*v),dyeing)
  }
}

function leaf(c:Group,p:LumaScreen,s:number){
  const g=at(c),d=new Draw(),u=p.half,h=2.763
  const [base,,tile,flag]=dye[p.a.colour]
  box(d,0,h/2,0,u,h,.068,plum)
  box(d,0,.48,0,u-.124,.771,.086,tile)
  box(d,0,1.792,0,u-.124,1.69,.086,0xffdfa0)
  for(let i=0;i<4;i++)box(d,(i-1.5)*u*.179,1.792,0,.032,1.69,.103,cedar)
  for(let i=0;i<6;i++)box(d,0,.991+i*.291,0,u-.06,.036,.104,copper)
  box(d,0,.912,0,u,.083,.115,flag)
  box(d,0,.189,0,u-.129,.074,.103,base)
  box(d,-s*(u/2-.108),1.28,0,.102,.447,.122,plum)
  box(d,-s*(u/2-.108),1.28,0,.042,.291,.138,gold)
  d.build(g,'paint',false)
  return g
}

/** A pair slides into the wall thickness. Crossing during a closing
 * stroke releases the latch before either leaf can touch the visitor. */
export function sliding(w:World,city:Group,p:LumaScreen,reduced:()=>boolean):Update{
  const root=at(city,[p.x,0,p.z]),anchor=at(root,[0,1.38,0])
  root.name=p.a.name+' · screens'
  const right=leaf(root,p,1),left=leaf(root,p,-1)
  const occupied=()=>abs(w.camera.position.z-p.z)<.53&&abs(w.camera.position.x-p.x)<p.half+.28
  const action={
    anchor,radius:.74,reach:2.72,label:'',
    enabled:()=>root.visible&&abs(w.camera.position.x-p.x)<p.half+.28&&p.split===p.target&&(!p.target||!occupied()),
    use(){
      if(!action.enabled())return
      p.target=1-p.target
      w.sound('flutter',anchor.getWorldPosition(V()))
    }
  }
  w.addAction(action)
  return (_time,dt,eye)=>{
    root.visible=abs(eye.x-p.x)<48&&abs(eye.z-p.z)<48
    if(!p.target&&occupied()){
      if(p.split>0)p.target=1
      // A save restored exactly across a closed rail also releases it.
      else if(abs(eye.z-p.z)<.27)p.target=p.split=1
    }
    const remain=p.target-p.split
    if(remain)p.split+=Math.sign(remain)*Math.min(abs(remain),dt*(reduced()?5.8:1.95))
    if(root.visible){
      anchor.name=action.label=p.target?'Close the screens':'Open the screens'
      right.position.x=(.5+p.split)*p.half
      left.position.x=-right.position.x
    }
  }
}
