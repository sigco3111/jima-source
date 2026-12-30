import {napeRoots,napeFit,isNape,collarMotion,combLight,helix,mantleRear} from './hair-nape.ts'
import {wornGroom,hasGroom} from './hair-cards.ts'
import {signatureRoots,signatureStart} from './hairline.ts'
import {groomFall} from './groom-fall.ts'
import {reedPlait,tiedFall} from './ponytail.ts'
import {looseLocks} from './loose-locks.ts'
import * as T from 'three'
import {stormHair,attachGroom,type HairShape,type HairDetail} from './stormhair.ts'
import {smooth,clamp,mix,TAU} from './math.ts'
import {lightDirection,skyPhase} from './atmosphere.ts'
import {penumbra} from './shade.ts'
import {mm,curve,pad} from './surface.ts'
import {faceZ,widthAt} from './skull.ts'

type Cut=ReturnType<typeof stormHair>
type Point=[number,number,number]
type Station=[number,number,number,number]
type Panel=Cut['panels'][number]
const {min,max,sin,cos,abs,sqrt,pow}=Math

// The skull has a fuller, rounder forehead and a more recessed nape than
// the original portrait socket. Work in the master elevations here.
const occiput=[[143,735],[144,718],[147,694],[152,670],[161,642],[178,611],
  [198,585],[221,564.5],[249,546.5],[276,535],[309,524],[342,520],[371,520],
  [386,521.5],[404,524.3],[420,528],[436,533.4],[452,540],[467,548],[479,555],
  [499,568.2],[519,583.4],[537,595.8],[552,599],[566,606],[577,614],[590,627]]
const rearVault=occiput.map(([y,z])=>[sqrt(y-143),z])

// The transverse section opens out as the shoulders take over from
// the occipital bone. The profile is in metres around the neck pivot.
const rearProfile=[[.026,.096],[.058,.093],[.089,.101],[.117,.115],
  [.147,.133],[.18,.143],[.204,.145],[.236,.141],[.264,.13],
  [.287,.115],[.308,.092],[.327,.059],[.343,.016]]
const depthAt=Float32Array.from({length:344},(_,i)=>curve(rearProfile,i*.001))
function settleNape(x:number,y:number,z:number,long:boolean){
  if(y<-.019||y>.353||z>-.018)return z
  const sy=clamp(y*1000,0,342.99),i=sy|0
  const mid=mix(depthAt[i],depthAt[i+1],sy-i)
  const crown=smooth(.06,.185,y)
  const side=clamp(abs(x)/(.153-.015*crown),0,.975)
  const curveDepth=mid*sqrt(1-side*side)
  const target=mix(mid,curveDepth,long?.17+.83*crown:.91+.09*crown)
  const low=smooth(.183,.103,y)
  const delta=-z-target+.006+.009*low
  const length=long?smooth(-.019,.112,y):smooth(.013,.067,y)
  const grip=smooth(-.018,-.092,z)*smooth(.353,.319,y)*length
  return z+grip*.335*(delta+sqrt(delta*delta+.000147))
}

function skullCap(p:T.BufferAttribute|T.InterleavedBufferAttribute,cut:number,deck=false,trailing=false){
  const newer=cut!==8&&cut!==9
  const count=newer?112:72,rows=newer?34:18
  const bob=cut===11
  for(let j=0;j<rows;j++){
    const q=j/rows,lift=sin(.25*TAU*q)
    for(let i=0;i<count;i++){
      const index=j*count+i
      const a=i*TAU/count,x=sin(a),z=cos(a)
      const guard=pad((z-.202)/.18)
      // Keep a continuous short undercoat where the side part lifts
      // off the round temporal plane, blending it out before the pinna.
      const temple=pad((z-.613)/.372)*smooth(.12,.38,z)
      const line=268+82*(1-z)+42*(1-smooth(.12,.56,z))+14*guard+24*temple+
        116*(1-smooth(-.68,-.195,z))-16*(1-smooth(.12,.34,z))-42*pad((z+.336)/.192)
      const fringe=cut===9||cut===11?337:cut===8?328:cut===10?308:
        cut===5?268+56*pad(x/.296):cut>=13?273+3*pad(x/.183):268
      // A shorter hem rolls into the notch behind the lobe. Only
      // long veils cover this part of the undercoat from the rear.
      const hem=trailing?9*pad((z+.58)/.189)-26*pad((z+.674)/.196):19*pad((z+.58)/.189)
      const fill=deck?(22+9*pad(x/.36)+12*pad((z-.42)/.28))*smooth(.22,.54,z)
        +33*pad((z-.405)/.214)+hem:0
      const top=fill+line+max(0,fringe+33*(1-z)-line)*smooth(.19,.47,z)+2.19*sin(a*17)+4*sin(a*8)
      const y=mix(top,143,lift),w=widthAt(y)
      const hinge=faceZ(w,y)
      const back=y<270?curve(rearVault,sqrt(max(0,y-143))):curve(occiput,y)
      const front=z>=0?faceZ(x*w,y):mix(hinge,back,-z)+53.1*z*(1+z)*pad((y-288)/133)*smooth(143,243,y)
      const loft=7.8+(1.24*sin(17*a+.7*q)+.97*cos(a*9.-q))*smooth(143,246,y)
      const distance=mix(-4.,loft,smooth(0.,newer?.079:.109,q))
      const normal=(y-342)/207
      const radial=1/sqrt(1+normal*normal)
      const H=y+distance*normal
      const W=w+distance*radial*smooth(143,228,y)
      const D=front+distance*radial*z*smooth(143,228,y)
      p.setXYZ(index,mm*x*W,mm*(719-H),mm*(D-750))
    }
  }
  p.setXYZ(rows*count,0,(719-135.5)*mm,-15*mm)
  if(bob)p.setXYZ(rows*count+1,0,.162,-.058)
}

// The bob covers the shell of the ear. Give its lower rows room for
// a full slider sweep and for the sideways impulse of a quick turn.
function drape(p:T.BufferAttribute|T.InterleavedBufferAttribute,limit:number){
  for(let i=112*34+2;i<limit;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const opening=smooth(.251,.183,y)*smooth(.019,.084,y)*smooth(-.136,-.076,z)*smooth(.067,.002,z)
    const side=abs(x)-.124
    const reach=.5*(sqrt(side*side+.000043)-side)*smooth(.001,.023,abs(x))
    p.setX(i,x+Math.sign(x)*reach*opening)
  }
}

// Keep the tucked tips around the nape when a long bob is swept across
// the neck. The mantle rises on the left. At the jaw, open the curl to
// the side only so a lifted end cannot swing forward across the chin.
function hemBob(p:T.BufferAttribute|T.InterleavedBufferAttribute,panels:Panel[],settings:HairShape){
  const cape=settings.outfit===6,coat=settings.outfit===7,pilot=settings.body===1
  if(!cape&&!coat&&settings.outfit!==5)return
  for(const {start,n,rows} of panels)for(let i=start;i<start+2+n*(rows-1);i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(y>.195)continue
    const hem=smooth(.195,.019,y)
    const back=smooth(.065,-.065,z)
    const left=smooth(.01,-.085,x)
    const lift=cape?hem*(.032+(.03+.01*left)*back):coat?.012*hem:(pilot?.022:.009)*smooth(.058,-.005,y)
    const rear=min(z,0)
    const radius=sqrt(x*x+rear*rear)
    const floor=cape?.122+.049*back+.008*left:coat?.121:pilot?.114:.103
    const room=floor-radius
    // Leave some depth between layers even at full compression.
    const spread=.44*(sqrt(room*room+.00024)+room)*smooth(.159,.063,y)/max(.01,radius)
    p.setXYZ(i,x*(1+spread),y+lift,z+rear*spread)
  }
}

// Each sealed lock occupies its own contiguous vertex and index range.
// Dragging a fringe or a curl needn't visit the static scalp, ornaments,
// or tucked crown. Accumulate area-weighted triangle normals directly in
// the existing buffer, using the same winding and order as Three.
function normals(g:T.BufferGeometry,changing:{start:number,n:number,rows:number}[]){
  const p=g.attributes.position.array,n=g.attributes.normal.array,e=g.index!.array
  const spans=changing.map(({start,n,rows})=>{
    let a=0,b=e.length
    while(a<b){
      const middle=(a+b)>>>1
      if(e[middle]<start)a=middle+1
      else b=middle
    }
    const count=n*(rows-1)
    return {a,b:a+6*count,from:3*start,to:3*(start+2+count)}
  })
  const whole=[{a:0,b:e.length,from:0,to:p.length}]
  return (all:boolean)=>{
    for(const {a,b,from,to} of all?whole:spans){
      n.fill(0,from,to)
      for(let j=a;j<b;j+=3){
        const r=e[j]*3,s=e[j+1]*3,t=e[j+2]*3
        const u=p[t]-p[s],v=p[t+1]-p[s+1],w=p[t+2]-p[s+2]
        const i=p[r]-p[s],k=p[r+1]-p[s+1],l=p[r+2]-p[s+2]
        const x=v*l-w*k,y=w*i-u*l,z=u*k-v*i
        n[r]+=x;n[s]+=x;n[t]+=x
        n[r+1]+=y;n[s+1]+=y;n[t+1]+=y
        n[r+2]+=z;n[s+2]+=z;n[t+2]+=z
      }
      for(let j=from;j<to;j+=3){
        const x=n[j],y=n[j+1],z=n[j+2],h=1/(sqrt(x*x+y*y+z*z)||1)
        n[j]=x*h;n[j+1]=y*h;n[j+2]=z*h
      }
    }
    g.attributes.normal.needsUpdate=true
  }
}

// The garment sets a soft minimum depth. The mantle flares out over
// the shoulder blades while the vest follows the inward turn of the waist.
function seatDrape(settings:HairShape,ebb=false){
  const {outfit,body,shoulders=0,build=0}=settings
  const mantle=outfit===6,hood=outfit===9,coat=outfit===7
  const strength=(body===1?.041:body===2?.007:0)+clamp(shoulders)*.007+clamp(build)*.02
  return (y:number,z:number)=>{
    // Keep the part close to the brow without reducing the curl at its tips.
    if(z>.094)return z-.227*(z-.094)*smooth(.152,.229,y)
    if(y>(hood?.15:.128)||z>-.016)return z
    const turn=hood?smooth(.15,.094,y):smooth(.128,.07,y),nape=smooth(.076,-.029,y)
    const low=smooth(-.118,-.281,y),shoulder=smooth(.029,-.069,y)
    const hem=smooth(-.238,-.326,y)
    const vest=ebb?.073+.017*nape+.037*shoulder-.04*low:.078+.021*nape+.03*shoulder-.034*low
    const rim=mantleRear(y)+.008-.014*hem
    const top=smooth(.109,.003,y)
    // Carry the hair over the hood opening before it drops down the
    // outside of the fold. The two slopes meet above shoulder height.
    const outer=hood?.121+.179*smooth(.145,.027,y)+.039*smooth(.081,-.075,y)-.122*smooth(-.151,-.262,y):
      coat?.132+.038*nape+.07*shoulder:
      outfit===3?.145+.122*smooth(.117,.027,y)-.048*smooth(.004,-.126,y):
      outfit===2?.134+.06*nape+.041*shoulder-.031*smooth(-.136,-.214,y):
      outfit===1?.135+.071*top:.133+.061*nape
    const floor=(mantle?rim:outfit===5?vest:outer)+strength*shoulder
    // Preserve some of the depth between overlapping locks on the
    // shoulder, or the wide hood presses every layer into one plane.
    const relief=hood?.26*clamp(-z-.118,-.022,.07)*smooth(.14,.087,y)*smooth(-.131,.023,y):0
    const space=floor+relief+z
    const bound=smooth(-.019,-.066,z)*(mantle?turn:turn*turn)
    return z-bound*.5*(space+sqrt(space*space+.000096))
  }
}

// Rest coordinates are in the space of the original portrait. Preserve
// that metric below the jaw so long hair meets the same coat shoulders.
function refit(a:Cut,cut:number,hero:boolean,flower:boolean,settings:HairShape,bake=false){
  const trailing=!!a.deck?.guides.some(c=>c.region==='veil')
  // Record which lengths were over and under in the original guide
  // bundle, before the coat pushes the innermost surface outwards.
  const loft=new Float32Array(a.panels.length+1),temple=new Uint8Array(a.panels.length+1)
  // Side locks receive the cheek adjustment. Generated ends also
  // need forehead clearance when a fringe is worn on another cut.
  const cheekGuard=1,frontGuard=2
  if(a.deck)for(const panel of a.panels){
    if(panel.family==='cheek')temple[panel.seed-1000]=cheekGuard
    if(panel.options.card&&(panel.family==='cheek'||panel.family==='fringe'||panel.family==='sprig'))
      temple[panel.seed-1000]|=frontGuard
    if(panel.family!=='veil')continue
    const [, ,z]=panel.guide.reduce((a,b)=>abs(b[1]+133)<abs(a[1]+133)?b:a)
    const lane=.84*smooth(108,151,-z)+.16*(.5+.5*sin(panel.seed*3.65))
    // Keep the measured volume from the original layer within the
    // garment envelope even when a generator drew the back very deep.
    loft[panel.seed-1000]=.004+.043*lane-.00091*max(0,-z-149)
  }
  const collar=cut===5&&settings.outfit===6
  const seat=cut>=13?seatDrape(settings,cut>=14):null
  const g=a.mesh.geometry,p=g.attributes.position
  const base=cut===11?p.array.slice():undefined
  const bob=cut===11?a.panels.filter(q=>q.family==='bob'):undefined
  const staticEdge=signatureStart(a.panels,a.panels.find(q=>isNape(q.options))?.start??p.count)
  const comb=napeFit(cut,settings,trailing)
  const light=combLight(g)
  const changing=[...a.panels.filter(q=>q.profile),...a.strokes.filter(q=>!q.opts.pin)]
  const refresh=normals(g,changing)
  const locks=g.attributes.lockInfo
  function warp(start:number,end:number){
    for(let i=start;i<end;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const hood=smooth(.005,.127,y)
      const crown=smooth(.192,.32,y)
      const tuck=pad((z+.019)/.064,(y-.158)/.048)*smooth(.08,.109,abs(x))
      // Preserve the knot's round volume through the change in scale
      // between the skull and the neck. Let only the loose ends return
      // to shoulder dimensions below the tie.
      const twist=cut===5?(1-hood)*smooth(-.069,-.149,z)*smooth(-.025,-.091,x):0
      let X=x*(1.-.149*hood+.047*crown-.067*twist)
      let Y=y-.002*crown+.011*tuck
      const turn=cut===5?smooth(.092,.154,y)*smooth(-.172,-.229,z)*smooth(-.037,-.098,x):0
      let Z=z*(1.-.163*hood+.133*crown-.185*twist)-.003*hood-.009*tuck+.012*turn
      // The keeper's high collar catches the back of the loose knot
      // and lifts the two escaping curls. Keep the pin and its hanging
      // cords on the same arc as the locks they are tied around.
      if(collar&&Y<.145&&Z<-.025){
        const gather=smooth(-.025,-.077,Z)*smooth(.145,.039,Y)
        const inner=smooth(.182,.09,abs(X))
        Z-=gather*(.012+.027*inner)
        Y+=gather*(.017+.009*inner)
      }
      if(a.deck&&locks.getY(i)>1000){
        const id=locks.getY(i)
        if(cut>=14)Z=settleNape(X,Y,Z,trailing)
        const guard=temple[id-1000]
        if((guard&cheekGuard)&&Z>.018&&abs(X)>.054){
          const turn=smooth(.23,.188,Y)*smooth(.093,.146,Y)*smooth(.018,.047,Z)*smooth(.121,.077,Z)
          const lift=turn*smooth(.17,.55,locks.getX(i))
          const d=.104-abs(X)
          X+=Math.sign(X)*lift*(.0018+.43*(d+sqrt(d*d+.000023)))
        }
        // The face has an almost ellipsoidal upper vault. Ease only
        // the loose ends out of its front quadrant. The rear layers,
        // pinned roots and shoulder drape stay in their own frames.
        if((guard&frontGuard)&&Z>.006&&Y>.114&&locks.getX(i)>.6){
          const h=max(0,Y-.174),d=Z+.012
          const r=sqrt((X/.107)**2+(h/.149)**2+(d/.125)**2)
          const support=1.034+.051*smooth(.151,.212,Y)
          const edge=support-r
          const k=.5*(edge+sqrt(edge*edge+.00032))/r*
            smooth(.6,.91,locks.getX(i))*smooth(.006,.023,Z)*smooth(.114,.151,Y)
          X+=X*k;Y+=h*k;Z+=d*k
        }
        if(cut>=14&&trailing&&Y<.028&&loft[id-1000]){
          const shoulder=smooth(.028,-.131,Y),hem=smooth(-.16,-.313,Y)
          const offset=sin(id*1.76+Y*33.)
          Z-=shoulder*(loft[id-1000]*(1-.51*hem)+.006*offset+.004-.017*hem)
          X+=shoulder*(.003+.012*hem)*sin(id*.997+Y*17)
        }
      }
      if(i>=(cut===8||cut===9?72*18:112*34)+2){
        const shrink=comb(X,Y,Z)
        if(cut===5){
          // Translate the wrapped knot as one volume. Compressing the
          // spiral or the pin radially makes it taper to a point.
          const roll=smooth(.217,.141,Y)*smooth(-.009,-.068,X)*smooth(-.044,-.11,Z)
          X=mix(X*shrink,X+.012,roll)
          Z=mix(Z*shrink,Z+.019,roll)
          Y+=.005*roll
        }else {X*=shrink;Z*=shrink}
        if((cut===13||trailing)&&settings.outfit===5&&Z<-.042&&Y<.137&&Y>-.095){
          const tuck=smooth(.137,.065,Y)*smooth(-.095,.044,Y)*smooth(-.042,-.094,Z)
          Z+=(cut===13?.021:.0085)*tuck*(1-.73*smooth(.08,.165,abs(X)))
        }
        if(settings.outfit===6&&(cut===5||cut>=14&&!trailing)&&Z<-.024&&Y<.128){
          const lip=smooth(.128,.054,Y)*smooth(.024,.085,abs(X))*smooth(-.024,-.066,Z)
          Y+=.017*lip
          Z-=.014*lip
        }
        if(cut===10&&Z<-.017&&Y<.157){
          // A seated head tilt turns the ribbons over the lobe.
          const arc=smooth(.157,.093,Y)*smooth(.019,.064,Y)*smooth(-.017,-.061,Z)
          X+=Math.sign(X)*.017*smooth(.044,.08,abs(X))*arc
        }
        if(cut===10&&Z<-.056&&Y<.062)
          Z-=(settings.body===1?.041:.021)*smooth(.062,-.051,Y)*smooth(-.292,-.177,Y)*smooth(-.056,-.104,Z)*smooth(.051,.127,abs(X))
        if(cut===11&&settings.body===1&&Y<.077&&Z<-.046)
          Z-=.014*smooth(.077,.044,Y)*smooth(-.046,-.085,Z)*smooth(.064,.022,abs(X))
      }
      if(seat&&locks.getY(i)>1000)Z=seat(Y,Z)
      // Sweep under-hair around the back of the helix. The lifted arch
      // narrows near the tragus and opens out below the earlobe.
      const panel=pad((Z+.04)/.049,(Y-.137)/.053)*smooth(.055,.083,abs(X))*smooth(.158,.114,abs(X))
      const behind=smooth(.167,.123,Y)
      const back=cut===9?.048:cut===8?.054:.032
      // The Skylark's first eleven feather pairs turn under at the nape.
      const under=cut===9&&locks.getY(i)<=22 ? .021*smooth(.236,.181,y)*smooth(.039,.108,y) : 0
      if(cut===11)p.setXYZ(i,X,Y,Z)
      else if(cut===12&&locks.getY(i)<0)p.setXYZ(i,X+Math.sign(X)*.011,Y,Z-.012)
      else {
        Y+=(cut===8?.042:.026)*panel*(1.-.63*behind)
        Z-=under+back*panel*(.48+.52*behind)
        p.setXYZ(i,cut>=14&&locks.getY(i)>1000?helix(X,Y,Z):X,Y,Z)
      }
    }
  }
  function fit(first=false){
    if(first||base){
      warp(0,staticEdge)
      skullCap(p,cut,(settings.bangs||cut)>=14,trailing)
      if(bob){
        drape(p,staticEdge)
        hemBob(p,bob,settings)
      }
    }else for(const {start,n,rows} of changing)warp(start,start+2+n*(rows-1))
    if(first){a.panels.forEach(light);a.strokes.forEach(light)}
    else changing.forEach(light)
    p.needsUpdate=true
    refresh(first||!!base)
  }
  fit(true)
  if(cut===5){
    // A hanging ornament swings as a single bundle around the shell.
    // Use height rather than the length of any individual thread so the
    // short tassels and the braided cord keep the same attachment point.
    const [curl,flick,tail]=g.morphAttributes.position!
    for(const panel of a.panels)if(panel.family==='bow'){
      const end=panel.start+2+(panel.rows-1)*panel.n
      for(let i=panel.start;i<end;i++){
        const y=p.getY(i)
        const weight=max(0,.127-y)*smooth(.126,.069,y)
        curl.setXYZ(i,-.093*weight,.032*weight,.118*weight)
        flick.setXYZ(i,.018*weight,-.017*weight,.067*weight)
        tail.setXYZ(i,-.071*weight,.023*weight,.019*weight)
      }
    }
  }
  if(bake){
    // Preserve the topology ranges used by the live spring solvers, without
    // transferring creator-only control polygons, fibres and editor caches.
    g.userData.fitted={staticEdge,
      panels:a.panels.map(({profile,guide,...p})=>({...p,guide:[]})),
      strokes:a.strokes.filter(s=>s.opts.pony).map(({points,radius,...s})=>({...s,points:[],radius:new Float32Array()}))}
    return {preview:()=>{},settle:undefined,contact:undefined,tied:undefined}
  }
  const {settle,contact,tied}=motion(a,cut,staticEdge,settings)
  const brush=hero?fibres(a,cut,flower):undefined
  tied?.smoothSkin()
  function preview(shape:HairShape){
    if(base)p.array.set(base)
    a.preview(shape)
    fit()
    tied?.refit(shape)
    brush?.()
  }
  return {preview,settle,contact,tied}
}


// Individually modelled fibres hook into the moving primary sheets.
// Each sample stores a bilinear address on its sheet plus a height above
// it. Changing the haircut can then move the fibres with their roots.
type Silk={
  panel:Panel
  n:number
  rows:number
  from:number
  to:number
  side:number
  angle:number
  drift:number
  twist:number
  swell:number
  width:number
  depth:number
  lift:number
  taper:number
  value:number
  loose:boolean
  phase:number
}

function fibres(cut:Cut,style:number,flower:boolean){
  const body=cut.mesh.geometry,b=body.attributes.position
  const P=new T.Vector3(),N=new T.Vector3(),F=new T.Vector3()
  const list:Silk[]=[]
  let state=193617
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296
  let vertices=0,triangles=0
  const add=(s:Silk)=>{
    // Below this width, the filtered grain on the larger lock is more
    // stable than a second raised surface. Keep all free silhouette hairs.
    if(!s.loose&&(s.width<.53||s.panel.options.fine))return
    list.push(s)
    vertices+=2+(s.rows-1)*s.n
    triangles+=(s.rows-1)*s.n*2
  }
  const guides=cut.panels.filter(p=>!isNape(p.options))
  for(const {points,opts,fringe,rows,n,start,radius} of cut.strokes){
    if(opts.ribbon||opts.fine)continue
    const w=body.attributes.lockInfo.getW(start+1+n*(Math.floor(rows*.45)-1))
    if(w<5)continue
    const guide:Station[]=points.map(([x,y,z])=>[x,y,z,w])
    guides.push({family:fringe?'fringe':'part',start,n,rows,seed:0,options:{},guide,profile:opts.pin?undefined:radius})
  }
  for(const panel of guides){
    const {family,n,start,rows,options,guide}=panel
    if(family==='bow'||options.trim)continue
    const face=family==='fringe'||family==='cheek'
    const ends=family==='sprig'||family==='cheek'
    const tied=family==='part'
    if(tied&&(style===6||options.under||options.plait&&options.fine))continue
    const width=Math.max(...guide.map(q=>q[3]))
    const length=guide.reduce((r,q,i,t)=>i?r+Math.hypot(...q.slice(0,3).map((c,k)=>c-t[i-1][k])):0,0)
    const row=start+1+n*(Math.floor(rows*.45)-1)
    P.fromBufferAttribute(b,row)
    N.fromBufferAttribute(b,row+n/2)
    F.copy(P).add(N).multiplyScalar(.5)
    F.y-=.168
    F.z+=.016
    const outward=P.sub(N).dot(F)>0?0:TAU*.5
    const volume=options.plait?3:style>=13?(width<11?2:tied?3:5):width<8?2:width<14?5:width<28?7:10
    for(let i=0;i<volume;i++){
      const loose=i===0||i===3&&ends
      const curling=loose&&(ends||face||family==='twin'||family==='bob')
      const a=(i+.31+.44*rnd())/volume
      const across=loose?(rnd()<.5?-1:1)*(.57+.553*rnd()):2.66*a-1.33
      const from=loose?.091+.26*rnd():.061+.235*rnd()
      const to=loose&&curling?.961+.034*rnd():.63+.31*rnd()
      const flags=loose?.75+.49*rnd():.826+.43*rnd()
      const ply=loose?.163+.167*rnd():.28+.66*rnd()**2
      const weight=style>=13?(tied?.56:ends?.65:.55):tied?1:ends?.86:.68
      const cove=style===6&&family==='sprig'&&b.getY(start+1+n*(rows-1))<.191&&b.getZ(start+1+n*(rows-1))<-.04
      const sheltered=style>=14&&(family==='veil'||family==='sprig')
      const radius=cove&&loose?ply*1.66:sheltered&&loose?ply*1.16:ply*weight
      add({panel,n:loose?4:5,rows:clamp(Math.ceil(length*(to-from)*(loose?.154:.131)),18,79),
        from,to,side:outward,angle:across,drift:(rnd()-.5)*.39,twist:loose?.093+.129*rnd():.064+.09*rnd(),
        swell:.11+.25*rnd(),width:radius,depth:loose?.79:.31+.16*rnd(),
        lift:loose?(2.35+7.9*rnd())*(cove?.151:sheltered?.113:weight):(.25+radius*.251),
        taper:curling?sheltered?.79+.19*rnd():.03+.39*rnd():1,value:flags,loose,phase:rnd()*TAU})
    }
  }
  if(!list.length)return
  const g=new T.BufferGeometry()
  const coords=new Float32Array(vertices*3),tangent=new Float32Array(vertices*3)
  const normals=new Float32Array(vertices*3)
  const col=new Float32Array(vertices*3),uv=new Float32Array(vertices*2)
  const meta=new Float32Array(vertices*4),idx=new Uint32Array(triangles*3)
  const skinned=cut.mesh instanceof T.SkinnedMesh
  const skin=skinned?new Uint16Array(vertices*4):null
  const blend=skinned?new Float32Array(vertices*4):null
  const morph=body.morphAttributes.position!.map(()=>new Float32Array(vertices*3))
  const motion=body.morphAttributes.position!
  const sources=new Uint32Array(4),weights=new Float32Array(4)
  const surf=new T.Vector3(),normal=new T.Vector3(),side=new T.Vector3(),flow=new T.Vector3()
  const prev=new T.Vector3(),axis=new T.Vector3(),frame=new T.Quaternion()
  const path=Array.from({length:84},()=>new T.Vector3())
  const plane=Array.from({length:84},()=>new T.Vector3())
  const waves=Array.from({length:84},()=>motion.map(()=>new T.Vector3()))
  const pin=new Uint32Array(84),bone=new Float32Array(84)
  function sample(out:T.Vector3,field:T.BufferAttribute|T.InterleavedBufferAttribute){
    out.set(0,0,0)
    for(let k=0;k<4;k++)out.addScaledVector(surf.fromBufferAttribute(field,sources[k]),weights[k])
  }
  function build(first:boolean){
    let cursor=0,index=0,id=2100
    for(const s of list){
      const {panel,rows,n,from,to,angle,phase,twist,drift,loose,depth,width,value}=s
      const start=cursor
      id++
      if(first&&(panel.options.card||panel.family==='veil'))(g.userData.owners??={})[id]=panel.seed
      if(!first&&!panel.profile){cursor+=2+(rows-1)*n;continue}
      for(let j=0;j<=rows;j++){
        const t=j/rows
        const a=s.side+angle+drift*(t-.5)+twist*sin(phase+5.4*t)+.036*cos(10.5*t+phase)
        const around=panel.n*(1+a/TAU)
        const u=clamp(mix(from,to,t)*panel.rows,1,panel.rows-1.001)
        const col0=Math.floor(around),i=Math.floor(u)
        const base=panel.start+1+panel.n*(i-1)
        const x=around-col0,y=u-i
        sources[0]=base+col0%panel.n
        sources[1]=base+(col0+1)%panel.n
        sources[2]=sources[0]+panel.n
        sources[3]=sources[1]+panel.n
        weights[0]=(1-x)*(1-y)
        weights[1]=x*(1-y)
        weights[2]=(1-x)*y
        weights[3]=x*y
        pin[j]=sources[0]
        if(first&&skin){
          // Interpolate the shoulder joint coordinate at the attachment.
          // Nearest-row weights leave a visible stair-step when turning.
          const joints=body.attributes.skinIndex.array,blend=body.attributes.skinWeight.array
          let q=0
          for(let k=0;k<4;k++){
            const o=sources[k]*4
            q+=weights[k]*(joints[o]*blend[o]+joints[o+1]*blend[o+1])
          }
          bone[j]=clamp(q,0,8)
        }
        sample(path[j],b)
        sample(plane[j],body.attributes.normal)
        plane[j].normalize()
        const swell=sin(t*TAU*.5)
        const arc=swell*(1+s.swell*sin(t*7.1+phase))
        // The comb gathers loose fibres against their parent lock.
        // Apply the same pressure to wind lift throughout a slider drag.
        const reach=flower&&loose?smooth(.017,.076,Math.hypot(
          path[j].x+183*mm,path[j].y-397*mm,path[j].z-120*mm)):1
        const lift=(reach*s.lift*(arc+(1.-s.taper)*t*t)-.36*width*(1.-swell))*.001
        path[j].addScaledVector(plane[j],lift)
        if(first){
          const wave=loose?lift*(.127+.264*t):0
          for(let k=0;k<motion.length;k++)sample(waves[j][k],motion[k])
          waves[j][0].x+=wave
          waves[j][1].y+=wave*sin(phase-2.6*t)
          waves[j][2].z+=wave*cos(phase-2.6*t)
        }
      }
      // Relax the high-frequency variations of the sampled surface before
      // sweeping. The end points stay embedded in the parent strand.
      for(let r=0;r<(loose?11:1);r++){
        P.copy(path[0])
        for(let j=1;j<rows;j++){
          N.copy(path[j])
          path[j].multiplyScalar(.5).addScaledVector(P,.25).addScaledVector(path[j+1],.25)
          P.copy(N)
        }
      }
      for(let j=0;j<=rows;j++){
        const t=j/rows,m=j===0||j===rows?1:n
        flow.copy(path[min(rows,j+1)]).sub(path[max(0,j-1)]).normalize()
        axis.crossVectors(flow,plane[j]).normalize()
        if(j){
          side.applyQuaternion(frame.setFromUnitVectors(prev,flow))
          if(side.dot(axis)<0)axis.negate()
          side.lerp(axis,.39).normalize()
        }else side.copy(axis)
        normal.crossVectors(side,flow).normalize()
        prev.copy(flow)
        const size=.001*width*pow(max(0,sin(t*.5*TAU)),.69)
        const ring=cursor
        for(let i=0;i<m;i++,cursor++){
          const o=cursor*3,a=i*TAU/n
          const x=m===1?0:sin(a),z=m===1?0:cos(a)
          P.copy(path[j]).addScaledVector(side,x*size).addScaledVector(normal,z*depth*size)
          P.toArray(coords,o)
          if(m===1)P.copy(flow).multiplyScalar(j?1:-1)
          else P.copy(side).multiplyScalar(x*depth).addScaledVector(normal,z).normalize()
          // Fine surface hairs inherit the broad lock's normal. Otherwise
          // the side of each subpixel strand becomes a broken dark wire.
          if(!loose)P.lerp(plane[j],.724).normalize()
          P.toArray(normals,o)
          flow.toArray(tangent,o)
          if(!first)continue
          col[o]=col[o+1]=col[o+2]=value
          uv[2*cursor]=x
          uv[2*cursor+1]=z
          const h=cursor*4
          meta[h]=t
          meta[h+1]=id
          meta[h+2]=body.attributes.lockInfo.getZ(pin[j])
          meta[h+3]=width
          for(let k=0;k<motion.length;k++)waves[j][k].toArray(morph[k],o)
          if(skin&&blend){
            const k=min(7,Math.floor(bone[j]))
            skin[h]=k
            skin[h+1]=k+1
            blend[h]=1-(bone[j]-k)
            blend[h+1]=bone[j]-k
          }
        }
        if(!first||!j)continue
        for(let q=0;q<n;q++){
          const a=ring+q,b=ring+(q+1)%n
          if(j===1){
            idx[index++]=start;idx[index++]=b;idx[index++]=a
          }else if(j===rows){
            idx[index++]=ring;idx[index++]=a-n;idx[index++]=b-n
          }else{
            idx[index++]=a-n;idx[index++]=b-n;idx[index++]=b
            idx[index++]=a-n;idx[index++]=b;idx[index++]=a
          }
        }
      }
    }
    g.attributes.position.needsUpdate=true
    g.attributes.direction.needsUpdate=true
    g.attributes.normal.needsUpdate=true
  }
  g.setIndex(new T.BufferAttribute(idx,1))
  g.setAttribute('position',new T.BufferAttribute(coords,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3))
  g.setAttribute('direction',new T.BufferAttribute(tangent,3))
  g.setAttribute('color',new T.BufferAttribute(col,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('lockInfo',new T.BufferAttribute(meta,4))
  g.morphTargetsRelative=true
  g.morphAttributes.position=morph.map(a=>new T.BufferAttribute(a,3))
  if(skin&&blend){
    g.setAttribute('skinIndex',new T.BufferAttribute(skin,4))
    g.setAttribute('skinWeight',new T.BufferAttribute(blend,4))
  }
  g.boundingSphere=body.boundingSphere
  build(true)
  const child=skinned?new T.SkinnedMesh(g,cut.mesh.material):new T.Mesh(g,cut.mesh.material)
  if(child instanceof T.SkinnedMesh&&cut.mesh instanceof T.SkinnedMesh){
    child.bind(cut.mesh.skeleton,cut.mesh.bindMatrix)
    child.boundingSphere=cut.mesh.boundingSphere
  }
  child.name='Loose fibres · '+cut.mesh.name
  child.morphTargetInfluences=cut.mesh.morphTargetInfluences
  child.receiveShadow=true
  cut.mesh.add(child)
  return ()=>build(false)
}


// The knot has a side part over the wearer's left brow. These small
// crossing locks break up the transition from the raised part to the
// long fringe. The shorter side is wound behind the ear.
type DrawPanel=Parameters<HairDetail>[0]
function feather(draw:DrawPanel){
  const sweep:Point=[-.32,.284,.94]
  const lean:Point=[.51,.311,.89]
  draw('fringe',[[27,286,57,0],[18,312,83,13],[-11,322,87,19],
    [-46,312,103,18],[-82,277,113,16],[-118,237,78,12],[-133,211,37,6],[-131,191,9,0]],
    {normal:[-.53,.51,.572],turn:.31,depth:.26,bend:.217,wind:.163,light:1.032})
  draw('fringe',[[31,292,69,0],[25,313,99,8],[5,305,125,13],[-17,275,149,13],
    [-43,248,149,11],[-66,230,137,9],[-91,208,118,8],[-97,184,101,3],[-105,174,86,0]],
    {normal:sweep,turn:.27,depth:.274,bend:.155,wind:.231,light:1.062})
  draw('fringe',[[29,299,82,0],[14,314,113,3],[-5,302,132,5],[-22,280,151,6],
    [-44,255,158,5],[-73,237,143,4],[-96,221,118,2],[-118,197,82,0]],
    {normal:sweep,depth:.21,bend:.198,wind:.293,light:1.122,fine:true})
  draw('fringe',[[34,280,78,0],[43,303,94,10],[42,286,133,11],
    [34,258,151,8],[18,228,155,6],[-2,205,152,3],[-19,193,143,2],[-23,175,139,0]],
    {normal:[.19,.32,1],turn:-.238,depth:.25,bend:.165,wind:.336,light:1.015})
  draw('fringe',[[31,295,68,0],[50,316,77,13],[75,299,102,19],
    [93,271,109,21],[115,241,85,16],[126,219,59,12],[132,203,25,0]],
    {normal:lean,turn:-.427,depth:.271,bend:.192,wind:.171,light:.965})
  draw('fringe',[[43,282,75,0],[58,295,112,7],[69,271,130,9],
    [85,244,127,9],[111,218,98,7],[119,203,79,4],[119,191,69,0]],
    {normal:lean,turn:-.28,depth:.25,bend:.17,wind:.22,light:1.067})
  draw('fringe',[[32,298,61,0],[47,313,84,4],[64,305,112,6],
    [81,281,121,7],[106,253,104,5],[135,232,77,3],[140,208,48,0]],
    {normal:[.61,.14,.84],turn:-.24,depth:.244,wind:.21,light:1.095,fine:true})
  draw('cheek',[[-85,223,67,0],[-111,211,84,6],[-130,184,62,8],[-135,142,69,6],
    [-133,108,84,5],[-119,87,92,4],[-100,67,91,2],[-94,47,82,0]],
    {normal:[-.77,.08,.89],turn:.43,depth:.21,bend:.126,wind:.483,light:.994})
  draw('fringe',[[12,278,97,0],[11,301,127,5],[-12,278,153,6],
    [-43,256,161,6],[-69,243,149,4],[-92,241,133,3],[-114,229,115,1.7],[-124,216,104,0]],
    {normal:[-.24,.29,.87],turn:.29,depth:.256,bend:.164,wind:.347,light:1.086,grain:.94,fine:true})
  draw('fringe',[[31,289,77,0],[8,329,75,5],[-20,335,72,6],
    [-53,332,66,5],[-89,314,66,4],[-116,280,68,3],[-142,268,62,0]],
    {normal:[-.28,.91,.53],turn:.37,depth:.248,bend:.18,wind:.352,light:1.161,fine:true})
  draw('cheek',[[84,226,65,0],[116,211,75,4],[127,183,71,6],[128,148,72,5],
    [127,123,79,3],[132,107,86,2],[147,102,83,0]],
    {normal:[.83,.149,.71],turn:-.28,depth:.24,wind:.392,light:1.065,fine:true})
}

// Short lifted curls around a diagonal whorl. Each visible tip turns
// into a different plane, while the roots stay beneath the crown.
function crossing(draw:DrawPanel){
  draw('sprig',[[-48,269,34,0],[-59,314,47,21],[-46,341,9,27],[-24,346,-43,29],
    [-23,330,-87,27],[-9,299,-129,23],[18,276,-151,19],[42,264,-168,13],[65,245,-173,7],[63,217,-170,0]],
    {normal:[-.29,.86,-.37],turn:.61,depth:.49,bend:.224,wind:.285,grain:.57,light:1.048})
  draw('sprig',[[-28,276,58,0],[-36,319,44,17],[-6,348,31,26],[39,354,14,26],
    [77,345,-15,28],[92,325,-47,24],[101,305,-81,19],[114,283,-103,14],
    [128,268,-114,8],[148,269,-121,0]],
    {normal:[.29,.91,-.14],depth:.57,bend:.227,turn:.421,wind:.291,grain:.63,light:1.063})
  draw('sprig',[[-33,276,49,0],[-31,315,68,15],[4,347,73,22],[46,342,65,23],
    [85,331,43,26],[112,307,27,24],[132,289,-2,19],[151,277,-28,11],[173,282,-47,6],[182,295,-56,0]],
    {normal:[.31,.91,.13],depth:.51,bend:.185,turn:.64,wind:.324,grain:.61,light:1.064})
  draw('sprig',[[-57,262,39,0],[-18,311,81,13],[19,333,106,22],
    [64,327,97,24],[99,317,88,23],[120,294,78,19],[134,274,57,12],[150,261,32,6],[167,255,14,0]],
    {normal:[.54,.84,.54],turn:-.56,depth:.479,bend:.17,wind:.327,grain:.62,light:1.109})
  draw('sprig',[[-3,283,26,0],[-26,323,42,15],[-62,339,25,26],[-98,322,13,25],
    [-124,296,-19,24],[-138,276,-44,19],[-150,257,-72,13],[-168,251,-91,7],[-185,263,-102,0]],
    {normal:[-.62,.74,.38],turn:-.57,depth:.514,bend:.186,wind:.314,grain:.71,light:1.066})
  draw('sprig',[[-11,272,76,0],[-41,318,66,14],[-62,336,79,17],[-91,324,79,19],
    [-112,298,61,17],[-136,283,47,14],[-154,280,24,7],[-176,290,8,0]],
    {normal:[-.61,.61,.48],turn:.488,depth:.521,bend:.209,wind:.381,grain:.63,light:1.116})
  draw('sprig',[[-2,282,15,0],[-32,325,11,12],[-71,338,-23,19],[-95,315,-68,24],
    [-109,292,-92,23],[-132,282,-112,17],[-144,265,-127,12],[-138,241,-151,7],[-121,229,-166,0]],
    {normal:[-.71,.68,-.55],turn:.426,depth:.483,bend:.173,wind:.283,grain:.66,light:1.04})
  draw('sprig',[[22,288,45,0],[39,333,34,9],[37,357,-3,13],[19,366,-28,12],
    [-1,363,-46,9],[-19,363,-65,6],[-34,368,-82,3],[-43,380,-96,0]],
    {normal:[-.24,.813,.43],turn:.617,depth:.58,bend:.155,wind:.459,grain:.66,light:1.13})
  draw('sprig',[[-38,278,42,0],[-45,321,51,10],[-33,354,65,14],
    [-8,371,62,12],[22,373,51,11],[48,361,42,7],[71,357,33,4],[93,363,17,0]],
    {normal:[-.24,.87,.63],turn:.287,depth:.468,bend:.154,wind:.427,grain:.72,light:1.107})
  for(const s of [-1,1]){
    const m=s>0?9:-9
    draw('sprig',[[s*24,264,25,0],[s*84,299+m,1,12],[s*109,311+m,-43,17],
      [s*125,292+m,-87,19],[s*130,255+m,-123,19],[s*131,231+m,-153,13],
      [s*146,221+m,-169,8],[s*167,227+m,-176,0]],
      {normal:[s*.476,.51,-.81],turn:s*.44,depth:.484,bend:.17,wind:.319,grain:.661,light:1.018})
    draw('sprig',[[s*54,218,-52,0],[s*97,238,-104,13],[s*113,237,-136,20],
      [s*124,205,-155,23],[s*(117+2*s),169+m,-171,19],[s*(111+8*s),137+m,-169,15],
      [s*(106+12*s),119+m,-159,10],[s*(117+19*s),99+m,-172,6],[s*(135+17*s),96+m,-186,0]],
      {normal:[s*.75,.27,-.63],turn:s*.48,depth:.456,bend:.183,wind:.344,grain:.589,light:1.043})
    draw('sprig',[[s*6,251,-52,0],[s*33,301,-117,15],[s*52,269+m,-151,20],
      [s*67,236+m,-164,21],[s*77,195+m,-184,19],[s*(61-15*s),163+m,-193,17],
      [s*(55-15*s),134+m,-199,14],[s*(46-13*s),111+m,-192,9],[s*(41-14*s),91+m,-179,6],[s*(21-16*s),78+m,-176,0]],
      {normal:[s*.34,.52,-.85],turn:s*.54,depth:.451,bend:.237,wind:.326,grain:.66,light:1.068})
  }
  // Side flashes of light change from a broad roll over the ear
  // to a narrower lip as the turned surfaces catch the sky.
  for(const s of [-1,1]){
    const y=s>0?6:-3
    draw('sprig',[[s*63,238,41,0],[s*126,264,67,5],[s*148,263,42,7],
      [s*167,250+y,11,7],[s*169,237+y,-33,6],[s*163,229+y,-67,5],
      [s*169,237+y,-89,3],[s*171,260+y,-108,0]],
      {normal:[s,.59,-.11],turn:s*.32,depth:.43,bend:.128,wind:.489,grain:.704,fine:true,light:1.118})
    draw('sprig',[[s*82,202,23,0],[s*129,204,39,9],[s*150,195,15,11],
      [s*163,185+y,-31,9],[s*161,174+y,-63,7],[s*165,152+y,-96,5],
      [s*174,143+y,-127,3],[s*192,148+y,-133,0]],
      {normal:[s,.22,.095],turn:s*.574,depth:.423,bend:.155,wind:.415,grain:.571,fine:true,light:1.114})
    draw('sprig',[[s*77,193,-28,0],[s*127,170,-65,7],[s*133,149,-94,8],
      [s*143,123+y,-104,9],[s*133,99+y,-128,7],[s*124,89+y,-139,5],
      [s*118,77+y,-142,3],[s*106,62+y,-135,0]],
      {normal:[s*.833,.218,-.68],turn:s*.486,depth:.431,bend:.183,wind:.395,grain:.72,fine:true,light:1.07})
  }
  draw('sprig',[[11,292,43,0],[0,334,46,7],[-31,355,52,9],[-58,361,46,8],
    [-81,351,33,6],[-108,345,14,4],[-125,351,-7,0]],
    {normal:[-.37,.91,.394],turn:.321,depth:.44,bend:.161,wind:.467,grain:.66,fine:true,light:1.117})
  draw('sprig',[[37,253,-54,0],[77,307,-93,8],[89,292,-138,12],[98,257,-158,12],
    [84,223,-185,14],[66,202,-209,11],[56,174,-217,9],
    [47,152,-220,5],[27,139,-224,0]],
    {normal:[.43,.416,-.893],depth:.427,bend:.135,turn:.76,wind:.423,grain:.725,light:1.163})
  draw('sprig',[[-29,284,-51,0],[-57,318,-89,14],[-69,292,-133,18],[-61,270,-166,21],
    [-39,248,-183,22],[-13,224,-201,21],[1,198,-212,18],[1,168,-212,15],
    [-16,144,-207,11],[-23,122,-199,6],[-24,104,-186,3],[-34,93,-179,0]],
    {normal:[-.31,.358,-.91],turn:-.567,depth:.438,bend:.136,wind:.361,grain:.627,light:1.093})
  // A feathered taper behind the ear obscures the join of the cap
  // and the short hair at the nape without closing off the ear.
  for(const s of [-1,1]){
    draw('part',[[s*61,171,-28,0],[s*96,147,-51,15],[s*111,127,-64,17],
      [s*108,112,-66,15],[s*97,98,-67,13],[s*84,89,-65,7],[s*79,78,-60,0]],
      {normal:[s,.072,-.43],turn:s*.33,depth:.477,bend:.135,wind:.073,light:.9})
    draw('part',[[s*56,147,-31,0],[s*89,129,-61,12],[s*99,114,-73,17],
      [s*93,98,-75,15],[s*81,87,-82,14],[s*73,76,-88,7],[s*66,68,-84,0]],
      {normal:[s,.111,-.61],turn:-s*.27,depth:.591,bend:.159,wind:.084,light:.87})
  }
}

function forelock(draw:DrawPanel){
  draw('fringe',[[-36,275,82,0],[-30,312,114,8],[-5,308,146,12],
    [12,281,163,10],[21,255,167,9],[36,233,162,7],
    [52,223,156,4],[75,223,148,0]],
    {normal:[.16,.31,.93],turn:-.423,depth:.437,bend:.162,wind:.429,grain:.819,light:1.12})
  draw('fringe',[[-49,267,54,0],[-55,290,111,7],[-51,269,143,6],
    [-35,245,154,6],[-19,229,152,4],[-14,210,147,2],[-21,192,141,0]],
    {normal:[-.35,.26,.91],depth:.37,bend:.198,wind:.342,grain:.64,fine:true,light:1.087})
  draw('fringe',[[-26,275,72,0],[-53,301,111,5],[-76,294,126,8],
    [-97,273,126,8],[-109,244,112,6],[-119,219,101,4],[-133,208,96,0]],
    {normal:[-.73,.38,.72],depth:.437,bend:.171,turn:.427,wind:.327,grain:.74,fine:true,light:1.108})
  draw('fringe',[[11,269,63,0],[25,315,91,8],[52,322,118,9],
    [75,312,132,10],[87,284,137,8],[101,265,132,6],[128,262,129,3],[143,278,114,0]],
    {normal:[.39,.531,.81],depth:.397,bend:.223,turn:-.433,wind:.354,grain:.637,fine:true,light:1.122})
  // Escapes around the upper whorl and the shadow of the fringe.
  draw('fringe',[[-52,288,56,0],[-79,308,77,9],[-96,296,106,10],
    [-113,278,99,8],[-124,251,92,6],[-145,236,87,4],[-160,240,84,0]],
    {normal:[-.26,.29,.97],depth:.41,bend:.213,turn:.53,wind:.34,grain:.68,fine:true,light:1.072})
  draw('fringe',[[-51,281,61,0],[-42,313,117,9],[-24,313,140,8],
    [8,307,150,8],[20,279,166,7],[28,257,166,5],[42,235,157,3],[66,229,151,0]],
    {normal:[.21,.34,.93],depth:.416,bend:.169,turn:.34,wind:.361,grain:.74,fine:true,light:1.142})
  draw('fringe',[[-11,279,58,0],[8,331,76,5],[39,348,89,8],
    [67,341,86,7],[98,323,62,6],[120,315,33,4],[149,315,29,2],[157,323,38,0]],
    {normal:[.28,.87,.38],depth:.47,bend:.153,turn:.29,wind:.476,grain:.66,fine:true,light:1.106})
  draw('fringe',[[-25,273,31,0],[-41,320,49,8],[-59,348,32,7],
    [-49,361,18,7],[-21,371,13,5],[11,366,5,3],[41,363,-21,0]],
    {normal:[-.2,.46,.87],depth:.493,bend:.12,turn:.516,wind:.531,grain:.748,fine:true,light:1.15})
  draw('fringe',[[29,271,49,0],[55,313,96,6],[87,292,120,9],[92,253,127,8],
    [103,227,118,6],[123,211,103,4],[139,209,82,0]],
    {normal:[.62,.38,.72],turn:-.48,depth:.435,bend:.128,wind:.436,grain:.71,fine:true,light:1.11})
}

// A lock running diagonally into the tie sits over the tighter knots
// beneath. A pair of shorter escapes loops back towards the nape.
function cedar(draw:DrawPanel){
  draw('part',[[21,288,32,0],[47,318,15,8],[93,301,-28,11],
    [114,262,-78,14],[101,206,-136,13],[73,162,-181,13],
    [28,122,-184,11],[-19,107,-172,8],[-72,114,-164,0]],
    {normal:[.56,.41,-.74],turn:.23,depth:.251,bend:.127,wind:.058,light:1.081})
  draw('part',[[45,248,-38,0],[76,250,-110,6],[95,216,-146,6],
    [84,175,-176,5],[54,147,-178,5],[2,124,-180,4],[-45,103,-177,0]],
    {normal:[.74,.431,-.89],turn:.31,depth:.22,bend:.173,wind:.151,fine:true,light:1.14})
  draw('part',[[32,298,12,0],[39,325,-17,7],[22,304,-81,12],
    [3,276,-122,13],[-16,234,-164,11],[-17,189,-193,10],
    [-37,147,-193,8],[-69,116,-169,0]],
    {normal:[.08,.58,-1],turn:-.233,depth:.295,bend:.25,wind:.081,light:1.093})
  draw('sprig',[[-46,150,-93,0],[-77,161,-137,7],[-107,159,-160,11],
    [-139,148,-168,11],[-153,117,-167,9],[-163,90,-157,7],
    [-174,74,-143,4],[-183,69,-136,1.9],[-191,73,-131,0]],
    {normal:[-.53,.21,-1],turn:-.61,wind:.376,grain:.52,depth:.26,bend:.21,light:1.066})
  draw('part',[[-91,89,-139,0],[-79,107,-194,10],[-91,123,-220,14],
    [-123,119,-218,12],[-149,97,-205,9],[-147,69,-185,7],[-127,51,-168,0]],
    {normal:[-.49,.13,-1],turn:.482,wind:.061,depth:.289,bend:.156,light:1.037})
  draw('part',[[-89,114,-134,0],[-65,94,-182,7],[-64,74,-201,10],
    [-84,51,-197,11],[-123,41,-188,10],[-147,59,-149,7],[-145,99,-115,0]],
    {normal:[.01,-.47,-1],turn:-.531,depth:.245,bend:.163,wind:.113,light:1.072})
  draw('sprig',[[-91,99,-119,0],[-91,71,-183,4],[-75,58,-192,6],
    [-56,45,-182,6],[-38,39,-172,4],[-20,42,-154,2],[-12,48,-151,0]],
    {normal:[.09,-.21,-1],turn:.663,depth:.244,bend:.123,wind:.362,grain:.47,light:.937,fine:true})
  draw('sprig',[[91,209,-13,0],[128,188,-42,5],[150,153,-65,6],
    [151,117,-73,6],[141,84,-82,5],[147,60,-74,3],[172,48,-67,1.9],[183,53,-64,0]],
    {normal:[.89,-.07,.421],turn:-.143,depth:.239,wind:.531,light:1.116,fine:true})
}

function braid(draw:DrawPanel){
  draw('part',[[35,268,31,0],[31,317,46,16],[14,330,43,19],
    [-25,334,26,16],[-60,318,6,16],[-99,289,-17,13],[-127,237,-42,5],[-131,192,-74,0]],
    {normal:[-.26,.91,.25],depth:.28,turn:.67,wind:.06,light:.956})
  draw('part',[[30,293,60,0],[24,329,55,7],[-1,335,54,7],
    [-41,333,53,7],[-83,315,27,5],[-117,276,8,3],[-133,232,-7,0]],
    {normal:[-.211,.918,.41],depth:.24,turn:.71,wind:.113,fine:true,light:1.099})
  for(const s of [-1,1]){
    draw('part',[[s*75,213,24,0],[s*111,202,53,11],[s*124,181,23,14],
      [s*128,171,-21,14],[s*128,134,-62,16],[s*103,89,-97,18],
      [s*69,76,-121,19],[s*29,62,-116,17],[s*4,79,-105,0]],
      {normal:[s,.143,.29],turn:-s*.73,depth:.43,bend:.17,wind:.034,light:.82})
    draw('sprig',[[s*94,173,-26,0],[s*124,150,-57,7],[s*132,113,-67,6],
      [s*122,78,-83,6],[s*99,49,-91,6],[s*64,36,-95,4],[s*41,49,-96,0]],
      {normal:[s,.09,-.34],turn:s*.18,depth:.33,wind:.23,light:.956})
    draw('part',[[s*65,234,58,0],[s*109,205,69,4],[s*124,183,45,5],
      [s*127,162,15,4],[s*135,147,-21,3],[s*139,120,-50,0]],
      {normal:[s,.05,.3],turn:s*.11,depth:.29,wind:.111,fine:true,light:.965})
  }
  draw('part',[[12,297,41,0],[47,318,19,12],[99,294,-13,15],
    [131,244,-28,15],[146,193,-61,12],[136,150,-112,13],
    [98,120,-151,11],[57,103,-174,8],[17,93,-172,0]],
    {normal:[.7,.371,-.579],turn:.9,depth:.376,bend:.17,wind:.031,light:1.092})
  draw('part',[[21,276,7,0],[25,327,-7,9],[34,317,-60,15],
    [62,277,-108,17],[76,235,-143,18],[64,184,-173,14],[27,142,-182,13],
    [-23,113,-173,12],[-74,98,-158,0]],
    {normal:[.14,.7,-.917],turn:.513,depth:.296,bend:.197,wind:.043,light:1.036})
}

function shellPin(draw:DrawPanel){
  const normal:Point=[-.69,.06,.79]
  // A drop carved through the shell. The recessed, blue-green centre is
  // visible from both profile and front through the loop of the knot.
  for(const [w,h,d,k,trim] of [[12,14,0,.56,0x623029],[10,11,2,.57,0xd48a45],
    [7.3,8.6,4.6,.72,0x438385],[5.2,5,6.4,.81,0x8dcfc4]]){
    const jewel:Station[]=[]
    for(let j=0;j<=6;j++){
      const a=TAU*.5*j/6
      jewel.push([-156-.69*d+1.83*cos(a),132+h*cos(a),-105+.79*d,j===6?0:w*sin(a)])
    }
    draw('bow',jewel,{normal,depth:k,bend:.03,wind:0,trim})
  }
  // Plaited, indigo tassel bound by two strands of brass thread.
  for(let i=0;i<4;i++){
    const phase=TAU*i/4
    const cord:Station[]=[]
    const hem=[[-151,134,-111],[-161,123,-100],[-171,114,-99],[-172,99,-91],
      [-167,81,-84],[-164,68,-81],[-169,58,-80],[-175,49,-81],[-178,41,-81]]
    for(let j=0;j<hem.length;j++){
      const [x,y,z]=hem[j],a=j*1.87+phase
      cord.push([x+2.1*cos(a),y,z+1.83*sin(a),!j||j===hem.length-1?0:1.57])
    }
    draw('bow',cord,{normal,depth:.82,bend:.04,wind:.32,trim:i===0?0xc59452:i===3?0x446984:0x2d3759})
  }
  for(let i=-2;i<=2;i++){
    draw('bow',[[-169,62,-82,0],[-173+i,52,-82,3],
      [-176+2*i,42,-80,3],[-177+2*i,33+i*1.7,-75,2.6],[-173+3*i,26+2.6*i,-69,0]],
      {normal,depth:.57,bend:.067,wind:.33,trim:i===0?0xb88041:i>0?0x344665:0x426690})
  }
}


// Small locks enter above the temporal ridge and end behind the clip.
// The clip can move independently without leaving a bare stripe.
function bronzeTemple(draw:DrawPanel){
  draw('cheek',[[-76,256,39,0],[-105,226,70,8],[-114,201,63,14],
    [-117,181,49,12],[-114,153,53,9],[-106,137,67,5],[-99,124,72,0]],
    {normal:[-.82,.16,.57],turn:.24,depth:.278,wind:.128,grain:.51,light:1.113})
  draw('cheek',[[-86,222,37,0],[-109,207,58,6],[-118,184,46,8],
    [-122,154,58,4],[-112,128,73,3],[-105,112,79,0]],
    {normal:[-.76,.173,.69],turn:.582,depth:.239,wind:.195,grain:.43,fine:true})
  for(const s of [-1,1]){
    draw('fringe',[[-14+21*s,271,62,0],[-11+48*s,306,87,9],[-11+61*s,281,117,11],
      [-5+82*s,244,123,10],[85*s,219-s*7,117,8],[79*s,204-s*9,116,5],
      [77*s,201-s*8,113,0]],
      {normal:[s*.452,.16,.89],turn:s*.24,depth:.218,wind:.183,light:1.054})
  }
  draw('fringe',[[-19,278,53,0],[-21,313,77,7],[-23,291,121,9],[-12,247,145,9],
    [2,226,148,8],[8,211,143,6],[17,197,134,0]],{normal:[0,.19,1],depth:.241,wind:.197,light:1.129})
}

function blueTemple(draw:DrawPanel){
  for(const s of [-1,1]){
    draw('part',[[s*18,270,35,0],[s*31,311,67,15],[s*64,291,75,22],
      [s*89,263,83,21],[s*114,232,43,20],[s*135,215,14,16],[s*132,201,-19,0]],
      {normal:[s*.72,.38,.57],turn:-s*.23,depth:.416,bend:.126,wind:.053,light:.936})
  }
}

// Highlights sweep over the crown in shallow arcs before the
// side panels turn underneath. The centre is a thin folded seam.
function current(draw:DrawPanel){
  draw('part',[[2,266,77,0],[1,282,91,16],[-1,318,71,21],[-3,333,41,22],
    [0,339,0,23],[4,334,-45,19],[9,317,-84,11],[8,289,-116,0]],
    {normal:[.001,.799,.52],turn:.071,depth:.417,bend:.153,light:.831,wind:.041})
  for(const s of [-1,1]){
    const r=s<0?0:1
    draw('part',[[1,262,43,0],[s,298,66,14],[s*11,328,56,18],
      [s*32,344,39,23],[s*67,337,21,26],[s*101,322,-3,24],
      [s*125,289,-37,21],[s*134,251,-73,15],[s*124,199,-111,8],[s*111,161,-124,0]],
      {normal:[s*.66,.851,.44],turn:s*.28,depth:.439,bend:.235,light:1.045,wind:.078})
    draw('part',[[s*3,256,67,0],[s*7,304,81,10],[s*21,323,83,18],
      [s*50,334,79,22],[s*91,308,66,22],[s*115,276,33,16],
      [s*131,243,3,13],[s*138,212,-28,9],[s*124,178,-56,0]],
      {normal:[s*.526,.726,.578],turn:s*.311,depth:.421,bend:.213,wind:.103,light:1.083})
    draw('part',[[s*3,273,43,0],[s*9,330,12,17],[s*31,343,-21,24],
      [s*78,327,-45,26],[s*109,307,-72,27],[s*122,272,-99,19],
      [s*134,237,-123,12],[s*125,199,-143,9],[s*119,159,-153,0]],
      {normal:[s*.551,.88,-.25],turn:s*.344,depth:.481,bend:.171,wind:.06,light:.982})
    draw('veil',[[s*53,275,41,0],[s*106,287,39,9],[s*137,253,-13,14],
      [s*146,221,-59,16],[s*148,172,-93,14],[s*144,116,-111,12],
      [s*132,71,-121,13],[s*(127+3*r),28,-129,12],[s*(139-15*r),-21,-139,12],
      [s*(136+4*r),-54,-143,11],[s*(124+9*r),-89,-147,8],[s*(116+7*r),-126,-133,7],
      [s*(117-17*r),-156-19*r,-121,4],[s*(107-19*r),-168-34*r,-126,0]],
      {normal:[s*.92,.154,-.43],turn:s*.598,depth:.341,bend:.18,wind:.337,grain:.639,light:1.138})
    draw('veil',[[s*68,248,46,0],[s*126,239,36,6],[s*141,207,-4,8],
      [s*145,178,-48,8],[s*144,131,-81,7],[s*135,93,-90,6],
      [s*129,56,-105,7],[s*132,28,-117,5],[s*(139-9*r),-2,-132,4],
      [s*(144-2*r),-31,-134,3],[s*(141+8*r),-64,-127,1.8],[s*(130+8*r),-81,-118,0]],
      {normal:[s,.16,-.2],turn:s*.688,depth:.367,bend:.178,wind:.367,grain:.731,fine:true,light:1.1})
  }
  draw('veil',[[-14,267,-11,0],[-28,327,-48,7],[-69,318,-104,15],[-83,264,-157,17],
    [-84,202,-174,17],[-71,143,-183,18],[-57,77,-163,16],[-48,16,-159,15],
    [-56,-38,-173,14],[-61,-87,-174,15],[-55,-128,-172,14],
    [-37,-169,-167,13],[-31,-215,-159,10],[-42,-247,-148,7],[-58,-262,-137,3],[-72,-261,-132,0]],
    {normal:[-.46,.271,-.91],turn:-.34,depth:.366,bend:.157,wind:.269,grain:.703,light:1.106})
  draw('veil',[[32,252,-47,0],[46,319,-95,16],[56,278,-149,19],[69,219,-176,20],
    [84,169,-174,18],[88,112,-164,19],[79,53,-157,19],[78,-6,-153,18],
    [85,-62,-174,16],[81,-104,-169,16],[57,-148,-167,15],
    [56,-195,-161,13],[58,-221,-158,10],[69,-244,-147,6],[87,-249,-130,3],[97,-247,-123,0]],
    {normal:[.357,.171,-.912],turn:.473,depth:.36,bend:.173,wind:.272,grain:.671,light:1.095})
  draw('veil',[[47,234,-99,0],[28,277,-146,6],[2,246,-179,10],[-14,182,-196,13],
    [-8,116,-186,13],[8,57,-171,12],[18,-4,-165,12],[12,-59,-177,11],
    [-1,-113,-172,12],[-8,-158,-168,12],[3,-205,-173,10],
    [19,-239,-165,10],[22,-259,-150,7],[13,-273,-123,3],[-4,-269,-112,0]],
    {normal:[.12,.17,-.999],turn:.331,depth:.361,bend:.19,wind:.313,grain:.761,light:1.096})
}


function crest(draw:DrawPanel){
  for(const s of [-1,1]){
    const r=s>0?1:0
    // A widening fan rolls off one narrow part. Keeping the roots
    // nearly parallel to the scalp avoids a stair-step along the seam.
    draw('part',[[s*-16,263,97,0],[s*-6,267,109,21],[s*2,268,114,24],
      [s*14,281-r*2,127,34],[s*35,287-r*3,134,36],[s*59,276-r*3,134,34],
      [s*83,259-r*3,123,34],[s*109,239-r*2,97,28],[s*123,225,66,22],
      [s*123,211,27,13],[s*121,190,2,0]],
      {normal:[s*.104,.46,.961],turn:-s*.45,depth:.326,bend:.111,light:.976,wind:.046})
    draw('part',[[s*-11,288,63,0],[s*-4,294,83,13],[s*3,298,89,24],
      [s*15,315,101,27],[s*42,320,106,28],[s*69,305,101,26],[s*94,284,83,24],
      [s*113,261,57,22],[s*127,238,23,18],[s*125,212,-11,11],[s*118,197,-42,0]],
      {normal:[s*.12,.758,.663],turn:-s*.23,depth:.403,bend:.126,light:1.042,wind:.063})
    draw('fringe',[[s*4,258,74,0],[s*7,308,81,7],[s*32,319,94,10],
      [s*64,308,115,11],[s*91,277,115,10],[s*117,253,94,9],
      [s*136,231,61,6],[s*145,219,23,4],[s*144,214,-3,0]],
      {normal:[s*.581,.591,.598],turn:-s*.226,depth:.342,bend:.144,
        wind:.315,grain:.53,light:1.127,fine:true})
    draw('fringe',[[s*27,251,68,0],[s*77,255,113,5],[s*105,239,104,8],
      [s*122,219,91,6],[s*129,204,69,4],[s*133,189,56,2],[s*131,173,52,0]],
      {normal:[s*.722,.34,.78],turn:-s*.34,depth:.316,bend:.181,wind:.325,grain:.554,fine:true,light:1.089})
    draw('cheek',[[s*89,212,41,0],[s*115,207,73,4],[s*128,177,79,5],
      [s*122,143,83,3],[s*119,116,81,2],[s*124,97,78,1.4],[s*(138-15*r),84-r*15,76,0]],
      {normal:[s*.887,.14,.72],turn:-s*.414,depth:.299,bend:.136,wind:.403,grain:.685,fine:true,light:1.095})
  }
  draw('fringe',[[-7,251,104,0],[2,255,112,11],[14,268,138,19],
    [31,270,150,25],[53,254,156,21],[68,239,147,13],[85,220,131,9],
    [102,214,116,6],[119,209,96,0]],
    {normal:[.152,.378,.967],turn:-.591,depth:.388,bend:.156,wind:.266,light:1.023,grain:.631})
  draw('fringe',[[8,253,91,0],[1,258,113,9],[-10,273,142,16],[-30,282,154,22],
    [-52,273,157,19],[-68,252,149,17],[-90,235,133,12],[-111,228,112,7],[-132,230,91,0]],
    {normal:[-.174,.429,.941],turn:.417,depth:.371,bend:.151,wind:.217,light:1.073,grain:.583})
  draw('fringe',[[1,256,92,0],[-4,266,133,4],[-17,274,153,5],[-36,271,168,5],
    [-51,248,167,4],[-50,229,160,2.6],[-40,211,156,1.7],[-21,194,146,0]],
    {normal:[-.42,.412,.831],turn:.478,depth:.323,bend:.117,wind:.352,light:1.156,grain:.718,fine:true})
  // A pair of softer breaks keeps the highlights from meeting
  // at the top of the part when the character turns in profile.
  draw('fringe',[[-9,266,89,0],[1,278,124,5],[20,301,138,9],[51,299,148,11],
    [82,272,136,8],[101,249,122,6],[118,236,108,3],[131,234,91,0]],
    {normal:[.277,.589,.859],turn:-.464,depth:.352,bend:.157,wind:.248,light:1.077,grain:.682,fine:true})
  draw('fringe',[[6,267,97,0],[-3,274,119,6],[-20,295,143,10],[-48,289,159,11],
    [-72,253,155,8],[-94,234,134,6],[-112,227,117,3],[-126,229,94,0]],
    {normal:[-.33,.54,.852],turn:.423,depth:.311,bend:.153,wind:.31,light:1.063,grain:.696,fine:true})
  draw('part',[[-8,256,73,0],[3,294,89,3],[18,325,93,3],[45,342,87,3],
    [84,331,68,2],[112,300,54,1.4],[128,277,44,0]],
    {normal:[.31,.823,.536],turn:.271,depth:.463,bend:.147,wind:.334,light:1.165,fine:true})
  draw('part',[[15,267,61,0],[2,309,68,2],[-9,333,73,3],[-33,347,81,3],
    [-72,331,76,2],[-107,304,47,1.8],[-133,277,18,1],[-135,244,-29,0]],
    {normal:[-.32,.821,.53],turn:-.372,depth:.441,bend:.112,wind:.227,light:1.173,fine:true})
}
const common=`
centroid varying vec3 head,pixel,skinNormal;
centroid varying float baseX,baseY;
centroid varying vec4 pathId;
centroid varying vec2 weave;
`
const fur=`
uniform float study,phase,cove,lacquer,ebb,reed;
uniform vec3 keyDir,dye;

float fibre(float x){
  x=fract(x*.1031);
  x*=x+33.33;
  return fract(x*(x+x))-.5;
}
float grain(float x,float span){
  float i=floor(x),b=fract(x);
  return mix(fibre(i),fibre(i+1.),b*b*(3.-2.*b))*(1.-smoothstep(.32,1.29,span));
}
vec3 comb(vec3 n,vec3 v,vec3 tint,float visibility){
  vec3 l=normalize(keyDir),h=normalize(l+v+vec3(.0001,0.,0.));
  if(dot(n,v)<0.)n=-n;
  vec3 skull=normalize(head);
  float x=pathId.x,u=pathId.z,seed=floor(pathId.w+.5);
  float k=smoothstep(-.54,.88,dot(l,mix(n,skull,.41)));
  float glance=1.-abs(dot(n,v)),edge=1.-max(0.,dot(skull,v));
  float key=(.11+.89*k)*(.33+.67*visibility);
  float ambient=clamp(weave.x,.0,1.);
  float warmth=smoothstep(-.28,.47,dot(skull,normalize(l-.73*v)));
  float tip=smoothstep(.76,.99,u);
  float halo=smoothstep(.18,.993,edge)*(.41+.59*glance);
  float contour=halo*(.17+.83*warmth);
  float chroma=dot(dye,vec3(.41,.45,.14));
  float brown=smoothstep(.011,.088,chroma);
  float auburn=smoothstep(.001,.042,dye.r-dye.b);
  float fair=smoothstep(.16,.58,chroma);
  vec3 pigment;
  if(seed<-.5){
    float cloth=grain(98.*x,fwidth(x)*98.);
    float warp=grain(457.*u,fwidth(u)*457.);
    float rib=1.-smoothstep(.013,.048+fwidth(x),abs(abs(x)-.81));
    float glint=pow(max(0.,dot(h,n)),27.);
    vec3 gleam=mix(vec3(.054,.069,.117),vec3(.231,.19,.153),tint.r);
    pigment=tint*mix(vec3(.37,.364,.51),vec3(1.04,.97,.918),key);
    pigment*=1.+.22*cloth+.16*warp;
    pigment+=gleam*(.19*rib+glint*.92+contour*.77)*(.38+.62*key);
    pigment*=.58+.42*ambient;
    if(tint.r>.32){
      float channel=sin(11.2*x+.92*cos(5.43*u));
      float flute=(1.-smoothstep(.09,.31,abs(channel)))*(1.-smoothstep(.031,.141,fwidth(x)));
      pigment*=1.-.184*flute;
      pigment+=vec3(.237,.164,.102)*glint*(.62+.38*channel);
    }else if(tint.g>.137&&tint.g>tint.r*1.5){
      pigment+=vec3(.29,.46,.443)*pow(max(0.,dot(h,n)),59.);
      pigment+=vec3(.014,.057,.062)*glance;
    }
  }else{
    // One shadow family across the crown. The lit plane follows each
    // lock's turn. Keep colour changes broad enough to survive a distant
    // island camera and filter the transition by its screen footprint.
    float solid=1.-smoothstep(2000.,2050.,seed);
    float crown=smoothstep(.113,.272,baseY);
    float outside=smoothstep(-.24,.53,dot(skull,n));
    float root=1.-smoothstep(.03,.31,u);
    float slip=fibre(seed+5.);
    float arc=x+.076*sin(5.83*u+seed*.764)+.034*sin(6.*x+3.*u+seed);
    float span=fwidth(arc);
    float swash=grain(3.2*arc+seed*3.79,span*3.2);
    float stroke=grain(9.4*arc+.58*swash+seed*4.1,span*9.4);
    float threadInk=grain(26.*arc+stroke+seed,span*26.);
    float fade=1.-smoothstep(.16,.75,span);
    float envelope=mix(dot(n,l),dot(skull,l),.16+.29*crown);
    // Differentiate the raw fields before adding filtered brushwork.
    float plane=envelope+.095*slip-.105*root-.24*(1.-ambient);
    float softness=.085+min(.28,.82*fwidth(plane));
    plane+=.059*swash;
    float light=smoothstep(.19-softness,.19+softness,plane);
    light*=smoothstep(.15,.89,visibility)*(.34+.66*outside);
    float wash=.16+.84*smoothstep(-.84,.86,envelope);
    float value=.78*light+.22*wash*visibility;
    vec3 low=dye*vec3(.353,.331,.413)+vec3(.008,.006,.009)*(1.-fair);
    vec3 high=dye*vec3(.996,.88,.79)+vec3(.024,.017,.015)*(1.-fair);
    pigment=mix(low,high,value);
    pigment*=mix(vec3(1.),vec3(1.11,1.01,.855),cove*(1.-fair));
    pigment*=1.+.11*reed*auburn*(1.-crown);
    float local=mix(.30,.67,ebb*solid*step(1000.5,seed));
    pigment*=mix(vec3(1.),clamp(tint,vec3(.35),vec3(1.65)),mix(1.,local,solid));
    pigment*=mix(.59,1.,ambient)*(1.-.135*root)*(.933+.067*outside);

    // A broken, painted crescent is attached to the rest-space guides.
    // Only the strength follows the light. No eye-dependent specular band
    // can sweep across the bangs as the camera pans.
    float sweep=baseY-.266+.026*smoothstep(.017,.13,abs(baseX));
    sweep+=.012*sin(26.*baseX)+.015*slip;
    float broad=.004+min(.018,fwidth(sweep));
    sweep+=.008*swash+.004*stroke;
    float reach=.012+.003*arc+.006*swash;
    float crest=1.-smoothstep(reach-broad,reach+broad,abs(sweep));
    float mark=smoothstep(-.34,.31,swash+.37*stroke+.16*slip);
    float glimmer=crest*(.25+.75*mark)*(.28+.72*value)*outside*fade;
    vec3 ochre=mix(vec3(.045,.036,.032),vec3(.115,.058,.031),brown);
    pigment+=ochre*glimmer*(.6+.4*ambient)*(1.-.39*lacquer);
    float valley=smoothstep(.73,.99,abs(x));
    float part=arc-.41-.129*sin(4.8*u+seed*.816);
    float etch=1.-smoothstep(.016,.052+span,abs(part));
    pigment*=1.+(.104*swash+.056*stroke+.047*threadInk)*outside;
    pigment*=1.-.26*valley*fade-.152*etch*(1.-smoothstep(.034,.19,span))*solid;

    // Carry a narrow return of skylight down the swept sides and plait.
    // On pale hair the reflected colour comes from the surrounding dye.
    float lift=smoothstep(-.36,.79,n.y+.17*swash);
    float returnStroke=1.-smoothstep(.05,.38,abs(arc+.34-.1*sin(5.*u+seed)));
    float profile=(.29+.71*outside)*(.34+.66*ambient)*(1.-value);
    float crossing=(1.-crown)*reed*auburn;
    vec3 woven=mix(vec3(.009,.008,.01)+.08*dye,vec3(.066,.024,.014),crossing);
    pigment+=woven*profile*lift*(.48+.52*fade*returnStroke)*solid;

    // Silhouette bounce is reserved for backlit tips and braid edges.
    float back=smoothstep(.24,.92,dot(skull,normalize(l-.62*v)));
    vec3 rim=mix(vec3(.019,.022,.041),vec3(.148,.069,.025),warmth);
    float turn=smoothstep(.46,.95,edge)*(.44+.56*glance);
    pigment+=rim*turn*(.22+.78*back)*(.78+.22*tip)*(.39+.61*visibility);
  }
  float sunset=smoothstep(.061,.47,phase),night=smoothstep(.53,.98,phase);
  pigment*=mix(vec3(1.),mix(vec3(.751,.48,.667),vec3(1.14,.764,.58),key),sunset);
  return mix(pigment,pigment*mix(vec3(.209,.291,.55),vec3(.39,.57,.851),key)+vec3(.003,.007,.02),night);
}
`
function hairMaterial(dye:T.Color,study:{value:number},cut:number){
  const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide})
  m.name='Estuary · woven hair'
  m.customProgramCacheKey=()=> 'estuary-woven-hair-2'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{study,reed:{value:+(cut===5)},cove:{value:+(cut===6)},lacquer:{value:+(cut>=13)},ebb:{value:+(cut>=14)},dye:{value:dye},keyDir:{value:lightDirection},phase:skyPhase})
    s.vertexShader=common+'attribute vec4 lockInfo;\n'+s.vertexShader
      .replace('#include <project_vertex>',`
        skinNormal=transformNormalByInverseViewMatrix(transformedNormal,viewMatrix);
        head=mat3(modelMatrix)*((transformed-vec3(0.,.188,-.011))*vec3(1.15,.88,1.));
        baseX=position.x; baseY=position.y;
        pathId=vec4(uv,lockInfo.xy);
        weave=lockInfo.zw;
        pixel=(modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`)
    s.fragmentShader=common+fur+s.fragmentShader
      .replace('#include <shadowmap_pars_fragment>',penumbra)
      .replace(/#include <lights_phong_fragment>[\s\S]*?#include <envmap_fragment>/,`
        vec3 n=normalize(skinNormal)*(gl_FrontFacing?1.:-1.);
        vec3 v=isOrthographic?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z):normalize(cameraPosition-pixel);
        float visibility=islandShadow();
        vec3 l=normalize(keyDir);
        float sheen=max(0.,dot(n,normalize(l+v)));
        vec3 clay=vec3(.62,.595,.561)*(.523+.413*dot(n,l)+.131*n.y+.13*pow(sheen,12.))*(.52+.48*visibility);
        vec3 outgoingLight=mix(comb(n,v,diffuseColor.rgb,visibility),clay,study);`)
  }
  return m
}

// A few softer flyaways only on imported long cheek pieces. Follow the
// lower edge of the actual side part. A bob keeps its own blunt outline.
function softenFringe(draw:Parameters<HairDetail>[0],fringe:number){
  const deck=wornGroom(fringe,fringe)
  if(!deck?.guides.some(g=>g.region==='veil'))return
  const front=deck.guides.filter(g=>g.region==='fringe')
  if(!front.length)return
  for(const s of [-1,1]){
    const side=front.filter(g=>g.points.at(-1)![0]*s>0)
    const eyebrow=side.filter(g=>abs(g.points.at(-1)![0])<96&&g.points.at(-1)![2]>86)
    const phase=sin(.39*side.length+s*.977)
    if(eyebrow.length){
      const line=clamp(min(...eyebrow.map(g=>g.points.at(-1)![1])),209,225)
      const lift=.28*(line-218)
      draw('fringe',[[s*11,249,92,0],[s*21,249,127,5],[s*37,238,147,8],
        [s*51,229,150,7],[s*68,222+lift,147,5],[s*78,216+lift,140,3],
        [s*(88+phase*9),207+lift+phase*4,128,0]],
        {normal:[s*.4,.29,.89],turn:-s*.386,depth:.302,bend:.21,wind:.263,light:1.076,grain:.377,fine:true})
      // Don't cross an existing forelock that already returns to the part.
      if(!eyebrow.some(g=>abs(g.points.at(-1)![0])<34&&g.points.at(-1)![1]<216))
        draw('fringe',[[s*3,244,90,0],[s*8,241,121,4],[s*14,232,143,6],
          [s*21,221,148,5.4],[s*32,214+lift,150,3.5],[s*41,211+lift,149,1.4],
          [s*(53+phase*5),204+lift+phase*3,145,0]],
          {normal:[s*.4,.28,.92],turn:-s*.32,depth:.31,bend:.19,wind:.228,light:1.12,grain:.461,fine:true})
    }
    const cheek=deck.guides.filter(g=>g.region==='cheek'&&g.points.at(-1)![0]*s>0)
    if(!cheek.length)continue
    const end=clamp(min(...cheek.map(g=>g.points.at(-1)![1]))+27,103,142)
    draw('cheek',[[s*84,218,39,0],[s*105,216,82,7],[s*116,202,93,6.8],
      [s*123,182,87,6.2],[s*123,159,79,5.6],[s*117,mix(end,159,.459)+phase*3,75,3.6],
      [s*118,end+6,73,1.8],[s*(125+4*phase),end,72,0]],
      {normal:[s*.83,.21,.541],turn:s*.417,depth:.344,bend:.153,wind:.241,grain:.54,fine:true,light:1.156})
    draw('fringe',[[s*74,226,44,0],[s*89,221,102,6],[s*100,212,112,7.8],
      [s*109,202,107,5.7],[s*115,195+phase*3,99,3.1],[s*114,187+phase*3,95,0]],
      {normal:[s*.667,.31,.817],turn:s*.502,depth:.33,bend:.197,wind:.17,grain:.45,fine:true,light:1.093})
  }
}

function motion(a:Cut,cut:number,staticEdge:number,settings:HairShape){
  const settle=cut===5||cut===6?looseLocks(a,staticEdge):undefined
  const contact=collarMotion(a.mesh,cut)
  const tied=tiedFall(a,cut,settings)
  return {settle,contact,tied}
}

/** Pass the root and study uniform from masterHead. Skip bald cuts.
 * Portraits carry a second mesh of fine strands under the primary mesh.
 * The world variant uses the same controls, guides and rig with fewer
 * cross sections and a single mesh for more distant characters. */
export function estuaryHair(parent:T.Object3D,cut:number,dye:T.Color,faceID:number,
                            look:HairShape={},study={value:0},detail:'hero'|'world'='hero',fitting?:T.BufferGeometry|'bake'){
  // Build Ebb's spring groups on the unedited cut every time. Otherwise
  // reloading a longer draft changes joint counts and shares different
  // guides even though the combed positions match the live preview.
  const edited=cut===14&&!!(look.fringe||look.length||look.sweep||look.wave)
  const rest=edited?{...look,fringe:0,length:0,sweep:0,wave:0}:look
  const ink=hairMaterial(dye,study,cut)
  const ready=fitting instanceof T.BufferGeometry?fitting:undefined
  const prepared=ready?.userData.fitted
  const hair:Cut=ready&&prepared?
    {...attachGroom(parent,cut,ready,ink,prepared.panels,true),panels:prepared.panels,
      strokes:prepared.strokes,preview:()=>{},deck:undefined}:
    stormHair(parent,cut,dye,faceID,rest,ink,draw=>{
    if(cut===5){
      braid(draw)
      shellPin(draw)
      cedar(draw)
    }
    if(cut===6)crossing(draw)
    if(cut===13)current(draw)
    const fringe=look.bangs||cut
    if(fringe===5)feather(draw)
    if(fringe===6)forelock(draw)
    if(fringe===11)bronzeTemple(draw)
    if(fringe===13)crest(draw)
    if(fringe>14&&hasGroom(fringe))softenFringe(draw,fringe)
    if(cut===10)blueTemple(draw)
    signatureRoots(draw,cut,faceID,look.outfit===5)
    if(cut===5)reedPlait(draw,look)
    napeRoots(draw,cut,look.body)
  },detail)
  const {mesh,tick}=hair
  mesh.receiveShadow=true
  const {preview,settle,contact,tied}=prepared?
    {...motion(hair,cut,prepared.staticEdge,look),preview:hair.preview}:
    refit(hair,cut,detail==='hero',cut===6&&look.accessory===2,look,fitting==='bake')
  if(prepared){
    tied?.smoothSkin()
    delete mesh.geometry.userData.fitted
  }
  if(cut<13){
    const pose=new T.Euler(0,0,0,'YXZ'),rotation=new T.Quaternion()
    return {mesh,preview,tick(...args:Parameters<typeof tick>){
      // The caller may supply the angle of the inspection camera. Read
      // the local portrait socket so only the character can move the hair.
      if(!settle){
        const socket=parent.parent as (T.Object3D&{shoulderFrame?:T.Quaternion})|null
        if(socket&&(args[5]||socket.shoulderFrame||socket.name==='Portrait socket'))
          rotation.copy(socket.quaternion).multiply(parent.quaternion)
        else rotation.copy(parent.quaternion)
        pose.setFromQuaternion(rotation)
      }
      tick(args[0],args[1],args[2],pose.y,pose.x,args[5])
      settle?.(args[1])
      contact?.(args[5])
      tied?.tick(...args)
    }}
  }
  // The hand-drawn veil has no imported chains. Bind its loose ends
  // using the same measured guides as an unbound hairstyle.
  const deck=cut===13?{guides:[],chains:[]}:hair.deck
  const rig=deck&&mesh instanceof T.SkinnedMesh?groomFall(mesh,hair.panels,deck,look):undefined
  if(edited){preview(look);rig?.refit()}
  if(!rig)return {mesh,tick,preview}
  return {mesh,tick(...args:Parameters<typeof tick>){
    // The solver measures the actor frame directly. Camera orbit and
    // presentation tilt must not become a second inertial impulse.
    tick(args[0],args[1],args[2],0,0,args[5])
    rig.tick(...args)
  },preview(shape:HairShape){preview(shape);rig.refit()}}
}
