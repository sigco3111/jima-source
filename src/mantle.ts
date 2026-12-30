import * as T from 'three'
import {garden} from './botany.ts'
import {Draw,at,col,lance,tint,V,vec,type Point} from './shape.ts'
import {TAU,clamp,mix,smooth,sample,random} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import type {World,Update} from './world.ts'
import {home,HOME} from './map.ts'

const {sin,cos,PI,abs,sqrt,max,min}=Math
const outer=0x6b342b, rind=0x9c5032, heart=0xc77740, honey=0xffbd66, amber=0xf4a651
const reds=[0xb86134,0xd37c41,0xe38e4d,0xd98448,0xc26e3d]
const greens=[0x197170,0x2a8984,0x3c998e,0x4da58a,0x62aa7a,0x7abd8e,0x8ac16c]
const top=V(0,1,0),front=V(0,0,1)
type Profile=(x:number,z:number)=>number

// Thick rings buckle as they grow against the next rib. The same shape is
// echoed by the smaller scrolls on the walking limbs.
function curl(g:Draw,trim:Draw,centre:Point,normal:Point,r:number,phase:number,hand=1){
  const cp=vec(centre),axis=vec(normal).normalize()
  const q=new T.Quaternion().setFromUnitVectors(front,axis)
  const path=Array.from({length:53},(_,i)=>{
    const t=i/52,a=t*hand*TAU*1.83+phase,d=(.071+.96*t)*r
    return V(d*cos(a),d*.942*sin(a),r*(.31-.27*t)).applyQuaternion(q).add(cp)
  })
  g.egg(cp,[r*1.014,r*.941,r*.311],outer,27,13,q)
  g.stroke(path,t=>r*(.087+.173*t), (u,v)=>col(amber).lerp(col(rind),smooth(0,.8,v)),12,58)
  trim.stroke(path.map((v,i)=>v.clone().addScaledVector(axis,r*(i/52*.169+.087))),[.01,.035,.042,.027,.007].map(d=>d*r*1.23),honey,6,49)
}
function trunk(g:Draw,etch:Draw,pts:Point[],widths:number[],color:number,side:Point){
  g.stroke(pts,widths,(u,v)=>tint(color,.85+.22*cos(TAU*u+.64*Math.sin(v*PI))+.093*sin(u*TAU*3-v*3)),14,22)
  const line=pts.map((p,i)=>vec(p).addScaledVector(vec(side),.98*sample(widths,i/(pts.length-1))))
  const r=max(...widths)
  etch.stroke(line,[.005,r*.061,r*.108,r*.048,.002],amber,6,19)
}
function heartwood(g:Draw,etch:Draw) {
  for(const s of [-1,1]){
    // Plates sweeping back from the shoulders, folding into the belly.
    for(let i=0;i<5;i++){
      const z=-3.87+i*1.271
      const height=i===0?.74:i===4?.14:.0
      const deep=i===0?.62:i===4?.52:0
      const plate=(u:number,v:number)=>{
        const a=.52*PI*v
        const curve=sin(u*PI)
        return V(s*((2.65-deep)+.48*sin(a*1.55)+.231*curve+.105*cos(3*a)-1.88*v**2.3-1.04*smooth(1.29,3.04,z+1.66*u)*v),
          -.141+height+.446*curve-1.081*(1.-cos(a))-.544*v-.19*u,
          z+1.66*u-.22*v+.139*sin(a*2)-1.29*smooth(.86,3.04,z+1.66*u)*v)
      }
      g.sheet(16,10,plate,(u,v)=>tint(reds[i],.65+.355*sin(PI*u)+.066*(1-v)),(u,v)=>[v*.7,u])
      const seam=Array.from({length:19},(_,k)=>plate(.94,k/18))
      g.stroke(seam,[.151,.119,.082,.014],outer,9,19)
      const vein=Array.from({length:19},(_,k)=>plate(.8,k/18).add(V(.022*s,0,0)))
      etch.stroke(vein,[.042,.032,.031,.009],0xf7af58,6,18)
    }
    const side=V(s,.059,0)
    trunk(g,etch,[[s*2.12,-1.38,-4.27],[s*2.66,-.29,-3.813],[s*2.89,.155,-2.84],[s*3.16,.067,-1.45],[s*3.03,.19,.22],[s*3.01,-.38,1.829],[s*2.291,-1.313,2.89]],
      [.029,.184,.362,.32,.371,.391,.148],heart,side)
    trunk(g,etch,[[s*2.31,-.72,-3.951],[s*2.82,.14,-3.133],[s*2.84,.87,-2.343],[s*2.677,1.646,-1.86],[s*2.789,2.044,-1.05],[s*3.32,2.388,-.63]],
      [.029,.236,.343,.269,.181,.114],rind,side)
trunk(g,etch,[[s*2.69,-.91,2.56],[s*3.05,-.06,2.055],[s*2.876,.702,1.78],[s*2.71,1.55,1.667],[s*2.83,2.143,1.35],[s*3.57,2.412,1.13]],
      [.108,.381,.332,.21,.221,.113],rind,side)
    trunk(g,etch,[[s*2.79,-.334,-2.223],[s*2.95,.611,-1.346],[s*2.82,.624,-.53],[s*2.772,.413,.12],[s*2.912,.655,1.038],[s*2.84,1.681,1.733]],
      [.274,.23,.124,.196,.13,.056],heart,side)
    const brow:Point[]=[]
    for(let i=0;i<=20;i++){
      const a=mix(-.11,PI+.56,i/20)
      brow.push([s*(2.82+.033*sin(a*3)),1.501+1.008*sin(a),1.011*cos(a)])
    }
    trunk(g,etch,brow,[.079,.141,.156,.071,.04],rind,side)
    curl(g,etch,[s*3.145,.571,-2.134],[s,.156,-.4],.636,-.28,s)
    curl(g,etch,[s*3.099,.58,1.749],[s,.153,.387],.451,.3,s)
    trunk(g,etch,[[s*2.47,-.413,-3.84],[s*2.47,.409,-2.943],[s*2.288,.863,-2.587],[s*2.239,1.443,-2.466],[s*1.946,2.19,-2.602],[s*1.391,2.712,-2.736]],
      [.04,.287,.311,.18,.136,.058],heart,[0,.15,-1])
    trunk(g,etch,[[s*2.23,.109,-2.91],[s*1.776,.696,-3.118],[s*1.269,.62,-2.842],[s*.72,.473,-2.633],[s*.111,.361,-2.57]],
      [.154,.175,.176,.116,.054],rind,[0,.2,-1])
    curl(g,etch,[s*2.176,1.027,-2.563],[s*.285,.067,-1],.393,.58,-s)
    trunk(g,etch,[[s*2.87,-.331,2.16],[s*2.51,.045,2.636],[s*2.36,.838,2.539],[s*1.998,1.56,2.542],[s*1.359,2.089,2.44],[s*.57,2.523,2.447]],
      [.281,.223,.232,.181,.107,.073],heart,[0,0,1])
    curl(g,etch,[s*1.714,.79,2.508],[s*.07,.018,1],.404,-.67,s)
  }
}
// The scales continue down the forehead. A short row is glazed at a time.
// Rows overlap and curl away from the shell, catching a sliver of light.
function hood(g:Draw,scales:Draw,trim:Draw,height:Profile){
  const rng=random(60741)
  const point=(u:number,v:number,h=0)=>{
    const s=2*u-1
    const run=s*(3.14+.57*v)+.117*sin(3*s+v)
    const z=-1.937-1.85*v+.192*cos(s*PI*2)*v+.875*s*s*v
    const start=height(s*3.13,-2.15)+.215+.406*cos(1.7*s)
    const end=1.622+1.055*Math.exp(-5.6*s**4)+.52*s**4+.092*sin(6.4*s+.344)
    const y=mix(start,end,v)-(.242-.112*s)*sin(v*PI)+h+.16*smooth(.76,1,abs(s))*v
    return V(run,y,z-h*.31)
  }
  g.sheet(54,12,(u,v)=>point(u,v,-.065),rind,(u,v)=>[u*3.2,v*2])
  scales.sheet(54,12,(u,v)=>point(u,v,.033),0x174749)
  const rows=6,n=16
  for(let j=0;j<rows;j++){
    const start=j%2*.5
    for(let i=0;i<n+start;i++){
      const tintIndex=clamp(Math.floor(1.76+3.9*rng()+1-j/3),0,greens.length-1)
      const tone=col(greens[tintIndex])
      const extra=rng()*.047,phase=rng()*PI*2
      const tile=(u:number,v:number)=>{
        const edge=sin(PI*u)
        const x=clamp((i-start+u+(u-.5)*.025)/n)
        const t=(j+v*(1.007+.298*edge**.69+.028*cos(phase+u*3)))/rows
        return point(x,t,.074+extra+.092*v+.049*edge+.036*sin(PI*v))
      }
      scales.sheet(7,4,tile,(u,v)=>tone.clone().lerp(col(0xd1ed83),.086*v).multiplyScalar(.567+.45*sin(PI*u)+.172*v))
      scales.sheet(7,1,(u,v)=>tile(u,1).add(V(0,-.094*v,.027*v)),(u,v)=>tint(0x173f43,1+.94*sin(PI*u)))
      if(i>0)scales.sheet(1,4,(u,v)=>tile(0,v).add(V(.032*u,-.116*u,.024*u)),0x194342)
      // Handful of long bright strokes across the worn edge of each scale.
      const a=.06+.22*rng(),b=.55+.404*rng()
      trim.sheet(5,1,(u,v)=>tile(mix(a,b,u),.93+.051*v).add(V(0,.007,-.008)),tint(tone,1.51))
    }
  }
  const lip=Array.from({length:55},(_,j)=>point(j/54,1,-.059))
  trunk(g,trim,lip,[.143,.151,.123,.18,.118],rind,[0,.21,-1])
  for(const s of [-1,1]){
    const rim=Array.from({length:26},(_,j)=>point(s<0?0:1,j/25,-.05))
    const p=rim[25]
    rim.push(p.clone().add(V(.211*s,.077,-.141)),p.clone().add(V(s*.342,.274,-.187)),p.clone().add(V(.287*s,.362,-.201)))
    trunk(g,trim,rim,[.147,.155,.166,.15,.117,.063],heart,[s,.08,0])
    const beam:Point[]=[]
    for(let i=0;i<=12;i++)beam.push(point(.5+.38*s,i/12,-.115))
    g.stroke(beam,.092,outer,8,18)
  }
  for(let i=0;i<=26;i++){
    const u=i/26
    g.egg(point(u,1,-.112),[.079,.1,.131],rind,8,5)
  }
}

// A skylight at the crest is a smaller eye, tucked into the new growth.
function lanternEye(g:Draw,trim:Draw,glass:Draw,x:number,y:number,z:number,r:number,s:number){
  const center=V(x,y,z),n=V(0,0,s)
  const push=(d:number)=>center.clone().addScaledVector(n,d*r)
  g.stroke([push(-1.47),center],[r*1.45,r*1.33,r*1.06],rind,30,8)
  g.ring(push(.043),n,r,.19*r,outer,42,10)
  g.ring(push(.123),n,r*.928,.142*r,heart,44,11)
  trim.ring(push(.193),n,r*.867,.052*r,honey,38,8)
  glass.egg(push(.081),[r*.882,r*.882,.118*r],(u,v)=>col(0xf57a33).lerp(col(0xffed93),smooth(.118,.68,v)),32,11)
  g.stroke([push(.167).add(V(0,-.893*r,0)),push(.232),push(.167).add(V(0,r*.873,0))],.073*r,rind,7,6)
  g.stroke([push(.19).add(V(-r*.935,0,0)),push(.213),push(.19).add(V(r*.935,.04,0))],.062*r,rind,7,6)
  const arc:Array<T.Vector3>=[]
  for(let i=0;i<=21;i++){
    const a=i/21*PI
    arc.push(push(.105).add(V(1.51*r*cos(a),1.261*r*sin(a)-.031,0)))
  }
  g.stroke(arc,[.11,.104,.087,.064,.071],rind,9,24)
  trim.stroke(arc.map(v=>v.clone().add(V(0,.068,0))),[.05,.107,.119,.08,.054],0x459970,12,25)
  for(const t of [-1,1])glass.egg(push(.217).add(V(t*r*.427,r*.411,.001)),[.04,.071,.017],0xffffc0,7,5)
}
export function growMantle(w:World,room:T.Group,height:Profile):Update{
  const g=new Draw(),scales=new Draw(),trim=new Draw(),glass=new Draw()
  heartwood(g,trim)
  hood(g,scales,trim,height)
  lanternEye(g,trim,glass,-.802,3.489,-3.149,.631,-1)
  lanternEye(g,trim,glass,.192,3.269,2.541,.49,1)
  const growth=new Draw(),seed=random(311)
  // Bend new growth parallel to whichever wall it is rooted beside. The
  // tapered barrier leaves space for the trim and wind animation too.
  function cluster(p:[number,number,number],r:number,n:number,c:number,trail=0){
    const x=g.count,y=growth.count
    garden(g,growth,seed,p,r,n,c,trail)
    if(p[1]>4)return
    const i=Math.abs(p[0])>2.7?0:2,sign=Math.sign(p[i])
    const limit=i===0?2.827:2.491
    for(const d of [g,growth]){
      for(let j=d===g?x:y;j<d.count;j++){
        const k=j*3+i,gap=d.pos[k]*sign-limit
        if(gap<.23)d.pos[k]=sign*(limit+.23*Math.exp(gap/.23-1))
      }
    }
  }
  // Roots gather on the rims of the shell, out of the stairwell and
  // below the windscreen. Small leaves flex while their roots stay fixed.
  for(const s of [-1,1]){
    cluster([s*2.173,1.317,-2.83],.874,12,0xfff2cc,.688)
    cluster([s*3.257,.438,-.38],1.18,14,0xff8d67,.58)
    cluster([s*3.191,.834,1.862],.791,13,0xffefbf,.48)
    cluster([s*1.687,1.058,2.68],1.09,13,0xffe97c,.642)
    cluster([s*1.658,.598,3.289],.916,12,0xffe9d1,.837)
    cluster([s*2.851,2.378,2.191],.916,12,0xffad67,.78)
    cluster([s*3.145,2.678,.716],.939,9,0xffdf67)
  }
  cluster([-1.696,2.824,-3.282],1.172,12,0xffface,.368)
  cluster([.489,3.035,-3.275],.957,9,0xfff39e,.271)
  cluster([.507,4.136,1.719],1.336,12,0xffcf61)
  growth.build(room,'leaves',false).name='Garden of the carapace'
  g.build(room,'wood').name='Living carapace'
  scales.build(room,'paint').name='Living carapace'
  trim.build(room,'paint',false)
  glass.build(room,'sun',false)
  return ()=>{}
}
