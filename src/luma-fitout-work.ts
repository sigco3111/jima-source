import {Draw,V,col,tint} from './shape.ts'
import {TAU} from './math.ts'
import {Marks,box,panel,lathe,lantern,plum,cedar,copper,gold,ivory,sea,lagoon} from './luma-draw.ts'
import {barrel,book,codices,drawer,glazes,jar,spool,spray} from './luma-fitout-detail.ts'

const {sin,cos,PI}=Math
const top=.838,ink=0x292039,stain=0x843b31
const trade=[
  'post','tea','mill','oars','forecast','weave','cut','scope','records','potter',
  'staves','indigo','scale','bath','herbarium','clock','pump','vanes','papers','press',
  'stores','school','catch','stars','glass','pulley','spin','patch','kite',
  'wheel','meal','wax','oil','fan','watch','wash','scarves','chart','bell'
] as const
type Trade=typeof trade[number]

function disk(d:Draw,x:number,y:number,z:number,r:number,c:number){
  const k=d.add(V(x,y,z),c)
  for(let i=0;i<24;i++){
    const a=TAU*i/24
    d.add(V(x+r*cos(a),y+r*sin(a),z),tint(c,.9+.18*sin(a)))
    d.indices.push(k,k+1+i,k+1+(i+1)%24)
  }
}

function wheel(d:Draw,x:number,y:number,z:number,r:number,n:number,c:number){
  d.ring([x,y,z],[0,0,1],r,.031,c,24,5)
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    d.beam([x,y,z],[x+r*cos(a),y+r*sin(a),z],.032,.04,copper,[0,0,1],0)
  }
  disk(d,x,y,z+.026,.073,gold)
}

function loom(d:Draw,job:Trade,c:number){
  const woven=job==='weave'||job==='patch'
  for(const s of [-1,1]){
    box(d,s*.69,1.553,-.089,.064,1.43,.081,cedar)
    box(d,s*.69,.881,-.05,.21,.086,.46,copper)
  }
  box(d,0,2.164,-.089,1.67,.074,.09,gold)
  if(woven){
    box(d,0,1.052,-.089,1.53,.132,.13,copper)
    for(let i=-10;i<=10;i++)panel(d,i*.056,1.633,-.076,.017,1.048,ivory)
    for(let j=0;j<4;j++)for(let i=0;i<6;i++){
      const shade=job==='patch'?glazes[(i+j*3)%6]:j===1?ivory:j===3?gold:c
      panel(d,(i-2.5)*.193,1.177+j*.174,-.03,.19,.172,shade)
      if(i===j)panel(d,(i-2.5)*.193,1.173+j*.174,-.027,.047,.131,ivory)
    }
    box(d,0,1.827,-.012,1.306,.044,.084,plum)
  }else{
    for(let j=-2;j<=2;j++){
      const shade=job==='papers'?ivory:job==='indigo'?[sea,0x305d95,0x473c74,lagoon,0x5076a1][j+2]:glazes[j+2]
      const cloth=(u:number,v:number)=>V((u-.5)*.219+j*.252,2.155-v*(.691+.236*cos(j*1.8)),.036*cos(TAU*u)-.025+.043*v*v)
      d.sheet(6,4,cloth,(u,v)=>tint(shade,.95+.17*cos(u*TAU)+.17*v))
      for(const band of [.75,.83,.94]){
        d.sheet(6,1,(u,v)=>cloth(u,band+.021*v).add(V(0,0,.008)),band===.83?gold:ivory)
      }
      for(let i=-2;i<=2;i++){
        const p=cloth(.5+i*.196,1)
        box(d,p.x,p.y-.035,p.z,.022,.086,.014,i%2===0?gold:ivory)
      }
    }
  }
  for(let i=0;i<3;i++)spool(d,-.36+.31*i,top,.273,.108,.247,glazes[i+2])
}

function press(d:Draw,job:Trade){
  for(const s of [-1,1]){
    box(d,s*.46,1.401,0,.114,1.083,.151,cedar)
    box(d,s*.46,.932,0,.187,.188,.44,copper)
  }
  box(d,0,1.894,0,1.23,.141,.19,plum)
  box(d,0,1.283,0,.77,.081,.56,copper)
  lathe(d,0,1.323,0,[[.085,0],[.073,.787],[0,.787]],sea,8)
  for(let i=0;i<6;i++)d.ring([0,1.37+i*.072,0],[0,1,0],.083,.015,gold,9,3)
  box(d,0,2.053,0,.644,.058,.063,copper)
  if(job==='press')for(let i=0;i<4;i++)book(d,0,top+i*.1,0,.682,.1,glazes[(i+3)%6])
  else{
    barrel(d,0,top,0,.32,.35,true)
    for(let i=0;i<8;i++)d.egg([.226*sin(i*TAU/8),1.17,.23*cos(i*TAU/8)],[.076,.061,.076],
      i%2?0xec7334:gold,6,3)
  }
}

function dial(d:Draw,job:Trade){
  const x=0,y=1.827,z=-.197
  box(d,0,y,-.301,.653,.633,.21,cedar)
  disk(d,x,y,z,.587,ink)
  d.ring([x,y,z],[0,0,1],.606,.041,copper,32,6)
  d.ring([x,y,z+.012],[0,0,1],.459,.013,ivory,32,4)
  for(let i=0;i<24;i++){
    const a=i*TAU/24,r=i%3?.019:.035
    disk(d,.51*sin(a),y+.51*cos(a),z+.018,r,i%3?ivory:gold)
  }
  if(job==='stars'){
    for(let i=0;i<3;i++)d.ring([0,y,z+.109],[.773*sin(i*2.1),.71*cos(i*2.1),.524],.378,.016,ivory,22,4)
    d.egg([0,y,z+.117],[.122,.122,.122],gold,10,6)
  }else{
    for(const [a,r,c] of [[.44,.394,ivory],[-1.1,.29,gold]]){
      d.beam([0,y,z+.05],[r*sin(a),y+r*cos(a),z+.05],.046,.023,c)
    }
    disk(d,0,y,z+.076,.066,copper)
    box(d,0,1.14,z,.027,.47,.037,copper)
    disk(d,0,1.014,z+.034,.116,gold)
  }
}

function sail(d:Draw,job:Trade,c:number){
  const k=job==='kite',n=k?4:7
  box(d,0,1.673,-.147,.067,.071,.513,cedar)
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    const point=(q:number)=>V(.687*sin(q),1.673+.694*cos(q),-.048)
    const p=point(a),f=point(b),hub=V(0,1.673,.101)
    d.beam(hub,p,.026,.032,copper)
    d.sheet(3,3,(u,v)=>{
      const tip=p.clone().lerp(f,u*(k?1:.83))
      return hub.clone().lerp(tip,v).add(V(0,0,.103*sin(PI*u)*v))
    },(u,v)=>tint(i%2?ivory:c,.68+.36*v))
  }
  disk(d,0,1.673,.12,.11,gold)
  for(const i of [-1,1])spool(d,i*.53,top,.035,.151,.292,i>0?sea:c)
}

function reach(d:Draw,job:Trade,c:number){
  if(job==='scope'){
    for(const s of [-1,1])d.beam([.386*s,top,0],[0,1.613,0],.079,.071,copper)
    d.stroke([[-.68,1.343,0],[.69,1.928,0]],[.081,.176],(u,v)=>v<.21||v>.73?gold:sea,12,8)
    d.ring([.69,1.928,0],[1,.425,0],.164,.024,ivory,14,4)
  }else if(job==='watch'){
    // The striped silk is kept on its brass hoop between readings.
    lathe(d,-.521,top,0,[[.194,0],[.174,.117],[.031,.209],[.031,1.311],[0,1.337]],copper)
    d.egg([-.521,2.213,0],[.06,.06,.06],gold,8,4)
    d.ring([-.287,1.868,0],[1,0,0],.249,.017,gold,16,4)
    for(const y of [1.619,2.117])d.beam([-.521,1.872,0],[-.286,y,0],.014,.026,ivory)
    d.sheet(12,14,(u,v)=>{
      const r=.249-.161*v
      return [-.287+v*1.038,1.868-.487*v*v+r*sin(TAU*u),r*cos(TAU*u)]
    },(u,v)=>tint(Math.floor(v*7)%2?ivory:c,.78+.21*sin(TAU*u)))
    for(const y of [-.046,.046])d.stroke([[.747,1.381+y,0],[.764,1.219+y,0],[.691,1.068+y,0]],.017,gold,4,5)
  }else{
    for(let j=-2;j<=2;j++){
      const x=j*.268,y=2.162-.095*Math.abs(j)
      box(d,x,(y+top)/2,-.077,.039,y-top,.047,copper)
      d.egg([x,y,-.077],[.111,.247,.042],j%2?ivory:c,7,6)
      panel(d,x,y,-.031,.018,.403,gold)
    }
    box(d,0,1.397,.002,1.55,.081,.076,plum)
  }
}

function paper(d:Draw,job:Trade){
  const post=job==='post'
  for(const s of [-1,1])box(d,s*.784,1.438,-.056,.038,1.192,.449,cedar)
  for(let j=0;j<3;j++){
    const y=top+.402*j
    box(d,0,y+.018,-.056,1.56,.036,.45,copper)
    for(let i=-1;i<=1;i++){
      const x=.51*i
      if(post){
        if(i>-1)box(d,x-.249,y+.219,-.056,.031,.369,.452,cedar)
        if(i===j-1){
          for(let k=0;k<=j+1;k++)book(d,x,y+.036+k*.061,-.013,.344,.061,glazes[k%6])
        }else{
          box(d,x,y+.152,-.02,.334,.232,.184,ivory)
          for(const s of [-1,1])d.beam([x,y+.123,.08],[x+s*.163,y+.264,.08],.013,.012,stain)
          disk(d,x,y+.138,.089,.043,0xba3641)
        }
      }else if(job==='records')codices(d,x,y+.036,-.012,.39,4,3*j+i+1)
      else jar(d,x,y+.036,-.021,.147,.292,glazes[(j+i+1)%6])
    }
  }
  box(d,0,2.061,-.056,1.68,.068,.487,plum)
}
function basin(d:Draw,job:Trade,c:number){
  const water=job==='pump'||job==='catch'
  if(water){
    for(const s of [-1,1])box(d,s*.338,1.504,-.184,.099,1.331,.133,copper)
    if(job==='catch'){
      box(d,0,2.112,-.165,1.007,.075,.112,copper)
      // This cistern receives rain in a tipping trough.
      for(const s of [-1,1]){
        const x=.48*s
        d.stroke([[x,2.124,-.14],[x*1.35,1.819,.018],[x*.71,1.646,.022],[x*.38,1.577,.021]],.074,sea,7,7)
        d.stroke([[x*.38,1.578,.02],[x*.256,1.471,.042],[x*.235,1.268,.042]],.024,0x8ad9d9,5,5)
      }
    }else{
      d.stroke([[-.71,2.109,-.194],[-.14,2.076,-.182],[.036,2.041,-.011],[.036,1.932,.133]],.07,lagoon,8,8)
      d.ring([.036,1.942,.123],[0,1,0],.079,.019,gold,9,4)
      for(let i=0;i<4;i++)d.egg([.034,1.798-i*.137,.129],[.021,.043,.021],0x83e4d4,6,4)
    }
  }
  const r=water?.489:.68,h=water?.44:.31
  lathe(d,0,top,.009,[[r*.68,0],[r*.72,.068],[r,h],[r,h+.068],[r*.88,h+.068],[r*.88,h],[0,h]],
    (u,v)=>v>.79?lagoon:v>.41?gold:tint(c,.79+.19*cos(u*TAU*8)),17,.52)
  if(job==='bath')for(const s of [-1,1]){
    box(d,s*.568,1.636,-.238,.069,1.59,.092,cedar)
    box(d,s*.488,2.081,-.199,.43,.05,.135,copper)
    box(d,s*.488,1.81,-.139,.364,.605,.109,ivory)
    panel(d,s*.488,1.594,-.079,.36,.036,sea)
  }
  if(job==='wash'){
    box(d,0,2.115,-.188,1.669,.044,.061,gold)
    for(const s of [-1,1])box(d,s*.79,2.115,-.265,.071,.065,.207,cedar)
    for(let j=-2;j<=2;j++){
      const x=j*.312,y=1.417+.126*Math.abs(j)
      d.beam([x,y,-.188],[x,2.117,-.188],.012,.011,plum)
      for(let k=-2;k<=2;k++){
        const a=k*.421
        d.stroke([[x,y,-.183],[x+.144*sin(a),y+.203*cos(a),-.168]],[.018,.039],k%2?ivory:0xffb369,5,2)
      }
    }
  }
  for(let j=0;j<7;j++){
    const a=j*TAU/7
    d.egg([r*.53*cos(a),top+h+.008,.009+r*.283*sin(a)],[.038,.014,.053],j%2?ivory:0xf58173,7,3)
  }
}

function glow(b:Marks,job:Trade,c:number){
  const d=b.trim
  if(job!=='wax'){
    box(d,0,2.349,-.044,2.089,.073,.09,copper)
    for(const s of [-1,1])box(d,1.008*s,2.347,-.19,.079,.086,.367,cedar)
  }
  for(let i=-1;i<=1;i++){
    const x=i*.514,y=1.73-.136*cos(3*i)
    if(job==='school'){
      lantern(b,x,y,-.044,.784,i===0?c:gold)
      box(d,x,(2.312+y)/2,-.044,.031,2.312-y,.028,plum)
    }else if(job==='bell'){
      box(d,x,(2.312+y)/2,-.044,.024,2.312-y,.028,plum)
      lathe(d,x,y-.246,-.044,[[.213,0],[.211,.063],[.163,.102],[.135,.341],[.082,.407],[0,.436]],
        (u,v)=>v<.22?gold:i===0?lagoon:copper,11)
      d.egg([x,y-.26,-.044],[.06,.069,.06],gold,7,4)
    }else{
      lathe(d,x,top,0,[[.172,0],[.154,.061],[.061,.143],[.036,.361],[.123,.416],[0,.427]],gold,9)
      const h=.332+.179*cos(i*3)
      lathe(d,x,1.249,0,[[.079,0],[.079,h],[0,h]],ivory,8)
      b.lamp.egg([x,1.304+h,0],[.03,.084,.03],gold,7,4)
    }
  }
}

function kettle(d:Draw,job:Trade,c:number){
  const meal=job==='meal'
  lathe(d,0,top,0,[[.324,0],[.322,.137],[.25,.198],[0,.198]],sea,12)
  if(meal){
    for(let i=0;i<3;i++){
      const y=1.035+.167*i
      lathe(d,0,y,0,[[.387,0],[.406,.018],[.409,.142],[.394,.167],[0,.167]],
        (u,v)=>v<.22?stain:v>.7?gold:tint(copper,.82+.16*sin(TAU*u*4)),18)
    }
    d.ring([0,1.549,0],[0,0,1],.094,.023,gold,12,4)
  }else{
    d.egg([0,1.272,0],[.348,.251,.326],c,14,7)
    lathe(d,0,1.421,0,[[.304,0],[.302,.046],[.064,.141],[.071,.202],[0,.202]],copper,12)
    d.stroke([[-.286,1.402,0],[-.289,1.784,0],[0,1.902,0],[.294,1.778,0],[.29,1.409,0]],.024,plum,5,14)
    d.stroke([[-.235,1.207,0],[-.453,1.327,0],[-.56,1.543,0]],[.099,.043,.061],gold,7,7)
  }
  for(const s of [-1,1]){
    const x=s*.63
    lathe(d,x,top,.171,[[.082,0],[.143,.119],[.125,.119],[.098,.071],[0,.071]],ivory,9)
    if(meal)for(let j=-1;j<=1;j++)d.egg([x+.047*j,1.001-.038*Math.abs(j),.171],[.053,.063,.06],ivory,7,4)
  }
}

function display(b:Marks,id:number,job:Trade,c:number,tile:number){
  const d=b.trim
  switch(job){
    case 'post':case 'records':case 'stores':paper(d,job);break
    case 'tea':case 'meal':kettle(d,job,c);break
    case 'oars':case 'scope':case 'watch':reach(d,job,c);break
    case 'weave':case 'patch':case 'indigo':case 'papers':case 'scarves':loom(d,job,c);break
    case 'school':case 'bell':case 'wax':glow(b,job,c);break
    case 'bath':case 'pump':case 'catch':case 'wash':basin(d,job,c);break
    case 'kite':case 'fan':sail(d,job,c);break
    case 'press':case 'oil':press(d,job);break
    case 'stars':case 'clock':dial(d,job);break
    case 'mill':case 'spin':case 'pulley':case 'wheel':{
      box(d,0,1.333,-.137,.132,.99,.13,plum)
      box(d,0,1.535,-.048,.076,.094,.152,copper)
      if(job==='mill')disk(d,0,1.535,-.04,.54,0x947b6b)
      wheel(d,0,1.535,0,.544,job==='spin'?16:8,job==='wheel'?sea:c)
      if(job==='pulley'){
        for(const s of [-1,1])box(d,s*.56,1.531,.022,.023,1.37,.03,ivory)
      }else if(job==='mill')d.beam([0,1.541,.065],[.34,1.171,.326],.065,.061,cedar)
      else if(job==='wheel')for(let i=0;i<8;i++)box(d,.525*sin(TAU*i/8),1.535+.525*cos(TAU*i/8),0,.111,.146,.356,lagoon)
      else for(const s of [-1,1])spool(d,s*.537,top,.187,.104,.237,c)
      break
    }
    case 'forecast':case 'vanes':case 'chart':{
      for(const s of [-1,1])box(d,s*.519,2.236,-.298,.041,.047,.255,copper)
      box(d,0,2.253,-.185,1.662,.076,.052,cedar)
      box(d,0,1.181,-.185,1.57,.035,.039,copper)
      panel(d,0,1.729,-.187,1.512,1.109,ivory)
      for(let k=0;k<3;k++)d.sheet(21,1,(u,v)=>[(u-.5)*1.37,1.314+.21*k+.097*sin(u*9+k)+.022*v,-.17],k===1?sea:lagoon)
      if(job==='chart')wheel(d,.396,1.967,-.109,.197,8,plum)
      else if(job==='vanes')for(const s of [-1,1])wheel(d,s*.333,1.801,-.065,.27,6,c)
      else for(let i=-1;i<=1;i++)panel(d,.453*i,1.991,-.14,.341,.231,glazes[1+i])
      book(d,0,top,.1,.487,.089,tile)
      break
    }
    case 'herbarium':case 'glass':case 'potter':{
      for(let i=-1;i<=1;i++){
        const x=i*.482,h=i?.42:.61
        jar(d,x,top,0,.214,h,i?ivory:c)
        if(job!=='potter')spray(d,x,top+h-.06,0,i?.435:.714,job==='glass'?0x77e7df:gold)
      }
      if(job==='glass')for(let i=-1;i<=1;i++)b.lamp.egg([i*.489,i?1.693:2.101,0],[.071,.101,.071],0x98eac9,8,4)
      if(job==='herbarium')codices(d,-.548,top,.313,.46,5,id)
      break
    }
    case 'staves':for(const s of [-1,1])barrel(d,s*.391,top,0,.341,s>0?.769:.878);break
    case 'cut':{
      for(let j=-3;j<=3;j++){
        const a=j*.314
        d.stroke([[0,1.13,0],[.806*sin(a),1.19+.916*cos(a),0]],[.024,.146],
          (u,v)=>col(0xe9735a).lerp(col(ivory),v),7,3,.52)
      }
      box(d,0,1.001,-.044,.162,.33,.172,gold)
      break
    }
    case 'scale':{
      box(d,0,1.398,0,.061,1.12,.069,copper)
      box(d,0,1.887,0,1.287,.057,.06,gold)
      for(const s of [-1,1]){
        const x=s*.517
        for(const i of [-1,1])d.beam([x,1.887,0],[x+i*.217,1.279,0],.013,.013,plum)
        lathe(d,x,1.185,0,[[0,0],[.213,.071],[.229,.094],[0,.084]],gold,12)
        d.egg([x,1.397,0],[.143,.143,.143],s>0?ivory:lagoon,11,6)
      }
    }
  }
}

function trestle(d:Draw,t:Draw,tile:number){
  for(const s of [-1,1]){
    for(const q of [-1,1])d.beam([s*.93,.009,q*.319],[s*.831,.758,q*.274],.119,.119,cedar)
    box(d,s*.941,.077,0,.184,.079,.86,tile)
    box(t,s*.842,.594,0,.18,.074,.716,copper)
  }
  box(d,0,.215,0,2.117,.073,.493,stain)
  for(const x of [-.52,0,.486])barrel(t,x,.252,0,.203,x===0?.392:.307)
}

function tileWall(d:Draw,t:Draw,c:number){
  for(let j=0;j<6;j++)for(let i=0;i<9;i++){
    const x=(i-4)*.22,y=1.024+j*.221
    panel(d,x,y,-.339,.211,.212,(i+j)%2?lagoon:c)
    if((i+j)%4===1)disk(t,x,y,-.335,.042,gold)
  }
  box(d,0,2.295,-.353,2.163,.076,.139,sea)
  for(const s of [-1,1])box(t,s*.869,2.373,-.339,.078,.151,.088,copper)
}

/** The family tool and the object it produces share one working bay. */
export function workshop(b:Marks,id:number,tile:number,c:number){
  const d=b.mass,t=b.trim,job=trade[id]
  const wet=['bath','wash','pump','catch','potter','glass'].includes(job)
  const shop=['mill','oars','spin','wheel','press','oil','staves','pulley','cut'].includes(job)
  const cloth=['weave','patch','papers','indigo','scarves','kite','fan'].includes(job)
  if(shop)trestle(d,t,tile)
  else{
    box(d,0,.39,0,2.19,.771,.787,stain)
    if(cloth){
      for(const s of [-1,1])for(let j=0;j<2;j++){
        drawer(t,s*.511,.234+j*.294,.396,.98,.263,c)
      }
    }else{
      for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)drawer(t,i*.693,.243+j*.299,.392,.668,.264,tile)
    }
    box(t,0,.082,0,2.221,.072,.827,tile)
  }
  box(d,0,.773,0,2.34,.13,.94,copper)
  panel(t,0,.779,.472,2.308,.019,gold)
  if(shop){
    // The moving parts need daylight behind them. Keep the transom open.
    panel(d,0,1.158,-.404,2.198,.641,tile,.59)
    box(t,0,1.461,-.399,2.231,.062,.12,copper)
  }else{
    for(const s of [-1,1]){
      box(d,s*1.043,1.613,-.398,.106,1.589,.115,cedar)
      box(t,s*1.043,2.253,-.388,.119,.104,.15,gold)
    }
    d.sheet(20,1,(u,v)=>[(u-.5)*2.068,top+v*(1.462+(wet?0:.339)*sin(PI*u)),-.404],
      (u,v)=>tint(tile,.46+.37*v))
    if(wet)tileWall(d,t,tile)
    else{
      t.sheet(20,3,(u,v)=>[(u-.5)*2.24,2.191+.331*sin(PI*u)+v*.155,-.396+.06*sin(PI*v)],
        (u,v)=>v<.18?gold:v>.8?plum:copper)
      for(const s of [-1,1]){
        const x=s*.86
        box(t,x,2.242,-.304,.04,.375,.046,gold)
        for(let j=-1;j<2;j++)box(t,x+j*.032,2.016,-.292,.028,.128,.03,c)
        disk(t,x,2.117,-.251,.057,gold)
        if(cloth)panel(t,x,1.663,-.304,.143,.538,c)
      }
    }
  }
  display(b,id,job,c,tile)
  jar(t,.931,top,.036,.131,.326,id%2?ivory:c)
  if(id%2)spray(t,.931,1.143,.036,.392,0xd4e976)
  else spool(t,-.922,top,.072,.127,.276,glazes[id%6])
}
