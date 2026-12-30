import {Draw,V,tint} from './shape.ts'
import {TAU} from './math.ts'
import {Marks,box,lathe,panel,place,plum,cedar,copper,gold,ivory,sea,dye} from './luma-draw.ts'
import type {LumaLot} from './luma-plan.ts'
import {roomFit,type Fixture} from './luma-fitout-plan.ts'
import {book,codices,drawer,glazes,hanging,jar,spool,spray} from './luma-fitout-detail.ts'
import {workshop} from './luma-fitout-work.ts'

const {sin,cos,PI}=Math
const stain=0x753d37
function mat(d:Draw,length:number,indigo:number,c:number,id:number){
  function stripe(x:number,y:number,z:number,w:number,l:number,tone:number){
    const i=d.add(V(x-w/2,y,z-l/2),tone)
    d.add(V(x-w/2,y,z+l/2),tone,0,l);d.add(V(x+w/2,y,z+l/2),tone,w,l);d.add(V(x+w/2,y,z-l/2),tone,w,0)
    d.quad(i,i+1,i+2,i+3)
  }
  stripe(0,.009,0,1.56,length,indigo)
  for(const sign of [-1,1]){
    stripe(sign*.733,.011,0,.039,length,gold)
    stripe(sign*.659,.011,0,.046,length,c)
    stripe(0,.011,sign*(length*.5-.093),1.265,.043,ivory)
    for(let i=0;i<14;i++)stripe((i-6.5)*.105,.009,sign*(length*.5+.033),.068,.067,ivory)
  }
  // A woven compass. One pale pick marks the place where the dye ran out.
  const n=6+id%3
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    const k=d.add(V(0,.012,0),gold)
    for(const [delta,r] of [[-.36,.228],[0,.536],[.36,.228]]){
      d.add(V(r*cos(a+delta),.012,r*sin(a+delta)),i===id%n?ivory:c)
    }
    d.quad(k,k+1,k+2,k+3)
  }
  d.sheet(32,1,(u,v)=>[cos(u*TAU)*(.55+.021*v),.013,sin(u*TAU)*(.55+.021*v)],gold)
  for(const side of [-1,1])for(let i=0;i<Math.floor(length/.406);i++){
    const z=-length/2+.217+.406*i
    const k=d.add(V(.626*side,.013,z-.091),ivory)
    d.add(V(.678*side,.013,z),gold)
    d.add(V(.626*side,.013,z+.091),ivory)
    d.add(V(.568*side,.013,z),c)
    d.quad(k,k+1,k+2,k+3)
  }
}

// One low, unbroken writing surface for the keepsake. No nail or trim
// projects through the contact plane used by the animated prop.
function table(b:Marks,tile:number,hue:number){
  const d=b.mass,t=b.trim
  box(d,0,.796,0,1.34,.108,1.08,cedar)
  box(t,0,.731,0,1.336,.022,1.076,gold)
  box(d,0,.631,0,1.231,.205,.94,tile)
  // Keep the inlay on the apron, clear of each little automaton.
  for(const q of [-1,1]){
    panel(t,q*.53,.792,.541,.193,.042,hue)
    panel(t,q*.53,.792,.543,.066,.023,ivory)
  }
  for(const s of [-1,1]){
    drawer(t,s*.298,.623,.468,.573,.172,hue)
    box(d,s*.493,.309,0,.106,.61,.82,stain)
    box(t,s*.493,.06,0,.164,.108,.917,copper)
    box(t,s*.493,.484,0,.133,.048,.864,hue)
    panel(t,s*.506,.321,.411,.042,.298,gold)
  }
  box(d,0,.238,0,.998,.082,.095,copper)
}

function shelves(b:Marks,w:number,depth:number,seed:number,tile:number){
  const d=b.mass,t=b.trim,z=depth/2
  const tiers=seed%3===0?5:4,h=.406*tiers+.182
  box(d,0,h/2,-z+.026,w,h,.052,tile)
  for(const s of [-1,1])box(d,s*(w/2-.033),h/2,0,.066,h,depth,stain)
  for(let i=0;i<=tiers;i++){
    const y=.128+.406*i
    box(d,0,y,0,w,.054,depth,cedar)
    box(t,0,y+.011,z-.006,w,.015,.014,copper)
    if(i===tiers)break
    const row=seed+i
    if(row%3===0)codices(t,0,y+.027,0,w-.22,Math.floor(w/.106),row)
    else if(row%3===1){
      const n=Math.floor(w/.35)
      for(let j=0;j<n;j++){
        const x=(j-(n-1)/2)*.33,c=glazes[(row+j)%6]
        if(seed%2===0)jar(t,x,y+.027,0,.123,.22+.082*((j+i)%2),c)
        else spool(t,x,y+.027,0,.129,.269,c)
      }
    }else{
      const width=(w-.17)*.5
      for(const s of [-1,1]){
        box(d,s*(width+.02)*.5,y+.168,0,width,.28,depth-.102,copper)
        drawer(t,s*(width+.02)*.5,y+.165,z-.048,width-.015,.226,glazes[row%6])
      }
    }
  }
  box(d,0,h+.011,0,w,.055,depth,stain)
  if(seed%2===0){
    jar(t,w*.252,h+.039,0,.136,.248,glazes[seed%6])
    spray(t,w*.252,h+.264,0,.345,gold)
  }
}

function settle(b:Marks,w:number,depth:number,c:number,tile:number,sleep:boolean){
  const d=b.mass,t=b.trim
  const z=depth/2
  box(d,0,.222,0,w-.06,.421,depth-.06,stain)
  box(t,0,.099,0,w-.04,.052,depth-.041,copper)
  box(d,0,.469,.034,w-.112,.116,depth-.114,c)
  box(t,0,.479,z-.022,w-.111,.014,.011,ivory)
  for(const q of [-1,1]){
    box(d,q*(w/2-.043),.527,0,.086,.333,depth,tile)
    const side=q*(w/2-.307)
    if(q<0||!sleep){
      // Stuffed cushions bow open between the corner ties.
      const base=side+.029*q
      t.egg([base,.685,-.081],[.207,.172,.115],(u,v)=>tint(c,.75+.32*v),12,7,undefined,p=>{
        p.x+=.015*q*p.y
        p.z-=p.y*.35
      })
      for(const i of [-1,1])t.egg([base+i*.106,.685,.013],[.022,.022,.011],gold,6,3)
      t.ring([base,.685,.027],[0,.33,1],.063,.007,ivory,12,3)
    }
    box(d,q*(w/2-.063),.534,-z+.042,.103,1.058,.083,stain)
  }
  box(d,0,.821,-z+.042,w,.108,.084,copper)
  for(const q of [-1,1])d.beam([q*(w*.5-.171),.498,-z+.045],[q*(w*.5-.237),.82,-z+.045],.043,.052,cedar)
  if(sleep){
    // Occupied alcove behind the street work, screened at the pillow.
    box(d,w*.097,.572,.04,w*.593,.103,depth-.133,tile)
    for(let i=0;i<5;i++)box(t,w*.217+i*.053,.627,.042,.027,.008,depth-.143,i===2?gold:c)
    for(const s of [-1,1])box(d,-w/2+.045,1.179,s*(z-.041),.081,2.339,.081,copper)
    box(d,-w/2+.045,2.348,0,.085,.067,depth,gold)
    t.sheet(8,3,(u,v)=>[-w/2+.065+.036*sin(u*TAU*3),.577+v*1.76,(u-.5)*(depth-.182)],
      (u,v)=>tint(tile,.66+.27*v+.12*cos(u*TAU*3)))
  }
}

function chest(b:Marks,w:number,depth:number,id:number,tile:number){
  const d=b.mass,t=b.trim
  box(d,0,.351,0,w-.064,.676,depth-.082,stain)
  box(d,0,.702,0,w,.084,depth,copper)
  for(let j=0;j<3;j++){
    const n=w>1.3?3:2
    for(let i=0;i<n;i++)drawer(t,(i-(n-1)/2)*(w-.09)/n,.171+.184*j,depth/2-.046,(w-.14)/n,.165,tile)
  }
  for(let i=0;i<3;i++)book(t,-w*.236+i*.012,.744+i*.078,0,.374,.078,glazes[(i+id)%6])
  jar(t,w*.246,.744,0,.149,.287,tile)
  spray(t,w*.246,1,0,.453,0xd5cf6e)
}

function nursery(b:Marks,w:number,depth:number,id:number){
  const d=b.mass,t=b.trim
  box(d,0,.3,0,w-.097,.588,depth-.072,sea)
  box(t,0,.508,0,w-.058,.041,depth-.052,gold)
  box(d,0,.628,0,w,.078,depth,copper)
  lathe(t,0,.667,0,[[.211,0],[.291,.266],[.276,.332],[.229,.332],[.223,.281],[0,.281]],
    (u,v)=>v>.7?plum:v>.43?ivory:glazes[id%6],12)
  spray(t,0,.934,0,.696,0xcadb67)
  spray(t,0,.934,0,.46,0xffc452)
  for(const s of [-1,1]){
    t.stroke([[0,.971,0],[s*.126,1.431,0],[s*.166,1.756,.051]],.012,0x387348,4,4)
    for(let j=0;j<5;j++){
      const a=j*TAU/5
      t.egg([s*.166+.06*sin(a),1.756+.064*cos(a),.056],[.048,.05,.039],ivory,6,3)
    }
    t.egg([s*.166,1.756,.082],[.045,.045,.03],gold,7,3)
  }
}

/** Append to the caller's local batches only when this shop is streamed. */
export function fitout(b:Marks,a:LumaLot,id:number){
  const [,,tile,c]=dye[a.colour]
  mat(b.trim,Math.min(a.d-1.32,8.46),tile,c,id)
  for(const [i,p] of roomFit(a,id).entries()){
    place(b,p.x,p.z,-p.face*PI/2,()=>fixture(b,p,id,i,tile,c))
  }
  const w=Math.min(1.68,a.w/2-1.97)
  if(w>.48)for(const s of [-1,1]){
    if(id%5===0&&a.d>6||id%5===1&&s>0||id%5===2&&s<0)continue
    const x=(1.514+w*.5)*s,z=-a.d/2+.345
    place(b,x,z,0,()=>hanging(b.trim,w,s>0?tile:c,s<0?ivory:gold,id+(s>0?1:0)))
  }
}

function fixture(b:Marks,p:Fixture,id:number,index:number,tile:number,c:number){
  const seed=id+index*7
  switch(p.kind){
    case 'keepsake':return table(b,tile,c)
    case 'bench':return workshop(b,id,tile,c)
    case 'shelf':return shelves(b,p.d,p.w,seed,tile)
    case 'settle':case 'rest':return settle(b,p.d,p.w,c,tile,p.kind==='rest')
    case 'chest':return chest(b,p.d,p.w,seed,tile)
    case 'nursery':return nursery(b,p.d,p.w,seed)
  }
}
