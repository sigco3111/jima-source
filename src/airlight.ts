/**
 * Spray density is proportional to (1 + y/H)^-2. Its mean on a straight
 * segment equals the product of the reciprocal endpoint factors, including
 * horizontal lines. No divisions by ray.y or jittered volume samples.
 * The eye gets a clear foreground. High crowns stay clearer than foothills.
 */
export const airlight=`
vec3 islandAir(vec3 pigment,vec3 place,vec3 key){
  vec3 path=place-cameraPosition;
  float d=length(path);
  vec2 height=max(vec2(cameraPosition.y,place.y),vec2(0.));
  vec2 low=1./(1.+height*.172);
  float spray=low.x*low.y;
  float ray=max(d-6.,0.)*smoothstep(6.,19.,d);
  float warm=sunsetAmount(), blue=nightAmount();
  // Clear island air gives way to denser blue spray beyond the valley.
  // Keep the original offshore extinction and sky colour at long range.
  float offshoreAir=smoothstep(36.,183.,d);
  float density=mix(.00218+.0036*spray,.00312+.00945*spray,offshoreAir);
  float depth=ray*density*(1.+.31*warm-.16*blue);
  float facing=max(0.,dot(path,key)/max(.032,d));
  float halo=facing*facing;
  halo*=halo;
  vec3 lower=mix(vec3(.299,.586,.784),vec3(.982,.537,.321),warm);
  lower=mix(lower,vec3(.066,.179,.312),blue);
  vec3 colour=mix(airColor(),lower,.86*spray);
  colour+=halo*mix(vec3(.205,.13,.078),vec3(.04,.08,.072),blue)*(1.+warm);
  // Warm ground bounce near the village. In the middle distance blend
  // partly in square-root space, so bright sky haze doesn't erase the
  // painted darks of wood, leaf shadows and slate. The correction is
  // zero for a clear ray, full haze or matching surface and air colours.
  colour*=mix(vec3(.72,.565,.483),vec3(1.),offshoreAir);
  float veil=1.-exp2(-1.442695*depth);
  vec3 contrast=pigment+colour-2.*sqrt(max(vec3(0.),pigment*colour));
  return mix(pigment,colour,veil)-.58*(1.-offshoreAir)*veil*(1.-veil)*contrast;
}
// Project the same patches over earthen banks, walls and grass.
vec3 cloudWash(vec3 pigment,vec3 p,vec3 key,float seconds,float exposed){
  vec2 q=p.xz-key.xz*(p.y/max(.34,key.y));
  q+=seconds*vec2(.691,-.246);
  float layer=sin(.219*q.x+.134*q.y+.77*sin(.328*q.y))+
            .74*cos(.104*q.x-.183*q.y+.46*sin(.275*q.x))+
            .31*sin(.421*q.y-.182*q.x);
  float shade=smoothstep(.12,1.23,layer);
  float paper=exposed*(1.-.86*nightAmount());
  return pigment*(1.+paper*(vec3(.024,.017,.004)-shade*vec3(.256,.184,.088)));
}
`
