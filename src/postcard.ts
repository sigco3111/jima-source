import {postmark} from './postmark.ts'

// The full exposure fits inside the paper, even on portrait displays.
// Integer margins keep the same pixel centres as the unmounted photo.
export function printPostcard(photo:HTMLCanvasElement,place:string,night:boolean){
  const {width:w,height:h}=photo
  const unit=Math.min(w,Math.max(.72*w,1.55*h))/1000
  const border=Math.max(1,Math.round(23*unit)),foot=Math.round(143*unit)
  const card=document.createElement('canvas')
  card.width=w+2*border
  card.height=h+border+foot
  const c=card.getContext('2d',{alpha:false})
  if(!c)throw new Error('Postcard paper unavailable')
  const paper=c.createLinearGradient(0,0,w,h+foot)
  paper.addColorStop(0,'#f8e5be')
  paper.addColorStop(.42,'#fff8e4')
  paper.addColorStop(1,'#f5dfb7')
  c.fillStyle=paper
  c.fillRect(0,0,card.width,card.height)
  c.drawImage(photo,border,border)
  c.translate(border,h+border)
  c.scale(unit,unit)
  const width=w/unit
  c.lineWidth=1
  c.strokeStyle='#7f532e99'
  c.strokeRect(-2.5,-h/unit-2.5,width+5,h/unit+5)
  c.fillStyle=night?'#365069':'#995029'
  c.font='bold 19px Georgia,serif'
  c.fillText('J I M A',10,47)
  const label=night?'N I G H T':'D A Y'
  const star=108
  c.beginPath()
  c.moveTo(star,29);c.lineTo(star+5,40);c.lineTo(star,51);c.lineTo(star-5,40)
  c.fill()
  c.font='bold 16px Georgia,serif'
  c.fillText(label,140,46)
  const start=164+c.measureText(label).width
  c.strokeStyle='#b89059'
  c.lineWidth=1.2
  c.beginPath();c.moveTo(start,40);c.lineTo(width-240,40);c.stroke()
  c.fillStyle='#143e43'
  c.font='italic 58px Georgia,serif'
  c.fillText(place,7,109,width-270)
  postmark(c,width-79,72,59,night)
  return card
}
