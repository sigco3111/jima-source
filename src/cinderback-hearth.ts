import {AdditiveBlending,DynamicDrawUsage,Group,MeshBasicMaterial,Sphere} from 'three'
import {at,Draw,lance,material,tint,V} from './shape.ts'
import {visibleSurface} from './visible-surface.ts'
import {TAU,mix,smooth} from './math.ts'
import {type Vent,scute} from './cinderback-basalt.ts'

const {PI,sin,cos,max}=Math
const plum=0x472837,iron=0x342837,clay=0xd35a37,gold=0xffb740,porcelain=0xffe0ab,teal=0x16767f
const up=V(0,1,0)

// Arch stones are solid wedges. The reveal runs from the soot-black
// throat out to a bevel that catches a little of the ember colour.
function oven(d:Draw,fire:Draw){
  const curve=(a:number,r:number,z:number)=>V(cos(a)*r,1.127+sin(a)*r*.913,z)
  const arch=(a:number,b:number,inner:number,outer:number,front:number,c:number)=>{
    const loop=[[inner,.56],[inner,front-.035],[inner+.025,front],[outer-.035,front],
      [outer,front-.035],[outer,.55]]
    const point=(u:number,j:number)=>curve(mix(a,b,u),loop[j][0],loop[j][1])
    for(let j=0;j<5;j++)d.sheet(b-a>1?32:4,1,(u,v)=>point(u,j+v),tint(c,[.61,1.23,1,.78,.62][j]))
    for(const u of [0,1])for(let j=1;j<loop.length-1;j++)
      d.indices.push(d.add(point(u,0),c),d.add(point(u,j),c),d.add(point(u,j+1),c))
  }
  arch(0,PI,.468,.653,1.033,plum)
  // The hot heart stays at working height. A thin fired clay lining
  // protects the softer inner layers of the shell from the embers.
  arch(0,PI,.448,.515,1.068,0xb96237)
  // The vault grows back into the mantle in a second, staggered row.
  // Narrow the plates nearer the crown where they meet the shell.
  for(let i=0;i<6;i++){
    scute(d,fire,(u,v,h)=>{
      const a=(i+.5-u*.493)*PI/6
      return curve(a,.637+.67*h,.829+.163*v-.056*sin(a))
    },40+i)
  }
  for(let i=0;i<7;i++){
    const a=(i+.5)*PI/7
    scute(d,fire,(u,v,h)=>{
      const angle=a-u*PI/14
      const r=.607+v*.155-.009*u*u
      return curve(angle,r,1.034+.017*sin(i*4)+h-.029*v*v)
    },52+i,i===1||i===5)
  }
  for(const s of [-1,1]){
    scute(d,fire,(u,v,h)=>V(s*.584+.153*u,.948+.195*v,1.025+h-.016*u*u),71+s,true)
    d.beam([s*.554,.938,.562],[s*.554,.938,1.034],.224,.38,plum,up,.28)
    d.beam([s*.468,.955,.562],[s*.468,.955,1.052],.071,.344,plum)
    d.beam([s*.236,.825,.695],[s*.236,.825,1.436],.074,.077,iron)
    d.beam([s*.236,.845,.764],[s*.236,.845,1.43],.039,.047,gold)
    d.stroke([[s*.236,.806,1.39],[s*.254,.743,1.196],[s*.292,.688,.994]],.034,plum,7,7)
  }

  d.beam([0,.818,.46],[0,.818,1.103],1.051,.096,plum)
  d.egg([0,1.136,.607],[.511,.469,.043],0x381c28,24,12)
  // The draft wheel at the back is visible through the flame. Its
  // perforations break the silhouette of the empty upper chamber.
  d.ring([0,1.28,.662],[0,0,1],.144,.026,0x6b3426,24,6)
  d.egg([0,1.28,.656],[.144,.144,.013],0x251928,16,7)
  for(let j=0;j<6;j++){
    const a=TAU*j/6
    fire.stroke([[.044*cos(a),1.28+.044*sin(a),.673],[.105*cos(a+.36),1.28+.105*sin(a+.36),.677]],
      [.006,.018,.008],0xff7d23,5,5)
  }
  for(let i=0;i<17;i++){
    const x=.347*sin(i*2.7),z=.675+.153*(1+cos(i*2.29))
    fire.egg([x,.908+.009*sin(i),z],[.075,.055,.061],i%3?0xf15d21:0xffaa27,8,4)
  }
  for(let j=0;j<7;j++){
    const x=.071*j-.216
    d.stroke([[x,.908,.674],[x*1.64,.926,.844],[x*1.82,.9,1.026]],.032,plum,7,4)
  }
}

function sun(d:Draw,x:number,y:number,z:number,r:number,c:number){
  for(let j=0;j<4;j++){
    const a=TAU*j/4
    const point=(width:number,height:number)=>V(x+r*(height*cos(a)-width*sin(a)),y+r*(height*sin(a)+width*cos(a)),z)
    const tip=d.add(point(0,1),c),l=d.add(point(.24,.21),c),b=d.add(point(0,0),c),h=d.add(point(-.24,.21),c)
    d.quad(tip,l,b,h)
  }
}

// The guide rails remain in their sockets when the pan is fully out.
// The handle, cradle and their contents travel on one carriage.
function carriage(root:Group){
  const tray=at(root)
  const d=new Draw()
  d.egg([0,-.037,0],[.348,.06,.29],iron,22,8)
  d.ring([0,-.009,0],up,.286,.026,gold,30,7)
  d.ring([0,-.002,0],up,.257,.017,clay,26,6)
  for(const s of [-1,1]){
    d.beam([s*.215,-.054,-.437],[s*.215,-.054,.19],.082,.046,teal)
    d.egg([s*.138,.041,.026],[.046,.054,.05],gold,9,6)
    d.stroke([[s*.126,-.038,.247],[s*.112,-.071,.334],[s*.081,-.072,.37]],.023,gold,7,5)
  }
  d.stroke([[-.137,-.071,.367],[.137,-.071,.367]],[.029,.041,.029],0x8c382a,10,6)
  d.build(tray).name='Cinderback · brass cradle'
  const food=new Draw()
  for(let j=0;j<3;j++){
    food.stroke(Array.from({length:33},(_,i)=>{
      const a=i*TAU/32,r=.121+.017*cos(j*2.09+a*6)
      return V(r*sin(a),.062+.018*sin(j*2.09+6*a),r*cos(a))
    }),.017,j?0xe7b05e:0xffdd99,6,32)
    food.egg([.165*cos(2.094*j),.047,.165*sin(2.094*j)],[.055,.035,.049],j?0x42bbb8:0x8bdbcf,6,4)
  }
  food.egg([0,.133,0],[.114,.111,.118],(u,v)=>tint(0xff4c1c,1.26-.65*v),17,11)
  food.stroke([[0,.232,0],[.03,.276,0]],.011,0x69502c,6,3)
  lance(food,[.023,.256,0],[.139,.254,0],.048,[0,.042,0],up,0x538638,0xb5ce4b)
  const ingredients=food.build(tray)
  ingredients.name='Sunplum, braid and sea glass'

  const lens=at(tray)
  lens.name='Prism lens'
  const rim=new Draw(),glass=new Draw()
  rim.ring([0,0,0],[0,0,1],.164,.02,0xad4d27,36,8)
  rim.ring([0,0,.009],[0,0,1],.156,.013,gold,36,8)
  rim.ring([0,0,.015],[0,0,1],.14,.005,porcelain,32,5)
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    rim.egg([.166*cos(a),.166*sin(a),.016],[.01,.01,.009],i%4?porcelain:teal,7,4)
  }
  for(const s of [-1,1]){
    sun(rim,0,0,s*.041,.159,gold)
    rim.ring([0,0,s*.045],[0,0,1],.04,.008,gold,18,5)
    glass.egg([0,0,s*.047],[.034,.034,.012],0xfaffb5,12,6)
  }
  rim.build(lens).name='Prism · setting'
  glass.egg([0,0,0],[.156,.156,.038],(u,v,p)=>p.y>.096?0xc1ffe6:p.x<p.y?0x28d2c6:0x008d9b,22,12)
  glass.stroke([[-.097,.021,.03],[-.08,.071,.028],[-.052,.092,.031]],[.003,.009,.002],0xebfff1,6,6)
  glass.build(lens,'sun',false,false).name='Prism · glass'
  const shine=new Draw()
  sun(shine,0,0,0,.073,0xffffcf)
  const glint=shine.build(lens,'sun',false,false)
  glint.position.set(-.116,.089,.052)
  glint.name='Prism · glint'
  return {tray,ingredients,lens,glint}
}

export function furnace(root:Group,coals:Draw,chimneys:Vent[]){
  const d=new Draw()
  oven(d,coals)
  const brick=d.build(root)
  brick.name='Cinderback · vaulted hearth'
  const bed=coals.build(root,'sun',false,false)
  bed.name='Cinderback · flues and coals'
  const {tray,ingredients,lens,glint}=carriage(root)

  const haze=new Draw()
  haze.sheet(22,8,(u,v)=>[.606*v*cos(TAU*u),1.131+.486*v*sin(TAU*u),1.127],
    (u,v)=>tint(0xff6b17,(1-v*v)**3))
  const halo=material('sun') as MeshBasicMaterial
  halo.blending=AdditiveBlending
  halo.transparent=halo.forceSinglePass=true
  halo.depthWrite=false
  const air=haze.build(root,halo,false,false)
  air.name='Cinderback · radiant air'

  // One animated batch. Each tongue narrows around its moving centre
  // line, anchored to one coal below the pan. Warm seeds leave the flues.
  const tongues=new Draw()
  const ribbons=9,cols=8,rows=8
  for(let i=0;i<ribbons;i++)tongues.sheet(cols,rows,()=>V(),(u,v)=>v<.25?0xffef87:v<.625?0xffac24:0xff4e15)
  const sparks=tongues.count
  for(let j=0;j<18;j++)tongues.egg([0,0,0],[.012,.032,.012],j%3?0xffca40:0xfff4af,4,3)
  const flame=tongues.build(root,'sun',false,false)
  flame.name='Cinderback · cinders'
  const pos=flame.geometry.getAttribute('position')
  if('setUsage' in pos)pos.setUsage(DynamicDrawUsage)
  flame.geometry.boundingSphere=new Sphere(V(0,2,0),1.93)
  // Both the main flames and the two smaller side flames keep their
  // tapered cross sections. Only height and lateral flicker change.
  const sections=[.086,.052].map(radius=>Array.from({length:rows+1},(_,j)=>{
    const r=radius*powFlame(j/rows)
    return Array.from({length:cols+1},(_,n)=>{
      const a=n*TAU/cols
      return {dx:r*cos(a),dz:.55*r*sin(a)}
    })
  }))
  let intensity=0,quiet=false
  const sample=visibleSurface(flame,time=>{
    let k=0
    for(let i=0;i<ribbons;i++){
      const side=i<7?0:i===7?-1:1
      const phase=i*2.75+time*5.3
      const x=side?side*.354:(i-3)*.101
      const y=.924,z=side?.965:.715+.039*cos(i*4)
      const height=(.184+.23*intensity+.061*sin(phase)+.032*sin(phase*2.172))*(1-x*x*2)
      for(let j=0;j<=rows;j++){
        const f=j/rows,tip=f*.047*sin(phase+4*f)
        for(const {dx,dz} of sections[side?1:0][j])
          pos.setXYZ(k++,x+tip+dx,y+f*height,z+dz)
      }
    }
    k=sparks
    for(let i=0;i<18;i++){
      const [x,z,r,y]=chimneys[i%chimneys.length]
      const phase=(time*(.712+.113*sin(i*5.142))+i*.618)%1
      const spread=.74*r
      const px=x+spread*sin(i*4)+phase*(.127+.133*sin(i+phase*2.74))
      const py=y-.049+phase*(.31+.527*intensity)
      const pz=z+spread*cos(i*4)+phase*.093
      const scale=(quiet?0:1)*(.26+.83*intensity)*sin(phase*PI)
      for(let j=0;j<20;j++,k++)
        pos.setXYZ(k,px+scale*tongues.pos[k*3],py+scale*tongues.pos[k*3+1],pz+scale*tongues.pos[k*3+2])
    }
    pos.needsUpdate=true
  })
  function burn(t:number,heat:number,reduce:boolean){
    const changed=heat!==intensity||reduce!==quiet
    intensity=heat;quiet=reduce
    const tempo=quiet?.34:1
    const time=t*tempo
    const fuse=intensity*intensity
    halo.opacity=(.085+.177*fuse)*(.982+.097*sin(time*9.23)+.052*sin(time*13.23))
    ;(bed.material as MeshBasicMaterial).color.setScalar(.73+.62*intensity)
    sample(time,changed)
  }
  function cook(t:number,age:number,returning:number,reduce:boolean,far=false){
    const charge=smooth(0,.34,age),stoke=smooth(.46,1.47,age)*smooth(4.16,2.915,age)
    const fuse=smooth(2.22,2.815,age)
    const deliver=smooth(3.02,4.57,age)
    const heat=stoke+.331*sin(PI*charge)
    const reveal=smooth(3.76,4.78,age)
    // Tip the finished lens out of its mould. The final few degrees
    // settle it back against the two brass stops under its own weight.
    const settle=reduce?0:.138*sin(PI*smooth(4.19,4.8,age))
    const tilt=mix(-PI/2,-.247,reveal)+settle
    tray.position.set(0,.982,1.253-.397*smooth(.382,1.253,age)+.754*deliver+.357*returning)
    ingredients.visible=charge>0&&fuse<1
    ingredients.scale.setScalar(charge*(1-fuse))
    lens.visible=fuse>0
    lens.scale.setScalar(fuse)
    lens.rotation.set(tilt,0,reduce?0:.624*sin(PI*deliver),'XYZ')
    lens.position.y=(.058+.134*cos(tilt))*fuse
    glint.visible=!reduce&&age>4.42&&age<4.8
    glint.scale.setScalar(sin(PI*smooth(4.42,4.8,age)))
    flame.visible=air.visible=!far
    if(!far)burn(t,heat,reduce)
    return {stoke,deliver}
  }
  return {lens,cook}
}

const powFlame=(f:number)=>Math.pow(max(0,1-f),.81)*(.61+.51*sin(PI*f))
