// Start also opens Pause in the world. Wait for a neutral sample on
// entry and accept a second Start on release, so neither press crosses
// the boundary. The title screen can accept a button immediately.
export function menuPad(){
  let last=''
  function sample(pad:Gamepad|null|undefined){
    if(!pad){last='';return}
    let key=['Enter','Escape','','','','','','','','Start','','','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
      .find((k,i)=>k&&pad.buttons[i]?.pressed)
    key??=pad.axes[1]>.55?'ArrowDown':pad.axes[1]<-.55?'ArrowUp':pad.axes[0]>.55?'ArrowRight':pad.axes[0]<-.55?'ArrowLeft':''
    if(last==='wait'&&key)return
    const previous=last
    last=key
    if(!key&&previous==='Start')return 'Escape'
    if(key&&key!=='Start'&&key!==previous)return key
  }
  return {sample,reset(title:boolean){last=title?'':'wait'}}
}

// Only poll while the book is open. Opening from the pause menu often
// leaves Accept down for several frames, so wait for a neutral sample.
export function journalPad(send:(key:string)=>void){
  let frame=0,last='wait',repeat=0
  function sample(){
    if(!document.hasFocus())return 'wait'
    try{
      const pad=navigator.getGamepads?.().find(p=>p?.connected&&p.mapping==='standard')
      if(!pad)return 'wait'
      const b=pad.buttons
      if(b[1]?.pressed||b[9]?.pressed)return 'Escape'
      if(b[4]?.pressed)return 'Map'
      if(b[5]?.pressed)return 'People'
      if(b[0]?.pressed)return 'Enter'
      if(b[12]?.pressed||pad.axes[1]<-.55)return 'ArrowUp'
      if(b[13]?.pressed||pad.axes[1]>.55)return 'ArrowDown'
      if(b[14]?.pressed||pad.axes[0]<-.55)return 'ArrowLeft'
      if(b[15]?.pressed||pad.axes[0]>.55)return 'ArrowRight'
    }catch{return 'wait'}
    return ''
  }
  function tick(t:number){
    frame=requestAnimationFrame(tick)
    const key=sample()
    // Accept is also Jump in the world. Release before activating Close
    // so no press crosses the transition back into the game.
    if(!key||key==='wait'){
      if(!key&&(last==='Enter'||last==='Escape'))send(last)
      last=key
      return
    }
    if(last==='wait')return
    if(key==='Enter'||key==='Escape'){last=key;return}
    if(key===last&&(!key.startsWith('Arrow')||t<repeat))return
    repeat=t+(last===key?152:418)
    last=key
    send(key)
  }
  return {
    start(){
      last='wait'
      if(!frame)frame=requestAnimationFrame(tick)
    },
    stop(){
      cancelAnimationFrame(frame)
      frame=0
    }
  }
}
