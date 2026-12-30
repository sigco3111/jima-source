import * as T from 'three'
import {at,Draw,lance,V,tint,type Hue,type Point} from './shape.ts'
import {mix,smooth,TAU} from './math.ts'
import {chestLid,familyMark,tack} from './home-marquetry.ts'
import {cuttings} from './home-cuttings.ts'
import {archive,Fittings,grove,keepsakes,ledger,lever,pot,relief,scroll,sprig,windowLamp,workbench} from './home-props.ts'
import {homePlans,homeStairsPlan,upperLevel,type Placement} from './home-plan.ts'
import type {World,Update} from './world.ts'

const {PI,abs,sin,cos}=Math
const up=V(0,1,0),gold=0xe6a64e,cedar=0x98482e,honey=0xc37339,root=0x662f2d,flax=0xffe4af
type Block=(x:number,z:number,r:number)=>void

// Long benches need a precise front edge and rounded walk-around corners.
// The discs describe the object itself, before the visitor's shoulder radius.
function footprint(block:Block,{x,z,yaw}:Placement,halfWidth:number,halfLength:number){
  const r=Math.min(.358,halfWidth,halfLength),width=2*(halfWidth-r),length=2*(halfLength-r)
  const m=Math.max(1,Math.ceil(length/(r*1.18))),n=Math.max(1,Math.ceil(width/(r*1.18)))
  const c=cos(yaw),s=sin(yaw)
  for(let i=0;i<=(length?m:0);i++)for(let j=0;j<=(width?n:0);j++){
    const u=width*(j/n-.5),v=length*(i/m-.5)
    block(x+c*u+s*v,z-s*u+c*v,r+.033)
  }
  // A large end disc alone cuts a diagonal corner by up to 15 cm.
  // Small corner discs keep square furniture solid on every approach.
  if(width&&length)for(const s0 of [-1,1])for(const s1 of [-1,1]){
    const u=(halfWidth-.075)*s0,v=(halfLength-.075)*s1
    block(x+c*u+s*v,z-s*u+c*v,.108)
  }
}

const power=(v:number,t:number)=>Math.sign(v)*Math.pow(abs(v),t)
function pad(f:Fittings,center:Point,xr:number,yr:number,zr:number,dye:Hue,thread:Hue,knit=false,tuft=false){
  const o=center instanceof T.Vector3?center:V(...center)
  const cloth=knit?f.cloth:f.paint
  const p=(u:number,v:number)=>{
    const a=u*TAU,b=PI*(v-.5),r=power(cos(b),tuft&&v>.5?.817:.52)
    const pleat=(tuft?.016*sin(12*a)+.007*cos(9*a):.018*sin(22*a)+.009*cos(13*a))*(1-abs(2*v-1))
    const pull=tuft&&v>.5?.042*smooth(.438,0,r)+.009*cos(8*a)*sin(2*PI*r):0
    return V(xr*r*power(sin(a),.435)*(1+pleat),yr*power(sin(b),.759)-pull,
      zr*r*power(cos(a),.435)*(1+pleat)).add(o)
  }
  cloth.sheet(40,tuft?16:12,p,(u,v)=>tint(dye,tuft?.47+.57*smooth(.08,.67,v)+.07*cos(TAU*7*u)-
    .38*smooth(.894,1,v)-.1*sin(8*TAU*u)*sin(PI*v):.581+.453*smooth(.08,.67,v)+.058*cos(TAU*7*u)),
    (u,v)=>{const q=p(u,v);return [(q.x-o.x)*2.74,(q.z-o.z)*2.74]})
  const seam=Array.from({length:41},(_,i)=>p(i/40,.5))
  f.paint.stroke(seam,.008,thread,6,56,1,false)
  if(tuft){
    const [dark,,,band,dye]=f.palette,c=p(0,1)
    f.paint.egg(c,[.055,.014,.044],dark,12,5)
    f.paint.egg(c.clone().add(V(0,.01,0)),[.044,.011,.035],band,12,5)
    f.paint.egg(c.clone().add(V(0,.016,0)),[.028,.009,.021],dye,10,4)
  }
}

// The same fold function drives the turned edge, hand binding and knotted
// fringe. Rest height clears the mattress. The skirts drop outside the rails.
function quilt(f:Fittings){
  const [dark,main,pale,band,dye]=f.palette
  const fold=(u:number,v:number)=>{
    const a=u*2-1,s=Math.sign(a),side=smooth(.612,.91,abs(a))
    const r=Math.min(1,Math.max(0,(abs(a)-.61)/.197))
    const crest=PI*r*.5,fall=Math.max(0,(abs(a)-.807)/.193)
    const sag=.039*sin(v*PI*1.4)+.019*cos(v*PI*7)
    const stitch=TAU*(3.5*u+.046*sin(11*v))
    const ripple=.014*sin(stitch)+.007*cos(51*u+3*v)+.009*cos(43*v-5*u)
    const hem=.036*smooth(.17,.04,v)
    const x=s*(Math.min(abs(a),.61)+.147*sin(crest)+side*(ripple+hem*.74))
    const y=.614-.111*(1-cos(crest))-fall*(.246+sag)+(.83+.13*sin(PI*v))*(1-side)*(ripple+hem)
    const z=mix(-.511,1.006,v)+.021*sin(TAU*u*1.8+.87*v)+.007*sin(TAU*6*u)
    return V(x,y,z)
  }
  f.cloth.sheet(56,34,fold,(u,v)=>tint(0xffffff,.967+.071*sin(18*u+2*v)-.21*smooth(.34,.5,abs(u-.5))
    -.161*smooth(.096,.024,v)),(u,v)=>[u*5,v*4],true)
  for(const v of [0,1]){
    // Turn the backing under each short edge of the quilt.
    f.paint.sheet(56,4,(u,q)=>{
      const p=fold(u,v),side=smooth(.58,.79,abs(2*u-1))
      p.y-=(.085+(1-v)*.045)*q*(1-side)
      p.x-=Math.sign(u-.5)*side*.029*q
      p.z+=(v-.5)*.029*sin(PI*q)
      return p
    },(_,q)=>tint(v===1?dark:dye,1-.44*q),undefined,!v)
    for(const offset of [0,v===1?-.024:.057]){
      f.paint.stroke(Array.from({length:57},(_,i)=>fold(i/56,v+offset)),
        offset?.006:.014,v===1?pale:band,6,62)
    }
  }
  for(const u of [0,1]){
    f.paint.stroke(Array.from({length:35},(_,i)=>fold(u,i/34)),.012,dye,6,40)
    for(let j=0;j<20;j++){
      const p=fold(u,(j+.52)/20)
      const t=p.clone().add(V((u-.5)*.008,-.06-.012*sin(5*j),.007*cos(j)))
      f.paint.stroke([p,t],[.006,.012,.006,.016],j%4?main:band,6,4)
    }
  }
}

// Deep drawers face the aisle. The raised rail faces the outer wall, like
// the berth on Nao's walking house. Its handholds double as lashing points.
function berth(f:Fittings){
  const [dark,main,pale,band]=f.palette,d=f.paint,t=f.wood
  t.beam([0,.162,-1.204],[0,.162,1.204],1.323,.305,root)
  for(const z of [-.78,0,.78]){
    t.beam([-.68,.143,z-.368],[-.68,.143,z+.368],.063,.208,honey)
    d.beam([-.715,.149,z-.327],[-.715,.149,z+.327],.013,.154,main)
    d.egg([-.733,.14,z],[.022,.041,.097],dark,12,6)
    d.ring([-.753,.134,z],[1,0,0],.043,.009,band,12,5)
  }
  for(const end of [-1,1]){
    const z=1.227*end,h=end<0?1.1:.762
    for(let j=0;j<4;j++){
      const y=.29+(h-.29)*(j+.5)/4
      t.beam([-.67,y,z],[.67,y,z],.104,(h-.29)/4-.004,j%2?cedar:honey)
    }
    t.beam([-.704,h,z],[.728,h,z],.128,.082,root)
    for(const x of [-.62,.62]){
      t.beam([x,.173,z],[x,h+.089,z],.123,.138,root)
      d.ring([x,h+.042,z],up,.087,.012,band,12,5)
    }
  }
  t.stroke([[.69,1.071,-1.25],[.692,.901,-.57],[.697,.742,.791],[.69,.746,1.25]],.046,root,9,16)
  for(const z of [-.78,-.332,.14,.61,.96]){
    t.beam([.692,.29,z],[.692,.837-.134*z,z],.052,.055,cedar)
  }
  d.ring([0,.913,-1.163],[0,0,1],.119,.022,band,20,6)
  d.egg([0,.913,-1.163],[.111,.111,.02],dark,12,6)
  for(let i=0;i<4;i++){
    const a=i*PI/2
    lance(d,[0,.913,-1.142],[.111*sin(a),.913+.111*cos(a),-1.14],.017,[0,0,.004],[0,0,1],pale,band)
  }
}

function trellis(f:Fittings){
  const t=f.wood,d=f.paint,[dark,main,pale,band,dye]=f.palette
  // Each bent stem terminates at a leaf tip. Leave gaps to keep the
  // plaster and garden light visible between the spokes.
  for(let i=-3;i<=3;i++){
    const x=.213*i,h=1.652-.47*(i/3)**2,tip=V(x,h,-1.23)
    t.stroke([[x*.227,.268,-1.237],[x*.51,.817,-1.226],[x*.844,h-.302,-1.218],tip],
      [.034,.031,.025,.018],i%2?root:honey,7,9)
    lance(d,[x*.635,.849,-1.214],tip,.119,[x*.041,0,.029],[0,0,1],i%2?main:dark,i%2?pale:main,10)
    d.stroke([[x*.701,.864,-1.164],[x*.836,h-.342,-1.138],tip],[.009,.005,.002],band,5,7)
  }
  for(const s of [-1,1]){
    t.stroke([[s*.655,.248,-1.24],[s*.70,.723,-1.24],[s*.695,1.19,-1.247],
      [s*.539,1.571,-1.242],[0,1.73,-1.24]],.034,cedar,8,15)
    t.stroke([[s*.676,.626,-1.232],[s*.429,.779,-1.19],[0,.902,-1.163]],.034,root,8,9)
  }
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    lance(d,[0,.918,-1.11],[.178*sin(a),.918+.178*cos(a),-1.119],.074,
      [0,0,.036],[0,0,1],dye,0xffc997,7)
  }
  d.egg([0,.918,-1.068],[.052,.052,.024],band,12,6)
}

function canvasCot(f:Fittings){
  const t=f.wood,d=f.paint,[dark,main,pale,band,dye]=f.palette
  // Scissor feet and a tensioned linen back, tied to the uprights with
  // the same orange twine that runs through the sailmaker's shuttle.
  for(const s of [-1,1]){
    const x=s*.657
    for(const z of [-.96,.96]){
      t.beam([x,0,z],[-x,.308,z],.074,.069,root)
      f.contact(x,0,z,.176,.127)
      d.egg([0,.155,z+.046*s],[.048,.048,.019],gold,10,5)
    }
    t.beam([x,.218,-1.227],[x,1.252,-1.227],.085,.081,honey)
    d.egg([x,1.254,-1.227],[.053,.028,.052],band,10,6)
    for(const y of [.726,1.115])for(let i=0;i<3;i++)d.ring([x,y+.018*i,-1.227],up,.058,.011,dye,14,5)
  }
  const sheet=(u:number,v:number)=>V(1.31*(u-.5),.712+.422*v-.124*sin(PI*u),
    -1.23+.072*sin(PI*u)*sin(PI*v))
  d.sheet(25,9,sheet,(u,v)=>tint(v<.106||v>.906?dark:v>.82?pale:main,.965+.038*sin(33*u)))
  for(const v of [0,.89,1])d.stroke(Array.from({length:21},(_,i)=>sheet(i/20,v)),.011,v===.89?band:flax,6,24)
}

// Woven offcuts beside each bed. The mat lies just above the planks,
// follows the bedside after rotation and adds no obstacle to the aisle.
function mat(f:Fittings,id:number){
  const [dark,main,pale,band,dye]=f.palette,d=f.paint
  const x=[-1.258,1.172,1.243,1.61][id],width=[.831,.78,.868,1.436][id],length=[1.989,2.316,2.075,2.412][id]
  const edge=(t:number)=>{
    const u=2*t-1
    if(id===2)return Math.sqrt(Math.max(0,1-u*u))*(.96+.044*cos(t*TAU*7))
    return 1-.268*smooth(.814,1,abs(u))
  }
  const p=(u:number,v:number,h=.009)=>V(x+(u-.5)*width*edge(v),h,(v-.5)*length)
  f.contact(x,0,0,.763*width,.692*length,.33)
  d.sheet(12,32,(u,v)=>p(u,v),(u,v)=>tint(main,.809+.084*cos(TAU*v*16)+.097*sin(TAU*u)),undefined,true)
  for(const sign of [-1,1]){
    for(const gap of [.047,.115])d.sheet(1,32,(u,v)=>p(.5+sign*(.5-gap)+.018*u,v,.011),
      gap<.1?dark:band,undefined,true)
    if(id===2)continue
    const v=(sign+1)*.5
    d.sheet(1,1,(u,w)=>p(u,v-sign*.081+.034*w,.012),dark,undefined,true)
    for(let j=0;j<16;j++){
      const u=(j+.5)/16
      d.stroke([p(u,v),p(u,v).add(V(.009*sin(8*j),-.001,.064*sign))],.006,j%3?flax:band,4,1)
    }
  }
  for(let j=-2;j<=2;j++){
    const v=.5+j*.146
    if(id===2){
      for(const s of [-1,1])lance(d,p(.5,v-.049,.012),p(.5+s*.235,v+.07,.012),
        .073,[.021*s,0,-.032],[0,.13,0],dark,pale,6)
    }else{
      for(const s of [-1,1])d.sheet(1,1,(u,w)=>{
        const a=id===3?.326:.224
        return p(.5+a*w*s,v+.073*(1-w)*(2*u-1),.012)
      },j===0?band:id===3&&s>0?dye:dark,undefined,s===-1)
      if(id!==3)d.egg(p(.5,v,.015),[.036,.003,.036],j===0?dye:pale,10,4)
    }
  }
}

function bed(f:Fittings,id:number){
  const [dark,main,light,band,dye]=f.palette,d=f.paint,t=f.wood
  f.group.scale.y=[1.079,1,.804,.918][id]
  mat(f,id)
  f.contact(0,0,0,1.035,1.683,.607)
  for(const s of [-1,1]){
    t.beam([s*.596,.244,-1.24],[s*.596,.244,1.243],.137,.191,root,up,.319,-.012)
    if(id===1||id===2)for(const z of [-1.153,1.142]){
      const x=.585*s
      const first=t.count
      t.stroke([[x,0,z],[x,.065,z],[x*.934,.144,z*.93],[x,.291,z]],
        [.074,.091,.071,.086,.104],cedar,10,10)
      // Plane the foot flat where the curved leg meets the floor.
      for(let i=first;i<t.count;i++)if(t.pos[i*3+1]<.0001)t.pos[i*3+1]=0
      f.contact(x,0,z,.191,.19)
      d.ring([x*.947,.102,z*.946],up,.084,.011,band,12,5)
    }
    t.beam([-.65,.264,s*1.148],[.65,.264,s*1.148],.152,.164,honey,up,.382)
  }
  t.beam([0,.292,-1.161],[0,.292,1.17],1.214,.114,cedar)
  // Mattress with broad flat face, rolled bolster and shell piping.
  const mattress=(u:number,y:number,r:number)=>[.669*r*power(sin(TAU*u),.24),y,1.163*r*power(cos(TAU*u),.24)] as Point
  const profile=[[0,.349],[.94,.349],[.99,.375],[1,.414],[1,.493],[.972,.529],[.93,.54],[0,.54]]
  d.sheet(56,profile.length-1,(u,v)=>{
    const [r,y]=profile[Math.round(v*(profile.length-1))]
    return mattress(u,y,r)
  },(_,v)=>tint(flax,.574+.486*v))
  d.stroke(Array.from({length:57},(_,i)=>mattress(i/56,.475,1)),.009,0xc69a69,6,60)
  if(id===1){
    pad(f,[0,.644,-.874],.545,.109,.249,main,band)
    pad(f,[.069,.821,-.843],.45,.098,.213,0xffefd5,dye)
  }else if(id===3){
    d.stroke([[-.546,.69,-.822],[.546,.69,-.822]],[.104,.169,.153,.16,.108],0xffe2bd,18,16)
    for(const s of [-1,1])d.ring([s*.308,.69,-.822],[1,0,0],.16,.012,dye,24,5)
  }else pad(f,[0,.658,-.824],.511,.118,.247,0xffefd5,main)
  quilt(f)
  if(id===0)return berth(f)
  if(id===2)return trellis(f)
  if(id===3)return canvasCot(f)
  // The crest of the headboard follows the autumn ribs of a shell.
  for(let i=-5;i<=5;i++){
    const x=i*.12,y=1.408-.43*(i/5)**2
    t.beam([x,.237,-1.245],[x,y,-1.245],.117,.109,i%2?cedar:honey,[0,0,1],.32,-.029)
    const groove=Array.from({length:6},(_,j)=>{
      const h=mix(.664,y-.118,j/5)
      return V(x,h,-1.188-.029*sin(PI*(h-.237)/(y-.237)))
    })
    d.stroke(groove,[.008,.014],i%2?band:main,6,6)
  }
  const arch=Array.from({length:15},(_,i)=>{
    const x=(i-7)/7
    return V(x*.689,1.455-.517*x*x,-1.24)
  })
  t.stroke(arch,[.079,.052,.073,.052,.079],root,10,20)
  d.stroke(arch.map(p=>p.clone().add(V(0,.019,.052))),.015,gold,7,20)
  d.egg([0,1.127,-1.177],[.207,.207,.068],dark,24,10)
  d.ring([0,1.127,-1.135],[0,0,1],.168,.016,band,24,6)
  for(let i=0;i<8;i++){
    const a=TAU*i/8,p=V(.118*sin(a),1.127+.118*cos(a),-1.119)
    d.stroke([[0,1.127,-1.101],p],[.011,.023,.004],i%2?dye:light,6,5)
  }
  d.egg([0,1.127,-1.095],[.041,.041,.031],gold,12,7)
}

// Local origin on the work surface. Mortised trestles leave the front
// comfortable to work at. The stool has its own collision, clear of the lane.
function desk(f:Fittings,id:number){
  const [dark,main,light,band]=f.palette,d=f.paint,t=f.wood
  const floor=-.862
  f.contact(0,floor,0,1.556,.643,.469)
  for(let i=-1;i<=1;i++){
    t.beam([-1.309,-.061,i*.353],[1.309,-.061,i*.353],.351,.122,i===0?honey:cedar,up,.277)
  }
  d.beam([-1.252,-.088,.523],[1.252,-.088,.523],.014,.019,light)
  d.beam([-1.252,-.106,.526],[1.252,-.106,.526],.018,.011,band)
  for(const s of [-1,1]){
    const x=s*1.031
    f.contact(x,floor,0,.301,.594)
    t.beam([x,-.176,-.474],[x,-.176,.317],.226,.164,root,up,.334)
    t.beam([x,-.817,-.468],[x,-.817,.468],.197,.09,honey,up,.36)
    // A portable loom stands on crossed wedges locked with a brass pin.
    if(id===3){
      for(const z of [-1,1])t.beam([x-.053*z,-.809,z*.382],[x-.053*z,-.187,-z*.303],.099,.104,root)
      d.stroke([[x-.135,-.457,0],[x+.135,-.457,0]],.044,band,9,1)
      continue
    }
    for(const z of [-1,1]){
      const p=V(x,-.798,z*.355),q=V(x,-.189,z*.312)
      t.stroke([p,[x,-.636,z*.234],[x,-.429,z*.212],q],[.089,.073,.047,.087,.112],cedar,11,8)
      d.ring([x,-.483,z*.211],[0,1,-.047*z],.062,.014,band,14,6)
      d.egg([x,-.049,z*.491],[.023,.014,.023],gold,9,5)
    }
    if(id!==1)continue
    // Two drawers keep the watch books off the floor.
    const slot=.672*s
    t.beam([slot,-.246,-.179],[slot,-.246,.34],.396,.248,root,up,.18)
    d.beam([slot-.203,-.251,.344],[slot+.203,-.251,.344],.082,.189,dark,up,.347)
    d.beam([slot-.171,-.251,.386],[slot+.171,-.251,.386],.013,.123,main,up,.263)
    d.egg([slot,-.243,.412],[.047,.042,.033],band,11,6)
    d.ring([slot,-.283,.426],[0,0,1],.042,.009,gold,14,5)
  }
  if(id===3){
    // The long reel carries the warp. It spans the two folding trestles.
    t.stroke([[-1.188,-.638,-.209],[1.188,-.638,-.209]],.046,honey,10,1)
    for(let j=0;j<6;j++){
      const x=-.732+.288*j
      d.stroke([[x-.126,-.638,-.209],[x+.126,-.638,-.209]],[.12,.091,.094,.12],
        [main,flax,light][j%3],12,6)
      for(const end of [-1,1])d.ring([x+.124*end,-.638,-.209],[1,0,0],.118,.012,band,16,5)
    }
  }else if(id===2){
    // Slatted shelf with little removable trays below Rin's potting bench.
    for(let j=0;j<4;j++)t.beam([-1.035,-.61,.248-.17*j],[1.035,-.61,.248-.17*j],.132,.068,honey)
    for(const x of [-.484,.484]){
      t.beam([x-.401,-.49,0],[x+.401,-.49,0],.553,.174,cedar)
      d.beam([x-.334,-.502,.293],[x+.334,-.502,.293],.035,.102,main)
      for(let j=0;j<3;j++){
        const p=x+.231*(j-1)
        d.stroke([[p,-.406,.043],[p,-.24,.043]],[.072,.093,.091,.108],j===1?dark:honey,12,5)
        d.ring([p,-.241,.043],up,.102,.011,band,14,5)
        d.egg([p,-.242,.043],[.088,.003,.088],root,12,5)
      }
    }
  }else{
    t.beam([-1.143,-.644,-.246],[1.143,-.644,-.246],.092,.112,root,up,.27,.031)
    if(id===0){
      // Charts dry flat, with a thumb space between each shallow drawer.
      for(const row of [0,1]){
        const y=-.181-row*.118
        t.beam([-.926,y,0],[.926,y,0],.752,.114,root)
        t.beam([-.907,y,.387],[.907,y,.387],.04,.093,honey)
        for(const x of [-.584,.584]){
          d.beam([x-.083,y,.41],[x+.083,y,.41],.017,.071,dark)
          d.stroke([[x-.056,y,.424],[x,y-.006,.458],[x+.056,y,.424]],.012,band,7,7)
        }
      }
    }
  }
}

function seat(f:Fittings,id:number){
  const [dark,main,pale,band]=f.palette,t=f.wood,d=f.paint
  for(let j=0;j<3;j++){
    const a=TAU*j/3,x=sin(a),z=cos(a)
    t.stroke([[.238*x,.014,.238*z],[.181*x,.168,.181*z],[.149*x,.362,.149*z]],
      [.032,.041,.029,.051],root,8,5)
    d.stroke([[.238*x,0,.238*z],[.238*x,.029,.238*z]],.037,band,9,1)
    f.contact(.238*x,0,.238*z,.113,.113)
  }
  f.contact(0,0,0,.404,.404,.39)
  d.ring([0,.193,0],up,.178,.019,band,20,6)
  t.stroke([[0,.327,0],[0,.403,0]],[.234,.269,.263],honey,24,4)
  d.egg([0,.426,0],[.264,.061,.264],main,24,8)
  d.ring([0,.434,0],up,.261,.009,pale,28,5)
  d.egg([0,.482,0],[.037,.013,.037],dark,12,5)
  const spokes=[8,12,5,6][id]
  for(let j=0;j<spokes;j++){
    const a=TAU*j/spokes
    d.stroke([[.139*sin(a),.476,.139*cos(a)],[.214*sin(a),.462,.214*cos(a)]],
      [.005,.016,.003],j%2?pale:band,6,4)
  }
  if(id===1){
    // A short bowed back for the long watch, set askew at the desk.
    const rim=(a:number,y:number)=>V(.238*sin(a),y,-.238*cos(a))
    for(let j=-2;j<=2;j++){
      const a=j*.512
      t.stroke([rim(a,.367),rim(a,.821)],j%2?.017:.022,root,8,1)
      d.ring(rim(a,.764),up,.024,.006,band,10,5)
    }
    const arch=Array.from({length:11},(_,i)=>rim((i-5)*.211,.816))
    t.stroke(arch,.038,cedar,9,13)
    d.stroke(arch.map(p=>p.clone().add(V(0,.031,0))),.011,band,6,13)
  }
}

function cabinet(f:Fittings,id:number){
  const [dark,main,pale,band,dye]=f.palette,t=f.wood,d=f.paint
  f.contact(0,-.784,0,1.492,.569,.562)
  t.beam([-1.244,-.047,0],[1.244,-.047,0],.852,.094,honey,up,.247)
  t.beam([-1.176,-.367,-.029],[1.176,-.367,-.029],.667,.554,root,up,.196)
  t.beam([-1.199,-.658,0],[1.199,-.658,0],.719,.083,cedar,up,.347)
  if(id===1)for(let i=-1;i<=1;i++)for(const row of [0,1]){
    const x=i*.739,y=-.237-row*.254
    d.beam([x-.359,y,.329],[x+.359,y,.329],.075,.24,dark,up,.227)
    d.beam([x-.321,y,.363],[x+.321,y,.363],.036,.19,i===0?dye:main,up,.323)
    d.egg([x,y,.39],[.064,.06,.02],dark,13,6)
    d.egg([x,y,.411],[.039,.037,.032],band,12,7)
    for(const s of [-1,1]){
      const a=x+.27*s
      d.egg([a,y,.382],[.026,.027,.014],pale,9,6)
      d.stroke([[x+.073*s,y,.381],[x+.187*s,y+.017,.383],[x+.222*s,y,.38]],
        [.003,.01,.003],band,5,5)
    }
  }
  if(id===0)for(const y of [-.237,-.493]){
    d.beam([-1.108,y,.336],[1.108,y,.336],.06,.242,dark)
    d.beam([-1.081,y,.364],[1.081,y,.364],.024,.213,(_,v,p)=>tint(main,.894+1.8*(p.y-y)),up,.67)
    for(const s of [-1,1]){
      const line=y+s*.088
      d.beam([-1.061,line,.377],[1.061,line,.377],.005,.006,gold)
    }
    for(const x of [-.728,.728]){
      d.egg([x,y+.008,.376],[.124,.082,.021],dark,18,6)
      d.egg([x,y+.036,.405],[.039,.039,.027],band,12,6)
      d.egg([x,y+.036,.427],[.024,.024,.01],(_,v)=>tint(dye,.61+.75*v),10,6)
      d.egg([x-.006,y+.042,.436],[.006,.005,.003],flax,6,4)
      d.ring([x,y-.024,.409],[0,0,1],.066,.011,u=>tint(band,.93+.41*sin(TAU*u)),22,6)
      for(const s of [-1,1]){
        lance(d,[x+s*.094,y+.014,.383],[x+s*.224,y+.04,.38],.022,
          [0,-.018,.003],[0,0,1],pale,band,5)
      }
    }
    // Painted drawer labels. A charted horizon above, three currents below.
    d.beam([-.198,y,.382],[.198,y,.382],.025,.114,gold)
    d.beam([-.176,y,.394],[.176,y,.394],.019,.087,dark)
    for(const s of [-1,1])d.egg([s*.157,y,.405],[.008,.008,.004],band,7,4)
    if(y>-.3){
      d.egg([-.044,y+.008,.404],[.024,.024,.004],dye,18,5)
      d.sheet(32,3,(u,v)=>[(u-.5)*.268,y-.022+v*(.018+.012*sin(4*PI*u)+.008*cos(11*PI*u)),.409],
        (_,v)=>tint(pale,.47+.62*v))
    }else for(let i=-1;i<=1;i++){
      d.sheet(28,1,(u,v)=>[(u-.5)*.268,y+.018*i+.01*sin(6*PI*u)+.006*v,.406],i?band:pale)
    }
  }
  if(id>=2)for(const s of [-1,1]){
    const x=.552*s
    d.beam([x-.546,-.361,.329],[x+.546,-.361,.329],.082,.51,dark)
    if(id===2){
      // Louvered doors let air reach the gardener's bulbs.
      for(let j=0;j<6;j++){
        const y=-.538+.071*j
        d.beam([x-.483,y,.379],[x+.483,y,.379],.046,.061,j%2?main:cedar,[0,1,.326])
      }
    }else{
      d.beam([x-.493,-.363,.371],[x+.493,-.363,.371],.027,.448,main)
      for(let j=0;j<4;j++){
        const a=x-.424+j*.204
        d.sheet(1,1,(u,v)=>[a+.19*u*v,-.515+.29*v,.386],j%2?band:pale)
        d.sheet(1,1,(u,v)=>[a+.19*u,-.515+.286*v*u,.387],j%2?pale:dye)
      }
    }
    d.egg([s*.123,-.356,.406],[.046,.046,.033],band,12,6)
  }
  for(const s of [-1,1])for(const sign of [-1,1]){
    const x=1.092*s,z=.281*sign
    t.stroke([[x,-.784,z],[x,-.626,z]],[.084,.079,.099,.069],cedar,10,5)
    f.contact(x,-.784,z,.182,.182)
  }
}

function seaChest(w:World,id:number,f:Fittings){
  const [dark,main,,band,dye]=f.palette,d=f.paint,t=f.wood
  for(const s of [-1,1]){
    const x=.673*s
    t.beam([x,.066,-.361],[x,.066,.361],.187,.132,root,up,.315)
    f.contact(x,0,0,.227,.511)
    t.beam([-.813,.352,s*.338],[.813,.352,s*.338],.079,.468,cedar,up,.136)
    t.beam([.764*s,.352,-.303],[.764*s,.352,.303],.094,.468,honey)
    d.beam([-.82,.551,s*.344],[.82,.551,s*.344],.091,.063,dark,up,.19)
    d.beam([-.82,.169,s*.344],[.82,.169,s*.344],.091,.076,dark,up,.19)
    for(const x of [.559*s,.789*s]){
      const w=abs(x)>.7?.063:.092
      d.beam([x,.128,.39],[x,.586,.39],w,.027,main)
      d.beam([x,.128,.404],[x,.586,.404],.019,.01,band)
      for(const y of [.168,.55]){
        tack(d,x,y,.403,.03,dark)
        tack(d,x,y,.412,.021,band)
      }
    }
    // Return both bands around the end panel. Neither the grain nor
    // the dark lower rail should stop abruptly at the outside corner.
    for(const y of [.169,.551]){
      d.beam([s*.807,y,-.305],[s*.807,y,.305],.022,.059,dark)
      d.beam([s*.819,y,-.301],[s*.819,y,.301],.005,.01,band)
    }
    d.beam([x,.574,-.369],[x,.574,-.358],.076,.065,band)
    familyMark(d,.323*s,f.palette,id)
  }
  for(const y of [.169,.55])d.beam([-.751,y,.391],[.751,y,.391],.007,.009,gold)
  f.contact(0,0,0,1.133,.64,.622)
  t.beam([-.743,.24,0],[.743,.24,0],.604,.23,root)
  d.beam([0,.414,.397],[0,.586,.397],.15,.029,main)
  d.beam([0,.477,.409],[0,.586,.409],.069,.018,gold)
  d.egg([0,.374,.395],[.147,.147,.021],dark,22,9)
  d.ring([0,.374,.404],[0,0,1],.13,.009,(_,v)=>tint(gold,.92+.46*sin(TAU*v)),27,6)
  d.ring([0,.354,.439],[0,.12,1],.077,.014,u=>tint(band,.91+.38*sin(TAU*u)),24,7)
  d.egg([0,.428,.423],[.051,.05,.032],gold,12,7)
  d.egg([0,.428,.447],[.031,.029,.013],(_,v)=>tint(dye,.52+.78*v),10,6)
  d.egg([-.008,.438,.458],[.009,.008,.004],flax,7,4)
  const hinge=at(f.group,[0,.587,-.362])
  const wood=new Draw(),trim=new Draw()
  chestLid(wood,trim,f.palette,id)
  wood.build(hinge,'wood').name='Sea chest · lid'
  trim.build(hinge).name='Sea chest · bindings'
  pad(f,[-.347,.404,0],.287,.049,.24,0xffe8cb,main)
  pad(f,[-.347,.503,0],.29,.05,.24,0xffffff,dye,true)
  keepsakes(f,id)
  const lift=lever(w,f.group,[0,.561,.36],['Open the sea chest','Close the sea chest'],'hatch',5.58,'chest')
  return (dt:number)=>{hinge.rotation.x=-1.331*lift(dt)}
}

// A scrap from the upstairs loom protects the polished floor where
// shoes land. Bind both selvedges into the same cloth and trim batches.
function stepRug(f:Fittings,id:number){
  const [dark,main,pale,band]=f.palette
  const stairs=homeStairsPlan[id]
  // This lies on the hall floor outside the stair skirt. The short edge
  // finishes before the approach to the lowest step in both orientations.
  const x=Math.sign(stairs.topX)*.72,z=stairs.z+stairs.width/2+.009
  const p=(u:number,v:number,h=.009)=>V(x+(u-.5)*2.082,h,z+.682*v+.006*sin(PI*6*u))
  f.cloth.sheet(24,6,(u,v)=>p(u,v),(u,v)=>tint(0xffffff,.67+.21*sin(v*PI)+.06*cos(u*TAU*12)),
    (u,v)=>[u*6,v*2],true)
  for(const s of [-1,1]){
    const end=s===1?1:0
    f.paint.sheet(24,2,(u,v)=>p(u,end-s*.049*v,.012),(_,v)=>v===.5?band:dark,undefined,true)
    f.paint.sheet(3,1,(u,v)=>p(end-s*.028*u,v,.013),u=>u>0&&u<1?main:dark)
    for(let k=0;k<16;k++){
      const v=k/16+.008
      f.paint.sheet(1,1,(t,u)=>p(end+s*t*(.028+.004*cos(13*k)),v+u*.042,.008-.003*t),
        t=>t===0?band:k%4===1?main:pale)
    }
  }
}

// Kei is cutting a sail, Nao is pencilling a course. The work lies
// flat where it leaves the roller. A metal weight keeps the corner down.
function benchRoll(f:Fittings,x:number,map:boolean){
  const d=f.paint,[dark,main,,band,dye]=f.palette
  scroll(d,x,.52,-.139,.502,.087,map?flax:dye,map?main:band)
  const p=(u:number,v:number,h=0)=>V(x+.462*(u-.5),.524+h+.008*v**5,.27-.412*v)
  if(map){
    d.sheet(4,8,(u,v)=>p(u,v),(_,v)=>tint(flax,.94-.29*v*v))
    for(const i of [0,1]){
      d.sheet(1,5,(u,v)=>p(.041+.908*i+.01*u,.047+.91*v,.002),main)
      d.sheet(1,1,(u,v)=>p(.041+.918*u,.045+.9*i+.011*v,.002),main)
    }
    // A single island in loose watercolour contours. Curling foam at
    // the sea stacks and a group of red roofs mark the two landings.
    const wash=[0x41845a,0x79a751,0xd6df87,0xfdd392,0x205e62,0x8cbdb6]
    d.sheet(42,5,(u,v)=>{
      const a=TAU*u,w=[0,.49,.74,.86,.91,1][Math.round(v*5)]*
        (1+.147*sin(a*5)+.106*cos(9*a)+.046*sin(17*a))
      return p(.418+.274*w*sin(a)+.03*w*cos(3*a),.497+.21*w*cos(a),.0015)
    },(_,v)=>wash[Math.round(v*5)],undefined,true)
    for(const [cx,cy] of [[.446,.569],[.529,.542],[.498,.654]]){
      d.sheet(1,1,(u,v)=>p(cx+.063*(u-.5),cy+.062*v,.0023),flax)
      d.sheet(2,1,(u,v)=>p(cx+.093*(u-.5),cy+.044+.031*sin(PI*u)+.024*v,.0029),0xb84a31)
    }
    for(const [cx,cy] of [[.227,.496],[.258,.533],[.313,.487],[.317,.579],[.386,.479]]){
      d.sheet(6,2,(u,v)=>p(cx+.036*v*cos(TAU*u),cy+.049*v*sin(TAU*u),.0026),
        (_,v)=>v===1?0x295c52:0x659d54)
    }
    for(const [cx,cy] of [[.124,.637],[.695,.264],[.815,.217],[.72,.17],[.132,.247]])
      d.sheet(12,1,(u,v)=>p(cx+.103*u,cy+.009*cos(13*u)+.009*v,.0018),main)
    for(let i=0;i<10;i++)d.sheet(1,1,(u,v)=>{
      const a=(i+u*.64)/10
      return p(.127+.542*a,.409-.243*sin(PI*a)+.019*v,.004)
    },dye)
    // A compass with a split red-and-ivory needle.
    const c=p(.798,.588,-.001)
    d.stroke([c,c.clone().add(V(0,.023,0))],.066,dark,18,1)
    d.ring(c.clone().add(V(0,.025,0)),up,.063,.008,band,18,4)
    for(let i=0;i<16;i++){
      const a=TAU*i/16
      d.sheet(1,1,(u,v)=>{
        const r=.055-v*(i%4?.007:.018)
        return c.clone().add(V(r*cos(a+.047*u),.024,r*sin(a+.047*u)))
      },i%4?band:flax)
    }
    for(const s of [-1,1])lance(d,c.clone().add(V(0,.028,0)),c.clone().add(V(.025*s,.028,.045*s)),
      .012,[0,.002,0],up,s===1?dye:flax,s===1?dye:flax,3)
    d.egg(c.clone().add(V(0,.033,0)),[.009,.005,.009],gold,6,3)
  }else{
    f.cloth.sheet(8,8,(u,v)=>p(u,v),(_,v)=>tint(0xffffff,.97-.19*v),(u,v)=>[u*1.5,v])
    for(const s of [-1,1]){
      const c=p(.412+s*.103,.265,.014)
      d.ring(c,up,.041,.009,gold,14,4)
      const join=p(.496,.504,.016)
      d.beam(c.clone().add(V(-.017*s,0,-.036)),join,.018,.014,band)
      lance(d,join,p(.607-.044*s,.826,.015),.014,[.004*s,.002,0],up,dark,flax,4)
    }
    d.egg(p(.496,.504,.025),[.017,.01,.017],gold,7,3)
  }
}

// A low window settle is built between the two stair skirts. The cushion
// and drawers go under the lowest treads. The flowers face the high end.
// This entire space is already enclosed by the rail collision planes.
export function windowSettle(master:Fittings,id:number){
  const stair=homeStairsPlan[id],s=Math.sign(stair.topX-stair.bottomX)
  const f=new Fittings(master.group,id,[s*.72,0,stair.z+.222])
  const d=f.paint,t=f.wood,[dark,main,pale,band,dye]=f.palette
  const rail=(y:number,z:number,width:number,h:number,tone:Hue)=>
    t.beam([-1.233,y,z],[1.233,y,z],width,h,tone,up,.33)
  f.contact(0,0,0,1.53,.596,.66)
  rail(.282,-.28,.045,.404,root)
  rail(.101,0,.618,.066,cedar)
  rail(.481,0,.688,.078,honey)
  rail(.471,.344,.009,.014,band)
  for(const x of [-1.145,0,1.145]){
    t.beam([x,.042,0],[x,.447,0],.081,.606,cedar)
    t.beam([x,.037,-.3],[x,.037,.314],.149,.074,root)
    d.beam([x,.075,.303],[x,.443,.303],.044,.034,dark)
    for(const y of [.132,.401])tack(d,x,y,.32,.015,band)
    f.contact(x,0,0,.206,.408,.47)
  }
  pad(f,[-s*.57,.617,.012],.606,.099,.301,0xffffff,band,true,true)
  for(const q of [.31,.831]){
    const x=-s*q
    d.beam([x-.256,.288,.254],[x+.256,.288,.254],.094,.298,dark)
    d.beam([x-.229,.288,.301],[x+.229,.288,.301],.021,.241,main)
    for(const side of [-1,1]){
      // Cutwork rising from the ring's backplate.
      d.sheet(10,1,(u,v)=>[x+side*(.023+.177*u),.262+.088*u+.009*v-.037*sin(PI*u),.314],band)
      lance(d,[x+.094*side,.251,.314],[x+.147*side,.354,.314],.023,[0,.012,.004],[0,0,1],pale,band,3)
      lance(d,[x+.133*side,.278,.314],[x+.192*side,.235,.314],.02,[0,-.009,.005],[0,0,1],band,pale,3)
      tack(d,x+.199*side,.349,.312,.014,dye)
      d.sheet(1,1,(u,v)=>[x-.213+.426*u,.288+(.098+.005*v)*side,.313],band)
    }
    tack(d,x,.286,.312,.072,dark)
    d.ring([x,.268,.348],[0,0,1],.049,.009,band,16,4)
    d.egg([x,.313,.331],[.026,.026,.03],gold,8,4)
    tack(d,x,.313,.358,.012,dye)
  }
  // Stow an armful of the resident's everyday work in the open bay.
  if(id===1){
    for(let i=0;i<3;i++)ledger(d,s*(.568+.029*sin(5*i)),.134+i*.09,.049,[dye,main,dark][i],.781-i*.067,.09)
  }else if(id===2){
    for(let i=0;i<3;i++)pot(d,s*(.241+i*.33),.134,.09,.149,.221+.023*i,[dye,main,honey][i],band,14)
  }else{
    // Tangent rolls, with space between the top sheet and the underside
    // of the seat. Their centres are 16 cm apart on both diagonals.
    for(let i=0;i<3;i++)scroll(d,s*.572,.134+(i===2?.134:0),[.157,-.019,.069][i],.931-.077*i,.08,
      id===0?flax:[main,pale,dye][i],id===0?[main,dye,dark][i]:band)
  }
  const large=[.472,.416,.72,.566][id],height=[.362,.416,.287,.304][id]
  cuttings(d,s*.899,.52,-.06,.216,height,large,f.palette,id===1?pale:dye)
  f.contact(s*.899,.52,-.06,.292,.266,.69)
  f.contact(-s*.57,.52,.012,.692,.33,.65)
  f.contact(s*.572,.134,.056,.523,.244,.67)
  const x=s*.381
  if(id===1){
    ledger(d,x,.52,.075,dark,.455)
    ledger(d,x+.027,.606,.083,dye,.38)
    // The reply, folded and sealed for morning collection.
    d.beam([x-.127,.696,.085],[x+.181,.696,.085],.19,.009,flax)
    for(const s of [-1,1])d.sheet(1,1,(u,v)=>[x+.027+s*.154*u,.702,.098-.106*u+.006*v],honey)
    d.egg([x+.027,.706,.098],[.034,.008,.031],dye,11,4)
    d.ring([x+.027,.711,.098],up,.023,.003,band,10,3)
  }else if(id===2){
    pot(d,x,.52,.092,.148,.182,dye,band)
    sprig(d,x,.702,.092,.334,67,flax)
  }else benchRoll(f,x,id===0)
  f.contact(x,.52,.04,.307,.261)
  f.finish(master)
}

/** Furniture in house space. +Z faces the front door. House-specific
 * closures let an open book or unlit pearl survive trips to a neighbour. */
export function homeFurniture(w:World,id:number,block:Block,pearl?:T.Vector4,blockUpper:Block=()=>{}):Update{
  const master=new Fittings(w.root,id,[0,0,0])
  master.group.name='House fittings'
  windowSettle(master,id)
  stepRug(master,id)
  const plan=homePlans[id]
  const pieces:Fittings[]=[]
  const station=(key:keyof typeof plan,y:number,width:number,length:number)=>{
    const {x,z,yaw}=plan[key]
    const piece=new Fittings(master.group,id,[x,y,z],yaw)
    piece.group.name=key
    footprint(key==='bed'?blockUpper:block,plan[key],width,length)
    pieces.push(piece)
    return piece
  }
  const bench=station('desk',.862,1.319,.535)
  desk(bench,id)
  const work=workbench(w,id,bench)
  seat(station('seat',0,.263,.263),id)
  const shelf=station('cabinet',.784,1.248,.435)
  cabinet(shelf,id)
  const lamp=windowLamp(w,id,shelf)
  archive(station('archive',1.219,.744,.161),id)
  relief(station('relief',1.493,.712,.126),id)
  grove(station('plant',0,.291,.291),id)
  bed(station('bed',upperLevel,.797,1.334),id)
  const chest=seaChest(w,id,station('chest',0,.834,.442))
  for(const item of pieces)item.finish(master)
  const light=master.build(id,lamp.source)
  if(pearl)pearl.set(lamp.source.x,lamp.source.y,lamp.source.z,1)
  return animateFurniture(work,light,lamp,chest,pearl)
}

// Keep the packed furniture and its switches alive without retaining
// either the original Draw arrays or their temporary merged copies.
function animateFurniture(work:ReturnType<typeof workbench>,light:ReturnType<Fittings['build']>,
    lamp:ReturnType<typeof windowLamp>,chest:ReturnType<typeof seaChest>,pearl?:T.Vector4):Update{
  const apply=(dt:number)=>{
    const energy=lamp.update(dt)
    if(pearl)pearl.w=energy
    light(energy)
    work(dt)
    chest(dt)
  }
  apply(0)
  return (_,dt)=>apply(dt)
}
