import * as T from 'three'

// Three r188 rotates PCF taps per screen pixel. A fixed disk stays on the
// receiver as the camera moves. Use it for the custom cliff and grass
// shaders as well as the glazed Lambert materials.
export const penumbra=T.ShaderChunk.shadowmap_pars_fragment
  .replaceAll('interleavedGradientNoise( gl_FragCoord.xy ) * PI2','1.114')+`
#include <shadowmask_pars_fragment>
float islandShadow(){
  float shade=getShadowMask();
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    // The one directional map follows the traveller. Wash its outer
    // 8 metres out before a moving hard edge can cut across a surface.
    vec4 p=vDirectionalShadowCoord[0];
    vec3 q=abs(p.xyz*(2./p.w)-1.);
    float edge=max(max(q.x,q.y),q.z);
    shade=mix(shade,1.,smoothstep(.689,.993,edge));
  #endif
  return shade;
}
`

// The toe solve updates these in world space, including the airborne phase.
export const toes=Array.from({length:10},()=>new T.Vector3())
