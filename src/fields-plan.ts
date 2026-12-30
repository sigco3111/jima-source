import {clamp,mix,smooth} from './math.ts'

// World metres. The porch faces the walk from the southern saddle.
export const sunfoldBear={x:48.22,z:-15.58,yaw:-1.37}
export const sunfoldView:[number,number,number,number]=[45.45,-12.99,-.423,.201]
export const fieldStops=[
  {x:43.5,z:-19.5,rise:2.75,width:2.17,depth:1.35}
] as const

// Extend the last step of Windwood's walk to a level picking yard. The
// ramp, porch, and bear's resting patch are all part of the actual ground.
export function porchGrade(x:number,z:number,y:number){
  if(x<38.5||x>51.5||z< -27.4||z> -12.3)return y
  const dx=x-fieldStops[0].x
  const side=smooth(4.92,3.13,-dx)*smooth(4.35,2.52,dx)
  const lip=smooth(-14.56,-16.2,z)*smooth(-27.4,-25.36,z)
  const t=clamp((-z-16.2)/2.08)
  const down=Math.max(0,-z-20.95)*.566
  const plane=10.46+1.12*mix(t,smooth(0,1,t),.23)-down
  const apron=mix(y,plane,side*lip)
  const pad=smooth(3.2,1.38,Math.hypot(x-sunfoldBear.x,z-sunfoldBear.z))
  const bank=smooth(45.65,47.7,x)*smooth(51.5,49.81,x)*smooth(-14.6,-15.7,z)*smooth(-20,-18.67,z)
  return mix(mix(apron,9.99,pad),9.99+1.44*smooth(-16.87,-19.52,z),bank)
}

// Origin, length, breadth, rows following z instead of x, ripe ears.
export const fieldBeds=[
  [39.95,-24.75,2.7,1.82,false,true],
  [40.02,-22.61,2.61,1.17,false,false],
  [45.15,-25.16,4.49,1.84,false,false],
  [44.93,-23.04,4.34,1.36,false,true],
  [46.84,-20.73,1.72,2.54,true,true],
  [40.32,-17.04,1.37,1.41,true,false]
] as const
export const citrusSpots=[
  [40.35,-23.51,.96],[47.23,-25.94,.84],[49.52,-22.29,.97],
  [49.61,-19.28,.93],[40.42,-16.68,.86]
] as const
export const fieldRails=[
  [40.16,-25.02,2.47,.02],[45.22,-25.47,4.67,.17],
  [40.01,-21.18,2.54,-.08],[44.78,-21.45,3.93,.14],
  [46.62,-18.92,2.94,-.03],[40.06,-15.41,1.31,.09]
] as const

// Reserve planted ground, picking aisles, and a clear approach for the
// bear. The walker collides only with the actual structures and trunks.
export function sunfoldClear(x:number,z:number,r:number,reserve=3.2){
  if(x+r<39||x-r>51.5||z+r< -27||z-r> -12)return true
  if(x+r>=39.5&&x-r<=50.45&&z+r>=-26.5&&z-r<=-15.1)return false
  return (x-sunfoldBear.x)**2+(z-sunfoldBear.z)**2>(r+reserve)**2
}
