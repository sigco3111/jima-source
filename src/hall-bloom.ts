import * as T from 'three'
import {Draw,V,col,lance,material,tint,vec,type Point} from './shape.ts'
import {Court,line,mount,polar,shift,up,type P} from './settlement-craft.ts'
import {random,TAU} from './math.ts'

const {cos,sin,PI,sqrt}=Math

// Clipped brush dabs bunch towards the light. Every fan takes the same
// little print, then the tint and direction come from its own bough.
function blossomPrint(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')!,seed=random(78762)
  const dab=(x:number,y:number,w:number,r:number,dye:string)=>{
    ctx.fillStyle=dye
    ctx.beginPath()
    ctx.ellipse(x,y,w,w*.692,r,0,TAU)
    ctx.fill()
  }
  for(let i=0;i<220;i++){
    const a=i*2.394,r=.88*sqrt(seed())*(1+.093*cos(7*a)+.061*sin(13*a))
    const x=128+108*cos(a)*r,y=128+106*sin(a)*r,w=6+seed()*7
    const pale=seed()>.61
    dab(x,y,w*1.22,a,pale?'#fee7d5':'#dc9b99')
    for(let k=0;k<7;k++){
      const t=TAU*k/7,r=w*(.31+seed())
      dab(x+cos(t)*r,y+r*sin(t),w*(.27+.35*seed()),t,
        seed()>.86?'#fffbf8':pale?'#fcefe6':k<4?'#eea6a3':'#fdd9cb')
    }
  }
  const image=new T.CanvasTexture(canvas)
  image.colorSpace=T.SRGBColorSpace
  return image
}

function blossom(fan:Draw,h:Court,p:P,r:number,phase:number){
  const {seed,wood}=h
  const peach=col(0xffe1bd),rose=col(0xff9787),plum=col(0xd74553)
  // Flat, uneven tiers viewed from underneath. The small centre holds
  // the silhouette when the edge-on fans turn away from the visitor.
  for(let k=0;k<7;k++){
    const a=phase+k*2.4
    const shade=seed()*.31+(k/6)*.61,light=rose.clone().lerp(peach,shade)
    const tip=polar(p,a,k?r*(.46+.23*seed()):0,r*(shade-.41)*.57)
    const size=r*(.412+.19*seed())
    if(k){
      const bend=shift(p.clone().lerp(tip,.57),0,-r*.11,0)
      wood.stroke([p,bend,tip],[r*.053,r*.029,r*.007],0x6f3824,4,3)
    }
    for(let n=0;n<3;n++){
      const t=a+n*TAU/3,lean=.37+seed()*.816
      const across=V(cos(t),0,-sin(t)),out=V(sin(t),0,cos(t))
      const rise=V(sin(t)*cos(lean),sin(lean),cos(t)*cos(lean))
      const dy=seed()*.21-.093
      const spread=size*(1.17+.28*seed())
      fan.sheet(3,2,(u,v)=>{
        const x=u*2-1,y=2*v-1
        return shift(tip,0,dy*size,0).addScaledVector(across,x*spread)
          .addScaledVector(rise,y*size*.83).addScaledVector(out,size*(.43-.32*x*x-.149*y*y))
      },(u,v)=>plum.clone().lerp(light,.21+.17*shade+.62*v).multiplyScalar(1.22+.92*v+.19*sin(u*PI)))
    }
  }
}

// The low branch reaches beyond the roof. Petals detach from that branch
// and drift on the bridge side of the eaves, clear of the upper room.
function petalFall(h:Court){
  const {seed,detail}=h
  const d=new Draw(),pose=new T.Object3D()
  d.sheet(2,3,(u,v)=>V((u-.5)*(.004+.039*sin(v*PI)),.064*(v-.5),.023*(u-.5)**2),
    (_,v)=>col(0xee715b).lerp(col(0xfff5ea),v))
  const sprays=Array.from({length:28},()=>({
    phase:seed(),rate:.053+.037*seed(),x:seed()*2.87-.11,size:.72+seed()*.85
  }))
  const cloud=new T.InstancedMesh(d.geometry(),material('paint'),sprays.length)
  cloud.name='Falling apricot petals'
  cloud.boundingSphere=new T.Sphere(V(1.3,4.6,2.42),5.77)
  cloud.instanceMatrix.setUsage(T.DynamicDrawUsage)
  detail.add(cloud)
  h.motion.push((t,calm)=>{
    cloud.visible=!calm
    if(calm||!detail.visible)return
    for(let i=0;i<sprays.length;i++){
      const {phase,rate,x,size}=sprays[i],age=(t*rate+phase)%1
      const a=age*PI*9+i,b=sin(a)
      pose.position.set(x+.426*b-age*.89,9.07-.139*b-9.056*age,2.461+.43*cos(a*.717)+phase*.36)
      pose.rotation.set(.891*sin(a*.7),1.29*a,1.8*b)
      pose.scale.setScalar(size*Math.min(1,age*16,(1-age)*18))
      pose.updateMatrix()
      cloud.setMatrixAt(i,pose.matrix)
    }
    cloud.instanceMatrix.needsUpdate=true
  })
}

// The leaf clusters hang over both lips of the paired flower troughs.
export function windowGarden(h:Court,p:P,s:number){
  const {wood,leaf,fine,seed}=h
  wood.beam(shift(p,-.808,0,0),shift(p,.808,0,0),.268,.193,0x854327)
  for(const dir of [-1,1]){
    line(fine,[shift(p,dir*.591,-.176,-.111*s),shift(p,dir*.591,-.104,.155*s),
      shift(p,dir*.591,.087,.131*s)],.023,0x315b51)
  }
  for(let i=0;i<8;i++){
    const root=shift(p,(i-3.5)*.196,.081,0)
    for(let j=0;j<4;j++){
      const a=(j+.6)*TAU/4
      const tip=polar(root,a,.15+seed()*.16,-.068+seed()*.249)
      lance(leaf,root,tip,.083,[0,.082,0],up,0x245436,j%2?0x9fb746:0x5c933e,2)
    }
    const wave=3.319*p.x+2.379*i+1.23*s
    const bud=shift(root,seed()*.179-.069,.146+.074*sin(wave)+seed()*.151,.116*s)
    line(fine,[root,bud],.009,0x739339)
    const r=.072+.024*sin(wave*1.35)
    const dye=sin(wave)>.61?0xffeeb2:cos(wave)>.2?0xff7954:0xd8444d
    for(let j=0;j<5;j++){
      const a=TAU*j/5+wave,dx=r*cos(a),dy=r*sin(a)
      fine.sheet(2,2,(u,v)=>{
        const w=(u-.5)*v**.7,l=v*(1-.17*(2*u-1)**2)
        return shift(bud,l*dx+w*dy,l*dy-w*dx,s*r*(v*(.57+.24*sin(a))+.34*w*w))
      },(u,v)=>tint(dye,.639+.551*v+.12*sin(a)))
    }
    if(i%3!==0)continue
    const drop=.375+.213*sin(wave)+seed()*.351
    const vine=(u:number)=>shift(root,.128*cos(4*u+wave)+.078*u,.037-drop*u,s*(.23+.036*sin(4*u)))
    line(fine,[root,vine(0),vine(.32),vine(.68),vine(1)],.011,0x486a31)
    const count=Math.round(3.4+drop*5)
    for(let j=0;j<count;j++){
      const u=j/count,b=vine(u),turn=wave+2.27*j,d=j%2?1:-1
      const reach=(.157+.039*cos(turn))*(1-.32*u)
      lance(leaf,b,shift(b,d*reach,-.105-.065*sin(turn),s*(.043+.068*cos(turn))),.058+.013*sin(turn),
        [.019*d,.036,.032*s],[.24*sin(turn),.192,s],0x214f37,j%3?0x8eb144:0xc7c752,3)
    }
  }
}

export function floweringBough(h:Court){
  const {seed,wood}=h,fan=new Draw()
  const bark=(points:Point[],radii:number[],n=8)=>{
    wood.stroke(points,radii,(u,v)=>tint(0x71382a,.911+.239*sin(6*PI*u+v*5)),n,points.length*2)
  }
  // A narrow root mat follows the strip between the cart turn and the
  // nursery path. A visitor can walk down either side of the tree.
  const foot=V(3.415,0,-.57)
  foot.y=h.w.ground(...h.frame.global(foot.x,foot.z))-h.root.position.y
  h.block(foot.x,foot.z,.547)
  for(let j=0;j<5;j++){
    const a=TAU*j/5+.135
    const p=shift(foot,(.756+seed()*.193)*sin(a),-.14,.412*cos(a)-.248*sin(a))
    bark([shift(foot,.172,.832,.1),polar(foot,a,.42,.248),p],[.237,.158,.062],6)
    h.block(p.x,p.z,.157)
  }
  // The main limb bends out past the eaves before returning over the
  // roof. Its outer branches frame the clock without masking the dial.
  bark([shift(foot,0,-.22,0),[3.502,.91,-.49],[3.631,2.41,-.186],
    [3.817,3.817,-.759],[3.651,5.424,-1.28],[3.682,6.816,-.801],
    [2.842,8.37,-.767],[1.195,9.537,.348],[-.803,10.134,1.127]],
    [.579,.527,.485,.448,.409,.356,.32,.273,.101],13)
  // The nursery keeps a fern in each low fork. Two on the bridge side
  // silhouette against the bark, another faces the returning visitor.
  for(const [x,y,z,angle] of [[3.745,2.48,.246,.239],[4.18,3.56,-.65,1.37],[3.799,3.621,-1.072,2.86]]){
    const joint=V(x,y,z)
    for(let j=-4;j<=4;j++){
      const a=angle+.408*j
      const tip=polar(joint,a,.255+.166*cos(j*2),.059+.253*sin(1.6*j))
      lance(h.leaf,joint,tip,.071+.022*cos(j),[0,.165,0],up,0x265a38,j%3?0x8faf48:0xe1bf52,4)
    }
  }
  const sprays:[Point,Point,Point,number][]=[
    [[3.61,5.75,-1.24],[4.283,6.045,-1.51],[5.826,7.03,-.615],1.73],
    [[3.68,6.82,-.8],[4.728,7.833,-1.055],[6.953,8.687,.754],1.99],
    [[3.68,6.82,-.8],[3.919,8.49,.51],[4.958,9.326,1.55],1.92],
    [[2.864,8.3,-.765],[3.817,9.44,-1.274],[4.061,10.797,-1.322],2.21],
    [[2.864,8.3,-.765],[2.016,8.513,.917],[1.344,9.018,2.395],1.75],
    [[2.864,8.3,-.765],[3.608,9.125,.229],[3.909,10.304,.621],1.903],
    [[4.728,7.833,-1.055],[5.162,9.232,-.648],[6.059,10.655,-.193],1.735],
    [[3.67,6.14,-.94],[4.445,6.672,-.349],[4.884,6.945,.854],1.036],
    // Reach over the market instead of crossing the clock's south stair.
    [[1.229,9.493,.31],[1.385,10.446,.604],[1.806,11.824,1.343],2.032],
    [[1.229,9.493,.31],[.325,10.465,.561],[-1.025,11.327,1.512],1.814],
    [[1.229,9.493,.31],[-.488,9.841,.913],[-1.838,9.373,1.716],1.764],
    [[-.803,10.134,1.127],[-1.843,10.152,1.406],[-3.377,10.716,1.838],1.678],
    [[2.016,8.513,.917],[1.839,8.464,1.616],[2.537,8.034,1.965],.714],
    [[4.283,6.045,-1.51],[5.387,6.181,-1.464],[6.04,6.278,-.985],.708]
  ]
  for(const [base,bend,tip,r] of sprays){
    bark([base,bend,tip],[.121*r,.086*r,.031*r],7)
    blossom(fan,h,vec(tip),r,seed()*TAU)
  }
  const print=new T.MeshLambertMaterial({
    name:'tuft',map:blossomPrint(),side:T.DoubleSide,vertexColors:true,alphaTest:.43,alphaToCoverage:true
  })
  mount(h.root,fan,print,'Apricot sprays')
  h.motion.push((_t,_calm,dusk)=>print.emissive.setRGB(.114,.024,.018).multiplyScalar(1-dusk))
  petalFall(h)
}
