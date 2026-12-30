import {coast,ground,isHavenCoast,type XZ} from './map.ts'
import {upperHeight,eastGrid} from './uplands.ts'
import {clamp,mix,noise,smooth} from './math.ts'

// Keep both axes in metres. The negative z axis points to the top of the page.
export function chartFrame(w:number,h:number){
  const m=Math.max(.01,Math.min((w-20)/492,(h-18)/341))
  const x0=w/2-175*m,z0=h/2+39*m
  return {w,h,m,x0,z0,at:(x:number,z:number):XZ=>[x0+m*x,z0+m*z]}
}
export type Frame=ReturnType<typeof chartFrame>

// A 3 m survey right across the island. Use the same terrain profile as
// the eastern mesh, without generating four of its 60 cm vertices per sample.
const step=3,left=-42,north=-210,cols=152,rows=115
const levels=[1.65,3.36,5.34,7.7,10.3,13,15.7,18.4,21.1,23.8,26.5,29.2,31.9]
// Stay inside the original western grid, away from the overlap of the
// two height fields. Refined sub-cell samples use the same profile.
function shore(x:number,z:number){
  return x<108&&(z< -66||z>48)?-40:coast(x,z)
}
function elevation(x:number,z:number,d:number){
  // Moon Cape extends into the longitude of the archived eastern grid.
  return d<=0?0:!isHavenCoast()&&x>=eastGrid.x?upperHeight(x,z,d):ground(x,z)
}
export function chartSurvey(){
  const land=new Float32Array(cols*rows),height=new Float32Array(land.length)
  for(let i=0;i<land.length;i++){
    const x=left+i%cols*step,z=north+Math.floor(i/cols)*step
    const d=land[i]=shore(x,z)
    height[i]=elevation(x,z,d)
  }

  // Adjacent cells share an integer edge key. Stitch the crossing segments
  // before drawing so each shoreline gets an unbroken outline and a wash.
  function trace(field:Float32Array,level:number){
    const edges=new Map<number,number[]>()
    function link(a:number,b:number){
      if(!edges.has(a))edges.set(a,[])
      if(!edges.has(b))edges.set(b,[])
      edges.get(a)!.push(b)
      edges.get(b)!.push(a)
    }
    for(let i=0;i<field.length-cols;i++){
      if((i+1)%cols===0)continue
      const a=field[i],b=field[i+1],c=field[i+cols+1],d=field[i+cols]
      if(a<=level&&b<=level&&c<=level&&d<=level)continue
      const mask=+(a>level)+2*+(b>level)+4*+(c>level)+8*+(d>level)
      const t=i*2,l=t+1,r=t+3,f=t+2*cols
      switch(mask){
        case 1:case 14:link(t,l);break
        case 2:case 13:link(t,r);break
        case 3:case 12:link(l,r);break
        case 4:case 11:link(r,f);break
        case 6:case 9:link(t,f);break
        case 7:case 8:link(l,f);break
        case 5:case 10:
          if((a+b+c+d>level*4)===(mask===5)){link(t,r);link(l,f)}
          else{link(t,l);link(r,f)}
      }
    }
    const rings:XZ[][]=[]
    for(const start of edges.keys()){
      const ring:XZ[]=[]
      let k=start
      do{
        const [a,b]=edges.get(k)!
        const i=k>>1,vertical=k&1,j=i+(vertical?cols:1)
        const x=left+i%cols*step,z=north+Math.floor(i/cols)*step
        let t=(level-field[i])/(field[j]-field[i])
        // A cliff and a strip of sea can occupy one survey edge. Linear
        // interpolation across them carries lower contours over the water.
        // Resolve only coastal edges to sub-grid precision, retaining the
        // same edge keys and stitched rings.
        if(Math.min(land[i],land[j])<=step){
          let lo=0,hi=1,from=field[i],to=field[j]
          for(let n=0;n<6;n++){
            t=(lo+hi)*.5
            const u=vertical?x:x+step*t,v=vertical?z+step*t:z,d=shore(u,v)
            const value=field===land?d:elevation(u,v,d)
            if((value>level)===(from>level)){lo=t;from=value}
            else{hi=t;to=value}
          }
          t=mix(lo,hi,(level-from)/(to-from))
        }
        ring.push([vertical?x:x+step*t,vertical?z+step*t:z])
        edges.delete(k)
        k=edges.has(a)?a:b
      }while(edges.has(k))
      if(ring.length>4)rings.push(ring)
    }
    return rings
  }
  // The blue shadow falls on southeast slopes. Layers of warm and cool ink
  // grade into one another instead of drawing hard edges around each biome.
  const rgb=new Uint8ClampedArray(land.length*4)
  for(let i=0;i<land.length;i++){
    const x=left+i%cols*step,z=north+Math.floor(i/cols)*step,y=height[i]
    const variation=noise(.058*x,.05*z),f=variation*6
    const shade=clamp(((height[i+1]-height[i-1])*.68+(height[i+cols]-height[i-cols])*.54)*.055,-.23,.19)
    const light=land[i]>0?1+(shade+.057*variation)*smooth(0,5,land[i]):1
    let r=186,g=201,b=120
    function paint(t:number,R:number,G:number,B:number){r=mix(r,R,t);g=mix(g,G,t);b=mix(b,B,t)}
    paint(smooth(4,13,y),113,161,116)
    paint(smooth(12,18,y),80,130,113)
    paint(smooth(16,25,y+f*.29),152,161,139)
    paint(smooth(22,32,y+f*.35),251,229,183)
    paint(smooth(302,363,x+f)*smooth(-103,-42,z+f),234,191,125)
    paint(smooth(24,74,z+f),106,183,153)
    paint(smooth(9,2,land[i]),239,201,127)
    paint(smooth(4.2,.65,land[i]),255,230,167)
    rgb.set([r*light,g*light,b*light,255],i*4)
  }
  return {rgb,coast:trace(land,0),contours:levels.flatMap(h=>trace(height,h))}
}

export function terrain(){
  const map=chartSurvey()
  function lines(rings:XZ[][]){
    const path=new Path2D()
    for(const ring of rings){
      const [a,b]=ring[ring.length-1]
      path.moveTo((a+ring[0][0])/2,(b+ring[0][1])/2)
      for(let i=0;i<ring.length;i++){
        const [u,v]=ring[i],[x,z]=ring[(i+1)%ring.length]
        path.quadraticCurveTo(u,v,(u+x)/2,(v+z)/2)
      }
      path.closePath()
    }
    return path
  }
  const shore=lines(map.coast),hill=lines(map.contours)
  const relief=document.createElement('canvas')
  relief.width=cols;relief.height=rows
  relief.getContext('2d')!.putImageData(new ImageData(map.rgb,cols,rows),0,0)
  return (c:CanvasRenderingContext2D,m:number)=>{
    const stroke=(path:Path2D,w:number,color:string)=>{
      c.strokeStyle=color;c.lineWidth=w;c.stroke(path)
    }
    for(const [w,s] of [[27,'#8ef1d32b'],[18,'#8fecc85b'],[10,'#a1f1cd83'],[5,'#f7f3c7bf']] as const)stroke(shore,w,s)
    c.save()
    c.setLineDash([4,3,12,7,18,2])
    stroke(shore,12,'#dbffed91')
    c.setLineDash([])
    stroke(shore,10.65,'#75c6b5')
    stroke(shore,6,'#ffeeb7')
    c.clip(shore,'evenodd')
    c.drawImage(relief,left-step/2,north-step/2,cols*step,rows*step)
    stroke(hill,.58/m,'#435b4769')
    stroke(shore,2.8,'#ffeab2')
    c.restore()
    stroke(shore,1.08/m,'#5f523b')
  }
}
