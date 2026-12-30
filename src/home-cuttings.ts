import {Draw,V,col,lance,tint,type Hue} from './shape.ts'
import {TAU} from './math.ts'

const {sin,cos,PI}=Math

// Thrown stoneware. The shoulder, raised slip, rolled lip and soil share
// a profile, so the gold never drifts off the glaze at the narrow neck.
export function cuttings(d:Draw,x:number,y:number,z:number,r:number,h:number,size:number,
    colours:number[],petal:Hue){
  const [dark,main,pale,band]=colours
  const profile=[
    [.57,0,dark],[.66,.028,band],[.65,.054,band],[.624,.084,dark],
    [.87,.173,main],[.974,.304,main],[.991,.412,main],[.983,.47,main],
    [.961,.54,pale],[.941,.558,band],[.928,.586,band],[.876,.608,dark],
    [.685,.712,main],[.569,.824,main],[.589,.911,pale],[.67,.951,band],
    [.684,.99,band],[.634,1.015,0xffedaa],[.53,1.004,band],[.502,.963,dark],
    [.49,.922,0x5b3526],[.23,.953,0x9c7042],[0,.948,0x5c412c]
  ]
  const rows=profile.length-1
  d.sheet(24,rows,(u,v)=>{
    const i=Math.round(rows*v),[radius,high]=profile[i],a=TAU*u
    const width=r*radius*(1+(i>=4&&i<13?.021:.006)*cos(a*6))
    const rise=high+(i>=7&&i<=11?.049*cos(6*a):0)
    return [x+width*sin(a),y+h*rise,z+width*cos(a)]
  },(u,v)=>{
    const i=Math.round(rows*v)
    const light=.51+.47*profile[i][1]+.193*cos(TAU*u+.47)+.13*cos(TAU*6*u)
    return tint(profile[i][2],light)
  })
  for(let j=0;j<6;j++){
    const a=TAU*j/6
    d.sheet(2,4,(u,v)=>{
      const angle=a+.118*(2*u-1)*sin(PI*v)
      const radius=r*(1.023-.08*(v-.5)**2+.01*sin(PI*u))
      return [x+radius*sin(angle),y+h*(.281+.217*v),z+radius*cos(angle)]
    },(_,v)=>col(pale).lerp(col(0xfff2c9),v))
  }
  const base=V(x,y+.944*h,z)
  // A wide, asymmetrical fan of salt leaves. The backward leaves turn
  // upright to clear the window, with the curled tips over the near rim.
  for(let j=0;j<10;j++){
    const a=j*2.399+.73,lift=.46+.27*cos(5.7*j),radius=(.44-lift*.27)*size
    const dx=sin(a),dz=cos(a)
    const tip=base.clone().add(V(dx*radius,lift*size,dz*radius*.68))
    lance(d,base,tip,size*(.063+.026*sin(j*3.51)),
      [size*.035*cos(a),size*.156,-size*.026*sin(a)],[dx,-.21,dz],
      0x135858,[0x77cea1,0xe7ec78,0x75ab41,0x58a461][j%4],5)
  }
  // The three cups face the room at different angles. Colour pools in
  // their throats and fades out at the turned tips of the petals.
  for(const [lx,ly,lz,radius,yaw] of [[-.074,1,.032,.213,-.5],[.269,.71,.105,.17,.33],[-.257,.575,.177,.138,-.22]]){
    const center=base.clone().add(V(lx*size,ly*size,lz*size))
    const bow=V(lx*.36*size,.51*ly*size,-.057*size).add(base)
    d.stroke([base,bow,center],[.017*size,.012*size,.016*size],0x75a74f,5,5)
    const normal=V(sin(yaw),.79,cos(yaw)).normalize()
    const right=V(cos(yaw),0,-sin(yaw)),up=V().crossVectors(normal,right)
    const width=radius*size
    d.sheet(30,4,(u,v)=>{
      const a=TAU*u+ly,flute=cos(5*TAU*u)
      const reach=v*(.81+.232*flute-.052*cos(10*TAU*u)+.041*sin(a*3))
      const curl=.42*sin(PI*.78*v)+v*(.089*flute+.07*sin(a*4))
      return center.clone().addScaledVector(right,width*reach*sin(a))
        .addScaledVector(up,width*reach*cos(a)).addScaledVector(normal,width*curl)
    },(u,v)=>col(petal).lerp(col(0xffdc97),.68*v**3+(ly<.6?.22:0))
      .multiplyScalar(.81+.58*v+.17*cos(5*TAU*u)))
    const pollen=center.clone().addScaledVector(normal,.275*width)
    d.egg(pollen,[.226*width,.226*width,.226*width],(_,v)=>col(0xc93816).lerp(col(0xffef72),v),9,5)
    if(ly===1)for(let i=0;i<6;i++){
      const a=i*TAU/6,bud=pollen.clone().addScaledVector(normal,width*.117)
        .addScaledVector(right,width*.185*sin(a)).addScaledVector(up,width*.185*cos(a))
      d.egg(bud,[.064*width,.064*width,.064*width],0xffdf5a,5,3)
    }
  }
}
