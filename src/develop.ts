// Linear-light lens. The focusing screen and the scene both live on
// the GPU. A foreground sample may cover a farther pixel, but a far
// sample cannot smear a focused hand across the background.
export const develop=`
uniform vec4 optics; // pixel coefficient, focal length (m), cap, overlay threshold
uniform vec4 stock;  // exposure factor, acutance, close look, studio
uniform float phase;
uniform sampler2D focusMap;

float dioptres(){
  return dot(texture2D(focusMap,vec2(.5)).rg,vec2(4.,4./255.));
}
float diskOf(float z,float d,float gain){
  return clamp((1./z-d)*gain,-optics.z,optics.z);
}
vec3 throughGlass(vec2 at,vec3 c,float z){
  float d=dioptres();
  float gain=optics.x/max(.43,1.-optics.y*d);
  float nearEdge=optics.w;
  if(z<=nearEdge||gain<.0001)return c;
  float disk=diskOf(z,d,gain);
  float size=abs(disk);
  float reach=size;
  // Four wide probes at the scale of the aperture: admit soft near
  // coverage on both sides of an edge. Reject foreground frame tablets.
  vec2 axis=pixel*optics.z*.534;
  for(int i=0;i<4;i++){
    vec2 dir=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);
    float other=zAt(at+axis*dir);
    if(other>nearEdge)reach=max(reach,diskOf(other,d,gain));
  }
  if(reach<.51)return c;
  float extent=max(.8,reach);
  vec4 front=vec4(0.);
  vec4 plane=vec4(c,1.)*.735;
  float blur=smoothstep(.53,2.3,size);
  vec2 stepper=vec2(.528,.849);
  #ifdef GOUACHE_LIGHT
    const int samples=9;
  #else
    const int samples=21;
  #endif
  float footprint=clamp(log2(1.+extent*.227),0.,1.815);
  for(int i=0;i<samples;i++){
    float stepSize=sqrt((float(i)+.439)/float(samples));
    float radius=extent*stepSize;
    stepper=mat2(-.7373689,.6754903,-.6754903,-.7373689)*stepper;
    vec2 p=at+pixel*radius*stepper;
    float depth=zAt(p);
    float sampleDisk=diskOf(depth,d,gain);
    float amount=step(nearEdge,depth);
    float spreading=smoothstep(radius-.64,radius+.48,abs(sampleDisk));
    float inside=1.-smoothstep(size-.55,size+.68,radius);
    float cover=amount*spreading;
    float nearLayer=smoothstep(.19,.81,sampleDisk)*smoothstep(.022,.162,1.-depth/z);
    vec3 tap=textureLod(image,p,footprint).rgb;
    // Keep small lanterns, the pearl and the crests of waves luminous.
    float brio=smoothstep(.5,1.23,dot(tap,vec3(.231,.654,.115)));
    float centre=1.+.431*brio;
    // A defocused backdrop may share a pixel with a sharp foreground.
    // A focused surface rejects all back-layer taps, including the edge.
    float keep=amount*inside*(1.-nearLayer);
    keep*=smoothstep(.17,1.,1.-abs(sampleDisk-disk)/max(1.75,size+1.));
    plane+=vec4(tap,1.)*(keep*centre);
    front+=vec4(tap,1.)*(nearLayer*cover);
  }
  c=mix(c,plane.rgb/plane.a,blur);
  return mix(c,front.rgb/max(.001,front.a),clamp(1.74*front.a/float(samples),0.,1.));
}
vec3 shoulder(vec3 c){
  float peak=max(c.r,max(c.g,c.b));
  // Preserve the ratio of channels around the first bend. At the
  // bright end of the shoulder the dye washes out into the paper.
  float surplus=max(0.,peak-.704);
  float top=peak-surplus*surplus/(surplus+.296);
  float fade=1.-1./(1.+.726*(peak-top));
  return mix(c*(top/max(.00001,peak)),vec3(top),fade);
}
vec3 stockPrint(vec2 at,vec3 c,float z){
  c=max(vec3(0.),c);
  if(z<=optics.w)return shoulder(c*1.029);
  c=throughGlass(at,c,z);
  float night=smoothstep(.55,.98,phase);
  float dusk=smoothstep(.107,.519,phase)*(1.-night);
  // Diffusion outside the bright contour keeps the centre legible.
  vec3 light=textureLod(image,at,3.39).rgb;
  vec3 wide=textureLod(image,at,5.1).rgb;
  vec3 nearby=max(vec3(0.),light-.541);
  vec3 flare=max(vec3(0.),wide-.553);
  float core=smoothstep(.61,1.055,dot(c,vec3(.24,.664,.096)));
  vec3 halation=(.21*nearby+.173*flare)*vec3(1.047,.927,.765);
  c+=halation*(1.-.877*core);
  float luma=dot(c,vec3(.245,.684,.071));
  float shade=1.-smoothstep(.031,.32,luma);
  vec3 sunlit=mix(vec3(1.072,1.028,.937),vec3(1.094,1.013,.958),dusk);
  sunlit=mix(sunlit,vec3(.986,1.042,1.124),night);
  vec3 under=mix(vec3(.696,.857,1.027),vec3(.899,.983,1.086),night);
  under+=dusk*vec3(.106,-.007,.147);
  vec3 pigment=max(vec3(0.),mix(vec3(luma),c,1.045-.045*night));
  vec3 tone=pigment*mix(sunlit,under,shade*.878);
  tone+=vec3(.0064,.0063,.0133)*shade*(1.-.36*night);
  float vignette=dot(at-.5,at-.5);
  float exposure=1.042+.065*dusk+.103*night;
  tone*=exposure*(1.-.244*vignette);
  return shoulder(mix(tone,c*1.028,stock.w)*stock.x);
}
`
