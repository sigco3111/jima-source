// All dimensions in metres in the tide lily frame. +u is local X,
// +v local Z, y the foot height on the floorboards.
export interface TideRoom{
  name:'seed'|'clock'|'lodge'|'loft'
  u1:number
  u2:number
  v1:number
  v2:number
  y:number
  h:number
  door:number
  sides:boolean
}

// The seed and clock shops and the sleeping loft open toward the
// harbour at v2. The dining lodge has opposed doors on u1 and u2.
export const tidePlan:readonly TideRoom[]=[
  {name:'seed',u1:-3.85,u2:-.32,v1:-.35,v2:2.59,y:6,h:3.09,door:-2.06,sides:false},
  {name:'clock',u1:-2.97,u2:.85,v1:-.51,v2:3.58,y:9.312,h:2.8,door:-1.06,sides:false},
  {name:'lodge',u1:-3.5,u2:.9,v1:-1.92,v2:3.68,y:12.325,h:2.79,door:-1.16,sides:true},
  {name:'loft',u1:-2.52,u2:1.58,v1:-.21,v2:3.58,y:15.325,h:2.8,door:.24,sides:false}
]
export const tideDoor={width:1.36,height:2.2}
