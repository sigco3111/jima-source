import {Vector4} from 'three'

// The first three components are the actual world-space centre of the pearl.
// The last is the response of the helm, from a glance to taking the reins.
export const pearlPulse={value:new Vector4(0,0,0,-1)}

// Shared by the house, face, limbs and cut shell. One family of growth lines
// runs along barkUV.x. Only the light changes as a leg turns or a board flexes.
export const woodPigment=`
  // Grain parts round the sockets of shed shoots. A taper with a flat
  // outer derivative keeps the colour, slope and mip footprint joined.
  vec2 shootPage=barkUV*vec2(3.16,4.48)+vec2(.76,.13);
  shootPage+=vec2(dot(vModelPoint,vec3(.367,.296,-.492)),dot(vModelPoint,vec3(.089,-.101,.22)));
  vec3 shoots=fract(floor(shootPage).xyx*vec3(.1031,.103,.0973));
  shoots+=dot(shoots,shoots.yzx+33.33);
  shoots=fract((shoots.xxy+shoots.yzz)*shoots.zyx);
  vec2 budP=(fract(shootPage)-.5+.291*(shoots.xy-.5))*vec2(3.12+.63*shoots.x,4.13+1.61*shoots.y);
  budP.y+=budP.x*((shoots.y-.5)*.53+.32*budP.x);
  float scarR=length(vec2(budP.x,budP.y*(1.+1.13*abs(budP.x))));
  float scar=smoothstep(.594,.86,shoots.z)*(1.-smoothstep(.24,.91,scarR))*(1.-heart);
  barkUV.y-=.028*budP.y*scar;
  vec2 fibreX=dFdx(barkUV),fibreY=dFdy(barkUV);
  vec2 footprint=sqrt(fibreX*fibreX+fibreY*fibreY);
  float ring=textureGrad(uGrain,barkUV,fibreX,fibreY).g-.393;
  vec3 warp=textureGrad(uRelief,barkUV,fibreX,fibreY).rgb-.5;
  float fineFade=1.-smoothstep(8.,22.,length(vViewPosition));
  float pigment=mix(.89,.175,heart),exposure=.75;
  #ifdef FACE
    exposure=.42;
    pigment*=.578;
  #endif
  float relief=pigment*fineFade*exposure;

  // Increasing V on the surface, even across mirrored UVs. Derive the
  // direction in view space to keep submillimetre differences accurate.
  // A collapsed pole contributes zero instead of an arbitrary tangent.
  vec3 fibreView=fibreX.y*dFdy(vViewPosition)-fibreY.y*dFdx(vViewPosition);
  vec3 fibreAcross=cross(N,(vec4(fibreView,0.)*viewMatrix).xyz);
  fibreAcross*=inversesqrt(max(1.e-28,dot(fibreAcross,fibreAcross)));
  vec3 fibreAlong=cross(fibreAcross,N);

  // Probe the packed linear relief on both sides of a ridge. The taps use
  // the original gradients. Never take screen derivatives of a bump or a
  // hashed cell, which can reveal 2x2 raster quads under a moving highlight.
  vec2 tap=vec2(0.,.00195);
  float ridge=textureGrad(uRelief,barkUV+tap,fibreX,fibreY).r
             -textureGrad(uRelief,barkUV-tap,fibreX,fibreY).r;

  // A darker lenticel and the lighter lip where a curl of bark has lifted.
  // Vary the taper, lean and pigment per stroke. The ends disappear before
  // the cell border. Filter against the continuous drawing, ahead of fract.
  vec2 cutPage=vec2(6.93*barkUV.x,24.3*barkUV.y+
    .51*sin(9.*barkUV.x+3.*barkUV.y)+.18*sin(21.*barkUV.x-7.*barkUV.y));
  vec2 cutX=dFdx(cutPage),cutY=dFdy(cutPage);
  vec2 pen=sqrt(cutX*cutX+cutY*cutY);
  cutPage.x+=floor(cutPage.y)*.413;
  vec3 seed=fract(floor(cutPage).xyx*vec3(.1031,.103,.0973));
  seed+=dot(seed,seed.yzx+33.33);
  seed=fract((seed.xxy+seed.yzz)*seed.zyx);
  vec2 strokeUV=fract(cutPage)-.5;
  float along=strokeUV.x+(.5-seed.x)*.12;
  float tip=1.-smoothstep(.04,.195+.24*seed.x,abs(along));
  float lip=strokeUV.y+(.5-seed.y)*.39+along*(seed.z-.5)*.42+.55*along*along;
  float softNib=.017+.66*pen.y+.21*pen.x;
  float width=tip*(.025+.054*seed.z);
  float pressure=tip*smoothstep(.19,.57,seed.z)*(1.-smoothstep(.12,.41,max(pen.x,pen.y)));
  pressure*=1.-smoothstep(.366,.496,abs(strokeUV.y));
  float incision=pressure*(1.-smoothstep(width-softNib,width+softNib,abs(lip)));
  float splinter=pressure*(1.-smoothstep(.69*width-softNib,.69*width+softNib,abs(lip-.126*tip)));
  float fibreFilter=1.-smoothstep(.004,.024,footprint.y+.08*footprint.x);
  float phase=139.*barkUV.y+sin(8.*barkUV.x)+2.6*sin(34.*barkUV.y);
  float vein=sin(phase+4.*ring)*fibreFilter;
  float growth=scar*fineFade*(1.-smoothstep(.005,.029,max(footprint.x,footprint.y)));
  float budEdge=.027+9.*footprint.y;
  float scarLine=scarR+.06*budP.x+.38*budP.x*budP.y+.014*vein;
  float hollow=growth*(1.-smoothstep(.113-budEdge,.192+budEdge,scarLine));
  float halo=growth*(1.-smoothstep(.013,.053+budEdge,abs(scarLine-.267)));
  splinter+=halo*clamp(.378+1.73*budP.y,.0,.94);
  incision+=.96*hollow+.421*growth*(1.-smoothstep(.004,.023+budEdge,abs(scarLine-.354)));
  float fibreLight=clamp(.61+.72*warp.r-.97*warp.b+.85*ring,.09,1.);
  float curl=clamp(ridge*1.43+.11*vein+.47*(splinter-incision),-.72,.72);
  N=normalize(N-relief*fibreAcross*curl*.203);
  float density=2.37*ring+.05*vein+.597*warp.g+.132*warp.r+.116*ridge;
  density+=fineFade*(.417*splinter-.559*incision);
  clay=(1.+brush*mix(.42,1.,pigment))*clamp(1.+density*pigment,.343,1.68);
`

export const woodGlint=`
  // Satin light spreads across the fibres and breaks along the hard ridges.
  // Shadowed wood keeps a little cool reflected sky along its curved lip.
  vec3 halfVector=uSun+normalize(cameraPosition-wpos);
  halfVector*=inversesqrt(max(.0001,dot(halfVector,halfVector)));
  float tangentDot=dot(fibreAlong,halfVector);
  float satin=dot(N,halfVector)-.586*tangentDot*tangentDot;
  float gloss=smoothstep(.74,.97,satin-.11*warp.b+.068*warp.r);
  float rakeLight=smoothstep(.67,.933,satin+.061*curl-.117*warp.b);
  float polished=sh*smoothstep(-.026,.217,nl)*relief;
  vec3 golden=vec3(1.,.792,.475);
  outgoingLight+=golden*polished*(.092*gloss+.224*rakeLight*fibreLight);
  outgoingLight+=vec3(.077,.097,.12)*relief*rim*rim*fibreLight*(.38+.62*max(0.,N.y));
  outgoingLight+=golden*relief*splinter*(.121+.211*light)*fibreLight;
  outgoingLight*=1.-vec3(.21,.51,.48)*hollow*pigment;
  outgoingLight*=1.+.118*relief*warp.g;
`

export const woodPearl=`
#if defined(WOOD) && defined(USE_EMISSIVEMAP)
  // Only the five lined panels carry the lamp projection. Keep the
  // pedestal's painted contact shadow, then skim the surrounding timber.
  vec3 fromPearl=uPearl.xyz-wpos;
  float pearlD2=dot(fromPearl,fromPearl);
  float pearlGlow=inside*(1.-smoothstep(.49,3.24,pearlD2))*step(0.,uPearl.w);
  float pearlFacing=max(0.,dot(N,fromPearl))*inversesqrt(.041+pearlD2);
  float pedestal=smoothstep(.066,.245,dot(fromPearl.xz,fromPearl.xz));
  float litWood=pearlGlow*pearlFacing*pedestal*(.31+.69*fibreLight)/(.54+pearlD2);
  vec3 pearlInk=mix(vec3(.167,.099,.036),vec3(.024,.293,.288),uPearl.w);
  outgoingLight+=pearlInk*litWood*(.783+.293*evening);
#endif
`
