import type {Vector3} from 'three'
import type {World} from './world.ts'
import type {islanders} from './islanders.ts'
import {at,V} from './shape.ts'
import {doors,deckLevel} from './thresholds.ts'
import {porchLeaves} from './porch-leaves.ts'
import {PocketDoor} from './pocket-door.ts'

export function porches(w:World,crew:ReturnType<typeof islanders>,enabled:()=>boolean){
  return doors.map((door,i)=>{
    const root=at(w.root,[door.doorX,deckLevel,door.doorZ],door.angle)
    const pose=porchLeaves(w,i,root),panel=new PocketDoor()
    const anchor=at(root,[0,1.31,.09]),sight=V(),peg=V()
    let focus=false
    const label=()=>anchor.name=(panel.latched?'Close ':'Open ')+door.name
    label()
    w.addAction({
      anchor,radius:.65,reach:2.52,focus:f=>{focus=f},
      enabled:()=>{
        if(!enabled())return false
        const eye=w.camera.position,[x,z]=door.local(eye.x,eye.z)
        if(eye.y>deckLevel+2.1||Math.abs(x)>1.56||Math.abs(z-4.49)>2.52)return false
        // Leave the jamb chime reachable while the panels are open.
        if(!i||z>=4.08)return true
        w.camera.getWorldDirection(sight)
        if(Math.abs(sight.z)<.001)return true
        const [u,v]=door.global(1.119,4.08),t=(v-eye.z)/sight.z
        return t<=0||Math.abs(eye.x+t*sight.x-u)>.26||Math.abs(eye.y+t*sight.y-deckLevel-1.46)>.36
      },
      use:()=>{
        panel.latched=!panel.latched
        label()
        w.sound('hatch',anchor.getWorldPosition(peg))
      }
    })
    function tick(t:number,dt:number,eye:Vector3){
      const [x,z]=door.local(eye.x,eye.z)
      const inGap=eye.y<=deckLevel+2.1&&Math.abs(x)<1.25&&Math.abs(z-4.49)<.43
      const walking=i>0&&crew.state(i).crossing
      const near=crew.positions().some(a=>Math.abs(a.x-door.doorX)<1.31&&Math.abs(a.z-door.doorZ)<.57)
      panel.advance(dt,walking||near,inGap)
      pose(panel.open,t,focus)
    }
    return {panel,tick,anchor,restore(open:boolean,passage=false){panel.restore(open,passage);label()}}
  })
}
