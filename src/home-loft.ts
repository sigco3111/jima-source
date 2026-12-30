import {Draw,V,col,lance,tint,type Hue} from './shape.ts'
import {mix,random} from './math.ts'
import {homeStairsPlan,slabDepth,upperLevel,upperWindows,upperHead,upperSill,rearLoft,rearLoftX,rearLoftHalf,
  balconyDoor,balconyHead} from './home-plan.ts'

type Palette={oak:number,dark:number,pale:number,wall:number,rail:number,deep:number,
  opal:number,lining:number,clay:number}
const {abs,sin,cos,exp,PI}=Math
const brass=0xe7ae52,lo=upperLevel,soffit=lo-slabDepth,ceiling=5.92

// Each half of the balcony screen has two sliding leaves. They nest one
// behind the other to either side for the day. The narrowest return, in
// the nursery, still fits the folded screen without covering its window.
function pocket(id:number,wood:Draw,finish:Draw,c:Palette){
  const normal=V(0,0,-1),w=balconyDoor/2
  for(const s of [-1,1])for(const i of [0,1]){
    const start=balconyDoor+.027+(1-i)*.025
    const p=(u:number,v:number,d=0)=>V(s*(start+w*u),mix(lo+.019,balconyHead-.016,v),4.328-.063*i-d)
    const pole=(u:number,hue:Hue,depth=.012)=>wood.beam(p(u,0),p(u,1),.04,depth,hue,normal,.36)
    finish.sheet(4,7,(u,v)=>p(u,v),(u,v)=>tint(v<.286?c.rail:c.wall,.709+.252*sin(PI*u)*sin(PI*v)))
    pole(.044,c.oak,.043)
    pole(.956,c.deep,.043)
    for(const v of [0,.263,.292,.879,1]){
      wood.beam(p(0,v),p(1,v),v===.263?.074:.037,.036,c.oak,normal)
    }
    for(const u of [.25,.5,.75])finish.beam(p(u,.306,.008),p(u,.87,.008),.012,.01,c.rail,normal)
    if(i===0)continue
    const edge=(u:number,v:number,d:number)=>p(u,v,.012+d)
    const crest=(u:number,v:number)=>{
      const t=2*PI*u,r=1+.17*cos([8,12,5,6][id]*t)
      return edge(.5+.326*v*r*cos(t),.147+.058*v*r*sin(t),.01*(1-v))
    }
    finish.sheet(48,3,crest,(_,v)=>tint(c.opal,.545+.532*v))
    finish.ring(p(.5,.147,.023),normal,.052,.008,brass,20,5)
    finish.egg(p(.5,.147,.032),[.026,.026,.007],c.lining,8,5)
    // A recessed pull and brass striker. The lowest rail stays flush to
    // the threshold so a foot can pass through the full opening.
    finish.egg(p(.219,.45,.021),[.038,.098,.014],brass,10,6)
    finish.egg(p(.219,.45,.029),[.026,.084,.012],c.deep,10,6)
    for(const v of [.066,.952])finish.beam(p(.017,v,.025),p(.178,v,.025),.047,.012,brass,normal)
  }
  for(const z of [4.328,4.265]){
    wood.beam([-1.351,balconyHead+.037,z],[1.351,balconyHead+.037,z],.047,.065,c.dark)
    finish.beam([-1.364,lo+.0004,z],[1.364,lo+.0004,z],.019,.002,brass)
  }
}

// The glow comes through a ribbed shade, made like a scallop, a watch
// lens, a whorl of leaves or a folded fan. Keep 2.14 m of clear headroom.
function rosette(id:number,wood:Draw,finish:Draw,lamps:Draw,c:Palette){
  const n=[8,12,5,6][id],r=[.418,.364,.431,.406][id],z=1.335,down=V(0,-1,0)
  const lip=(t:number)=>r*(.91+.09*cos(n*t))
  const point=(t:number,v:number)=>V(lip(t)*cos(t)*v,ceiling-.219+.128*v*v,z+lip(t)*sin(t)*v)
  const steps=n*6
  wood.ring([0,ceiling-.101,z],down,r+.055,.049,c.deep,steps,6)
  finish.ring([0,ceiling-.118,z],down,r+.059,.033,brass,steps,6)
  wood.egg([0,ceiling-.073,z],[r+.029,.066,r+.029],c.dark,steps,5)
  lamps.sheet(steps,5,(u,v)=>point(u*PI*2,v),
    (u,v)=>tint(0xffdb99,.96+.192*cos(u*n*PI*2)+.09*v))
  for(let i=0;i<n;i++){
    const t=2*PI*(i+.5)/n
    finish.stroke([.116,.39,.68,1.18].map(v=>point(t,v)),[.023,.01,.011,.02],c.rail,5,5)
  }
  finish.egg([0,ceiling-.214,z],[.067,.024,.067],brass,12,4)
}

// The structural bay between the two sashes belongs to the person at
// the window. A shallow fitted light leaves the way around the bed open.
function bayLight(id:number,side:number,wood:Draw,finish:Draw,lamps:Draw,c:Palette){
  const n=V(-side,0,0)
  const p=(u:number,y:number,d=.072)=>V(side*(3.6-d),lo+1.57+y,side*u)
  const beam=(x:number,y:number,u:number,v:number,d:number,w:number,tone:Hue)=>
    wood.beam(p(x,y,d),p(u,v,d),w,.043,tone,n,.28)
  const pearl=(x:number,y:number,w:number,h:number,d=.123)=>
    lamps.egg(p(x,y,d),[.027,h,w],0xffcd79,12,6)
  // Spring the cross timbers from the wall below the high rail.
  for(const s of [-1,1]){
    const brace=[p(.156*s,-.38,.019),p(.192*s,.39,.026),p(.33*s,.561,.026),p(.639*s,.718,.035)]
    wood.stroke(brace,[.005,.047,.054,.03],c.oak,7,10)
    finish.stroke(brace.map(q=>q.addScaledVector(n,.042)),.01,brass,5,10)
  }
  beam(0,.736,0,-.852,.02,.121,c.deep)
  if(side!==(id===2?-1:1)){
    // A small pier light is visible from the opposite side of the room.
    beam(0,.31,0,-.346,.059,.184,c.rail)
    finish.ring(p(0,0,.101),n,.139,.019,brass,20,6)
    pearl(0,0,.109,.126)
    return
  }
  if(id===0){
    // Nao's fan of shallow shells is tied to a single red coral bead.
    for(let j=-4;j<=4;j++){
      const t=j*.299,v=.616-.011*j*j
      const tip=p(v*sin(t),v*cos(t)-.28,.088)
      lance(finish,p(0,-.281,.113),tip,.071,[0,.007,.013],n,c.lining,c.pale)
      pearl(.89*v*sin(t),.89*v*cos(t)-.28,.018,.026)
    }
    finish.ring(p(0,-.252,.139),n,.089,.019,brass,20,6)
    pearl(0,-.252,.072,.071,.152)
  }else if(id===1){
    // Isao's brass night dial. The lower half is blue glass.
    finish.sheet(48,5,(u,v)=>p(.39*v*cos(PI*2*u),.39*v*sin(PI*2*u),.081),
      (u,v)=>tint(u>.5?c.rail:c.opal,.746+.254*v))
    finish.ring(p(0,0,.088),n,.412,.038,c.deep,36,6)
    finish.ring(p(0,0,.097),n,.371,.011,brass,36,5)
    for(let i=0;i<12;i++){
      const angle=i*PI/6
      pearl(.312*cos(angle),.312*sin(angle),.017,.017,.11)
    }
    beam(-.21,-.153,.227,.164,.135,.032,c.lining)
    pearl(0,0,.072,.072,.155)
  }else if(id===2){
    // An espalier fitted to the central post, with dewdrop buds.
    for(const s of [-1,1]){
      const stem=[p(0,-.29),p(.318*s,-.208),p(.441*s,.072),p(.233*s,.311),p(.095*s,.314)]
      wood.stroke(stem,[.038,.029,.022,.016,.008],c.rail,7,16)
      for(let i=1;i<4;i++)lance(finish,stem[i],stem[i].clone().add(V(-.023*side,.116,side*s*.141)),
        .046,[0,.033,0],n,c.deep,c.opal)
      pearl(.103*s,.283,.042,.074)
    }
    pearl(0,.004,.073,.133)
    beam(-.226,-.317,.226,-.317,.08,.088,c.lining)
  }else{
    // A test of the sailmaker's two cuts, taken off the loom at dusk.
    beam(0,-.378,0,.468,.099,.047,c.oak)
    beam(-.41,-.241,.41,-.241,.097,.053,c.rail)
    for(const s of [-1,1]){
      finish.sheet(9,8,(u,v)=>p(s*(.036+.414*(1-v)*u),mix(-.21,s>0?.395:.217,v),
        .101+.048*sin(PI*u)*(1-v)),(u,v)=>tint(s>0?c.pale:c.lining,.783+.226*sin(u*PI)+.109*v))
    }
    pearl(0,.447,.043,.044)
  }
}

/** The platform, its underside and the joists all stop at the same four
 * trimmers. A single, uncovered slot runs from the foot of the stairs to
 * the last tread. No cover planes or depth masks cross this opening. */
export function homeLoft(id:number,wood:Draw,finish:Draw,lamps:Draw,c:Palette){
  const {bottomX,topX,z,width}=homeStairsPlan[id]
  const a=Math.min(bottomX,topX),b=Math.max(bottomX,topX),back=z-width/2,front=z+width/2
  const shade=col(c.dark).lerp(col(c.rail),.35),seed=random(812+id)
  const platform=(l:number,r:number,s:number,e:number)=>{
    // The ground-floor ceiling has thin slices of bleached cedar
    // between its beams, to scatter the light from the tall windows.
    wood.sheet(4,4,(u,v)=>[mix(l,r,u),soffit,mix(s,e,v)],
      (u,v)=>tint(c.wall,.724+.132*sin(u*PI)*sin(v*PI)),
      (u,v)=>[mix(s,e,v)*.39,mix(l,r,u)*2])
    wood.sheet(1,1,(u,v)=>[mix(l,r,u),lo-.009,mix(s,e,v)],c.dark)
    const rows=Math.max(1,Math.round((e-s)/.208))
    for(let i=0;i<rows;i++){
      const za=mix(s,e,i/rows),zb=mix(s,e,(i+1)/rows)
      const amber=col(c.clay).lerp(col(c.pale),.282+seed()*.236),offset=seed()*2
      wood.sheet(Math.max(2,Math.round((r-l)/.46)),4,(u,v)=>
        [mix(l,r,u),lo-(v===0||v===1?.008:0),mix(za,zb,v)],(u,v,p)=>{
        const rim=1-.363*exp(-5*(3.6-abs(p.x)))-.378*exp(-5*(4.4-abs(p.z)))
        return tint(amber,rim*(v===0||v===1?.58:v===.25?1.085:1))
      },(u,v)=>[u*(r-l)*.35+offset,v*.214+offset],true)
    }
  }
  platform(-3.6,3.6,front,4.4)
  platform(-3.6,3.6,-4.4,back)
  platform(-3.6,a,back,front)
  platform(b,3.6,back,front)
  for(const y of [front,back]){
    wood.sheet(1,1,(u,v)=>[mix(a,b,u),mix(soffit,lo,v),y],shade)
  }
  for(const x of [a,b]){
    wood.sheet(1,1,(u,v)=>[x,mix(soffit,lo,v),mix(back,front,u)],c.oak)
  }
  for(const p of [front+.055,-1.417,0,1.417,2.845,4.29]){
    wood.beam([-3.58,soffit-.044,p],[3.58,soffit-.044,p],.108,.086,c.oak)
    finish.beam([-3.595,soffit-.087,p],[3.595,soffit-.087,p],.036,.008,c.pale)
  }
  // Stained lintels on the upper floor follow the exterior glass schedule.
  // Exterior panes can therefore show the actual island and balcony.
  const windows=upperWindows[id]
  const wall=(x:number,z:number,nx:number,nz:number,run:number,spans:[number,number][])=>{
    const p=(u:number,y:number,d=0)=>V(x+u*nz+nx*d,y,z-u*nx+nz*d),normal=V(nx,0,nz)
    const panel=(l:number,r:number,bot:number,top:number)=>{
      if(r<=l)return
      finish.sheet(5,6,(u,v)=>p(mix(l,r,u),mix(bot,top,v)),(u,v)=>
        tint(c.wall,.962-.164*exp(-9*(1-v))-.252*exp(-10*v)-.123*exp(-13*Math.min(u,1-u))))
    }
    // Jambs and sills return to the exterior wall. Leave the backs of the
    // interior mouldings proud of that face, including their chamfers.
    const bevel=.24,barDepth=.027,postDepth=.031,standOff=.007
    const bar=(l:number,r:number,h:number,w:number,tone:Hue,d=barDepth+standOff,g=wood)=>
      g.beam(p(l,h,d),p(r,h,d),w,barDepth*2,tone,normal,bevel)
    const post=(u:number,y0:number,y1:number,w:number,tone:Hue,d=postDepth+standOff)=>
      wood.beam(p(u,y0,d),p(u,y1,d),w,postDepth*2,tone,normal,bevel)
    let end=-run
    for(const [centre,half] of spans){
      const door=nz<0&&centre===0||nz>0&&centre===rearLoftX
      const bot=door?lo:upperSill,head=door?balconyHead:upperHead
      const l=centre-half,r=centre+half
      panel(end,l,lo,ceiling)
      if(!door)panel(l,r,lo,bot)
      panel(l,r,head,ceiling)
      // Return the opening exactly to the back bevel on each trim piece.
      // At both ends the wood shares an edge, never a face. Leaving this
      // strip bare showed a sliver of plaster at oblique angles.
      for(const side of [-1,1]){
        wood.sheet(1,1,(u,v)=>p(centre+side*half,mix(bot,head,u),
          (standOff+postDepth*bevel)*v),c.dark,undefined,side>0)
        if(side<0&&door)continue
        wood.sheet(1,1,(u,v)=>p(mix(l,r,u),side<0?bot:head,
          (standOff+barDepth*bevel)*v),side<0?c.oak:c.rail,undefined,side<0)
      }
      post(l-.043,bot-.008,head+.008,.086,c.dark)
      post(r+.043,bot-.008,head+.008,.086,c.dark)
      bar(l-.104,r+.104,head+.048,.096,c.rail)
      bar(l-.127,r+.127,head+.102,.029,c.pale,.052)
      if(!door){
        bar(l-.107,r+.107,bot-.048,.096,c.oak)
        bar(l-.13,r+.13,bot-.018,.034,c.pale,.074)
      }
      end=r
    }
    panel(end,run,lo,ceiling)
    const base=(l:number,r:number)=>{
      const splits=Math.ceil((r-l)/.265)
      for(let j=0;j<splits;j++){
        const q=mix(l,r,j/splits),s=mix(l,r,(j+1)/splits)
        const tone=col(c.deep).lerp(col(c.rail),.696+.274*seed())
        wood.sheet(3,2,(u,v)=>p(mix(q,s,u),lo+.132+.577*v,u===0||u===1?.004:.012),
          (u,v)=>tint(tone,(u===0||u===1?.667:1)*(.837+.193*v)),(u,v)=>[v*.39+j*.13,u*.22])
      }
      bar(l,r,lo+.696,.058,c.oak,.014)
      bar(l,r,lo+.668,.014,brass,.025,finish)
      bar(l,r,lo+.079,.148,c.deep,.017)
      bar(l,r,lo+.148,.041,c.rail,.039)
      bar(l,r,lo+.171,.014,brass,.049,finish)
    }
    if(nz<0){base(-run,-balconyDoor-.021);base(balconyDoor+.021,run)}
    else if(nz>0&&rearLoft(id))base(rearLoftX+rearLoftHalf+.021,run)
    else base(-run,run)
    bar(-run,run,ceiling-.044,.091,c.deep,.014)
    bar(-run,run,ceiling-.102,.031,c.pale,.038)
    // One solid corner post shared by adjacent linings. Both runs of
    // moulding disappear inside it without laying faces on the lining.
    if(nx)for(const s of [-1,1]){
      const u=(run-.052)*s
      wood.beam(p(u,lo-.008,.052),p(u,ceiling+.008,.052),.123,.123,c.rail,normal,.24)
    }
  }
  for(const s of [-1,1]){
    wall(3.6*s,0,-s,0,4.4,[[-2.22,windows.side],[2.22,windows.side]])
    bayLight(id,s,wood,finish,lamps,c)
  }
  wall(0,-4.4,0,1,3.6,rearLoft(id)?[[rearLoftX,rearLoftHalf],[0,windows.rear]]:[[0,windows.rear]])
  wall(0,4.4,0,-1,3.6,[[-2.39,windows.front],[0,balconyDoor],[2.39,windows.front]])
  wood.sheet(12,12,(u,v)=>[7.2*u-3.6,ceiling,8.8*v-4.4],tint(c.wall,.87),
    (u,v)=>[u*2.52,v*13.2])
  for(const z of [-3.978,-2.65,-1.326,0,1.335,2.664,3.986]){
    wood.beam([-3.58,ceiling-.029,z],[3.58,ceiling-.029,z],.081,.066,c.oak)
    finish.beam([-3.57,ceiling-.065,z],[3.57,ceiling-.065,z],.027,.009,c.pale)
  }
  for(const x of [-2.448,-1.224,1.224,2.448]){
    wood.beam([x,ceiling-.053,-4.39],[x,ceiling-.053,4.39],.124,.099,c.rail)
    finish.beam([x,ceiling-.107,-4.39],[x,ceiling-.107,4.39],.042,.012,c.oak)
  }
  rosette(id,wood,finish,lamps,c)
  pocket(id,wood,finish,c)
}
