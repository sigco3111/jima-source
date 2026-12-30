// The film can release the build long before it gives up the picture.
// A skip or a saved voyage can request both in the same event.
export function landfallGate(){
  let open!:()=>void,arrive!:(resume:()=>void)=>void
  const build=new Promise<void>(resolve=>open=resolve)
  const destination=new Promise<()=>void>(resolve=>arrive=resolve)
  let preparing=false,requested=false,prepared=false
  function prepare(){
    if(preparing)return
    preparing=true
    open()
  }
  function enter(resume:()=>void,waiting:()=>void){
    if(requested)return
    requested=true
    if(!prepared)waiting()
    prepare()
    arrive(resume)
  }
  function ready(){
    prepared=true
    return destination
  }
  return {build,prepare,enter,ready}
}
