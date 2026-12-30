// Portrait lighting in linear space. The standing figure has a large
// diffused key, two barn-doored strips and a warm floor card. The facial
// paint stays in the original rest space as the actor turns.
export const dollyLight=`
if(uLamp>.001){
  float key=smoothstep(-.182,1.049,facing);
  float red=smoothstep(-.623,.542,facing);
  float leak=red-key;
  float shadow=1.-visibility;
  float rimL=dot(n,normalize(vec3(-.947,.345,-.338)));
  float rimR=dot(n,normalize(vec3(.956,.354,-.686)));
  float rimH=dot(n,normalize(vec3(.262,.958,-.327)));
  float rimV=1.-smoothstep(.016,.47,shadeCast);
  float film=glance*(.8+.2*glance);
  float watts=.854+.146*max(0.,n.y);
  float softLeft=pow(max(.0,rimL),4.41)*(.208+1.464*film);
  float softRight=pow(max(.0,rimR),4.61)*(.124+.862*film);
  float velvet=pow(max(.0,rimH),7.49)*(.034+.656*film);
  float area=.53+.47*smoothstep(-.52,.37,n.y);
  float albedo=skinLight*mix(.51,1.,smoothstep(.079,.53,base.r));
  float broadSpec=pow(sheen,18.);
  vec3 up=mix(vec3(.092,.046,.072),vec3(.107,.132,.183),n.y*.5+.5);
  vec3 window=vec3(1.02,.945,.834)*key*(1.-shadow*.792);
  vec3 scatter=vec3(.291,.133,.084)*leak*(1.-.692*shadow);
  scatter+=vec3(.171,.062,.037)*smoothstep(.37,1.,-n.y)*(1.-.91*shadow);
  vec3 fill=vec3(.097,.142,.204)*pow(max(0.,dot(normalize(vec3(.87,.227,.356)),n)),2.);
  vec3 exposure=(up+window+scatter+fill)*vec3(1.,1.06,1.109);
  // Broad cool light from the darker side of the studio. Keep its
  // gradient below the eye line so the facial paint stays readable.
  float card=max(0.,dot(n,normalize(vec3(-.92,.24,.275))));
  exposure+=vec3(.036,.067,.143)*card*card*(1.-.74*facePart);
  vec3 frame=base*exposure;
  frame+=vec3(.036,.033,.03)*broadSpec*albedo*visibility;
  frame+=vec3(.024,.021,.019)*pow(sheen,85.)*(.76+.96*moist)*albedo*visibility;
  frame+=vec3(.061,.047,.041)*pow(sheen,48.)*(.47*lid+.93*nose+1.05*bow)*visibility;
  vec3 strip=(vec3(1.,.498,.203)*softLeft+vec3(.439,.534,.768)*softRight+vec3(1.,.729,.604)*velvet)*watts;
  vec3 edgeLight=strip*rimV*area;
  frame+=edgeLight*(.78+.218*moist)*albedo;
  frame+=vec3(.056,.041,.033)*pow(glance,2.9)*albedo*area*(1.-alcove);
  frame*=1.-.13*min(1.,shade)-.088*back-.165*softJaw;
  frame*=1.-.364*cartilage*shadeCast;
  frame*=1.-vec3(.137,.241,.264)*max(.0,-n.y)*smoothstep(512.,642.,p.y);
  // Preserve the dark occlusion at the lip seam and nostril openings.
  float amount=(1.-mucosa)*(1.-vault)*(1.-.203*facePart);
  outgoingLight=mix(outgoingLight,frame,amount*uLamp);
  // Pass the same warm and cool strip locations to the textile.
  rim=mix(rim,softLeft*2.08+softRight*1.48+velvet,uLamp);
}
`

// Integrate the projected penumbra on the receiver plane. Using the
// same disk every frame avoids grain crawling across the face.
export const boxShadow=`
float castLight(float amount){
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && defined(SHADOWMAP_TYPE_PCF)
    if(amount>.001){
      vec3 p=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
      vec3 h=cross(dFdx(p),dFdy(p));
      vec2 slope=clamp(-h.xy*sign(h.z)/max(1.e-12,abs(h.z)),vec2(-1.45),vec2(1.45));
      DirectionalLightShadow light=directionalLightShadows[0];
      vec2 radius=light.shadowRadius/light.shadowMapSize;
      float count=0.,area=0.;
      p.z+=light.shadowBias;
      for(int i=0;i<28;i++){
        vec2 d=vogelDiskSample(i,28,.481);
        float r=dot(d,d);
        float w=1.-.721*r;
        vec2 delta=d*radius*mix(1.73,3.27,r);
        vec3 pt=p+vec3(delta,dot(slope,delta));
        area+=w;
        count+=w*texture(directionalShadowMap[0],pt);
      }
      vec3 q=abs(p*2.-1.);
      float e=max(max(q.x,q.y),q.z);
      return mix(count/area,1.,smoothstep(.83,.971,e));
    }
  #endif
  return islandShadow();
}
`
