// Both creatures share the local art/tatami solve packed by pack-heartwood.
// Sample the raised and recessed sides in texture space. The surface gradient
// of V points to the next ridge even if a fin folds over or the hull mirrors.
// Fade before a ridge is smaller than one pixel to keep the light stable.
const tatamiRelief=`
  vec2 dx=dFdx(page),dy=dFdy(page);
  vec3 cut=textureGrad(uRelief,page,dx,dy).rgb-.5;
  vec2 probe=vec2(0.,2./1024.);
  float slope=textureGrad(uRelief,page+probe,dx,dy).r
             -textureGrad(uRelief,page-probe,dx,dy).r;
  vec3 p=dFdx(wpos),q=dFdy(wpos);
  vec3 vGradient=dy.y*cross(N,p)+dx.y*cross(q,N);
  vGradient*=sign(dot(cross(p,q),N))*inversesqrt(max(1.e-18,dot(vGradient,vGradient)));
  float carving=1.-smoothstep(.002,.011,abs(dx.y)+abs(dy.y));
  float pressure=carving*clamp(slope,-.18,.18);
  // Keep the graphic terminator on the large form, with the local ridges
  // catching sunlight in a narrower value range inside each painted plane.
  float edgeLight=-dot(vGradient,uSun)*pressure;
  float wax=clamp(.5-1.8*cut.b,.1,.9);
`

// Hairline wrinkles perpendicular to the spine. Two mirrored spans keep
// the join on the underside continuous. The original scutes carry colour.
export const turtleSkin=`
  vec2 page=vec2(vPage.x*2.,vPage.y*2.16+.023*sin(vPage.x*18.84956+vPage.y*7.));
  ${tatamiRelief}
  float skinInk=.33*cut.g-.12*cut.r+.46*edgeLight;
  clay*=clamp(1.+skinInk,.78,1.2);
`

export const turtleLight=`
  vec3 wetNormal=normalize(N-vGradient*pressure*.69);
  float sheen=smoothstep(.83,.977,dot(wetNormal,normalize(normalize(cameraPosition-wpos)+uSun)));
  outgoingLight+=vec3(.035,.044,.049)*sh*sheen*wax*(.4+.6*carving);
`

// Bind-space metres. U runs along a carved member and V across it. The
// origin locates a single branch knot, so the sculptor controls its size
// and direction without extra meshes, uniforms or material variants.
export const latchGrain=`
  vec2 cedar=vPage;
  float drift=sin(6.4*cedar.x+3.1*cedar.y);
  float sweep=sin(11.6*cedar.x+4.7*cedar.y+.8*drift);
  float ripple=sin(23.*cedar.x+10.2*cedar.y+1.6*sweep);
  float crook=.032*drift+.018*sweep+.0035*ripple;
  // The stream function of flow past a cylinder bends the fibres around
  // both sides of the branch. Continue as closed rings inside the edge.
  // Vary the eye and lean of adjacent shell plates from their undisturbed
  // position. The same pattern stays pinned when the animal turns or walks.
  float bias=dot(vModelPoint,vec3(2.83,4.27,3.48));
  float lean=sin(bias);
  vec2 burl=vec2(cedar.x*(.73+.082*lean),cedar.y-(.39+.12*lean)*cedar.x+.21*crook);
  burl.x+=.008*sin(51.*burl.y+1.7*drift+bias);
  float rr=dot(burl,burl);
  float radius=sqrt(rr);
  float branch=1.-smoothstep(.073,.122,radius);
  float field=(cedar.y+crook)*(1.-.0084/max(.0084,rr));
  vec2 plank=vec2(cedar.x,mix(field,burl.y*.86,branch));
  vec2 page=plank*vec2(.87,1.62)+.28+.031*lean;
  ${tatamiRelief}
  vec3 split=texture2D(uRelief,plank*vec2(2.37,4.31)+.43).rgb-.5;
  float dry=texture2D(uPaint,vPage*vec2(2.1,7.4)).g-.751;
  float wave=field*23.+.14*sin(61.*field+drift)+.053*ripple;
  float growth=radius*46.+.09*sin(81.*burl.y+1.3*ripple)+.07*sin(83.*burl.x-1.1*drift);
  vec2 phase=vec2(wave,growth)+.15*cut.r+.20*dry+.47*stroke;
  vec2 width=fwidth(vec2(wave,growth));
  vec2 visible=1.-smoothstep(vec2(.125,.18),vec2(.52,.6),width);
  vec2 halfTip=.56*width+vec2(.035,.042);
  vec2 line=abs(fract(phase+.5)-.5);
  vec2 ink=1.-smoothstep(.075-halfTip,.075+halfTip,line);
  vec2 lip=1.-smoothstep(.082-halfTip,.082+halfTip,abs(line-.165));
  vec2 score=visible*(.046-vec2(.44,.605)*ink+.146*lip);
  // Group the cuts in broad flame-shaped ribbons of warm sapwood. Keep
  // the grain off the blackest strokes and avoid bleaching the maple.
  float glazeBand=sin(29.*field+.79*drift+.47*sin(73.*field));
  float flame=smoothstep(.18,.92,glazeBand+.27*cut.b)-.31;
  float shade=mix(.52*flame+score.x,score.y-.17-.21*cos(88.*radius+.34*ripple),branch);
  float detail=1.-smoothstep(.004,.016,fwidth(cedar.y)+.22*fwidth(cedar.x));
  float fibre=.22*cut.b+.86*cut.g-.31*cut.r+1.15*edgeLight+detail*(.54*split.g-.51*split.r+1.85*dry);
  float distinct=1.-smoothstep(.014,.076,max(width.x/23.,width.y/46.));
  float pigment=distinct*(shade+.88*fibre-.34*(1.-smoothstep(.008,.032,radius)));
  float maple=smoothstep(.27,.69,diffuseColor.g);
  vec3 tint=vec3(.97,1.06,1.11)*mix(1.,.59,maple);
  // Retain amber under the game lens's warm highlight rolloff.
  vec3 sap=mix(vec3(1.),vec3(.83,.78,.51),maple);
  diffuseColor.rgb*=sap*max(vec3(.14),1.+tint*pigment);
  clay=1.+brush*.69;
`

export const latchLight=`
  dark=vec3(.604,.483,.45)+vec3(.085,.103,.141)*max(0.,N.y);
  hi=vec3(1.085,1.064,.99)*(.86+.16*max(0.,nl));
  float dayEdge=smoothstep(-.16,-.03,nl+brush*.36)*smoothstep(.18,.74,sh);
  light=mix(light,dayEdge,.46);
`

export const latchGlint=`
  vec3 eyeRay=normalize(cameraPosition-wpos);
  vec3 carvedNormal=normalize(N-vGradient*pressure);
  float bladeLight=smoothstep(.73,.97,dot(carvedNormal,normalize(eyeRay+uSun)));
  outgoingLight+=diffuseColor.rgb*sh*bladeLight*vec3(.115,.089,.058)*
    (.15+.53*wax+detail*max(0.,cut.g+split.g+.59*dry));
  outgoingLight*=1.-.67*smoothstep(.71,.965,rim);
`

// The branch hardware shares an atlas with the leaves, eyes and flowers.
// Castings at +10 and polished shell inlay at +20 share the same grain.
export const latchBronze=`
  if(vPage.x>5.){
    vec2 plate=vPage-vec2(vPage.x>15.?20.:10.,10.);
    vec2 oz=vec2(.821*plate.x+.57*plate.y,.821*plate.y-.57*plate.x);
    float moss=texture2D(uRelief,oz*vec2(1.7,2.9)).b-.48;
    float stamp=texture2D(uPaint,oz*vec2(1.,3.5)).g-.751;
    vec3 hEye=normalize(cameraPosition-wpos);
    vec3 refl=reflect(-hEye,N);
    // A narrow, broken sky reflection bordered by a dark anvil-coloured
    // band. Shape the edges like the holds in the character paintings.
    float angular=refl.y+.11*refl.z+.17*refl.x;
    float fleck=moss*.23+.58*stamp;
    float gild=smoothstep(.07,.17,angular+fleck);
    float shine=smoothstep(.79,.956,dot(refl,uSun)+.19*fleck);
    float cold=1.-smoothstep(.065,.17,abs(angular+.14+.23*fleck));
    float gold=clamp(.8*diffuseColor.r+.27*diffuseColor.g,.06,1.);
    vec3 polish=vec3(.92,.64,.28)*(.023+.17*shine+.036*gild);
    polish+=vec3(.29,.19,.072)*smoothstep(.69,.848,angular+fleck);
    vec3 casting=outgoingLight*vec3(.88,.84,.72)*(.92+fleck*.97+.16*gild-.39*cold);
    casting+=polish*(.44+.56*sh)*(.29+gold*.83);
    casting+=vec3(.011,.029,.036)*cold*max(0.,1.-gold);
    casting+=sh*vec3(1.,.78,.33)*(.08+.34*shine)*smoothstep(.68,.87,rim);
    outgoingLight=max(vec3(0.),casting)*(1.-smoothstep(.89,1.,rim)*.52);
  }
`

// The turtle is the hint for a voyage after dusk. Catch a little sky on
// the shell and key. The cut stone transmits more light at the thin tips.
// Use the painted facets so the navy recesses stay dark at every angle.
export const latchMoon=`
  if(vPage.x>15.){
    nightLight+=outgoingLight*vec3(.25,.30,.29)*(1.-.65*rim);
  }else if(vPage.x< -5.){
    nightLight+=outgoingLight*vec3(.27,.51,.37);
    nightLight+=vec3(.076,.16,.095)*smoothstep(.26,.91,diffuseColor.g);
  }
`
