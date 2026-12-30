import {Surface,lerp3,type XYZ,pad} from './surface.ts'
import {faceZ,skinAt} from './skull.ts'
import {TAU,mix,smooth} from './math.ts'

/** A small rolled rim, a dark vaulted roof and a lit floor.
 * Rings turn inward underneath the wing in profile. */
export function naris(s:Surface,outline:number[],side:number){
  const paths=outline.map((id,i)=>{
    const origin=s.points[id]
    const a=TAU*i/outline.length
    const u=-Math.cos(a)*side
    const roof=Math.sin(a)
    const x=side*(13.37+5.44*u)
    const y=526.29-.633*u-.78*(1-u*u)-(roof>0?4.475:.812)*roof
    const path:number[]=[]
    const inner:XYZ=[x,y,faceZ(x,y)]
    const shadow:XYZ=[158,82,44]
    const red:XYZ=[98,43,17]
    for(const k of [.126,.252,.383,.519,.638,.741,.824,.883,.929,.965,.987,1]){
      let [w,h]=lerp3(origin,inner,k)
      const t=smooth(.61,1,k)
      const roll=.512*pad((k-.83)/.145)
      const z=faceZ(w,h)+roll-.47*t-.863*t*(1+u)
      const p:XYZ=[w,h,z]
      path.push(s.point(p,lerp3(skinAt(s,p),shadow,(.32+.216*roof)*smooth(.85,1,k)),[8,smooth(.926,1,k),0]))
    }
    const start=s.points[path[path.length-1]]
    for(let j=1;j<=8;j++){
      const t=j/8
      const p:XYZ=[mix(x,side*13.31,Math.pow(t,1.64)*.94),
        mix(y,523.79,Math.pow(t,1.3)*.94),mix(start[2],933.1,t)]
      const c=lerp3(shadow,red,smooth(0,.51,t))
      path.push(s.point(p,c,[8,1,0]))
    }
    return path
  })
  let loop=outline
  for(let i=0;i<paths[0].length;i++){
    const row=paths.map(path=>path[i])
    s.band(loop,row)
    if(i===11)s.loops[side===1?'alar.L':'alar.R']=row
    loop=row
  }
  const apex=s.point([side*13.31,523.79,932.66],[51,19,16],[8,1,0])
  for(let i=0;i<loop.length;i++)s.quad(loop[i],apex,loop[(i+1)%loop.length],loop[i])
}
