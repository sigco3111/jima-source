import {lights,clothes,roofGear,tower} from './luma-lofts.ts'
import {shop} from './luma-shop.ts'
import {upperStorey,shutters,shade as sunshade,gallery} from './luma-gallery.ts'
import {tint,col,V} from './shape.ts'
import {Marks,box,place,panel,lathe,lantern,dye,plum,cedar,copper,ivory,gold,glass} from './luma-draw.ts'
import {lumaPlan,opening,type LumaLot} from './luma-plan.ts'
import {threshold} from './luma-threshold.ts'
import {TAU,mix} from './math.ts'

const {PI,sin,cos,abs,max}=Math

// Some families shingle right across the span. Others grow an open
// clerestory or run a ridge from the door to the work garden.
function roof(b:Marks,a:LumaLot,y:number){
  const d=b.mass,t=b.trim,[,,tile,flag]=dye[a.colour]
  const across=a.roof===2,U=(across?a.d:a.w)/2+.64,D=(across?a.w:a.d)/2+.64
  const h=a.roof===1?3.22:1.52+U*.13+.72*(.5+.5*cos(a.x))
  if(a.roof===3){
    // A rain collector shaped like a calla lily, ribs extending from
    // the cistern rim to the high vent at the crown.
    box(d,0,y,0,2*U,.23,2*D,plum)
    box(d,0,y+.16,0,2*U-.18,.135,2*D-.18,copper)
    const bell=(u:number,v:number)=>{
      const t=u*TAU,r=(1-.81*v**.76)*(1+.02*sin(12*t))
      return V(sin(t)*U*r,y+.2+v*h*1.55+.21*cos(6*t)*(1-v),cos(t)*D*r)
    }
    d.sheet(24,6,bell,(u,v)=>tint(tile,.67+.78*v+.16*cos(u*TAU*12)))
    for(let j=0;j<12;j++){
      const path=Array.from({length:7},(_,i)=>bell(j/12,i/6))
      d.stroke(path,.073,j%2?copper:gold,4,6,1,false)
    }
    const top=y+h*1.55
    lathe(d,0,top,0,[[U*.217,.04],[U*.22,.32],[U*.16,1.4]],plum,12,D/U)
    lathe(d,0,top,0,[[U*.28,1],[U*.16,1.6],[.06,2.48]],tile,12,D/U)
    d.egg([0,top+2.47,0],[.24,.36,.24],gold,8,5)
    return
  }
  if(a.roof!==1)roofGear(b,a,y,Math.abs(Math.round(a.x+a.z))%4)
  place(b,0,0,across?PI/2:0,()=>{
    box(d,0,y-.08,0,2*U,.3,2*D,plum)
    box(d,0,y+.08,0,2*U+.04,.088,2*D+.04,copper)
    for(const s of [-1,1]){
      const profile=(u:number,v:number)=>{
        const along=2*v-1
        return V(s*U*(1-u)+u*.215*U*sin(a.x),y+.125+h*u**(1.26+.34*cos(a.z))+.37*(along**6)*(1-.34*u)+.2*(1-u)**7,D*along)
      }
      // Each colour band overlaps the next in the direction of the rain.
      const n=a.roof===1?9:6
      for(let row=0;row<n;row++){
        const base=(row%3===1?.97:1.12)*(.73+.053*row)
        d.sheet(2,8,(u,v)=>profile((row+u)/n,v),
          (u,v)=>tint(tile,base*(.72+.23*sin(v*6)+.42*(1-u))+.13))
        const p=Array.from({length:9},(_,i)=>profile(row/n,i/8))
        t.stroke(p,.047,tint(tile,1.67),4,8,1,false)
      }
      // Both rakes carry copper shoes at the upturned ends.
      for(const q of [-1,1]){
        const edge=Array.from({length:10},(_,i)=>profile(i/9,s>0?1:0).setX(q*U*(1-i/9)+i/9*.215*U*sin(a.x)))
        d.stroke(edge,.131,cedar,5,9,1,false)
        t.stroke(edge.map(v=>v.clone().add(V(0,.069,s*.07))),.06,gold,4,9,1,false)
        d.sheet(9,1,(u,v)=>{
          const pt=edge[Math.round(9*u)]
          return [pt.x,mix(y,pt.y,v),s*(D-.22)]
        },(u,v)=>tint(cedar,.68+.37*u-.27*v))
      }
      d.egg([0,y+1.2,D*s-.18],[.67,.67,.125],plum,12,6)
      t.ring([0,y+1.2,D*s-.079],[0,0,1],.6,.065,gold,16,4)
      t.beam([0,y+.61,D*s-.03],[0,y+1.79,D*s-.03],.07,.07,copper)
      d.egg([.215*U*sin(a.x),y+h+.47,D*s],[.245,.44,.245],flag,7,5)
    }
    const apex=.215*U*sin(a.x)
    d.stroke([V(apex,y+h+.47,-D),V(apex,y+h+.21,0),V(apex,y+h+.47,D)],.21,tint(tile,.62),7,8)
    if(a.roof===1){
      const top=y+h+.23
      box(d,apex,top+.49,0,1.13,1.97,1.35,ivory)
      for(const s of [-1,1])box(d,apex,top+.72,s*.69,.81,.84,.06,glass)
      lathe(d,apex,top+1.37,0,[[1.53,0],[.8,.45],[.13,2.34]],tile,8)
      d.egg([apex,top+3.74,0],[.173,.29,.173],gold,8,5)
    }
  })
}

// A projecting sill, a timber screen and a small reflected wedge of sky.
function window(b:Marks,x:number,y:number,z:number,w:number,h:number,lit:boolean){
  const d=b.mass,t=b.trim
  panel(d,x,y,z,w+.2,h+.19,plum)
  panel(d,x,y,z+.014,w,h,lit?0xdb9357:0x428391,.37)
  if(lit)panel(b.lamp,x,y,z+.026,w-.076,h-.076,0xffce7a,.51)
  else t.sheet(1,1,(u,v)=>[x+w*(-.48+.83*u),y+h*(.07+.399*v-.234*u),z+.026],0x649c9a)
  box(t,x,y,z+.055,.061,h+.06,.066,cedar)
  box(t,x,y+h*.21,z+.062,w,.065,.072,cedar)
  box(t,x,y-h*.5-.04,z+.073,w+.4,.118,.26,copper)
}

function awning(b:Marks,w:number,h:number,z:number,colour:number){
  const n=Math.ceil(w/.7)
  for(let i=0;i<n;i++){
    const c=i%3===1?ivory:colour
    const edge=(u:number,v:number)=>V(w*((i+u)/n-.5),h-.39*v-.09*sin(v*PI)-.05*sin(u*PI),z+v)
    b.mass.sheet(3,3,edge,(u,v)=>tint(c,.76+.26*v+.16*sin(u*PI)))
    b.trim.sheet(4,1,(u,v)=>edge(u,1).add(V(0,-v*(.17+.059*sin(u*PI)),0)),c)
  }
  for(const s of [-1,1])b.trim.beam([s*w*.47,h-.88,z],[s*w*.47,h-.49,z+.97],.099,.086,cedar)
}

// Leave drying racks and projecting bays off a party wall. Allow for
// a neighbour's overhanging roof, even when our own storey steps back.
function sheltered(a:LumaLot,side:number){
  return lumaPlan.some(b=>{
    const run=(a.w+b.w)/2,depth=(a.d+b.d)/2
    const dx=(b.x-a.x)*a.face,dz=(b.z-a.z)*a.face
    return side?dx*side>0&&dx*side<run+1.9&&abs(dz)<depth+.35:
      dz<0&&-dz<depth+1.9&&abs(dx)<run+.35
  })
}
function wall(b:Marks,a:LumaLot,w:number,z:number,h:number,front:boolean,side:number,row:number,height:number){
  const d=b.mass,t=b.trim,[base,wall,tile,flag]=dye[a.colour]
  const x=w/2
  const salt=Math.round(a.x*23+a.z*13+1200)
  const shade=[wall,base,ivory,wall,0xffdfb0,0xdbbca7][(salt+row*5)%6]
  const wash=col(wall).lerp(col(shade),.86)
  const gap=row||side?0:opening(a,front)
  if(gap&&!a.open){
    threshold(b,a,gap,z,h,front)
  }else if(gap){
    box(d,0,(h+3.38)/2,z-.11,w,h-3.38,.22,wall)
  }else if(!row){
    box(d,0,h/2,z-.11,w,h,.22,wash,.64)
    box(d,0,.43,z-.091,w,.86,.27,base,.52)
    panel(d,0,.14,z+.053,w,.28,plum)
  }
  const seed=salt+row*23+(side?3*side:front?11:7)
  const narrow=row>0&&!front&&sheltered(a,side)
  if(row)upperStorey(b,w,z,height,h,wash,seed,tile,narrow)
  for(const s of [-1,1])box(d,(x-.13)*s,height+h/2,z,.2,h,.19,cedar,.48)
  const style=(salt+row*3+(side?2:front?1:4))%8
  const number=max(1,Math.floor(w/[3.59,2.23,2.74,2.17,3.66,2.28,3.7,2.91][style]))
  const y=height+h*(row?.5:.47),hh=row?Math.min(h*.629,1.77):1.75
  box(d,0,height+h-.083,z-.017,w+.23,.205,.295,tile)
  if(row===0&&front){
    if(w>5.4)for(const q of [-1,1])window(b,q*(w+2.3)*.25,y,z+.03,(w-4)*.35,hh,q===1&&a.roof===1)
    awning(b,Math.min(4.5,w-.1),3.55,z+.054,flag)
    return
  }
  if(gap)return
  for(let i=0;i<number;i++){
    const u=w*((i+.5)/number-.5)
    const lit=(i+row*3+a.colour+(front?1:0))%5===0
    const width=Math.min(w/number*(style===0?.782:.594),2.84)
    const lightHeight=style===5?hh*.75:hh
    if(style<4&&!narrow){
      const kind=!row&&style===3?0:style
      lights(b,kind,u,y,z+.017,width,hh,flag,lit)
    }else window(b,u,y,z+.017,width,lightHeight,lit&&(!narrow||style>=4))
    if(row&&!narrow){
      const bay=seed+3*i
      if(style>=4||style===0)shutters(t,u,y,z,width,lightHeight,w/number,bay,flag)
      const shaded=i===seed%number&&(front||seed%3===0)||front&&a.open&&number>2&&i===1
      sunshade(b,a,style,u,y,z,width,lightHeight,bay,shaded)
    }
  }
  if(!row||narrow)return
  if(side&&row===1&&(a.open||salt%3===2))clothes(b,0,height+h-.25,z+1.24,w-.62,a.colour)
  if(side&&!a.open&&salt%4!==0||!front&&!side&&a.roof!==2)return
  // Timber balconies cast dark eyebrows above the working fronts.
  if(row%2===1&&(a.open||salt%5!==1)){
    box(d,0,height-.016,z+.3,w-.39,.195,.927,plum)
    box(d,0,height+.838,z+.72,w-.4,.116,.105,copper)
    const n=Math.round(w*1.84)
    for(let i=1;i<n;i++)box(t,(i/n-.5)*(w-.692),height+.412,z+.72,.071,.84,.071,cedar)
    for(const s of [-1,1])box(t,(x-.27)*s,height+.85,z+.362,.126,.112,.745,copper)
    gallery(b,a,w,height,z,front,side,seed)
  }
}

export function house(b:Marks,a:LumaLot){
  const {w,d,face}=a
  const serial=lumaPlan.indexOf(a)
  const clock=['Post house','North dial','Salt clock'].includes(a.name)
  place(b,a.x,a.z,face===1?0:PI,()=>{
    if(!a.open){
      // A far view through a passage always sees a floor and ceiling,
      // even before the fine interior is streamed.
      box(b.mass,0,-.033,0,w-.31,.063,d,plum)
      box(b.mass,0,3.453,0,w-.37,.095,d-.39,cedar)
    }
    let span=w,length=d,left=0,front=0,h=0
    for(let row=0;row<a.levels;row++){
      if(row&&clock&&row===a.levels-1){
        place(b,left,front,0,()=>tower(b,a,h,Math.min(span,length)*.421))
        break
      }
      const rise=row===0?(a.open?3.82:3.8+.19*sin(a.x)):2.96+.401*sin(a.z+row)
      // Spare one side for a clothes gallery or the pots of a tea garden.
      if(row&&(serial+row)%3!==0&&span>4.41){
        const inset=Math.min(span-3.64,a.open?.67:1.031+.61*sin(a.x))
        const cut=Math.min(length-3.14,.58+.43*cos(a.z))
        span-=inset;length-=cut
        left+=inset*(serial%2?.41:-.41);front-=cut*.34
      }
      place(b,left,front,0,()=>{
        const axes=[[0,span,length/2],[PI,span,length/2],[PI/2,length,span/2],[-PI/2,length,span/2]]
        for(const [angle,width,depth] of axes)place(b,0,0,angle,()=>{
          const side=abs(angle)===PI/2?Math.sign(angle):0
          wall(b,a,width,depth,rise,!angle,side,row,h)
          if(!row&&a.open&&abs(angle)!==PI/2){
            for(const s of [-1,1]){
              const x=s*(w+3)/4
              box(b.mass,x,1.71,depth-.11,(w-3)/2,3.42,.22,ivory,.64)
              box(b.mass,x,.43,depth-.091,(w-3)/2,.86,.27,dye[a.colour][0])
              box(b.mass,x,.133,depth-.091,(w-3)/2,.266,.3,plum)
              box(b.mass,s*1.54,1.68,depth-.047,.24,3.36,.38,cedar)
            }
            box(b.trim,0,3.268,depth-.047,3.53,.26,.43,plum)
          }
        })
        if(row<a.levels-1){
          box(b.mass,0,h+rise-.011,0,span+.387,.167,length+.387,plum)
          box(b.mass,0,h+rise+.082,0,span+.412,.045,length+.412,copper)
        }
      })
      h+=rise
    }
    for(const s of [-1,1])lantern(b,s*(a.open?1.89:1.34),2.36,d*.5+.74,a.open?1.21:.92)
    shop(b,a)
    if(!clock)place(b,left,front,0,()=>roof(b,{...a,w:span,d:length},h))
  })
}
