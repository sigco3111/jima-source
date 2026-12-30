import {
  type Stories,V,tint,box,lathe,plum,cedar,copper,gold,ivory,sea,lagoon,line,up,face,arc,
  TAU,lance,turn,flower,smooth,sin,cos,PI,red,leaf,blue,mint,rose,bead,disc,bowl,frame,cloud,sail
} from './luma-keepsake-kit.ts'

export const south:Stories={
  'Water gate':['Draw the sluice','splash',
    'A notch for each orchard row. Open the gate too far and you’ll float the hens all the way to the last tree.',(d,piece)=>{
    box(d,0,.051,0,.859,.096,.711,plum)
    for(const s of [-1,1]){
      box(d,.333*s,.131,0,.091,.133,.711,cedar)
      box(d,.333*s,.464,-.053,.086,.673,.106,copper)
      disc(d,.333*s,.796,-.053,.079,.06,red)
    }
    box(d,0,.771,-.053,.791,.071,.097,sea)
    box(d,0,.119,-.198,.583,.063,.311,lagoon)
    piece([0,.122,-.045],p=>{
      box(p,0,.205,0,.571,.398,.063,sea)
      for(let i=0;i<4;i++)box(p,0,.048+.103*i,.03,.546,.026,.022,gold)
      flower(p,0,.213,.045,.105,ivory)
      line(p,[[0,.406,0],[0,.653,0]],.019,plum)
    },(m,u,h)=>{m.position.y=.232*h})
    piece([0,.117,-.041],p=>{
      box(p,0,0,.196,.582,.061,.394,lagoon)
      for(let i=0;i<6;i++)p.egg([.229*sin(i*2.24),.033,.046+i*.059],[.058,.017,.021],mint,6,4)
    },(m,u,h,q)=>{m.scale.z=.01+.989*smooth(.02,.939,h);m.position.y=.009*sin(5*q)*h})
  }],
  'Meal house':['Lift the steamer lid','burble',
    'One gold bun in each batch. Whoever finds it gets the crisp bits from the pan and has to wash the dishes.',(d,piece)=>{
    bowl(d,0,0,0,.379,.217,cedar)
    for(let i=0;i<6;i++){
      const x=.215*sin(i*TAU/6),z=.215*cos(i*TAU/6)
      bead(d,x,.217,z,.109,i===0?gold:ivory)
      flower(d,x,.267,z+.083,.04,i===0?red:copper,5)
    }
    for(const s of [-1,1])lance(d,[0,.179,0],[s*.109,.317,0],.059,[0,.01,.06],face,lagoon,leaf)
    piece([0,.212,0],p=>{
      lathe(p,0,0,0,[[.373,0],[.389,.037],[.261,.139],[.1,.182],[0,.18]],copper,16)
      for(const y of [.027,.081,.128])p.ring([0,y,0],up,.416-y*1.14,.012,gold,16,4)
      p.ring([0,.178,0],face,.079,.024,red,12,5)
    },(m,u,h)=>{m.position.set(0,.341*h,-.15*h);m.rotation.x=.31*h})
  }],
  'Candlers':['Kindle the wax lotus','wake',
    'At the last light of the year we float a flower for each neighbour at sea. We save the wax for their return.',(d,piece)=>{
    disc(d,0,0,0,.325,.077,sea)
    for(let i=0;i<10;i++)turn(d,0,0,i*TAU/10,()=>{
      lance(d,[0,.061,0],[0,.201,.408],.129,[0,-.039,0],up,red,rose)
      lance(d,[0,.076,0],[0,.335,.237],.073,[0,0,.058],up,copper,gold)
    })
    disc(d,0,.087,0,.11,.298,ivory)
    line(d,[[0,.376,0],[0,.453,0]],.011,plum)
    piece([0,.411,0],p=>{
      p.stroke([[0,0,0],[0,.092,0],[.019,.187,0],[-.026,.338,0]],[.028,.093,.066,.003],gold,9,12)
      p.egg([0,.094,.056],[.052,.093,.044],ivory,7,6)
    },(m,u,h,q)=>{m.scale.setScalar(.001+h*(.946+.054*sin(5*q)));m.rotation.z=.136*sin(4*q)},true)
  }],
  'Oil press':['Press the plum stones','seed',
    'Flesh to the kitchen, stones to the press. A season of eating keeps our reading lamps bright all winter.',(d,piece)=>{
    disc(d,-.121,0,0,.292,.109,plum)
    bowl(d,-.121,.093,0,.291,.152,copper)
    for(let i=0;i<6;i++)bead(d,-.121+.178*cos(i*TAU/6),.224,.177*sin(i*TAU/6),.071,red)
    line(d,[[.114,.207,0],[.294,.207,0]],.029,gold)
    bowl(d,.344,0,0,.156,.126,lagoon,gold)
    box(d,-.425,.32,0,.07,.64,.119,cedar)
    piece([-.423,.534,0],p=>{
      line(p,[[0,0,0],[.816,0,0]],.047,sea)
      bead(p,.811,0,0,.068,red)
      disc(p,.304,-.214,0,.045,.248,copper)
      disc(p,.304,-.253,0,.221,.078,gold)
    },(m,u,h)=>{m.rotation.z=.294-.352*h})
    piece([.294,.196,0],p=>p.egg([0,0,0],[.029,.043,.029],gold,7,5),
      (m,u,h,q)=>{m.visible=h>.88;m.position.y=-.052*(1-cos(4*q))},true)
  }],
  'East loft':['Open the mist fan','flutter',
    'This was my model for a folding garden sail. The first full-sized one took six of us to open.',(d,piece)=>{
    disc(d,0,0,0,.193,.074,plum)
    disc(d,0,.055,0,.047,.251,copper)
    bead(d,0,.269,.056,.073,red)
    for(let i=-2;i<=2;i++)piece([0,.272,-.023*i],p=>{
      p.sheet(6,3,(u,v)=>[(u-.5)*(.056+.231*v),.094+.481*v,.026*sin(PI*u)],i%2?lagoon:mint)
      line(p,[[0,0,0],[0,.58,0]],.012,sea)
      flower(p,0,.497,.036,.062,i%2?gold:red,5)
    },(m,u,h)=>{m.rotation.z=i*(.127+.364*h)})
  }],
  'Cloud watch':['Call a pocket shower','splash',
    'The littlest watcher used to report rain every morning. It took us a week to find the leaky sail above her chair.',(d,piece)=>{
    bowl(d,0,0,0,.364,.143,lagoon,sea)
    line(d,[[0,.067,-.234],[0,.639,-.234],[0,.646,0]],.017,copper)
    cloud(d,0,.646,0,.384,ivory)
    for(let i=0;i<3;i++)piece([0,.598,0],p=>{
      for(const x of [-.207,0,.207])p.egg([x,0,.095*(i-1)],[.034,.061,.034],i===1?lagoon:mint,6,4)
    },(m,u,h)=>{const t=(u*4+i/3)%1;m.position.y=-.467*t;m.scale.setScalar(.026+h*sin(t*PI))},true)
  }],
  'Shell washers':['Rinse the spiral shells','splash',
    'Shake each shell before washing. Last spring a crab came all the way home with me and pinched the soap.',(d,piece)=>{
    bowl(d,0,0,0,.428,.238,sea,lagoon)
    for(const s of [-1,1])d.ring([s*.413,.174,0],face,.081,.022,copper,10,5)
    piece([0,.213,0],p=>{
      for(let i=0;i<4;i++)turn(p,0,0,i*PI*.5,()=>{
        p.egg([0,.015,.226],[.126,.115,.096],i%2?rose:ivory,10,6)
        line(p,arc(23,t=>V(.098*t*cos(10*t),.024+.089*t*sin(10*t),.316-.044*t*t)),.014,i%2?red:copper)
      })
    },(m,u,h,q)=>{m.rotation.y=q;m.position.y=h*.017})
    piece([0,.129,0],p=>{
      p.egg([0,.065,0],[.124,.085,.102],red,8,6)
      for(const s of [-1,1]){
        bead(p,s*.043,.146,.021,.029,plum)
        line(p,[[0,.02,0],[s*.141,.075,0],[s*.126,.186,0]],.02,red)
        bead(p,.126*s,.199,0,.055,red)
      }
    },(m,u,h,q)=>{m.position.y=.23*h;m.rotation.z=.183*sin(q*4)*h})
  }],
  'Dyers':['Shake out the scarves','flutter',
    'Those narrow stripes are the colours of our street, door by door. I’ll need another stripe in the spring.',(d,piece)=>{
    frame(d,.858,.87)
    for(let i=-1;i<=1;i++)piece([.263*i,.791,.04],p=>{
      p.sheet(6,13,(u,v)=>[(u-.5)*.243,-.621*v,.042*sin(TAU*u)+.047*sin(TAU*v)],
        (u,v)=>tint(v>.69&&Math.round(v*13)%2===0?gold:[red,blue,lagoon][i+1],.82+.21*cos(TAU*u)+v*.15))
      for(let j=0;j<6;j++)line(p,[[(j-2.5)*.043,-.602,0],[(j-2.5)*.045,-.674,0]],.008,gold)
    },(m,u,h,q)=>{m.rotation.x=-h*(.364+.214*sin(3*q+i));m.rotation.y=.304*sin(3*q+i)*h})
  }],
  'Charthouse':['Unroll the harbour chart','wake',
    'My father drew an island for each loaf we carried. I rubbed one out every morning until Haven came in sight.',(d,piece)=>{
    line(d,[[-.441,.029,-.282],[.441,.029,-.282]],.029,gold)
    box(d,0,.022,0,.969,.041,.578,sea)
    piece([-.411,.049,0],p=>{
      box(p,.42,.012,0,.843,.023,.508,ivory)
      for(const s of [-1,1])for(let i=0;i<3;i++)p.egg([.167+.242*i,.022,s*(.152+.026*sin(i*3))],[.092,.02,.062],leaf,8,5)
      line(p,arc(17,t=>V(.786*t,.036,.057*sin(t*9))),.011,lagoon)
    },(m,u,h)=>{m.scale.x=.28+.72*h})
    piece([-.181,.116,0],p=>line(p,[[0,0,-.278],[0,0,.278]],.064,copper,10),
      (m,u,h)=>{m.position.x=.626*h;m.rotation.z=h*TAU})
    piece([-.326,.077,0],p=>{
      lathe(p,0,0,0,[[.094,0],[.151,.08],[0,.08]],cedar,10,.48)
      line(p,[[0,0,0],[0,.341,0]],.012,plum)
      sail(p,0,.101,0,.226,.213,red)
    },(m,u,h,q)=>{m.position.set(.552*smooth(.207,.675,u)*(1-smooth(.675,.963,u)),.013,.047*sin(2*q));m.rotation.z=.128*sin(q*3)})
  }],
  'Rain bell':['Swing the rain bell','chime',
    'One call when the first sail fills. Two when the cisterns are full. After that we let the rain speak.',(d,piece)=>{
    frame(d,.81,.886)
    piece([0,.794,0],p=>{
      line(p,[[0,0,0],[0,-.169,0]],.024,plum)
      lathe(p,0,-.571,0,[[.244,0],[.262,.039],[.194,.137],[.166,.336],[.114,.413],[0,.438]],lagoon,16)
      for(const y of [-.527,-.263])p.ring([0,y,0],up,y<-.5?.259:.167,.021,gold,16,5)
      for(let i=0;i<6;i++)turn(p,0,0,i*TAU/6,()=>flower(p,0,-.387,.189,.067,ivory))
    },(m,u,h,q)=>{m.rotation.z=.474*sin(q*3)*(1-u)*smooth(0,.11,u)})
    piece([0,.592,0],p=>{
      line(p,[[0,0,0],[0,-.427,0]],.016,copper)
      bead(p,0,-.426,0,.059,red)
    },(m,u,h,q)=>{m.rotation.z=.462*sin(q*3-.81)*(1-u)*smooth(0,.11,u)})
  }]
}
