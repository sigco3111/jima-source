// Pigment, limbal ring, inner spokes, reflected shoreline and corneal
// shine each have their own depth. Fade the fine lines before they alias.
export const illustrate=`
vec3 irisLayers(vec2 q,float side,float aa) {
  float opal=opalEye();
  float radius=length(q), lower=smoothstep(-.24,.91,-q.y);
  float radialInk=1.-smoothstep(.11,.24,aa);
  vec3 heart=mix(vec3(.022,.009,.009),vec3(.019,.023,.061),opal);
  vec3 gem=max(uIris,vec3(.009));
  vec3 hue=gem/max(.045,max(gem.r,max(gem.g,gem.b)));
  vec3 light=mix(hue,vec3(.964,.977,.875),.26+.11*opal);
  vec3 shade=mix(heart,gem,.073);
  vec3 glass=mix(shade,gem*(1.11-.176*opal),smoothstep(-.67,.39,-q.y));
  glass=mix(glass,light,(.291+.195*opal)*lower);
  // Semicircles sweep upwards from a brighter floor. The pupil casts
  // a short shadow into the upper half and leaves a pale rim below.
  float phase=atan(q.y,q.x+.0001);
  float rods=sin(phase*23.+2.1*sin(phase*7.))*.59+sin(phase*51.+radius*5.)*.41;
  float spoke=smoothstep(.34,.59,radius)*(1.-smoothstep(.81,.94,radius));
  glass+=light*spoke*radialInk*(.037+.072*rods)*(.48+.52*lower);
  float inside=abs(length((q-vec2(-.017,.071))*vec2(1.,.9))-.498);
  glass+=light*paintIn(inside-.034,aa)*.219*(.274+.726*lower);
  vec2 pupil=q-vec2(.016*side,.083);
  float pupilShape=length(pupil*vec2(1.,.907));
  glass=mix(glass,heart*.672+gem*.037,paintIn(pupilShape-.363,aa));
  float ring=smoothstep(.843-.59*aa,.986+.55*aa,radius);
  glass=mix(glass,mix(heart,gem,.094+.28*lower),ring);
  // Broad, muted reflection deep in the lower half. Its parallax is
  // smaller than the reflection of the key light on the outer dome.
  float yaw=faceView.x;
  vec2 shore=q-vec2(.086-.077*yaw,-.706+.156*uEyes.y);
  float pool=radial(shore,vec2(.513,.451),.098+aa);
  float roundness=1.-smoothstep(.71,.96,radius);
  vec3 enamel=mix(light,vec3(.984,.951,.774),.254+.197*opal);
  glass=mix(glass,enamel,pool*roundness*(.135+.526*opal));
  float thread=paintIn(abs(radius-.75)-.027,aa)*smoothstep(.26,.82,-q.y);
  glass+=thread*light*(.24-.15*opal);
  vec2 sparkle=q-vec2(-.457*side,-.397);
  glass=mix(glass,vec3(1.,.882,.627),radial(sparkle,vec2(.071,.119),aa)*.72);
  glass+=light*.36*radial(q-vec2(.554*side,-.181),vec2(.062,.094),aa);
  // The highlight travels with the key light and the eye's curvature.
  vec2 lightPos=vec2(.186*faceLight.x+.248*yaw-.15*uEyes.x,.404+.094*faceLight.y-.104*uEyes.y);
  vec2 glint=q-lightPos;
  float pin=radial(glint,vec2(.132,.141),aa);
  pin=max(pin,.761*radial(glint+vec2(.157,.149),vec2(.041,.053),aa));
  glass+=vec3(.111,.135,.181)*exp(-10.7*dot(glint,glint));
  vec2 sweep=glint+vec2(.478,-.005);
  float crest=radial(sweep,vec2(.122,.071),aa)*.187;
  glass+=crest*vec3(.801,.871,1.);
  return mix(glass,vec3(1.42,1.45,1.51),pin*(1.-.82*smoothstep(.143,.317,aa)));
}

vec3 drawOpal(vec3 skin,float aa,float lipAA) {
  float opal=opalEye(), umber=1.-opal;
  float x=abs(pFace.x),y=pFace.y,side=sign(pFace.x),yaw=faceView.x;
  vec2 p=pFace.xy,pt=vec2(x,y);
  float blink=uEyes.z, smile=uEyes.w;
  float surprise=uMood.x, worry=uMood.y;
  vec3 crease=mix(uCrease,vec3(.362,.105,.086),.276);
  vec3 line=mix(vec3(.028,.009,.017),uBrow,.31);
  vec3 blush=vec3(.736,.146,.104);
  float cloth=smoothstep(30.,83.,pFace.z);
  // A broad reflected key on the side facing the viewer and a warmer,
  // deeper falloff on the far cheek. Let the moving light cross it.
  vec3 turn=normalize((pFace-vec3(0.,155.,12.))*vec3(1.,.69,1.));
  vec3 key=normalize(vec3(.23+.33*faceLight.x+.61*yaw,.29+.37*faceLight.y,.53+.38*faceLight.z));
  float day=smoothstep(.073,.865,dot(turn,key));
  float eyeShade=smoothstep(117.,214.,y)*smoothstep(72.,112.,pFace.z);
  float sideShade=(1.-day)*(.193+.506*umber)*cloth;
  skin*=mix(vec3(1.),vec3(.422,.273,.281),sideShade);
  skin*=mix(vec3(1.),vec3(.834,.684,.621),eyeShade*(.24+.51*umber));
  skin+=day*vec3(.027,.021,.031)*(.526+.47*umber)*cloth;
  float warm=radial(pt-vec2(57.,114.),vec2(27.,17.),17.86+aa);
  skin=mix(skin,blush,(.071+.098*smile)*warm*cloth);
  float stroke=abs(fract((x+.147*y)/3.61)-.5)*3.61;
  float dashes=paintIn(stroke-.301,aa)*radial(pt-vec2(57.,114.),vec2(22.,9.),6.);
  skin=mix(skin,crease,dashes*.146*opal*(1.-smoothstep(.36,1.36,aa)));
  // The soft blue plane between brow and lid meets the warm lower lash.
  if(x>4. && x<97. && y>107. && y<237.){
    vec2 a=socket(side,yaw);
    float u=(x-a.x)/a.y;
    vec2 lids=eyeBounds(u,side);
    float top=lids.x, bottom=lids.y;
    float arch=(x-48.)/34.;
    float bend=max(arch,0.);
    float baseline=195.6+1.2*opal+1.2*side+1.42*uEyes.y;
    baseline+=smile*(2.1-4.1*arch)+surprise*(10.4-3.8*arch-2.2*arch*arch)
      +worry*(6.14-13.63*arch-1.9*arch*arch+.85*side)-1.52*blink;
    float brow=baseline+(3.14-3.35*opal)*arch-(6.53-2.21*opal)*arch*arch-4.53*bend*bend+.82*side;
    float sweep=smoothstep(-1.05,-.73,arch)*(1.-smoothstep(.18,1.09,arch));
    float narrow=(2.37-.631*opal)*(1.-.12*arch);
    float weight=paintIn(abs(y-brow)-narrow*sweep,aa)*smoothstep(.03,.33,sweep);
    skin=mix(skin,crease,.082*radial(vec2(arch*37.,y-brow+2.),vec2(29.,3.5),4.8));
    skin=mix(skin,mix(line,uBrow,.34),weight*.961);
    float span=(1.-smoothstep(.74,1.11,abs(u)));
    float gap=6.4+2.3*max(0.,1.-u*u)+1.14*u;
    float rise=y-top;
    float roll=paintIn(abs(rise-gap)-.73,aa+.23)*span;
    float line2=paintIn(abs(rise-gap-1.16)-.93,aa)*span;
    float fold=exp(-.018*(rise-7.)*(rise-7.));
    skin=mix(skin,crease,span*(.159*fold+.38*roll)*(1.-blink*.58));
    skin+=vec3(.078,.047,.033)*line2*(1.-.79*blink);
    float below=bottom-y, bag=exp(-.073*(below-3.7)*(below-3.7));
    skin=mix(skin,crease,span*(.253*bag+.07*exp(-.041*below*below)));
    skin+=vec3(.113,.072,.059)*span*exp(-.123*(below-6.5)*(below-6.5));
    float edge=(abs(u)-1.)*a.y;
    float contact=paintIn(max(max(y-top,bottom-y),edge),aa)*(1.-smoothstep(.79,.98,blink));
    // White of the eye is cooler and less bright in the upper socket.
    float inset=1.-smoothstep(.66,1.045,abs(u));
    float shadow=smoothstep(-11.5,-.81,rise);
    vec3 ivory=mix(vec3(.662,.438,.342),vec3(.809,.786,.734),inset);
    ivory*=mix(vec3(1.),vec3(.509,.503,.623),shadow*.813);
    // A resting glance tends gently towards the lens. A deliberate
    // look, blink or profile turn hands control back to the actor.
    float attention=(1.-smoothstep(.22,.69,length(uEyes.xy)))
      *(1.-smoothstep(.57,.96,abs(yaw)))*(1.-blink);
    float edgeGlance=smoothstep(.651,.976,side*yaw);
    float look=mix(-3.81+6.61*edgeGlance,4.29,attention)*yaw;
    vec2 offset=vec2(p.x-side*(a.x-1.62)-10.27*uEyes.x-look,
                     y-154.09-.49*opal-6.5*uEyes.y-2.91*side*uEyes.x-1.12*surprise-3.99*faceView.y*attention);
    float farEye=smoothstep(.29,.873,-side*yaw);
    float horizontal=(15.79+1.98*opal-.92*surprise)*(1.+.049*farEye-.093*abs(uEyes.x));
    float vertical=18.42+1.58*opal-.79*surprise;
    vec2 shape=offset/vec2(horizontal,vertical);
    float footprint=aa/horizontal;
    float inside=paintIn(length(shape)-1.,footprint);
    vec3 gem=irisLayers(shape,side,footprint);
    gem*=mix(vec3(1.),vec3(.711,.659,.751),shadow);
    skin=mix(skin,mix(ivory,gem,inside),contact);
    // Ink follows the arc beneath the upper lashes. It never floats
    // outside the aperture when a lid moves in front of the pupil.
    float rim=paintIn(edge-.03,aa);
    float pressure=(1.54+.37*opal)*(.43+.69*smoothstep(-1.,.89,u));
    float dark=paintIn(abs(rise-1.17)-pressure,aa)*rim;
    float waterline=paintIn(abs(below-.513)-.721,aa)*rim;
    skin=mix(skin,mix(crease,line,.28),waterline*.86);
    skin+=vec3(.229,.166,.108)*rim*paintIn(abs(below-1.75)-.434,aa)*span*(1.-blink);
    skin=mix(skin,line,dark);
    float lacrimal=radial(vec2((u+1.)*a.y,rise),vec2(1.6,1.09),aa);
    skin=mix(skin,blush,lacrimal*.468);
  }
  if(y<132.){
    if(x<31. && y>79.){
      vec2 nose=p-vec2(0.,104.+5.*umber);
      float warm=radial(nose,vec2(11.,8.),7.+aa);
      skin=mix(skin,blush,warm*.089);
      skin=nosePlane(skin,aa,crease,line,104.+5.*umber,.776+.29*umber);
      float lip=shortLine(nose,vec2(0.,-5.31),vec2(1.18*yaw,-8.73),.81,aa);
      skin=mix(skin,line,.69*lip*opal*(1.-smoothstep(.29,.84,abs(yaw))));
    }
    // A restrained cupid's bow and a warmer lower lip. The visible
    // extent of the teeth grows from the centre when the jaw opens.
    float speak=uMouth.x, roundness=uMouth.y;
    float width=10.63+14.87*umber+10.3*smile+2.41*surprise
      -speak*(1.66+roundness*3.13)-worry*1.16;
    float profile=smoothstep(.671,.982,abs(yaw));
    float inkAA=mix(aa,lipAA,profile);
    float v=(p.x-profile*32.75*sign(yaw))/width;
    float t=abs(v), fullness=apertureArc(v,.671);
    float tilt=(.631+.787*umber)*v-.318*v*smile;
    float seam=71.+5.*umber+tilt+(6.7*smile-5.74*worry-.671+3.14*umber)*(v*v-.08)
      +(.41*umber+.093)*sin(3.43*v+.118)*fullness;
    float top=seam+(5.13+1.24*roundness)*speak*fullness;
    float part=opal*(1.-speak)*(1.-worry)*(1.-smile)*fullness;
    float bottom=seam-(10.4+4.33*roundness)*speak*fullness-.941*part;
    float extent=(t-1.)*width;
    float crown=top+(2.49+1.72*umber)*fullness
      +.91*exp(-43.*(t-.331)*(t-.331))-.58*exp(-87.*t*t);
    float base=bottom-(3.38+2.24*umber)*fullness;
    vec3 rouge=vec3(.552,.085,.074)*(.64+.39*skin.r);
    float lips=paintIn(max(max(y-crown,base-y),extent),inkAA+1.734);
    float high=smoothstep(-1.8,2.,y-top);
    skin=mix(skin,rouge,lips*(.449+.055*umber+.161*high));
    float lower=paintIn(abs(y-base-1.92)-.716,inkAA);
    float sheen=lower*radial(vec2(v*width+1.,y-base-1.91),vec2(5.52,1.63),inkAA+.48);
    skin+=vec3(.242,.161,.117)*sheen;
    float dip=radial(vec2(v*width,y-base+2.7),vec2(8.6,1.86),inkAA+1.72);
    skin=mix(skin,crease,.238*dip);
    float cavity=max(max(y-top,bottom-y),extent);
    float pressure=max(.734+.35*speak,.743*inkAA);
    float cover=paintIn(cavity-pressure*(1.-.32*smoothstep(.18,.89,t)),inkAA);
    float shadeLine=.867+umber*.133-.229*smoothstep(.62,.87,t)-.174*part;
    skin=mix(skin,mix(rouge,line,.841),cover*shadeLine);
    float teeth=paintIn(top-y-(4.46+2.48*smile)*speak,inkAA)
      *(1.-smoothstep(.78,.998,t));
    float pink=paintIn(y-bottom-4.77+5.33*v*v,inkAA+1.17);
    vec3 interior=mix(vec3(.079,.015,.031),vec3(.578,.112,.126),pink);
    interior=mix(interior,vec3(.96,.851,.756),teeth);
    skin=mix(skin,interior,paintIn(cavity+.41,inkAA)*smoothstep(.101,.356,speak));
    float dimple=radial(vec2(extent,y-seam),vec2(2.,1.27),inkAA);
    skin=mix(skin,line,dimple*(.314+.43*smile));
  }
  return skin;
}
`
