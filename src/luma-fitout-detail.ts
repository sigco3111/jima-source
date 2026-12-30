import {Draw,V,col,tint} from './shape.ts'
import {TAU} from './math.ts'
import {box,lathe,panel,plum,cedar,copper,gold,ivory,sea,lagoon,flower} from './luma-draw.ts'

const {cos,sin}=Math
export const glazes=[0x358e89,0xdb5742,0xf7bd51,0x35729c,0x84ad54,0xc14f74]

/** Low cedar boxes and narrow charcoal reveals hold their edge in shade. */
export function drawer(d:Draw,x:number,y:number,z:number,w:number,h:number,hue:number){
  box(d,x,y,z,w,h,.036,hue)
  panel(d,x,y,z+.019,w-.06,h-.049,cedar,.68)
  panel(d,x,y+.009,z+.022,.143,.054,plum)
  box(d,x,y+.003,z+.031,.099,.026,.025,gold)
}

export function jar(d:Draw,x:number,y:number,z:number,r:number,h:number,hue:number){
  lathe(d,x,y,z,[[.64*r,0],[.68*r,.08*h],[r,.32*h],[r,.64*h],[.58*r,.82*h],
    [.58*r,.9*h],[.68*r,.94*h],[.66*r,h],[.43*r,h],[.41*r,.84*h],[0,.81*h]],
    (u,v)=>v>.83?plum:v>.65?gold:v===.3?ivory:tint(hue,.66+.49*v+.117*cos(u*TAU*6)),9)
}

export function book(d:Draw,x:number,y:number,z:number,w:number,h:number,c:number){
  box(d,x,y+h/2,z,w,h,w*.65,c)
  panel(d,x+.012,y+h/2,z+w*.325+.001,w-.041,h-.018,ivory,.76)
  box(d,x-w*.23,y+h/2,z,.032,h+.002,w*.67,gold)
}

export function codices(d:Draw,x:number,y:number,z:number,span:number,n:number,seed:number){
  for(let i=0;i<n;i++){
    const dx=x+span*((i+.5)/n-.5),h=.22+.104*(.5+.49*cos(i*2.4+seed))
    const width=span/n-.009
    box(d,dx,y+h/2,z,width,h,.206,glazes[(seed+i)%6])
    panel(d,dx,y+h*.69,z+.105,width*.64,h*.29,ivory)
    panel(d,dx,y+.043,z+.105,width*.96,.016,gold)
  }
}

export function spool(d:Draw,x:number,y:number,z:number,r:number,h:number,c:number){
  lathe(d,x,y,z,[[r,0],[r,.097*h],[.83*r,.12*h],[.79*r,.84*h],[r,.9*h],[r,h],[0,h]],
    (u,v)=>v>.63||v<.26?copper:tint(c,.82+.19*cos(u*TAU*4)),9)
  lathe(d,x,y+h,z,[[.27*r,0],[.29*r,.036],[0,.036]],plum,7)
}

export function barrel(d:Draw,x:number,y:number,z:number,r:number,h:number,open=false){
  lathe(d,x,y,z,[[r*.81,0],[.88*r,.13*h],[r,.52*h],[.91*r,.87*h],[.86*r,h],[.76*r,h],[.72*r,.85*h],[0,.85*h]],
    (u,v)=>v>.76?plum:tint(cedar,.74+.33*v+.21*cos(u*TAU*5)),12)
  for(const t of [.134,.869]){
    lathe(d,x,y+h*t,z,[[.931*r,-.032],[.942*r,.032]],sea,12)
  }
  if(!open)lathe(d,x,y+h,z,[[.874*r,0],[.88*r,.051],[0,.051]],copper,12)
}

export function spray(d:Draw,x:number,y:number,z:number,h:number,c:number){
  for(let i=0;i<9;i++){
    const a=i*2.39996,s=sin(a),m=cos(a),scale=h*(.69+.31*cos(2*a))
    d.sheet(2,4,(u,v)=>{
      const side=(u-.5)*h*.21*sin(Math.PI*v),r=h*(.24+.2*(i%2))*v*v
      return V(x+s*r+m*side,y+scale*v+h*.24*sin(v*Math.PI)+.031*sin(Math.PI*u)*v,z+m*r-s*side)
    },(u,v)=>col(0x235856).lerp(col(i%3===1?c:0x9dbf4e),v).multiplyScalar(u===.5?1.16:.87))
  }
}

// A family keeps the proof of its dye or carving on the wall. The old
// carrier's loop survives as a peg for two spare spindles.
export function hanging(d:Draw,w:number,shade:number,sun:number,seed:number){
  if(seed%4===1){
    box(d,0,2.327,.026,w,.117,.054,cedar)
    for(const s of [-1,1]){
      const x=s*.211*w
      box(d,x,2.324,.065,.045,.046,.102,gold)
      d.ring([x,2.228,.078],[0,0,1],.101,.014,ivory,12,3)
      box(d,x,1.81,.073,.051,.66,.056,copper)
      lathe(d,x,1.578,.073,[[.069,0],[.057,.126],[.04,.491]],shade,7)
    }
    return
  }
  if(seed%4===2){
    box(d,0,2.462,.034,w*.688,.041,.04,gold)
    for(let i=-1;i<=1;i++){
      panel(d,i*w*.201,1.946,.036,.185*w,1.013,i?shade:sea)
      for(let j=0;j<3;j++)panel(d,i*w*.201,1.551+j*.061,.04,w*.164,.024,j===2?gold:sun)
    }
    flower(d,0,2.079,.044,Math.min(w*.23,.334),sun,6+seed%3)
    return
  }
  const a=w*.5
  box(d,0,2.68,.021,w+.055,.047,.04,copper)
  panel(d,0,1.93,.024,w,1.43,plum)
  panel(d,0,1.93,.027,w-.056,1.37,shade,.77)
  if(seed%4===3){
    const r=Math.min(.261*w,.37)
    for(let j=0;j<2;j++){
      const n=j?8:4
      for(let i=0;i<n;i++){
        const a=TAU*i/n+Math.PI*.25
        d.sheet(2,2,(u,v)=>{
          const q=a+(u-.5)*.71,l=v*(j?.64*r:1.36*r)
          return [cos(q)*l,1.941+sin(q)*l,.034+.009*j]
        },(u,v)=>tint(j?ivory:sun,.65+.34*v))
      }
    }
    box(d,0,1.219,.041,w+.023,.042,.049,copper)
    return
  }
  const moon=.154*w,offset=.153*w*sin(seed*1.94)
  d.egg([offset,2.167,.032],[moon,moon,.015],sun,16,5)
  for(let i=0;i<3;i++){
    d.sheet(14,1,(u,v)=>{
      const crest=1.456+.17*i+.075*sin(u*8.2+i+seed)+.047*sin(u*18-i)
      return [(u-.5)*(w-.069),1.26+(crest-1.26)*v,.05+.003*(2-i)]
    },[sea,lagoon,0x9dc69c][i])
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*.19*w,y=2.36+.07*sin(seed+i*3)
    for(const sign of [-1,1]){
      const k=d.add(V(x,y,.054),ivory)
      d.add(V(x+sign*.084*w,y+.043,.054),ivory)
      d.add(V(x+sign*.026*w,y+.041,.054),ivory)
      d.indices.push(k,k+1,k+2)
    }
  }
  for(const s of [-1,1]){
    panel(d,(a-.021)*s,1.93,.06,.018,1.43,gold)
    box(d,(a-.048)*s,1.164,.042,.032,.168,.032,sun)
  }
  box(d,0,1.219,.041,w+.023,.042,.049,copper)
}
