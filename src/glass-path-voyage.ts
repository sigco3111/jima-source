import {Draw,V,at,tint,col,material} from './shape.ts'
import {line,mount,arc,up,face} from './settlement-craft.ts'
import {smooth,TAU} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import type {Group} from 'three'

const {sin,cos,PI,abs}=Math
const coral=0xec6846,cedar=0xc47043,oak=0x72333d,brass=0xf3ae58,cream=0xffe3a5
const lapis=0x143455,water=0x177287,foam=0x68ccc3,jade=0x44a893,pearl=0xaffff1

function book(root:Group,d:Draw){
  const y=1.076,z=-4.22,ink=new Draw()
  d.stroke([[0,.02,z],[0,y-.14,z]],[.43,.22,.17,.19,.39],oak,10,8)
  d.ring([0,.14,z],up,.345,.045,brass,16,5)
  d.beam([-.44,.911,z],[.44,.911,z],.44,.083,cedar)
  d.beam([-.42,.972,z],[.42,.972,z],.559,.091,oak,[0,1,.17])
  const page=(side:number,u:number,v:number)=>
    V(side*(u*.396+.007),y+.051*sin(u*PI)-.091*(v-.5),z+.553*(v-.5))
  for(const s of [-1,1]){
    const a=page(s,0,0),b=page(s,0,1)
    d.sheet(14,2,(u,v)=>page(s,u,v).add(V(.016*s,-.059,.043*(v-.5))),coral)
    d.sheet(14,2,(u,v)=>page(s,u,v),cream)
    d.sheet(14,1,(u,v)=>page(s,u,1).addScaledVector(up,-v*.05),0xe5b570)
    d.sheet(1,2,(u,v)=>page(s,1,v).addScaledVector(up,-u*.05),0xffd893)
    line(d,[a,b],.018,brass)
    for(let j=0;j<8;j++){
      if(s<0&&j<4)continue
      const v=.19+.082*j
      line(d,arc(8,t=>page(s,.13+t*(j%3===0?.49:.73),v+.011*sin(t*45+j))
        .addScaledVector(up,.003)),.004,oak,3)
    }
  }
  // A drawing of the mast in its new place, and a faded ribbon marking this page.
  const g=(u:number,v:number)=>page(-1,u,v).addScaledVector(up,.006)
  line(d,[g(.2,.3),g(.5,.116),g(.8,.3)],.013,coral)
  line(d,[g(.28,.28),g(.28,.417),g(.73,.417),g(.73,.28)],.007,oak)
  line(d,[[0,y-.025,z],[0,y-.039,z+.233],[.01,1,z+.32],[.034,.83,z+.337]],.028,coral)
  ink.egg([.034,.811,z+.337],[.055,.069,.024],0xffc867,9,6)
  ink.egg([.034,.811,z+.356],[.022,.034,.011],pearl,7,4)
  const seal=material('sun')
  mount(root,ink,seal,'The schoolhouse bookmark',false,false)
  return seal
}

// The foremast is one rigid member. Reef the sail first, then lower
// the spar across two rising gables. The brass cap remains at the eave.
function lanternShip(root:Group,lit:ReturnType<typeof material>){
  const model=at(root,[0,1.036,-5.8]),boat=new Draw(),lantern=new Draw()
  model.name='The first school'
  const hull=(u:number,h:number,s:number)=>{
    const x=2*u-1,k=Math.pow(Math.max(0,1-x*x),.65)
    return V((1.06+.22*h)*x,.325*h+.169*x**4,s*.399*(.22+.78*h)*k)
  }
  for(const s of [-1,1]){
    boat.sheet(20,7,(u,v)=>hull(u,v,s),(u,v)=>tint(v<.46?oak:coral,.77+v*.4))
    for(const [v,r,c] of [[.48,.024,brass],[1,.037,cream]])line(boat,arc(20,u=>hull(u,v,s)),r,c)
    for(let j=-4;j<=4;j++){
      const p=hull(.5+.088*j,.75,s)
      boat.ring(p,face,.045,.011,oak,10,4)
      lantern.egg(p,[.034,.036,.035],0xffd275,7,3)
    }
  }
  boat.sheet(20,2,(u,v)=>hull(u,1,2*v-1),cedar)
  line(boat,[[-1.24,.49,0],[-1.32,.63,0],[-1.11,.57,0]],.038,brass)
  line(boat,[[1.12,.43,0],[1.27,.51,0],[1.31,.72,0]],.038,brass)
  for(const x of [-.82,.82]){
    line(boat,[[x,.33,0],[x,.93,0]],.047,oak)
    boat.egg([x,.918,0],[.077,.076,.074],brass,9,5)
  }
  mount(model,boat,lit,'Planked brig and pivots',false)
  mount(model,lantern,'sun','Cabin lanterns',false,false)
  const arm=at(model,[.82,.918,0]),pole=new Draw()
  line(pole,[[0,0,0],[0,1.64,0]],.041,brass)
  pole.egg([0,1.64,0],[.064,.083,.066],0xffd77c,9,5)
  for(const y of [.13,1.27,1.46])pole.ring([0,y,0],up,.042,.014,oak,10,4)
  mount(arm,pole,lit,'Foremast and ridge beam',false)
  const cloth=at(arm),sails=new Draw()
  const wind=(u:number,v:number)=>V(-.052-(1.537-.245*v)*u-.212*sin(v*PI),
    .008+1.31*v-.142*sin(u*PI)-.082*u,.2*sin(PI*u)*sin(PI*v))
  sails.sheet(20,14,wind,(u,v)=>tint(v<.08||u>.93||v>.92?coral:0xffeec6,1-.105*cos(u*TAU*6)))
  for(let j=0;j<=6;j++)line(sails,arc(14,v=>wind(j/6,v)),.006,brass,3)
  for(const v of [0,1])line(sails,arc(15,u=>wind(u,v)),.021,oak)
  line(sails,[wind(1,1),[0,1.55,0],wind(0,1)],.012,brass)
  line(sails,[wind(1,0),[-.82,-.54,0],[0,1.47,0]],.009,cream)
  sails.sheet(8,6,(u,v)=>V(.069+.305*u*(1-v),-.238+v*1.433-.077*sin(u*PI),-.07*sin(v*PI)),coral)
  sails.sheet(10,2,(u,v)=>V(-.665*u,1.536+sin(TAU*u)*.049+.103*(v-.5)*(1-u),.077*sin(PI*u)),coral)
  // Echo the brass sun on the lintel in the weave of the linen.
  sails.sheet(24,1,(u,v)=>wind(.47+.117*v*cos(u*TAU),.53+.129*v*sin(u*TAU))
    .add(V(0,0,.008)),0xffae3d)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    sails.sheet(1,1,(u,v)=>{
      const r=.137+v*(i%2?.049:.091),b=a+(u-.5)*.37*(1-v)
      return wind(.47+r*sin(b),.53+1.1*r*cos(b)).add(V(0,0,.008))
    },coral)
  }
  const sail=mount(cloth,sails,lit,'Reefing linen',false)
  const school=at(model,[0,.341,0]),walls=new Draw(),light=new Draw()
  walls.beam([-.74,.191,0],[.74,.191,0],.64,.372,cream)
  for(const s of [-1,1]){
    walls.sheet(1,1,(u,v)=>[.74*s,.358+.21*v,.32*(2*u-1)*(1-v)],cedar)
    for(let j=-3;j<=3;j++){
      const x=j*.211
      walls.beam([x,.163,s*.325],[x,.326,s*.325],.168,.027,oak)
      light.beam([x,.169,s*.34],[x,.296,s*.34],.131,.012,j===0?pearl:0xffcf70)
    }
  }
  mount(school,walls,lit,'A school on the old deck',false)
  mount(school,light,'sun','Light at the desks',false,false)
  const eaves=at(model,[0,.923,0]),roof=new Draw()
  for(const s of [-1,1]){
    const tile=(u:number,v:number)=>V((u-.5)*1.71,-v*.276+.072*v**4+.039*(2*u-1)**4,s*.478*v)
    roof.sheet(18,6,tile,(u,v)=>tint(s===1?water:jade,.88+.15*v+.17*cos(u*TAU*9)))
    line(roof,arc(18,u=>tile(u,1)),.025,brass)
    for(let i=0;i<=9;i++)line(roof,arc(5,v=>tile(i/9,v)),.012,jade)
  }
  mount(eaves,roof,lit,'Unfolding copper roof',false)
  return (t:number,p:number,calm:boolean)=>{
    const unfurl=smooth(.58,1,p)
    model.rotation.y=.061+(calm?0:.115*sin(.329*t))
    model.rotation.z=calm?0:.028*sin(1.09*t)
    cloth.scale.x=Math.max(.008,1-smooth(0,.31,p))
    sail.visible=p<.31
    arm.rotation.z=smooth(.22,.87,p)*PI*.5
    school.visible=p>.31
    school.scale.y=Math.max(.006,smooth(.31,.72,p))
    eaves.visible=unfurl>0
    eaves.scale.z=eaves.scale.y=Math.max(.006,unfurl)
  }
}

export function voyageTable(parent:Group){
  const root=at(parent),plinth=new Draw(),beads=new Draw()
  root.name='The foremast ledger'
  const bookmark=book(root,plinth)
  const lit=material('paint'),sail=lanternShip(root,lit),z=-5.8
  plinth.stroke([[0,.03,z],[0,.879,z]],[1.383,1.29,1.14,.861,.95,1.36,1.42],lapis,32,12)
  for(const [y,r,depth,c] of [[.12,1.34,.066,brass],[.41,.889,.051,coral],[.85,1.421,.077,brass]]){
    plinth.ring([0,y,z],up,r,depth,c,40,5)
  }
  plinth.sheet(52,8,(u,v)=>[v*1.36*sin(TAU*u),.925+.036*sin(v*16+u*TAU*6),z+v*1.36*cos(TAU*u)],
    (u,v)=>col(water).lerp(col(foam),.44+.42*cos(v*16+u*TAU*6)))
  for(let i=0;i<4;i++){
    const r=.55+i*.231
    line(beads,arc(42,u=>V(r*sin(TAU*u),.958+.027*sin(i*2+TAU*u*6),z+r*cos(TAU*u))),.012,pearl)
  }
  for(const [r,width,c] of [[1.32,.056,brass],[1.42,.019,coral],[1.49,.013,brass]]){
    plinth.ring([0,2.247,z-.41],face,r,width,c,56,5)
  }
  for(let i=0;i<32;i++){
    const a=TAU*i/32,h=i%4?.019:.048
    beads.egg([1.42*sin(a),2.247+1.42*cos(a),z-.41],[h,h,h],cream,6,3)
  }
  line(plinth,[[-5.11,5.49,z],[0,5.33,z],[5.11,5.49,z]],.031,brass)
  for(let i=0;i<9;i++){
    const x=(i-4)*.91,y=4.25+.49*cos(i*3.41)
    line(plinth,[[x,5.33+.16*abs(x)/5.11,z],[x,y,z]],.012,brass)
    beads.egg([x,y,z],[.067,.189,.067],0xffcd67,6,4)
  }
  mount(root,plinth,lit,'The tide table',false)
  mount(root,beads,'sun','Light on the water',false,false)
  return {root,focus:(on:boolean)=>bookmark.color.setScalar(on?1.7:1),
    pose(time:number,visible:boolean,p:number,calm:boolean){
      root.visible=visible
      if(!visible)return
      // Compensate the island moon tint on the little lantern-lit stage.
      const dusk=smooth(.55,.98,skyPhase.value)
      lit.color.setRGB(1+.65*dusk/(1-.943*dusk),1+.42*dusk/(1-.898*dusk),1+.18*dusk/(1-.774*dusk))
      sail(time,p,calm)
    }}
}
