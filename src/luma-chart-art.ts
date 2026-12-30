import {TAU,random,clamp} from './math.ts'
import {EXPANSE,inletTrail,pads,POOL,rimLane,millRoad,coast,type XZ} from './map.ts'
import {shelfRoutes,shelfBiome,shelfClearance} from './shelf.ts'
import {lumaPlan,lumaBeds} from './luma-plan.ts'
import {shoreTrail,havenTrail} from './chart-routes.ts'
import type {Frame} from './luma-chart-map.ts'

type Paper=CanvasRenderingContext2D
const navy='#173f4a',ink='#593f31',ivory='#fff0be',gold='#f5b856'

function draw(c:Paper){
  function pen(s:string,fill:string,edge='',w=.78){
    const path=new Path2D(s)
    if(fill){c.fillStyle=fill;c.fill(path)}
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(path)}
  }
  function at(x:number,z:number,k:number,fn:()=>void){
    c.save();c.translate(x,z);c.scale(k,k);fn();c.restore()
  }
  function dot(x:number,y:number,a:number,b:number,color:string){
    c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fillStyle=color;c.fill()
  }
  return {pen,at,dot}
}

function water(c:Paper,{w,h,m,x0,z0}:Frame){
  const {pen,at,dot}=draw(c),rand=random(119)
  const blue=c.createLinearGradient(0,0,w*.44,h)
  blue.addColorStop(0,'#347e92')
  blue.addColorStop(.44,'#4f9fa9')
  blue.addColorStop(.72,'#368c9d')
  blue.addColorStop(1,'#28657d')
  c.fillStyle=blue;c.fillRect(0,0,w,h)
  // Fine rhumb lines fan out from the compass. Break up the wash with
  // tiny dry brush marks, fish scales and the odd floating wing.
  const k=roseSize(w,h)
  c.beginPath()
  for(let j=0;j<20;j++){
    const a=j*TAU/20
    c.moveTo(k,k);c.lineTo(k+(h+w)*Math.cos(a),k+(h+w)*Math.sin(a))
  }
  c.strokeStyle='#d0fae440';c.lineWidth=.65;c.stroke()
  for(let i=0;i<155;i++){
    const x=rand()*w,y=rand()*h,s=rand()*.6+.5
    at(x,y,s,()=>{
      pen('M-10 0Q-6 1 -4 -2Q-2 1 2 -2Q4 1 8 -1M-3 3Q0 4 4 2','','#aff5da77',.94)
      if(rand()>.56)dot(11,-2,1.5,.7,'#eeffe575')
    })
  }
  c.save();c.translate(x0,z0);c.scale(m,m)
  // The bearings here are those seen from Shell Beach in islets.ts.
  function reef(bearing:number,distance:number,shift:XZ,tall:boolean){
    const a=bearing*TAU/360,x=shift[0]+distance*Math.sin(a),z=shift[1]-distance*Math.cos(a)
    if(x*m+x0<18||x*m+x0>w-18||z*m+z0>h-18||Math.hypot(x*m+x0-k,z*m+z0-k)<.66*k+18) return
    at(x,z,tall?1:.87,()=>{
      dot(0,1,17,4.7,'#79d9c68f')
      pen('M-16 1L-13 -4L-10 -5L-9 -2L-4 -13L2 -16L5 -7L7 -8L10 -1L12 -4L15 0L7 2L-3 3Z','#476375',navy)
      pen('M-14 -1L-10 -5L-9 -2L-11 -1ZM-7 -3L-4 -13L2 -16L-1 -12L-1 -7L-3 -9ZM6 -2L7 -8L10 -1Z','#ddc390')
      if(tall)pen('M-7 -10L-4 -14L2 -17L5 -11L1 -13L-2 -12Z','#adc45b',navy,.55)
      pen('M-17 1L-11 1M4 2L17 1M-12 4L-2 4M8 -2L16 -3','','#dbfff0',1)
    })
  }
  reef(-32.2,117*.88,[0,15],true)
  reef(-21.5,164*.87,[0,15],false)
  reef(42,189,[-46,15],false)
  reef(92,127,[-36,41],true)
  reef(-140,116,[0,15],true)
  if(w>400)for(const [x,z] of [[46,-74],[33,-69],[23,-76],[415,34],[434,37],[403,44]]){
    at(x,z,.79+rand()*.36,()=>pen('M-6 -2Q-3 -3 0 0Q3 -4 7 -3Q2 -2 0 2Q-2 -1 -6 -2Z',ivory,navy,.52))
  }
  // A small lateen boat in the quiet water south of the footpath.
  at(18,86,w<430?.92:1.12,()=>{
    dot(0,3,18,3,'#22556d78')
    pen('M-18 -1L-14 3Q0 7 13 3L19 -2Q3 1 -18 -1Z','#984836',ink,1)
    pen('M-15 -1L-12 1L9 2L16 -1Z',gold)
    pen('M-3 0L-2 -29M-2 -24L15 -6','',ink,1.3)
    pen('M-2 -26Q12 -15 15 -5Q6 -8 -3 -3Q0 -16 -2 -26Z',ivory,ink,1)
    pen('M-5 -21L-7 -4L-17 -5Q-10 -11 -5 -21Z','#f58c48',ink,.8)
    pen('M1 -20L11 -10L7 -9ZM-2 -29L8 -27L-2 -25Z','#e15c39')
    pen('M-15 -2L-4 -1M3 -2L13 -3M-2 -28L-17 -4M-2 -28L18 -2','',ink,.52)
    pen('M1 -9L9 -12M4 -6L13 -8M-14 -6L-7 -9','','#bd7836',.48)
    pen('M-22 2L-12 3M4 4L20 2M-14 6L6 6M-23 6L-18 6','','#fffae0',.9)
  })
  c.restore()
}

function groves(c:Paper,m:number){
  const rand=random(149),{pen,dot,at}=draw(c)
  const trees:XZ[]=[]
  for(let i=0;i<440;i++){
    const x=rand()*408,z=-193+rand()*302
    if(coast(x,z)<9||shelfBiome(x,z)==='city'||shelfClearance(x,z)<6||x>68&&x<120)continue
    if(x<68&&Math.abs(z-5)<10||x>203&&x<236&&z< -105&&z> -153)continue
    if(trees.some(([u,v])=>(x-u)**2+(z-v)**2<68))continue
    trees.push([x,z])
  }
  for(const [x,z] of trees.sort((a,b)=>a[1]-b[1])){
    const biome=shelfBiome(x,z)
    at(x,z,.68+rand()*.41,()=>{
      dot(1,0,6,1.6,'#46674459')
      if(biome==='ridge'){
        pen('M-2 -2L-5 -2L-2 -7L-4 -7L0 -15L4 -7L2 -7L5 -2L1 -2L1 1L-1 1Z','#28675a','#254e45',.83)
        pen('M-4 -3L0 -13L-1 -6L1 -7L-1 -3Z','#aec66f')
      }else if(biome==='marsh'){
        pen('M-5 -7L-1 -1L0 -11L1 -1L5 -7L2 0L-2 0Z','#3e795c','#355c4a',.7)
        dot(0,-10,.97,2.63,gold)
        pen('M-7 1L-3 1M0 2L5 2','','#e8e6ae')
      }else if(biome==='salt'){
        pen('M-4 0L-1 -6L2 -8L4 -1L1 0Z','#d48958','#81543c')
        pen('M-4 0L-1 -6L2 -8L0 -2Z',ivory)
      }else{
        const fruit=rand()>.66
        pen('M-1 1L-1 -3Q-7 -2 -5 -8Q-5 -11 -2 -10Q1 -15 4 -10Q9 -3 2 -3L1 0Z',fruit?'#d98045':'#517e48','#3d593d')
        pen('M-4 -6Q-5 -11 -1 -9Q1 -13 3 -9L0 -8L-1 -6Z',fruit?'#ffd966':'#b6d458')
        dot(2,-6,.97,.97,fruit?ivory:gold)
      }
    })
  }
  // Nested hachures on the sunward lip of the high crags.
  for(const [x,z,scale] of [[179,-129,1],[253,-156,.86],[304,-132,1.28],[353,-105,.78],[304,-67,.63]]){
    at(x,z,scale,()=>{
      pen('M-18 5L-8 -7L-5 -6L0 -17L7 -9L10 -11L19 5L7 2L3 4L-4 1L-11 6Z','#657667','#45584c',.76)
      pen('M-18 5L-8 -7L-5 -6L0 -17L-1 -6L-5 -1L-5 -3ZM4 -11L8 -6L10 -11L13 -5L10 -6L7 -3Z','#eed49b')
      pen('M-5 -6L0 -17L5 -10L1 -12L1 -9L-1 -11Z',ivory)
      pen('M1 -7L5 -2M1 -4L4 0M10 -4L14 2M-11 2L-8 0','','#b8b98b',.7)
    })
  }
  if(m>.89)for(let i=0;i<700;i++){
    const x=rand()*408,z=-186+rand()*294
    if(coast(x,z)<4||shelfBiome(x,z)==='city'||shelfClearance(x,z)<3)continue
    at(x,z,.68+rand()*.44,()=>pen('M-3 1L-1 -1M0 1L2 -1M3 0L4 -1','','#39593966',.66))
  }
}

function settlements(c:Paper,m:number){
  const {pen,at,dot}=draw(c)
  c.fillStyle='#e1b778'
  c.fillRect(165,-81,112,92)
  for(const [x,z] of [[205,-22],[236,-46]])dot(x,z,12,12,'#a4b561')
  const local=(trail:XZ[])=>trail.map(([x,z]):XZ=>[EXPANSE+x,z])
  const roads=[
    {points:inletTrail,width:1.3},{points:local(rimLane),width:1.5},{points:local(millRoad),width:1.5},
    {points:shoreTrail,width:2.8},{points:havenTrail,width:2.8},...shelfRoutes
  ]
  const paths=roads.map(({points,width})=>{
    const p=new Path2D()
    for(const [x,z] of points)p.lineTo(x,z)
    return {p,width:Math.max(width,1.85/m)}
  })
  for(const edge of [true,false]){
    c.strokeStyle=edge?'#8c6536':'#fff2b5'
    for(const {p,width} of paths){
      c.lineWidth=width+(edge?1.13/m:0);c.stroke(p)
    }
  }
  c.setLineDash([1.04/m,2.63/m])
  c.strokeStyle='#ae4928';c.lineWidth=1/m
  for(const {p} of paths.slice(3,5))c.stroke(p)
  c.stroke(paths[5].p)
  c.setLineDash([])
  dot(POOL.x,POOL.z,2.3,2.4,'#4a98a2')

  function roof(x:number,z:number,w:number,d:number,hue:string,large=false){
    c.save();c.translate(x,z);c.scale(w*.098,d*.098)
    pen('M-4 -3L4 -3L4 4L-4 4Z','#ffdc8e',ink,1)
    pen('M-5 0L-4 -4L0 -6L4 -4L5 0L0 1Z',hue,ink,.94)
    pen('M-4 -1L0 -5L0 0Z','#ffdd8f90')
    pen('M-1 4L-1 2L1 2L1 4Z',navy)
    if(large)pen('M-4 -5L0 -10L4 -5L0 -4Z',hue,ink,.86)
    c.restore()
  }
  for(const lot of lumaPlan){
    roof(lot.x,lot.z,lot.w,lot.d,['#a8412b','#317674','#425275','#4f7743','#b04b43','#9e445b'][lot.colour],lot.open)
  }
  for(const [x,z] of lumaBeds)dot(x,z,1.48,1.48,'#4e783e')
  for(const [i,[x,z]] of pads.entries())roof(x,z,8.24,8.71,['#aa4937','#805083','#366480','#417761'][i])
  roof(104,-40,9,9,'#b8472b')
  roof(105,-28,9,8,'#467972')
  // The archive above the pass, including its columned facade.
  at(220,-128,1,()=>{
    pen('M-9 2L-9 -11L9 -11L9 2Z','#477d7c',navy)
    pen('M-11 -9L-8 -12L0 -18L8 -12L11 -9Z','#57b8b2',navy,1.2)
    pen('M-11 3L-11 0L-8 0L-8 -9L-6 -9L-6 0L-3 0L-3 -9L-1 -9L-1 0L2 0L2 -9L4 -9L4 0L7 0L7 -9L9 -9L9 0L11 0L11 3Z',ivory,ink,.61)
    pen('M-9 -10L0 -17L-1 -10Z','#b1f8d7')
  })
  // Each long path has one unusual silhouette to watch for at eye height.
  at(354,-46,1,()=>{
    pen('M-7 1L-3 -7Q-14 -18 0 -20Q11 -20 9 -9Q8 -4 2 -5L5 1Z','#dd6947',ink)
    pen('M2 -6Q-7 -6 -6 -14Q-5 -19 2 -18Q9 -17 6 -11Q5 -8 1 -9Q-2 -10 -1 -12Q0 -14 2 -12','',ivory,1.7)
    pen('M-4 0L-10 -4L-6 -5L-9 -9L-2 -5L-2 -1L4 -4L2 0Z','#34776a',navy)
  })
  at(253,82,1,()=>{
    pen('M-6 0Q-1 -1 -1 -9L1 -9Q0 -1 6 0Z','#357d57',navy)
    pen('M0 -8Q-9 -5 -13 -14L-6 -13L-7 -17L-3 -14L0 -21L3 -14L8 -17L7 -13L13 -14Q10 -5 0 -8Z','#e6eb8e',navy)
    pen('M0 -9L-6 -13L-1 -12L0 -17L2 -12L6 -13Z','#ed8449')
    pen('M-4 2L5 2M-12 0L-7 0M6 -1L13 -1','','#fef2c1')
  })
  at(157,0,1,()=>{
    pen('M-4 2Q-1 -3 -5 -9L4 -10Q0 -4 4 2Z','#a45136',ink)
    pen('M0 -9Q-13 -4 -11 -12Q-10 -17 -6 -15Q-6 -22 1 -21Q8 -21 7 -16Q13 -17 11 -10Q10 -5 0 -9Z','#b85940',ink)
    pen('M-9 -10Q-9 -15 -4 -13Q-5 -19 1 -19Q5 -19 5 -15L2 -16L3 -12L-4 -11L-6 -9Z','#ffb64f')
    for(const u of [-8,-4,5,9])dot(u,-10+u%3,1.12,1.85,ivory)
  })
  at(259,-135,1,()=>{
    pen('M-7 0Q-12 -17 -2 -22Q-11 -5 0 -6Q9 -8 4 -18Q11 -13 6 0Z','#4c5664',ink)
    dot(0,-11,4.6,4.6,gold);dot(0,-11,3.46,3.46,navy)
    pen('M-2 -14L-2 -10M0 -14L0 -8M2 -14L2 -10','',ivory,.69)
  })
}

export function chartArt(c:Paper,f:Frame,terrain:(c:Paper,m:number)=>void){
  c.lineJoin='round';c.lineCap='round'
  water(c,f)
  c.save()
  c.translate(f.x0,f.z0);c.scale(f.m,f.m)
  terrain(c,f.m)
  groves(c,f.m)
  settlements(c,f.m)
  c.restore()
  surround(c,f)
}

export function roseSize(w:number,h:number){return clamp(Math.min(.124*w,.173*h),30,76)}
function surround(c:Paper,{w,h,m}:Frame){
  const {pen,dot,at}=draw(c),k=roseSize(w,h)
  const rand=random(872)
  // Short fibres sit over sea and land, below movable labels.
  for(let i=0;i<w*h*.012;i++){
    const x=rand()*w,y=rand()*h
    c.fillStyle=i%3?'#ffe99824':'#0f303627';c.fillRect(x,y,.67+rand()*1.45,.67)
  }
  const small=w<455
  const band=small?4:7
  c.lineWidth=band*2;c.strokeStyle='#f2d094';c.strokeRect(0,0,w,h)
  c.lineWidth=1.35;c.strokeStyle=ink;c.strokeRect(band,band,w-band*2,h-band*2)
  c.lineWidth=.97;c.strokeStyle='#f8dc99';c.strokeRect(band+3,band+3,w-band*2-6,h-band*2-6)
  for(const x of [0,w])for(const y of [0,h]){
    c.save();c.translate(x,y);c.scale((x?-1:1)*band/7,(y?-1:1)*band/7)
    pen('M3 3L42 3Q38 12 26 9Q24 22 9 26Q12 38 3 42Z','#ebbd71',ink,1)
    pen('M8 8L21 10L10 21Z',navy)
    dot(12,12,2,2,ivory);c.restore()
  }
  at(k,k,k/79,()=>{
    dot(0,0,37,37,'#1f5c6a8c');dot(0,0,33,33,'#ead193')
    dot(0,0,30,30,navy);dot(0,0,27,27,'#65a2a1')
    for(let i=0;i<32;i++){
      c.rotate(TAU/32)
      pen('M0 -27L0 -32','',ivory,i%4===3?2.24:.86)
    }
    for(let i=0;i<8;i++){
      const r=i%2?30:i===0?48:44
      pen('M-7 -5L0 -'+r+'L7 -5L0 3Z',i===0?'#dc5333':'#f5b956',navy,1.25)
      pen('M0 -'+(r-2)+'L6 -6L0 0Z',i===0?'#ff9960':ivory)
      c.rotate(TAU/8)
    }
    dot(0,0,7,7,navy);dot(0,0,5,5,gold);dot(-1,-1,2,2,ivory)
    c.textAlign='center';c.fillStyle=ivory;c.font='bold '+(small?20:16)+'px Georgia,serif'
    c.fillText('N',0,-48)
  })
  if(!small&&h>270){
    const u=23,v=h-25
    c.fillStyle=navy;c.fillRect(u-1,v-1,50*m+2,6)
    c.fillStyle=ivory;c.fillRect(u,v,12.5*m,4);c.fillRect(u+25*m,v,12.5*m,4)
    c.textAlign='left';c.font='bold 12px Georgia,serif';c.fillText('50 m',u+50*m+7,v+5)
  }
}
