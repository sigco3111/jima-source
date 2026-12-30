import {Draw,V,tint} from './shape.ts'
import {box,turn,lathe,glass,gold,plum} from './luma-draw.ts'
import {mix,TAU} from './math.ts'

const {sin,cos,abs,PI}=Math
const copper=0xc97a3e,cedar=0x884532,ivory=0xffe8ab
const sides=[-1,1]

// A leaded rosette made in two courses. The blue panes follow the turn
// of a breaking wave, with a warm amber seed at their common centre.
function rose(d:Draw,t:Draw,x:number,y:number,z:number,r:number,side:number){
  for(let k=0;k<8;k++){
    const a=TAU*k/8
    d.sheet(3,3,(u,v)=>{
      const theta=a+.53*v+.348*(2*u-1)*sin(v*2.87+.14),q=r*(.13+.73*v)
      return [x+q*sin(theta),y+q*cos(theta),z+side*.038]
    },(u,v)=>u===0||u===1?copper:tint(v>.76?0x7bd8cd:0x338bb1,.61+v+.26*sin(4*u)))
    const q=r*.834
    t.egg([x+q*sin(a),y+q*cos(a),z+side*.043],[r*.049,r*.049,.031],gold,5,3)
  }
  d.egg([x,y,z+side*.047],[r*.186,r*.186,.07],gold,8,4)
}

// Roof, window lacquer, lime wash, dyed bindings. Across a street the
// outline identifies the family even before the individual dyes resolve.
export const folkDyes=[
  [0x237373,0x286157,0xf5d69d,0xd95332], // Kinu's paired looms
  [0xbd4833,0x38537b,0xffe6b6,0x278b92], // Fumi's lookout
  [0x42548b,0x21746a,0xefad67,0xf37630], // baking ovens
  [0x85455c,0xad4431,0xfce3bc,0x258b87], // the bell keeper
  [0x61773a,0x257066,0xffcb93,0xd55043], // Kaede's herb loft
  [0x256382,0x864734,0xf8e4c3,0xe87936]  // Akio's sky window
]

export function familyRoof(d:Draw,t:Draw|undefined,site:number,y:number,w:number,z:number){
  const [tile,paint,lime,accent]=folkDyes[site]
  const far=!t
  // A single unbroken ceiling keeps the upper flat dry. The roof panels
  // sit above it so a crest can be moved without reopening an attic seam.
  box(d,0,y-.083,0,2*w+.73,.174,2*z+.8,0x633530)
  if(t){
    box(t,0,y-.034,0,2*w+.81,.053,2*z+.84,copper)
    for(const s of sides)for(let x=-w+.4;x<w;x+=.8){
      box(t,x,y-.17,s*(z+.21),.114,.142,.52,cedar)
    }
  }

  // Each pair of roof planes shares the same eave and a single rising
  // centre line. Shortening the ridge makes a hipped end for the lanterns.
  function gable(cx:number,cz:number,angle:number,a:number,b:number,h:number,hip:number,bias:number,base=y){
    const make=()=>{
      const n=far?5:Math.ceil(5+h*1.25),m=far?4:10
      for(const s of sides){
        const p=(u:number,v:number)=>{
          const q=v*2-1
          return V(mix(s*a,bias,u),base+.06+h*u**1.37+.24*q**6+.075*(1-u)**9,q*(b-u*hip))
        }
        if(t){
          // A fired roll between two shallow pans. The lower edge, return
          // and tile underneath share the same samples, even along the hip.
          // No floating strips to shimmer or cut into a curved roof.
          const segments=2*Math.max(4,Math.round(b*2.6))
          const roll=(v:number)=>v>0&&v<1&&Math.round(v*segments)%2===0 ? .034 : 0
          for(let i=0;i<n;i++){
            const band=.89+.059*(i%3)+.16*i/n
            const edge=(u:number,v:number)=>{
              const pt=p((i+u)/n,v)
              pt.y+=roll(v)+.048*(1-u)
              return pt
            }
            d.sheet(1,segments,edge,(u,v)=>{
              return tint(tile,(1.05+.07*cos(v*18+i*.35)-.23*u+roll(v)*5)*band)
            },(u,v)=>[v,1-u],s<0)
            d.sheet(1,segments,(u,v)=>{
              const pt=edge(0,v)
              pt.y-=(1-u)*.048
              return pt
            },u=>tint(tile,.48+.47*u),undefined,s<0)
          }
        }else d.sheet(n,m,p,(u,v)=>tint(tile,.77+.55*u+.12*cos(v*7)))
        for(const side of sides){
          // A gable face is recessed inside its own carved rake. On a hip
          // the same shape folds back from the outer corner as tile.
          const q=(u:number)=>p(u,side>0?1:0)
          const face=(u:number,v:number)=>{
            const pt=q(u)
            if(hip){
              pt.x=mix(bias*u,pt.x,v)
              pt.y-=.24*(1-v**4)*(1-u)
            }else{
              pt.z-=side*.28
              pt.y=mix(base-.04,pt.y,v)
            }
            return pt
          }
          if(hip){
            for(let i=0;i<n;i++)d.sheet(1,4,(u,v)=>face((u+i)/n,v),
              (u,v)=>tint(tile,.96+.24*i/n-.37*u+.068*cos(v*11+i)))
          }else d.sheet(n,far?1:3,face,(u,v)=>tint(lime,.81+.23*u+.061*sin(v*PI)-.36*v**6))
          if(t){
            const path=Array.from({length:n+1},(_,i)=>q(i/n).add(V(0,.061,0)))
            d.stroke(path,.137,hip?tile:cedar,6,n,1,false)
            t.stroke(path.map(pt=>pt.clone().add(V(0,.021,.125*side))),.037,0xffbb64,4,n,1,false)
            if(!hip){
              // The principal posts flank the circular light. Tie their
              // feet to the beam and brace outwards under the curved rake.
              const run=abs(s*a-bias),radius=Math.min(.81,h*.239)
              const post=1-(radius+.19)/run
              const sill=base+.056,Z=side*(b-.218)
              const postX=q(post).x
              const outer=q(post*.44)
              box(d,(s*a+bias)/2,sill,Z,run,.174,.148,cedar,.55)
              box(t,(s*a+bias)/2,sill+.075,Z+side*.077,run,.034,.026,copper)
              for(const u of [post*.44,post]){
                const pt=q(u)
                box(d,pt.x,(pt.y+sill)/2,Z,.143,pt.y-sill,.13,cedar,.67)
                box(t,pt.x,sill+.144,Z+side*.009,.215,.185,.163,paint)
                box(t,pt.x,sill+.209,Z+side*.012,.252,.044,.18,copper)
              }
              d.beam([outer.x,sill+.127,Z],[postX,outer.y-.08,Z],.126,.105,cedar,[0,0,1])
              // An inlaid frond on the herb loft echoes the garden below.
              if(site===4){
                const frond=(u:number)=>{
                  const pt=q(post*(1-.56*u))
                  const brace=mix(outer.y-.08,sill+.127,u)
                  return V(pt.x,mix(brace,pt.y,.46),side*(b-.256))
                }
                t.stroke([frond(0),frond(.5),frond(1)],.028,paint,5,8)
                for(let i=0;i<7;i++){
                  const stem=frond(.067+i*.104),sign=i%2?1:-1
                  t.sheet(2,4,(u,v)=>{
                    const width=(u-.5)*(.014+.164*sin(PI*v))
                    return [stem.x+s*(v*(.255+.095*sign)-width*sign),
                      stem.y+v*(-.125+.182*sign)+width,stem.z+side*(.027*sin(PI*u)+.006*v)]
                  },(u,v)=>tint(i%2?0x3b9681:0xa6ac49,.56+.52*v+.48*u))
                }
              }
            }
          }
        }
        const l=p(0,0),r=p(0,1)
        // The woven house's two roof bays meet over a shared gutter.
        if(t&&!(site===0&&cx>0&&s<0))
          d.stroke([l,p(0,.24),p(0,.5),p(0,.76),r],.113,cedar,6,m,1,false)
      }
      if(!t&&!hip)for(const side of sides){
        const radius=Math.min(.81,h*.239)
        d.egg([bias,base+h*.427,side*(b-.17)],[radius,radius,.053],glass,8,4)
      }
      if(t){
        const ridge=[0,.21,.5,.79,1].map(v=>V(bias,base+h+.094+.29*(v*2-1)**6,(b-hip)*(v*2-1)))
        d.stroke(ridge,.16,paint,8,10)
        for(const side of sides){
          const u=side*(b-hip)
          d.egg([bias,base+h+.46,u],[.175,.275,.174],gold,8,5)
          if(hip)continue
          const radius=Math.min(.81,h*.239)
          // A copper saddle closes the two rakes over the rose.
          const cy=base+h*.427
          const cap=base+h+.293
          d.sheet(2,2,(u,v)=>[bias+.57*(u-.5)*(.62+.38*v),
            cap-.294+.436*v+.093*abs(2*u-1)*(1-v),side*(b+.145+.027*sin(PI*u))],
            (u,v)=>tint(copper,.68+.59*u+.39*v))
          t.egg([bias,cap-.113,side*(b+.172)],[.052,.052,.026],gold,7,4)
          d.egg([bias,cy,side*(b-.161)],[radius,radius,.106],glass,14,5)
          d.ring([bias,cy,side*(b-.117)],[0,0,1],radius,.108,paint,28,6)
          t.ring([bias,cy,side*(b-.049)],[0,0,1],radius-.048,.035,gold,22,4)
          rose(d,t,bias,cy,side*(b-.041),radius,side)
        }
      }
    }
    turn(d,cx,cz,angle,()=>t?turn(t,cx,cz,angle,make):make())
  }

  // Ventilate a bakery, survey the bay, or let a telescope through.
  function crown(x:number,v:number,foot:number,r:number,h:number,bulb=false){
    const top=foot+h
    const n=far?8:16
    lathe(d,x,foot,v,[[.94*r,0],[r,h-.98],[1.075*r,h-.86],[1.064*r,h-.775],
      [.914*r,h-.702],[.9*r,h-.629],[.9*r,h+.22*r]],(u,k)=>k>.72?glass:paint,n)
    const profile=bulb?[[1.23,0],[1.12,.21],[.96,.51],[.71,.81],[.44,1],[.09,1.08]]:
      [[1.39,.18],[1.1,.23],[.79,.41],[.56,.71],[.37,1.04],[.08,1.62]]
    const cap=profile.map(([q,k])=>[q*r,k*r])
    lathe(d,x,top,v,cap,(u,k)=>tint(bulb?0x439494:tile,.95+.19*cos(TAU*u*5)+.55*k),n)
    d.egg([x,top+cap[5][1],v],[.143,.33,.143],gold,8,4)
    if(!t)return
    for(let j=0;j<8;j++){
      const ax=sin(j*PI/4),az=cos(j*PI/4)
      box(d,x+.91*r*ax,top-.33,v+.91*r*az,.118,1.18,.118,ivory)
      d.stroke(cap.map(([q,k])=>V(x+q*ax,top+k,v+q*az)),.043,copper,5,6)
    }
    for(const [q,k] of [[1.08,-.81],[1.11,0],[cap[0][0]/r,cap[0][1]]])d.ring([x,top+k,v],[0,1,0],r*q,.075,copper,16,4)
    if(bulb){
      // The brass transit stands clear of the moving slit on Akio's dome.
      const axis=V(-.57,.456,.85).normalize()
      const at=(l:number)=>V(x,top-.96,v).addScaledVector(axis,l)
      d.stroke([at(1.24),at(3.21)],.159,cedar,10,1)
      d.stroke([at(2.77),at(3.53)],.242,gold,12,1)
      for(const l of [2.08,2.21,2.65,2.81,3.29,3.51])t.ring(at(l),axis,l>2.7?.242:.161,.04,plum,12,5)
      t.stroke([at(3.52),at(3.551)],.191,glass,12,1)
    }else{
      const py=top+cap[5][1]
      d.stroke([[x,py,v],[x,py+1.42,v]],.039,plum,5,1)
      d.sheet(5,2,(u,k)=>[x-1.42*u,py+1.09+.099*sin(u*6)-.51*(1-u)*k,v+.19*sin(u*6)],
        (u,k)=>tint(u>.53?ivory:accent,.7+.47*k))
    }
  }
  const a=w+.58,b=z+.54
  if(site===0){
    gable(-a*.5,0,0,a*.5,b,2.87,0,-.37)
    gable(a*.5,0,0,a*.5,b,2.16,0,.21)
  }else if(site===1){
    gable(0,0,PI/2,b,a,2.63,3.28,0)
    crown(-1.25,.22,y+.28,1.16,3.97)
  }else if(site===2){
    gable(0,0,PI/2,b,a,3.58,0,.29)
    gable(-1.18,2.91,0,2.45,b-2.91+.09,2.43,0,-.34,y+.3)
  }else if(site===3){
    gable(0,0,0,a,b,2.47,3.12,0)
    gable(0,0,0,a*.54,b*.54,2.06,0,0,y+1.38)
  }else if(site===4){
    gable(0,0,0,a,b,3.3,0,-.72)
  }else{
    gable(0,0,PI/2,b,a,1.64,1.92,.23)
    crown(.66,.15,y+.3,1.73,3.08,true)
  }
  if(site===1||site===5)return
  // The baker draws through twin flues. Bind the pots below the lips.
  for(let i=0;i<(site===2?2:1);i++){
    const x=w*.61-.56*i,v=site===2?-.86:-z*.42,H=site===2?4.02+i*.33:2.78
    box(d,x,y+H/2,v,.51,H,.56,site===4?0xb65737:lime)
    box(d,x,y+H,v,.63,.19,.69,plum)
    if(t){
      lathe(d,x,y+H,v,[[.22,0],[.194,.48],[.26,.55],[.264,.68],[.151,.684],[.146,.44]],accent,10)
      for(let j=1;j<5;j++)box(t,x,y+H-j*.31,v,.528,.067,.579,cedar)
    }
  }
}
