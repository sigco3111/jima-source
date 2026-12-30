import * as T from 'three'
import {at,col,Draw,material,tint,V,type Hue} from './shape.ts'
import {clamp,mix,noise,random,smooth,TAU} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import {partitions,slabDepth,upperLevel,upperWindows} from './home-plan.ts'
import {homeStairs} from './home-stairs.ts'
import {houses} from './home-palette.ts'
import {homeLoft} from './home-loft.ts'
import type {World,Update} from './world.ts'

const {abs,cos,exp,floor,hypot,max,min,PI,pow,sin,sqrt}=Math
const ink=0x352132,brass=0xf4ba61,edge=0xffe5a4,ivory=0xfff0cd
type Pair=[number,number]
type Plane=(x:number,y:number,d?:number)=>T.Vector3

const dye=(a:Hue,b:Hue,k:number)=>col(a).lerp(col(b),clamp(k))
const spot=(x:number,y:number)=>exp(-x*x-y*y)
const bell=(x:number)=>sqrt(max(0,1-x*x))

// Each wall is authored from inside the house. Positive depth always
// advances into the room, even on the back face of the central arch.
function plane(cx:number,cz:number,nx:number,nz:number):Plane{
  return (x,y,d=0)=>V(cx+x*nz+d*nx,y,cz-x*nx+d*nz)
}

// Mipmapped fibres for the stained boards. Work in plank UV, bend the
// latewood around branch scars and close the grain at both tile edges.
let fibres:Uint8Array<ArrayBuffer>|undefined,filteredLight:Uint8Array<ArrayBuffer>|undefined
function boardPrint(){
  const w=512,h=256,data=fibres??new Uint8Array(w*h*4)
  const seed=random(124),knots=[[.194,.38,.95],[.587,.861,1.31],[.862,.147,.68]]
  if(!fibres)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=x/w,b=y/h
    const u=TAU*a,v=TAU*b
    let line=b+.019*sin(u+v)+.009*cos(3*u+2*v)+.003*sin(6*u-v),heart=0
    for(const [p,q,r] of knots){
      const ax=((a-p)-Math.round(a-p))*19/r
      const ay=((b-q)-Math.round(b-q))*8/r
      if(ax*ax+ay*ay>9)continue
      const d=sqrt(ax*ax+ay*ay)
      line+=.13*ay*exp(-d*d)
      heart+=exp(-d*d*4)*.33+.117*exp(-16*(d-.74)**2)
    }
    const grit=cos(TAU*line*31+.9*sin(v*7)+.24*cos(u*5))
    const f=.836+.045*sin(TAU*line*13)+.034*sin(TAU*line*49+sin(u*2))
      +.034*cos(line*TAU*7)-.119*pow(.5+.5*grit,6)+.094*(seed()-.5)-heart
    const j=(x+w*y)*4
    data[j]=clamp(f+.07)*255;data[j+1]=clamp(f)*255;data[j+2]=clamp(f-.025)*255;data[j+3]=255
  }
  fibres=data
  const tex=new T.DataTexture(data,w,h)
  tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}
export function homeShell(w:World,id:number,shade?:{value:number}):Update{
  id=clamp(floor(id),0,3)
  const c=houses[id],seed=random(754+id*217)
  const root=at(w.root)
  root.name=c.name+' · grown shell'
  const cedar=new Draw(),wood=new Draw(),finish=new Draw(),rice=new Draw(),lamps=new Draw(),luster=new Draw()
  const front=plane(0,4.4,0,-1),rear=plane(0,-4.4,0,1)
  const screens=partitions[id]
  const cap=upperLevel-slabDepth
  const oak=col(c.oak),dark=col(c.dark),pale=col(c.pale),satin=col(c.wall)
  const nib=(map:Plane,a:Pair,b:Pair,y:number,breadth:number,h:number,tone:Hue,g=wood)=>{
    g.beam(map(a[0],a[1],y),map(b[0],b[1],y),breadth,h,tone,map(0,0,1).sub(map(0,0)),.23)
  }
  const bar=(map:Plane,x0:number,x1:number,y:number,d:number,width:number,depth:number,hue:Hue,g=wood)=>
    nib(map,[x0,y],[x1,y],d,width,depth,hue,g)
  const post=(map:Plane,x:number,lo:number,hi:number,d:number,width:number,depth:number,hue:Hue,g=wood)=>
    nib(map,[x,lo],[x,hi],d,width,depth,hue,g)
  function tendril(map:Plane,path:Pair[],d:number,r:number|number[],hue:Hue,g=wood,n=8){
    g.stroke(path.map(([u,v])=>map(u,v,d)),r,hue,n,Math.max(7,path.length*3),.84)
  }
  // A shell shaving has thickness along the midrib. The two faces catch
  // different values, keeping even a tiny inlay legible in raking light.
  function inlay(map:Plane,a:Pair,b:Pair,d:number,size:number,bend:number,base:Hue,tip:Hue,g=finish){
    const x=b[0]-a[0],y=b[1]-a[1],k=1/hypot(x,y)
    const flat=g===rice
    g.sheet(4,8,(u,v)=>{
      const spread=pow(max(0,sin(v*PI)),.74)
      const cross=(2*u-1)*spread*size+bend*4*v*(1-v)
      // The lip turns into the substrate, including at the narrow tip.
      const lift=flat?0:size*.31*(1-abs(2*u-1))*spread-.007*abs(2*u-1)
      return map(a[0]+x*v-y*k*cross,a[1]+y*v+x*k*cross,d+lift)
    },(u,v)=>tint(dye(base,tip,v),u===.5?1.14:u<.5?.81:.99))
  }
  function stud(map:Plane,x:number,y:number,d:number,r:number,to:Hue=brass,g=finish){
    const n=map(0,0,1).sub(map(0,0))
    const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),n)
    g.egg(map(x,y,d),[r,r,r*.46],(u,v)=>tint(to,.52+.63*v+.27*spot((u-.45)*7,(v-.72)*8)),r<.042?8:16,r<.042?5:9,q)
  }
  function hoop(map:Plane,x:number,y:number,d:number,rx:number,ry:number,r:number,hue:Hue,g=finish,steps=64){
    const path=Array.from({length:steps+1},(_,i)=>map(x+rx*cos(i*TAU/steps),y+ry*sin(i*TAU/steps),d))
    g.stroke(path,r,hue,8,steps,1,false)
  }

  function seal(map:Plane,x:number,y:number,d:number,r:number){
    stud(map,x,y,d,r,c.deep)
    const z=d+r*.439
    hoop(map,x,y,d+.21*r,.894*r,.894*r,.059*r,brass,finish,36)
    hoop(map,x,y,d+.297*r,.754*r,.754*r,.019*r,edge,finish,32)
    const count=[8,12,5,6][id]
    const mount:Plane=(u,v,q=0)=>map(u,v,d+.463*r*bell(hypot(u-x,v-y)/r)+q)
    for(let i=0;i<count;i++){
      const a=i/count*TAU+PI/2
      const height=id===0?(i%2?.454:.847):id===1?.702:.713
      inlay(mount,[x+.11*r*cos(a),y+.11*r*sin(a)],[x+r*height*cos(a),y+r*height*sin(a)],
        .0006,r*(id===2?.202:id===1?.061:.114),id===2?.122*r:id===3?-.147*r:0,id===0&&i===0?c.lining:i%2?brass:c.opal,id===0&&i===0?0xff9874:ivory)
    }
    stud(map,x,y,z+.018*r,.203*r,c.lining)
    stud(map,x,y,z+.116*r,.116*r,ivory,lamps)
  }

  function wainscot(map:Plane,l:number,r:number){
    const count=Math.max(1,Math.round((r-l)/.226))
    for(let j=0;j<count;j++){
      const a=mix(l,r,j/count),b=mix(l,r,(j+1)/count),offset=seed()
      const dye0=dye(c.deep,c.rail,.67+seed()*.32)
      wood.sheet(5,5,(u,v)=>map(mix(a,b,u),v*1.014,(u===0||u===1)?-.008:.001),
        (u,v)=>tint(dye0,(.47+.48*sin(PI*v)+v*.15)*(u===0||u===1?.56:u===.2?1.16:1)),
        (u,v)=>[v*.43+offset,u*.236+offset])
    }
    bar(map,l,r,.078,.017,.166,.058,dark)
    bar(map,l,r,.185,.015,.048,.043,pale)
    bar(map,l,r,.95,.012,.137,.054,dark)
    bar(map,l,r,1.011,.029,.073,.073,oak)
    bar(map,l,r,.916,.047,.016,.014,brass,finish)
    bar(map,l,r,.235,.003,.022,.018,c.deep,finish)
  }

  function silk(map:Plane,l:number,r:number,lo:number,hi:number){
    if(r<=l||hi<=lo)return
    const n=max(4,Math.ceil((r-l)*6)),m=max(3,Math.ceil((hi-lo)*6))
    finish.sheet(n,m,(u,v)=>map(mix(l,r,u),mix(lo,hi,v)),(u,v)=>{
      const x=mix(l,r,u),y=mix(lo,hi,v)
      const pigment=noise(x*1.37,y*1.33)*.087
      const shadow=1-.217*exp(-10*(hi-y))-.19*exp(-11*(y-lo))-.232*exp(-8*min(r-x,x-l))
      return tint(satin,(.85+pigment+.15*sin(PI*v))*shadow)
    })
  }
  function bulkhead(map:Plane,l:number,r:number,filled=true){
    // Stop the skirting inside the jamb. End caps exactly in its plane
    // would sparkle as the visitor looked along the passage.
    wainscot(map,l>0?l+.043:l,r<0?r-.043:r)
    if(filled)silk(map,l,r,1.011,cap)
    bar(map,l,r,cap-.057,.021,.118,.069,c.rail)
    bar(map,l,r,cap-.102,.042,.052,.095,oak)
    bar(map,l,r,cap-.072,.065,.013,.022,brass,finish)
  }

  // Recessed layers, from the pale horizon to the reeds printed on
  // the paper itself. They separate gently as the visitor walks past.
  function windowLight(map:Plane,centre:number,wide:number,base:number,end:number,back:boolean){
    const l=centre-wide,r=centre+wide,height=end-base
    const offset=seed()*10
    const image=(u:number,v:number,d:number)=>map(mix(l,r,u),base+v*height,d)
    rice.sheet(28,16,(u,v)=>image(u*1.036-.018,v*1.052-.026,-.263),(u,v)=>{
      const deep=smooth(.29,1,v),flock=spot((u-.58)/.54,(v-.535)/.17)
      const glow=.246*flock+.091*noise(u*8,v*6)
      const cold=dye(0xffedbb,c.sky,deep)
      return cold.multiplyScalar((1.15+glow)*(.87+.13*sin(u*PI)))
    })
    // The maker paints the local headlands on the back layers of the
    // screen. Near reeds sit on a separate leaf of washi at the sill.
    const horizon=.401
    const disk=(u:number,v:number,r:number,d:number,tone:Hue)=>{
      const scale=height/(2*wide)
      lamps.sheet(32,1,(s,t)=>image(u+scale*(2*s-1)*r,v+(2*t-1)*r*bell(2*s-1),d),tone)
      luster.sheet(36,9,(s,t)=>image(u+scale*r*3.105*t*cos(TAU*s),v+r*3.105*t*sin(TAU*s),d-.0028),
        (_,t)=>tint(0xffecbc,.41*exp(-6.71*t*t)*(1-t)))
    }
    const mark=(u:number,v:number,span:number,h:number,d:number,tone:Hue)=>{
      rice.sheet(7,1,(s,t)=>image(u+span*(s-.5),v+h*(2*t-1)*bell(2*s-1)*(.83+.17*sin(s*11)),d),tone)
    }
    const sunX=back?[.579,.656,.361,.639][id]:.553+.21*(seed()-.5)
    if(back)disk(sunX,.649,.079,-.253,0xfffccf)
    // Pinpricks in the back sheet and flecks of pearl on the water.
    // They share the lamps' wash, nearly invisible until blue hour.
    const pin=random(813+floor(123*offset))
    for(let j=0;j<(back?29:19);j++){
      const x=.04+.92*pin(),y=.618+.346*pin(),w=.0028+.0041*pin()
      if(back&&hypot((x-sunX)*1.61,y-.649)<.106)continue
      const tone=pin()>.39?0xfff0b1:0xcbedff
      luster.sheet(8,2,(u,v)=>image(x+w*v*cos(u*TAU),y+w*v*sin(u*TAU)*2*wide/height,-.259),
        (_,v)=>tint(tone,.538*(1-v)*(1-v)))
    }
    for(let i=0;i<5;i++){
      const x=.209+seed()*.59,y=.67+seed()*.237
      const w=.085+seed()*.128
      rice.sheet(26,1,(s,t)=>{
        const r=bell(2*s-1)*(.012+.031*spot((s-.53)/.15,0)+.017*spot((s-.326)/.109,0))
        return image(x+w*(s-.5),y+r*(t-.159),-.248+.0017*i)
      },0xfff1d6)
    }
    for(let i=0;i<3;i++){
      const relief=(u:number)=>{
        const ridge=(.087+.066*noise(u*5+i,offset+i)+.033*noise(u*14,offset+i)+.011*noise(u*35,offset))
        const bank=.119*spot((u-.17-.63*(i%2))/.182,0)
        const gap=back?spot((u-.518)/.184,0):spot((u-.713)/.253,0)
        return max(.002,(ridge+bank+.025-i*.036)*(1-.718*gap))
      }
      const tone=dye(c.shade,ivory,[.62,.419,.236][i])
      rice.sheet(88,2,(u,v)=>image(u,horizon+relief(u)*v,-.234+.009*i),
        (u,v)=>tint(tone,1.153-.17*v+.063*noise(33*u,offset)))
    }
    rice.sheet(37,10,(u,v)=>image(u,v*(horizon+.006),-.211),
      (u,v)=>dye(c.shade,0xfff2bd,.426*v+.26*spot((u-sunX)/.083,(v-1)/.52)).multiplyScalar(.916+.08*noise(u*12,v*16)))
    if(back)for(let j=0;j<12;j++){
      const v=j/12,x=sunX+(.072+.064*v)*(pin()-.5),y=.39-.171*v
      const span=.023+.036*pin(),h=.0031+pin()*.0037
      luster.sheet(8,2,(s,t)=>image(x+span*(s-.5),y+h*(2*t-1)*bell(2*s-1),-.2098),
        (s,t)=>tint(0xffecba,.281*(1-v)*(t===.5?1:0)*sin(s*PI)))
    }
    for(let i=0;i<(back?73:34);i++){
      const x=.079+.841*seed(),y=.116+.26*seed(),glint=spot((x-sunX)/.111,(y-.343)/.2)
      mark(x,y,.014+.077*seed(),.0018+.0034*seed(),-.2085+.00024*i,dye(c.shade,0xffe9ac,.074+glint*.773+seed()*.186))
    }
    if(back){
      const spotX=[.432,.356,.413,.464][id]
      const island=(x:number)=>.362+(.069*spot((x-spotX)/.118,0)+.051*spot((x-.31)/.19,0))*(1+.16*noise(x*70,0))
      if(id===1||id===2){
        rice.sheet(55,1,(u,v)=>image(.6*u,mix(.361,island(.6*u),v),-.188),c.shade)
      }
      const silhouette=dye(c.deep,c.shade,.52)
      const stroke=(path:Pair[],radius:number|number[],tone:Hue,d=-.156)=>{
        rice.stroke(path.map(([x,y])=>image(x,y,d)),radius,tone,5,max(5,path.length*2))
      }
      const blade=(x:number,y:number,u:number,v:number,size:number,curve:number,tone:Hue,d=-.14)=>{
        inlay(map,[mix(l,r,x),base+y*height],[mix(l,r,u),base+v*height],d,size,curve,tone,dye(tone,ivory,.149),rice)
      }
      if(id===1){
        const x=spotX
        stroke([[x,.426],[x,.511],[x-.005,.597]],[.081,.046,.026],silhouette)
        stroke([[x-.033,.586],[x+.024,.586]],.019,silhouette)
        stroke([[x-.029,.623],[x-.003,.647],[x+.019,.623]],[.011,.024,.009],silhouette)
        stroke([[x-.018,.586],[x-.019,.626]],.008,silhouette)
        stroke([[x+.007,.586],[x+.007,.626]],.008,silhouette)
        disk(x-.006,.608,.018,-.148,0xffea9a)
        for(let j=0;j<5;j++)mark(x,.344-.012*j,.043-.0041*j,.0027,-.159,0xffdb78)
      }else if(id===2){
        for(let j=0;j<4;j++){
          const x=.263+j*.058,y=.55+seed()*.103
          stroke([[x-.009,island(x)-.021],[x+.008,.493],[x-.007,y]],[.024,.02,.009],silhouette)
          for(let i=0;i<6;i++){
            const k=(i-2.5)*.024
            blade(x-.007,y-.015,x+k,y+.039+.027*cos(k*39),.024,-k*.55,i%2?c.shade:silhouette)
          }
        }
      }else{
        for(let j=0;j<(id===0?2:3);j++){
          const x=spotX+j*.093,y=.294+.039*j,h=(id===3?.206:.126)*(1-.28*j)
          const hull=.506*h
          stroke([[x-hull*.59,y+.008],[x,y],[x+hull*.51,y+.008]],[.005,.017,.006],silhouette)
          stroke([[x,y],[x-.005,y+h]],.0047,silhouette)
          blade(x-.005,y+h,x-hull*.47,y+.028,h*.195,.024,ivory)
          blade(x+.001,y+.81*h,x+hull*.277,y+.023,h*.116,-.016,j===0?0xe06d43:0xffcc76)
          mark(x,y-.017,hull,.0038,-.151,0xffeda8)
        }
      }
      for(let j=0;j<5;j++){
        const x=.328+j*.063+.04*seed(),y=.69-.033*j+.066*seed()
        stroke([[x-.013,y+.004],[x-.006,y+.007],[x,y],[x+.006,y+.011],[x+.014,y+.013]],[.001,.004,.006,.004,.001],silhouette)
      }
    }
    const ink1=dye(c.shade,c.deep,.15),ink2=dye(c.shade,ivory,.21)
    for(const side of [-1,1]){
      for(let j=0;j<(back?6:4);j++){
        const a=side===1?r:l
        const x=a-side*(.048+seed()*.249)
        const h=base+.246+seed()*(j===0?.997:.515)
        const tx=x-side*(.062+seed()*.258)
        inlay(map,[x,base],[tx,h],-.096+.002*j,.04+seed()*.053,side*.078,ink1,ink2,rice)
      }
    }
    // Four deep returns occlude the painting cleanly from acute angles.
    for(const s of [-1,1]){
      wood.sheet(2,8,(u,v)=>map(centre+s*wide,mix(base,end,v),-.263*u),u=>tint(oak,.86+.28*u))
      wood.sheet(9,2,(u,v)=>map(mix(l,r,u),s<0?base:end,-.263*v),(_,v)=>tint(pale,1-.33*v))
    }
  }
  const backWidth=upperWindows[id].rear
  // Fit the glazing to the room's work. The painted headland and its
  // horizon stay behind the lead, with an uninterrupted view at eye level.
  function backLight(map:Plane,w:number,lo:number,hi:number){
    const outer=(path:Pair[])=>{
      tendril(map,path,-.018,.059,dark,wood)
      tendril(map,path,.023,.028,pale,cedar)
      tendril(map,path,.049,.009,brass,finish,6)
    }
    if(id===0){
      // A fluted nacre fan. The copper bindings tie the shallow arch
      // to the sill like battens on a shell being mended.
      const curve=(t:number):Pair=>[w*(2*t-1),hi-.669+.555*sin(PI*t)+.062*sin(9*PI*t)]
      const outline=Array.from({length:37},(_,j)=>curve(j/36))
      outer(outline)
      rice.sheet(72,4,(u,v)=>{
        const [x,h]=curve(u)
        return map(x,mix(h,hi,v),-.073)
      },(u,v)=>dye(c.opal,c.deep,.17+.29*v+.155*cos(u*18*PI)))
      for(let i=1;i<9;i++){
        const p=curve(i/9)
        nib(map,p,[p[0]*1.12,hi],-.017,.027,.027,c.deep)
        stud(map,...p,.052,.034,i===4||i===5?c.lining:edge)
      }
      for(const s of [-1,1]){
        const x=s*(w-.55)
        post(map,x,lo,curve(.55/(2*w))[1],-.018,.082,.09,dark)
        post(map,x,lo,curve(.55/(2*w))[1],.024,.027,.023,pale,cedar)
        for(let j=0;j<5;j++){
          const h=lo+.229+j*.236
          bar(map,x,w*s,h,-.027,.022,.027,oak)
        }
        outer([[s*w,lo+.701],[x,lo+.34],[s*.788,lo+.106],[s*.438,lo]])
      }
    }else if(id===1){
      // A chamfered lantern room. Amber prisms sit outside the clear
      // watch opening so neither the island beacon nor its light is cut.
      const mid=(lo+hi)*.5
      for(const s of [-1,1]){
        const frame:Pair[]=[[s*.707,lo],[s*1.208,mid-.541],[s*1.208,mid+.541],[s*.707,hi]]
        for(let j=1;j<frame.length;j++){
          nib(map,frame[j-1],frame[j],-.006,.114,.081,c.deep)
          nib(map,frame[j-1],frame[j],.036,.025,.021,brass,finish)
        }
        for(let j=0;j<frame.length;j++){
          const p=frame[j]
          stud(map,...p,.042,.069,dark)
          stud(map,...p,.074,.041,c.opal)
        }
        for(const k of [-1,1]){
          nib(map,[s*1.208,mid+k*.541],[s*w,mid+k*.736],-.018,.038,.046,c.dark)
          nib(map,[s*1.208,mid+k*.541],[s*1.441,mid+k*(hi-mid)],-.021,.04,.041,c.dark)
          rice.sheet(6,2,(u,v)=>map(s*mix(1.208,w,u),mid+k*mix(.541+.195*u,hi-mid,v),-.077),
            (u,v)=>dye(0xe79030,ivory,.15+.36*sin(PI*u)+.28*v))
        }
        post(map,1.427*s,mid-.64,mid+.64,-.024,.035,.041,c.deep)
        for(const y of [mid-.294,mid,mid+.294])bar(map,1.21*s,s*w,y,-.017,.025,.032,c.dark)
      }
    }else if(id===2){
      // Three bays grow from alternating rootstocks. Keep the two
      // overhanging leaves above the horizon of the middle bay.
      for(const s of [-1,1]){
        const root=s*1.015
        outer([[root,lo],[s*.99,1.684],[s*.971,2.214],[s*.662,2.757],[0,hi]])
        outer([[s*.982,2.067],[s*1.129,2.514],[s*1.41,2.877],[s*1.746,hi]])
        outer([[s*w,2.089],[s*2.327,2.53],[s*2.091,2.89],[s*1.746,hi]])
        post(map,s*1.746,lo,hi,-.021,.029,.03,c.deep)
        bar(map,root,s*w,1.516,-.019,.041,.05,oak)
        for(const k of [-1,1])for(let j=0;j<3;j++){
          const y=1.76+j*.19
          inlay(map,[s*1.746,y],[s*(1.746+k*(.392-.06*j)),y+.218],-.04,.097,k*s*.066,c.rail,c.opal,rice)
        }
        const twig:Pair[]=[[s*w,lo],[s*2.376,1.598],[s*2.178,1.932],[s*1.852,2.075]]
        tendril(map,twig,.014,[.035,.025,.02,.008],c.rail,finish)
        for(const [x,y] of twig.slice(1)){
          for(let j=0;j<5;j++){
            const a=TAU*j/5+.4
            inlay(map,[x,y],[x+.098*cos(a),y+.098*sin(a)],.027,.037,.011,c.lining,ivory)
          }
          stud(map,x,y,.045,.032,brass)
        }
      }
      stud(map,0,hi-.06,.035,.091,c.deep)
      inlay(map,[0,hi-.05],[0,hi-.35],.063,.077,0,brass,c.opal)
    }else{
      // Rolled scraps of sailcloth catch the southerly light. The line
      // returns to the block and turns downward to meet the low cleat.
      for(const s of [-1,1]){
        const x=1.529*s
        post(map,x,lo,hi,-.018,.079,.086,dark)
        post(map,x,lo,hi,.021,.026,.018,c.pale,cedar)
        for(let j=1;j<4;j++)bar(map,x,w*s,mix(lo,hi,j/4),-.022,.04,.038,c.dark)
        const edgeAt=(u:number)=>hi-.086-.493*sin(.64*PI*u)-.229*sin(PI*u)
        const cloth=(u:number,v:number)=>map(s*mix(.34,w,u),mix(hi,edgeAt(u),v),.044+.039*sin(PI*v)-.018*cos(7*PI*u))
        finish.sheet(27,5,cloth,(u,v)=>tint(dye(0xf2b775,ivory,v),.78+.149*cos(7*PI*u)+.061*sin(PI*v)))
        for(const v of [.86,.996])finish.stroke(Array.from({length:14},(_,i)=>cloth(i/13,v).add(V(0,0,.006))),
          v<.9?.013:.023,v<.9?c.lining:c.deep,6,24)
        stud(map,s*.369,hi-.095,.072,.085,dark)
        stud(map,s*.369,hi-.095,.105,.043,brass)
        tendril(map,[[s*.369,hi-.095],[s*.986,hi-.674],[x,hi-.976],[x,lo+.183]],.067,.011,brass,finish,6)
        bar(map,x-.105,x+.105,lo+.183,.081,.044,.056,oak)
      }
    }
  }

  function lattice(map:Plane,centre:number,back=false){
    const wide=back?backWidth:1.21,base=back?1.08:1.13,end=back?3.163:3.055,l=centre-wide,r=centre+wide
    // The exterior stiles project into the wall pocket. Keep the deepest
    // paper layer within 18 cm of the room face, in front of those uprights.
    windowLight((x,y,d=0)=>map(x,y,d*.68),centre,wide,base,end,back)
    const mid=.5*(base+end)
    for(const x of [l,r]){
      post(map,x,base-.073,end+.105,.009,.143,.142,dark)
      post(map,x,base-.035,end+.045,.058,.095,.053,oak)
      post(map,x,base-.014,end+.027,.085,.025,.015,pale,cedar)
      const s=x===l?1:-1
      post(map,x+s*.085,base+.02,end-.025,.017,.024,.036,brass,finish)
    }
    bar(map,l-.138,r+.138,base-.02,.041,.104,.186,oak)
    bar(map,l-.108,r+.108,base-.062,.098,.041,.044,pale,cedar)
    bar(map,l-.115,r+.115,end+.039,.025,.156,.137,oak)
    bar(map,l-.135,r+.135,end+.114,.038,.032,.121,dark)
    bar(map,l-.064,r+.064,end-.038,.06,.031,.036,brass,finish)
    if(back){backLight(map,wide,base,end);return}
    // Only the upper registers change shape. The roller and its reach
    // remain fixed on the left front light in all four houses.
    const pane=[.744,.81,.79,.68][id]*wide
    for(const side of [-1,1]){
      const x=centre+side*pane
      post(map,x,base,end,-.052,.06,.068,c.dark)
      post(map,x,base,end,-.014,.02,.017,pale,cedar)
      const count=[5,7,4,3][id]
      for(let i=1;i<count;i++)bar(map,x,centre+side*wide,mix(base,end,i/count),-.042,.028,.027,oak)
      if(id===2){
        tendril(map,[[x,mid+.11],[centre+side*.764,mid+.53],[centre+side*.41,end-.13],[centre,end]],-.023,.039,oak)
        inlay(map,[x,mid+.18],[x-side*.317,mid+.441],-.013,.078,-side*.038,c.rail,c.opal,rice)
      }else{
        if(id!==3)post(map,centre+side*pane*.48,base,end,-.053,.028,.038,oak)
        for(const d of id===3?[.48]:id===1?[.28,.356]:[.18,.25])
          nib(map,[x,end-d],[x-side*d,end],-.007,.024,.024,c.dark)
      }
    }
    for(const v of id===2?[.162]:id===3?[.228,.84]:[.174,.765,.875])
      bar(map,centre-pane,centre+pane,mix(base,end,v),-.034,v===.875?.024:.035,.039,oak)
    const k=centre+(.5-seed())*.23
    post(map,k,base,end,-.009,.051,.059,dark)
    bar(map,k-.035,k+.035,mid-.194,.025,.208,.032,c.deep,finish)
    stud(map,k,mid-.17,.041,.022,brass)
  }
  for(const side of [-1,1]){
    const map=plane(3.6*side,0,-side,0)
    // Terminate the side rails inside the corner posts. Running them
    // right up to the wall coincides with the end rails on both storeys.
    bulkhead(map,-4.347,4.347,false)
    for(const z of [-2.22,2.22]){
      silk(map,z-1.21,z+1.21,1.01,1.13)
      silk(map,z-1.21,z+1.21,3.055,cap)
      lattice(map,z)
    }
    for(const [a,b] of [[-4.4,-3.43],[-1.01,1.01],[3.43,4.4]])silk(map,a,b,1.01,cap)
    for(const z of [-4.347,-3.603,-.821,.821,3.603,4.347]){
      post(map,z,.091,cap,.02,.116,.116,oak)
      post(map,z,.189,3.336,.079,.028,.016,pale,cedar)
      for(const y of [1.045,3.199])bar(map,z-.077,z+.077,y,.048,.087,.076,c.deep)
    }
  }
  bulkhead(rear,-3.6,3.6,false)
  for(const s of [-1,1]){
    silk(rear,s<0?-3.6:backWidth,s<0?-backWidth:3.6,1.011,cap)
    post(rear,s*2.78,.12,cap,.024,.149,.122,oak)
  }
  silk(rear,-backWidth,backWidth,1.011,1.08)
  silk(rear,-backWidth,backWidth,3.163,cap)
  lattice(rear,0,true)


  // A section taken normal to the arch. Several continuous laminations
  // wrap from one foot to the other, so the exposed end grain turns into
  // longitudinal grain all along the soffit, including above the door.
  function frame(map:Plane,door:boolean,throat:boolean){
    const span=door?.982:1.237
    const spring=door?2.02:2.047
    const rise=door?.527:.82
    const peak=door?.059:.025
    const curve=(angle:number,offset:number):Pair=>[
      -(span+offset)*cos(angle),spring+(rise+offset)*sin(angle)+peak*pow(1-abs(cos(angle)),2.4)]
    const arch=(t:number,offset:number):Pair=>{
      if(t<.25)return [-span-offset,t*spring*4]
      if(t>.75)return [span+offset,(1-t)*spring*4]
      return curve((t-.25)*TAU,offset)
    }
    finish.sheet(56,4,(u,v)=>{
      const [x,y]=curve(PI*u,0)
      return map(x,mix(y,cap,v))
    },(u,v)=>tint(satin,.54+.36*v+.055*cos(TAU*u)))
    if(throat){
      wood.sheet(112,2,(u,v)=>{
        const [x,y]=arch(u,0)
        return map(x,y,-.16*v)
      },(u,v)=>tint(oak,.56+.15*sin(u*PI)+.16*abs(2*v-1)),(u,v)=>[u*2.1,v*.14])
    }
    const course=(lo:number,hi:number,start:number,end:number,a:Hue,b:Hue,g=wood)=>{
      g.sheet(112,1,(u,v)=>{
        const [x,y]=arch(u,mix(lo,hi,v))
        return map(x,y,mix(start,end,v))
      },(u,v)=>tint(v?b:a,.83+.167*sin(PI*u)),(u,v)=>[u*2.68,mix(lo,hi,v)*.83+.031])
    }
    course(0,0,0,.067,dark,oak)
    course(0,.029,.067,.094,pale,edge,cedar)
    course(.029,.061,.094,.095,pale,oak)
    course(.061,.074,.095,.071,dark,dark)
    course(.074,.107,.071,.118,oak,pale)
    course(.107,.131,.118,.135,pale,ivory,cedar)
    course(.131,.151,.135,.123,pale,oak)
    course(.151,.21,.123,.089,id===0?c.lining:c.rail,c.deep,finish)
    course(.21,.221,.089,.096,edge,brass,finish)
    course(.221,.253,.096,.053,oak,dark)
    course(.253,.287,.053,-.008,dark,ink)
    for(const s of [-1,1]){
      // Keep the foot and brass bands entirely outside the clear opening.
      const x=s*(span+(door?.153:.138))
      post(map,x,.014,.37,.084,.292,.163,dark)
      for(const [j,y] of [.081,.344,.409,1.036,2.029].entries()){
        const z=j<=1?.129:.107
        bar(map,x-.153,x+.153,y,z,j<=2?.057:.041,j<2?.106:.092,j===3?c.lining:c.deep,finish)
        bar(map,x-.14,x+.14,y+.019,z+(j<=1?.054:.047),.014,.01,brass,finish)
        stud(map,x,y,z+(j<=1?.057:.049),.019,ivory)
      }
      const count=[7,13,6,5][id]
      for(let j=0;j<count;j++){
        const angle=PI*(.065+.369*j/(count-1))
        const [u,y]=curve(s>0?PI-angle:angle,.18)
        stud(map,u,y,.107,j%2?.012:.018,j%2?c.opal:brass)
      }
    }
  }
  // The living spandrels fork out of each post. Veneer, amber and shell
  // all follow the same centreline instead of separate floating ornaments.
  function crown(map:Plane,s:number,door:boolean){
    const anchor=door?1.19:1.47
    const p:Pair[]=[[anchor,.303],[anchor+.066,1.032],[anchor+.112,1.895],
      [anchor+.231,2.361],[anchor+.677,2.94],[2.74,3.19],[3.519,3.313]]
    if(id===1){p[3][0]-=.038;p[4][0]-=.222;p[4][1]+=.142}
    if(id===2){p[3][0]+=.035;p[4][0]+=.086;p[5][1]-=.054}
    if(id===3){p[4][1]-=.146;p[5][1]-=.168}
    const path=p.map(([x,y])=>[x*s,y] as Pair)
    tendril(map,path,.015,[.063,.098,.131,.151,.114,.084,.032],dark,wood,14)
    tendril(map,path,.081,[.041,.045,.076,.103,.086,.046,.011],oak,wood,12)
    const tracing=p.map(([x,y],i)=>map(x*s,y,[.115,.117,.142,.167,.151,.12,.087][i]))
    cedar.stroke(tracing,[.009,.018,.025,.019,.013,.01,.003],pale,7,28)
    const scroll:Pair[]=[[anchor+.075,1.672],[anchor+.182,2.121],[anchor+.453,2.408],
      [anchor+.843,2.555],[anchor+1.115,2.435],[anchor+1.166,2.239],
      [anchor+1.013,2.107],[anchor+.866,2.164],[anchor+.853,2.28]]
    const curl=scroll.map(([x,y])=>[x*s,y] as Pair)
    tendril(map,curl,.012,[.061,.103,.091,.069,.054,.042,.03,.02,.009],oak,wood,11)
    const lx=s*(anchor+.928),ly=2.246
    // The living light sits in a fluted, wall-mounted nacre socket.
    stud(map,lx,ly,.028,.126,c.deep)
    hoop(map,lx,ly,.072,.092,.092,.014,brass,finish,26)
    stud(map,lx,ly,.09,.079,0xffad4c,lamps)
    stud(map,lx,ly,.118,.041,0xffe8a0,lamps)
    luster.sheet(24,9,(u,v)=>map(lx+.634*v*cos(u*TAU),ly+.741*v*sin(u*TAU),.002),
      (u,v)=>tint(0xff9a42,.51*exp(-5.8*v*v)*(1-v)))
    for(let j=0;j<4;j++){
      const angle=-.38-j*.417
      const x=cos(angle),y=sin(angle)
      const radius=.207+.049*sin(j*1.12)
      inlay(map,[lx+s*.092*x,ly+.092*y],[lx+s*radius*x,ly+radius*y],.0015,.025,-s*.014,c.rail,pale)
    }
    // Growth ridges open like a fan toward the roof.
    const axis=new T.CatmullRomCurve3(path.map(([x,y])=>V(x,y)))
    for(let j=0;j<9;j++){
      const t=.412+.048*j
      const base=axis.getPoint(t),tan=axis.getTangent(t)
      const k=j%2?1:-1,sz=.193+.17*sin(j*.48)
      const dx=sz*(tan.x*.88+k*s*tan.y),dy=sz*(tan.y*.88-k*s*tan.x)
      const tip:Pair=[base.x+dx,base.y+dy]
      inlay(map,[base.x,base.y],tip,.006,.052+.023*sin(j*.27),k*s*.052,
        j%3===0?c.lining:c.rail,j%3===0?pale:c.opal)
    }
    const vine:Pair[]=[[anchor+.07,2.115],[anchor+.068,2.552],[anchor-.099,2.958],[anchor-.519,3.123],[.021,3.216]]
    const swept=vine.map(([x,y])=>[x*s,y] as Pair)
    tendril(map,swept,.019,[.063,.061,.072,.044,.022],c.rail,finish)
    tendril(map,swept,.058,[.02,.022,.019,.015,.008],brass,finish)
    // Each maker works the lintel differently. Chart dividers trace
    // soundings, beacon ribs open radially, and the garden sprig hangs
    // from the branch itself. Keep the wall below clear for the craft.
    if(id===0){
      for(const j of [3,5,7]){
        const q=axis.getPoint(.404+.053*j)
        stud(map,q.x,q.y,.132,.044,c.lining)
        stud(map,q.x,q.y,.152,.022,ivory)
      }
    }else if(id===1){
      for(let j=0;j<7;j++){
        const t=j/6
        const base:Pair=[s*(anchor+.124+t*.095),2.512+t*.122]
        const tip:Pair=[s*(anchor+.299+t*.275),3.227-.522*t]
        inlay(map,base,tip,.004,.025,.022*s,c.lining,j%2?brass:edge)
      }
    }else if(id===2){
      const b=anchor+.814
      tendril(map,[[s*(b+.41),3.177],[s*(b+.66),3.127],[s*(b+.786),2.946],
        [s*(b+.733),2.694],[s*(b+.804),2.534]],.008,[.028,.027,.019,.013,.007],c.deep,finish)
      for(let j=0;j<6;j++){
        const x=s*(b+.78-.22*spot(j/1.08,0)),y=3.132-.107*j
        const f=(j%2?1:-1)*s
        inlay(map,[x,y],[x+f*.175,y-.201],.005,.067,-f*.059,c.rail,c.opal)
      }
      for(const [x,y] of [[b+.689,3.106],[b+.817,2.866],[b+.781,2.61]]){
        for(let j=0;j<5;j++){
          const a=1.257*j+.157
          inlay(map,[s*x,y],[s*x+.141*cos(a),y+.141*sin(a)],.004,.042,.011,c.lining,ivory)
        }
        stud(map,s*x,y,.016,.045,brass)
      }
    }else{
      for(let j=0;j<3;j++){
        const low:Pair=[s*(anchor+.139+j*.053),2.626+j*.112]
        const high:Pair=[s*(anchor+.489+j*.223),3.307]
        tendril(map,[low,[(low[0]+high[0])*.5,2.903+.036*j],high],.009,.014,j===1?brass:c.rail,finish)
      }
    }
    for(const [x,y,len,f] of [[anchor+.062,2.603,.199,.225],[anchor-.087,2.953,.216,.25],
      [anchor-.212,3.053,.129,.242],[anchor-.384,3.17,.046,.141]]){
      inlay(map,[s*x,y],[s*(x+len),y+f],.007,.049,.04*s,c.rail,pale)
    }
  }
  function cornice(map:Plane,span:number){
    bar(map,-span,span,cap-.057,.021,.118,.069,c.rail)
    bar(map,-span,span,cap-.102,.042,.052,.095,oak)
    bar(map,-span,span,cap-.072,.065,.013,.022,brass,finish)
    for(const s of [-1,1])post(map,s*span,cap-.145,cap,.088,.118,.091,dark)
  }
  // One-sided screens have a finished end, a solid crest and a small
  // translucent light above the shelf. The open return reaches the wall.
  // Both faces read the same wall footprint as the walking solver.
  for(const screen of screens){
    const {x0,x1,z,depth=.198}=screen
    const span=min(abs(x0),abs(x1)),run=max(abs(x0),abs(x1))-span
    const side=Math.sign(x0+x1),skin=.08
    const point=(t:number)=>side*(span+run*t)
    const crest=(t:number)=>id===2?
      2.258+.744*smooth(.02,.89,t)+.297*sin(PI*t)**2:
      2.326+.526*t+.214*sin(PI*t)+.047*sin(PI*5*t)
    if(screens.length===1){
      wood.sheet(36,1,(u,v)=>[point(u),crest(u),z+skin*(2*v-1)],oak)
      const foot=point(0)+side*.086
      wood.beam([foot,.003,z],[foot,crest(.034)+.144,z],.17,depth*1.47,dark,V(0,0,1))
      for(const y of [.101,1.011,2.068,crest(.034)+.078]){
        finish.beam([foot-side*.083,y,z],[foot+side*.098,y,z],depth*1.62,.055,brass)
      }
    }
    for(const d of [-1,1]){
      const map=plane(0,z+skin*d,0,d)
      const l=d===1?x0:-x1,r=d===1?x1:-x0,s=side*d
      post(map,s*3.505,.08,cap,.017,.186,.165,oak)
      if(screens.length===2){
        bulkhead(map,l,r)
        crown(map,s,false)
        if(s<0){
          frame(map,false,d===1)
          cornice(map,span)
          seal(map,0,3.152,.109,.189)
        }
        continue
      }
      const edgeAt=(t:number):Pair=>[point(t)*d,crest(t)]
      wainscot(map,l>0?l+.043:l,r<0?r-.043:r)
      silk(map,l,r,1.011,2.048)
      bar(map,l,r,2.066,.018,.112,.105,oak)
      bar(map,l,r,2.014,.069,.016,.02,brass,finish)
      rice.sheet(36,4,(u,v)=>map(d*point(u),mix(2.077,crest(u),v),-.016),
        (u,v)=>dye(c.deep,c.rail,.27+.49*v+.117*sin(6*PI*u)))
      const arc=Array.from({length:15},(_,i)=>edgeAt(i/14))
      tendril(map,arc,.014,.078,dark)
      tendril(map,arc,.053,.049,pale,cedar)
      tendril(map,arc,.099,.011,brass,finish,6)
      for(let i=1;i<9;i++){
        const [x,y]=edgeAt(i/9)
        post(map,x,2.06,y,.014,.043,.044,oak)
        const a=x-s*.13,h=mix(2.14,y-.04,.773)
        inlay(map,[x,2.119],[a,h],.008,.062,-s*.052,c.rail,id===2?c.opal:pale)
        if(i%2===0)stud(map,x,y,.093,.03,brass)
      }
      const x=s*2.398,y=2.246
      post(map,x,2.062,2.29,.054,.075,.044,c.dark)
      stud(map,x,y,.03,.133,c.deep)
      hoop(map,x,y,.079,.103,.103,.017,brass,finish,24)
      stud(map,x,y,.088,.086,id===2?0xffd685:0xffb869,lamps)
      stud(map,x,y,.112,.043,ivory,lamps)
      luster.sheet(24,7,(u,v)=>map(x+.441*v*cos(u*TAU),y+.401*v*sin(u*TAU),.09),
        (_,v)=>tint(0xffb358,.649*exp(-6*v*v)*(1-v)))
    }
  }
  // The porch owns the moving leaves. Leave the entire reveal open.
  const frontTrim=[wood,cedar,finish,lamps,luster].map(g=>[g.pos,g.pos.length] as const)
  bulkhead(front,-3.6,-.982);bulkhead(front,.982,3.6)
  frame(front,true,false)
  for(const side of [-1,1])crown(front,side,true)
  cornice(front,.982)
  // A low shell fan marks the exit. Its slats grow from one copper shoe
  // so there is a readable doorway even after the room light falls.
  function fan(map:Plane,base:number,h:number,width:number,glowing:boolean){
    const arc=(s:number,rad:number)=>map(width*rad*cos(PI*s),base+h*rad*sin(PI*s),.023)
    const g=glowing?lamps:finish
    g.sheet(44,4,(u,v)=>arc(u,v),(u,v)=>dye(glowing?0xffc762:c.deep,glowing?0xffedb5:c.rail,v*.8+.17*cos(12*u)))
    wood.stroke(Array.from({length:19},(_,i)=>arc(i/18,1)),.038,dark,9,40)
    for(let i=1;i<12;i++){
      const angle=PI*i/12
      nib(map,[0,base],[width*cos(angle),base+h*sin(angle)],.044,.023,.027,i%3?oak:brass,finish)
    }
    bar(map,-width-.043,width+.043,base,.031,.049,.089,dark)
    bar(map,-width-.038,width+.038,base-.017,.077,.017,.016,brass,finish)
    stud(map,0,base,.066,.096,c.deep)
    stud(map,0,base,.118,.048,c.opal)
  }
  fan(front,2.892,.321,.812,true)
  // Form a shallow rebate behind the entrance. The pocket begins at
  // z=4.415. Keep each moulding at an actual depth, preserving its
  // bevel instead of flattening the whole return into a single plane.
  for(const [points,first] of frontTrim)for(let i=first+2;i<points.length;i+=3){
    const d=points[i]-4.394
    if(d>0)points[i]=4.394+.019*d/(d+.019)
  }
  // The rear rib doubles as a drying rail. The shelf and floor stay
  // usable below it. Each working piece hangs from a visible lashing.
  const rail=plane(0,-2.2,0,1)
  if(id===2){
    const level=3.16
    for(const x of [-2.39,-.738]){
      post(rail,x,level,cap,0,.023,.032,c.dark)
      hoop(rail,x,level,.034,.084,.089,.014,brass,finish,18)
    }
    bar(rail,-2.519,-.604,level,0,.073,.078,oak)
    for(const [j,x] of [-2.341,-1.896,-1.375,-.82].entries()){
      const length=[.61,.831,.706,.483][j]
      const vine=(t:number):Pair=>[x+.061*sin(t*5+j),level-.028-length*t]
      tendril(rail,Array.from({length:7},(_,i)=>vine(i/6)),.021,[.021,.013,.005],c.deep,wood,6)
      for(let i=0;i<8;i++){
        const t=.026+.102*i,[u,v]=vine(t)
        const s=i%2===0?1:-1
        inlay(rail,[u,v],[u+s*(.197-.116*t),v-.107-.073*t],.023+.007*i,
          .074-.036*t,s*.039,c.deep,i%3?0x96bd5f:c.opal)
      }
      const [u,v]=vine(1)
      for(let i=0;i<5;i++){
        const a=TAU*i/5+.23*j
        inlay(rail,[u,v],[u+.099*cos(a),v+.105*sin(a)],.078,.043,.009,c.lining,ivory)
      }
      stud(rail,u,v,.087,.034,brass)
      bar(rail,x-.056,x+.063,level,.038,.079,.022,c.lining,finish)
    }
  }else if(id===0){
    // A shell rim held true by a copper jig while its mending wax sets.
    const x=1.497,h=2.852
    for(const s of [-1,1]){
      const u=x+.297*s
      post(rail,u,h+.37,cap,0,.028,.026,c.deep)
      hoop(rail,u,h+.392,.026,.054,.06,.01,brass,finish,18)
      nib(rail,[u,h+.382],[x+.162*s,h+.245],.007,.016,.018,brass,finish)
    }
    bar(rail,x-.379,x+.379,h+.394,0,.042,.072,oak)
    hoop(rail,x,h,0,.29,.29,.026,c.deep,wood,38)
    hoop(rail,x,h,.017,.257,.257,.013,brass,finish,36)
    for(let i=0;i<8;i++){
      const a=TAU*i/8
      stud(rail,x+.289*cos(a),h+.289*sin(a),.019,.033,i%2?c.lining:brass)
    }
    for(const [j,u] of [x-.178,x,x+.178].entries()){
      const tip=h-(j===1?.576:.444)
      post(rail,u,tip,h-(j===1?.286:.219),0,.012,.012,brass,finish)
      inlay(rail,[u,tip+.116],[u,tip-.017],.008,.041,.009,c.rail,c.opal)
      stud(rail,u,tip+.127,.012,.029,ivory,lamps)
    }
  }

  // Smooth, planed planks. A keyhole bevel is cut downwards at the
  // perimeter, leaving the collision plane and the polished tops at Y0.
  // Continue the walking surface through the reveal to the porch.
  wood.beam([-1.039,-.0335,4.5825],[1.039,-.0335,4.5825],.365,.067,dark)
  wood.sheet(1,1,(u,v)=>[7.246*u-3.623,-.017,8.818*v-4.409],ink)
  const boards=id===3?30:34
  const floorTone=(x:number,z:number)=>{
    const a=abs(x),b=abs(z)
    const underScreen=screens.some(p=>x>=p.x0&&x<=p.x1)
    const ambient=.984-.309*exp(-5*(3.6-a))-.243*exp(-7*(4.4-b))-(underScreen?.282*exp(-4*b)*smooth(1.04,1.63,a):0)
    const bounced=.25*spot((a-2.8)/1.2,(b-2.19)/1.34)+.28*spot(x/1.72,(z+3.64)/1.22)
    return ambient+bounced
  }
  for(let j=0;j<boards;j++){
    const x0=mix(-3.6,3.6,j/boards),x1=mix(-3.6,3.6,(j+1)/boards)
    let z0=-4.4
    for(let k=0;z0<4.4;k++){
      const z1=min(4.4,z0+(k===0?.94+1.364*seed():2.181+.62*seed()))
      const pigment=tint(c.clay,.855+.3*seed()),off=seed()
      const steps=max(2,Math.ceil((z1-z0)/.168))
      const bevel=min(.005,(z1-z0)*.223)
      const height=(t:number)=>t===0||t===1?-.005:0
      wood.sheet(4,steps+2,(u,v)=>{
        const i=clamp(2*u-.5),q=clamp((v*(steps+2)-1)/steps)
        const x=u===0?x0:u===1?x1:mix(x0+.005,x1-.005,i)
        const z=v===0?z0:v===1?z1:mix(z0+bevel,z1-bevel,q)
        return V(x,min(height(u),height(v)),z)
      },(u,v,p)=>tint(pigment,floorTone(p.x,p.z)*(p.y===0?u===.25?1.046:.973:.282)),
        (u,v)=>[v*(z1-z0)*.412+off,u*.235+off*1.63],true)
      z0=z1
    }
  }
  if(screens.length===2){
    wood.beam([-1.266,-.039,0],[1.266,-.039,0],.162,.081,dark)
    for(const z of [-.056,.056])finish.beam([-1.237,.001,z],[1.237,.001,z],.012,.0024,brass)
  }
  for(const s of [-1,1])for(const x of [1.145,3.303]){
    const len=x<2?4.34:4.29
    finish.beam([s*x,.0003,-len],[s*x,.0003,len],x<2?.014:.023,.002,dye(c.dark,c.pale,.38))
  }
  // An inlaid trade mark sits just before the threshold. Brass is
  // nearly flush with the floorboards, even at the ridge of a petal.
  const floorMap:Plane=(x,y,d=0)=>V(x,.0014+min(.0011,.173*d),1.284-y)
  const burnish=dye(c.clay,brass,.56),smoke=dye(c.dark,c.clay,.104)
  for(const [radius,gap,tone] of [[.697,.011,smoke],[.667,.0055,burnish],[.229,.016,smoke],[.187,.009,brass]] as const){
    finish.sheet(80,1,(u,v)=>floorMap(cos(TAU*u)*(radius+gap*v),sin(TAU*u)*(radius+gap*v)),tone)
  }
  const lobes=[8,12,5,6][id]
  for(let i=0;i<lobes;i++){
    const angle=i*TAU/lobes+PI/2
    const height=(id===0&&i%2?.472:id===2?.557:.636)
    const leaf=[.069,.041,.111,.101][id]
    const end:Pair=[cos(angle)*height,sin(angle)*height]
    const s:Pair=[.244*cos(angle),.244*sin(angle)]
    inlay(floorMap,s,end,.003,leaf,id===2?.128:id===3?-.151:0,smoke,burnish)
    if(id!==1||i%2===0)inlay(floorMap,[.167*cos(angle),.167*sin(angle)],[0,0],.002,.032,0,c.deep,burnish)
  }
  homeLoft(id,wood,finish,lamps,c)
  homeStairs(id,wood,finish,c)
  const grain=material('paint')
  grain.map=boardPrint()
  const panes=material('sun'),glints=material('sun')
  for(const [name,g,mat] of [
    ['heartwood',cedar,material('wood')],['stained beams',wood,grain],['lacquer and shell',finish,material('paint')],
    ['paper screens',rice,panes],['guide beads',lamps,glints]
  ] as const){
    const mesh=g.build(root,mat,mat!==panes&&mat!==glints)
    mesh.name=c.name+' · '+name
  }
  const radiance=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false})
  luster.build(root,radiance,false,false).name='Nacre · light on the wall'
  return lightShell(id,panes,glints,radiance,windowSpill(root,shade))
}

// Keep the live paint callback in its own scope. The Draw builders have
// been packed into GPU attributes and can now be reclaimed in full.
function lightShell(id:number,panes:ReturnType<typeof material>,glints:ReturnType<typeof material>,
    radiance:T.MeshBasicMaterial,spill:T.MeshBasicMaterial):Update{
  const dusk=col(0xffac78),cool=col(0x5274ac),white=col(0xffffff)
  const returnLight=col([0xfff4d7,0xf0f1ff,0xe2ffd9,0xffe2cb][id])
  return t=>{
    const twilight=smooth(.03,.49,skyPhase.value)
    const night=smooth(.51,.99,skyPhase.value)
    panes.color.copy(white).lerp(dusk,twilight).lerp(cool,night).multiplyScalar(1.014+.013*sin(.68*t+id))
    glints.color.copy(white).multiplyScalar(1.12+.673*night+.081*sin(t*1.95+id))
    radiance.opacity=(.269+.876*night+.113*twilight)*(.957+.043*sin(t*1.59+id))
    spill.color.copy(panes.color).multiply(returnLight)
    spill.opacity=(.84+.031*sin(.77*t+id))*(1-.157*twilight)
  }
}

// A single light impression lies across the board joints. Project each
// bay along the daylight vector, keeping the soft window bars and the
// scattered shadows of leaves registered to the floor during a walk.
function windowSpill(root:T.Group,shade?:{value:number}){
  const width=256,height=320,data=filteredLight??new Uint8Array(width*height*4)
  const distance=(x:number)=>abs(x-Math.round(x))
  if(!filteredLight)for(let i=0;i<width;i++)for(let j=0;j<height;j++){
    const x=7.2*((i+.5)/width-.5),z=8.8*((j+.5)/height-.5)
    const wallY=(x+3.6)/.842,wallZ=z+wallY*.553
    const column=abs(wallZ)-2.22
    const leaf=.62+.22*noise(x*2,z*2)+.25*noise(x*5,z*5)
    const pane=smooth(1.089,.982,abs(wallY-2.078))*smooth(1.255,1.126,abs(column))
    const strip=smooth(.012,.142,distance(column/.456))*smooth(.018,.139,distance((wallY-1.126)/.387))
    const wash=spot((x+1.831)/1.318,(abs(wallZ)-2.22)/1.262)*.132
    const u=x-1.034,v=abs(z+.796)-2.2
    const upper=smooth(1.16,.83,abs(u))*smooth(1.42,1.118,abs(v))
    const strut=smooth(.013,.175,distance(u/.281))*smooth(.008,.128,distance(v/.542))
    const light=(pane*(.21+.453*strip)+wash+upper*(.077+.128*strut))*leaf
    const index=4*(i+j*width)
    data[index]=255;data[index+1]=179;data[index+2]=96
    data[index+3]=255*clamp(light)
  }
  filteredLight=data
  const light=new T.DataTexture(data,width,height)
  light.generateMipmaps=true
  light.minFilter=T.LinearMipmapLinearFilter;light.magFilter=T.LinearFilter
  light.anisotropy=4;light.needsUpdate=true
  const mat=new T.MeshBasicMaterial({map:light,vertexColors:true,side:T.DoubleSide,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  // Follow the same ray as the printed light back to the shaded bay.
  // Leave the other window and both patches of skylight untouched.
  if(shade)mat.onBeforeCompile=shader=>{
    shader.uniforms.uShade=shade
    shader.fragmentShader='uniform float uShade;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float wallY=7.2*vMapUv.x/.842;
      float wallZ=8.8*(vMapUv.y-.5)+wallY*.553;
      float hem=mix(2.79,1.13,uShade);
      float cover=smoothstep(hem-.12,hem+.12,wallY)*(1.-smoothstep(1.12,1.43,abs(wallZ-2.22)));
      diffuseColor.a*=1.-.93*cover;
    `)
  }
  const glint=new Draw()
  glint.sheet(1,1,(u,v)=>[mix(-3.6,3.6,u),.00024,mix(-4.4,4.4,v)],0xffffff)
  const p=glint.build(root,mat,false,false)
  p.name='Shoji · filtered light'
  return mat
}
