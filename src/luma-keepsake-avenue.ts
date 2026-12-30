import {
  type Stories,V,tint,box,lathe,plum,cedar,copper,gold,ivory,sea,lagoon,line,up,face,arc,
  TAU,lance,turn,flower,smooth,sin,cos,PI,red,leaf,mint,rose,bead,disc,bowl
} from './luma-keepsake-kit.ts'

export const avenue:Stories={
  '우체집':['날개 편지 들어 올리기','flutter',
    '“발 젖은 사람에게.” 거리 세 바퀴를 돌아야 맞는 물탱크지기를 찾았다.',(d,piece)=>{
    box(d,0,.045,0,.74,.09,.44,plum)
    box(d,0,.22,0,.68,.32,.38,red)
    for(const s of [-1,1])box(d,s*.299,.21,.19,.029,.32,.03,gold)
    box(d,0,.382,0,.74,.048,.44,copper)
    box(d,0,.404,0,.53,.012,.08,plum)
    flower(d,0,.221,.197,.099,ivory)
    piece([0,.26,0],p=>{
      box(p,0,0,0,.42,.25,.032,ivory)
      line(p,[[-.21,.12,.021],[0,-.015,.021],[.21,.12,.021]],.011,copper)
      bead(p,0,0,.022,.035,red)
      for(const s of [-1,1])for(let i=0;i<3;i++)
        lance(p,[s*.15,-.07,0],[s*(.36+.056*i),.02+i*.079,0],.053,[s*.04,0,0],face,lagoon,mint)
    },(m,u,h,q)=>{m.position.y=.42*h;m.rotation.z=.19*sin(q*3)*h;m.scale.x=.51+.49*smooth(.47,.84,h)})
  }],
  '차 계단':['꽃차 우려내기','burble',
    '잔마다 마른 꽃이 숨어 있다. 손님이 앉기 전에 꽃이 피면 손님을 기다리게 한 것이다.',(d,piece)=>{
    disc(d,0,0,0,.408,.048,copper)
    bowl(d,0,.047,0,.33,.23,sea,0x86402a)
    d.ring([.32,.18,0],face,.104,.026,gold,14,5)
    for(let i=0;i<10;i++)turn(d,0,0,i*TAU/10,()=>flower(d,0,.193,.296,.048,ivory,5))
    piece([0,.245,0],p=>{
      for(let i=0;i<10;i++)turn(p,0,0,TAU*i/10,()=>{
        lance(p,[0,0,0],[0,.13,.246],.088,[0,-.045,0],up,red,rose)
        lance(p,[0,0,0],[0,.204,.118],.055,[0,.031,0],up,gold,ivory)
      })
      bead(p,0,.125,0,.068,gold)
    },(m,u,h,q)=>{m.scale.set(.12+.88*h,.38+.62*h,.12+.88*h);m.rotation.y=.5*q})
  }],
  '도토리 방앗간':['도토리 방앗간 돌리기','seed',
    '제일 작은 도토리는 나무로 만든 거야. 빻기 전에 골라내는 법을 배우라고 할아버지가 호퍼에 넣어 두셨어.',(d,piece)=>{
    disc(d,0,0,0,.362,.148,plum)
    disc(d,0,.113,0,.39,.05,copper)
    for(let i=0;i<3;i++){
      const x=.267+i*.104
      bead(d,x,.081,-.31,.08,i===1?cedar:gold)
      disc(d,x,.113,-.31,.084,.049,plum)
      line(d,[[x,.162,-.31],[x+.02,.217,-.31]],.017,leaf)
    }
    piece([0,.166,0],p=>{
      disc(p,0,0,0,.347,.125,0xa7b9bd)
      for(let i=0;i<9;i++)turn(p,0,0,i*TAU/9,()=>box(p,0,.123,.26,.031,.014,.14,sea))
      disc(p,0,.115,0,.142,.075,plum)
      bowl(p,0,.19,0,.191,.152,copper)
      for(let i=0;i<4;i++)bead(p,.092*sin(i*1.57),.323,.092*cos(i*1.57),.067,i%2?gold:cedar)
      disc(p,.262,.119,0,.036,.248,red)
      bead(p,.262,.377,0,.06,gold)
    },(m,u,h,q)=>{m.rotation.y=q*2})
  }],
  'Oarwright':['작은 배 젓기','splash',
    '붉은 날 하나, 흰 날 하나. 항구 벽에서 보면 어머니가 어느 쪽으로 젓는지 늘 알 수 있었어.',(d,piece)=>{
    lathe(d,0,0,0,[[0,0],[.38,0],[.54,.22],[.49,.236],[.32,.07],[0,.06]],cedar,16,.32)
    for(const x of [-.203,0,.203])box(d,x,.185,0,.083,.039,.268,gold)
    for(const s of [-1,1]){
      bead(d,0,.232,.163*s,.043,sea)
      piece([0,.232,.163*s],p=>{
        line(p,[[0,.048,-s*.138],[0,-.08,s*.265]],.017,plum)
        p.egg([0,-.075,s*.238],[.077,.024,.088],s===1?red:ivory,8,5)
      },(m,u,h,q)=>{m.rotation.y=s*(.33+.72*sin(q*3));m.rotation.x=s*.21*cos(q*3)*h})
    }
  }],
  '폭풍 사무소':['경고 깃발 올리기','flutter',
    '금빛 위의 붉은색은 ’정원 돛 내리기’라는 뜻이었어. 손에 줄이 따뜻한 채로 비와 경주했지.',(d,piece)=>{
    disc(d,0,0,0,.324,.065,plum)
    disc(d,0,.057,0,.247,.125,lagoon)
    disc(d,0,.121,0,.262,.03,gold)
    disc(d,-.163,.15,0,.024,.733,copper)
    bead(d,-.163,.89,0,.052,gold)
    for(let i=0;i<2;i++)piece([-.159,.233+i*.086,0],p=>{
      p.sheet(7,2,(u,v)=>[.51*u,.197*(v-.5)*(1-u*.99),.069*sin(u*TAU)],i?red:gold)
      line(p,[[0,-.094,0],[0,.094,0]],.034,ivory)
    },(m,u,h,q)=>{
      m.position.y=(.277+.169*i)*h
      m.scale.set(.41+.59*h,.35+.65*h,1)
      m.rotation.y=.34*sin(q*4+i)*h
    })
  }],
  'Braiders':['갈대 실패 건너기','seed',
    '소금 갈대 두 개, 그 이상은 안 돼. 우리 첫 래치백이 건너는 법을 가르쳐 줬어. 그 늙은 실패 한 쌍은 아직도 간직하고 있어.',(d,piece)=>{
    disc(d,0,0,0,.372,.077,sea)
    d.ring([0,.081,0],up,.285,.026,gold,16,5)
    disc(d,0,.077,0,.032,.591,plum)
    bead(d,0,.667,0,.059,gold)
    piece([0,.081,0],p=>{
      for(const s of [-1,1]){
        const c=s===1?gold:mint
        disc(p,s*.277,0,0,.088,.26,copper)
        disc(p,s*.277,.025,0,.104,.201,s===1?red:lagoon)
        for(let i=0;i<4;i++)p.ring([s*.277,.055+.043*i,0],up,.102,.012,c,10,4)
        line(p,arc(24,t=>V(s*.273*(1-t)*cos(t*6),.232+t*.343,s*.111*(1-t)*sin(t*6))),.019,c,5)
      }
    },(m,u,h,q)=>{m.rotation.y=2*q})
  }],
  '조개 단추공':['가리비 열기','hatch',
    '조개 테두리로 단추를 잘라 냈어. 아이들은 가운데를 모아 덧창마다 작은 달을 넣었지.',(d,piece)=>{
    bowl(d,0,0,0,.36,.138,rose)
    bead(d,0,.157,0,.126,ivory)
    bead(d,-.038,.214,.092,.035,mint)
    piece([0,.138,-.342],p=>{
      p.sheet(24,7,(u,v)=>{
        const a=(u-.5)*PI*.85,r=(.05+.66*v)*(1-.41*(u-.5)**2)
        return [sin(a)*r*.745,.22*sin(PI*v)*cos(a)+.034*cos(12*PI*u)*v,cos(a)*r]
      },(u,v)=>tint(v===1?ivory:rose,.74+.25*cos(12*PI*u)+.24*v))
      for(let i=0;i<7;i++){
        const a=(i-3)*.435
        line(p,arc(7,v=>V(.476*v*sin(a),.221*sin(PI*v)*cos(a)+.034*v,.653*v*cos(a))),.012,gold)
      }
    },(m,u,h)=>{m.rotation.x=-1.39*h})
  }],
  '관측 다락':['수평선 훑기','wake',
    '동쪽 끝의 작은 홈이 소금 해안과 맞아. 안개 속에서도 어디부터 볼지 알았지.',(d,piece)=>{
    for(const x of [-.26,.26])line(d,[[x,.019,.175],[0,.394,0],[x,.019,-.175]],.033,cedar,6)
    disc(d,0,.326,0,.106,.08,sea)
    piece([0,.443,0],p=>{
      line(p,[[-.424,0,0],[.098,0,0]],.073,sea,10)
      line(p,[[-.12,0,0],[.36,0,0]],.114,copper,12)
      for(const x of [-.409,-.115,.322])line(p,[[x,0,0],[x+.052,0,0]],x<-.4?.096:.144,gold,12)
      p.egg([.375,0,0],[.046,.119,.119],lagoon,8,6)
      bead(p,.41,.048,0,.033,mint)
    },(m,u,h,q)=>{m.rotation.y=-.37-1.7*h+.56*sin(q)*h;m.rotation.z=.19+.32*h})
  }]
}
