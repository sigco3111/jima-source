import * as T from 'three'
import {at} from './shape.ts'
import {print} from './lettering.ts'
import {drawChime} from './carillon.ts'
import type {World,Update} from './world.ts'
import type {Speech} from './voices.ts'
import {mix,random,TAU} from './math.ts'

// Fold lines and the coastal wash are under the ink. The chimes use the
// actual enamel dies from the shrine, in the order drawn in the journal.
function chart(c:CanvasRenderingContext2D){
  const stroke=(d:string,color:string,w:number)=>{
    c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d))
  }
  const fill=(d:string,color:string)=>{
    c.fillStyle=color;c.fill(new Path2D(d))
  }
  const disk=(x:number,y:number,r:number,color:string)=>{
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
  }
  c.lineCap=c.lineJoin='round'
  const edge='M-119-76L-69-77L-64-74L-63-76L-2-75L1-77L83-76L117-77L119-13L115-9L119-10L118 75L38 77L2 75L-1 77L-86 76L-91 73L-92 76L-119 75L-117 34L-119 18Z'
  const paper=c.createLinearGradient(-119,0,119,0)
  for(const [x,tone] of ['#dfab62','#f9de9d','#ffedba','#ebbf79','#fff2bb','#ffdf94','#e5ac60'].entries())
    paper.addColorStop([0,.08,.37,.496,.503,.91,1][x],tone)
  c.fillStyle=paper;c.fill(new Path2D(edge))
  stroke(edge,'#864629',1.4)
  stroke('M-116-73L-59-74L-45-72L-2-73M1-73L37-74M-116-71L-115-31M-115 72L-10 73M31 73L115 72','#fff3c7',1.1)
  stroke('M-113-69L0-68L112-70L113 68L-113 69Z','#a05732',1.1)
  stroke('M-108-65L1-66L108-65M-108 65L58 65M-110-47V56M109-57V27','#b67739',.65)
  const grain=random(93)
  for(let i=0;i<1450;i++){
    c.fillStyle=i%3?'#b96d2b22':'#fffbd474'
    c.fillRect(grain()*229-114,grain()*142-71,.3+grain()*1.8,.16+grain()*.52)
  }
  // Seawater stain and broken hachures at the edge of the chart.
  fill('M-111-21L-88-31L-84-27L-57-34L-23-22L-5-26L23-24L37-32L76-21L108-30L102-14L111 4L106 29L84 18L44 32L19 25L-4 31L-26 20L-58 28L-100 19L-110 24Z','#307e784f')
  stroke('M-108-13L-92-20L-97-11L-80-6L-101 9L-100 15L-110 18M108-20L99-17L103-9L88-5L97 4L95 18L107 22M-50 26L-22 18L-14 27M24-22L34-25L37-19L49-22','#547358',1)
  stroke('M-105-8L-100-12M-106-3L-98-9M-105 3L-100 0M100 6L106 2M99 11L107 6M101 14L107 11M-42 28L-34 23M-37 29L-31 25M31-28L33-30M35-28L39-31','#977042',.8)
  c.setLineDash([3,3])
  stroke('M-109 24Q-86 21-67-2T0-2T67-2Q98-1 108-31','#ad4435',1.8)
  c.setLineDash([])
  stroke('M-78-35Q-2-33 107-36M-107 34Q-32 32 74 35','#945235',.9)
  c.font='bold italic 17px Georgia,serif'
  c.fillStyle='#4d2b28'
  c.fillText('Haven',-54,-49,49)
  c.fillText('Arrival bells',52,-49,104)
  for(const y of [-52,-48,-44])stroke(`M-23 ${y}q4-3 8 0t8 0`,'#26716c',1.7)
  c.save()
  c.translate(-94,-48);c.rotate(-.14);c.scale(.85,.85)
  disk(0,0,12,'#80422d');disk(0,0,11,'#fff0b6')
  fill('M-9-9L0-4L9-9L4 0L9 9L0 4L-9 9L-4 0Z','#b57936')
  const rose='M-15 0L-3-3L0-16L3-3L15 0L3 3L0 17L-3 3Z'
  fill(rose,'#fff1b8');stroke(rose,'#733122',1)
  fill('M0-16V0L-3-3ZM15 0H0L3-3ZM0 17V0L3 3ZM-15 0H0L-3 3Z','#a73d2d')
  disk(0,0,2,'#e98d28')
  c.restore()
  for(const [k,index] of [2,0,1].entries()){
    const x=66*(k-1)
    disk(x+.4,-.8,29.5,'#91552363')
    drawChime(c,index,x,-2,57)
  }
  c.fillStyle='#662e28'
  c.font='bold italic 14px Georgia,serif'
  c.fillText('Water, then wing, then light.',-18,49,172)

  // Turquoise ribbon and the four-point wax stamp on Nao's rolled chart.
  c.translate(91,47);c.scale(.94,.94)
  const ribbon='M-11 3Q-15 17-28 19L-22 21L-23 27Q-6 21-2 9Q5 18 23 19L19 14L24 11Q10 10 9 3Z'
  fill(ribbon,'#12766e');stroke(ribbon,'#573629',1)
  stroke('M-10 7Q-14 16-23 19M-6 11Q-10 19-20 23M7 8Q14 13 20 12M3 11Q9 16 18 17','#fbcd62',.8)
  const wax='M-15-3Q-18-9-11-11Q-10-17-3-15Q1-19 6-15Q15-16 14-8Q20-4 16 1Q19 7 13 9Q12 16 5 15Q1 20-5 16Q-13 17-13 10Q-20 7-15-3Z'
  fill(wax,'#d7492c');stroke(wax,'#862624',1.8)
  disk(0,0,12,'#852727');disk(0,0,11,'#ff9645');disk(0,0,10,'#ac3023')
  fill('M0-9Q1-1 9 0Q1 1 0 9Q-1 1-9 0Q-1-1 0-9Z','#ffd474')
  stroke('M-13-6Q-8-14-4-13M2-14L5-13M-14 1L-13 4M5 13Q11 11 12 7','#ff9848',1.7)
}

// A folded scrap of a chart, between a jar and the curlfin. The edge on
// the wooden bench is a hinge. The loose corner catches each footstep.
export function fieldNote(w:World,open:(speech:Speech)=>void,remember:(turned:boolean)=>void):Update{
  const desk=w.root.getObjectByName('The spiral house')!
  const leaf=at(desk,[1.819,.7678,-.365],-1.676)
  const page=print(leaf,240,156,chart,0,4)
  page.material.side=T.DoubleSide
  page.material.depthWrite=true
  page.material.transparent=false
  page.material.alphaTest=.72
  page.geometry.dispose()
  page.geometry=new T.PlaneGeometry(240,156,14,12)
  page.scale.setScalar(.001)
  page.rotation.x=-Math.PI/2
  page.castShadow=true
  const a=page.geometry.attributes.position
  const anchor=at(leaf,[0,.04,0])
  anchor.name='Read the folded chart'
  let hover=0,raised=false
  w.addAction({anchor,reach:2.1,radius:.139,focus:v=>raised=v,use(){
    remember(false)
    open({speaker:'A note in the margin',text:'Mist over the turn again. Momo, if Kei comes in before I’m back, give me a call. I’ll be on the salve trail.   — Nao',
      choices:['Turn the chart over','Fold it away'],select:i=>{
        if(i!==0)return
        remember(true)
        open({speaker:'The other side',text:'Three little bells. To send a light to the lost, ring them as the day begins. A wave, a wing, and at last the sun.',
          choices:['Fold it away'],select:()=>{}})
      }})
  }})
  return (t,dt,eye)=>{
    if(!raised&&hover<.001&&Math.abs(eye.x-leaf.parent!.position.x)>7)return
    hover=mix(hover,+raised,1-Math.exp(-dt*7))
    for(let i=0;i<a.count;i++){
      const u=a.getX(i)/120,v=a.getY(i)/78
      a.setZ(i,1.55*(1-Math.abs(u))+(3+21*hover+1.28*Math.sin(t*3))*Math.max(0,.684*u-.43*v)**4)
    }
    a.needsUpdate=true
  }
}
