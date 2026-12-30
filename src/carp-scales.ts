import {DataTexture,LinearFilter,LinearMipmapLinearFilter,SRGBColorSpace} from 'three'

const size=256
const cache=new Map<boolean,DataTexture>()
const {sin,cos,abs,min,max,sqrt,floor,PI}=Math
const tau=PI*2
function fade(a:number,b:number,x:number){
  const k=min(1,max(0,(x-a)/(b-a)))
  return k*k*(3-2*k)
}

// Measured from the dorsal seam, overlapping patches wrap over the spine.
// Each side has a different distribution of ink islands and scarlet saddles.
const saddles=[
  [-.07,.132,.138,.069],[.03,.163,.119,.052],[.09,.32,.16,.09],[-.042,.295,.11,.073],
  [-.16,.42,.135,.095],[-.253,.461,.049,.042],[.243,.357,.049,.032],
  [.042,.551,.173,.081],[.167,.604,.11,.068],[-.109,.708,.15,.064],
  [.01,.757,.078,.07],[.08,.855,.099,.058],[-.247,.686,.05,.031],
]
const ink=[[-.063,.246,.051,.027],[.157,.464,.051,.031],[-.21,.57,.038,.022],
  [-.018,.548,.075,.036],[.21,.698,.05,.023],[-.12,.767,.061,.025],[.035,.88,.04,.017]]
function island(u:number,v:number,spots:number[][]){
  let d=2
  for(const [x,y,w,h] of spots){
    if(abs(v-y)>h*1.2)continue
    const dx=(u-x)/w,dy=(v-y)/h
    d=min(d,dx*dx+dy*dy)
  }
  return fade(1.16,.86,d)
}

/** U crosses the ventral seam. V follows the lateral line from snout to tail. */
export function carpScales(king:boolean):DataTexture{
  const cached=cache.get(king)
  if(cached)return cached
  const pixels=new Uint8Array(size*size*4)
  let seed=137
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  let r=0,g=0,b=0
  function wash(color:number,t:number){
    r+=((color>>16)-r)*t
    g+=((color>>8&255)-g)*t
    b+=((color&255)-b)*t
  }
  for(let j=0;j<size;j++){
    const v=(j+.5)/size
    const scales=fade(.217,.268,v)*fade(.993,.91,v)
    const current=.215+.042*sin(13*v-2.7)+.013*sin(26*v+.3)
    const neck=.201+.009*sin(34*v)
    const flow=fade(.203,.255,v)*fade(.979,.879,v)
    const f=(v-.248)*13, arch=sin(PI*(f-floor(f)))
    const rings=(v-.23)*21+(v-.57)**3*24
    for(let i=0;i<size;i++){
      const u=(i+.5)/size-.5,s=abs(u)
      const grain=noise()
      const brush=sin(u*121+4*sin(v*36+u*18))*.5+cos(259*u+v*56)*.22+grain
      const d=s+.004*brush+.01*sin(43*v+u*24)
      wash(0xffedc7,1)
      wash(0xd28c65,.22*fade(.25,.48,d))
      wash(0xfff8e7,.78*fade(.34,.2,d))
      if(king){
        wash(0x6adcc9,fade(.34,.244,d))
        wash(0x007f87,fade(.294,.177,d))
        wash(0x143f64,fade(.227,.11,d))
        wash(0x191e45,fade(.141,.02,d))
        const ribbon=s-current
        wash(0x053454,flow*fade(.046,.023,abs(ribbon)))
        wash(0x94fae2,flow*fade(.012,.003,abs(ribbon+.033))*.83)
      }else{
        const x=u+.01*sin(v*72+u*11)+.006*brush+.011*cos(36*u-49*v)
        const y=v+.012*sin(24*u+11*v)+.005*sin(99*u-27*v)+.002*brush
        const rust=island(x,y,saddles)
        wash(0xf59d38,rust)
        wash(0xe34322,rust*fade(.35,.12,d)*.93)
        wash(0xa42320,rust*fade(.168,.025,d)*.72)
        wash(0x242035,island(x,y,ink))
      }

      // Staggered shingling. A thin cool occlusion under each raised lip
      // gives way to warmer reflected light on the preceding scale.
      const mask=scales*fade(.41,.26,d)
      if(mask>0){
        const y=rings+.25*cos(tau*u*2)+.013*brush
        const x=u*24+.15*sin(v*12+u*9)
        let row=floor(y),dx=x+.5*row
        dx-=floor(dx+.5)
        let edge=y-row-.64*sqrt(max(0,1-4*dx*dx))
        if(edge<0){
          row--
          dx=x+.5*row
          dx-=floor(dx+.5)
          edge=y-row-.64*sqrt(max(0,1-4*dx*dx))
        }
        const variation=sin(floor(x+.5*row+.5)*73.432+row*82.19)
        const flash=fade(.68,.99,variation)*fade(.7,.11,edge)
        wash(king?0x052443:0x6c2e29,mask*(.13+.25*fade(.29,.04,edge)))
        wash(king?0x5bcdd0:0xffca83,mask*(.12+.10*variation))
        wash(king?0xa4f2d7:0xfff2bb,mask*fade(.109,.026,abs(edge-.164))*((king?.56:.39)+.29*variation))
        wash(0xffe39a,mask*flash*(king?.79:.36))
        if(king){
          const glint=fade(.087,.016,abs(s-current))*fade(.63,.96,abs(variation))
          wash(variation<0?0x54fffa:0xff96ab,mask*glint*fade(.34,.06,abs(edge-.26)))
        }
      }

      // A vein with branching gilded leaflets runs down each flank.
      if(king){
        const ribbon=s-current
        const a=.054*arch
        const leaf=abs(ribbon-a)-.012*arch**2
        const tip=abs(ribbon+.039*arch)-.01*arch**2
        const dist=min(abs(ribbon)-.004,leaf,tip)
        wash(0x995127,flow*fade(.006,.001,dist))
        wash(0xf9af34,flow*fade(.003,-.001,dist))
        wash(0xffec93,flow*fade(.003,-.003,dist)*(.6+.4*sin(60*v+u*6)))
        const seal=sqrt((s/.095)**2+((v-.125)/.055)**2)
        wash(0xffcc59,fade(.09,.016,abs(seal-1.13)))
        wash(0xb92920,fade(1,.93,seal))
        wash(0xff5526,fade(.975,.55,seal))
        wash(0xffb63c,fade(.95,.16,seal)*.7)
      }
      const gill=fade(.097,.16,s)*fade(.398,.302,s)
      const crease=v-neck+.87*(s-.234)**2
      wash(king?0x062440:0x6b2822,gill*fade(.012,.001,abs(crease))*.84)
      wash(0xffd492,gill*fade(.007,.001,abs(crease+.01))*.85)
      // The last scales give way to narrow rays at the tail joint.
      if(v>.88){
        const ray=cos(tau*(9*s+.052*brush+.14*sin(v*21)))
        wash(king?0x135376:0xd04424,fade(.91,1,v+.013*ray))
        wash(king?0xf6bd51:0xffcf8f,fade(.9,.99,v)*fade(.45,.97,ray)*.73)
      }
      const pigment=1+.038*brush+.018*grain
      const k=(j*size+i)*4
      pixels[k]=min(255,r*pigment)
      pixels[k+1]=min(255,g*pigment)
      pixels[k+2]=min(255,b*pigment)
      pixels[k+3]=255
      if(i<4&&j<4)pixels[k]=pixels[k+1]=pixels[k+2]=255
    }
  }
  const texture=new DataTexture(pixels,size,size)
  texture.colorSpace=SRGBColorSpace
  texture.magFilter=LinearFilter
  texture.minFilter=LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  cache.set(king,texture)
  return texture
}
