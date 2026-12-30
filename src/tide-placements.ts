import {tidePlan,type TideRoom} from './tide-plan.ts'

const {abs,max}=Math

// All footprints use half spans. Side +1 looks across the room towards
// +u, -1 towards -u. The same rotated rectangle places the furniture
// and tests it against the visitor's round footprint.
export type Place={u:number,v:number,w:number,d:number,side:number}
function place(u:number,v:number,w:number,d:number,side=0):Place{return {u,v,w,d,side}}
export const rooms:Record<TideRoom['name'],Place[]>={
  seed:[place(-2.06,.142,.859,.304),place(-3.389,1.441,.774,.252,1),place(-.779,1.402,.632,.231,-1)],
  clock:[place(-1.06,.043,.971,.358),place(-2.402,1.772,.977,.343,1),place(.312,1.485,.858,.303,-1)],
  lodge:[place(.277,1.508,1.162,.485,-1),place(-2.687,1.611,1.154,.447,1),place(-1.3,3.141,1.29,.314)],
  loft:[place(.24,.343,.927,.345),place(-1.768,1.597,.529,1.193),place(1.297,1.702,.713,.108,-1)]
}

export function roomFurniture(u:number,v:number,y:number):boolean{
  for(const room of tidePlan){
    if(abs(room.y-y)>.24)continue
    for(const p of rooms[room.name]){
      const du=max(0,abs(u-p.u)-(p.side?p.d:p.w))
      const dv=max(0,abs(v-p.v)-(p.side?p.w:p.d))
      if(du*du+dv*dv<.22*.22)return true
    }
  }
  return false
}
