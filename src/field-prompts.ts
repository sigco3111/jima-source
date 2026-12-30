export type PromptDevice='keys'|'touch'|'pad'|'sony'|'switch'
export type JumpTarget={x:number,y:number,w:number,h:number}
export type PromptControls={readonly device:PromptDevice,jumpTarget?:JumpTarget}
export const firstSail='W/S 수영 · A/D 조향 · Space 시점'
export const firstStep='첫 계단으로 뛰어오르기'
export const firstLook='WASD 걷기 · 방향키 시점'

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
      '왼쪽을 끌어 걷기 · 오른쪽을 끌어 시점':'왼쪽 스틱 걷기 · 오른쪽 스틱 시점'
    if(message===firstSail)action=device==='touch'?
      '왼쪽을 끌어 조향 · 왼쪽을 눌러 시점':
      '왼쪽 스틱으로 헤엄과 조향 · '+(device==='sony'?'×':device==='switch'?'B':'A')+' 시점'
  }
  const button=notice?'✦':device==='touch'?'Tap':
    device==='sony'?(jump?'×':'□'):
    device==='switch'?(jump?'B':'Y'):
    device==='pad'?(jump?'A':'X'):
    jump?'Space':key?.[1]??key?.[2]??'E'
  return {action,button,jump,notice}
}
