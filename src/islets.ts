import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Vector3 } from 'three'
import type { World, Update } from './world.ts'
import { TAU as tau, clamp, random } from './math.ts'
import { START } from './map.ts'

const { PI, sin, cos, floor, max, min } = Math
const palette = new Map<number, Color>()

// Static, world-scale brush marks. The skyline and surf share two indexed
// batches per headland. A third only appears when sailing close to a reef.
class Paint {
  xyz: number[] = []
  rgb: number[] = []
  triangles: number[] = []

  dot(x:number, y:number, z:number, colour:number, light = 1) {
    let paint = palette.get(colour)
    if (!paint) {
      paint = new Color(colour)
      palette.set(colour, paint)
    }
    this.rgb.push(paint.r * light, paint.g * light, paint.b * light)
    return this.xyz.push(x,y,z) / 3 - 1
  }

  join(a:number, b:number, c:number, d:number) {
    this.triangles.push(a,b,c, c,b,d)
  }

  geometry(lit=true) {
    const g = new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new Float32BufferAttribute(this.rgb,3))
    g.setIndex(this.triangles)
    if(lit) g.computeVertexNormals()
    return g
  }
}

const cliffs = [0x134f98,0x275496,0x3c68a4,0x5781ab,0x86a0b9,0xd9d0be,0xffedce]
const lichen = [0x084554,0x11634f,0x458640,0xa0bf39,0xdce747,0xffee74]
type Reef = {x:number,z:number,r:number}

// The long view uses the original two batches, including their original
// seed stream. This third batch is for the waterline and the ocean-facing
// rock. Nothing in this pass can shift the next cliff or crown.
class TideFace extends Paint {
  rng:()=>number
  anchors:Vector3[]=[]
  constructor(seed:number){
    super()
    this.rng=random(seed^0x74f370)
  }

  // Tie a crest tree or an exposed clump to the nearest real stone.
  nearest(end:Vector3){
    let best=Infinity,start:Vector3|undefined
    for(const p of this.anchors){
      const d=end.distanceToSquared(p)
      if(d<best){best=d;start=p}
    }
    return start??end
  }
  root(end:Vector3,r:number){
    const start=this.nearest(end)
    if(start.distanceToSquared(end)>r*r*.04)this.stem(start,end,r)
  }
  // The low strand has a sand-coloured front. Close its submerged base
  // and both ends separately to keep its original sunlit rim normals.
  sand(rock:Paint,start:number,slices:number){
    const i=this.xyz.length/3
    const copy=(offset:number)=>{
      const k=start+offset*3
      return this.dot(rock.xyz[k],rock.xyz[k+1],rock.xyz[k+2],0x496797)
    }
    for(let j=0;j<=slices;j++){
      const k=copy(j*5)
      copy(j*5+4)
      if(j)this.join(k-2,k-1,k,k+1)
    }
    const end=i+2*slices
    const a=copy(1),b=copy(2),c=copy(3)
    this.join(i,a,i+1,c)
    this.triangles.push(a,b,c)
    const d=copy(slices*5+1),e=copy(slices*5+2),f=copy(slices*5+3)
    this.join(end,end+1,d,f)
    this.triangles.push(d,f,e)
  }
  stem(p:Vector3,q:Vector3,r:number){
    const axis=q.clone().sub(p).normalize()
    const side=new Vector3(axis.z,0,-axis.x)
    if(side.lengthSq()<1e-7)side.set(1,0,0)
    const up=new Vector3().crossVectors(axis,side.normalize())
    const first=this.xyz.length/3
    for(let j=0;j<5;j++){
      const a=tau*j/5,d=side.clone().multiplyScalar(cos(a)*r).addScaledVector(up,sin(a)*r)
      const k=this.dot(p.x+d.x,p.y+d.y,p.z+d.z,0x403d4c)
      this.dot(q.x+d.x*.51,q.y+d.y*.51,q.z+d.z*.51,0x725438)
      const next=j===4?first:k+2
      this.join(k,next,k+1,next+1)
    }
  }

  // The old painted banks had no cross-section behind the flowers.
  // Seat the plantings on a continuous strip of mossy rock, turning the
  // underside of each section back into its parent cliff.
  ledge(p:Vector3,r:number,slope:number,previous:number,last:boolean){
    const foot=this.nearest(p)
    const limit=p.distanceToSquared(foot)+2
    const anchor=new Vector3()
    let weight=0
    for(const q of this.anchors){
      const d=p.distanceToSquared(q)
      if(d>=limit)continue
      const w=(limit-d)**2
      anchor.addScaledVector(q,w)
      weight+=w
    }
    anchor.divideScalar(weight)
    const edge=new Vector3(-slope,1,0).normalize()
    const base=this.xyz.length/3
    const colours=[0x83a73e,0x6c903d,0x396339,0x576783,0x284f7c,0x375884,0x486579,0x365f43]
    for(let i=0;i<8;i++){
      const t=i*tau/8
      const q=p.clone().addScaledVector(edge,(cos(t)-.94)*r*.86)
      q.z+=r*sin(t)*.8
      q.lerp(anchor,.87*max(0,-cos(t))**2)
      const k=this.dot(q.x,q.y,q.z,colours[i],.86+.15*sin(3*t+p.x))
      // Leaf backs and shrubs can interleave these rings in the batch.
      // Connect to the preceding cross-section by its explicit index.
      if(previous>=0){
        const next=(i+1)%8
        this.join(previous+i,previous+next,k,base+next)
      }
    }
    if(previous<0||last){
      const center=p.clone().addScaledVector(edge,-r*.58)
      const k=this.dot(center.x,center.y,center.z,0x536c65)
      for(let i=0;i<8;i++){
        const a=base+i,b=base+(i+1)%8
        this.triangles.push(k,last?a:b,last?b:a)
      }
    }
    return base
  }

  // Back the small painted leaves with a cooler underside. Mirroring
  // just these faces avoids double-sided shading on the rest of the rock.
  leafBack(p:Paint,i:number){
    const j=this.xyz.length/3
    for(let k=i*3;k<i*3+12;k++){
      this.xyz.push(p.xyz[k])
      this.rgb.push(p.rgb[k]*.71)
    }
    const indices=p.triangles
    for(let k=indices.length-6;k<indices.length;k+=3){
      this.triangles.push(j+indices[k]-i,j+indices[k+2]-i,j+indices[k+1]-i)
    }
  }

  // On the skyline the loose edge dabs read as brushwork. From a boat
  // carry their inner edge back into the canopy with a tapered leaflet.
  leafBase(p:Paint,i:number,x:number,y:number,z:number,c:number){
    const k=i*3
    for(const side of [1,.71]){
      const m=this.dot(x,y,z,lichen[0])
      this.dot(p.xyz[k],p.xyz[k+1],p.xyz[k+2],c,side)
      this.dot(p.xyz[k+3],p.xyz[k+4],p.xyz[k+5],c,side)
      if(side===1)this.triangles.push(m,m+1,m+2)
      else this.triangles.push(m,m+2,m+1)
    }
  }

  // Cupped leaves turn away from the cliff. Each fan grows from a real
  // point on a face rather than a card facing the starting beach.
  fan(p:Vector3,size:number,shade:number){
    const seed=this.rng
    for(let j=0;j<8;j++){
      const a=tau*j/8+.28*seed(),r=size*(.37+.65*seed())
      const x=r*cos(a),y=r*(.42+.61*sin(a)),z=-r*(.22+.48*seed())
      const width=.19+.08*seed(),w=r*width
      const k=this.dot(p.x,p.y,p.z,lichen[0])
      this.dot(p.x+.47*x+w*sin(a),p.y+.48*y-w*cos(a),p.z+.54*z,lichen[shade])
      this.dot(p.x+.45*x,p.y+.6*y,p.z+.69*z,lichen[shade+1])
      this.dot(p.x+.47*x-w*sin(a),p.y+.48*y+w*cos(a),p.z+.54*z,lichen[shade])
      this.dot(p.x+x,p.y+y,p.z+z,lichen[shade+1],1.26)
      this.join(k,k+2,k+1,k+4)
      this.join(k,k+3,k+2,k+4)
    }
  }

  surface(rock:Paint,first:number,n:number,rings:number,h:number,gate:boolean){
    const pos=rock.xyz,seed=this.rng
    const at=(i:number)=>new Vector3().fromArray(pos,i*3)
    for(let i=first;i<first+n*(rings+1);i++)this.anchors.push(at(i))
    // Both feet of a gate end beneath the waves. Close the end rings
    // without smoothing the visible rim normals into the hidden lids.
    const cap=(index:number,reverse:boolean)=>{
      const m=this.xyz.length/3,center=new Vector3()
      for(let j=0;j<n;j++){
        const p=at(index+j)
        this.dot(p.x,p.y,p.z,cliffs[0])
        center.add(p)
      }
      const k=this.dot(center.x/n,center.y/n-.45,center.z/n,cliffs[0])
      for(let j=0;j<n;j++){
        const next=m+(j+1)%n
        this.triangles.push(k,reverse?next:m+j,reverse?m+j:next)
      }
    }
    cap(first,gate)
    if(gate)cap(first+rings*n,false)
    if(h<1.45)return
    // Both gate and column grids use the same b–c diagonal. A bilinear
    // patch here can leave a stripe floating in front of a concave fold.
    const point=(s:number,t:number)=>{
      const i=floor(s),j=min(rings-1,floor(t)),u=s-i,v=t-j
      const a=first+j*n+i,b=a+1,c=a+n,d=c+1
      return u+v<=1 ?
        at(a).multiplyScalar(1-u-v).addScaledVector(at(b),u).addScaledVector(at(c),v):
        at(d).multiplyScalar(u+v-1).addScaledVector(at(b),1-v).addScaledVector(at(c),1-u)
    }
    // Long strokes of salt and violet shade in the lower water-worn
    // flutes, with short overlapping dabs of lichen on the upper lip.
    const count=floor(h*(gate?5.2:3.7))+8
    for(let j=0;j<count;j++){
      const cell=floor(n*.5+(n*.5-1)*seed()),fraction=.15+.7*seed()
      const s=cell+fraction
      const row=floor(rings*seed()),span=min(rings-row,1+floor(seed()**2*rings*.3))
      const width=.016+.074*seed()**2
      const light=gate?-cos(PI*row/rings)*cos(tau*s/n):cos(tau*s/n)
      const colour=cliffs[clamp(floor(2.6-light*2+seed()*1.6-.68),1,5)]
      let last=-1
      // Cross each diagonal on the edge itself. Consecutive pairs
      // therefore span a single plane even over a sharp crease.
      for(let k=0;k<=2*span;k++){
        const v=row+floor(k/2)+(k%2?1-fraction:0)
        const w=width*(.04+sin(PI*(v-row)/span)*(.56+.4*seed()))
        const a=point(s-w,v+(k%2?w:0)),b=point(s+w,v-(k%2?w:0))
        const m=this.dot(a.x,a.y,a.z-.017,colour,.92)
        this.dot(b.x,b.y,b.z-.017,colour,1.01)
        if(k)gate?this.join(last,last+1,m,m+1):this.join(last,m,last+1,m+1)
        last=m
      }
    }
    for(let i=0;i<h*.91;i++){
      const s=n*.51+.25+(n*.49-1.42)*seed()
      const t=rings*(gate?.19+.67*seed():.17+.8*Math.sqrt(seed()))
      const pos=point(s,t)
      if(pos.y<.4)continue
      const r=(.42+.62*seed())*clamp(pos.y*.13,.22,1)
      this.fan(pos,r,1+floor(seed()*3))
      if(pos.y>3&&seed()<.43){
        let p=pos
        for(let j=1;j<=4;j++){
          const q=point(s+.064*sin(j*1.5),t-j*.124)
          this.stem(p,q,.037)
          this.fan(q,r*(.72-.126*j),2)
          p=q
        }
      }
    }
  }
}

class Headland {
  stone = new Paint()
  foam = new Paint()
  shoals:Reef[] = []
  relief:TideFace
  rand:()=>number
  far:boolean

  constructor(seed:number,distance:number) {
    this.rand = random(seed)
    this.relief=new TideFace(seed)
    this.far = distance>150
  }

  // Follow the actual fluted base, including projecting ledges, up to
  // several metres above the deck. Give the two piers of a gate separate
  // footprints. The turtle's swept radius is added by the helm.
  sounding(start:number,split?:number) {
    const data=this.stone.xyz
    const fit=(left:number,right:number)=>{
      let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
      for(let i=start;i<data.length;i+=3){
        if(data[i+1]>6 || data[i]<left || data[i]>=right)continue
        x0=min(x0,data[i]);x1=max(x1,data[i])
        z0=min(z0,data[i+2]);z1=max(z1,data[i+2])
      }
      if(x1<x0)return
      const x=(x0+x1)/2,z=(z0+z1)/2
      let r=0
      for(let i=start;i<data.length;i+=3){
        if(data[i+1]>6 || data[i]<left || data[i]>=right)continue
        r=max(r,(data[i]-x)**2+(data[i+2]-z)**2)
      }
      this.shoals.push({x,z,r:Math.sqrt(r)})
    }
    fit(-Infinity,split??Infinity)
    if(split!==undefined)fit(split,Infinity)
  }

  // A spray of opaque leaves. Each one is slightly cupped, lit along the tip.
  spray(x:number, y:number, z:number, r:number, light:number) {
    const p = this.stone
    for(let i=0; i<(this.far?4:6); ++i) {
      const a = i*.98
      const s = r*(.44+this.rand()*.59)
      const dx = .76*s*cos(a), dy = s*(.38+.4*sin(a))
      const shade = clamp(floor(light + this.rand()*2.5 - dx/r),1,5)
      const root = p.dot(x,y-r*.22,z,lichen[shade-1])
      p.dot(x+dx-s*.33,y+dy*.87,z+s*.18,lichen[shade])
      p.dot(x+dx+s*.2,y+dy*.4,z+s*.28,lichen[shade])
      p.dot(x+dx,y+dy,z,lichen[shade],1.15)
      p.join(root,root+2,root+1,root+3)
      this.relief.leafBack(p,root)
    }
  }

  // A compact canopy mass and dabs of light, spiralling over the exposed edge.
  shrub(x:number, y:number, z:number, size:number) {
    const p = this.stone
    const phase = this.rand() * tau
    const a = p.dot(x,y - .43*size,z,lichen[0])
    const b = p.dot(x - .13*size,y + .74*size,z,lichen[4])
    const nSides = this.far || size<.8?5:8
    for (let j=0; j<nSides; ++j) {
      const t = phase + j*tau/nSides, r = (.81 + .28*this.rand())*size
      const u = cos(t), v = sin(t)
      const shade = u < -.14 ? 4 : u < .48 ? 2 : 1
      const m = p.dot(x + u*r,y + size*(this.rand()-.5)*.35,z + v*r*.8,lichen[shade-1])
      p.dot(x + u*r*.8,y + size*(.25+.25*this.rand()),z + v*r*.62,lichen[shade])
      const n = j===nSides-1 ? a+2 : m+2
      p.join(m,m+1,n,n+1)
      p.triangles.push(a,m,n,b,n+1,m+1)
    }
    const count = 5 + floor(size*(this.far?3:7))
    for (let j=0; j<count; ++j) {
      const t = phase + j*2.39996, q = this.rand() * 2.1 - .53
      const u = cos(t)*cos(q), v = sin(t)*cos(q)
      const xp = x+u*size, yp = y+sin(q)*size*.65, zp = z+v*size*.88
      const r = size * (.09 + this.rand()*.23)
      const shade = clamp(floor(1.9+sin(q)*2-u*2.5+this.rand()),0,5)
      const c = lichen[shade]
      const i = p.dot(xp-r,yp-r*.4,zp,c)
      p.dot(xp-r*.3,yp-r*.61,zp+r*.25,c)
      p.dot(xp+r*.18,yp+r*.87,zp+r*.14,lichen[min(5,shade+1)],1.3)
      p.dot(xp+r,yp+r*.15,zp+r*.32,c)
      p.join(i,i+1,i+2,i+3)
      this.relief.leafBack(p,i)
      this.relief.leafBase(p,i,x,y,z,c)
    }
  }

  // Follow the actual folds of the mesh with long tapering paint strokes.
  // Preserve the original inside arc. TideFace draws the seaward arc.
  weather(start:number,n:number,rings:number,h:number,gate:boolean) {
    const p = this.stone
    const mark = (u:number, v:number, c:number, depth:number) => {
      const i = floor(u), j = min(rings-1,floor(v))
      const a = 3*(start+i+j*n), b = a+3*n
      const w = u-i, f = v-j
      const data = p.xyz
      function sample(k:number) {
        const low = data[a+k]*(1-w)+data[a+k+3]*w
        const high = data[b+k]*(1-w)+data[b+k+3]*w
        return low*(1-f)+high*f
      }
      return p.dot(sample(0),sample(1),sample(2)+depth,c)
    }
    for(let j=0; j<floor(h*(this.far?2.5:6.6)); ++j) {
      const t = .056+.439*this.rand()
      const u = t*n, v = this.rand()*(rings-.35)
      const width = .08+.62*this.rand()**2
      const length = min(v,.4+this.rand()**2*rings*.27)
      const value = gate ? .25+sin((v/rings-.5)*PI)*(.25-t) : t
      const lit = floor(value*12-2+sin(t*38)*.77+this.rand()*3)
      const colour = cliffs[clamp(lit,0,6)]
      let last = -1
      const wobble = this.rand()*.34-.17
      for(let k=0; k<=4; ++k) {
        const s = k/4
        const y = v-s*length
        const x = u+s*wobble
        const r = width*(.22+sin(PI*s)*.55+this.rand()*.23)
        const m = mark(x-r*.5,y,colour,.047)
        mark(x+r*.5,y,colour,.042)
        if(k>0) {
          if(gate) p.join(last,m,last+1,m+1)
          else p.join(last,last+1,m,m+1)
        }
        last = m
      }
    }

    // A few small ledges carry secondary fans of foliage, breaking up both
    // the tall cleavage planes and the hard boundary of the upper canopy.
    const count = floor(h*(this.far ? .59 : 1.28))
    for(let j=0; j<count; ++j) {
      const i = floor(n*(.14 + .35*this.rand()))
      const v = gate ? .24+.48*this.rand() : .15+.85*this.rand()**.24
      const a = 3*(start + floor(v*rings)*n + i)
      const r = .25 + .81*this.rand()
      const x = p.xyz[a], y = p.xyz[a+1], z = p.xyz[a+2]
      this.spray(x,y,z,r,i>n*.3 ? 3 : 1)
      const perch=new Vector3(x,y,z)
      this.relief.stem(perch,new Vector3(x,y-r*.22,z),r*.064)
      if(!this.far) {
        this.spray(x-r*.61,y-r*.53,z+r*.12,r*.77,i>n*.3 ? 2 : 1)
        this.relief.stem(perch,new Vector3(x-r*.61,y-r*.70,z+r*.12),r*.08)
      }
    }
  }

  tree(x:number,y:number,z:number,r:number) {
    const p = this.stone
    const m = p.dot(x-.13*r,y,z,0x392f48)
    p.dot(x+.09*r,y,z,0x392f48)
    p.dot(x-.22*r,y+.95*r,z-.05,0x3e4544)
    p.dot(x-.09*r,y+.95*r,z-.05,0x3e4544)
    p.join(m,m+1,m+2,m+3)
    const foot=new Vector3(x,y,z),fork=new Vector3(x-.16*r,y+.95*r,z-.05)
    this.relief.root(foot,.18*r)
    this.relief.stem(foot,fork,.127*r)
    this.relief.stem(fork,new Vector3(x+.5*r,y+.78*r,z),.084*r)
    this.shrub(x-.25*r,y+.95*r,z,r)
    this.shrub(x+.5*r,y+.78*r,z,.65*r)
  }

  // Sections run up an asymmetric fluted pillar, or around an actual sea gate.
  // The same ridge noise follows each vertical seam from seabed to crown.
  cliff(x:number,z:number,h:number,r:number,d:number,lean:number,tilt:number,gate=false) {
    const p = this.stone
    const phase = this.rand()*tau
    const rings = gate ? 31 : this.far ? clamp(floor(h*.7),5,13) : h>10 ? 20 : h>4 ? 12 : 6
    const n = this.far ? clamp(floor(h+6),9,18) : h>10 ? 27 : h>4 ? 18 : 10
    const notches = Array.from({length:n},()=>this.rand()-.5)
    const shoulder = .15+.28*this.rand()
    const start = p.xyz.length/3
    for (let i=0; i<=rings; ++i) {
      const f = i/rings, a = f*PI
      const neck = 1-shoulder*f-.28*f**8+.19*(1-f)**8
      for (let j=0; j<n; ++j) {
        const t = j*tau/n
        const vein = sin(5*t + phase + f*.54) + .55*sin(11*t+f*1.5)
        const crag = 1 + .095*vein + notches[j]*.34 + (this.rand()-.5)*.125
        const u = cos(t)*crag, v = sin(t)*crag
        const lateral = f*lean + r*.056*sin(f*5 + phase)
        const xx = gate ? -(r+u*r*.49)*cos(a) + lean*sin(a) : u*r*neck + lateral
        const zz = d*(v*(gate?1:neck) + .081*cos(f*6+phase))
        const shelf = .5*h/rings*(this.rand()-.5)
        const yy = (h+.75)*(gate ? (.79+.21*u)*sin(a)**.88 : f)
          + tilt*xx*(gate ? sin(a) : f) + shelf - .75
        const lit = gate ? -cos(a)*cos(t) : cos(t)
        // Larger colour blocks on sunward planes, cool reflected light underneath.
        const light = 2.24-lit*3.4+vein*.65+notches[j]*2+(this.rand()-.5)*1.8
        let colour = cliffs[clamp(floor(light),0,6)]
        if (!gate && f>.84 && (f===1 || vein+this.rand()>.72)) {
          colour = lichen[light>4 ? 3 : light>2 ? 2 : 0]
        }
        const m = p.dot(x+xx,yy,z+zz,colour,.78+.44*this.rand())
        const k = j===n-1 ? m+1-n : m+1
        if (i>0) {
          if(gate) p.join(m-n,k-n,m,k)
          else p.join(m-n,m,k-n,k)
        }
      }
    }

    this.relief.surface(p,start,n,rings,h,gate)
    if(h>3) this.weather(start,n,rings,h,gate)
    if (gate) {
      for (let i=0; i<12; ++i) {
        const t = PI*(.12 + .58*i/11)
        const xx = -r*1.43*cos(t) + lean*sin(t)
        const yy=(h+tilt*xx)*sin(t)**.88-.18,zz=z+d*this.rand()*.58,size=.62+this.rand()*.78
        this.relief.root(new Vector3(x+xx,yy,zz),size*.2)
        this.shrub(x+xx,yy,zz,size)
      }
      this.tree(x+lean,h+tilt*lean-.29,z,.89)
    } else {
      const top = p.dot(x+lean,h+tilt*lean+.08,z,lichen[3])
      const rim = start + n*rings
      for (let j=0; j<n; ++j) p.triangles.push(rim+j,top,rim+(j+1)%n)
      if(h>2) {
        const count = 5+floor(r*(this.far?1:2))
        for(let j=0; j<count; ++j) {
          const t = j*tau/count
          const xx = lean+(.7-shoulder)*r*cos(t)
          const height = h + tilt*xx - .19 - (j%3===0 ? .8 : 0)
          const zz=z+(.71-shoulder)*d*sin(t),size=min(1.4,r*(.13+.26*this.rand()))
          this.relief.root(new Vector3(x+xx,height,zz),size*.17)
          this.shrub(x+xx,height,zz,size)
        }
        if(h>9) this.tree(x+lean+.14*r,h+tilt*lean,z-.15*d,.96)
      }
    }
    this.sounding(3*start,gate?x:undefined)
    this.surf(x,z,r*(gate?1.48:1.1),d*1.13)
  }

  // A sloping skirt of broken rock, streaked with moss where it catches rain.
  bank(x:number, z:number, run:number, rise:number, depth:number,base=0) {
    const p = this.stone
    const start=p.xyz.length
    const slices = 18
    for(let i=0; depth>0 && i<=slices; ++i) {
      const f = i/slices
      const xx = x + run*f
      const yy = rise*(f*f*.52+f*.48) + (this.rand()-.5)*.54
      const zz = z+sin(f*PI)*depth*.67
      const a = f*run*.38
      const m = p.dot(xx-a,-.5,zz+depth*(.75+this.rand()*.41),0xfbdfb8)
      const c = this.rand()>.38 ? 0xffedcf : 0x8396a8
      p.dot(xx-a*.57,yy*.64,zz+depth*(.55+this.rand()*.37),c,.84+.42*this.rand())
      p.dot(xx,yy,zz,0x658557)
      p.dot(xx,yy*.57,zz-depth*.65,0x244d80)
      p.dot(xx,-.5,zz-depth,0x3d6392)
      if(i>0) for(let j=m; j<m+4; ++j) p.join(j-5,j,j-4,j+1)
      if(i===slices) {
        p.join(m,m+1,m+4,m+3)
        p.triangles.push(m+1,m+2,m+3)
      }
    }
    if(depth>0)this.relief.sand(p,start,slices)
    let previous=-1
    for(let j=0; j<18; ++j) {
      const f = j/18+.05*this.rand()
      const xx = x + run*f
      const yy = base+rise*(f*f*.52+f*.48)
      const zz = z+sin(f*PI)*depth*.67
      const r = min(1.25,.43+.79*f+this.rand()*.37)
      if(depth===0)previous=this.relief.ledge(new Vector3(xx,yy,zz),r*.81,rise/run*(1.04*f+.48),previous,j===17)
      const perch=depth===0 ? new Vector3(xx,yy,zz):new Vector3().fromArray(p.xyz,start+15*Math.round(slices*f)+6)
      this.relief.stem(perch,new Vector3(xx,yy+.18-r*.22,zz+.42),r*.071)
      this.relief.stem(perch,new Vector3(xx,yy-.39-r*.152,zz+.57),r*.063)
      if(j%4===0) this.shrub(xx,yy,zz,r)
      this.spray(xx,yy+.18,zz+.42,r,3)
      this.spray(xx,yy-.39,zz+.57,r*.69,2)
    }
    this.sounding(start)
  }

  surf(x:number,z:number,r:number,d:number) {
    const p = this.foam
    const count = this.far ? 7 : 14
    const segments = this.far ? 4 : 7
    for(let j=0; j<count; ++j) {
      const phase = this.rand()*tau
      const len = .25+.88*this.rand(), width = .18+this.rand()*.51
      const radius = 1+this.rand()*.27
      for(let i=0; i<=segments; ++i) {
        const t = phase+len*i/segments
        const u = cos(t), v = sin(t)
        const s = radius+.025*sin(17*t)
        const w = width*sin(PI*i/segments)
        const m = p.dot(x+s*r*u,.12+.24*w,z+s*d*v,0xfaf9ec)
        p.dot(x+(s*r+w)*u,.07,z+(s*d+w)*v,0xb0e7fa)
        if (i>0) p.join(m-2,m,m-1,m+1)
      }
    }
  }
}

export function createIslets(w:World,survey=true,reefs?:Reef[]):Update {
  const rock = new MeshLambertMaterial({vertexColors:true})
  rock.name = 'stone'
  const foam = new MeshBasicMaterial({vertexColors:true})
  const surf:Mesh[] = []
  const details:Mesh[]=[]
  function reef(name:string,bearing:number,distance:number,draw:(b:Headland)=>void,scale=1,origin=START) {
    const a = bearing * PI / 180
    const land = new Headland(floor(distance*113+bearing+42),distance)
    draw(land)
    const group = new Group()
    group.name = name
    group.scale.setScalar(scale)
    group.position.set(origin.x+distance*scale*sin(a),0,origin.z-distance*scale*cos(a))
    group.rotation.y = -a
    // Fit the same local geometry in both island layouts. The extra
    // 37 cm covers rounding in the one-third metre navigation grid.
    if(reefs)for(const {x,z,r} of land.shoals)reefs.push({
      x:group.position.x+scale*(x*cos(a)-z*sin(a)),
      z:group.position.z+scale*(x*sin(a)+z*cos(a)),r:r*scale+.37
    })
    const edge = new Mesh(land.foam.geometry(false),foam)
    const detail=new Mesh(land.relief.geometry(),rock)
    detail.name='Weathered seaward faces'
    detail.visible=false
    group.add(new Mesh(land.stone.geometry(),rock),edge,detail)
    details.push(detail)
    w.root.add(group)
    surf.push(edge)
  }

  // Tangent coordinates in metres. Each landfall has its own rhythm and a long
  // break of open water either side. The first frames the shell from spawn.
  reef('The eye of the tide',-32.2,117,b=>{
    b.cliff(-14,-6,8.8,5,4,3,.41)
    b.cliff(-4.4,0,20.2,5.35,4.6,2.96,.61)
    b.cliff(4.95,.5,12.1,2.58,2.1,0,.17,true)
    b.cliff(-1.7,3.9,5.5,2.7,2.4,1.9,.56)
    b.cliff(-8.5,2.3,2.4,2.6,2.5,1,.15)
    b.cliff(8.5,2.7,.83,1.45,1,.1,.18)
    b.cliff(4.78,-5,1.46,.72,.88,0,.1)
    b.bank(-17,-1.2,6,7.6,0,1.24)
    b.bank(-7,5.4,6.3,3.8,1.78)
    b.bank(-3,3.5,5,4.2,0,3.45)
    b.bank(1.7,2.1,3.2,3.4,0,8.7)
    b.bank(-6.26,2.4,5.2,6.3,0,15.35)
    b.tree(-11.25,10,-5.2,.82)
    b.tree(4.09,11.99,.5,.88)
    b.tree(6.28,11.27,.45,.71)
    b.tree(-.6,22.23,.33,.89)
    b.tree(-2.4,21.58,.29,.65)
  },.88)
  reef('The last teeth',-21.5,164,b=>{
    b.cliff(-10,-.5,5.8,3.6,3.1,1,.32)
    b.cliff(-1.9,-2,14.4,4.4,4.2,1.4,.59)
    b.cliff(3,2,7.2,3.7,3.3,1.7,.77)
    b.cliff(10,-5,5.1,1.6,1.7,.7,.32)
    b.cliff(13.4,2,.6,1.6,1,.35,.04)
    b.cliff(25,-12,5.6,5.4,4,2.2,.17)
    b.cliff(1.1,3,3.9,3.1,2.2,1.6,.39)
    b.bank(-3.4,3.61,7.2,7.1,0,.35)
  },.87)
  reef('The broken crescent',42,189,b=>{
    b.cliff(-28,-15,3.4,4.2,5,.8,.24)
    b.cliff(-18,-2,4,7,3,3,.29)
    b.cliff(-10,1,8.4,5.6,4.1,4.1,.62)
    b.cliff(7,-7,14,9.2,5,-5.8,-.22)
    b.cliff(4,1,6.5,5.2,4,-1.6,-.41)
    b.cliff(10,6,3.5,3.7,2,-1,.2)
    b.cliff(30,-1,6.3,2.4,2.6,.2,-.24)
    b.cliff(33,5,2,2,2,.2,.14)
  },1,{x:-46,z:15})
  // Keep the eastern stacks off the village shore. The survey has land
  // there, so its version sits farther south, across the sheltered bay.
  reef('The long jaw',92,127,b=>{
    b.cliff(-19,-6,7,1.3,1.6,-1.7,.13)
    b.cliff(-12,-4,10.2,3.5,3.8,-2.3,.17)
    b.cliff(-3,0,16.9,5.3,5,-3.6,-.64)
    b.cliff(5,3,8.1,6,3.6,-3.6,-.56)
    b.cliff(11,1.6,2.6,2.5,1.9,-.5,-.18)
    b.cliff(16,-3,.8,2.8,2,-.4,.05)
    b.cliff(21,-12,4.1,1.6,1.4,.75,-.15)
    b.bank(-8.5,3.8,6.8,11.3,0,1.27)
    b.bank(3,5.8,8,-7.15,0,8.04)
    b.tree(-5.3,18,1,1.16)
    b.tree(-8.1,19.1,.65,.89)
  },1,survey?{x:-36,z:41}:{x:44,z:15})
  reef('The sleeping school',158,194,b=>{
    b.cliff(-19,11,6,4,3,-1.8,-.18)
    b.cliff(0,-9,23,7,8,4.7,.36)
    b.cliff(11,-3,16,4.5,4,3.6,.64)
    b.cliff(5,5,7,6,3,.8,.19)
    b.cliff(21,0,10.1,2.4,3,2.4,.48)
    b.cliff(28,5,6.8,1.8,2.8,.8,.33)
    b.cliff(34,2,2.84,1.3,1.9,.69,.24)
    b.cliff(49,-20,3.2,6,4,1,.09)
  })
  reef('The oculus',-140,116,b=>{
    b.cliff(-17,1,7,3.2,2.6,.7,.19)
    b.cliff(-9,-1,14.3,4.3,3,2.8,.37)
    b.cliff(0,0,16,5.4,3,-1.5,-.12,true)
    b.cliff(8,1.5,11,3,2,1,-.22)
    b.cliff(13,5,5,4.6,3,-1.8,-.31)
    b.cliff(21,6,1.3,2.1,2.3,-.8,-.12)
    b.bank(-10.9,1.7,7,7.91,0,6.5)
    b.bank(6.8,3.2,9,-8,0,9.4)
    b.tree(-3.6,15.83,.69,1.32)
    b.tree(-5.5,15.83,.88,.97)
  })
  reef('Mooring stones',-80,202,b=>{
    b.cliff(-22,-2,4.4,5.6,3,1.3,.28)
    b.cliff(-4,0,12,5.1,4,1.7,.12)
    b.cliff(5,3,9,5,4,2,.44)
    b.cliff(11,-1,14,2.6,3,1,.26)
    b.cliff(20,-10,5.2,4.3,3,1,.14)
  })
  const tide:Update=(time,_,eye)=>{
    for(let i=0; i<surf.length; ++i){
      surf[i].scale.y = 1+.32*sin(time*1.35+i*2)
      const detail=details[i],p=detail.parent!.position
      detail.visible=(eye.x-p.x)**2+(eye.z-p.z)**2<86**2
    }
  }
  // The seven home reefs frame the original crossing and have no walking
  // surface. Only the outlying survey strands require the other sea stacks.
  if(!survey)return tide
  // A second horizon seen from the three exposed strands. The oyster
  // arch points back towards the salt trail. Leave open water between
  // these small groups so a turn still catches long stretches of sky.
  reef('Listening stones',6,128,b=>{
    b.cliff(-17,-3,6.3,3.6,2.4,-.13,.22)
    b.cliff(-9,2,19.3,4.6,4.2,2.1,.43)
    b.cliff(-2,0,27.8,6.1,4.5,3.6,.27)
    b.cliff(7,-6,15.3,4,4,1.1,-.52)
    b.cliff(15,1,4.9,4,2,.9,.36)
    b.cliff(26,2,1.72,2.2,2,0,-.12)
  },1,{x:229,z:-137})
  reef('Oyster arch',97,124,b=>{
    b.cliff(-22,7,3.8,4.6,3,-1.4,.24)
    b.cliff(-11,1,13.4,5.2,3.8,-.67,.27)
    b.cliff(2,1,16.5,8.6,3.8,-.74,-.15,true)
    b.cliff(13,-3,11.8,4.2,3.7,-1.6,-.34)
    b.cliff(22,1,4.8,3.8,2,1.1,-.28)
    b.cliff(29,-7,1.61,2.1,1.4,.1,.34)
  },1,{x:341,z:-43})
  reef('Three boats',174,111,b=>{
    b.cliff(-14,2,4.9,6.1,4.8,-.7,-.28)
    b.cliff(-5,1,2.3,3.5,3,-.25,-.14)
    b.cliff(5,-4,9.1,7.6,3.8,-.3,.37)
    b.cliff(15,2,11.2,4.4,3.5,-1.1,.18)
    b.cliff(25,-3,3.6,4.2,2.3,.07,-.23)
  },1,{x:237,z:73})
  return tide
}
