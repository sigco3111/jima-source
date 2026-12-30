import {Draw,V,at,col,lance,tint} from './shape.ts'
import {joist} from './harbor-roof.ts'
import {smooth,TAU} from './math.ts'
import {Court,arc,deep,foam,honey,lantern,line,mount,oak,plum,rose,shell,straw,tide,up} from './settlement-craft.ts'

const {PI,cos,sin}=Math
const top=.96,z=-.62

// Leave a clear approach to the work surface and a place to stand by
// the rail. The collision span includes the projecting lip of the desk.
function desk(h:Court,seatX:number){
  h.rail(-.92,z,.92,z,.4)
  for(const x of [-1,1]){
    for(const dz of [-.266,.266])h.wood.beam([x,0,z+dz],[x,.90,z+dz],.093,.095,oak)
    h.wood.beam([x,.25,z-.326],[x,.25,z+.326],.106,.09,oak)
  }
  h.wood.beam([-1,.27,z],[1,.27,z],.078,.064,oak)
  h.wood.beam([-1.18,.837,z],[1.18,.837,z],.638,.156,oak)
  h.wood.beam([-1.27,top-.044,z],[1.27,top-.044,z],.806,.088,0xbf7040)
  for(const x of [-.76,0,.76]){
    h.wood.beam([x-.366,.826,z+.331],[x+.366,.826,z+.331],.062,.119,0x904535)
    h.fine.egg([x,.837,z+.371],[.063,.022,.026],honey,8,4)
  }
  // Windward dresser. Tall indigo glazing, folded linen and the yellow
  // edge of each shelf make this visible from across the fork.
  for(const x of [-1.47,1.47])h.wood.beam([x,.04,-1.506],[x,2.35,-1.506],.11,.272,oak)
  h.paint.sheet(4,2,(u,v)=>V((u-.5)*2.94,.09+2.23*v,-1.604),(_u,v)=>tint(deep,1-.44*v))
  for(const y of [.95,1.59,2.24]){
    h.wood.beam([-1.55,y-.046,-1.467],[1.55,y-.046,-1.467],.365,.092,oak)
    h.fine.beam([-1.5,y-.024,-1.276],[1.5,y-.024,-1.276],.015,.019,straw)
  }
  // The foot of the dresser is visible under the desk on the climb.
  // Four inset shutters keep spray and blown leaves off the lower shelf.
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.704
    joist(h.wood,V(x-.352,.471,-1.406),V(x+.352,.471,-1.406),.161,.788,0x683731)
    h.wood.sheet(1,2,(u,v)=>V(x+.573*(u-.5),.158+.616*v,-1.323),
      (u,v)=>tint(0xa85936,.72+.27*u+.162*Math.sin(v*PI)),(u,v)=>[v*.2,j*.193+u*.196])
    for(const y of [.14,.794])
      joist(h.wood,V(x-.314,y,-1.319),V(x+.314,y,-1.319),.05,.048,0x9b5231)
    const pull=x+(j%2===0?.232:-.232)
    line(h.fine,[[pull,.509,-1.324],[pull,.509,-1.264]],.035,straw,7)
  }
  lantern(h,seatX<0?V(2.18/3,2.908,-.882):V(-1.087,2.908,-.87),.713,.117,tide)
  // A two-place bench runs along the sheltered edge of the deck.
  h.rail(seatX,-.25,seatX,.61,.216)
  for(const end of [-.25,.61]){
    for(const side of [-1,1]){
      const x=seatX+.126*side
      h.wood.beam([x,.011,end],[x,.423,end],.085,.075,oak)
    }
  }
  h.wood.beam([seatX,.438,-.424],[seatX,.438,.786],.464,.108,oak)
  for(const end of [-.114,.483]){
    h.paint.beam([seatX,.529,end-.283],[seatX,.529,end+.283],.431,.075,seatX<0?tide:rose,up,.64)
    for(const side of [-1,1]){
      const t=end+.228*side
      h.fine.beam([seatX-.212,.529,t],[seatX+.212,.529,t],.021,.081,straw,up,.87)
    }
  }
}

function crock(d:Draw,x:number,y:number,z:number,r:number,h:number,c:number){
  const rim=y+h
  d.sheet(10,7,(u,v)=>{
    const a=TAU*u,s=r*(.56+.43*sin(v*PI*.94))
    return V(x+s*sin(a),y+v*h,z+s*cos(a))
  },(_u,v)=>tint(v===5/7||v===2/7?straw:c,.66+.47*v))
  line(d,[[x,rim-.01,z],[x,rim+.031,z]],r*.825,oak,10)
  d.egg([x,rim+.034,z],[r*.25,r*.155,r*.25],honey,6,4)
}

export function teaCounter(h:Court){
  desk(h,-2.396)
  for(const y of [.95,1.59]){
    for(let i=-4;i<=4;i++)crock(h.fine,i*.305,y,-1.442,.132,.213+h.seed()*.195,[tide,rose,foam,0xf09832,shell][(i+4+(y>1?2:0))%5])
  }
  // A quilted strip catches drips without changing the work height.
  h.fine.beam([-.594,top+.005,z],[.531,top+.005,z],.714,.009,deep)
  for(const s of [-1,1]){
    const x=s>0?.497:-.566
    h.fine.beam([x,top+.011,z-.354],[x,top+.011,z+.354],.014,.005,straw)
    for(let i=0;i<12;i++){
      const t=z-.326+i*.0548
      line(h.fine,[[x-s*.018,top+.012,t],[x-s*.037,top+.012,t+.025],[x-s*.018,top+.012,t+.05]],.003,foam,3)
    }
  }
  const rim=V(.238,top+.312,z+.074),fixture=at(h.detail,rim)
  const pot=new Draw()
  pot.egg([-.418,-.105,0],[.241,.194,.212],(_u,v)=>tint(foam,.64+v*.55),16,9)
  pot.egg([-.418,.059,0],[.161,.064,.142],deep,12,5)
  pot.egg([-.418,.128,0],[.041,.034,.041],honey,8,4)
  pot.ring([-.418,.065,0],up,.151,.009,straw,16,4)
  pot.stroke([[-.612,-.04,0],[-.722,-.012,0],[-.799,-.064,0],[-.761,-.156,0],[-.604,-.213,0]],.028,oak,6,10)
  pot.stroke([[-.224,-.148,0],[-.118,-.131,0],[-.066,-.026,0],[0,0,0]],[.076,.052,.024,.034],foam,8,9)
  line(pot,[[-.014,0,0],[.001,0,0]],.034,straw,8)
  const glaze=(a:number,y:number)=>{
    const r=Math.sqrt(1-((y+.105)/.194)**2)
    return V(-.418+.246*r*sin(a),y,.217*r*cos(a))
  }
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    for(const s of [-1,1]){
      pot.sheet(2,6,(u,v)=>glaze(a+s*(.22*v+.11*sin(v*PI)*(u-.5)*2),-.126+.088*v),u=>u===.5?tide:deep)
    }
    pot.egg(glaze(a,-.05),[.012,.012,.012],straw,6,3)
  }
  for(const y of [-.148,-.172])line(pot,arc(30,u=>glaze(u*TAU,y+.007*sin(10*u*TAU))),.005,deep,4)
  mount(fixture,pot,'paint','Celadon teapot')
  const x=rim.x,t=rim.z
  // A turned saucer has a flat top and a thin outward bevel. This keeps
  // the rim shading stable at the low grazing angle from the bench.
  h.fine.sheet(16,4,(u,v)=>{
    const k=Math.round(v*4),r=[.74,.984,1,.957,0][k],a=u*TAU
    return V(x+.197*r*sin(a),top+[.009,.016,.031,.036,.036][k],t+.167*r*cos(a))
  },(_u,v)=>tint(oak,.59+.55*v))
  h.fine.stroke([[x,top+.032,t],[x,top+.146,t]],[.074,.119],shell,14,2,1,false)
  h.fine.ring([x,top+.146,t],up,.118,.009,tide,16,4)
  const pour=new Draw()
  line(pour,[[0,0,0],[0,-.217,0]],.015,honey,6)
  const stream=mount(h.detail,pour,'paint','Falling tea',false)
  stream.position.copy(rim)
  const cup=at(h.detail,[x,top+.095,t]),tea=new Draw()
  tea.egg([0,0,0],[.095,.008,.095],0xb35522,16,4)
  mount(cup,tea,'paint','Amber infusion',false)
  const state=h.action('heights-tea','Pour tea',[-.057,1.206,t],'burble',2.75,.514,2.26,true)
  h.motion.push((time,calm)=>{
    const a=time-state.start,fall=smooth(.64,.81,a)*smooth(1.96,1.75,a)
    fixture.rotation.z=(calm?-.31:-.63)*smooth(0,.78,a)*smooth(2.63,1.77,a)
    stream.visible=fall>0
    stream.scale.set(fall,1,fall)
    const level=smooth(.71,1.81,a)*smooth(2.75,2.2,a)
    cup.position.y=top+.095+.041*level
    cup.scale.setScalar(1+.176*level)
  })
  for(const sign of [-1,1]){
    const x=.905*sign
    h.fine.egg([x,top+.023,z],[.237,.045,.237],deep,14,4)
    h.fine.ring([x,top+.047,z],up,.214,.011,straw,14,4)
    for(let i=0;i<5;i++){
      const t=sign+i*TAU/4
      const a=x+(i===4?0:.118*sin(t)),b=z+(i===4?0:.118*cos(t)),c=top+(i===4?.231:.131)
      h.fine.egg([a,c,b],[.085,.079,.085],(_u,v)=>tint(i%2?honey:rose,.57+.55*v),9,6)
      line(h.fine,[[a,c+.071,b],[a+.012,c+.102,b]],.009,oak)
      lance(h.fine,[a,c+.086,b],[a+.101*sin(t),c+.112,b+.107*cos(t)],.038,V(0,.025,0),up,0x428148,0xc2d14b,3)
    }
  }
}

// The page pivots on a stitched spine. Printed crests and the little
// islands on the reverse are carried by the same hinge as the sheet.
export function readingTable(h:Court){
  desk(h,1.946)
  const colors=[deep,rose,oak,tide,0xd58931,0x376785,0x71436d]
  for(const y of [.95,1.59]){
    let x=-1.388
    while(x<1.27){
      const w=.086+h.seed()*.103,ht=.253+.207*h.seed()
      const c=colors[Math.floor(h.seed()*colors.length)]
      h.paint.beam([x,y+ht*.5,-1.441],[x+w-.009,y+ht*.5,-1.441],.242,ht,c)
      for(const f of [.146,.209,.79])
        h.fine.sheet(1,1,(u,v)=>V(x+.009+(w-.027)*u,y+f*ht+.009*v,-1.318),straw)
      h.fine.egg([x+.5*w-.005,y+ht*.506,-1.317],[.173*w,.035,.005],honey,5,3)
      x+=w+.009
    }
  }
  const atZ=z+.052,y=top+.094
  for(const s of [-1,1]){
    const x=.84*s
    for(let i=0;i<3;i++){
      const dz=.047*sin(i*4+s)
      h.paint.beam([x-.188,top+.048+i*.09,atZ+dz],[x+.188,top+.048+i*.09,atZ+dz],.464,.087,colors[i*2+1+s])
      h.fine.beam([x-.164,top+.048+i*.09,atZ+dz+.229],[x+.164,top+.048+i*.09,atZ+dz+.229],.01,.053,shell)
    }
  }
  h.wood.beam([-.56,top+.019,atZ],[.56,top+.019,atZ],.622,.038,plum)
  function leaf(d:Draw,s:number,isTurning=false){
    const pos=(x:number,height:number,z:number)=>V(s*.513*x,height+.008*sin(PI*x),z)
      .add(isTurning?V():V(0,y,atZ))
    d.sheet(8,1,(u,v)=>pos(u,0,.56*(v-.5)),(u)=>tint(shell,.74+.3*sin(PI*.83*u)))
    // Pen lines follow the paper's curve. The illustration changes from
    // the village headland to the offshore spires as the page lifts.
    for(const side of isTurning?[1,-1]:[1]){
      const night=isTurning?side<0:s>0
      const phase=night?1.18:-.61,spread=isTurning?side:s
      const layer=(n:number)=>n*.001*side
      for(const sign of [-1,1])line(d,arc(8,u=>pos(.07+.86*u,layer(1),.24*sign)),.0018,oak,3)
      if(night){
        d.sheet(8,4,(u,v)=>pos(.053+.894*u,layer(1),-.222+.444*v),
          (_u,v)=>col(0x202c62).lerp(col(0x3c85a2),sin(PI*v)))
        if(spread<0)d.sheet(17,1,(u,v)=>{
          const a=PI*(u-.5)
          return pos(.527+cos(a)*(.109-.09*v)+.016*sin(a),layer(2),-.13+.063*sin(a))
        },straw)
        for(let i=0;i<11;i++){
          const x=.11+.781*h.seed(),z=-.185+.096*h.seed()
          if(spread<0&&Math.abs(x-.585)<.093)continue
          const k=i%3===0?.014:.007
          d.sheet(2,1,(u,v)=>pos(x+(u-.5)*k*2.82,layer(2),z+(v-.5)*k*(u===.5?1.89:.16)),shell)
        }
      }else if(spread===1){
        d.egg(pos(.657,layer(2),-.142),[.047,.001,.047],rose,16,3)
      }else{
        for(const x of [.21,.451,.646]){
          const z=-.122+.042*sin(x*24)
          line(d,[pos(x,layer(2),z-.018),pos(x+.052,layer(2),z),pos(x+.121,layer(2),z-.022)],.003,plum,3)
        }
      }
      for(let j=0;j<3;j++){
        const outline=(u:number)=>{
          const p=u*PI*spread
          return .033-(.102-.028*j)*sin(PI*u)*(.94+.52*sin(5*p+.49*j+phase)+.23*cos(8*p-.8*j))
        }
        const ink=(night?[0x81b6b2,0x31577c,0x192c56]:[0x89b3ae,0x407684,0x164758])[j]
        d.sheet(30,2,(u,v)=>pos(.08+.84*u,layer(3+j),outline(u)*(1-v)+.042*v),(_u,v)=>tint(ink,1+.34*v))
      }
      for(let j=0;j<5;j++){
        const wave=arc(15,u=>pos(.13+.735*u,layer(4),.063+j*.032+.007*sin(4*TAU*u+phase*spread+.78*j)))
        line(d,wave,.0023,night?(j%2?foam:straw):(j%2?tide:deep),3)
      }
    }
  }
  for(const s of [-1,1]){
    h.paint.beam([s*.008,y-.036,atZ],[s*.519,y-.036,atZ],.567,.066,straw)
    leaf(h.fine,s)
  }
  const hinge=at(h.detail,[0,y+.029,atZ]),page=new Draw()
  leaf(page,1,true)
  mount(hinge,page,'paint','Stitched leaf',false)
  const state=h.action('heights-atlas','Turn a page',[0,1.101,atZ],'flutter',1.05,.51,2.3,true)
  // Keep the spread open for inspection. This is a table prop, never a
  // story flag. Rewinding the scene restores the morning illustration.
  let last=-Infinity,night=false
  h.motion.push((time,calm)=>{
    if(last!==state.start){
      last=state.start
      night=Number.isFinite(last)&&!night
    }
    const progress=calm?1:smooth(0,.97,time-last)
    const turn=night?progress:1-progress
    hinge.rotation.z=PI*turn
    hinge.position.y=y+.011+.018*turn
  })
}
