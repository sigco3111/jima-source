import type {PerspectiveCamera} from 'three'

// Project a cone through the far corners onto the horizontal plane. This
// keeps the same sight line for a reflection and ignores differences in
// floor height. Leave room for the next step, the hands and the shadow.
export function residentView(camera:PerspectiveCamera){
  let x=0,z=0,fx=0,fz=0,spread=0,side=0
  return {
    aim(eye:{x:number,z:number}){
      x=eye.x;z=eye.z
      const q=camera.quaternion,m=camera.projectionMatrix.elements
      fx=-2*(q.x*q.z+q.w*q.y)
      fz=2*(q.x*q.x+q.y*q.y)-1
      const level=fx*fx+fz*fz
      const u=(1+Math.abs(m[8]))/m[0],v=(1+Math.abs(m[9]))/m[5]
      const tan2=u*u+v*v
      // If a vertical ray fits in the cone, all headings are possible.
      const sin2=tan2/(1+tan2)
      if(level<=sin2){side=spread=0;return}
      spread=Math.sqrt(sin2)/level
      side=Math.sqrt(level-sin2)/level
    },
    contains(px:number,pz:number){
      const dx=px-x,dz=pz-z
      return Math.abs(fz*dx-fx*dz)*side-(fx*dx+fz*dz)*spread<=3
    }
  }
}
