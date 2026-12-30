import {CatmullRomCurve3} from 'three'
import {Draw,V,tint,col,lance,type Point} from './shape.ts'
import {TAU,mix,sample} from './math.ts'

const {PI,cos,sin,sqrt,exp}=Math
const saffron=0xfba341,shell=0xffdfa1,reed=0xd98643,root=0x552530
const tea=0x16726f,foam=0x8fdbbb
const up=V(0,1,0),inward=V(0,0,-1)

// A peg extends through the lining into the parent wall. Its turned end
// keeps each leather loop on the shank when Momo rocks forward.
function peg(g:Draw,x:number,y:number){
  g.stroke([[x,y,-.046],[x,y,-.178]],[.048,.051,.026,.028,.044,.041],0x783c2c,14,7)
  g.ring([x,y,-.157],inward,.038,.009,saffron,16,6)
  clasp(g,x,y,-.177,.74,tea)
}

/** The same basket weave as the keeper's belt, made to hold spare
 * bubble reeds, folded lint and one copper loop. The hoop is open. */
function reedKit(g:Draw){
  const x=1.727,y=1.381,z=-.156
  peg(g,x,2.083)
  for(const s of [-1,1]){
    g.stroke([[x,2.121,-.129],[x+.068*s,2.046,-.117],[x+.169*s,1.844,-.118],
      [x+.218*s,1.714,-.146],[x+.197*s,1.611,-.161]],
      [.019,.016,.018,.026],0x9c4326,8,12,.71)
  }
  const basket=(a:number,h:number,r:number):Point=>[
    x+.238*r*sin(a),y+h-.011*r*cos(a)+.009*sin(a),z-.073*r*cos(a)]
  const courses=[
    [-.001,.012],[0,.657],[.018,.756],[.061,.822],[.101,.837],[.236,.932],
    [.286,.964],[.292,1],[.316,1.018],[.328,1],[.335,.937],[.331,.85],[.241,.778],[.211,.01]
  ]
  g.sheet(44,courses.length-1,(u,v)=>{
    const [h,r]=courses[Math.round(v*(courses.length-1))]
    return basket(u*TAU,h,r)
  },(u,v)=>tint(v>.823?0x69352c:0xd48530,.63+.25*v+.19*cos(TAU*u)+.045*cos(19*TAU*u)))
  for(let i=0;i<8;i++){
    const h=.059+.028*i
    g.sheet(52,3,(u,v)=>{
      const a=mix(-1.696,1.696,u)
      const q=h+v*.022,r=.807+.59*q+.02*sin(10*a+i*PI)
      return basket(a,q,r)
    },(u,v)=>tint(i%2?0xde9146:0xffb457,.68+.27*sin(v*PI)+.16*sin(i*PI+34*u)))
  }
  for(let j=0;j<11;j++){
    const a=(j-5)*PI*.1
    g.sheet(3,6,(u,v)=>basket(a+.075*(u-.5),.057+.229*v,.839+.136*v),
      (u,v)=>tint(0xefad54,.81+.31*sin(PI*u)+.07*v))
  }
  for(const [h,r] of [[.058,.825],[.287,.963],[.315,1.001]]){
    const curve=Array.from({length:33},(_,i)=>basket(i/32*TAU,h,r))
    g.stroke(curve,.011,h<.29?0xbb7135:0xffc264,6,40)
  }
  // Each reed extends into the lined pocket of the holder.
  for(let i=0;i<5;i++){
    const d=i-2,x0=x+.072*d,y0=y+.174
    const ax=V(.043*d,.247+.046*sin(i*2.43),.008*cos(i))
    const bottom=V(x0,y0,z),tip=bottom.clone().add(ax)
    tip.y+=.052
    ax.copy(tip).sub(bottom)
    const normal=ax.clone().normalize()
    const r=i===3?.027:.019
    const c=[0xeb9142,0x9e5435,0x7e3530,0xffeeb2,0xdda75f][i]
    g.stroke([bottom,tip],[.018,r],(u,v)=>tint(c,.71+.36*v+.23*cos(u*TAU+.91)),16,2)
    for(let j=0;j<2;j++){
      g.ring(tip.clone().addScaledVector(normal,-.017-j*.069),normal,r,.004,
        i===3?0x25897d:0x9c5832,12,5)
    }
    if(i===2)g.ring(tip.clone().addScaledVector(normal,.043),inward,.043,.01,
      (u,v)=>tint(saffron,.86+.41*sin(u*TAU)+.49*cos(v*TAU)),28,8)
    else g.stroke([tip,tip.clone().addScaledVector(normal,.003)],r*.69,0x643c2f,10,1)
  }
  // The cloth is pulled tight into the bundle by the small jade stud.
  g.sheet(9,10,(u,v)=>{
    const a=(u-.5)*.382+.046*sin(PI*v)
    return basket(a,.041+.274*v,.854+.169*v+.035*sin(PI*u))
  },(u,v)=>tint(0xbb4431,.65+.32*sin(PI*u)+.2*v))
  clasp(g,x,y+.173,-.226,.92,tea)
}

function blossoms(g:Draw){
  const x=-1.663
  peg(g,x,2.104)
  g.stroke([[x-.074,1.961,-.156],[x-.039,2.104,-.125],[x,2.143,-.117],
    [x+.039,2.104,-.125],[x+.071,1.961,-.156]],.009,0xeab35f,7,19)
  g.stroke([[x-.174,1.926,-.139],[x-.017,1.942,-.145],[x+.178,1.923,-.14]],
    [.013,.031,.014],0x764932,8,13)
  const stalk=V(x,1.914,-.143)
  for(let i=0;i<5;i++){
    const side=i<2?-1:1,offset=i-2
    const upper=stalk.clone().add(V(.007*offset,.085-.007*i,-.005*cos(i)))
    const tip=V(x+offset*.102,1.648+.03*offset**2+.031*sin(i*2.57),-.18-.012*sin(4*i))
    const middle=stalk.clone().lerp(tip,.449).add(V(.026*side,.017,.017))
    g.stroke([upper,stalk,middle,tip],[.006,.009,.006,.004],0x658448,6,8)
    const end=middle.clone().add(V(.112*side,-.105+.029*sin(i*3.63),.017*sin(i)))
    lance(g,middle,end,.044,V(.02*side,.006,-.019),inward,0x325d4b,i%3?0x88c356:0xfccf60,9)
    g.stroke([middle,middle.clone().lerp(end,.5).add(V(.02*side,.006,-.024)),end],
      [.003,.004,.001],0xe8ba55,4,6)
    // Five gathered corollas retain the scalloped underside of a husk.
    const amber=i===1||i===4
    const radius=amber?.037:.047
    g.egg(tip,[.016,.017,.015],0x699043,10,6)
    g.sheet(24,8,(u,v)=>{
      const a=TAU*u,r=radius*(.16+.867*v**.78+.12*sin(TAU*v))*(1+.12*sin(6*a))
      return tip.clone().add(V(r*cos(a)+.016*offset*v,
        -.085*v+.013*v*v*cos(6*a),r*sin(a)-.022*v))
    },(u,v)=>col(amber?0xe88d2f:0x9a3030).lerp(col(amber?0xffdd6d:0xff7247),v)
      .multiplyScalar(.84+.22*sin(TAU*6*u)+.24*v))
    const bud=tip.clone().add(V(.013*offset,-.082,-.023))
    g.stroke([tip,bud],[.005,.012],saffron,7,3)
    g.egg(bud,[.014,.031,.017],(u,v)=>tint(shell,.86+.49*sin(v*PI)),10,6)
  }
  for(let k=0;k<3;k++)g.ring([x,1.928+k*.014,-.143],up,.036,.01,
      k===1?0xf5b039:tea,16,5)
}

// Turn a single shaded bezel instead of layering flat metal discs.
// The two caustics are baked into the glass, so a camera pan cannot
// make the tiny stones flash like screen-space highlights.
function clasp(g:Draw,x:number,y:number,z:number,scale:number,sea:number,facing=1){
  const bands=[
    [.044,.006,0x703a2e],[.044,-.009,0x984528],[.039,-.016,0xffca63],
    [.032,-.02,0xffae43],[.027,-.019,0xb35328],[.024,-.023,0x11404a],
    [.02,-.026,sea],[.011,-.03,sea],[0,-.032,0x337973]
  ]
  g.sheet(16,bands.length-1,(u,v)=>{
    const [r,h]=bands[Math.round(v*(bands.length-1))]
    return [x+scale*r*cos(u*TAU),y+scale*r*sin(u*TAU),z+scale*h*facing]
  },(u,v)=>{
    const i=Math.round(v*(bands.length-1)),a=u*TAU
    const spot=exp(13*(cos(a-2.17)-1)),glint=exp(22*(cos(a+.73)-1))
    const c=col(bands[i][2])
    if(i<=4)return c.multiplyScalar(.83+.36*sin(a)+.57*glint).lerp(col(0xffe89b),(i===2?.78:.24)*spot)
    const light=i===6?.17:i===7?.85:0
    return c.multiplyScalar(.93+.48*glint).lerp(col(0xeaffde),spot*light)
  })
}

// Cut shell, with a darker bevel where the edge enters the wood. The
// scales of the festival carp change from gold to ivory across the flank.
function shellFish(g:Draw,x:number,y:number,dir:number,angle:number,size:number,back:number){
  const c=cos(angle),s=sin(angle),large=size>.2
  const at=(u:number,v:number,d:number)=>V(
    x-dir*size*(u*c+v*s),y+size*(v*c-u*s),-.121-d)
  const flank=[.012,.135,.182,.197,.162,.117,.078,.045,.034]
  const rise=(t:number)=>.046*sin(t*PI)-.008*t
  const palette=[0x77342a,0xe99c56,0xffe6a2,0xfff3c5,back,back,0x7d3925]
  const height=large?.017:.011
  g.sheet(large?12:8,6,(u,v)=>{
    const h=sample(flank,u)
    return at(u,rise(u)+h*(2*v-1),height*sin(v*PI)*(.54+.46*sin(PI*u))-.001)
  },(u,v)=>tint(palette[Math.round(6*v)],.74+.26*sin(PI*(u+.09))+.17*cos(u*17+v*3)))
  // Separate leaves of the fan meet at the narrow tail joint.
  for(const side of [-1,1]){
    g.sheet(5,4,(u,v)=>{
      const spread=(.049+.149*v)*u
      return at(.927+u*(.263+.241*v),side*(spread+.06*sin(PI*u)+.024*v)-.009,
        .01*sin(v*PI)-.001)
    },(u,v)=>col(back).lerp(col(shell),.19+.59*u+.17*cos(v*TAU*2)))
  }
  const eye=at(.143,.071,.59*height)
  const r=size*.045
  g.egg(eye,[r,r,.005],0x2d1a2b,8,4)
  if(!large)return
  eye.add(V(dir*.002,.003,-.004))
  g.egg(eye,[.003,.003,.002],shell,6,4)
  // A brass gill, swept fin and bright flecks on the two larger carp.
  g.stroke([at(.236,.169,.006),at(.289,.058,.016),at(.247,-.084,.009)],
    [.001,.004,.001],reed,5,7)
  g.sheet(5,3,(u,v)=>at(.315+u*(.132+.128*v),-.004-u*(.176-.109*v),
    .014-.008*u+.006*sin(v*PI)),(u,v)=>col(reed).lerp(col(saffron),.67*u+.24*v))
  for(const u of [.421,.548,.672]){
    g.egg(at(u,rise(u)+.049,.014),[.006,.005,.003],shell,6,4)
  }
}

function shoal(g:Draw,s:number){
  const curve=new CatmullRomCurve3([
    [0,.198],[.373,.173],[.74,.221],[1.06,.36],[1.326,.477],[1.528,.465],
    [1.548,.307],[1.437,.237],[1.34,.309],[1.41,.37],[1.451,.331]
  ].map(([x,y])=>V(x,y)))
  // A split plane leaves a raised jade lip along the wave and a much
  // thinner amber line underneath. Both taper into the spiral.
  const section=[
    [-1,-.119,root],[-.88,-.15,reed],[-.78,-.154,saffron],[-.63,-.155,0x174458],
    [-.34,-.156,tea],[-.2,-.16,0x48a098],[.41,-.163,0x67ba99],[.54,-.163,foam],
    [.64,-.16,tea],[1,-.119,root]
  ]
  g.sheet(60,section.length-1,(u,v)=>{
    const p=curve.getPoint(u),t=curve.getTangent(u)
    const [offset,z]=section[Math.round(v*(section.length-1))]
    const w=offset*sample([.012,.032,.052,.059,.049,.031,.006],u)
    return [s*(p.x-w*t.y),p.y+w*t.x,z]
  },(u,v)=>tint(section[Math.round(v*(section.length-1))][2],.82+.17*sin(33*u+6*v)+.13*cos(17*u)))
  // Sena's signature in Haven is one little fish going the wrong way.
  if(s>0){
    shellFish(g,1.25,.29,1,.376,.219,0xd94e28)
    shellFish(g,.754,.295,1,.216,.131,saffron)
    shellFish(g,.48,.26,1,.082,.091,0xe56633)
  }else{
    shellFish(g,-.978,.205,1,-.271,.225,0x1b9ca0)
    shellFish(g,-.741,.294,-1,.229,.128,saffron)
  }
  g.egg([s*1.449,.334,-.139],[.041,.041,.025],root,10,5)
  clasp(g,s*1.449,.334,-.161,.852,foam)
  for(const [x,y,r] of [[.846,.339,.014],[1.627,.617,.019],[1.551,.567,.012],[1.59,.19,.01]]){
    g.egg([s*x,y,-.123],[r,r,.011],shell,8,4)
  }
}

/**
 * The triangular space left beneath the bow is a house's first growth.
 * Two green shoots tucked into the skirting converge below the cradle.
 * Their tips echo the spiral of the larger shell, including in side light.
 */
function heartwood(timber:Draw,paint:Draw){
  const w=1.75
  const profile=(x:number)=>1.591-1.097*sqrt(1-(x/1.967)**2)-.124
  const back=-.059,face=-.121
  timber.sheet(60,4,(u,v)=>{
    const x=w*(u*2-1)
    return [x,mix(.009,profile(x),v),face]
  },(u,v)=>tint(root,.62+.36*sin(v*PI)+.056*cos(12*PI*u)),(u,v)=>[u*1.6,v*.19])
  for(const s of [-1,1]){
    timber.beam([s*w,.014,-.097],[s*w,profile(w),-.097],.101,.109,root)
    const edge=Array.from({length:17},(_,i):Point=>{
      const x=w*i/16
      return [s*x,profile(x)-.028,-.134]
    })
    timber.stroke(edge,.051,0x84412f,9,24)
    // The carved border follows the changing width of the sill.
    const line:Point[]=[]
    for(let i=0;i<23;i++){
      const x=w*i/22
      line.push([s*x,profile(x)-.04-.011*sin(PI*7*i/22),-.178])
    }
    paint.stroke(line,.013,saffron,6,32)
    shoal(paint,s)
    // The top return closes the shadow line where the sill tapers.
    timber.sheet(24,1,(u,v)=>[w*u*s,profile(w*u),mix(back,face,v)],0x713529)
  }
  // The lowest roots of the cradle reach almost all the way to the
  // lining. A shallow mortise in the skirting leaves their tips free.
  for(const s of [-1,1]){
    timber.beam([s*.314,.06,-.092],[s*1.83,.06,-.092],.119,.134,0x873e2a)
    paint.beam([s*.314,.095,-.145],[s*1.83,.095,-.145],.036,.019,reed)
  }
}

// A pair of split-reed ferrules gives every glazing bar a visible seat.
export function mullion(g:Draw,post:Point[],bow:boolean){
  const [lower,mid,upper]=post as number[][]
  for(const [p,k] of [[lower,.251],[upper,.242]] as const){
    const tip=V(...p).lerp(V(...mid),k)
    // Catmull-Rom gives the rising bar a slight inward sweep at the tip.
    tip.x-=Math.sign(tip.x)*.005
    const a=V(...p).lerp(tip,.22)
    const axis=tip.clone().sub(a).normalize()
    g.stroke([a,tip],[.059,.042,.037],0x673335,10,3)
    g.ring(tip,axis,.036,.009,saffron,12,5)
    g.ring(tip.clone().addScaledVector(axis,-.027),axis,.039,.006,reed,12,5)
  }
  if(!bow){
    const x=Math.sign(mid[0])*.438,y=mid[1]+.226
    g.egg([x,y,0],[.061,.061,.044],0x6e3430,16,9)
    for(const s of [-1,1]){
      clasp(g,x,y,s*.024,1.22,tea,-s)
    }
  }
}

/**
 * Momo's young veins continue inside the rolling lip of the bow.
 * The cyan grows out of a dark setting when it feels the pearl.
 * Keep both curves on the inner face of the existing 122 mm bead.
 */
export function tideLine(b:Draw,gleam:Draw,r:number,ry:number,yc:number){
  for(const side of [-1,1]){
    const trace=(t:number,depth:number)=>{
      const a=.193+.785*t
      const x=side*r*sin(a),y=yc-ry*cos(a)
      const normal=V(side*ry*sin(a),-r*cos(a),0).normalize()
      return V(x,y,-.194-depth).addScaledVector(normal,-.069)
    }
    const bed=Array.from({length:21},(_,j)=>trace(j/20,0))
    b.stroke(bed,[.008,.022,.023,.021,.008],(u,v)=>tint(0x873923,.77+.33*v+.16*sin(u*TAU)),8,36)
    for(const [u,v,scale] of [[.104,.396,1],[.451,.707,.85],[.767,.904,.68]]){
      // Lift the thinner tip with the setting, and tuck the ends into it.
      const bud=Array.from({length:8},(_,j)=>trace(mix(u,v,j/7),.013+.008*sin(j*PI/7)))
      gleam.stroke(bud,[.003,.009*scale,.012*scale,.007,.002],
        (a,t)=>tint(0xfffafa,.53+.37*sin(t*PI)+.12*sin(a*TAU)),7,12)
    }
    for(const t of [.084,.421,.739,.923]){
      const point=trace(t,.017)
      const h=t===.421?.019:.012
      b.egg(point,[h*1.35,h*1.35,h*.88],saffron,12,6)
      point.z-=h*.76
      gleam.egg(point,[h,h,h*.46],(u,v)=>tint(0xfff5eb,.49+.65*v),12,6)
    }
  }
}

export function inlay(wood:Draw,b:Draw,side:number,r:number,ry:number,yc:number){
  const door=side===0,bow=side===2
  if(bow)heartwood(wood,b)
  const n=door?40:bow?80:58
  const path:Point[]=[]
  const point=(a:number)=>{
    const normal=V(ry*cos(a),r*sin(a),0).normalize()
    return V(r*cos(a),yc+ry*sin(a),-.195).addScaledVector(normal,.074)
  }
  if(door)path.push([r+.074,-.019,-.195],[r+.074,.99,-.195])
  for(let j=0;j<=n;j++)path.push(point(j/n*(door?PI:TAU)))
  if(door)path.push([-r-.074,.99,-.195],[-r-.074,-.018,-.195])
  b.stroke(path,.02,door?tea:0x7c372b,7,n*2)
  // Gold setting beds sit on the existing rosette rail.
  for(let i=0;i<(door?7:12);i++){
    const a=i*PI/6,x=r*cos(a),y=yc+ry*sin(a)
    if(door&&i===3)continue
    clasp(b,x,y,-.225,i%3?.87:1,i%3?tea:foam)
  }
  if(!door)return
  reedKit(b)
  blossoms(b)
  // Two short sleeves clasp the jambs. They remain outside the doorway.
  for(const s of [-1,1]){
    const x=s*r
    for(const y of [.158,1.076]){
      const foot=x+s*.029
      b.stroke([[foot,y-.06,-.122],[foot,y+.06,-.122]],[.137,.132,.137],root,14,3)
      for(const k of [-1,1])b.ring([foot,y+k*.051,-.122],up,.135,.011,reed,16,5)
      clasp(b,x,y,-.259,1,tea)
    }
    // Small faceted petals embedded in the arch face.
    for(let j=1;j<=4;j++) {
      const y=.197+j*.169
      b.egg([x,y,-.237],[.024,.045,.015],j===2?foam:reed,8,5)
    }
  }
  // A polished central stone in a seven-leaf clasp over the threshold.
  const y=yc+r+.028
  b.egg([0,y,-.226],[.134,.123,.042],root,20,9)
  b.ring([0,y,-.257],inward,.088,.016,saffron,24,6)
  b.egg([0,y,-.261],[.087,.087,.032],(u,v)=>tint(tea,.55+v),20,10)
  for(let j=0;j<7;j++){
    const a=j/7*TAU
    b.egg([.045*sin(a),y+.045*cos(a),-.288],[.01,.011,.007],shell,7,4)
  }
  b.egg([0,y,-.291],[.022,.022,.009],saffron,10,5)
}
