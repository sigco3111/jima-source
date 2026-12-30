import * as T from 'three'
import {random,TAU} from './math.ts'

// Unrolled section through the cape, top to bottom. Every long brush mark
// closes on the same contour at the cut. Latitude and drift belong to the
// stone, so the veins hold still through a tide change and its reflection.
export function mineralPage(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  const W=canvas.width=1536,H=canvas.height=768
  const ctx=canvas.getContext('2d')!
  const randomAt=random(74031)
  const {sin,cos,min,max}=Math
  const range=(a:number,b:number)=>a+(b-a)*randomAt()
  const pick=(palette:string[])=>palette[Math.floor(randomAt()*palette.length)]
  const gradient=(a:number,b:number,inks:string[])=>{
    const g=ctx.createLinearGradient(0,a,0,b)
    inks.forEach((c,i)=>g.addColorStop(i/(inks.length-1),c))
    return g
  }
  function dab(x:number,y:number,l:number,r:number,colour:string,alpha:number,angle=0){
    ctx.globalAlpha=alpha
    ctx.fillStyle=colour
    ctx.beginPath()
    ctx.ellipse(x,y,l,r,angle,0,TAU)
    ctx.fill()
  }
  type Rule=(x:number)=>number
  const ripple=(x:number)=>{
    const a=x*TAU/W
    return 9*sin(a)+4*sin(a*6+.22)+3*cos(a*9)+1.7*sin(21*a+.314)+.9*cos(51*a)
  }
  // Two beds of blue shale interleave with a warm exposed seam. Leave
  // the upper paint translucent enough to see the bed underneath.
  const drift=(x:number,layer:number)=>{
    const a=x*TAU/W
    return ripple(x)*.57+7*cos(3*a+layer*.56)+5*sin(4*a-layer)+2.1*sin(13*a+.87*layer)+.92*cos(31*a)
  }
  function ribbon(f:Rule,thickness:Rule,ink:string|CanvasGradient,opacity:number,start=-4,end=W+4){
    ctx.fillStyle=ink
    ctx.globalAlpha=opacity
    ctx.beginPath()
    const n=Math.ceil((end-start)/4)
    for(let j=0;j<=n;j++){
      const x=start+(end-start)*j/n
      if(j)ctx.lineTo(x,f(x))
      else ctx.moveTo(x,f(x))
    }
    for(let j=n;j>=0;j--){
      const x=start+(end-start)*j/n
      ctx.lineTo(x,f(x)+thickness(x))
    }
    ctx.fill()
  }
  ctx.fillStyle=gradient(190,503,['#b7a591','#998e87','#78838e','#586c81','#425f70','#2e5666'])
  ctx.fillRect(0,0,W,H)
  const dust=['#526078','#685a61','#f6dcb1','#ba9076','#b5b7ad','#505768','#97a99b']
  const beds=[208,248,316,352,433]
  for(let layer=0;layer<beds.length;layer++){
    const bed=(x:number)=>beds[layer]+drift(x,layer)*.88
    const dip=(x:number)=>5+5*sin(11*x*TAU/W+layer)
    const width=(x:number)=>9+dip(x)+7*cos(4*x*TAU/W+layer)
    const reveal=(x:number)=>max(0,.17+.37*cos(layer+x*TAU*5/W)+.39*sin(x*TAU*9/W+layer)+.26*cos(layer*1.8-x*TAU*2/W))
    ribbon(bed,x=>width(x)*(.14+.86*reveal(x)),'#27394a',.36)
    ribbon(x=>bed(x)+width(x),x=>(2+dip(x)*.8)*reveal(x),layer===2?'#f5cf95':'#d7c3a6',layer%2?.19:.41)
    ribbon(x=>bed(x)+width(x)+1,x=>2.37*reveal(x),'#fae5bf',layer===2?.71:.39)
    ribbon(x=>bed(x)-15,x=>3+2.77*cos(7*x*TAU/W+layer),'#a5abb4',.26)
    for(let i=0;i<35;i++){
      const x=range(30,W-30),y=range(-19,28),length=min(range(12,147),W-x-2)
      const w=range(1.15,11),skew=range(-.18,.22)
      ribbon(t=>bed(t)+y+(t-x)*skew,t=>w*sin((t-x)/length*Math.PI),pick(dust),range(.105,.389),x,x+length)
    }
  }
  // Shadow planes break across the veins. Paint their rims sparingly
  // so broad patches of quiet rock survive between lighter chips.
  for(let i=0;i<63;i++){
    const x=range(30,W-110),y=range(214,411)
    const edge=range(14,95),high=range(19,77),lean=range(-33,18)
    const face=ctx.createLinearGradient(x,y,x+edge,y+high)
    const stone=pick(['#263751','#806052','#f3d7aa','#b4bdb2','#293e55'])
    face.addColorStop(0,stone);face.addColorStop(1,stone+'00')
    ctx.fillStyle=face;ctx.globalAlpha=range(.127,.37)
    ctx.beginPath()
    ctx.moveTo(x,y);ctx.lineTo(x+edge*.49,y-14)
    ctx.lineTo(x+edge*.81,y-11);ctx.lineTo(x+edge,y+high*.43)
    ctx.lineTo(x+edge+lean,y+high);ctx.lineTo(x+lean,y+high*.87);ctx.fill()
  }
  // Taper a broken joint through several beds. The warm edge catches
  // light above the line. Shorter offshoots never repeat across a tile.
  function cut(x:number,y:number,width:number,distance:number,direction:number,branch:boolean){
    const count=branch?6:10
    for(let j=0;j<count;j++){
      const len=distance/count*range(.57,1.4)
      const dx=len*(direction+range(-.62,.62))
      const base=branch?1-j/count:sin(Math.PI*j/count)
      const tip=branch?1-(j+1)/count:sin(Math.PI*(j+1)/count)
      const a=width*base,b=width*tip
      if(x+dx<3||x+dx>W-3)break
      for(const side of [1,0]){
        ctx.fillStyle=side?'#ffe0ad':'#29344b'
        ctx.globalAlpha=side?.41:.705
        const edge=side?1.35:0
        ctx.beginPath()
        ctx.moveTo(x+a*edge,y)
        ctx.lineTo(x+a*(edge+1),y)
        ctx.lineTo(x+dx+b*(edge+1),y+len)
        ctx.lineTo(x+dx+b*edge,y+len)
        ctx.fill()
      }
      if(!branch&&j===3&&randomAt()<.54)cut(x,y,a*.9,distance*.47,direction>0?-1.23:1.23,true)
      x+=dx;y+=len
    }
  }
  for(let i=0;i<14;i++)cut((i+range(.17,.84))*W/14,range(201,375),range(1.03,4.27),range(51,167),range(-1.1,1.21),false)
  // Rain lingering in the hollows carries darker minerals down across
  // the strata. These broad, pale washes break up the finer parallel marks.
  for(let i=0;i<73;i++){
    const x=range(44,W-44),y=range(197,348),s=range(3,41)
    const h=range(32,153),drift=range(-13,13)
    const ink=pick(['#435268','#495665','#335170','#c0a58c','#efc58c','#acb6a7'])
    ctx.globalAlpha=range(.074,.24)
    ctx.fillStyle=gradient(y,y+h,[ink+'00',ink,ink+'00'])
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.quadraticCurveTo(x+s*.48,y+h*.39,x+s,y+h*.33)
    ctx.lineTo(x+s+drift*.5,y+h*.76);ctx.lineTo(x+drift,y+h)
    ctx.lineTo(x+drift*.8-s*.39,y+h*.65)
    ctx.fill()
  }
  // Quartz flecks and tiny orange inclusions collect in little families.
  for(let i=0;i<237;i++){
    const x=range(14,W-14),y=range(216,451),c=pick(dust)
    for(let j=0;j<9;j++){
      const a=x+range(-14,14),b=y+range(-7,7),r=range(.435,2.13)
      dab(a,b,r*range(1,2.9),r,c,range(.203,.704),-.19)
      if(j===0)dab(a,b-r,r*1.37,r*.43,'#f2dcb5',.78,-.19)
    }
  }
  // Salt freckles at the scale of a fingernail, gathered in pockets of
  // the stone. Cool grey centres break at an occasional chalk crescent.
  for(let i=0;i<77;i++){
    const x=range(31,W-31),y=range(219,449),s=range(.26,1.073)
    for(let j=0;j<19;j++){
      const a=x+range(-22,22)*s,b=y+range(-17,17)*s,r=range(.67,3.61)*s
      dab(a,b,r*1.2,r*.95,'#d6cf9f',.45)
      dab(a,b+r*.31,r,r*.86,'#708481',.61)
      if(j%5===0)dab(a-.13*r,b-.63*r,.57*r,.326*r,'#f1dfac',.72)
    }
  }
  // Save the uncolonised version for loose shale. Fade its cap into a
  // single warm shade before the unrolled texture closes at the pole.
  ctx.globalAlpha=1
  ctx.drawImage(canvas,0,199,W,313,0,512,W,256)
  ctx.fillStyle=gradient(541,596,['#938a84','#938a8400'])
  ctx.fillRect(0,512,W,86)
  // A narrow band of reflected sky lies under the green edge of the
  // cushion moss. Larger islands break away into the cracks below.
  const lip=(x:number)=>{
    const a=x*TAU/W
    return 216+24*sin(a*3)+18*sin(8*a+1.5)+9*sin(15*a)+4.1*sin(23*a)+3*sin(39*a)+1.6*cos(93*a)+.74*cos(211*a)
  }
  const shelf=(x:number)=>10+6*sin(x*11*TAU/W)+4*cos(x*23*TAU/W)
  ribbon(lip,x=>shelf(x)+15,'#253b46',.127)
  ribbon(lip,x=>shelf(x)+6,'#233b43',.291)
  ribbon(lip,shelf,'#213741',.486)
  ribbon(x=>lip(x)+shelf(x),x=>1.36+1.29*sin(19*x*TAU/W),'#dfc699',.383)
  const parsley=['#305957','#4e7944','#629034','#87a745','#9dbb3e','#c0ce48','#e7d55d']
  const turf=gradient(65,248,['#ccc75c','#aabb45','#72994b','#487657','#254e4d'])
  ribbon(lip,()=>-312,turf,1)
  ribbon(lip,x=>-11-4*cos(37*x*TAU/W),'#45612d',.73)
  ribbon(x=>lip(x)-10,x=>-5-4.9*sin(x*31*TAU/W),'#9caf45',.54)
  for(let i=0;i<352;i++){
    const x=range(16,W-17),y=range(55,lip(x)-12)
    const s=range(3,15),c=pick(parsley)
    dab(x,y,s*1.47,s*.56,c,range(.084,.359),.26*cos(.025*x))
  }
  for(let i=0;i<151;i++){
    const x=range(17,W-17),y=lip(x)+range(-59,46)
    const s=range(1.53,7.17),hue=Math.floor(range(1,5))
    const count=range(3,14)
    for(let j=0;j<count;j++){
      const u=x+range(-12,12),v=y+range(-7,7)+j*.33,r=s*range(.29,.94)
      dab(u,v+r*.61,r*1.16,r*.92,'#283d3f',.625)
      dab(u,v,r*1.17,r,parsley[hue],.95)
      dab(u-r*.25,v-r*.54,r*.79,r*.39,parsley[hue+2],.91)
    }
  }
  for(let i=0;i<2111;i++){
    const x=range(3,W-3),y=range(51,lip(x)-9),s=range(.51,1.7)
    dab(x,y,s,s*range(1.13,2.53),pick(parsley),range(.31,.83),.13+cos(.04*x)*.61)
  }
  for(let i=0;i<87;i++){
    const x=range(18,W-18),y=range(103,lip(x)+17)
    const s=range(.53,1.5)
    for(let j=0;j<23;j++){
      const a=x+range(-9,9)*s,b=y+range(-6,6)*s,r=range(.51,1.42)*s
      dab(a,b,r*.76,r*2.3,pick(parsley),range(.26,.69),-.55+.43*sin(.6*a))
    }
  }
  // Wind-torn edges between the cushions. Only a few short tips catch
  // the sun, leaving broad shapes that still read from across the bay.
  for(let i=0;i<521;i++){
    const x=range(9,W-9),s=range(.43,1.5),a=range(-.77,.66),y=lip(x)
    const hue=Math.floor(range(1,5))
    for(let j=0;j<8;j++){
      const X=x+s*range(-3,3),Y=y+s*range(-16,3),r=s*range(.47,1.625)
      dab(X,Y+r,r*1.11,r*1.8,'#244643',.624,a)
      dab(X,Y,r,r*2.16,parsley[hue],.79,a)
      if(j%3===0)dab(X,Y-r,r*.78,r*1.36,parsley[hue+2],.74,a)
    }
  }
  // Let the lines dissolve into one colour at the poles of a boulder.
  // The last white row is shared by unpainted shell and coral geometry.
  ctx.globalAlpha=1
  ctx.fillStyle=gradient(42,97,['#aebc51','#aebc5100'])
  ctx.fillRect(0,0,W,98)
  ctx.fillStyle=gradient(449,499,['#2e566600','#2e5666'])
  ctx.fillRect(0,449,W,63)
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,W,24)
  const map=new T.CanvasTexture(canvas)
  map.wrapS=T.RepeatWrapping
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  map.name='Shale, amber, moss'
  return map
}

// Citrus-coloured wax along each rib and small drops caught in the fork.
// The existing folded leaves have a continuous root-to-tip UV coordinate.
export function saltLeaf(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  const W=canvas.width=160,H=canvas.height=256,c=canvas.getContext('2d')!
  const grad=c.createLinearGradient(0,0,W,0)
  for(const [stop,col] of [[0,'#fffb98'],[.055,'#f6efaf'],[.14,'#e1e897'],[.43,'#bad578'],[.49,'#9fb678'],[.51,'#fffac1'],[.54,'#fcf7ad'],[.61,'#bed083'],[.92,'#b4d092'],[1,'#fff298']] as const)grad.addColorStop(stop,col)
  c.save()
  c.beginPath()
  c.moveTo(.5*W,0)
  c.bezierCurveTo(.746*W,0,1.07*W,98,.827*W,175)
  c.quadraticCurveTo(.741*W,222,.5*W,H)
  c.quadraticCurveTo(.112*W,200,.091*W,158)
  c.bezierCurveTo(.03*W,66,.259*W,0,.5*W,0)
  c.clip()
  c.fillStyle=grad
  c.fillRect(0,0,W,H)
  c.fillStyle='#fff4b1'
  c.fillRect(76,0,6,H)
  c.strokeStyle='#ffec89';c.lineWidth=7
  c.stroke()
  for(const side of [-1,1]){
    for(let j=0;j<9;j++){
      const y=66+j*21+side*8
      c.strokeStyle=j%3?'#fffde1a8':'#ffffe8ca'
      c.lineWidth=j%3?2.21:3.42
      c.beginPath()
      c.moveTo(80+side*2,y)
      c.quadraticCurveTo(80+side*60,y-32,80+side*83,y-76)
      c.stroke()
    }
    for(let j=0;j<5;j++){
      const a=j*13+side*4,x=80+(35+8*Math.sin(a))*side,y=59+a
      c.fillStyle='#fff8d3'
      c.beginPath();c.ellipse(x,y,1.83,3.5,.47*side,0,TAU);c.fill()
    }
  }
  c.restore()
  c.fillStyle='#cbdb8b'
  c.fillRect(0,H-9,W,9)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.name='Saltleaf midrib'
  map.anisotropy=2
  return map
}
