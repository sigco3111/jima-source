// Northern cape only. The tide marks and the sand use the same waterline.
// Project the existing brush sheet down both vertical walls of the cape
// instead of reading a beach texel stretched from the sea to the crest.
export const northShale=`
  float cape=smoothstep(.04,.84,-vPage.x)*(1.-smoothstep(.53,.855,N.y));
  vec3 vx=dFdx(vModelPoint),vy=dFdy(vModelPoint);
  if(cape>0.){
    vec3 p=vModelPoint;
    vec2 axes=N.xz*N.xz;
    float side=axes.x/max(.001,axes.x+axes.y);
    vec2 stretch=vec2(.157,.192);
    vec4 strokes=mix(textureGrad(uGrain,p.xy*stretch,vx.xy*stretch,vy.xy*stretch),
                     textureGrad(uGrain,p.zy*stretch,vx.zy*stretch,vy.zy*stretch),side)-.502;
    vec2 cuts=vec2(dot(p.xz,vec2(.334,.23)),p.y*.89);
    vec4 cracks=textureGrad(uGrain,cuts,vec2(dot(vx.xz,vec2(.334,.23)),vx.y*.89),
      vec2(dot(vy.xz,vec2(.334,.23)),vy.y*.89))-.502;
    float grit=cracks.r+.52*cracks.g+.32*cracks.b;
    float rock=strokes.r+.36*strokes.g+.148*grit+.72*stroke;
    // Basalt fractures lean against the bedding. Make a chisel edge on
    // the lit side and let fine calcite streaks follow only some joints.
    float fault=dot(p.xz,vec2(2.28,2.73))+.31*p.y+.57*abs(sin(1.54*p.y+.84*p.z));
    float facet=sin(fault+.31*rock+.74*sin(1.63*p.z+.24*p.x));
    float point=facet+.29*rock+.12*grit;
    float pen=.014+min(.195,1.38*(length(vx)+length(vy)));
    float fracture=smoothstep(-.61,.41,sin(.93*p.z-.73*p.y+.51*p.x)+1.55*rock);
    float joint=(1.-smoothstep(.017,.036+pen,abs(point)))*(.12+.88*fracture)*(.049/(.035+pen));
    float seam=p.y+.158*p.z-.108*p.x+.31*sin(.74*p.x+.48*p.z)+.36*rock+.16*facet;
    float strata=sin(2.36*seam)+.42*sin(5.3*seam+.46*p.x)+.8*rock;
    float ledge=smoothstep(.46,.73,strata);
    float ink=1.-smoothstep(.032,.19,abs(strata+.58));
    float warm=smoothstep(.01,.72,rock+.13*strata+.32*N.y+.24*facet+.18*sin(.9*p.y+.42*p.z));
    vec3 slate=mix(vec3(.081,.131,.205),vec3(.356,.286,.23),warm);
    float plane=smoothstep(-.06,.04,point);
    slate*=.94+.13*ledge+.83*rock+.36*grit-.18*ink-.12*plane-.54*joint;
    slate+=vec3(.29,.215,.114)*smoothstep(-.12,.28,rock+.47*grit+.17*strata)
      *(1.-smoothstep(.018,.035+pen,abs(point+.088)))*(.014/pen);
    // Light catches a broken vein on the shelf above a deep crease.
    slate+=vec3(.139,.121,.078)*smoothstep(.12,.26,grit+strokes.g)
      *(1.-smoothstep(.06,.21,abs(strata+.29)));
    float spray=smoothstep(.32,1.12,p.y);
    float moss=spray*smoothstep(.43,.776,N.y+.2*ledge+.93*rock+.5*grit-.21*plane+.16*facet);
    slate=mix(slate,mix(vec3(.072,.179,.084),vec3(.366,.509,.094),
      smoothstep(.14,.68,N.y+.91*grit+.28*rock)),moss);
    float salt=p.y+.12*rock+.081*grit;
    slate*=mix(vec3(.42,.62,.72),vec3(1.),smoothstep(.15,.55,salt));
    slate+=vec3(.16,.156,.114)*(1.-smoothstep(.018,.085,abs(salt-.316)))
      *smoothstep(-.15,.13,rock+.41*grit);
    diffuseColor.rgb=mix(diffuseColor.rgb,max(vec3(.012),slate),cape);
    clay=mix(clay,1.+.66*brush,cape);
  }
`
