import {
  type Stories,V,tint,box,lathe,plum,cedar,copper,gold,ivory,sea,lagoon,line,up,face,arc,
  TAU,lance,turn,flower,smooth,sin,cos,PI,red,leaf,blue,mint,rose,bead,disc,bowl,frame,star
} from './luma-keepsake-kit.ts'

export const north:Stories={
  'Paper rooms':['Wake the paper heron','flutter',
    'The first sheet from a new vat is always a bird. A wing that tears means another night of soaking.',(d,piece)=>{
    for(let i=0;i<4;i++)turn(d,0,0,i*.067,()=>box(d,0,.021+.039*i,0,.661,.04,.489,i%2?red:ivory))
    for(const s of [-1,1])line(d,[[s*.073,.154,0],[s*.073,.312,0]],.012,copper)
    d.egg([0,.342,0],[.141,.096,.181],ivory,6,4)
    line(d,[[0,.36,.115],[0,.407,.19],[0,.57,.139],[0,.637,.193]],.041,ivory,5)
    bead(d,0,.639,.195,.077,ivory)
    for(const s of [-1,1])bead(d,s*.041,.667,.252,.019,plum)
    d.stroke([[0,.635,.222],[0,.593,.395]],[.045,.004],gold,5)
    for(const s of [-1,1])piece([.072*s,.36,0],p=>{
      p.sheet(4,4,(u,v)=>[s*.457*v,.046*cos(u*TAU*2),.353*(u-.5)*(1-v*.96)-.155*v],(u,v)=>tint(v===1?red:ivory,.84+.15*cos(u*TAU*2)))
    },(m,u,h,q)=>{m.rotation.z=s*(.163+h*(.418+.647*sin(3*q)))})
  }],
  'Bindery':['Set the book press','seed',
    'There’s a curl of blue thread in every spine. It marks the books we’ll mend for free, however many times.',(d,piece)=>{
    frame(d,.731,.778)
    for(let i=0;i<2;i++){
      const y=.115+i*.129
      box(d,0,y+.066,0,.547,.112,.388,ivory)
      box(d,0,y+.115,0,.562,.026,.409,i?red:sea)
      box(d,-.249,y+.058,0,.086,.138,.409,i?red:sea)
      line(d,[[-.215,y+.025,.214],[-.13,y+.089,.218],[.036,y+.068,.218]],.01,blue)
    }
    piece([0,.398,0],p=>{
      disc(p,0,0,0,.044,.409,copper)
      line(p,arc(38,t=>V(.047*sin(5*TAU*t),.021+.374*t,.047*cos(5*TAU*t))),.017,gold,4)
      line(p,[[-.26,.41,0],[.26,.41,0]],.029,sea)
      for(const s of [-1,1])bead(p,.264*s,.41,0,.046,lagoon)
    },(m,u,h)=>{m.rotation.y=h*PI*3;m.position.y=.115*(1-h)})
    piece([0,.37,0],p=>box(p,0,.039,0,.618,.072,.471,cedar),
      (m,u,h)=>{m.position.y=.115*(1-h)})
  }],
  'Dry store':['Offer the bruised plum','pet',
    'Only the bruised ones go to the cart beetle. He checks the good basket too, just in case we missed one.',(d,piece)=>{
    box(d,-.112,.044,-.035,.625,.088,.45,plum)
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      bead(d,-.105+.176*sin(a),.185,-.035+.109*cos(a),.104,i%2?gold:red)
    }
    for(const s of [-1,1])box(d,-.112,.129,s*.209-.035,.631,.114,.048,copper)
    for(const s of [-1,1])box(d,-.112+s*.29,.125,-.035,.051,.204,.441,cedar)
    bead(d,.177,.096,.344,.096,red)
    bead(d,.157,.125,.413,.031,plum)
    piece([.381,.138,-.181],p=>{
      p.egg([0,0,0],[.125,.116,.154],lagoon,8,6)
      bead(p,0,-.009,.101,.103,sea)
      for(const s of [-1,1]){
        for(let i=0;i<3;i++)line(p,[[0,0,0],[.14*s,-.066,i*.104-.087],[.153*s,-.118,i*.104-.064]],.014,plum)
        bead(p,.052*s,.024,.184,.024,gold)
        lance(p,[.009*s,.075,.063],[.127*s,.27,.054],.056,[.042*s,0,0],face,leaf,0xcded6e)
      }
    },(m,u,h,q)=>{
      m.position.set(-.028*h,.009*(1-cos(q*7))*h,.456*h)
      m.rotation.y=-.958*smooth(.78,1,h)
      m.rotation.x=.101*h*sin(q*5)
    })
  }],
  'Lantern school':['Light the practice star','chime',
    'My first star had six points. The teacher kept the crooked one and hung it over her own desk.',(d,piece)=>{
    frame(d,.719,.878,-.045)
    line(d,[[0,.837,-.045],[0,.682,-.045]],.019,red)
    d.ring([0,.449,-.045],face,.326,.018,gold,18,4)
    for(let i=0;i<6;i++)bead(d,.322*cos(TAU*i/6),.449+.322*sin(TAU*i/6),-.045,.034,red)
    piece([0,.449,0],p=>{
      star(p,0,0,0,.271,gold)
      lance(p,[0,0,0],[-.23,-.152,0],.06,[.03,-.04,0],face,copper,red)
    },(m,u,h,q)=>{m.rotation.z=q;m.scale.setScalar(.63+.37*h)},true)
  }],
  'Cistern loft':['Tip the measure','splash',
    'One bucket for every roof on the lane. The last splash lands in the pot of mint by the stairs.',(d,piece)=>{
    bowl(d,-.19,0,0,.237,.13,lagoon,mint)
    disc(d,.125,0,0,.16,.081,plum)
    for(const s of [-1,1])line(d,[[.125,.065,0],[.124,.42,.19*s]],.029,cedar)
    piece([.125,.418,0],p=>{
      bowl(p,0,-.097,0,.196,.237,copper,lagoon)
      line(p,[[0,0,-.22],[0,0,.22]],.023,gold)
      bead(p,0,0,.22,.044,red)
    },(m,u,h)=>{m.rotation.z=1.32*h})
    piece([-.074,.266,0],p=>line(p,[[-.01,0,0],[-.042,-.026,0],[-.078,-.158,0]],.036,mint,6),
      (m,u,h)=>{m.scale.setScalar(.01+.99*smooth(.64,.99,h))},true)
  }],
  'North dial':['Trace the north star','chime',
    'Follow the wide road north of the gardens. The dial’s line runs all the way to the glass on the ridge.',(d,piece)=>{
    disc(d,0,0,0,.265,.056,plum)
    disc(d,0,.046,0,.212,.078,copper)
    d.ring([0,.473,0],face,.364,.032,gold,24,5)
    d.egg([0,.473,0],[.342,.342,.065],sea,18,9)
    for(let i=0;i<12;i++)bead(d,.313*sin(i*TAU/12),.473+.313*cos(i*TAU/12),.044,i%3?.017:.032,ivory)
    piece([0,.473,.095],p=>{
      line(p,[[0,-.136,0],[0,.25,0]],.014,red)
      bead(p,0,0,0,.046,gold)
      star(p,0,.226,0,.086,gold)
      p.ring([0,0,0],face,.164,.011,mint,14,4)
    },(m,u,h)=>{m.rotation.z=PI*(h-1)},true)
  }],
  'Glass orchard':['Catch the glass bloom','chime',
    'Wind took the last plum flowers one spring. We hung glass ones so the bees would remember the way.',(d,piece)=>{
    lathe(d,0,0,0,[[.11,0],[.21,.126],[.188,.203],[.093,.274],[.108,.31],[0,.31]],blue,12)
    d.ring([0,.299,0],up,.109,.015,gold,12,4)
    for(let i=-1;i<=1;i++){
      const y=.714-i*i*.153,x=i*.268
      line(d,[[0,.29,0],[.179*i,.461,-.031],[x,y,0]],.019,lagoon)
      lance(d,[0,.299,0],[.369*i,.419,-.119],.065,[0,.067,0],face,sea,leaf)
      piece([x,y,0],p=>{
        flower(p,0,0,0,.188,[rose,gold,mint][i+1],7)
        p.ring([0,0,.048],face,.053,.009,ivory,8,4)
      },(m,u,h,q)=>{m.scale.setScalar(.59+.47*h);m.rotation.z=q*(i||2);m.rotation.y=sin(q*2+i)*h*.84},true)
    }
  }],
  'Ropewalk':['Haul the basket','seed',
    'The baker sends hot rolls upstairs by rope. On the way down we send him a jar of plum butter.',(d,piece)=>{
    frame(d,.775,.817,-.164)
    line(d,[[-.202,.866,0],[.202,.866,0]],.014,ivory)
    for(const s of [-1,1]){
      line(d,[[s*.202,.755,-.169],[s*.202,.755,.057]],.026,plum)
      d.egg([s*.202,.755,0],[.104,.104,.031],lagoon,12,7)
      d.ring([s*.202,.755,0],face,.104,.025,sea,14,5)
      bead(d,s*.202,.755,.05,.041,red)
      piece([s*.31,.755,0],p=>line(p,[[0,0,0],[0,-.355,0]],.014,ivory),
        (m,u,h)=>{m.scale.y=1-.63*(s===1?h:1-h)})
      piece([s*.31,.112,0],p=>{
        bowl(p,0,0,0,.164,.115,cedar)
        for(const x of [-.146,.146])line(p,[[x,.102,0],[0,.299,0]],.012,gold)
        if(s===1)for(const i of [-1,0,1])p.egg([i*.079,.119,0],[.051,.072,.103],gold,7,4)
        else{
          disc(p,0,.052,0,.103,.135,red)
          disc(p,0,.183,0,.108,.047,ivory)
        }
      },(m,u,h)=>{m.position.y=.224*(s===1?h:1-h)})
    }
  }],
  'Spindles':['Wind the silk','flutter',
    'The pale thread marks each arm’s length. I never knew my father was so tall until I tried to wind his skein.',(d,piece)=>{
    disc(d,0,0,0,.273,.069,plum)
    disc(d,0,.043,0,.04,.69,copper)
    bead(d,0,.734,0,.058,red)
    piece([0,.109,0],p=>{
      for(const y of [0,.466])disc(p,0,y,0,.238,.063,gold)
      disc(p,0,.037,0,.169,.452,rose)
      line(p,arc(85,t=>V(.171*sin(8*TAU*t),.049+.434*t,.171*cos(8*TAU*t))),.024,red,5)
      line(p,arc(36,t=>V(.192*sin(3*TAU*t),.057+.411*t,.192*cos(3*TAU*t))),.011,ivory)
      bead(p,.181,.538,0,.043,lagoon)
    },(m,u,h,q)=>{m.rotation.y=-3*q;m.position.y=.059*h})
  }],
  'Menders':['Stitch the torn sail','seed',
    'Find the red patch on the south balcony. I stitched that sail on my lap the winter my foot was in a splint.',(d,piece)=>{
    frame(d,.789,.786,-.015)
    box(d,0,.398,0,.736,.581,.035,ivory)
    line(d,[[-.169,.476,.026],[-.022,.352,.026],[.061,.422,.026],[.174,.327,.026]],.017,plum)
    piece([0,.413,.041],p=>{
      box(p,0,0,0,.457,.252,.024,red)
      for(const s of [-1,1])for(let i=0;i<6;i++)box(p,.071*i-.178,s*.092,.014,.041,.014,.013,ivory)
      flower(p,0,0,.03,.092,gold)
    },(m,u,h)=>{m.position.set(.109*(1-h),.114*(1-h),0);m.scale.x=.36+.64*h})
    piece([0,.401,.084],p=>{
      line(p,[[-.023,-.093,0],[.09,.106,0]],.011,sea)
      p.ring([.106,.133,0],face,.028,.009,gold,8,4)
    },(m,u,h,q)=>{m.position.set(-.221*cos(q),.081*sin(6*q),.024*cos(6*q))})
  }],
  'Blue kite':['Let out the blue kite','flutter',
    'I can’t see my brother’s door from here. When his kite clears the roofs I know he’s home.',(d,piece)=>{
    disc(d,0,0,0,.227,.058,plum)
    disc(d,0,.051,0,.162,.114,red)
    d.ring([0,.099,0],up,.163,.029,ivory,14,4)
    piece([0,.156,0],p=>{
      p.sheet(4,2,(u,v)=>[(u-.5)*.594*(1-.96*Math.abs(2*v-1)),v*.527,.106*sin(PI*u)*sin(PI*v)],(u,v)=>u<.5?blue:lagoon)
      line(p,[[-.296,.263,0],[0,.263,.108],[.296,.263,0]],.015,gold)
      line(p,[[0,0,0],[0,.263,.108],[0,.527,0]],.012,ivory)
      for(const s of [-1,1])lance(p,[s*.26,.263,0],[s*.369,.046,0],.052,[s*.063,0,0],face,red,gold)
    },(m,u,h,q)=>{m.position.y=.247*h;m.rotation.z=.46*sin(q*2)*h})
    piece([0,.154,0],p=>line(p,[[0,0,0],[0,.254,0]],.012,ivory),
      (m,u,h)=>{m.scale.y=.01+h})
  }]
}
