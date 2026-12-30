// The pause tablets fill the left column first. The right column can
// have one fewer entry when the satchel is available.
export function pauseColumn(index:number,count:number,direction:number){
  const rows=Math.ceil(count/2)
  const row=Math.max(0,index)%rows
  return direction<0?row:Math.min(rows+row,count-1)
}

// Coordinates are in the menu's local plane, before the small press and
// hover animations. Let fingers reach the gilt rim. If 44 CSS pixels
// span two rows on a short display, give the tap to the nearer centre.
export function touchPlate(centres:readonly {x:number,y:number}[],x:number,y:number,
    w:number,h:number,pixelsPerUnit:number){
  const halfHeight=Math.max(h*.55,22/pixelsPerUnit)
  let nearest=-1,distance=Infinity
  for(let i=0;i<centres.length;i++){
    const dx=x-centres[i].x,dy=y-centres[i].y
    if(Math.abs(dx)>w*.522||Math.abs(dy)>halfHeight)continue
    const d=dx*dx+dy*dy
    if(d<distance){nearest=i;distance=d}
  }
  return nearest
}
