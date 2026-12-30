import {adjustableHair,islanders,readLook,type Look} from './recipe.ts'

// Separate keys keep unrelated roles, the visitor and every voyage independent.
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>
const local=():Store=>localStorage
const key=(id:number)=>'jima.cast.1.'+id

// A saved appearance must be complete. Older preview links can rely on
// readLook's defaults, but those defaults must never replace a working role.
function appearance(raw:string|null,id:number){
  if(!raw||raw.length>4096)return
  try{
    const record=JSON.parse(raw)
    if(!record||typeof record!=='object'||Array.isArray(record))return
    const look=readLook(record),keys=Object.keys(look) as (keyof Look)[]
    if(look.face<4||keys.length!==Object.keys(record).length||keys.some(k=>record[k]!==look[k]))return
    // Local visitor grooms have device-specific IDs, independent of the cast.
    if(look.hair!==7&&!adjustableHair.includes(look.hair)||look.bangs&&!adjustableHair.includes(look.bangs))return
    return {...look,outfit:islanders[id].outfit,accessory:0}
  }catch{return}
}

export function campaignCast(store=local):readonly Look[]{
  return islanders.map((stock,id)=>{
    try{return appearance(store().getItem(key(id)),id)??stock}
    catch{return stock}
  })
}
