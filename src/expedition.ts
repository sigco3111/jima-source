import type {Vector3,Quaternion} from 'three'
import type {Fit,Tailor,Joint,Influence} from './people.ts'
/** Metres, Y up, +Z toward lens, +X to viewer's right. Joint-local offsets in g.piece. */
export type Uniform = 6|7|8|9
type Pattern = {g:Tailor,f:Fit,style:Uniform}
export type Sleeve = Pattern & {
  s:number,chest:Joint,shoulder:Joint,elbow:Joint,wrist:Joint,
  rig:{cap:Joint,hinge:Joint,dart?:Joint,sleeve:Influence,skin:Influence,jacket:Influence}
}
export type FieldPose = {
  s:number,style:Uniform,f:Fit,hip:Joint,chest:Joint,shoulder:Joint,elbow:Joint,wrist:Joint,
  prop?:Joint,base:Vector3,target:Vector3,pole:Vector3,
  t:number,walk:number,work:number,wave:number,talk:number,
  orient?:Quaternion,aim:number,curl:number,point:number,fan:number,pinch:number,
  grip:number
}
// Mutate target, pole, curl, orient, aim, grip and base before reach().
// Returning grip >0 blends towards a grip pose via the hand's .grip method.
export type Boot = Pattern & {s:number,hip:Joint,thigh:Joint,knee:Joint,foot:Joint}
export type Jacket = Pattern & {
  hip:Joint,chest:Joint,neck:Joint,ribs:Joint,panels:Joint[],
  legs:{s:number,thigh:Joint,knee:Joint,foot:Joint}[],
  sleeves:{s:number,shoulder:Joint,elbow:Joint,wrist:Joint,cap:Joint}[]
}
// Keeper waist ends at hip+.154*k under the sash at hip+.125*k.
// Pilot waist ends at hip+.104*k under the field smock.
// Boots to waist by fieldLeg. Tops include neck up to y=head+.078*k.
// g.stock(name) sets surface of subsequent pieces until changed.
// 'cloth' | 'skin' | 'metal' | 'rubber' | 'webbing' | 'knit' | 'glass' | 'leather'.
