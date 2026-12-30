// Tide-cradle silk. Shed bast holds the rib pattern of its parent leaf.
// Keep the weave in the fitted pattern space so it follows the rig.
// Screen gradients below are taken only on unfiltered interpolants.
export const clothHelpers=`
float pitchOf(vec2 slope){return abs(slope.x)+abs(slope.y);}
float slopeOf(float lo,float hi,float v){
  float t=clamp((v-lo)/(hi-lo),0.,1.);
  return 6.*t*(1.-t)/(hi-lo);
}
// A filtered interval keeps its area even at less than one pixel.
float stripe(float x,float radius,float pitch){
  float dx=max(.00032,.61*pitch);
  float d=abs(x);
  return smoothstep(-dx,dx,radius-d)-smoothstep(-dx,dx,-radius-d);
}
float bandPair(vec2 d,float radius,vec2 dx,vec2 weight){
  vec2 q=abs(d);
  return dot(smoothstep(-dx,dx,radius-q)-smoothstep(-dx,dx,-radius-q),weight);
}
float weft(vec2 uv,vec2 u,vec2 v,vec2 count){
  vec2 freq=vec2(pitchOf(u),pitchOf(v))*count;
  vec2 k=1.-smoothstep(vec2(.18),vec2(.49),freq);
  vec2 waves=cos(6.2831853*uv*count);
  return .5*dot(k,waves)+.37*k.x*k.y*waves.x*waves.y;
}

// A strip of tide-cradle bract, in nominal millimetres. Veins sweep up
// either side of a bent rib. The underside is cool, the edge holds sap.
vec4 bract(vec2 q,vec2 root,vec2 tip,float bend,float span,float stepLen,float filterMM){
  vec2 axis=tip-root;
  float len=length(axis);
  axis/=len;
  vec2 a=q-root;
  float along=dot(a,axis);
  float t=clamp(along/len,0.,1.);
  float curve=4.*t*(1.-t);
  float side=dot(a,vec2(-axis.y,axis.x))-bend*curve;
  float lateral=abs(side);
  float radius=span*curve*(1.16-.32*t);
  float edge=radius-lateral;
  if(radius<=0.||edge < -filterMM)return vec4(0.);
  float silhouette=stripe(side,radius,filterMM);
  float arc=lateral/max(1.,radius);
  float bright=smoothstep(-filterMM,filterMM,side);
  float grain=filterMM*1.29;
  // Preserve the mean vein width when individual ribs are subpixel.
  float resolve=1.-smoothstep(stepLen*.17,stepLen*.49,grain);
  float rib=.24+.37*(1.-min(1.,arc));
  float fan=(1.-resolve)*2.*rib/stepLen,twin=0.,crossFibre=0.,seed=0.,heart=0.;
  if(grain<stepLen*.49){
    float vein=along-.71*lateral-.0069*lateral*lateral+2.1*sin(18.*t)+.153*stepLen*sign(side);
    float local=(fract(vein/stepLen+.5)-.5)*stepLen;
    fan+=stripe(local,rib,grain)*resolve;
    twin=stripe(abs(local)-stepLen*.5,.33,grain)*resolve;
    crossFibre=stripe(local-stepLen*(.19-.33*min(1.,arc)),.17,grain)*resolve;
    float pod=length(vec2(local,(edge-5.7)*.76));
    seed=(.84*stripe(pod,1.30,grain)+.16*stripe(pod,2.7,grain))*resolve;
    heart=cos(6.283185*local/stepLen)*resolve;
  }
  fan*=smoothstep(.55,2.6,lateral);
  float spine=stripe(side,.68+.57*(1.-t),filterMM);
  float ridge=stripe(edge-1.2,.64,filterMM);
  float dye=.07+.17*bright+.38*t+.19*min(1.,arc)+.074*heart;
  dye+=.091*stripe(side,5.,grain)-.13*stripe(edge,3.3,grain);
  float lines=.62*spine+.46*fan+.42*ridge+.11*twin+.061*crossFibre;
  return vec4(clamp(dye,0.,1.),lines,seed,silhouette);
}
vec3 laminate(vec3 base,vec4 leaf,vec3 cool,vec3 warm,vec3 amber,float strength){
  vec3 pulp=mix(cool,warm,leaf.x);
  pulp=mix(pulp,vec3(.287,.597,.343),min(1.,leaf.y));
  pulp=mix(pulp,amber,.84*leaf.z);
  return mix(base,pulp,strength*leaf.w);
}

// Tiny folded leaflets run out from each side of the inlay, following
// the actual width of the hem. Filter a repeat out before it shimmers.
vec2 leafBraid(float repeatCoord,float repeatPitch,float dist,float inset,float tape,float across){
  float edge=dist-inset;
  float reach=edge>0.?tape-inset:inset;
  float u=fract(repeatCoord+.36*sign(edge));
  float petal=4.*u*(1.-u);
  float path=abs(edge)-reach*(.052+.55*u+.19*u*u);
  float softness=max(.00025,across+.82*reach*repeatPitch);
  float bud=stripe(path,reach*.191*petal,softness);
  float seed=stripe(length(vec2((u-.68)*.012,path)),min(.00115,.175*reach),softness);
  seed*=smoothstep(0.,.11,min(u,1.-u));
  float gap=smoothstep(0.,.0014,abs(edge));
  // Once the period is less than two pixels, retain a continuous hint
  // of pale bast instead of making every leaf disappear at once.
  float mean=stripe(abs(edge)-reach*.397,reach*.36,across);
  return mix(vec2(bud,seed),mean*vec2(.289,.037),smoothstep(.105,.43,repeatPitch))*gap;
}

`
export const jersey=`
{
  // Only the pattern basis and the signed cuts need neighbouring samples.
  // Resolve them before the material branch, including on the neck bridge.
  vec2 distances=(reg.yz-.5)*.08;
  float silhouette=max(distances.x,distances.y);
  float width=max(.00031,fwidth(silhouette)*.592);
  vec2 pitch=fwidth(distances);
  vec3 chart=vec3(thread,vRestZ);
  vec3 column=dFdx(chart),row=dFdy(chart);
  if(reg.x<-1.52){
    float cover=smoothstep(-width,width,silhouette);
    // Outside the narrow contact shadow there is no thread work on bare skin.
    if(silhouette > -(.016+1.04*width)){
      float x=abs(thread.x),y=thread.y;
      vec2 sx=vec2(column.x,row.x),sy=vec2(column.y,row.y),sz=vec2(column.z,row.z);
      vec2 ax=sign(thread.x)*sx;

      // A flat strip of bast at the two edges. Both cuts are opaque.
      float lower=step(distances.x,distances.y);
      float pants=lower;
      vec2 pick=vec2(1.-lower,lower);
      float cuff=1.-smoothstep(.017,.044,vHeight);
      float under=smoothstep(.185,.208,y);
      vec2 ends=vec2(under,cuff);
      vec2 tape=vec2(.0065,.010)-vec2(.0005,.004)*ends;
      vec2 inset=.45*tape;
      vec2 foldLine=distances-tape;
      vec2 edgeAA=max(vec2(.00031,.00045),pitch*vec2(.592,.59));
      vec2 lineAA=max(vec2(.00032),pitch*.61);
      float trim=dot(1.-smoothstep(-edgeAA,edgeAA,foldLine),pick);
      float wire=bandPair(distances-inset,.00065,lineAA,pick);
      float stitch=bandPair(foldLine-.0022,.00034,lineAA,pick);
      float groove=bandPair(foldLine,.00086,lineAA,pick);

      float rib=x-.089+.013*smoothstep(.155,.239,y);
      float outer=x-.103-.013*uBroad+.028*smoothstep(-.021,.063,vHeight);
      vec2 path=vec2(rib,outer);
      vec2 layers=pick;
      vec2 slopes=vec2(.013*slopeOf(.155,.239,y),-.028*slopeOf(-.021,.063,vHeight));
      vec2 pathAA=max(vec2(.00032),.61*(abs(ax.x+slopes*sy.x)+abs(ax.y+slopes*sy.y)));
      vec2 panelAA=max(vec2(.0011),pathAA);
      float panel=dot(smoothstep(-panelAA,panelAA,path),layers);
      float woven=weft(vec2(x+.069*vRestZ,y+.183*vRestZ),ax+.069*sz,sy+.183*sz,vec2(564.,354.));
      float diagonal=weft(vec2(thread.x+y-.27*vRestZ,thread.x-y+.25*vRestZ),
        sx+sy-.27*sz,sx-sy+.25*sz,vec2(353.));
      float satin=weft(vec2(x-.29*y,vRestZ+.18*x),ax-.29*sy,sz+.18*ax,vec2(591.,376.));
      // At the waistband, crossfade the two stitch directions instead
      // of interpolating their phases through the filtered edge.
      vec2 course=vec2(y+.086*x+.11*vRestZ,x+.124*vRestZ+.066*y)*231.;
      vec2 spacing=vec2(pitchOf(sy+.086*ax+.11*sz),pitchOf(ax+.124*sz+.066*sy))*231.;
      vec2 warp=(1.-smoothstep(vec2(.17),vec2(.68),spacing))*sin(course*6.283185);
      float stitches=.51+.49*mix(warp.x,warp.y,max(pants,under));
      float seam=dot(smoothstep(vec2(.002),vec2(.018),foldLine),pick);
      float dart=bandPair(path,.00115,pathAA,layers)*seam;
      float lace=bandPair(abs(path)-.0025,.00044,pathAA,layers)*seam;
      float roll=.262*bandPair(foldLine+.0021,.003,lineAA,pick)-.146*bandPair(distances-.002,.0025,lineAA,pick);
      // The bast strands gather in bundles before being laid diagonally.
      // Long fibres catch the light between the tiny woven crossings.
      float fibre=weft(vec2(thread.x+.61*y+.16*vRestZ,y-.43*thread.x-.12*vRestZ),
        sx+.61*sy+.16*sz,sy-.43*sx-.12*sz,vec2(393.,169.));
      float stretch=.065*diagonal+.092*woven+.074*satin+.092*tea+.052*fibre;
      // Keep the leaves inside the slim band and leg openings. Their cooler
      // sides sit in shade, as in the folded cups by the waking pool.
      vec2 sheet=1000.*thread;
      float grain=max(.36,1000.*max(pitchOf(sx),pitchOf(sy)));
      float wash=noise3d(vec3(thread*24.,vRestZ*13.));
      float current=.5+.5*cos(19.*thread.x+12.*y+1.26*sin(27.*thread.x-11.*y));
      float pool=.13+.32*current+.34*wash+.14*(1.-panel);
      vec3 cool=mix(vec3(.004,.031,.057),vec3(.005,.019,.049),uBroad);
      vec3 lagoon=mix(vec3(.012,.174,.126),vec3(.008,.088,.116),uBroad);
      vec3 mint=mix(vec3(.082,.396,.166),vec3(.026,.274,.199),uBroad);
      vec3 pearl=vec3(.297,.681,.523);
      vec3 amber=vec3(.982,.525,.15);
      vec3 twill=mix(cool,lagoon,pool);
      twill*=1.09-.44*pants;
      vec3 lowerLeaf=twill,upperLeaf=twill;
      if(pants>0.){
        vec2 leaf=vec2(sheet.x,-vHeight*1000.);
        lowerLeaf=laminate(lowerLeaf,bract(leaf,vec2(116.,4.),vec2(44.,-51.),12.,24.,10.,grain),
          .76*cool,lagoon,amber,.69);
        lowerLeaf=laminate(lowerLeaf,bract(leaf,vec2(-127.,-4.),vec2(-49.,-57.),-15.,25.,12.,grain),
          .89*cool,lagoon,amber,.64);
      }else{
        vec2 start=vec2(-89.,234.);
        upperLeaf=laminate(upperLeaf,bract(sheet,start,vec2(-63.,-7.),15.,34.,17.,grain),
          cool,mint,amber,.61);
        upperLeaf=laminate(upperLeaf,bract(sheet,start,vec2(34.,-8.),-17.,52.,23.,grain),
          cool,mint,amber,.86);
        upperLeaf=laminate(upperLeaf,bract(sheet,start,vec2(109.,148.),31.,37.,18.,grain),
          cool,mint*.76,amber,.86);
      }
      vec2 openLeaf=smoothstep(vec2(.0007),vec2(.012),foldLine);
      twill=mix(mix(twill,upperLeaf,openLeaf.x),mix(twill,lowerLeaf,openLeaf.y),pants);
      twill*=.88+.22*wash;
      twill*=1.-.141*dart;
      twill+=vec3(.015,.043,.031)*lace*stitches;

      // A thread of pale bast marks the edge of the pattern.
      vec3 fold=twill;
      vec3 lip=amber;
      float pulse=0.;
      if(trim>0.||wire>0.){
        // Project the braid around the ring it binds. Integer repeats
        // close at the back. Derive the slope before wrapping the angle.
        float u=thread.x,z=vRestZ,rate;
        vec2 du=sx,dz=sz;
        if(lower>.5){
          float leg=step(.5,cuff);
          u-=sign(thread.x)*leg*(.071+.009*uBroad);
          float aspect=mix(1.31,.94,leg);
          z*=aspect;
          dz*=aspect;
          rate=mix(49.,34.,leg)+6.*uBroad;
        }else{
          rate=43.;
        }
        rate/=6.283185307;
        float repeatCoord=atan(u,z+.000001)*rate;
        float repeatPitch=rate*pitchOf(z*du-u*dz)/max(.0001,u*u+z*z);
        pulse=cos(6.283185*repeatCoord)*(1.-smoothstep(.12,.46,repeatPitch));
        vec2 braid=leafBraid(repeatCoord,repeatPitch,distances.x,inset.x,tape.x,pitch.x)*pick.x+
          leafBraid(repeatCoord,repeatPitch,distances.y,inset.y,tape.y,pitch.y)*pick.y;
        vec3 cord=mix(vec3(.009,.041,.052),vec3(.039,.139,.09),.36+.26*wash+.11*stitches);
        cord=mix(cord,pearl,.31*braid.x);
        cord=mix(cord,amber,.64*braid.y);
        fold=mix(twill,cord,trim);
        lip=mix(amber,pearl,.34+.28*pulse);
      }
      fold*=1.-.17*groove-.69*roll;
      fold+=vec3(.043,.092,.057)*.58*stitch*stitches;
      fold=mix(fold,lip,wire*(.48+.19*stitches+.13*pulse));
      fold*=1.+.52*stretch;

      float wrap=smoothstep(.14-penumbraWidth,.14+penumbraWidth,facing);
      float lit=smoothstep(.25,.72,visibility);
      vec3 light=mix(vec3(.48,.526,.619),vec3(1.26,1.108,.972),lit*wrap);
      light*=.957+.068*wash;
      vec3 reflected=fold*light;
      float yarn=.84+.14*woven+.16*diagonal+.24*fibre;
      reflected+=vec3(.005,.01,.008)*pow(sheen,5.)*lit*yarn;
      reflected+=vec3(.009,.025,.017)*pow(glance,2.3)*smoothstep(.047,.51,wrap)*yarn;
      reflected+=rim*(.12+.13*glance)*vec3(.150,.156,.108)*yarn;
      reflected+=vec3(.009,.012,.013)*bandPair(distances-.0014,.00072,lineAA,pick);
      float wrist=smoothstep(.57,.996,-reg.x-2.);
      float gap=max(0.,-silhouette)*245.;
      float nearHem=exp(-gap*gap);
      outgoingLight*=1.-(.122*nearHem+.038*stripe(silhouette+.0031,.003,width/.592))*(1.-wrist);
      outgoingLight=mix(outgoingLight,reflected,cover);
    }
  }
}
`
