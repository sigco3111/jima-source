export type PromptDevice='keys'|'touch'|'pad'|'sony'|'switch'
export type JumpTarget={x:number,y:number,w:number,h:number}
export type PromptControls={readonly device:PromptDevice,jumpTarget?:JumpTarget}
export const firstSail='W/S to swim · A/D to steer · Space for view'
export const firstStep='Jump to the first step'
export const firstLook='WASD to walk · Arrow keys to look'

// The standard Gamepad mapping numbers the south face button 0 (jump)
// and the west face button 2 (interact), independent of the printed legend.
export function gamepadDevice(id:string):PromptDevice{
  if(/054c|DualSense|DualShock|Sony|PlayStation/i.test(id))return 'sony'
  if(/057e|Nintendo|Joy-Con|Switch Pro/i.test(id))return 'switch'
  return 'pad'
}

export function fieldPrompt(prompt:string,device:PromptDevice){
  const tip=prompt.startsWith('~')
  const message=(tip?prompt.slice(1):prompt).trim()
  const jump=tip&&message===firstStep
  const notice=tip&&!jump
  const key=tip?null:message.match(/^(?:\[([A-Z])\]|([A-Z]))(?:\s+|\s*[·–—]\s*)/)
  // Follow the last active control. Merely having a controller connected
  // or a touch-capable screen should not hide the keyboard directions.
  let action=message.slice(key?.[0].length??0)
  if(tip&&device!=='keys'){
    if(message===firstLook)action=device==='touch'?
      'Drag on the left to walk · On the right to look':'Left stick to walk · Right stick to look'
    if(message===firstSail)action=device==='touch'?
      'Drag on the left to steer · Tap left for view':
      'Left stick to swim and steer · '+(device==='sony'?'×':device==='switch'?'B':'A')+' for view'
  }
  const button=notice?'✦':device==='touch'?'Tap':
    device==='sony'?(jump?'×':'□'):
    device==='switch'?(jump?'B':'Y'):
    device==='pad'?(jump?'A':'X'):
    jump?'Space':key?.[1]??key?.[2]??'E'
  return {action,button,jump,notice}
}
