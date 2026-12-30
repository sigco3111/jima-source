import {coast,ground,type XZ} from './map.ts'
import {chartSurvey} from './luma-chart-map.ts'
import {clamp,mix,noise,random,smooth} from './math.ts'
import {havenBounds} from './village-chart.ts'

// Trace the same survey as the expedition chart. Only paint the relief of
// the playable island, with enough detail to read the fork up to Sunfold.
function outline(ring:XZ[]){
  const ink=new Path2D()
  const [a,b]=ring[ring.length-1]
  ink.moveTo((a+ring[0][0])/2,(b+ring[0][1])/2)
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
    ink.quadraticCurveTo(x,z,(x+u)/2,(z+v)/2)
  }
  ink.closePath()
  return ink
}

const {west,east,north,south}=havenBounds
function pigment(){
  const cols=east-west+1,rows=south-north+1
  const soil=new Float32Array(cols*rows),height=new Float32Array(soil.length)
  for(let i=0;i<soil.length;i++){
    const x=west+i%cols,z=north+Math.floor(i/cols)
    if((soil[i]=coast(x,z))>0)height[i]=ground(x,z)
  }
  const canvas=document.createElement('canvas')
  canvas.width=cols;canvas.height=rows
  const c=canvas.getContext('2d')!,page=c.createImageData(cols,rows)
  for(let i=0;i<soil.length;i++){
    const x=west+i%cols,z=north+Math.floor(i/cols),y=height[i]
    const patch=noise(x*.117,z*.144),grain=noise(x*.46,z*.63)
    const d=soil[i]+.67*grain+.85*patch
    const fall=(height[i+1]-height[i-1])*.09+(height[i+cols]-height[i-cols])*.065
    const light=1+clamp(fall,-.25,.18)*smooth(1,4,d)+.047*grain+.041*patch
    let r=163,g=198,b=87
    function wash(f:number,a:number,h:number,k:number){r=mix(r,a,f);g=mix(g,h,f);b=mix(b,k,f)}
    wash(smooth(-.78,.97,patch),225,218,101)
    wash(smooth(.74,4.4,y+patch),89,158,83)
    wash(smooth(5,11,y+patch),64,126,98)
    wash(smooth(10,14,y),177,201,104)
    wash(smooth(.5,1.8,Math.abs(fall)*3),129,149,127)
    wash(smooth(7.2,3,d),239,182,100)
    wash(smooth(4,.4,d),255,231,164)
    page.data.set([r*light,g*light,b*light,255],4*i)
  }
  c.putImageData(page,0,0)
  return canvas
}

export function terrain(){
  const survey=chartSurvey(),shore=outline(survey.coast[0]),relief=pigment()
  const hills=survey.contours.map(outline)
  return (c:CanvasRenderingContext2D,m:number)=>{
    const stroke=(p:Path2D,width:number,col:string)=>{
      c.lineWidth=width;c.strokeStyle=col;c.stroke(p)
    }
    c.save()
    // Sunlit shelves and broken foam at two different distances from the
    // sand. The spaces between the strokes keep inlets open at small scales.
    for(const [width,col] of [[25,'#47dbc12b'],[17,'#4de4bd60'],[11,'#75e2bf85'],[6,'#a0efd2b5']] as const)
      stroke(shore,width,col)
    c.setLineDash([2,5,11,6,18,2,3,9]);stroke(shore,11,'#c9f8d8aa')
    c.setLineDash([]);stroke(shore,10.3,'#6cd3be')
    c.setLineDash([19,4,3,2,8,19]);stroke(shore,6.7,'#e1fbe0ba')
    c.setLineDash([]);stroke(shore,5.4,'#85e0c7')
    stroke(shore,3.4,'#fff6ce')
    c.clip(shore)
    c.drawImage(relief,west-.5,north-.5,relief.width,relief.height)
    const rng=random(719)
    for(let i=0;i<2670;i++){
      const x=west+rng()*(east-west),z=north+rng()*(south-north)
      // A pale loaded edge followed by a few dry bristle marks.
      const len=.42+2.42*rng()
      c.beginPath();c.moveTo(x,z)
      c.quadraticCurveTo(x+len*.32,z-.72,x+len,z-.32)
      c.lineTo(x+len*.47,z-.18);c.lineTo(x+len*.63,z-.06)
      c.fillStyle=i%3?'#fff69856':'#335f482e';c.fill()
    }
    for(const ring of hills){
      stroke(ring,.94,'#143b4124')
      stroke(ring,.66/m,'#25464175')
      c.save();c.translate(-.25,-.34)
      stroke(ring,.42,'#f5ee935f');c.restore()
    }
    stroke(shore,2.3,'#ffdf95')
    c.restore()
    stroke(shore,1.12/m,'#77523f')
  }
}
