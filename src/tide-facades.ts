import type {Group, Vector3} from 'three'
import {Draw,V,tint,col,type Hue} from './shape.ts'
import {mix,random,TAU} from './math.ts'
import {tideDoor,tidePlan,type TideRoom} from './tide-plan.ts'
import {joist} from './harbor-roof.ts'
import {villagePaint} from './village-paint.ts'

const {PI,sin,cos}=Math
const post=0x5c3830,shade=0x402c2c,walnut=0x8e5033,amber=0xe7ab53,linen=0xffedc5
const seasons=[
  {lime:0xd39567,trim:0x49857c,tile:0x476170,canvas:0xbf4437,leaf:0x70933a},
  {lime:0x91b6b1,trim:0x406674,tile:0x8d4941,canvas:0xd0963d,leaf:0x529569},
  {lime:0xf8deb0,trim:0x9a513a,tile:0x595c58,canvas:0xcc5241,leaf:0x759f42},
  {lime:0xc4d3bc,trim:0x397b70,tile:0x9c5140,canvas:0x278483,leaf:0x9eaf40}
]
type Wall=(x:number,y:number,d?:number)=>Vector3
type Finish=typeof seasons[number]
type Cut={a:number,b:number,sill:number,head:number}

export function tideFacades(root:Group){
  const cedar=new Draw(),lime=new Draw(),clay=new Draw(),glow=new Draw()
  const rand=random(2112)
  const line=(a:Vector3,b:Vector3,w:number,h:number,c:Hue,n?:Vector3)=>joist(cedar,a,b,w,h,c,n)
  function wall(p:Wall,a:number,b:number,r:TideRoom,f:Finish,door:number|null,window:Cut|null,front=false){
    const normal=p(0,0,1).sub(p(0,0))
    const flank=Math.abs(normal.x)>.01
    const rail=(x:number,end:number,h:number,d:number,w:number,t:number,c:Hue)=>
      line(p(x,h,d),p(end,h,d),w,t,c)
    const upright=(x:number,lo:number,hi:number,d:number,w:number,t:number,c:Hue)=>
      line(p(x,lo,d),p(x,hi,d),w,t,c,normal)
    // Carve the actual air between the lintel, sill and two jambs. Narrow
    // contact washes graduate away from posts and the projecting roof.
    function panel(l:number,right:number,lo:number,top:number){
      if(right-l<.001||top-lo<.001)return
      for(const inner of [false,true]){
        const dye=inner?col(0xf3d39f).lerp(col(f.lime),.20):col(f.lime)
        const w=right-l, h=top-lo
        const u=[0,Math.min(.088,w*.23),w*.5,w-Math.min(.12,w*.22),w]
        const v=[0,Math.min(.12,h*.21),h*.5,h-Math.min(.24,h*.22),h]
        const thick=r.sides&&!window?.074:.115
        // Recess plaster behind the timber. The otherwise flush wall would
        // share its whole corner strip with the end grain and gallery boards.
        lime.sheet(4,4,(s,t)=>p(l+u[s*4],lo+v[t*4],inner?-thick:-.012),
          (s,t)=>tint(dye,(s===0||s===1?.70:1)*(t===1?.51:t===0?.68:1)*(.954+.085*rand())),
          undefined,inner)
      }
    }
    const apertures:Cut[]=[]
    if(door!==null)apertures.push({a:door-tideDoor.width/2,b:door+tideDoor.width/2,sill:0,head:tideDoor.height})
    if(window)apertures.push(window)
    let x0=a
    for(const cut of apertures.sort((s,t)=>s.a-t.a)){
      const {a:l,b:right,sill,head}=cut
      panel(x0,l,0,r.h)
      panel(l,right,0,sill)
      panel(l,right,head,r.h)
      x0=right
      const entry=sill===0
      const jamb=entry?(r.sides?.078:.093):.048
      for(const x of [l-jamb/2,right+jamb/2]){
        upright(x,entry?-.009:sill,head,-.04,jamb,entry?.192:.167,entry?post:walnut)
        if(entry){
          upright(x,.14,2.05,.059,.036,.024,f.trim)
          for(const y of [.104,2.086])upright(x,y-.039,y+.039,.06,jamb-.013,.03,amber)
        }
      }
      rail(l-jamb,right+jamb,head+.047,-.035,.211,.094,post)
      if(entry){
        rail(l-.12,right+.12,head+.094,.032,.08,.039,walnut)
        // Glazed transom lights the entrance from the path.
        if(r.name!=='seed'){
          for(let i=0;i<5;i++){
            const start=l+i*.272
            glow.sheet(1,1,(u,v)=>p(start+.021+u*.23,head+.133+.122*v,.014),
              (u,v)=>tint(i===2?0xffda82:0x82aca5,.75+.17*v))
          }
          rail(l-.045,right+.045,head+.272,.024,.065,.045,post)
        }
      }else{
        rail(l-.074,right+.074,sill-.045,-.012,r.sides&&!front?.174:.23,.09,post)
        rail(l-.057,right+.057,sill-.013,.095,.068,.043,f.trim)
        const n=Math.max(2,Math.round((right-l)/.45))
        // Only the upper band is stained glass. The opening below is clear
        // enough to see the occupied room from the adjacent stair.
        for(let i=0;i<n;i++){
          const left=mix(l,right,i/n),w=(right-l)/n
          if(i)upright(left,sill,head,-.039,i%2?.026:.057,.076,post)
          const pane=(u:number,v:number)=>p(left+w*u,head-.236+.236*v,-.041)
          glow.sheet(2,2,pane,(u,v)=>tint(i%3===1?0xebae69:0x77a3a4,.63+.29*sin(PI*u)+.1*v))
          if(i%3!==1)lime.sheet(2,1,(u,v)=>p(left+w*(.1+.53*u),head-.162+.04*u+.012*v,-.038),
            (u,v)=>tint(0xffe3a6,(.55+.35*u)*(.75+.25*v)))
        }
        rail(l,right,head-.236,-.031,.084,.046,post)
        if(front||r.sides)rail(l,right,sill+.094,-.045,.039,.022,walnut)
        // Flanking slatted shutters on broad walls, set outside the clear span.
        for(const s of [-1,1]){
          const x=s<0?l:right
          if((s<0?x-a:b-x)<.62||apertures.some(o=>o!==cut&&x+s*.42>o.a&&x+s*.42<o.b))continue
          const louver=x+s*.259
          lime.sheet(1,1,(u,v)=>p(louver+(u-.5)*.364,mix(sill,head,v),.02),tint(f.trim,.55))
          for(let i=0;i<9;i++)rail(louver-.157,louver+.157,sill+(head-sill)*(i+.5)/9,.042,.047,.068,f.trim)
          for(const side of [-1,1])upright(louver+side*.16,sill,head,.047,.052,.062,f.trim)
        }
      }
    }
    panel(x0,b,0,r.h)
    for(const x of [a+.056,b-.056]){
      if(door!==null&&Math.abs(x-door)<.74)continue
      upright(x,flank?-.01:-.017,r.h-(flank?.183:.19),-.005,.096,.132,post)
      for(const h of [.28,r.h-.247])upright(x,h-(flank?.026:.037),h+(flank?.026:.037),.022,.119,.094,walnut)
    }
    const feet=door===null?[[a,b]]:[[a,door-tideDoor.width/2],[door+tideDoor.width/2,b]]
    for(const [l,right] of feet){
      if(right-l<.1)continue
      const start=l===a?l+.039:l+.065, end=right===b?right-.039:right-.065
      rail(start,end,.126,.029,.067,.162,post)
      rail(start+.01,end-.01,.227,.027,.051,.043,walnut)
      if(right-l<.45)continue
      const n=Math.ceil((right-l)/.25)
      for(let i=0;i<n;i++){
        const color=tint(f.trim,.62+.33*rand())
        lime.sheet(3,1,(u,v)=>p(mix(l,right,(i+u)/n),.23+.437*v,.014),
          (u,v)=>tint(color,(u===0||u===1?.59:1)*(.71+.29*v)))
      }
      rail(start,end,.666,.029,.058,.038,walnut)
    }
    // End the side plate against the through beam at the front and rear.
    rail(a+(flank?.068:0),b-(flank?.068:0),r.h-.095,.003,.142,.19,post)
    // Vent slots on the closed back elevations.
    if(!window&&door===null){
      const c=mix(a,b,.67)
      for(let i=0;i<5;i++)rail(c-.38,c+.38,1.76+.094*i,.04,.072,.058,f.trim)
      for(const x of [mix(a,b,.27),mix(a,b,.74)])upright(x,.22,r.h-.14,.034,.086,.067,walnut)
    }
  }

  // Bronze reliefs set into the plaster, visible from the approach. The
  // turned sleeve marks the old clock room, a cut seed the lower shop.
  function roundel(p:Wall,x:number,clock:boolean){
    const h=1.62
    const radial=(a:number,r:number,d=.032)=>p(x+r*cos(a),h+r*sin(a),d)
    lime.sheet(28,1,(u,v)=>radial(u*TAU,.279*v),clock?linen:0x40756b)
    for(const [r,w,c] of [[.286,.031,post],[.262,.01,amber]]){
      lime.ring(p(x,h,.039),[0,0,1],r,w,c,28,6)
    }
    const count=clock?12:7
    for(let i=0;i<count;i++){
      const a=i*TAU/count
      if(clock){
        line(radial(a,i%3?.214:.185,.043),radial(a,.238,.043),.013,.018,post)
      }else{
        lime.sheet(5,2,(u,v)=>radial(a+(v-.5)*.73*sin(u*PI),.036+.189*u,.043+.016*sin(v*PI)),
          (u,v)=>tint(amber,.7+.36*v+.2*sin(u*PI)))
      }
    }
    if(clock){
      line(radial(-.2,0,.051),radial(.783,.198,.051),.017,.024,post)
      line(radial(0,0,.055),radial(2.51,.139,.055),.021,.034,walnut)
    }
    lime.egg(p(x,h,.061),[.033,.033,.016],amber,9,4)
  }

  function canopy(p:Wall,center:number,width:number,dyer:Finish,striped:boolean){
    const n=Math.ceil(width/.285)
    const x=(u:number)=>center+width*(u-.5)
    const cloth=(u:number,v:number)=>p(x(u),2.63-.158*v-.07*sin(v*PI)-.036*sin(PI*u)
      -.026*sin(n*u*PI)**2,.038+.606*v)
    for(const s of [0,1]){
      line(p(x(s),2.276,.018),cloth(s,1),.042,.04,walnut)
      line(cloth(s,0),cloth(s,1),.043,.042,post)
    }
    for(let i=0;i<n;i++){
      const colour=striped&&i%2?linen:tint(dyer.canvas,i%2?.83:1)
      const flap=(u:number,v:number,d=0)=>{
        const point=cloth((u+i)/n,1)
        return point.add(p(0,-(.106+.048*sin(PI*u))*v,.03*v+d).sub(p(0,0)))
      }
      lime.sheet(4,4,(u,v)=>cloth((i+u)/n,v),(u,v)=>tint(colour,(.71+.32*v)*(1-.13*sin(u*PI))))
      lime.sheet(5,2,flap,(u,v)=>tint(colour,.67+.36*v))
      lime.sheet(5,1,(u,v)=>flap(u,.75+.09*v,.003),striped?dyer.canvas:0xfed496)
    }
  }

  // Each course has a distinct wash, rolled lower edge and lifted corners.
  function tiles(p:Wall,left:number,right:number,high:number,fall:number,reach:number,paint:Hue,
    canopy?:{center:number,width:number}){
    const n=Math.ceil((right-left)/.292),rows=Math.ceil(reach/.366)
    function skin(u:number,v:number){
      const bend=Math.pow(2*u-1,4)*.073
      return p(mix(left,right,u),high+bend*v-fall*v-.073*sin(PI*v),reach*v)
    }
    cedar.sheet(8,rows,(u,v)=>skin(u,v).add(V(0,-.052,0)),shade)
    line(skin(0,1).add(V(0,-.062,0)),skin(1,1).add(V(0,-.062,0)),.082,.113,post)
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const c=tint(paint,.83+.36*rand())
      const tile=(u:number,v:number)=>{
        const h=skin((i+u)/n,(j+v)/rows)
        h.y+=.014*v+.033*cos(PI*u)**6
        return h
      }
      clay.sheet(4,1,tile,(u,v)=>tint(c,.84+.17*v+.114*cos(PI*u)**2))
      clay.sheet(4,1,(u,v)=>tile(u,1).add(V(0,-.048*v,0)),(u,v)=>tint(c,1.13-.67*v))
    }
    for(let i=0;i<n;i+=3){
      const u=(i+.42)/n
      // The canvas has its own brackets. Keep the lower rafters clear of its folds.
      if(canopy&&Math.abs(mix(left,right,u)-canopy.center)<canopy.width/2+.05)continue
      line(skin(u,1).add(V(0,-.113,0)),skin(u,Math.max(0,1-.46/reach)).add(V(0,-.119,0)),.077,.093,walnut)
    }
  }

  function runner(p:Wall,x:number,y:number,w:number,finish:Finish){
    // Shallow troughs collect rain at the edge of the upper walk. Cascades
    // are kept against the wall, clear of the stair and the door return.
    line(p(x-w/2,y,.044),p(x+w/2,y,.044),.068,.126,0x99553a)
    line(p(x-w/2-.014,y+.058,.051),p(x+w/2+.014,y+.058,.051),.067,.036,0xce7c4c)
    for(let i=0;i<8;i++){
      const pos=x+w*(i/7-.5)+.03*(rand()-.5)
      const c=p(pos,y+.089,.06)
      const hue=tint(finish.leaf,.52+rand()*.65)
      for(let j=0;j<6;j++){
        const a=j*TAU/6+.51*rand(),width=.066+.077*rand()
        // Keep each blade's cross-section perpendicular to its growth, even
        // on the horizontal leaves where a fixed X axis folds the mesh back.
        const dx=cos(a)*width,dy=.052+.077*sin(a),span=.055/Math.hypot(dx,dy)
        lime.sheet(2,2,(u,v)=>p(pos+dx*v+dy*span*(u-.5),y+.084+dy*v-dx*span*(u-.5),
          .051+.058*sin(PI*v)+.021*sin(PI*u)),(u,v)=>tint(hue,.45+.65*v+.34*sin(PI*u)))
      }
      if(i%2===0){
        let prev=c
        const count=3+Math.round(8*rand()),offset=rand()*TAU
        for(let j=0;j<count;j++){
          const x=pos+.039*sin(j*.75+offset),h=y-.057*j
          const next=p(x,h,.088)
          lime.sheet(1,1,(u,v)=>prev.clone().lerp(next,v).add(p(.012*u,0).sub(p(0,0))),0x6f8136)
          const dx=(j%2?1:-1)*(.047+.062*rand()),dy=.05+.046*rand()
          const color=tint(hue,.92+.55*rand())
          lime.sheet(2,3,(u,v)=>{
            const curve=Math.sin(Math.PI*v)**.75*(u-.5)
            return p(x+dx*(v+curve),h-dy*(v-curve),.093+.016*sin(PI*v)+.019*sin(PI*u))
          },(u,v)=>tint(color,.57+.39*v+.29*sin(PI*u)))
          prev=next
        }
      }else{
        for(let j=0;j<3;j++){
          const x=pos+.047*(j-1),h=y+.13+.054*rand(),r=.027+.022*rand()
          const dye=j===1?0xffc679:0xeb6550
          lime.sheet(10,1,(u,v)=>{
            const w=r*v*(1+.23*cos(TAU*u*5))
            return p(x+w*cos(TAU*u),h+w*sin(TAU*u),.11+.017*v)
          },(u,v)=>v===0?0xffdb83:tint(dye,.98+.32*sin(u*TAU)))
        }
      }
    }
  }

  function level(r:TideRoom,index:number){
    const {u1,u2,v1,v2,y,h}=r, f=seasons[index]
    const front:Wall=(x,t,d=0)=>V(x,y+t,v2+d)
    const rear:Wall=(x,t,d=0)=>V(-x,y+t,v1-d)
    const mid=(u1+u2)/2
    const [cx,w]=[[-.91,.72],[.21,.84],[-1.30,3.4],[-1.48,1.33]][index]
    wall(front,u1,u2,r,f,r.sides?null:r.door,{a:cx-w/2,b:cx+w/2,sill:.97,head:2.06},true)
    if(index<2)roundel(front,u1+.531,index===1)
    wall(rear,-u2,-u1,r,f,null,null)
    for(const s of [-1,1]){
      const side:Wall=(x,t,d=0)=>V((s>0?u2:u1)+s*(r.sides?Math.min(d,.04):d),y+t,-s*x)
      const a=s>0?-v2:v1, b=s>0?-v1:v2
      const z=r.sides?-s*1.35:(a+b)/2, span=r.sides?1.25:(b-a)*.22
      wall(side,a,b,r,f,r.sides?-s*r.door:null,{a:z-span,b:z+span,sill:1.04,head:2.10})
      if(index<2)tiles(side,a-.095,b+.095,h-.035,.219,.286,f.tile)
      if(index!==2&&s===(index===1?-1:1))runner(side,z,.881,span*1.76,f)
    }
    const awning=index===2?cx:r.door
    // The lowest threshold is already shaded by the clock gallery's joists.
    const width=index===2?3.84:1.8
    if(index!==0)canopy(front,awning,width,f,index===1||index===2)
    if(index!==2)runner(front,cx,.765,w*.81,f)
    if(index===2)for(const s of [-1,1])runner(front,mid+s*1.1,.765,.94,f)
    if(index!==3){
      tiles(front,u1-.098,u2+.098,h-.041,.13,.315,f.tile,index?{center:awning,width}:undefined)
      tiles(rear,-u2-.098,-u1+.098,h-.041,.13,.315,f.tile)
      cedar.sheet(1,1,(u,v)=>V(mix(u1+.041,u2-.041,u),y+h-.021,mix(v1+.041,v2-.041,v)),0x94674e)
      return
    }
    const apex=h+.837,half=(u2-u1)/2
    for(const s of [-1,1]){
      const slope:Wall=(x,t,d=0)=>V(mid+s*d,y+t,-s*x)
      tiles(slope,(s>0?-v2:v1)-.39,(s>0?-v1:v2)+.39,apex,.955,half+.373,f.tile)
    }
    for(const s of [-1,1]){
      const face=s>0?front:rear
      const gable=(u:number)=>face(s*mid+half*(2*u-1),apex-.816*Math.abs(2*u-1)-.069*sin(PI*Math.abs(2*u-1)))
      lime.sheet(10,1,(u,v)=>gable(u).setY(mix(y+h-.052,gable(u).y,v)).add(V(0,0,s*.012)),f.lime)
      for(const t of [0,1])line(gable(t),gable(.5),t?.164:.177,.111,post)
      line(face(s*mid,h-.02),gable(.5),.13,.12,walnut)
      for(let i=0;i<4;i++)line(face(s*mid-.36,h+.051+i*.08,.071),face(s*mid+.36,h+.051+i*.08,.071),.047,.044,f.trim)
    }
    line(V(mid,y+apex+.025,v1-.42),V(mid,y+apex+.025,v2+.42),.153,.148,0x663f38)
    const flue=(t:number)=>V(mid+.93,y+apex+t,v1+.446)
    joist(lime,flue(-.56),flue(.489),.33,.369,0xd8b287)
    for(const t of [.387,.51])joist(clay,flue(t),flue(t+.055),.42,.45,0x835344)
    runner(front,mid,h-.106,1.46,f)
    // A short ridge garden sits in the lee of the chimney. A cedar trough
    // braces against two uphill rafters rather than hovering above the tiles.
    const boxX=mid+.98,boxY=y+apex-.367
    for(const s of [-1,1]){
      line(V(boxX+s*.213,boxY,v1+.74),V(boxX+s*.213,boxY,v1+2.36),.062,.34,post)
      line(V(boxX+s*.213,boxY+.17,v1+.727),V(boxX+s*.213,boxY+.17,v1+2.373),.069,.034,walnut)
    }
    for(const z of [v1+.73,v1+2.37])line(V(boxX-.237,boxY,z),V(boxX+.237,boxY,z),.062,.32,post)
    for(let i=0;i<13;i++){
      const z=v1+.83+i*.119,x=boxX+rand()*.183-.09,thick=.128+rand()*.113
      lime.egg([x,boxY+.151,z],[thick,.103+rand()*.182,thick],
        (_,v)=>tint(i%3?f.leaf:0x667e3b,.49+.69*v),7,4)
      if(i%3===0)for(let j=-1;j<=1;j++)
        lime.egg([x+.084*j,boxY+.38-.054*Math.abs(j),z],[.082,.087,.071],
          j===0?0xffb975:0xef885c,5,3)
    }
  }
  tidePlan.forEach(level)
  for(const [draw,name] of [[cedar,'Timberwork'],[lime,'Plaster and sailcloth'],[clay,'Tiled ridges'],[glow,'Fanlights']] as const){
    const mesh=draw.build(root,draw===cedar?'wood':draw===glow?'sun':'paint',draw!==glow)
    mesh.name='Tide homes · '+name
    villagePaint(mesh,draw===clay?'roof':undefined)
  }
}
