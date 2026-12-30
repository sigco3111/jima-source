/**
 * One-pass brushwork in the Lens shader. The input and result are linear
 * RGB. Square roots inside approximate perceptual distances for comparing
 * strokes in dark and light areas. GOUACHE_LIGHT reuses the first ring of
 * samples instead of tracing a second family of oriented strokes.
 */
export const gouache=`
uniform bool overlayOn;
uniform mat4 brushView;
uniform vec2 brushScale;

vec3 pigment(vec2 p){return sqrt(max(vec3(0.),textureLod(image,p,0.).rgb));}
float density(vec3 a){return dot(a,a);}

// Surface texture is now evaluated on the rest shape before projection.
// No world-space noise is permitted to slide through an animated shape.
// Compare two opposite samples to reject continuous slopes. The two
// channels report the foreground and the reverse side of a silhouette.
vec2 strokeZ(vec2 p,vec2 taps,float z){
  vec2 offset=floor(taps+.5)*pixel;
  float a=zAt(p+offset),b=zAt(p-offset);
  vec2 d=vec2(max(a,b)-z,z-min(a,b));
  float bend=abs(a+b-2.*z);
  return smoothstep(.019*z,.11*z,bend)*smoothstep(vec2(.023),vec2(.066),d/z);
}

vec3 gouache(vec2 p,float z,vec3 base,float ink){
  // Keep the existing fine keyline on the camera-mounted menu tablets.
  if(overlayOn && z<=optics.w)return mix(base,base*vec3(.165,.105,.12)+vec3(.022,.011,.013),ink);
  vec2 d=pixel*scale;
  float closeStudy=(1.-smoothstep(7.,27.,z))*(1.-stock.w);
  vec3 c=sqrt(base);
  // Height only affects the colour of the shallow wash at the waterline.
  vec3 page=(brushView*vec4((p*2.-1.)*brushScale*z,-z,1.)).xyz;
  vec3 nw=pigment(p+d*vec2(-1.45,1.45));
  vec3 ne=pigment(p+d*vec2(1.45,1.45));
  vec3 se=pigment(p+d*vec2(1.45,-1.45));
  vec3 sw=pigment(p-d*1.45);
  vec3 e=pigment(p+vec2(d.x*2.,0.));
  vec3 w=pigment(p-vec2(d.x*2.,0.));
  vec3 n=pigment(p+vec2(0.,d.y*2.));
  vec3 s=pigment(p-vec2(0.,d.y*2.));
  vec3 mean=(e+w+n+s+nw+ne+sw+se)*.125;
  // Let the local colour of the ink control its pressure. Its address
  // moves with the underlying drawing, including skinned actors.
  float bristle=clamp(dot(c-mean,vec3(.55,1.2,.33)),-.18,.18);

  // Estimate a colour structure tensor from two rotated crosses. The
  // traceless part stretches a disk along the tangent without an unstable
  // choice of eigenvector sign. Flat areas keep a circular footprint.
  vec3 dx=e-w,dy=n-s,du=ne-sw,dv=nw-se;
  vec2 stretch=vec2(density(dx)-density(dy)-2.*dot(du,dv),density(du)-density(dv)+2.*dot(dx,dy));
  float energy=density(dx)+density(dy)+density(du)+density(dv);
  stretch*=.67/(energy+.022);
  mat2 dab=mat2(1.-stretch.x,-stretch.y,-stretch.y,1.+stretch.x);

  // Anisotropic Kuwahara variant. Vote between overlapping sectors
  // according to colour variance. The centre vote preserves tiny details
  // such as eyelashes and stars when no sector has a good match.
  vec4 vote=vec4(c,1.)*.22;
  #ifdef GOUACHE_LIGHT
    vec3 ring[8]=vec3[8](n,ne,e,se,s,sw,w,nw);
    for(int i=0;i<8;i++){
      vec3 a=ring[i],b=ring[(i+1)%8],h=ring[(i+2)%8];
      vec3 m=(c+a+b+h)*.25;
      float q=48.*(density(c-m)+density(a-m)+density(b-m)+density(h-m));
      vote+=vec4(m,1.)/(1.+q*q);
    }
  #else
    // On dense displays, use the extra texels to resolve the inner
    // grain without shrinking a brushstroke on a distant hillside.
    vec2 brushStep=d*(1.-.32*closeStudy*smoothstep(.97,1.87,scale));
    vec3 inner[8],outer[8];
    for(int i=0;i<8;i++){
      float a=float(i)*.785398;
      vec2 delta=brushStep*(1.+.51*bristle)*(dab*vec2(cos(a),sin(a)));
      inner[i]=pigment(p+delta*1.85);
      outer[i]=pigment(p+delta*3.82);
    }
    for(int i=0;i<8;i++){
      vec3 h=inner[i],k=outer[i],a=inner[(i+1)%8],b=inner[(i+7)%8];
      vec3 m=(c+h+k+a+b)*.2;
      float err=density(c-m)+density(h-m)+density(k-m)+density(a-m)+density(b-m);
      float q=err*38.;
      vote+=vec4(m,1.)/(1.+q*q);
    }
  #endif

  float detail=stock.y;
  float washStrength=mix(.752,.548,detail)*(1.-.209*stock.z);
  // Keep some of the original brushwork on an uninterrupted near
  // surface. This is a convex vote, with no contrast added at a cut.
  float sheet=closeStudy*(1.-smoothstep(.024,.247,energy));
  washStrength*=1.-sheet*(.302+.447*detail);
  vec3 color=mix(c,vote.rgb/vote.a,washStrength);
  vec3 paperBase=color;
  vec3 y=vec3(.24,.67,.09);
  float value=dot(y,color);
  float shading=dot(y,mean-color);
  float emphasis=1.-smoothstep(18.,61.,z);

  // Vary the weight of the sepia or blue-black keyline. Soften crowded
  // silhouettes among leaves and reduce the ink on thin grass tips.
  #ifdef GOUACHE_LIGHT
    vec2 sil=.5*(strokeZ(p,scale*vec2(1.3,-1.3),z)+strokeZ(p,scale*vec2(1.3,1.3),z));
  #else
    vec2 sil=vec2(0.);
    for(int i=0;i<8;i++){
      float a=(float(i)+.5)*.392699;
      vec2 ray=vec2(cos(a),sin(a))*scale;
      sil+=strokeZ(p,ray*(i%2==0?1.57:2.23),z);
    }
    sil*=.125;
  #endif
  vec3 local=sqrt(max(vec3(.0),textureLod(image,p,3.24).rgb));
  vec3 hue=.63*local+.37*mean;
  float tree=smoothstep(-.072,.073,hue.g-hue.r)*smoothstep(.035,.132,hue.g-hue.b);
  float amber=smoothstep(-.08,.21,hue.r-hue.b);
  float contrast=length(stretch);
  float crease=smoothstep(.032,.19,shading)*(1.-smoothstep(.32,.71,value));
  vec3 edge=mix(vec3(.042,.086,.11),vec3(.12,.042,.031),amber);

  // Split the shadows and the sunlit faces into cooler and warmer washes.
  // Leave space for the existing ripple texture at the waterline.
  float shade=1.-smoothstep(.288,.738,value);
  float wet=1.-smoothstep(.12,.88,abs(page.y));
  color+=vec3(-.017,.011,.039)*shade+vec3(.026,.013,-.013)*(1.-shade);
  color+=vec3(.009,.034,.037)*tree;
  color=mix(color,vec3(value),.041+amber*.026);
  color+=vec3(.028,.018,.013)*smoothstep(.41,.8,value)*amber;
  color+=vec3(-.021,.019,.015)*wet*(1.-amber);
  vec3 returned=clamp(color-local,vec3(-.185),vec3(.185));
  color+=(.036+.19*detail)*returned;
  color+=vec3(.031,.014,.012)*smoothstep(.031,.114,-shading);

  // Resolve high-contrast subpixel colour detail along the same tangent.
  // A compact footprint preserves the pin lights and the hand-drawn ink.
  mat2 smoothDab=.375*dab+mat2(.625);
  vec2 aa=.71*pixel*(smoothDab*vec2(1.,1.));
  vec2 bb=.71*pixel*(smoothDab*vec2(1.,-1.));
  vec3 wash=.25*(pigment(p+aa)+pigment(p-aa)+pigment(p+bb)+pigment(p-bb));
  float preserve=smoothstep(.1,.32,value)*(1.-smoothstep(.83,.98,value));
  // A central glint can disagree with the whole neighbourhood even when
  // opposite samples agree. Keep bright highlights sharper than midtones.
  // A strong colour change at a depth break can flip its nearest
  // sample as the camera moves. Share more of that stroke with the
  // compact colour footprint, then use less of the unstable ink.
  float fray=smoothstep(.12,.83,sil.x+sil.y)*(.207+.793*smoothstep(.066,.339,energy));
  float gap=length(wash-c);
  float tip=(.4074+.4284*preserve)*smoothstep(.034,.146,gap);
  float broad=(.384+.406*preserve)*smoothstep(.013,.277,energy);
  float flash=smoothstep(.062,.183,gap);
  float coverage=mix(max(tip,broad)*(.896-.279*detail),.927,.199*fray+.516*flash);
  // The compact taps come from the ungraded frame. Carry part of the
  // local tint onto them so changing coverage cannot flash the paper.
  vec3 tint=clamp(color-paperBase,vec3(-.061),vec3(.061));
  color=mix(color,wash+.41*tint,coverage);

  // Depth alone can flip sides on a blade tip or a moving rail. Let the
  // resolved colour confirm there is a contour, and keep its total weight
  // similar on either side of the detailed part of the silhouette.
  float pressure=(.71+.43*contrast+.14*amber)*(1.-tree*.785)*(1.+.31*bristle);
  pressure*=1.-.486*smoothstep(.59,.987,sil.x+sil.y);
  float support=smoothstep(.023,.323,length(wash-mean)+.326*sqrt(energy));
  float form=smoothstep(.025,.82,sil.x+.946*sil.y);
  float solid=.395+.199*smoothstep(.23,.56,contrast);
  float contour=(solid*form+.205*crease)*(.096+.904*support);
  float line=clamp((contour+.018*ink)*pressure*emphasis,0.,.762);
  // Let cast light describe a contour before reaching for the ink.
  // Limit sharpening at the silhouette to protect animation.
  float dense=smoothstep(.37,.84,energy);
  float paper=(.826-.365*smoothstep(.207,.763,energy))*(1.-.139*stock.z);
  vec3 grain=clamp(c-mean,vec3(-.047),vec3(.047));
  color+=grain*(detail*.456-.097)*(1.-.87*support)*(1.-dense);
  // Give nearby silhouettes the same ink as the figure turnaround.
  // Each pair of taps votes on the nearer side only, so a distant field
  // can stay loosely painted. Reuse samples from the brush itself.
  float nib=emphasis*closeStudy*(1.-.76*tree);
  float weight=smoothstep(.093,.69,sil.x+.16*sil.y);
  // A narrow blade registers on both sides of the sampling ring.
  // Keep the colour edge on moving blades instead of flashing black.
  float narrow=smoothstep(.53,.96,sil.x+sil.y);
  float sepia=nib*weight*(.35+.21*support)*(1.-.46*fray)*(1.-.78*narrow);
  float pressureLine=max(line*paper*(1.-.201*fray),sepia);
  color=mix(color,edge+color*.101,pressureLine);
  color=max(color,vec3(0.));
  return mix(base,color*color,1.-smoothstep(56.,82.,z));
}
`
