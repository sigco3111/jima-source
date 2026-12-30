import {allowLocalCut} from './recipe.ts'
import {registerGroom} from './hair-cards.ts'
import {loadLibrary} from './groom-library.ts'

// Keep older saves playable even when a stored style is damaged.
export function primeHair(){
  for(const item of loadLibrary()){
    try{
      registerGroom(item.slot,item.data)
      allowLocalCut(item.slot)
    }catch{continue}
  }
}
