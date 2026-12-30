import * as T from 'three'
import {Draw,V,col,tint,material,type Hue} from './shape.ts'
import {TAU,mix,smooth} from './math.ts'
import {walkWeight,footSample} from './people.ts'
import {walkBalance} from './walk-balance.ts'
import {walkTake} from './walk-take.ts'
import {frameBuild,type Look} from './recipe.ts'
import {folkLook} from './folk-looks.ts'
import {folkPortrait,folkInk} from './folk-portrait.ts'
import {portraitFit} from './portrait-mass.ts'
import {whiskers} from './folk-age.ts'
import {folkCoverage} from './folk-coverage.ts'
import {clothFolds} from './cloth-folds.ts'
import folk from './haven-folk.json' with {type:'json'}
import type {World} from './world.ts'

// Both distance drawings share one set of bones and the same heel strikes
// as the close performer. In one draw, keep only the indices of the tier
// selected for each walker. Only joint matrices change on ordinary frames.
const {sin,cos,sqrt,min,max,abs}=Math
const joints=18 // pelvis, chest, head, two sets of five limb joints, pleats, two palms and trailing hair
const cream=0xffedc3,gold=0xe9b35b
const sides=[-1,1] as const
const first=(s:number)=>s<0?3:8
function body(look:Look){
  const i=look.body,k=[1,1.13,.954][i],rise=look.rise??0
  // Same large landmarks as the fitted field patterns in people and sculpt.
  const frame=frameBuild(look),raw=look.build??0,spread=look.shoulders??0
  const build=raw+.262*(1-raw*raw)*frame,shoulders=spread+.371*(1-spread*spread)*frame
  const chest=[.177,.209,.16][i]+k*(.013*build+.031*shoulders)
  const head=[1.39,1.47,1.35][i]+.024*rise
  const hip=[.83,.87,.81][i]+.102*rise,ankle=.087*k
  const leg=[.093,.106,.087][i]+k*(.009*build+.014*(look.pelvis??0))
  const arm=[.509,.55,.492][i]+.054*k*(look.arms??0)
  const waist=[.145,.178,.135][i]+k*(.014*build+.022*(look.fullness??0)+.012*(look.waist??0))
  const shoulder=head-.105*k
  return {look,k,leg,arm,chest,head,hip,ankle,waist,shoulder,fit:portraitFit(look),wrist:shoulder-arm,
    elbow:shoulder-.531*arm,knee:mix(hip,ankle,.522),cycle:[1.12,1.08,1.03][i]}
}
type Frame=ReturnType<typeof body>

// Sections run hem to collar. Each section has height, width and depth
// radii, dye, and optional centre offsets. Wrapped vertices share normals.
type Row=[number,number,number,Hue,number?,number?]
type Cut=(p:T.Vector3,a:number,j:number)=>void
class Pattern extends Draw{
  ids:number[]=[]
  weights:number[]=[]
  stock:number[]=[]
  // Match the close actor's tailoring codes for body, brass, trim and hide.
  dyed(kind=0){
    while(this.stock.length<this.count)this.stock.push(kind)
  }
  start=0
  far=false
  join(a:number,b=a,weight?:number|((y:number)=>number)){
    this.dyed()
    for(let i=this.ids.length/4;i<this.count;i++){
      const w=typeof weight==='function'?weight(this.pos[i*3+1]):weight??0
      this.ids.push(this.start+a,this.start+b,0,0)
      this.weights.push(1-w,w,0,0)
    }
  }
  rings(rows:Row[],n:number,cut?:Cut){
    const p=V(),c=col(0)
    for(let j=0;j<rows.length;j++){
      const [h,w,d,colour,z=0,x=0]=rows[j],tone=col(colour)
      const offset=this.count
      for(let i=0;i<n;i++){
        const a=TAU*i/n
        p.set(x+w*sin(a),h,z+d*cos(a))
        cut?.(p,a,j)
        c.copy(tone).multiplyScalar(.96+.065*cos(a+.39)+.032*sin(5*a+.31*j))
        const v=this.add(p,c,i/n,j/(rows.length-1))
        if(j){
          const next=i+1===n?offset:v+1
          this.quad(v-n,next-n,next,v)
        }
      }
    }
  }
  // A half-course follows the sweep of the comb or cloth pattern.
  // Keep the outer contour round without subdividing every sleeve.
  curves(rows:Row[],n:number){
    const path:Row[]=[]
    for(let i=0;i<rows.length-1;i++){
      const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],e=rows[min(rows.length-1,i+2)]
      const mid=(k:0|1|2|4|5)=>.5625*((b[k]??0)+(c[k]??0))-.0625*((a[k]??0)+(e[k]??0))
      path.push(b,[mid(0),max(.0005,mid(1)),max(.0005,mid(2)),col(b[3]).lerp(col(c[3]),.5),mid(4),mid(5)])
    }
    path.push(rows[rows.length-1])
    this.rings(path,n)
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,c:Hue,n=7,tilt=0){
    const rise=sin(tilt)*h
    this.rings([
      [y-h,.14*w,.14*d,tint(c,.73),z,x-rise],
      [y-.41*h,.91*w,.91*d,tint(c,.91),z,x-.41*rise],
      [y+.4*h,.92*w,.92*d,c,z,x+.4*rise],
      [y+h,.14*w,.14*d,tint(c,1.13),z,x+rise]
    ],n)
  }
  // A small painted mark on a curved surface. No disconnected lines or
  // alpha sorting between the eyes, jacket seams and buckles.
  mark(x:number,y:number,z:number,w:number,h:number,c:Hue,tilt=0,bow=0){
    const a=this.add(V(x-w,y-tilt,z-bow),c)
    this.add(V(x,y-h,z),c)
    this.add(V(x+w,y+tilt,z-bow),c)
    this.add(V(x,y+h,z),c)
    this.quad(a,a+1,a+2,a+3)
  }
  cabochon(x:number,y:number,z:number,w:number,h:number,r:number,c:Hue,n=7){
    const p=this.add(V(x,y,z+r),c)
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      this.add(V(x+sin(a)*w,y+cos(a)*h,z),tint(c,.86+.26*cos(a)))
      this.indices.push(p,p+1+(i+1)%n,p+i+1)
    }
  }
  piping(points:number[][],radius:number,dye:Hue){
    const i=this.count
    for(let j=0;j<points.length;j++){
      const [x,y,z]=points[j],a=points[max(0,j-1)],b=points[min(j+1,points.length-1)]
      const theta=Math.atan2(b[1]-a[1],b[0]-a[0])
      this.add(V(x+sin(theta)*radius,y-cos(theta)*radius,z),dye)
      this.add(V(x-sin(theta)*radius,y+cos(theta)*radius,z),dye)
      if(j){const k=i+2*j;this.quad(k-2,k,k+1,k-1)}
    }
  }
  tape(path:number[][],radius:number,dye:Hue){
    const samples=[path[0]]
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.035)
      for(let j=1;j<=n;j++)samples.push([mix(a[0],b[0],j/n),mix(a[1],b[1],j/n),mix(a[2],b[2],j/n)])
    }
    this.piping(samples,radius,dye)
  }
  // Sew along an existing course. Both edges inherit its drape, even
  // around the back where a flat ribbon would slide off the cloth.
  stitch(start:number,n:number,lo:number,hi:number,width:number,c:Hue,dip=0){
    const i=this.count
    for(let j=lo;j<=hi;j++){
      const k=3*(start+j%n),a=TAU*j/n
      const x=this.pos[k]+.0025*sin(a),y=this.pos[k+1]-dip*sin(Math.PI*(j-lo)/(hi-lo)),z=this.pos[k+2]+.0025*cos(a)
      this.add(V(x,y-width,z),c)
      this.add(V(x,y+width,z),c)
      if(j>lo){const v=i+(j-lo)*2;this.quad(v-2,v,v+1,v-1)}
    }
  }
  // Project embroidery and eyelids once in the rest pose. Use the actual
  // cut so a side view stays attached across builds and cheek shapes.
  fasten(start:number,end:number,from:number,raised:number,side=1){
    const p=this.pos,indices=this.indices
    for(let v=from*3;v<p.length;v+=3){
      let front=-Infinity
      const x=p[v],y=p[v+1]
      for(let j=start;j<end;j+=3){
        const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3
        const ya=p[a+1],yb=p[b+1],yc=p[c+1]
        if(y<min(ya,yb,yc)||y>max(ya,yb,yc))continue
        const xa=p[a],xb=p[b],xc=p[c]
        if(x<min(xa,xb,xc)||x>max(xa,xb,xc))continue
        const area=(xb-xa)*(yc-ya)-(yb-ya)*(xc-xa)
        if(abs(area)<1e-9)continue
        const u=((x-xa)*(yc-ya)-(y-ya)*(xc-xa))/area
        const w=((y-ya)*(xb-xa)-(x-xa)*(yb-ya))/area
        if(u>=-1e-6&&w>=-1e-6&&u+w<=1.000001)
          front=max(front,side*((1-u-w)*p[a+2]+u*p[b+2]+w*p[c+2]))
      }
      if(front>-Infinity)p[v+2]=side*(front+raised)
    }
  }
}

function bindLeg(d:Pattern,j:number,knee:number,hip:number,k:number){
  d.dyed()
  for(let v=d.ids.length/4;v<d.count;v++){
    const y=d.pos[v*3+1]
    const other=y<knee+.075*k?j+1:0
    const w=other?smooth(knee+.074*k,knee-.074*k,y):smooth(hip-.162*k,hip+.062*k,y)
    d.ids.push(d.start+j,d.start+other,0,0)
    d.weights.push(1-w,w,0,0)
  }
}

// Preserve the silhouette and the actual dye changes of chapterlegs:
// knitted stockings and a pleated wrap, or split shorts and sea boots.
function summer(d:Pattern,f:Frame){
  const {look,hip,knee,ankle,k,leg,waist}=f
  const skirt=look.outfit===8,shorts=skirt?0x38243f:0x2d4a56
  const sock=skirt?0x392c4a:0xe8ecce
  const toe=skirt?0x5e3536:0xcde2cc,sole=skirt?0x33202d:0x28585a
  const high=hip+.079*k
  d.rings([[hip-.066*k,leg*1.6,.09*k,shorts],[hip+.006*k,leg*(skirt?1.71:1.92),.106*k,shorts,-.005*k],
    [high,waist*.91,.089*k,shorts]],d.far?8:12)
  d.join(0)
  for(const s of sides){
    const x=s*leg,j=first(s),hem=hip-.182*k,cuff=knee-(skirt?.043:.127)*k
    const colour=look.skin
    d.rings([[cuff-.016*k,.044*k,.047*k,tint(colour,.78),-.004*k,x],
      [knee-.021*k,.043*k,.048*k,colour,.004*k,x],[knee+.036*k,.047*k,.05*k,colour,.005*k,x],
      [hem-.029*k,.065*k,.068*k,colour,-.003*k,x],[hem+.047*k,.071*k,.073*k,tint(colour,.61),0,x]],d.far?6:10)
    d.dyed(1)
    d.rings([[hem,.079*k,.08*k,skirt?shorts:0xd7ca93,0,x],
      [hem+.011*k,.08*k,.081*k,shorts,0,x],[hip-.056*k,leg*.97,.102*k,shorts,-.005*k,skirt?x*.885:x],
      [hip+.041*k,leg*.76,.089*k,shorts,-.006*k,x*.882]],d.far?6:9)
    bindLeg(d,j,knee,hip,k)
    const shaft:Row[]=[[ankle-.01*k,.051*k,.055*k,sock,0,x],[ankle+.035*k,.045*k,.048*k,tint(sock,.74),0,x],
      [mix(ankle,cuff,.69),skirt?.054*k:.061*k,.06*k,sock,-.006*k,x],[cuff-.022*k,.054*k,.056*k,sock,0,x],
      [cuff-.012*k,.054*k,.054*k,skirt?gold:sole,0,x],[cuff,.051*k,.052*k,sock,0,x]]
    if(!d.far&&!skirt){
      shaft.splice(2,1,
        [ankle+.058*k,.059*k,.063*k,sock,0,x],
        [ankle+.075*k,.064*k,.068*k,tint(sock,1.02),-.002*k,x],
        [ankle+.086*k,.057*k,.061*k,tint(0xe6a582,.84),0,x],
        [ankle+.098*k,.057*k,.062*k,tint(sock,.78),.004*k,x],
        [mix(ankle,cuff,.67),.065*k,.072*k,sock,-.004*k,x],
        [mix(ankle,cuff,.81),.065*k,.07*k,tint(sock,.88),-.003*k,x])
    }
    d.rings(shaft,d.far?5:12,(p,a,i)=>{
      if(!d.far&&!skirt&&i>1&&i<shaft.length-3)p.y+=.009*k*sin(2*a+.67*i)
    })
    d.join(j+1,j+2,y=>smooth(ankle+.081*k,ankle-.014*k,y))
    d.rings([[.004*k,.056*k,.125*k,sole,.051*k,x],[.021*k,.063*k,.134*k,sole,.051*k,x],
      [.035*k,.064*k,.132*k,skirt?0x784439:cream,.051*k,x],[.064*k,.063*k,.119*k,toe,.044*k,x],
      [.095*k,.057*k,.091*k,skirt?toe:sole,.018*k,x],[.14*k,.051*k,.057*k,sole,-.003*k,x]],d.far?6:14)
    if(!d.far)for(let h=0;h<2;h++)d.mark(x,(.081+.022*h)*k,(.139-.023*h)*k,.039*k,.005*k,skirt?gold:cream,s*.004)
    d.dyed(7)
    d.join(j+2)
  }
  if(!skirt)return
  const violet=0x734168,belt=0x22716b
  const w=max(waist+.014*k,leg*1.78)
  d.rings([[hip-.221*k,.218*k,.173*k,gold],[hip-.212*k,.218*k,.174*k,violet],
    [hip-.086*k,.211*k,.164*k,violet],[hip+.046*k,w,.133*k,tint(violet,.77)],
    [hip+.048*k,w,.131*k,belt],[hip+.091*k,w-.008*k,.12*k,belt]],d.far?12:30,
    (p,a,j)=>{
      const fold=sin(7*a+.52)*.009*smooth(3,0,j)
      p.z+=cos(a)*fold
      p.x+=sin(a)*fold
      p.y+=k*(.012*cos(a)-.011*sin(a-.37)+.004*sin(7*a))*smooth(3,0,j)
    })
  // The front fold rides the leading thigh and the back takes the other.
  // On the outer seam we hand the cloth back to the leg on that side.
  d.dyed()
  for(let v=d.ids.length/4;v<d.count;v++){
    const x=d.pos[v*3],y=d.pos[v*3+1],z=d.pos[v*3+2]
    const lead=smooth(.046*k,-.17*k,y-hip),side=smooth(.69,.046,abs(z)/(abs(x)+.001))
    d.ids.push(d.start,d.start+first(x<0?-1:1),d.start+(z>0?13:14),0)
    d.weights.push(1-lead,lead*side,lead*(1-side),0)
  }
  if(!d.far){
    d.oval(w*.46,hip+.065*k,.113*k,.018*k,.018*k,.012*k,gold,7)
    d.mark(w*.56,hip-.004*k,.138*k,.026*k,.061*k,belt,-.011*k)
    d.join(0)
  }
}

function trousers(d:Pattern,f:Frame){
  const {look,hip,knee,ankle,k,leg}=f,keeper=look.outfit===6
  if(look.outfit>=8)return summer(d,f)
  const wool=col(keeper?0x314368:0x746c60).lerp(tint(look.cloth,keeper?.36:.8),keeper?.21:.18)
  const hide=col(keeper?0x883f33:0x613d30).lerp(tint(look.cloth,.094),.13)
  const sole=keeper?0x393040:0x362f35
  const high=hip+(keeper?.131:.04)*k
  const hem=keeper?knee-.098*k:ankle+.084*k
  d.rings([[hip-.066*k,.71*leg,.038*k,tint(wool,.68)],
    [hip-.023*k,1.71*leg,.109*k,wool,-.012*k],[high,keeper?1.55*leg:1.73*leg,.102*k,wool]],d.far?8:14)
  d.join(0)
  for(const s of sides){
    const x=s*leg,j=first(s),r=leg*(keeper?1.08:.97)
    const rows:Row[]=[[hem,.061*k,.065*k,tint(wool,.59),0,x]]
    if(!d.far)rows.push([hem+.016*k,.071*k,.077*k,tint(wool,.66),.003,x],
      [hem+.028*k,.064*k,.069*k,tint(wool,1.02),-.006,x],
      [hem+.053*k,.084*k,.087*k,wool,-.003,x])
    if(!keeper)rows.push([knee-.061*k,r*.823,r*.843,tint(wool,1.063),-.005,x],
      [knee-.033*k,r*.756,r*.77,tint(wool,.739),-.003,x])
    rows.push([knee,r*.82,r*.88,tint(wool,.985),.006,x])
    if(!d.far)rows.push([knee+.048*k,r*.88,r*.92,tint(wool,1.04),.006,x])
    rows.push([hip-.139*k,r,r*1.055,wool,.003,x],
      [hip-.014*k,r*.995,r*1.23,tint(wool,.92),-.012,x],
      [high,r*(keeper?.7:.815),r*.9,tint(wool,.66),-.005,x*.846])
    const cut=d.indices.length
    const cloth=d.count,trouserSides=d.far?6:14
    d.rings(rows,trouserSides,(p,a,i)=>{
      if(i>0&&i<rows.length-2){
        p.y+=.015*k*sin(a+s*i)
        const fold=(d.far?.006:.008)*k*sin(4*a+i*2.2)
        p.x+=fold*sin(a)
        p.z+=fold*cos(a)
      }
      if(i>=rows.length-2)p.x-=s*.012*k
    })
    if(!d.far){
      const end=d.indices.length,pockets=d.count
      d.tape([[x*.43,hip-.032*k,-r*1.21],[x*.5,hip-.116*k,-r],
        [x*.88,hip-.137*k,-r],[x*1.32,hip-.118*k,-r],[x*1.42,hip-.028*k,-r]],.0024*k,tint(wool,.51))
      d.piping([[x*.43,hip-.032*k,-r*1.21],[x*.87,hip-.043*k,-r*1.354],
        [x*1.42,hip-.028*k,-r*1.19]],.004*k,tint(wool,.61))
      d.fasten(cut,end,pockets,.004,-1)
      const slash=d.count
      d.piping([[x*1.06,hip+.021*k,r*1.13],[x*1.38,hip-.042*k,r*1.12],
        [x*1.65,hip-.086*k,r*.984]],.003*k,tint(wool,1.43))
      d.fasten(cut,end,slash,.004)
      // The outer trouser seam follows the hip and calf through the knee.
      for(let row=0;row<rows.length;row++){
        const j=(cloth+row*trouserSides+(s>0?4:10))*3
        const v=d.add(V(d.pos[j]+s*.002,d.pos[j+1],d.pos[j+2]-.002),tint(wool,.4))
        d.add(V(d.pos[j]+s*.002,d.pos[j+1],d.pos[j+2]+.002),tint(wool,.62))
        if(row)d.quad(v-2,v,v+1,v-1)
      }
    }
    bindLeg(d,j,knee,hip,k)
    // Rolled stockings and boot shaft follow the shin. The shoe rolls
    // around its real heel and forefoot pivots separately at toe-off.
    const shaft:Row[]=[[ankle-.042*k,.056*k,.063*k,hide,0,x]]
    const wrap=0x987454
    if(keeper){
      shaft.push([ankle+.072*k,.059*k,.061*k,tint(hide,1.39),0,x],[ankle+.079*k,.052*k,.058*k,wrap,0,x])
      if(!d.far)for(let h=1;h<5;h++)shaft.push([mix(ankle+.079*k,hem,h/5),.055*k,.055*k,h%2?0xc2a580:wrap,0,x])
    }else if(!d.far){
      shaft.push([hem-.051*k,.06*k,.066*k,hide,0,x],[hem-.043*k,.062*k,.066*k,sole,0,x],
        [hem-.029*k,.062*k,.067*k,tint(hide,1.51),0,x],[hem-.02*k,.059*k,.061*k,hide,0,x])
    }
    shaft.push([hem+.03*k,.061*k,.064*k,keeper?wrap:hide,0,x])
    const seam=d.count
    d.rings(shaft,d.far?5:12,(p,a,i)=>{
      if(keeper&&i>1&&i<shaft.length-1)p.y+=sin(a)*k*.013*s
    })
    if(!d.far&&keeper){
      for(let i=2;i<shaft.length-1;i++)d.stitch(seam+i*12,12,0,12,.0021*k,tint(wrap,.53))
      d.oval(x+s*.049*k,hem-.007*k,.034*k,.014*k,.015*k,.009*k,gold,6)
      d.oval(x+s*.049*k,hem-.007*k,.04*k,.01*k,.011*k,.008*k,0x2e898b,6)
    }
    d.join(j+1,j+2,y=>smooth(ankle+.082*k,ankle-.014*k,y))
    const boot:Row[]=[[.003*k,.06*k,.128*k,sole,.053*k,x],[.025*k,.069*k,.14*k,sole,.053*k,x],
      [.059*k,.066*k,.136*k,hide,.052*k,x],[.097*k,.055*k,.071*k,tint(hide,1.18),.005*k,x]]
    const tread=d.count
    d.rings(boot,d.far?6:14,(p,a,r)=>{
      if(r===0)p.y+=.008*k*max(0,cos(a))**5
      if(r===2)p.y+=.018*k*max(0,-cos(a))
    })
    if(!d.far){
      d.stitch(tread+14,14,0,14,.003*k,keeper?0xde9e58:tint(hide,1.84))
      d.mark(x,.069*k,.163*k,.039*k,.006*k,keeper?gold:tint(hide,1.36))
      for(let i=0;i<2;i++)d.piping([[x-.043*k,(.074+i*.011)*k,(.121-i*.02)*k],
        [x,(.07+i*.012)*k,(.147-i*.023)*k],[x+.043*k,(.074+i*.011)*k,(.121-i*.02)*k]],.0035,tint(hide,1.57))
    }
    d.dyed(7)
    d.join(j+2)
  }
}

function jacket(d:Pattern,f:Frame){
  const {look,k,leg,hip,head,chest,waist,shoulder,elbow,wrist}=f
  const {cloth,trim,skin,outfit}=look,keeper=outfit===6,pilot=outfit===7,knit=outfit===8,storm=outfit===9
  const top=keeper?trim:cloth,edge=keeper?cloth:trim,dark=tint(cloth,.56)
  const hem=hip+(keeper?.111:knit?.067:pilot?.016:-.02)*k
  const w=keeper||knit?max(waist,leg*1.756):2.04*leg+.011*k
  const depth=keeper?.121:knit?.127:.147
  const row:Row[]=[[hem,w,depth*k,keeper?0x273549:dark,-.004*k]]
  if(!d.far)row.push([hem+.012*k,w+.001,(depth+.002)*k,keeper?0xc34b45:top,-.004*k],
    [hem+.018*k,w+.003,(depth+.004)*k,keeper?gold:top,-.004*k],
    [hem+.023*k,w+.003,(depth+.004)*k,keeper?0x8d3525:top,-.004*k],
    [hem+.048*k,w-.003,(depth-.001)*k,keeper?0x213752:tint(top,.82),-.003*k])
  row.push([hem+.057*k,w-.006,depth*k,top],
    [hip+.163*k,waist+.009*k,.119*k,top],
    [shoulder-.145*k,chest-.013*k,.134*k,top,.006*k],
    [shoulder-.059*k,chest+.01*k,.133*k,tint(top,.88)],
    [shoulder+.012*k,chest+.015*k,.111*k,tint(top,.93)],
    [shoulder+.065*k,chest*.738,.093*k,tint(top,1.025)],
    [head-.016*k,.055*k,.057*k,tint(top,.83)])
  const panel=d.count,cut=d.indices.length
  d.rings(row,d.far?9:16,(p,a,j)=>{
    if(j<row.length-3){
      p.y+=k*.007*sin(5*a+j*.31)
      p.x+=k*.005*sin(a*6+j*.36)
      p.z+=k*.006*cos(5*a-j)
    }
    if(j===row.length-2)p.y-=k*.011*abs(sin(a))
  })
  const carry=(y:number)=>smooth(hip+.038*k,hip+.256*k,y)
  if(knit)d.dyed(5)
  if(!d.far){
    d.dyed()
    d.stitch(panel+16,16,0,16,.0036*k,keeper?gold:tint(top,.59))
    if(pilot||knit){
      const yoke=panel+16*(row.length-4)
      d.stitch(yoke,16,4,12,.006*k,tint(top,.39),.026*k)
      d.stitch(yoke,16,4,12,.0025*k,col(top).lerp(col(trim),.43),.022*k)
      d.piping([[0,shoulder-.079*k,-.139*k],[0,shoulder-.169*k,-.132*k],
        [0,hip+.157*k,-.124*k],[0,hem+.051*k,-depth*k-.01]],.0024*k,tint(top,.61))
    }
    d.dyed(4)
  }
  d.join(0,1,carry)
  if(keeper||storm){
    const cape:Row[]=keeper?[
      [shoulder-.092*k,chest+.043*k,.159*k,tint(cloth,.8),-.007],
      [shoulder-.085*k,chest+.043*k,.161*k,gold,-.007],
      [shoulder-.078*k,chest+.042*k,.164*k,cloth,-.007],
      [shoulder+.026*k,chest+.021*k,.14*k,tint(cloth,.77),-.004],
      [shoulder+.06*k,chest-.012*k,.129*k,cloth,-.009],
      [head+.003*k,.076*k,.081*k,tint(cloth,1.29)]
    ]:[
      [shoulder-.117*k,chest*.81,.089*k,dark,-.112*k],
      [shoulder-.061*k,chest*.91,.121*k,cloth,-.102*k],
      [shoulder+.043*k,chest*.92,.113*k,cloth,-.068*k],
      [head-.013*k,.094*k,.088*k,trim,-.045*k]
    ]
    const rim=d.count
    d.rings(cape,d.far?9:16,(p,a,i)=>{
      if(keeper){
        const edge=.103*abs(sin(a+.141))-.019*max(0,-cos(a))+.011*sin(3*a)
        p.y+=k*edge*[1,1,1,.25,.023,0][i]
        if(i<4)p.x-=.013*k*sin(a)**3
      }
      else p.y+=k*.018*max(0,1-i/3)*sin(3*a)
    })
    if(!d.far){
      d.dyed()
      d.stitch(rim,16,4,12,.004,keeper?gold:tint(top,.58))
      d.dyed(4)
    }
    d.join(1)
  }
  const neck=mix(1,f.fit.neck,.84),band=(knit?.078:.081)+.043*(neck-1)
  d.rings([[head-.057*k,(band+.01)*k,.08*k,dark],
    [head-.003*k,band*k,.073*k,cloth],[head+.004*k,band*k,.073*k,knit?top:edge],
    [head+.009*k,.052*k*neck,.048*k*neck,dark]],d.far?7:16,
    (p,a)=>{p.y-=max(0,cos(a))*(pilot?.057:.022)*k})
  d.dyed(4)
  d.rings([[head-.061*k,.058*k*neck,.053*k*neck,tint(skin,.67)],
    [head+.071*k,.051*k*neck,.047*k*neck,skin]],d.far?6:14)
  d.dyed(1)
  d.join(1,2,y=>smooth(head-.012*k,head+.071*k,y))
  if(!d.far){
    const end=d.indices.length,front=d.count
    if(pilot){
      // Open lapels and the pale shirt beneath the watch coat.
      d.sheet(6,7,(u,v)=>[
        (u-.5)*.143*k*(.003+.997*v)**.79,
        shoulder+(-.116+.211*v-.012*v*abs(2*u-1))*k,
        .124*k
      ],(u,v)=>tint(u<.5?0xc9dcca:0xabc8c4,.79+.29*v))
      for(const s of sides){
        d.tape([[0,shoulder-.117*k,.152*k],[s*.102*k,shoulder-.025*k,.135*k],
          [s*.099*k,shoulder+.002*k,.135*k],[s*.064*k,head-.019*k,.119*k]],.004,tint(trim,.85))
        const px=s*.1*k,py=shoulder-.147*k
        d.sheet(4,4,(u,v)=>[px+(u-.5)*.096*k,py+k*(-.082+.099*v+.023*(u-.5)*s+.009*abs(u-.5)),.129*k],
          (u,v)=>tint(cloth,v>.81?1.32:v>.7?.43:u<.22?.68:.88))
      }
      d.tape([[0,hem+.014*k,.14*k],[0,hem+.059*k,.146*k],[0,hip+.163*k,.123*k],
        [0,shoulder-.145*k,.14*k],[0,shoulder-.113*k,.15*k]],.005,dark)
    }else if(storm){
      for(const s of sides){
        d.tape([[s*.041*k,head-.036*k,.097*k],[s*.059*k,shoulder-.048*k,.138*k],
          [s*.051*k,shoulder-.153*k,.143*k]],.0055,trim)
        d.mark(s*.051*k,shoulder-.152*k,.144*k,.007,.014,gold)
      }
      d.mark(0,shoulder-.109*k,.143*k,.043*k,.02*k,trim,.003)
      d.tape([[-.136*k,hip+.074*k,.091*k],[-.083*k,hip+.117*k,.123*k],[0,hip+.121*k,.144*k],
        [.083*k,hip+.117*k,.123*k],[.136*k,hip+.074*k,.091*k]],.005,dark)
    }else if(knit){
      d.tape([[-.067*k,head-.031*k,.074*k],[0,shoulder-.111*k,.145*k],
        [.067*k,head-.031*k,.074*k]],.0032,gold)
      d.cabochon(0,shoulder-.111*k,.147*k,.014,.021,.012,0xcc5e32,6)
    }else{
      d.tape([[-.084*k,head-.021*k,.091*k],[0,shoulder-.036*k,.155*k],
        [.104*k,head-.059*k,.116*k]],.012,col(cloth).lerp(col(trim),.33))
      d.cabochon(0,hem+.02*k,.127*k,.019,.014,.009,gold)
      d.mark(.011*k,hem+.02*k,.136*k,.009,.008,0x328b84)
      for(let j=0;j<4;j++){
        d.cabochon((.105+.014*sin(j*TAU/4))*k,shoulder+.009*k+.014*cos(j*TAU/4),.129*k,
          .016,.015,.01,0xe86433,5)
      }
      d.cabochon(.105*k,shoulder+.009*k,.141*k,.01,.012,.014,gold,6)
    }
    d.fasten(cut,end,front,.006*k)
    d.dyed(4)
    if(pilot){
      // The collar must sit on the shirt flap with the shirt's matte
      // response. The metal fasteners are the only reflective layer.
      const base=d.sheet(4,3,(u,v)=>[(u-.5)*.081*k,head-(.025+.047*v)*k,.114*k],
        (u,v)=>tint(0xb1c6bb,.65+.26*v))
      d.fasten(cut,end,base,.007*k)
    }
    const buttons=d.count
    if(pilot){
      for(const s of sides){
        d.sheet(3,3,(u,v)=>[s*(.009+.054*u)*k,head-(.031+.052*u*(1-v)-.008*v)*k,.094*k],
          (u,v)=>tint(0xd8e2c4,.7+.23*v))
      }
      d.tape([[.014*k,shoulder-.119*k,.151*k],[.014*k,head-.043*k,.121*k]],.002,tint(cloth,.76))
      d.tape([[.06*k,shoulder-.201*k,.134*k],[.081*k,shoulder-.191*k,.134*k],
        [.1*k,shoulder-.202*k,.13*k],[.121*k,shoulder-.192*k,.129*k]],.005,trim)
      d.dyed(4)
      for(const s of sides)d.mark(s*.1*k,shoulder-.156*k,.136*k,.008*k,.008*k,0xc48647)
    }else if(keeper){
      for(const s of sides){
        d.tape([[.109*k,shoulder+.009*k,.138*k],[(.11+.013*s)*k,shoulder-.048*k,.153*k],
          [(.112+.029*s)*k,shoulder-.086*k,.128*k]],.0027,0xe4763f)
        d.mark((.112+.029*s)*k,shoulder-.086*k,.136*k,.005,.018,gold)
      }
      for(let j=0;j<3;j++){
        const a=(.046+j*.021)*k,b=hem+(.091+.051*j)*k
        d.piping([[a-.017,b-.005,.132*k],[a+.016,b+.005,.123*k]],.006,tint(trim,.47))
        d.mark(a+.017,b+.005,.14*k,.005,.005,cloth)
      }
    }else if(storm){
      d.tape([[-.021*k,shoulder-.11*k,.15*k],[0,shoulder-.115*k,.15*k],[.022*k,shoulder-.107*k,.15*k]],.003,tint(top,.59))
    }
    if(pilot)for(let r=0;r<6;r++){
      const y=hip+(.084+.061*r)*k
      d.mark(0,y,(r<1?.12:.143)*k,.006*k,.006*k,gold)
    }
    d.fasten(cut,end,buttons,.0085*k)
    d.dyed(2)
    d.join(0,1,carry)
  }
  for(const s of sides){
    const x=s*chest,j=first(s)+3
    const size=k*((keeper?.824:.937)+.09*(look.upperArm??0)+.056*(look.fullness??0))
    const arm:Row[]=[[wrist-.008*k,.042*size,.045*size,dark,0,x],
      [wrist+.034*k,.053*size,.054*size,keeper?cloth:top,0,x]]
    if(!d.far)arm.push([wrist+.041*k,.055*size,.055*size,edge,0,x],
      [wrist+.049*k,.059*size,.057*size,tint(top,.64),0,x],
      [wrist+.074*k,.06*size,.061*size,tint(top,.98),0,x],
      [wrist+.093*k,.056*size,.059*size,tint(top,.81),-.002,x],
      [wrist+.142*k,.065*size,.066*size,top,.001,x])
    arm.push([elbow-.046*k,.065*size,.064*size,tint(top,1.02),-.003,x],
      [elbow-.006*k,.061*size,.067*size,tint(top,.78),-.006,x],
      [elbow+.027*k,.065*size,.066*size,tint(top,.96),0,x],
      [shoulder-.094*k,.073*size,.081*size,top,0,x],
      [shoulder-.036*k,.08*size,.085*size,top,0,x*.993],
      [shoulder-.007*k,.077*size,.082*size,top,0,x*.972],
      [shoulder+.022*k,.066*size,.074*size,tint(top,1.05),0,x*.924],
      [shoulder+.045*k,.054*size,.056*size,tint(top,1.08),0,x*.861],
      [shoulder+.057*k,.033*size,.039*size,tint(top,1.08),0,x*.789],
      [shoulder+.06*k,.001*size,.001*size,top,0,x*.766])
    const sleeve=d.count,n=d.far?6:13
    d.rings(arm,n,(p,a,i)=>{
      if(i>=arm.length-5)p.y-=.004*k*s*sin(a)
      if(i>3&&i<arm.length-5){
        p.y+=k*.012*sin(2*a+i)
        p.z+=k*.003*cos(a*3-i)
        if(!d.far){
          const fold=sin(4*a+1.61*i)*k*.005
          p.x+=sin(a)*fold
          p.z+=cos(a)*fold
        }
      }
    })
    if(!d.far){
      d.dyed()
      d.stitch(sleeve+n,n,0,n,.003*k,pilot||storm?trim:tint(top,.68))
      d.stitch(sleeve+n*(arm.length-6),n,0,n,.0016*k,tint(top,.78))
      d.cabochon(x,wrist+.017*k,.051*size,.009*k,.009*k,.005*k,gold,6)
      d.dyed(4)
    }
    d.join(j,j+1,y=>smooth(elbow+.052*k,elbow-.052*k,y))
    d.rings([[wrist-(d.far?.152:.096)*k,.009*k,(d.far?.016:.032)*k,tint(skin,.88),.005*k,x-.006*s],
      [wrist-.088*k,.019*k,.039*k,skin,.002*k,x-.002*s],
      [wrist-.053*k,.021*k,.043*k,skin,0,x],[wrist+.023*k,.023*k,.029*k,tint(skin,.73),0,x]],d.far?5:6)
    if(!d.far){
      d.oval(x-s*.014*k,wrist-.065*k,.038*k,.013*k,.036*k,.014*k,skin,4,.307*s)
      for(let finger=0;finger<4;finger++){
        const h=wrist-[.129,.146,.152,.143][finger]*k,away=(finger-1.5)*.017*k
        d.rings([[h,.005*k,.006*k,tint(skin,.83),away+.003*k,x-.025*s],
          [h+.021*k,.01*k,.009*k,skin,away+.003*k,x-.011*s],
          [wrist-.08*k,.015*k,.011*k,skin,away+.002*k,x-.002*s]],4)
      }
    }
    d.dyed(1)
    d.join(s<0?15:16)
  }
}

function portrait(d:Pattern,f:Frame){
  const {look,head}=f,{hair,hairColor,skin,accessory}=look
  const {fit}=f,h=head+fit.y,z=fit.z-.004,k=fit.scale/.816
  const light=col(hairColor).lerp(col(cream),.048)
  const lean=look.sweep??0,l=look.length??0,n=d.far?9:22
  const resident=folk[d.start/joints]
  const surface=folkPortrait(d,look,head,d.far)
  d.dyed(1)
  folkInk(d,look,surface,d.far,resident.age,whiskers[resident.name])
  d.dyed(3)
  const roots=d.count
  if(!d.far)for(const s of sides){
    const x=s*.081*k,b=h+.113*k
    d.oval(x,b,z-.019,.016*k,.027*k,.017*k,skin,9,s*.14)
    d.oval(x+.007*s,b,z-.011,.01*k,.018*k,.011*k,tint(skin,.65),7,s*.14)
    d.dyed(1)
    if(accessory===3){
      d.oval(x,b-.025*k,z-.016,.006,.006,.006,gold,6)
      d.oval(x,b-.041*k,z-.014,.006,.013,.007,look.trim,6)
      d.dyed(2)
    }
  }
  if(hair!==7){
    const short=hair===6||hair===9,bob=hair===11,loose=hair===10||hair>=13,twins=hair===12
    // A high part at the forehead drops around the ears into the nape.
    // Model the little locks along the silhouette so the cut reads in profile.
    const crown=h+(short?.268:.263)*k,spread=.102*k+(short?.008:.002)
    const fall=loose?.083+.016*l:bob?.024+.029*l:.002
    d.rings([
      [h+.061-fall,spread*.62,.072*k,tint(hairColor,.62),z-.049-fall*.44],
      [h+.122,spread*.954,.106*k,tint(hairColor,.82),z-.019],
      [h+.176,spread*1.035,.122*k,hairColor,z-.009],
      [crown-.042,spread*.91,.104*k,light,z-.015,.01*lean],
      [crown-.011,spread*.55,.054*k,hairColor,z-.02,.028*lean],
      [crown,.009,.009,light,z-.018,.021*lean]
    ],n,(p,a,j)=>{
      const front=smooth(.02,.9,cos(a))
      if(j===0)p.y+=(fall+.113+.014*lean*sin(a))*front
      if(j===1)p.y+=front*(.061+.019*lean*sin(a))
      if(j===2)p.y+=front*.017
      if(j<3){p.x+=.003*sin(a*5);p.z+=.003*cos(7*a)}
    })
    if(hair===5||hair===8){
      d.oval(.004,h+.257,z-.087,.048,.042,.052,hairColor,d.far?6:9)
      if(!d.far)d.oval(.006,h+.226,z-.087,.051,.011,.046,look.trim,8)
    }
    if(!d.far){
      const side=lean>=0?1:-1
      for(let i=-2;i<=2;i++){
        const x=i*.036,part=i===0?side:Math.sign(i)
        const y=h+.202+.008*sin(i+hair)
        const length=.029+.013*abs(i)+.008*cos(3*i+hair)+.011*(look.wave??0)+.018*(look.fringe??0)
        const dye=i===1?light:hairColor,turn=short?.009:.006
        d.curves([
          [y-length,.001,.001,dye,z+.101-x*x*9,x+part*(.013+turn)],
          [y-.02,.013,.009,hairColor,z+.113-x*x*6.1,x+.017*part],
          [y+.003,.027,.016,dye,z+.106-x*x*4,x],
          [y+.034,.024,.019,hairColor,z+.079-x*x*3,x-.019*part],
          [y+.047,.012,.013,dye,z+.051-x*x*3,x-.042*part]
        ],5)
      }
      for(const s of sides){
        if(loose||bob){
          for(let j=0;j<3;j++){
            const r=z+.041-.047*j,tx=s*(.086+.007*sin(j+lean))
            const base=h+.074-fall-.018*j+.012*cos(j+2*lean)
            d.curves([[base,.001,.001,tint(hairColor,.72),r-.004,tx-.024*s],
              [mix(base,h+.12,.24),.015,.029,tint(hairColor,.85),r,tx],
              [h+.114,.021,.039,hairColor,r-.012,tx+.002*s],
              [h+.198,.021,.032,j===1?light:hairColor,r+.008,tx-.002*s],
              [h+.242,.009,.024,hairColor,r+.006,tx-.037*s]],5)
          }
        }else if(short){
          const wave=look.wave??0
          for(let j=0;j<5;j++){
            const x=s*(.091+.006*sin(2*j)),y=h+.097+.027*j,r=z-.033+.018*j
            const side=s*(.033+.014*sin(j*3+hair)+.01*wave)
            d.curves([[y+.013,.0005,.001,hairColor,r-.053,x+side],
              [y-.004,.012,.021,tint(hairColor,.86),r-.028,x+.012*s],
              [y+.01,.019,.036,hairColor,r-.002,x],
              [y+.036,.023,.036,j===3?light:hairColor,r+.019,x-.012*s],
              [y+.048,.004,.013,hairColor,r+.01,x-.031*s]],5)
          }
          d.curves([[h+.08,.001,.001,hairColor,z+.049,s*.073],
            [h+.124,.009,.018,hairColor,z+.038,s*.082],
            [h+.171,.016,.022,hairColor,z+.031,s*.089],
            [h+.203,.008,.015,light,z+.01,s*.074]],5)
        }else{
          const tip=s*(.086+.008*sin(hair+s))
          d.curves([[h+.037,.001,.002,hairColor,z+.029,tip+.013*s],
            [h+.09,.007,.014,hairColor,z+.029,tip-.004*s],
            [h+.145,.013,.021,hairColor,z+.045,s*.088],
            [h+.195,.011,.011,light,z+.026,s*.091]],5)
        }
      }
      if(short){
        for(const s of sides)d.curves([
          [crown-.034,.017,.03,hairColor,z+.005,s*.042],
          [crown-.004,.025,.026,hairColor,z+.018,.017*s],
          [crown+.011,.014,.014,light,z+.026,.016*s+.023*side],
          [crown+.006+.018*s,.001,.003,hairColor,z+.039,.052*s+.042*side]
        ],5)
      }
      if(!loose&&!bob)for(let i=-3;i<=3;i++){
        const x=.029*i,a=i*.442,r=z-.105*cos(a)-.024
        const base=h+.039+.012*abs(i)+.01*cos(i*5+hair),dx=.009*cos(i+lean)+.009*side
        const colour=i%3===1?light:i%2?hairColor:tint(hairColor,.734)
        d.curves([
          [base-.019,.001,.001,colour,r+.039,x+dx],
          [base+.011,.014,.017,colour,r+.018,x+dx*.69],
          [base+.051,.024,.02,colour,r,x],
          [base+.101,.028,.021,hairColor,r+.011,x-dx*.46],
          [base+.149,.018,.013,hairColor,r+.027,x*.86]
        ],4)
      }
    }
    if(accessory===2){
      if(d.far)d.oval(-.094,h+.176,z+.064,.035,.033,.025,0xf16b46,5)
      else{
        for(let i=0;i<5;i++)d.cabochon(-.094+.017*sin(i*TAU/5),h+.176+.017*cos(i*TAU/5),z+.083,
          .017,.018,.012,0xe55a3b,7)
        d.cabochon(-.094,h+.176,z+.096,.01,.011,.007,gold,7)
      }
    }
    d.dyed(3)
    d.join(2)
    if(loose||twins||hair===8){
      const ties=twins?sides:[0]
      for(const s of ties){
        const x=twins?s*.083:hair===8?.022*lean:0
        const y=twins?h+.113:hair===8?h+.236:h+.126
        const back=twins?z-.035:hair===8?z-.082:z-.107
        const length=twins?.535+.13*l:hair===8?.32+.087*l:.435+.168*l
        const w=twins?.058:hair===8?.071:.106
        for(let i=0;i<(d.far?1:3);i++){
          const side=i===0?0:i===1?1:-1
          const drift=s*.104+(.017+.027*lean)+side*w*.82
          const wide=i?w*.43:w
          const tip=y-length*(1-.094*side)
          const lock:Row[]=[
            [tip,.001,.001,hairColor,back-.111-.049*side,x+drift+.061*s+.028*side],
            [mix(tip,y,.09),wide*.61,.028,hairColor,back-.105-.036*side,x+drift],
            [mix(tip,y,.46),wide*.87,.046,tint(hairColor,.88),back-.097-.029*side,x+drift+.043*s],
            [mix(tip,y,.8),wide,.056,light,back-.087-.017*side,x+.93*drift],
            [y,.68*wide,.046,hairColor,back-.044,x+.39*drift],
            [y+.015,.46*wide,.035,hairColor,back,x]
          ]
          if(hair===8){
            // The gathered ponytail rises over the ribbon, then falls
            // vertically with a small outward curl at the loose ends.
            const reach=length*.87,offset=.026*side,ry=side===0?1:.61
            lock[0]=[y-reach+.013*side,.001,.001,hairColor,back-.147-offset,x+.051*side]
            lock[1]=[y-reach*.84,.34*wide,.026*ry,hairColor,back-.12-offset,x+.072*side]
            lock[2]=[y-reach*.49,.65*wide,.053*ry,tint(hairColor,.78),back-.136-offset,x+.68*drift]
            lock[3]=[y-reach*.11,wide,.066*ry,hairColor,back-.148-offset,x+.82*drift]
            lock[4]=[y+.05,.89*wide,.052*ry,light,back-.125-offset,x+.54*drift]
            lock[5]=[y+.035,.38*wide,.026,hairColor,back-.018,x]
            if(!d.far)lock.splice(5,0,[y+.068,.6*wide,.034*ry,hairColor,back-.085-offset,x+.34*drift])
          }
          if(d.far)d.rings(lock,5)
          else d.curves(lock,6)
        }
        if(!d.far&&twins)d.oval(x+.018*s,y+.002,back-.018,.034,.028,.028,look.trim,8)
        if(!d.far&&hair===8)d.oval(x,y+.028,back-.031,.053,.046,.028,0xd45436,9)
        d.dyed(3)
        d.join(2,17,py=>smooth(y,y-.67*length,py))
      }
    }
  }else d.join(2)
  // Keep ear fittings, flowers and flyaways registered to the new socket.
  for(let i=3*roots;i<d.pos.length;i+=3){
    d.pos[i]*=fit.width
    d.pos[i+1]=h+(d.pos[i+1]-h)*fit.height
    d.pos[i+2]=z+(d.pos[i+2]-z)*fit.depth
  }
}

const down=V(0,-1),axis=V(),bend=V(),temp=V(),pivot=V(),pelvis=V(),chest=V(),shoulder=V(),wrist=V(),ankle=V(),pole=V()
const orientation=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ')
const world=new T.Matrix4(),local=new T.Matrix4(),pelvic=new T.Matrix4(),spine=new T.Matrix4()
function rotate(x=0,y=0,z=0){return orientation.setFromEuler(angles.set(x,y,z))}
// Compose the bind correction here, once per joint. The matrices are
// detached from the scene graph and need no per-vertex CPU updates.
function set(j:T.Bone,x:number,y:number,at:T.Vector3,q:T.Quaternion){
  const offset=temp.set(x,y,0).applyQuaternion(q).negate().add(at)
  local.makeRotationFromQuaternion(q).setPosition(offset)
  j.matrixWorld.multiplyMatrices(world,local)
}
function chain(bones:T.Bone[],j:number,x:number,start:number,middle:number,end:number,
  base:T.Vector3,tip:T.Vector3,guide:T.Vector3){
  const a=start-middle,b=middle-end
  axis.subVectors(tip,base)
  const distance=axis.length(),reach=min(a+b-.00004,max(.05,distance))
  axis.normalize()
  // The palm follows the solved wrist, even at maximum extension.
  if(distance!==reach)tip.copy(base).addScaledVector(axis,reach)
  const t=(a*a-b*b+reach*reach)/(2*reach)
  bend.copy(guide).addScaledVector(axis,-guide.dot(axis)).normalize()
    .multiplyScalar(sqrt(max(0,a*a-t*t))).addScaledVector(axis,t).add(base)
  set(bones[j],x,start,base,orientation.setFromUnitVectors(down,temp.subVectors(bend,base).normalize()))
  set(bones[j+1],x,middle,bend,orientation.setFromUnitVectors(down,temp.subVectors(tip,bend).normalize()))
}

type Acting={work:number,talk:number,tend:number,gather:number,inspect:number,last:number}
function pose(f:Frame,bones:T.Bone[],offset:number,t:number,x:number,y:number,z:number,yaw:number,speed:number,phase:number,still:boolean,beat:Acting){
  const {look,k,leg,hip,head,ankle:heel}=f
  const scale=look.height,pace=speed/scale,walk=walkWeight(pace),shift=walkBalance(phase)
  const stride=phase*f.cycle/TAU
  const sample=(s:number)=>footSample(look.outfit-6,s,pace,stride,0,0,look.body,1)
  const left=sample(-1),right=sample(1)
  const quiet=still?0:1-walk,breath=sin(t*1.6)
  // Hands alternate while working. Gathering shifts weight back over the
  // heels, while inspection brings one hand up to meet the gaze.
  const work=beat.work*quiet,talk=beat.talk*quiet*(.5+.5*sin(2*t))
  const inspect=beat.inspect*quiet*(.58+.42*sin(1.13*t))
  const tend=beat.tend*quiet*(.74+.26*cos(t*1.63))
  const gather=beat.gather*quiet*(.54+.46*sin(t*1.37))
  const bow=.095*work+.05*inspect+.22*tend+.34*gather
  world.makeRotationY(yaw).scale(temp.setScalar(scale)).setPosition(x,y,z)
  pelvic.makeRotationFromQuaternion(rotate(.043,shift.hipYaw*walk,shift.hipRoll*walk))
  pelvis.set(k*shift.side*walk+.011*cos(.93*t)*quiet,hip-.008+k*(.81*shift.rise-.006)*walk+.0036*breath*quiet,
    mix(-.011,k*(.012+.24*shift.forward),walk)-k*(.025*tend+.046*gather))
  pelvis.y-=k*(.026*tend+.064*gather)
  // Both landings constrain the same hip. This keeps the stance boot
  // planted as it passes under the hips and a positive bend at both knees.
  for(const s of sides){
    const foot=s<0?left:right
    foot.x+=s*(leg-[.093,.106,.087][look.body])+foot.roll*sin(foot.yaw)
    foot.z+=foot.roll*cos(foot.yaw)
    pivot.set(s*leg,0,0).applyMatrix4(pelvic)
    const dx=foot.x-pelvis.x-pivot.x,dz=foot.z-pelvis.z-pivot.z
    pelvis.y=min(pelvis.y,foot.lift-pivot.y+sqrt(max(0,(hip-heel-.002)**2-dx*dx-dz*dz)))
  }
  set(bones[offset],0,hip,pelvis,orientation)
  chest.set(0,.165*k,0).applyMatrix4(pelvic).add(pelvis)
  set(bones[offset+1],0,hip+.165*k,chest,rotate(.011+.043*walk+bow,shift.chestYaw*walk+.026*quiet*sin(.91*t),
    shift.chestRoll*walk-.012*quiet*cos(.93*t)))
  spine.copy(local)
  pivot.set(0,head,0).applyMatrix4(spine)
  set(bones[offset+2],0,head,pivot,rotate(.022*walk+.018*quiet*breath+bow+.124*work+.185*inspect+.151*tend+.191*gather+.062*talk,
    shift.headYaw*walk+.155*quiet*sin(t*.67+.27*sin(t*1.43)),shift.headRoll*walk-.026*quiet*cos(t*.96)))
  // The crown follows the head, while long locks trail from the same pivot.
  set(bones[offset+17],0,head,pivot,rotate(.022*walk+bow+.022*quiet*breath-.056*walk*sin(phase*2-.6),
    shift.headYaw*.52*walk+.082*quiet*sin(t*.67-.2),.023*quiet*cos(t*.96)+.104*walk*sin(phase-.56)))
  const swing=walkTake(phase/TAU,walk)
  let front=0,back=0
  for(const s of sides){
    const foot=s<0?left:right,j=offset+first(s)
    ankle.set(foot.x,foot.lift,foot.z)
    pivot.set(s*leg,0,0).applyMatrix4(pelvic).add(pelvis)
    chain(bones,j,s*leg,hip,f.knee,heel,pivot,ankle,pole.set(s*.115,0,1))
    if(look.outfit===8){
      const slope=Math.atan2(bend.z-pivot.z,pivot.y-bend.y)
      front=max(front,slope)
      back=min(back,slope)
    }
    set(bones[j+2],s*leg,heel,ankle,rotate(foot.pitch,foot.yaw))
    const side=s*f.chest
    shoulder.set(side,f.shoulder,0).applyMatrix4(spine)
    const reach=max(f.chest+.058*k,2*leg+.057*k)
    const gesture=work*(.63-s*.16*cos(t*2.24))+tend*(.56-s*.18)+gather*(.49-s*.15)+
      (s<0?talk*.85+inspect*.79:inspect*.15)
    wrist.set(s*(reach-.099*gesture)+pelvis.x,
      shoulder.y-f.arm*(.941-.365*gesture+.093*gather-(s<0?.298*inspect:0))+.005*quiet*breath,
      shoulder.z+.063+.011*quiet*sin(t*1.55+s)+gesture*.37-.032*inspect)
    pole.set(.35*s,-.1,-1)
    swing?.arm(s,shoulder,wrist,pole,f.arm)
    chain(bones,j+3,side,f.shoulder,f.elbow,f.wrist,shoulder,wrist,pole)
    // Relax each palm independently of the sleeve, with a small inward
    // turn. Cap its pitch on the backswing so the fingers point down.
    const flex=Math.atan2(wrist.z-bend.z,bend.y-wrist.y)
    set(bones[offset+(s<0?15:16)],side,f.wrist,wrist,
      rotate(-.51*flex-.25*gesture,-s*.32,-s*.013))
  }
  if(look.outfit===8){
    set(bones[offset+13],0,hip,pelvis,rotate(-.88*front,shift.hipYaw*walk,.015*quiet*breath))
    set(bones[offset+14],0,hip,pelvis,rotate(-.88*back,shift.hipYaw*walk,.015*quiet*breath))
  }
}

export function folkDistance(w:Pick<World,'root'|'reduced'>){
  const d=new Pattern()
  const frames=folk.map((_,i)=>body(folkLook(i)))
  const bones=Array.from({length:frames.length*joints},()=>new T.Bone())
  const ranges=frames.map((f,i)=>{
    d.start=i*joints
    const make=(far:boolean)=>{
      const start=d.indices.length
      d.far=far
      trousers(d,f)
      jacket(d,f)
      portrait(d,f)
      return {start,end:d.indices.length}
    }
    return [make(false),make(true)]
  })
  const g=d.geometry()
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(d.ids,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(d.weights,4))
  g.setAttribute('surface',new T.Uint8BufferAttribute(d.stock,1))
  // Bake folds against the complete pattern, before the index buffer starts
  // holding just this frame's visible people.
  clothFolds(g)
  const indices=g.index!.array,draw=new T.BufferAttribute(new Uint32Array(indices.length),1).setUsage(T.DynamicDrawUsage)
  g.setIndex(draw)
  g.setDrawRange(0,0)
  const mesh=new T.SkinnedMesh(g,material())
  mesh.name='Haven · passing islanders'
  mesh.material.name='tailoring'
  mesh.material.userData.islander=true
  mesh.bindMode=T.DetachedBindMode
  mesh.bind(new T.Skeleton(bones),new T.Matrix4())
  mesh.castShadow=mesh.receiveShadow=true
  mesh.visible=false
  const bounds=mesh.boundingSphere=new T.Sphere()
  const sphere=new T.Sphere()
  w.root.add(mesh)
  g.addEventListener('dispose',()=>mesh.skeleton.dispose())
  const n=frames.length,last=new Int8Array(n),next=new Int8Array(n)
  const actor=new Float32Array(n*2)
  function finish(){
    const m=mesh.material,undercoat=m.onBeforeCompile,base=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>base+'-passing-'+n
    m.onBeforeCompile=(shader,renderer)=>{
      undercoat.call(m,shader,renderer)
      shader.uniforms.uHavenActor={value:actor}
      // skinIndex.x always belongs to the wearer, even on bridged seams.
      shader.vertexShader='uniform vec2 uHavenActor['+n+']; varying float vHero;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 gesture=uHavenActor[int(skinIndex.x)/'+joints+'];\n'+
          'vHero=gesture.x;\nif(uv.x<-.5)transformed.y-=uv.y*gesture.y;')
      shader.fragmentShader='varying float vHero;\n'+shader.fragmentShader
      folkCoverage(shader,'vHero',false)
    }
  }
  const activity=frames.map(()=>({work:0,talk:0,tend:0,gather:0,inspect:0,last:-1}))
  let time=0,reduced=false
  function begin(t:number){
    time=t
    reduced=!!w.reduced?.()
    next.fill(0)
    bounds.makeEmpty()
  }
  function show(i:number,x:number,y:number,z:number,yaw:number,speed:number,phase:number,range:number,role='',weight=0){
    if(weight>=1)return
    actor[i*2]=weight
    actor[i*2+1]=reduced?0:.984*smooth(.092,0,abs((time+i*1.793)%(3.01+.31*(i%7))-.339))
    const f=frames[i]
    // Caller normalizes for the camera lens and this resident's height.
    // Keep the full portrait across the market, with a six-metre buffer
    // for crossing a bridge or panning from one side of the square.
    next[i]=range>(last[i]===2?37:43)?2:1
    const beat=activity[i],dt=time-beat.last
    const ease=dt<0||!last[i]?1:1-Math.exp(-dt*6)
    beat.work=mix(beat.work,+(role==='work'),ease)
    beat.tend=mix(beat.tend,+(role==='tend'),ease)
    beat.gather=mix(beat.gather,+(role==='gather'),ease)
    beat.inspect=mix(beat.inspect,+(role==='inspect'),ease)
    beat.talk=mix(beat.talk,+(role==='chat'),ease)
    beat.last=time
    pose(f,bones,i*joints,time+i*1.793,x,y,z,yaw,speed,phase,reduced,beat)
    sphere.center.set(x,y+.91*f.look.height,z)
    sphere.radius=1.19*f.look.height
    bounds.union(sphere)
  }
  function end(){
    let changed=false
    for(let i=0;i<n;i++)if(last[i]!==next[i]){changed=true;break}
    if(!changed)return
    let count=0
    for(let i=0;i<n;i++){
      last[i]=next[i]
      if(!next[i])continue
      const {start,end}=ranges[i][next[i]-1]
      draw.array.set(indices.subarray(start,end),count)
      count+=end-start
    }
    if(count){
      draw.clearUpdateRanges()
      draw.addUpdateRange(0,count)
      draw.needsUpdate=true
    }
    mesh.visible=count>0
    g.setDrawRange(0,count)
  }
  function dispose(){
    mesh.removeFromParent()
    mesh.material.dispose()
    g.dispose()
  }
  return {mesh,finish,begin,show,end,dispose}
}
