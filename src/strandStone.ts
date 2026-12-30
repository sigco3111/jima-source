import * as T from 'three'
import {Draw} from './shape.ts'
import {clamp,smooth,TAU,random} from './math.ts'

const {sin,cos,abs,max,min,floor}=Math

// A vertical probe against only the newly built boulder. Root the plant
// in the tilted, chipped surface, even when the high point is off-centre.
export function onRock(d:Draw,start:number,x:number,z:number,bed:number,end=d.indices.length){
  const p=d.pos
  let y=bed
  for(let i=start;i<end;i+=3){
    const a=3*d.indices[i],b=3*d.indices[i+1],c=3*d.indices[i+2]
    if(x<min(p[a],p[b],p[c])||x>max(p[a],p[b],p[c]))continue
    const ax=p[a]-p[c],az=p[a+2]-p[c+2],bx=p[b]-p[c],bz=p[b+2]-p[c+2]
    const det=ax*bz-az*bx
    if(abs(det)<1e-11)continue
    const u=((x-p[c])*bz-(z-p[c+2])*bx)/det,v=((z-p[c+2])*ax-(x-p[c])*az)/det
    if(u>=0&&v>=0&&u+v<=1)y=max(y,u*p[a+1]+v*p[b+1]+(1-u-v)*p[c+1])
  }
  return y
}

// Folded blades and pearl caps meet in a point. Skip zero-area faces
// at these tips before sharing the batch between both cameras.
export function trimTips(d:Draw){
  const p=d.pos,ids=d.indices
  const same=(a:number,b:number)=>abs(p[a]-p[b])+abs(p[a+1]-p[b+1])+abs(p[a+2]-p[b+2])<1e-7
  let end=0
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i],b=ids[i+1],c=ids[i+2]
    if(same(3*a,3*b)||same(3*b,3*c)||same(3*c,3*a))continue
    ids[end++]=a;ids[end++]=b;ids[end++]=c
  }
  ids.length=end
  return d
}

// Keep the fixed shore survey intact. The same triangulation continues to
// support the plants and the foam bake even when the visible rim is polished.
export type Outcrop={
  rim:number,first:number,end:number,rings:number,rows:number,sections:number
  x:number,z:number,r:number,seed:number,moss:boolean,bed:number,h:number,support:T.Vector3[]
}

export function erode(src:Draw,blocks:Outcrop[],material:T.Material,parent:T.Group,
  waterline:(d:Draw,first:number,x:number,z:number,r:number)=>void,
  settle:(d:Draw,offset:number,face:number,block:Outcrop,blocks:Outcrop[])=>void){
  const d=new Draw(),p=src.pos,join:number[]=[],poles:number[]=[]
  let start=0,vStart=0
  function retain(end:number,vEnd:number){
    // Keep the shell clusters and submerged rubble with their own pigment.
    const offset=d.count-vStart
    for(let i=3*vStart;i<3*vEnd;i+=3){
      d.pos.push(p[i],p[i+1],p[i+2])
      d.colors.push(src.colors[i],src.colors[i+1],src.colors[i+2])
      d.uv.push(.5,.995)
    }
    for(let i=start;i<end;i+=3){
      const a=src.indices[i],b=src.indices[i+1],c=src.indices[i+2]
      d.indices.push(a+offset,b+offset,c+offset)
    }
  }
  for(const block of blocks){
    const {rim,first,end,rings,rows,sections,x,z,r,seed,moss,bed,h}=block
    retain(first,rim)
    start=end
    vStart=rim+(sections+1)*(rows+1)
    const offset=d.count,face=d.indices.length
    const seamCount=join.length,poleCount=poles.length
    const sprayEdge=r>.316&&bed<.168
    const lay=(polish:boolean)=>{
      // Round the exposed cobbles too. Keep the existing silhouette
      // where the moving spray and the water chart meet the shore.
      const broad=polish&&(r>.406||!sprayEdge&&bed>.082&&h>.109)
      const n=broad?sections*1.5:sections
      const shoulder=r>.403||broad&&r>.294
      const extra=polish&&shoulder?(r>.971?4:r>.566?3:2):0
      const m=rows+extra
      const stride=3*(sections+1)
      // A two-to-three cubic split rounds off the corners of the survey
      // without making every little patch four times as expensive.
      const coord=(base:number,dim:number,f:number)=>{
        const a=base+dim
        if(!f)return p[a]
        const i=(base-3*rim)%stride
        const left=i===0?a+3*(sections-1):a-3
        const right=i+6>3*sections?a+6-3*sections:a+6
        return f===2?(21*p[a]+9*p[a+3]-2*p[left]-p[right])/27:
                     (9*p[a]+21*p[a+3]-p[left]-2*p[right])/27
      }
      let low=p[3*rim+1]
      for(let i=0;i<sections;i++)low=min(low,p[3*rim+stride+3*i+1]-.13*r)
      // Nearby survey seeds can differ by less than a tenth of a radian.
      // Keep their outline, but give each exposure its own layer depth and
      // dip. The unrolled paint still meets itself after one revolution.
      const strike=3.741*seed+x*1.717-z*.689
      const twist=sin(strike*2.063),flip=cos(strike)>.11?1:-1
      const warmth=.091*sin(strike+1.435)
      const sample=random(floor(seed*900711))
      const patina=(sample()-.5)*.618
      const cap=.243*(sample()-.619)
      const rockTone=.922+.226*sample()
      const dipX=.113*sin(strike),dipZ=.081*cos(strike+.73)
      for(let j=0;j<=m;j++){
        // Extra sampling where the exposed sides turn into the upper shelf.
        const row=j<=rows-extra?j:rows-(m-j)*.5
        const rowBase=3*rim+floor(row)*stride
        const level=row===0?0:(row+rings-rows)/rings
        const roll=clamp((level-.358)/.642)
        const side=sin(Math.PI*roll)
        const turned=level>.5&&level<.8?sin((level-.5)*Math.PI/.3):0
        for(let i=0;i<=n;i++){
          const u=(i===n?0:i)/n,a=TAU*u
          const base=rowBase+3*floor((i%n)*sections/n),step=broad?i%3:0
          let px=coord(base,0,step),py=coord(base,1,step),pz=coord(base,2,step)
          if(!Number.isInteger(row)){
            // Sample the rounded shoulder with a horizontal tangent at
            // the crown. A linear split here would leave a pointed rim.
            const curve=(v:number,k:number)=>{
              const q=coord(base+stride,k,step)
              const before=coord(base-stride,k,step)
              const after=row<rows-1?coord(base+2*stride,k,step):k===1?v:2*q-v
              return .5625*(v+q)-.0625*(before+after)
            }
            px=curve(px,0);py=curve(py,1);pz=curve(pz,2)
          }else if(extra&&row>=rows-extra&&row<rows){
            const round=(v:number,k:number)=>coord(base-stride,k,step)+coord(base+stride,k,step)-2*v
            px+=.071*round(px,0)
            py+=max(-.003,.17*round(py,1))
            pz+=.071*round(pz,2)
          }
          // Wind and salt hollow out the softer stratum below the brow.
          if(j===0)py=low
          const tilt=.036*cos(a+seed)+.022*sin(3*a+seed)-.011*sin(7*a+2*seed)
          const seam=roll+(tilt+.31*(clamp(.048+(py-bed)/max(.064,h)) - roll))*side
          const cut=smooth(.13,.021,abs(seam-.39))*(.7+.26*sin(4*a+seed))
          const lip=smooth(.09,.012,abs(seam-.51))
          const shape=polish?turned*smooth(.057,.26,py)*(.019*lip-.077*cut):0
          px+=(px-x)*shape
          pz+=(pz-z)*shape
          const dist=(py-bed+(px-x)*dipX+(pz-z)*dipZ)/max(.24*r,h)
          const layer=.92*roll+side*(.29*(clamp(.06+dist)-roll)+cap+.035*sin(2*a+strike))
          const grain=clamp(layer,0,.92)
          const v=moss?(1+2*(.016+grain*.97))/3:(.028+grain)/3
          const gloss=smooth(-.009,.143,py)
          const wet=1-gloss
          const rake=.131*sin(a*4+strike)+.074*cos(9*a+seed)
          const crown=moss?smooth(.394,.672,grain):0
          const value=rockTone*(.79+.358*roll+side*rake-.132*crown)*(1-.141*cut+.116*lip)
          d.pos.push(px,py,pz)
          d.colors.push(value*(1.092+warmth-.382*wet+patina*crown),value*(1.049-.041*wet),value*(.99-warmth+.183*wet+(.139-.63*patina)*crown))
          d.uv.push(twist+flip*i/n+.018*side*sin(2*a+strike)+.048*roll*sin(seed),v)
          if(i&&j){
            // Clockwise when seen from inside the rock.
            const c=d.count-1,b=c-n-1,a=b-1
            if(j>1)d.indices.push(a,c-1,b)
            if(j<m)d.indices.push(b,c-1,c)
          }
        }
        const a=offset+j*(n+1)
        if(j===0||j===m)poles.push(a,n)
        else join.push(a,a+n)
      }
      // Round the lip in both directions before sharing the lighting at
      // the seam. Keep the wet contact and the first buried rings fixed.
      if(extra){
        const pts=d.pos
        const left=3*offset,s=3*(n+1)
        const q=pts.slice(left)
        for(let j=3;j<m;j++)for(let i=0;i<=n;i++){
          const b=j*s+3*i
          const leftDelta=i===0?3*n-3:-3,rightDelta=i===n?3-3*n:3
          const w=.157*smooth(.072,.41,q[b+1])
          for(let k=b;k<b+3;k++){
            const delta=w*(q[k-s]+q[k+s]+q[k+leftDelta]+q[k+rightDelta]-4*q[k])
            pts[left+k]+=k===b+1?max(-.003,delta+.057*w*r):delta
          }
        }
      }
    }
    lay(true)
    // A sharp lip can carry a plant on its outermost millimetres. Leave
    // that lip unweathered whenever the new shape would expose a root.
    if(block.support.some(q=>onRock(d,face,q.x,q.z,-Infinity)<q.y)){
      d.pos.length=d.colors.length=offset*3
      d.uv.length=offset*2
      d.indices.length=face
      join.length=seamCount;poles.length=poleCount
      lay(false)
    }
    settle(d,offset,face,block,blocks)
    if(sprayEdge)waterline(d,face,x,z,r)
  }
  retain(src.indices.length,src.count)
  const mesh=trimTips(d).build(parent,material)
  const n=mesh.geometry.getAttribute('normal')
  const sum=new T.Vector3(),tmp=new T.Vector3()
  for(let i=0;i<join.length;i+=2){
    const a=join[i],b=join[i+1]
    sum.fromBufferAttribute(n,a).add(tmp.fromBufferAttribute(n,b)).normalize()
    n.setXYZ(a,sum.x,sum.y,sum.z)
    n.setXYZ(b,sum.x,sum.y,sum.z)
  }
  for(let j=0;j<poles.length;j+=2){
    const a=poles[j],b=a+poles[j+1]
    sum.set(0,0,0)
    for(let k=a;k<=b;k++)sum.add(tmp.fromBufferAttribute(n,k))
    sum.normalize()
    for(let k=a;k<=b;k++)n.setXYZ(k,sum.x,sum.y,sum.z)
  }
  mesh.name='Shore outcrops'
}
