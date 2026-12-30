import {coast,EXPANSE,pads,path,POOL,type XZ} from './map.ts'
import {terrain} from './village-chart-land.ts'
import {ford,riverAxis} from './stream-bed.ts'
import {fieldBeds,fieldStops,citrusSpots} from './fields-plan.ts'
import {bookDeck,teaDeck} from './heights-ground.ts'
import {folkSites} from './folk-sites.ts'
import {mouth,wharf} from './turtle-route.ts'
import {marketSites,shrine} from './plaza.ts'
import {exposureSite,wolfSite} from './moon-site.ts'
import {hallFrame,hallPlan} from './hall-stairs.ts'
import {galleryPoint,galleryWalk,seedVisit,clockVisit,loftVisit} from './arbor-path.ts'
import {tidePlan} from './tide-plan.ts'
import {clamp,random,TAU} from './math.ts'
import {chartFrame,guidedCourse,pins,springHall,villageRoutes,havenBounds,type ChartFrame,type JournalReading,type Place} from './village-chart.ts'

type Paper=CanvasRenderingContext2D
const navy='#163e49',umber='#59372e',cream='#fff1bf',orange='#db582f',brass='#f3b652'
const {cos,sin,PI}=Math

function brushes(c:Paper){
  const pen=(shape:string|Path2D,fill:string,border='',width=.26)=>{
    const p=typeof shape==='string'?new Path2D(shape):shape
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(border){c.lineWidth=width;c.strokeStyle=border;c.stroke(p)}
  }
  function at(x:number,y:number,scale:number,paint:()=>void){
    c.save();c.translate(x,y);c.scale(scale,scale);paint();c.restore()
  }
  function blot(x:number,y:number,w:number,h:number,color:string){
    c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fillStyle=color;c.fill()
  }
  return {pen,at,blot}
}

function water(c:Paper,{w,h}:ChartFrame){
  const rand=random(197)
  const blue=c.createLinearGradient(0,0,w*.22,h)
  blue.addColorStop(0,'#236497')
  blue.addColorStop(.48,'#259bb8')
  blue.addColorStop(.73,'#238baa')
  blue.addColorStop(1,'#155881')
  c.fillStyle=blue;c.fillRect(0,0,w,h)
  const {at,pen}=brushes(c)
  const wash=new Path2D('M-21 0Q-10 -3 3 -2L-4 -1L23 -1L9 1L16 1L0 2L-4 1L-14 2Z')
  const wave=new Path2D('M-12 1Q-8 2 -4 -1Q0 1 3 -2Q6 0 12 -1L5 1L3 0L-2 2L-4 1ZM-6 4L6 3L.5 4Z')
  const glint=new Path2D('M-8 0L4 -1L8 0L-5 1ZM-1 2H10L3 3Z')
  for(let i=0;i<w*h/680;i++){
    const x=rand()*w,y=rand()*h
    at(x,y,.6+rand()*1.8,()=>{
      c.rotate(-.1+rand()*.16)
      pen(wash,i%3?'#95ebde19':'#163e7719')
    })
    if(i%3===0)at(x+8,y+2,.4+rand()*.88,()=>{
      pen(i%2?wave:glint,i%4?'#c8f9dc69':'#e5ffe5ac')
    })
  }
  c.beginPath()
  const unit=clamp(w/610,.63,1.09),x=12+39*unit,y=14+46*unit
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    c.moveTo(x,y)
    c.lineTo(x+cos(a)*(w+h),y+sin(a)*(w+h))
  }
  c.lineWidth=.65;c.strokeStyle='#fbf3ce30';c.stroke()
}

function village(c:Paper,{x0,z0,m}:ChartFrame,land:ReturnType<typeof terrain>,moored:boolean){
  c.save()
  c.translate(x0,z0);c.scale(m,m)
  land(c,m)
  const {pen,at,blot}=brushes(c),rand=random(734)
  const thick=Math.max(.24,.68/m)
  function tree(x:number,z:number,s:number,blossom=false){
    at(x,z,s,()=>{
      const [shade,mid,leaf,sun]=blossom?['#964858','#e86a67','#ff9791','#ffdab1']:
        rand()>.45?['#245149','#388055','#79af4c','#cde963']:['#234959','#2c7b6c','#5faa61','#b2de68']
      blot(.6,.13,2.86,.78,'#1b433350')
      pen('M-.63 .08Q.02 -.32 -.2 -1.71L-1.65 -3.3L-.29 -2.63L.12 -3.67L.23 -1.73L1.53 -2.79L.28 -1.13L.61 .11Z',umber)
      pen('M-.13 -.21L-.04 -1.66L-.7 -2.46','','#cb8443',.16)
      for(const [dx,dy,size] of [[.22,-3.82,1.04],[-1.63,-2.58,.77],[1.5,-2.89,.84],[-.23,-4.86,.83]]){
        at(dx,dy+.55*rand(),size,()=>{
          pen('M-1.93 .43Q-2.53 -.15 -1.75 -.58L-1.93 -.88Q-1.27 -1.58 -.85 -1.33Q-.41 -2.04 .41 -1.59Q1.18 -1.8 1.17 -1.12Q2.29 -.97 1.88 -.27Q2.51 .52 1.35 .87Q1 1.45 .34 1.11Q-.63 1.51 -1.04 .83Q-1.8 1.11 -1.93 .43Z',shade,'#203a3a',.16)
          pen('M-2 .22L-1.75 -.76L-.62 -1.31L.56 -1.42L1.28 -.66L1.81 -.39L1.35 .07L1.58 .55L.84 .41L.18 1L-.08 .37L-.89 .67Z',mid)
          pen('M-2 -.24L-1.49 -.66L-1.63 -.81L-.96 -1.18L-.61 -.95L-.49 -1.44L.36 -1.47L1.05 -.96L.29 -.58L-.27 -.69L-.4 -.03L-1 -.29L-1.75 .26Z',leaf)
          pen('M-1.57 -.68L-.8 -1.19L-1 -.52ZM-.71 -1.12Q-.28 -1.78 .48 -1.23L.04 -1.07L.14 -.89ZM.23 -.22L.92 -.4L.68 .01Z',sun)
        })
      }
    })
  }
  function lodge(x:number,z:number,s:number,red=false){
    at(x,z,s,()=>{
      blot(1,.16,5.77,1.31,'#3c4c3858')
      pen('M-4.32 -3.86L-1.58 -6.67L4.03 -3.26V0H-4.32Z','#fff0be',umber)
      pen('M1.09 -3.69H4.04V0H1.09Z','#bd7549',umber)
      pen('M-5.09 -3.74Q-3.75 -4.37 -1.76 -7.06L2.36 -6.86Q4.33 -4.5 5.39 -4.16L1.15 -3.15L-1.76 -6.05L-4.19 -3.29Z',red?'#b84d32':'#315666',umber,.34)
      pen('M-1.72 -6.9L2.28 -6.78M-.8 -5.91L2.86 -5.91M.28 -4.81L3.97 -5.14M1.13 -3.91L4.35 -4.45','',red?'#ffb760':'#81a4a9',.24)
      pen('M-2.41 0V-2.45H-.91V0M-3.8 0H1.08M-3.73 -2.87V0M.79 -2.92V0',umber,umber,.21)
      pen('M1.63 -2.43H3.59V-.94H1.63Z','#fdd475',umber,.23)
      pen('M2.64 -2.43V-.94M-3.63 -3.1H.52M-1.68 -5.8V-3.18M-2.85 -4.45L-1.66 -3.2L-.52 -4.45','',umber,.19)
      blot(-2.01,-1.3,.12,.12,brass)
      for(let i=0;i<9;i++)blot(1.5+i*.32,-.52-.22*rand(),.27,.22,['#5c703d','#a8bb43','#eb805e'][i%3])
    })
  }
  // The silhouettes double as directions when the place names give way
  // to a puzzle clue. Read them in the same order as the four home pads.
  function home(x:number,z:number,id:number){
    at(x,z+3.04,1,()=>{
      blot(.48,.08,4.15,.86,'#3c4c3858')
      pen('M-3.15 0V-3.52H3.15V0Z','#ffedba',umber,.28)
      pen('M.45 -2.95H3V0H.45Z','#ce8a56')
      for(const side of [-1,1])at(1.91*side,-1.62,1,()=>{
        pen('M-.64 -.71H.64V.57H-.64Z','#fdd475',umber,.21)
        pen('M0 -.7V.57','',umber,.14)
      })
      pen('M-.62 0V-1.04Q0 -2.03 .62 -1.04V0M-3.1 -.48H3.1',umber,umber,.17)
      if(id===0){
        pen('M-2.7 -3V-6H-1.99V-3Z','#cc784e',umber)
        pen('M-3.84 -2.83L-1.59 -5.64H1.59L3.84 -2.83Q0 -2.29 -3.84 -2.83Z','#b94e31',umber,.29)
        pen('M-1.53 -5.39L-2.16 -2.87M1.53 -5.39L2.16 -2.87M-1.64 -5.4H1.64','',brass,.23)
      }else if(id===1){
        pen('M-1.14 -4.23V-6.63H1.14V-4.23Z',brass,umber,.29)
        pen('M-1.55 -6.5L0 -7.84L1.55 -6.5ZM-3.8 -2.75Q-2.48 -3.23 -1.42 -5.08H1.42Q2.48 -3.23 3.8 -2.75Z','#315666',umber,.29)
        pen('M0 -6.5V-5.1','',cream,.41)
      }else if(id===2){
        pen('M-3.47 -2.95C-3.18 -7.42 3.18 -7.42 3.47 -2.95Z','#41857b',umber,.32)
        pen('M-1.48 -3Q-1.3 -5.11 0 -6.17Q1.3 -5.11 1.48 -3M0 -6.17V-3M-2.83 -4.42H2.83','',cream,.21)
      }else{
        pen('M-3.76 -2.74L-1.88 -5.98L0 -4.66L1.88 -5.98L3.76 -2.74Z','#375566',umber,.32)
        pen('M-2.98 -3.34L-1.85 -5.21L0 -3.88L1.85 -5.21L2.98 -3.34','',cream,.24)
      }
      pen('M-3.34 -2.85H3.34M-3.18 0H3.18','',umber,.23)
    })
  }

  // The nursery is a real notch on the west cape. Rocks stand above the
  // sand at its mouth, with a calmer blue basin at the waking point.
  function rock(x:number,z:number,s:number){
    at(x,z,s,()=>{
      blot(.65,.14,2.36,.65,'#17444860')
      pen('M-2.19 -.57L-1.31 -2.64L.36 -3.26L1.7 -2.2L2 .04L.14 .37L-1.47 .23Z','#5a776e','#354851',.21)
      pen('M-.37 -1.81L.37 -3.12L1.68 -2.16L1.89 -.32L.71 .19Z','#395760')
      pen('M-2 -.61L-1.27 -2.55L.25 -3.03L-.48 -2.08L.2 -.38L-1.2 -.62Z','#a6bc91')
      pen('M-1.62 -2.07L-1.33 -2.79L.16 -3.4L1.23 -2.72L.29 -2.62L-.19 -2.22Z','#d1db8b')
      pen('M-2.74 .1Q-1.67 .62 -.53 .39M.73 .49L2.42 .15','',cream,.18)
    })
  }
  for(const [x,z,s] of [[-28,10,1.18],[-26,13,.83],[-29,14,.67],[-17.6,10,1.25],[-14,12,.97],
      [-20,5.8,.68],[-10,22,.81],[-8,22,.58],[4,-10,1.25],[7,-11,1.68],[1,-9,.73],
      [15,-14,.88],[20,-19,1.36],[23,-23,1.52],[25,-23,.61],[29,-1,1.17],[30,0,.62],
      [4,25,.77],[15,24,.62],[35,41,.67],[38,43,1.08],[61,28,.9],[72,19,.63],
      [108,-49,1.29],[112,-48,.81],[111,-12,1.13],[113,-10,.75]])rock(x,z,s)
  at(POOL.x,POOL.z,1,()=>{
    pen('M-3.61 .2Q-5 -2 -2 -3Q1 -4 3 -2Q4 1 1 2Q-2 3 -3.61 .2Z','#46b1ac','#447668',.26)
    pen('M-2.95 1.01Q.24 2.61 2.48 -.7M-1.26 -2L.34 -2.18','','#b6edc2',.27)
    for(const [x,z] of [[-2,-1.26],[-3,.11],[2,1.36]]){
      blot(x,z,.74,.42,'#597e3e');blot(x-.27,z-.28,.31,.3,'#fff7d4')
    }
  })
  const {west,north,south}=havenBounds
  // Trees and wildflowers follow the meadow. The six old trees along
  // Momo's southward turn come from Windwood's plum and laurel groves.
  const grove:[number,number,number,boolean][]=[
    [23.48,23.2,1.25,false],[25.51,29.17,1.69,true],[48.55,41.81,1.37,false],
    [51.52,39.16,1.73,false],[62.78,20.54,1.38,false],[66.4,17.2,1.49,true],
    [-11.1,13.28,.77,false],[-6.9,19.7,.87,false],[2.8,20,.94,false],[1.8,6.8,.69,false]
  ]
  for(let i=0;i<1330;i++){
    // Keep the old woodland survey fixed as the page expands east.
    // The headland beyond the Long Table is open grass.
    const x=west+rand()*(118-west),z=north+rand()*(south-north)
    if(x>110&&z< -25)continue
    if(coast(x,z)<3.7||path(x,z)<2.3||x>68&&x<112&&z> -51&&z<17||x>33&&x<53&&z> -29&&z< -4)continue
    if(rand()>.44&&grove.every(([a,b])=>(a-x)**2+(b-z)**2>11)){
      grove.push([x,z,.61+rand()*.67,rand()<.085])
    }else{
      const hue=['#ff926f','#ffed9d','#fff5dc','#ffe25b'][i%4]
      for(let k=0;k<5;k++){
        const dx=x+rand()*1.88-1,dz=z+rand()
        blot(dx,dz,.36,.23,'#39763999')
        blot(dx-.09,dz-.3,.23,.21,hue)
      }
    }
  }
  grove.sort((a,b)=>a[1]-b[1])
  for(const [x,z,r,plum] of grove)tree(x,z,r,plum)
  for(const [x,z,r] of citrusSpots)tree(x,z,.6*r,true)
  for(const [x,z,l,w,across,ripe] of fieldBeds){
    at(x,z,1,()=>{
      if(across)c.transform(0,1,1,0,0,0)
      const bed=new Path2D()
      bed.roundRect(0,0,l,w,.24)
      pen(bed,ripe?'#d59b37':'#8d9c41','#738143',.23)
      for(let row=.33;row<w-.14;row+=.5)
        pen('M.24 '+row+'l'+(l-.48)+' -.046','',ripe?'#ffdf72':'#ced86b',.22)
    })
  }
  // Join the sand before inking the houses. Outlining one street at
  // a time would put a little fence across every meeting of two paths.
  const roads:[Path2D,number][]=[]
  const approaches:[XZ[],number][]=pads.map(([x,z])=>[[[x,z+(z>0?-4.4:4.4)],[x,z]],.93])
  for(const [points,width] of [...villageRoutes,...approaches]){
    const stroke=new Path2D()
    for(const [x,z] of points)stroke.lineTo(x,z)
    pen(stroke,'','#8b592eac',width+thick*1.76)
    roads.push([stroke,width])
  }
  for(const [stroke,width] of roads)pen(stroke,'','#ffe0a1',width)
  c.save()
  c.setLineDash([.6,2.4,.17,1.6,1,3])
  for(const [stroke,width] of roads)pen(stroke,'','#d6984b85',.21*width)
  c.restore()
  // The last dry survey point is the head of the pier. Continue over
  // open water with planks and show the berth beside the boarding edge.
  at(wharf.x,wharf.start,1,()=>{
    const d=wharf.end-wharf.start,r=wharf.half
    const deck=new Path2D();deck.rect(-r,0,2*r,d)
    pen(deck,'#eeb86f',umber,.32)
    for(let i=.68;i<d;i+=.7)pen('M'+(-r)+' '+i+'h'+(2*r),'','#a3663c',.14)
    for(const side of [-1,1])for(let j=0;j<=4;j++){
      blot(side*r,j*d/4,.31,.31,umber)
      blot(side*r-.05,j*d/4-.06,.15,.15,cream)
    }
  })
  if(moored)at(wharf.mooring.x,wharf.mooring.z,1,()=>{
    c.rotate(-wharf.mooring.angle)
    blot(-.13,.1,2.06,2.36,'#16415a70')
    pen('M-2 -.1Q-3 .2 -3 1.36M-1.8 -1.7Q-1.1 -2.9 .5 -2.64M-.65 2.57Q.15 2.99 .99 2.51','','#caebc5',.22)
    for(const i of [1,-1])at(0,0,1,()=>{
      c.scale(i,1)
      pen('M-.87 .32Q-1.97 -.05 -2.2 1.55Q-1.4 1.13 -.74 .83M-.6 -.72L-1.35 -1.45L-.27 -1.18','#6caa76',navy,.18)
    })
    pen('M-.33 1.73Q-.39 3.86 -1.47 3.93Q-2.43 4.8 -.83 4.85Q.51 4.11 .35 1.72Z','#688d76',navy,.18)
    pen('M0 -2.88Q2.47 -.1 0 2.63Q-2.52 .49 0 -2.88Z','#924829',umber,.37)
    pen('M0 -2.82Q2.46 -.1 0 2.51Q-2.52 .49 0 -2.82Z','',brass,.28)
    pen('M-1 -1H1M-1 .86H1','','#f7cb85',.4)
    pen('M-.6 -1.3Q-1.3 -2.71 -2.35 -2.67','',umber,.15)
    blot(-2.4,-2.59,.19,.22,orange)
  })
  const river=new Path2D()
  for(let z=-4.25;z<=20.5;z+=.45)river.lineTo(EXPANSE+riverAxis(z),z)
  pen(river,'','#527664',3.17);pen(river,'','#59c7c6',2.57)
  c.save();c.setLineDash([1,.8,.4,2]);pen(river,'','#ddffe1',.43);c.restore()
  const y=ford.z
  at(EXPANSE+ford.x,y,1,()=>{
    pen('M-3.53 -1.43Q0 -3.3 3.5 -1.43V2.2H-3.53Z','#fff1c9',umber,.34)
    for(let i=-3;i<=3;i++)pen('M'+i+' -1.7v3.2','','#997862',.16)
    pen('M-3.53 1.1Q0 -.46 3.53 1.1V2.5H2Q0 -.1 -2 2.5H-3.53Z','#b99971',umber)
    pen('M-3.72 -1.41Q0 -3.4 3.72 -1.41M-3.68 1Q0 -.68 3.68 1','','#784222',.49)
    for(const x of [-3.4,3.4])for(const z of [-1.5,1]){
      pen('M'+x+' '+z+'v-.9','',umber,.55)
      blot(x,z-.88,.36,.3,brass)
    }
  })
  for(const [id,[x,z]] of pads.entries())home(x,z,id)
  // The upper street reads from its roof colours and stacked galleries.
  // Keep all six marks upright and leave the central walking line clear.
  const roofs=['#3d7681','#a7593e','#385b7c','#824457']
  for(const [i,{x,z}] of folkSites.entries()){
    if(i>=4){lodge(x,z+2.36,.64,i===4);continue}
    at(x,z+3.44,1,()=>{
      blot(.45,.16,4.84,.78,'#3c4c3858')
      pen('M-3.84 0V-5.06H3.84V0Z',cream,umber,.26)
      for(const floor of [-.18,-1.84,-3.5]){
        at(0,floor,1,()=>{
          pen('M-3.9 0H3.9M-3.49 0V-1.6M3.49 0V-1.6','',umber,.32)
          pen('M-2.51 0V-1.09H-1.36V0M-.51 0V-1.31H.51V0M1.36 0V-1.09H2.51V0',umber)
          pen('M-3.92 -.48H3.92','',brass,.22)
        })
      }
      pen('M-4.72 -4.87Q-3.37 -5.45 -2.33 -7.43H2.33Q3.37 -5.45 4.72 -4.87Q0 -4.3 -4.72 -4.87Z',roofs[i],umber,.33)
      pen('M-2.19 -7.08H2.19M-1.74 -6.91L-2.61 -5.18M1.74 -6.91L2.61 -5.18','',brass,.2)
    })
  }
  for(const [x,z] of [[70,-34],[86,-45],[108,-26],[65,-12],[67,-6],[110,10]])
    if(coast(x,z)>1)tree(x,z,1.2+rand()*.88)
  marketSites.forEach(({x,z,angle},i)=>at(EXPANSE+x,z,1,()=>{
    const canvas=['#b94e31','#27586b','#c88437'][i]
    c.rotate(PI-angle)
    blot(.17,.71,1.87,.65,'#3c4c3858')
    pen('M-1.35 .71V-.95H1.35V.71Z','#ad714c',umber,.21)
    pen('M-1.75 0L-1.25 -2H1.25L1.75 0Z',canvas,umber,.25)
    pen('M-.69 -1.95L-.93 -.07M.69 -1.95L.93 -.07','',cream,.43)
    pen('M-1.67 0H1.67','',umber,.16)
  }))
  lodge(EXPANSE+bookDeck.x,bookDeck.z,.78,true)
  lodge(EXPANSE+teaDeck.x,teaDeck.z,.62)
  lodge(104.5,-39.3,1)
  lodge(105,-28,.95,true)
  // The Supper Bell marks the turn. Two banks of moon lilies frame
  // the view from the camera, with the track visible between them.
  at(107.42,-37.17,.95,()=>{
    pen('M0 -3.06V.65','',umber,.32)
    pen('M-1.23 0Q-.85 -.46 -.83 -1.33A.83 .83 0 0 1 .83 -1.33Q.85 -.46 1.23 0Z',brass,umber,.26)
    pen('M-.96 -.44H.96','',umber,.18)
    pen('M-.45 -1.02Q-.48 -1.59 0 -1.8','',cream,.24)
    blot(0,.65,.29,.29,orange)
  })
  at(wolfSite.x,wolfSite.z,1,()=>{
    c.rotate(-exposureSite.yaw)
    for(const side of [-1,1])at(4.13*side,-1.65,1,()=>{
      blot(.31,.22,1.58,.89,'#38574288')
      pen('M-1.54 -.1Q-.71 -.98 0 -.31Q.29 -1.07 1.54 -.86Q1.45 .3 .26 .35Q-.62 1.11 -1.54 -.1Z','#287971',navy,.16)
      for(const [x,z,size] of [[-.63,-.69,.95],[.64,-.91,1.28],[.28,.27,.78]])at(x,z,size,()=>{
        for(let i=0;i<6;i++){
          c.rotate(TAU/6)
          pen('M0 .08Q-.54 -.39 0 -.92Q.54 -.39 0 .08','#e4ffff','#397786',.09)
        }
        blot(0,0,.23,.23,brass)
      })
    })
  })
  // Citrus slices hang in rows beneath the open roof at Sunfold.
  for(const p of fieldStops)at(p.x,p.z,.7,()=>{
    blot(.54,-.11,4,.79,'#3c4c3866')
    pen('M-3.72 0V-3.44H3.72V0Z','#805034',umber,.38)
    pen('M-4.4 -.24H4.4M-3.36 -3.28V-.24M3.36 -3.28V-.24','',brass,.39)
    pen('M-4.93 -3.41L-1.78 -6.16H2.41L4.97 -3.41Z','#307277',umber,.32)
    pen('M-4.88 -3.52H4.97M-2.11 -6.14H2.47','',orange,.53)
    pen('M-3.41 -4.16H3.83M-2.64 -4.95H2.98','','#9db279',.23)
    for(let i=-2;i<=2;i++){
      const y=-2.2+.23*(i%2)
      pen('M'+i+' -3.13V'+(y+.66),'','#ffea96',.12)
      blot(i,y,.37,.41,i%2?brass:'#ff7f38')
      blot(i,y+.74,.31,.27,'#ffdc61')
    }
  })
  at(44.2,-5.5,.84,()=>{
    pen('M-4 1L-3 -4L-1 -5L3 -4L4 1H2Q0 -6 -2 1Z','#537067',navy,.29)
    pen('M-3.4 -2.5L-1 -5L3 -4L1.8 -3.3Z','#c8d68d')
    pen('M-3.7 .48L-3 -1.98L-2.29 -3L-2.73 .48ZM1.17 -2.26L2.59 -3.22L2.39 -.56Z','#9bac8e')
    pen('M-3.5 -3.02Q-2.76 -6.49 -.72 -5L.04 -5.8L2.42 -5.13L3.56 -3.19L2.1 -3.36L.23 -4.06Z','#83af45','#466a39',.23)
  })
  // Twin ribbons fall over the slate above the bell court. Leave the
  // market road clear beneath the overhanging balconies of Spring Hall.
  at(94,-12,.99,()=>{
    pen('M-5.3 3L-4 -2L-3.92 -5.1L-.5 -6.6L3 -5.8L5.5 -.8L5.2 3Z','#34566a',navy)
    pen('M-5.12 2L-3.89 -4.88L-1 -6.47L-1.57 -4L-2.96 -4L-3.5 .89ZM1 -5.8L3.2 -5.12L4 -.63Z','#709188')
    pen('M-4.43 -3.88L-4.12 -5.61L-1.36 -6.62L3.46 -5.9L4.43 -4.06L2 -5L-1 -5.4Z','#bbce56')
    blot(0,3.2,4.37,1.6,'#2297b4')
    pen('M-2.84 -4.09L-1.73 -4.47Q-1.19 -.95 -2.88 3H-4Q-2.33 -.31 -2.84 -4.09ZM-.64 -4.69L1.42 -4.68Q.77 -.57 2.72 3.06L-.86 3.34Q.12 .07 -.64 -4.69Z','#66d9d8','#fff9da',.33)
    pen('M.31 -4.54L.97 -4.27L.41 .94ZM-2.12 -1.85L-2.69 2L-2.19 2.31Z',cream)
    for(let i=0;i<13;i++)blot(rand()*6-3,2.75+rand(),.37+rand()*.54,.22+rand()*.3,i%3?'#dcffde':'#8eebe1')
  })
  for(const [x,z,s] of [[102,-4.5,1.62],[106,-3.6,2.12],[102,-1.5,1.82],[89,-46,1.33]])tree(x,z,s,true)
  // The dark curled gable, flower boxes and walk-through arch seen from
  // the stone bridge. A second roof peeks out of the pink crown above.
  at(springHall.x,springHall.z,1.12,()=>{
    blot(.5,.2,5.75,.82,'#58402d56')
    pen('M-4.13 .1V-6.25L0 -9.06L4.13 -6.25V.1H2.64Q2.28 -5.6 0 -3.54Q-2.09 -5.42 -2.64 .1Z','#d99a62',umber,.37)
    pen('M-3.72 0V-3.85H3.72V0H2.5C2.39 -4.31 -2.38 -4.31 -2.5 0Z','#ffedc6',umber,.27)
    pen('M-3.19 0C-2.98 -4.82 2.96 -4.82 3.19 0M-3.52 -.15V-3.71M3.52 -.15V-3.71','',umber,.33)
    pen('M-4.45 -4.05V-6.04H4.45V-4.05Z','#344853',umber,.32)
    pen('M-4.95 -6.11Q-1.73 -7.44 0 -9.68Q1.88 -7.39 4.95 -6.11Z','#763c2a',umber,.29)
    pen('M-5.68 -7.18Q-3.2 -6.58 0 -10.21Q3.07 -6.7 5.68 -7.18L5 -6.01Q2.18 -6.26 0 -8.82Q-2.79 -6.24 -5 -6.01Z','#254e6a',umber,.33)
    pen('M-5.25 -6.93Q-3.15 -6.44 0 -9.94Q2.49 -7.02 5.23 -6.93','',brass,.22)
    blot(0,-7.37,.81,.81,brass);blot(0,-7.37,.56,.56,navy)
    pen('M-4.56 -4H4.56M-4.42 -4.97H4.42','',umber,.5)
    for(let i=-4;i<=4;i++)pen('M'+i+' -4.1v-1.84','',brass,.16)
    for(const dir of [-1,1]){
      blot(dir*4,-2.7,.45,.7,brass)
      for(let i=0;i<11;i++)blot(dir*(2+rand()*2.72),-4.28+.73*rand(),.31,.29,['#56843b','#e85b34','#ffda86'][i%3])
    }
  })
  // A red canopy with three individual bells marks the shrine even
  // when the current story marker has moved elsewhere.
  at(EXPANSE+shrine.x,shrine.z,.89,()=>{
    blot(.1,0,3.42,.66,'#58402d6b')
    pen('M-2.6 0V-4.61M2.6 0V-4.61M-2.9 -.29H2.9','',umber,.61)
    pen('M-3.45 -3.7L-3.2 -4.7L0 -5.84L3.2 -4.7L3.45 -3.7L0 -4.74Z','#cf4728',umber,.27)
    for(const x of [-1.58,0,1.58])at(x,0,1,()=>{
      pen('M0 -4.44V-3M0 -1.89V-1.4','',umber,.23)
      pen('M-.7 -1.86Q-.49 -2.16 -.51 -2.72Q0 -3.61 .51 -2.72Q.44 -2.16 .7 -1.86Z',brass,umber,.2)
    })
  })
  // One staircase serves several levels. Mark the actual doorways at
  // close zoom without letting the upper loops obscure the ground road.
  const foot=hallFrame.global(hallPlan.flight,hallPlan.end)
  const head=hallFrame.global(hallPlan.flight,hallPlan.top)
  const plan=([x,_,z]:number[]):XZ=>[x,z]
  const tread=new Path2D()
  for(const [x,z] of [foot,head,...galleryWalk.slice(0,5).map(plan)])tread.lineTo(x,z)
  pen(tread,'',umber,1.14);pen(tread,'','#fad489',.69)
  for(let i=0;i<hallPlan.steps;i+=2){
    const z=hallPlan.top+(hallPlan.end-hallPlan.top)*i/hallPlan.steps
    const [x0,z0]=hallFrame.global(hallPlan.flight,z)
    pen('M'+x0+' '+(z0-.4)+'v.8','',umber,.11)
  }
  if(m>5){
    // Omit the sightseeing loop above the road, which has no doors and
    // would project directly across the path to the glasshouse.
    const last=galleryWalk.findIndex(([,y,z])=>y>9&&z>=-2)
    for(const walk of [galleryWalk.slice(4,last<0?undefined:last),seedVisit,clockVisit,loftVisit]){
      const arc=new Path2D()
      for(const [x,,z] of walk)arc.lineTo(x,z)
      pen(arc,'',umber,.52);pen(arc,'','#ffe3a1',.28)
    }
  }
  if(m>5)for(const room of tidePlan){
    const doors=room.sides?[galleryPoint(room.u1,room.door,room.y),galleryPoint(room.u2,room.door,room.y)]
      :[galleryPoint(room.door,room.v2,room.y)]
    for(const [x,,z] of doors)at(x,z,.53,()=>{
      pen('M-1 .43V-.55Q0 -2 1 -.55V.43Z',brass,umber,.31)
      pen('M-.26 .37V-.36Q0 -.84 .26 -.36V.37Z',navy)
    })
  }
  c.restore()
}

// Draw the surveyed leg from the mouth of the wharf rather than a straight
// shortcut from the current position, which could cross land or the pier.
function course(c:Paper,{at:plot,m}:ChartFrame,{goal,goldAwake}:JournalReading){
  const {pen,at,blot}=brushes(c)
  const [u,v]=plot(goal.x,goal.z),[x,z]=plot(mouth.x,mouth.z)
  const d=Math.hypot(u-x,v-z)
  at(u,v,clamp(m*.49,.64,1.62),()=>{
    if(!goldAwake){
      // The route stays on the chart in daylight, while the wings sleep.
      at(-26,-19,1,()=>{
        blot(0,0,11,11,navy)
        pen('M-1 -8Q-6 4 8 3A8 8 0 1 1 -1 -8Z',cream)
        pen('M4 -7L5 -5L7 -4L5 -3L4 -1L3 -3L1 -4L3 -5Z',brass)
      })
      return
    }
    const tide=c.createRadialGradient(0,0,9,0,0,53)
    tide.addColorStop(0,'#ffcd579e');tide.addColorStop(1,'#fbc38000')
    c.fillStyle=tide;c.fillRect(-54,-54,108,108)
    for(let i=0;i<7;i++){
      c.rotate(-TAU/7)
      at(0,(i%3?27:36),.7+(i%4)*.12,()=>{
        c.rotate(-.21)
        pen('M0 0Q-9 -2 -5 -7Q-1 -8 0 0Q1 -8 5 -7Q9 -2 0 0Z',cream,navy,.94)
        blot(0,1,3.1,4.2,navy);blot(0,1,2.1,3.2,'#ffc957')
        blot(-.55,2,1,1,cream);blot(3,9,1.25,1.25,cream)
      })
    }
  })
  const line=new Path2D()
  line.moveTo(...plot(wharf.mooring.x,wharf.mooring.z))
  line.lineTo(x,z);line.lineTo(u,v)
  c.save()
  pen(line,'','#183f4977',4.8)
  c.setLineDash([6.5,6.5]);pen(line,'',goldAwake?'#ffe59f':'#adede8',2.6);c.restore()
  for(let i=20;i*m<d-9;i+=20){
    const t=i*m/d
    at(x+(u-x)*t,z+(v-z)*t,1,()=>{
      c.rotate(Math.atan2(v-z,u-x))
      pen('M-4 -4L3 0L-4 4Z',brass,navy,1.5)
    })
  }
}

const scaleSpan=(m:number)=>m>6?5:m<.66?50:20
function frame(c:Paper,{w,h,m}:ChartFrame){
  const rand=random(7081),{pen,at,blot}=brushes(c)
  for(let i=0;i<w*h*.019;i++){
    c.fillStyle=i%3?'#f8e8bc30':'#121e3726'
    c.fillRect(rand()*w,rand()*h,rand()*1.46+.34,.84)
  }
  c.lineWidth=1;c.strokeStyle='#fff0b7cc';c.strokeRect(5.5,5.5,w-11,h-11)
  for(const x of [0,w])for(const y of [0,h])at(x,y,1,()=>{
    c.scale(x?-1:1,y?-1:1)
    pen('M0 0H32Q25 8 15 7Q14 15 7 15Q8 25 0 32Z','#e3ac5a',umber,.94)
    blot(6,6,3,3,navy);blot(5.7,5.45,1.44,1.44,cream)
  })
  const unit=clamp(w/610,.63,1.09)
  at(12+39*unit,14+46*unit,unit,()=>{
    blot(0,0,30,30,'#11324475')
    blot(0,0,27,27,cream)
    blot(0,0,25,25,navy)
    for(let i=0;i<32;i++){
      pen('M0 -21L0 -24','',cream,i%4===0?2:1)
      c.rotate(TAU/32)
    }
    for(let i=0;i<8;i++){
      const d=i%2?19:i===0?36:32
      pen('M-6 -4L0 -'+d+'L6 -4L0 1Z',i===0?orange:brass,umber,1.35)
      pen('M0 -'+(d-1)+'L5 -5L0 0Z',i===0?'#ff9866':cream)
      c.rotate(PI/4)
    }
    blot(0,0,6,6,navy);blot(0,0,4,4,brass);blot(-1,-1,1.54,1.54,cream)
    c.fillStyle=cream;c.font='bold '+Math.round(14/unit)+'px Georgia,serif';c.textAlign='center'
    c.lineWidth=3.1;c.strokeStyle=navy;c.strokeText('N',0,-39)
    c.fillText('N',0,-39)
  })
  const span=scaleSpan(m),len=span*m
  c.fillStyle=navy;c.fillRect(16,h-26,len+2,7)
  c.fillStyle=cream;c.fillRect(17,h-25,len/4,5);c.fillRect(17+len/2,h-25,len/4,5)
  c.font='bold 13px Georgia,serif';c.textAlign='left'
  c.lineWidth=3;c.strokeStyle=navy;c.strokeText(span+' m',23+len,h-18)
  c.fillText(span+' m',23+len,h-18)
}

// A compass arrow and the two large emblems have first claim on label
// space. Smaller place names yield before they can cover a wayfinding cue.
function labels(c:Paper,f:ChartFrame,read:JournalReading,list:Place[],selected:Place){
  const {pen,at,blot}=brushes(c)
  const marks=pins(f,read,list,selected),{w,h}=f
  const compact=w<485||h<284
  const used=marks.map(p=>({x:p.x,y:p.y,w:2.4*p.r+3,h:2.4*p.r+3}))
  const unit=clamp(w/610,.63,1.09)
  used.push({x:0,y:0,w:2*(14+73*unit),h:2*(16+80*unit)},{x:0,y:h,w:2*(68+f.m*scaleSpan(f.m)),h:66})
  const sights:typeof used=[]
  function reserve(x:number,z:number,width:number,height:number){
    const [u,v]=f.at(x,z)
    sights.push({x:u,y:v,w:width*f.m,h:height*f.m})
  }
  if(!f.sea){
    for(const [i,p] of folkSites.entries())reserve(p.x,p.z,i<4?9:6.8,i<4?7.5:4.6)
    for(const [x,z] of pads)reserve(x,z,7.4,6.6)
    for(const p of fieldStops)reserve(p.x,p.z-2,8.2,6)
    for(const [x,z] of [[EXPANSE+bookDeck.x,bookDeck.z],[EXPANSE+teaDeck.x,teaDeck.z],[104.5,-39.3],[105,-28]])
      reserve(x,z-3,9,6.5)
    reserve(94,-13,10,10)
    reserve(EXPANSE+shrine.x,shrine.z-2.6,6,5)
    reserve(springHall.x,springHall.z-5,12,12)
    reserve(107.42,-38.12,2.8,3.25)
    reserve(wolfSite.x+1,wolfSite.z-1,9,11)
    reserve(EXPANSE+ford.x,ford.z,7,4)
    reserve(wharf.x,(wharf.start+wharf.end)/2,5,wharf.end-wharf.start)
    reserve(EXPANSE+36,8.5,13,4)
    reserve(44.2,-6.4,7,6)
  }
  if(f.sea&&guidedCourse(read)){
    const [u,v]=f.at(mouth.x,mouth.z),[x,y]=f.at(read.goal.x,read.goal.z)
    const n=Math.ceil(Math.hypot(u-x,v-y)/10)
    for(let i=0;i<n;i++)used.push({x:u+(x-u)*i/n,y:v+(y-v)*i/n,w:6,h:10})
  }
  const captions:{id:Place['id'],x:number,y:number,w:number,h:number}[]=[]
  function caption(p:typeof marks[number],active=false){
    const {x,y,id,r,label}=p
    if(id==='you')return
    const px=active?(f.sea&&w<280?12:compact?14:17):(compact?12:14)
    c.font=active?'bold '+px+'px Georgia,serif':'bold '+px+'px "Segoe UI",sans-serif'
    const width=c.measureText(label).width+(active?19:8),height=px+(active?10:5)
    const left=width/2+10,right=w-left,top=height/2+10
    if(left>right)return
    // Search from each edge of the caption. A label may move out over
    // the water when the alternative is covering a roof, stair or fall.
    let score=Infinity,a=0,b=0,dx=0,dy=0,d=0
    function consider(u:number,v:number){
      u=clamp(u,left,right);v=clamp(v,top,h-top)
      const tx=clamp(x,u-width/2,u+width/2)-x,ty=clamp(y,v-height/2,v+height/2)-y
      const distance=Math.hypot(tx,ty)
      let cost=distance+.14*Math.abs(x-u)+.1*Math.abs(y-v)+(v>y?2:0)
      if(cost>=score)return
      if(used.some(s=>Math.abs(s.x-u)*2<width+s.w+4&&Math.abs(s.y-v)*2<height+s.h+3))return
      for(const s of sights){
        const overlap=Math.min(s.w,width,(s.w+width)/2-Math.abs(u-s.x))
        const reach=Math.min(s.h,height,(s.h+height)/2-Math.abs(v-s.y))
        if(overlap>0&&reach>0)cost+=.38*overlap*reach
      }
      // Avoid sending a leader through an unrelated pin or another name.
      for(let t=r+3;t<distance-1;t+=4){
        const ux=x+t*tx/distance,vy=y+t*ty/distance
        if(used.some(s=>Math.abs(s.x-ux)*2<s.w&&Math.abs(s.y-vy)*2<s.h))cost+=68
      }
      if(cost<score){score=cost;a=u;b=v;dx=tx;dy=ty;d=distance}
    }
    const limit=active?Math.max(w,h):r+clamp(f.m*8,19,47)
    for(let reach=r*1.2+6;reach<=limit&&reach<=score+5;reach+=6){
      for(let k=0;k<16;k++){
        const ax=sin(k*TAU/16),ay=-cos(k*TAU/16)
        consider(x+ax*reach+clamp(2*ax,-1,1)*width/2,y+ay*reach+clamp(2*ay,-1,1)*height/2)
      }
    }
    if(!Number.isFinite(score)||!active&&score>r+96)return
    const rect={id,x:a,y:b,w:width,h:height}
    used.push(rect);captions.push(rect)
    c.textAlign='center';c.textBaseline='middle'
    if(d>r*1.2+8){
      const line=new Path2D(),start=r*1.22/d
      line.moveTo(x+dx*start,y+dy*start)
      line.lineTo(x+dx,y+dy)
      pen(line,'',navy,active?3.2:2.35);pen(line,'',cream,active?1.3:.93)
      for(let t=r+4;t<d;t+=6)used.push({x:x+dx*t/d,y:y+dy*t/d,w:3,h:3})
    }
    if(active){
      const band=new Path2D()
      band.roundRect(a-width/2,b-height/2,width,height,7)
      pen(band,navy,'#ffdc8f',1.5)
    }else{
      c.lineWidth=4;c.strokeStyle='#fff6d5';c.strokeText(label,a,b)
    }
    c.fillStyle=active?cream:'#102f39';c.fillText(label,a,b+(active?1:0))
  }
  for(const p of marks){
    if(Math.hypot(p.x-p.u,p.y-p.v)<1)continue
    const leader=new Path2D();leader.moveTo(p.x,p.y);leader.lineTo(p.u,p.v)
    pen(leader,'',umber,3);pen(leader,'',cream,1.6)
    blot(p.u,p.v,2.1,2.1,cream)
  }
  for(const p of marks)at(p.x,p.y,p.r/12,()=>{
    const main=p.id===selected.id
    if(p.id==='you'){
      c.rotate(-read.yaw)
      const pointer=new Path2D('M0 -13L10 10L0 6L-10 10Z')
      pen(pointer,'',navy,6);pen(pointer,'#156080','#fff3ca',3)
      pen('M0 -8L7 7L0 4Z','#8ee5db')
      return
    }
    blot(0,0,14,14,navy);blot(0,0,12.5,12.5,cream)
    blot(0,0,10.6,10.6,main?'#b33f26':p.id==='momo'||p.id==='bear'?'#f4ad43':'#185f59')
    if(main)pen('M0 -9L2.13 -2.18L8 0L2.13 2.18L0 9L-2.13 2.18L-8 0L-2.13 -2.18Z','#ffec96')
    else if(p.id==='momo'){
      pen('M-5 2Q0 -6 5 2V4Q0 7 -5 4ZM-4 1L-8 0L-8 4M4 1L8 0L8 4M-5 0L-7 -3M5 0L7 -3',umber,umber,1.46)
      for(const x of [-7,7])pen('M'+x+' -2q-3 -1 -1 -5l1 2l1 -2q2 4 -1 5',umber,umber,.8)
      blot(-2,1.8,1,1,cream);blot(2,1.8,1,1,cream)
    }else if(p.id==='bear'){
      blot(0,3,5.2,4.2,navy)
      for(const x of [-6,-2,2,6])blot(x,Math.abs(x)>4?-2:-5,1.68,2,navy)
    }else blot(0,0,5.64,5.64,cream)
  })
  const goal=marks.find(p=>p.id===selected.id)
  if(goal)caption(goal,true)
  for(const p of marks){
    if(p.id===selected.id||p.id==='you'||p.label===goal?.label)continue
    if(f.sea||!compact||p.id==='beach'||p.id==='fields')caption(p)
  }
  return {marks,captions}
}

/** Render a still page on demand. Opening the journal creates the first
 * survey. The world has no map listeners or animation loop while playing. */
export function villageChart(canvas:HTMLCanvasElement,onPick:(id:string)=>void,onLegend:(keys:Set<string>)=>void){
  let state:{read:JournalReading,list:Place[],place:Place,closeup:boolean,sea:boolean}|undefined
  let land:ReturnType<typeof terrain>|undefined
  let keys:ReturnType<typeof labels>={marks:[],captions:[]}
  const c=canvas.getContext('2d')!
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!state||w<10||h<10)return
    const density=clamp(window.devicePixelRatio,w<560?2:1.5,2)
    canvas.width=Math.round(w*density);canvas.height=Math.round(h*density)
    c.scale(canvas.width/w,canvas.height/h)
    c.lineJoin='round';c.lineCap='round'
    const {read,list,place,closeup,sea}=state
    const f=chartFrame(w,h,read,closeup?place:undefined,sea)
    water(c,f);village(c,f,land??=terrain(),!read.turtle)
    if(sea&&guidedCourse(read))course(c,f,read)
    frame(c,f)
    keys=labels(c,f,read,list,place)
    const {marks}=keys
    canvas.setAttribute('aria-label',(closeup?'Close-up of ':'Route to ')+place.label+'. North is up. '+marks.map(p=>p.label).join(', ')+'.')
    onLegend(new Set(marks.filter(p=>p.id!==place.id).map(p=>p.id==='you'||p.id==='momo'||p.id==='bear'?p.id:'place')))
  }
  function nearest(e:MouseEvent){
    const {left,top}=canvas.getBoundingClientRect()
    const {marks,captions}=keys
    const distance=(p:typeof marks[number])=>Math.hypot(p.x+left-e.clientX,p.y+top-e.clientY)
    const name=captions.find(p=>Math.abs(e.clientX-left-p.x)*2<=p.w&&Math.abs(e.clientY-top-p.y)*2<=p.h)
    return name??marks.filter(p=>p.id!=='you'&&distance(p)<=Math.max(18,p.r)).sort((a,b)=>distance(a)-distance(b))[0]
  }
  canvas.addEventListener('pointermove',e=>{canvas.style.cursor=nearest(e)?'pointer':''})
  canvas.addEventListener('click',e=>{
    const p=nearest(e)
    if(p)onPick(p.id)
  })
  new ResizeObserver(draw).observe(canvas)
  return (read:JournalReading,list:Place[],place:Place,closeup:boolean,sea=false)=>{
    state={read,list,place,closeup,sea};draw()
  }
}
