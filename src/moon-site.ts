// Haven world metres. The camera occupies the seaward shoulder of the
// bend, leaving the old lane and the direct walk to the wolf unobstructed.
export const wolfSite={x:120,z:-42.65,yaw:.36}
const camera={x:112.6,z:-37.45}
const yaw=Math.atan2(camera.x-wolfSite.x,camera.z-wolfSite.z)
export const exposureSite={...camera,yaw}
export const exposureVisitor={x:camera.x+1.54*Math.sin(yaw),z:camera.z+1.54*Math.cos(yaw),yaw,pitch:-.096}
export const wolfVisitor={x:116.3,z:-39.71,yaw:-.87,pitch:-.023}
