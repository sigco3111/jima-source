import {BufferAttribute,type BufferGeometry} from 'three'

/** Two bytes on the unposed garment. Shared vertices keep the same pressure
 * marks when the skeleton moves or the distant index buffer is simplified. */
export function clothFolds(g:BufferGeometry){
  if(g.hasAttribute('fold'))return true
  const {position,normal,surface}=g.attributes
  if(!g.index||!position||!normal||!surface)return false
  const index=g.index.array,p=position.array,n=normal.array,stock=surface.array
  const count=position.count
  const turn=new Float32Array(count),weight=new Float32Array(count)
  const border=new Int32Array(count),ink=new Uint8Array(count*2)
  // Each interior edge is visited once from either end. At an interior
  // vertex the ordered neighbours cancel, even along a sharp fold.
  function edge(i:number,j:number,k:number){
    border[i]+=j-k
    const a=i*3,b=j*3
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
    const d=x*x+y*y+z*z+.000012
    const bend=(n[b]-n[a])*x+(n[b+1]-n[a+1])*y+(n[b+2]-n[a+2])*z
    // Suppress the cylinder of a sleeve. Keep the sharper changes of
    // direction across its gathers and the long troughs between pleats.
    const w=.18+y*y/d
    turn[i]+=w*Math.max(-1,Math.min(1,bend*.022/d))
    weight[i]+=w
  }
  for(let t=0;t<index.length;t+=3){
    const i=index[t],j=index[t+1],k=index[t+2],m=stock[i]
    if(m!==0&&m!==4&&m!==5)continue
    edge(i,j,k);edge(j,k,i);edge(k,i,j)
  }
  for(let i=0;i<count;i++){
    ink[2*i]=128+Math.round(127*turn[i]/(weight[i]||1))
    ink[2*i+1]=border[i]?255:0
  }
  g.setAttribute('fold',new BufferAttribute(ink,2,true))
  return true
}
