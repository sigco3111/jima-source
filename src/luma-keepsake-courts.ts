import {
  type Stories,tint,box,lathe,plum,cedar,copper,gold,ivory,sea,lagoon,line,up,face,
  TAU,lance,turn,flower,smooth,sin,cos,PI,red,leaf,blue,mint,bead,disc,bowl,frame,cloud,star
} from './luma-keepsake-kit.ts'

export const courts:Stories={
  '가마 기록':['소성 견본 부치기','seed',
    '마지막 타일에 발자국이 있어. 따뜻한 신더백이 시험용 판 위에서 잠들어 우리에게 완벽한 유약을 남겼어.',(d,piece)=>{
    box(d,0,.059,0,.94,.118,.43,plum)
    box(d,0,.133,0,.81,.038,.33,gold)
    for(const i of [-1,0,1]){
      piece([i*.251,.139,i*.072],p=>{
        box(p,0,.176,0,.237,.362,.059,[red,lagoon,blue][i+1])
        box(p,0,.045,.037,.235,.028,.021,ivory)
        if(i===1){
          bead(p,0,.157,.035,.052,gold)
          for(let j=-1;j<=1;j++)bead(p,.057*j,.238-.024*j*j,.035,.028,gold)
        }else flower(p,0,.21,.043,.101,ivory,i+5)
        line(p,[[0,-.058,-.049],[0,.264,-.049]],.026,plum)
      },(m,u,h)=>{m.rotation.z=-.445*i*h;m.position.y=(i===0?.052:.034)*h})
    }
  }],
  '도기 집':['물동이 물레질하기','burble',
    '아가리에 엄지, 입술 밑에 손가락 관절. 그 자국이 내 손에도, 할머니 손에도 맞아.',(d,piece)=>{
    disc(d,0,0,0,.31,.089,sea)
    piece([0,.079,0],p=>{
      disc(p,0,0,0,.344,.061,copper)
      lathe(p,0,.06,0,[[.1,0],[.194,.065],[.227,.208],[.201,.282],[.104,.367],[.094,.454],
        [.135,.496],[.114,.502],[.075,.458],[.052,.351],[0,.282]],(u,v)=>tint(lagoon,.56+v),16)
      for(const y of [.218,.279,.539])p.ring([0,y,0],up,y>.5?.124:.219,.014,gold,16,4)
      for(let i=0;i<6;i++)turn(p,0,0,i*TAU/6,()=>flower(p,0,.322,.213,.075,ivory))
      p.ring([.177,.394,0],face,.103,.029,lagoon,12,6)
    },(m,u,h,q)=>{m.rotation.y=q*2;m.scale.set(1-.11*h,1+.32*h,1-.11*h)})
  }],
  'Coopers':['통 뚜껑 열기','hatch',
    '절임통 속의 어린 나무. 더 큰 화분이 필요할 때면 다음 통이 준비돼 있어.',(d,piece)=>{
    lathe(d,0,0,0,[[.256,0],[.306,.114],[.328,.233],[.304,.352],[.26,.443],[.224,.443],[.24,.29],[0,.245]],
      u=>tint(cedar,.85+.24*cos(TAU*5*u)),20)
    for(const y of [.073,.35])d.ring([0,y,0],up,.301,.026,sea,16,5)
    piece([0,.444,-.246],p=>{
      disc(p,0,0,.246,.286,.053,copper)
      p.ring([0,.073,.248],face,.063,.02,gold,12,4)
    },(m,u)=>{m.rotation.x=-1.46*smooth(0,.224,u)*(1-smooth(.816,1,u))})
    piece([0,.305,0],p=>{
      line(p,[[0,0,0],[-.033,.21,0],[0,.353,0]],.021,leaf)
      for(let i=0;i<3;i++)turn(p,0,0,i*2.3,()=>lance(p,[0,.207,0],[.26,.37,0],.122,[.025,.081,0],face,leaf,0xddf550))
    },(m,u)=>{m.scale.y=.198+.95*smooth(.205,.397,u)*(1-smooth(.592,.816,u))})
  }],
  '염색방':['쪽빛 천 담그기','splash',
    '천은 우유색으로 들어가. 나는 아직도 창가로 가져가 파란빛이 올라오는 걸 봐.',(d,piece)=>{
    bowl(d,0,0,0,.36,.27,cedar,blue)
    for(const s of [-1,1])line(d,[[s*.29,.13,0],[s*.29,.792,0]],.023,copper)
    piece([0,.736,0],p=>{
      line(p,[[-.34,0,0],[.34,0,0]],.034,plum)
      box(p,0,-.229,0,.377,.452,.022,ivory)
    },(m,u,h,q)=>{m.position.y=-.174*(1-cos(q*1.43))*.5*h})
    piece([0,.289,.016],p=>{
      box(p,0,.172,0,.38,.345,.009,blue)
      for(let i=0;i<3;i++)flower(p,(i-1)*.115,.092+i*.036,.009,.047,mint,4)
    },(m,u,h,q)=>{
      m.position.y=-.174*(1-cos(q*1.43))*.5*h
      m.scale.y=.013+.974*smooth(.193,.549,u)*(1-smooth(.773,1,u))
    })
  }],
  '진주 거래소':['이상한 진주 달기','chime',
    '속이 빈 건 호루라기였어. 값을 다 쳐 주고 거리 끝까지 그 소리를 들었지.',(d,piece)=>{
    disc(d,0,0,0,.209,.064,plum)
    disc(d,0,.046,0,.044,.551,copper)
    bead(d,0,.594,0,.074,red)
    const tilt=(h:number,q:number)=>.197+h*(-.442+.22*sin(q*3)*sin(q*.5))
    piece([0,.588,0],p=>{
      line(p,[[-.41,0,0],[.41,0,0]],.027,gold)
      line(p,[[0,0,0],[0,.179,0]],.016,sea)
      bead(p,0,.179,0,.029,lagoon)
    },(m,u,h,q)=>{m.rotation.z=tilt(h,q)})
    for(const s of [-1,1])piece([0,.588,0],p=>{
      for(const z of [-.127,.127])line(p,[[0,0,0],[0,-.291,z]],.009,plum)
      bowl(p,0,-.371,0,.155,.087,lagoon)
      if(s===1)bead(p,0,-.217,0,.105,ivory)
      else for(const x of [-.056,.056])bead(p,x,-.277,0,.061,gold)
    },(m,u,h,q)=>{const a=tilt(h,q);m.position.set(.371*s*cos(a),.371*s*sin(a),0)})
  }],
  '조수 목욕탕':['조수 웅덩이 휘젓기','burble',
    '제일 따뜻한 웅덩이는 아픈 손을 위한 거였어. 어느 겨울 개구리가 들어와서 그를 위한 웅덩이를 따로 만들었지.',(d,piece)=>{
    bowl(d,0,0,0,.431,.219,sea,lagoon)
    for(let i=0;i<11;i++)bead(d,.418*sin(i*TAU/11),.21,.418*cos(i*TAU/11),.072,i%2?0x87969b:0xb6aba1)
    piece([-.062,.161,0],p=>{
      p.egg([0,.043,0],[.153,.122,.117],leaf,10,6)
      for(const s of [-1,1]){
        bead(p,s*.072,.14,.047,.061,leaf)
        bead(p,s*.072,.153,.088,.035,ivory)
        bead(p,s*.072,.153,.115,.022,plum)
        bead(p,s*.147,.018,0,.045,leaf)
      }
      line(p,[[-.053,.067,.106],[0,.052,.115],[.053,.067,.106]],.009,plum)
    },(m,u,h,q)=>{m.position.y=h*(.022+.232*sin(2*q)**4);m.rotation.y=sin(q)})
    piece([0,.232,0],p=>p.ring([0,0,0],up,.312,.014,mint,20,4),
      (m,u,h,q)=>{m.scale.setScalar(.22+.78*cos(q*2)**2);m.visible=h>.2},true)
  }],
  '이슬 도서관':['눌러 둔 잎 꺼내기','flutter',
    '“아침 첫 방울.” 정원마다 잎 하나씩, 새 돛이 물을 받은 날짜를 적어 두었다.',(d,piece)=>{
    for(const s of [-1,1]){
      box(d,s*.222,.038,0,.448,.069,.599,sea)
      box(d,s*.209,.089,0,.4,.05,.55,ivory)
      for(let i=0;i<4;i++)box(d,s*.243,.116,.07*i-.098,.221,.004,.016,copper)
    }
    piece([0,.129,.178],p=>{
      line(p,[[0,0,0],[0,.54,0]],.018,sea)
      for(const s of [-1,1])for(const i of [0,1,2])
        lance(p,[0,.107+i*.111,0],[s*(.281-.047*i),.267+i*.142,0],.08,[s*.031,0,.05],face,lagoon,leaf)
      for(const s of [-1,1])bead(p,s*.208,.27,.046,.045,mint)
    },(m,u,h)=>{m.rotation.x=-1.41+1.237*h})
  }],
  '소금 시계':['소금 시계 돌리기','seed',
    '한 바퀴면 차 한 잔, 세 바퀴면 빵 하나. 습한 날엔 늦게 먹는다.',(d,piece)=>{
    frame(d,.597,.833)
    piece([0,.418,.041],p=>{
      for(const s of [-1,1]){
        disc(p,0,.272*s-.026,0,.214,.052,sea)
        for(let i=0;i<6;i++){
          const a=i*TAU/6
          line(p,[[0,0,0],[.183*cos(a),.244*s,.183*sin(a)]],.012,gold)
        }
      }
      for(let i=0;i<2;i++)lathe(p,0,0,0,i?[[.019,0],[.12,.186],[0,.191]]:[[.028,0],[.163,-.238],[0,-.24]],i?mint:ivory,12)
    },(m,u)=>{m.rotation.z=PI*smooth(0,.278,u)+PI*smooth(.716,1,u)})
    piece([0,.404,.044],p=>line(p,[[0,.127,0],[0,-.143,0]],.013,ivory),
      (m,u,h,q)=>{m.scale.y=h*(.83+.16*sin(q*8))+.003},true)
  }],
  '서쪽 물탱크':['손펌프 물 올리기','splash',
    '서쪽 정원이 첫 양동이를 받는다. 담이 아직 뜨거워 손댈 수 없을 때 그 정원이 우리에게 그늘을 주었다.',(d,piece)=>{
    bowl(d,.182,0,0,.214,.147,sea,lagoon)
    disc(d,-.207,0,0,.161,.092,plum)
    disc(d,-.207,.058,0,.092,.535,lagoon)
    disc(d,-.207,.496,0,.117,.069,gold)
    line(d,[[-.21,.41,0],[.12,.41,0],[.165,.367,0],[.165,.331,0]],.041,copper,8)
    piece([-.21,.609,0],p=>{
      line(p,[[-.253,0,0],[.157,0,0]],.026,cedar)
      line(p,[[-.343,0,0],[-.156,0,0]],.039,red)
    },(m,u,h,q)=>{m.rotation.z=.465*sin(q*3)})
    piece([.165,.332,0],p=>line(p,[[0,0,0],[0,-.217,0]],.026,mint,5),
      (m,u,h,q)=>{m.scale.set(.294+.706*h, .002+h, .294+.706*h);m.rotation.z=.093*sin(q*3)},true)
  }],
  '구름 읽기':['구름 모빌 돌리기','flutter',
    '“작은 구름이 큰 구름을 잡으면 집에 가자.” 언니가 청소에서 빠져나오려고 만든 규칙이야.',(d,piece)=>{
    disc(d,0,0,0,.23,.047,sea)
    line(d,[[0,.025,0],[0,.05,-.21],[0,.803,-.21],[0,.836,0]],.025,copper)
    piece([0,.729,0],p=>{
      line(p,[[-.314,0,0],[.314,0,0]],.019,plum)
      line(p,[[0,.094,0],[0,-.324,0]],.011,gold)
      for(const s of [-1,1]){
        line(p,[[s*.301,0,0],[s*.301,-.205,0]],.009,gold)
        cloud(p,s*.301,-.209,0,s===1?.207:.16,ivory)
      }
      star(p,0,-.342,0,.187,red)
    },(m,u,h,q)=>{m.rotation.y=q;m.rotation.z=.14*cos(q*3)*h})
  }]
}
