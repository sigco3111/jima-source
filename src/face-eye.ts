import {smooth} from './math.ts'

// A shallow convex globe in a recessed orbit. Keep this rest surface and
// eyeDepth below together. Both use millimetres in the head's local frame.
export function orbit(x:number,y:number) {
  const dx=x-49, dy=y-151
  const bulge=Math.exp(-dx*dx*.00143-dy*dy*.0021)
  const outer=Math.max(x-56,0)
  const brow=Math.max(0,dy-8)
  return 111.4-.00313*x*x-.0114*outer*outer+6.19*bulge+.00472*brow*brow
    +3.7*(1-smooth(6,42,x))+2.54*(1-smooth(117,148,y))
}

// Both mesh vertices and fragment ink evaluate the same lid curves. The
// lashes ride the moving rim even when the upper lid travels over the iris.
export const eyeStage=`
float opalEye(){return 1.-step(6.5,uPerson);}
float eyeDepth(float x,float y) {
  float dx=x-49., dy=y-151., outer=max(x-56.,0.), brow=max(0.,dy-8.);
  return 111.4-.00313*x*x-.0114*outer*outer
    +6.19*exp(-dx*dx*.00143-dy*dy*.0021)+.00472*brow*brow
    +3.7*(1.-smoothstep(6.,42.,x))+2.54*(1.-smoothstep(117.,148.,y));
}
vec2 socket(float side,float yaw) {
  float foreshorten=smoothstep(.22,.841,-side*yaw);
  float edge=smoothstep(.64,.974,side*yaw);
  float center=46.58+.71*opalEye()+2.76*edge+.64*foreshorten;
  float width=(25.72+.18*opalEye())*(1.+.093*foreshorten+.077*edge);
  if(uPerson<.5) return vec2(45.29+4.1*edge,20.63*(1.+.148*foreshorten+.089*edge));
  if(uPerson<4.5) return vec2(45.31+3.92*edge,23.12*(1.+.131*foreshorten+.096*edge));
  if(uPerson<5.5) return vec2(46.67+4.32*edge,23.51*(1.+.166*foreshorten+.094*edge));
  return vec2(center,width);
}
vec2 eyeBounds(float u,float side){
  float b=opalEye(), smile=uEyes.w, blink=uEyes.z;
  float wonder=uMood.x, concern=uMood.y;
  float glance=uEyes.y*(1.-.82*blink);
  float v=clamp(u,-1.,1.), envelope=1.-v*v;
  float arc=envelope*inversesqrt(.042+.958*envelope);
  float centre=150.7+.88*b+2.37*glance+.66*wonder;
  float axis=centre+v*(2.33+1.08*b-.96*smile-2.9*concern);
  float top=axis+arc*(16.07+1.52*b+2.31*v-1.32*smile
    +2.38*glance+6.47*wonder+(.69-5.35*v)*concern);
  float base=axis-arc*(14.48+1.69*b+1.98*v-5.32*smile
    -.81*glance+2.17*wonder-.65*concern);
  float shut=centre+v*(2.16-1.3*concern)+arc*(-5.34+10.47*smile);
  if(uPerson<.5){
    float axis=155.6+(1.31-1.82*concern)*v+2.15*glance+1.18*wonder;
    float hi=axis+arc*(15.89+1.57*v-1.33*smile+1.84*glance
      +4.51*wonder+(.87-4.2*v)*concern);
    float lo=axis-arc*(12.96-4.42*smile+.57*v-.67*glance+1.93*wonder-.87*concern);
    return mix(vec2(hi,lo),vec2(axis+arc*(-2.4+9.7*smile)),blink);
  }
  if(uPerson<4.5){
    float axis=152.43+(2.74-1.79*concern)*v+2.17*glance+1.52*wonder;
    float hi=axis+arc*(15.62+1.81*v-1.22*smile+2.32*glance
      +5.23*wonder+(.915-4.73*v)*concern);
    float lo=axis-arc*(13.56-4.71*smile+.151*v-.79*glance+1.85*wonder-.95*concern);
    return mix(vec2(hi,lo),vec2(axis+arc*(-3.68+9.72*smile)),blink);
  }
  if(uPerson<5.5){
    // The looser outer canthus rides just above the inner corner.
    // Its break in slope gives the pilot a relaxed asymmetric gaze.
    float axis=154.3+(2.36-1.77*concern)*v+2.12*glance+.94*wonder;
    float sweep=arc*(.817+.183*envelope);
    float open=.48*side-.21;
    float hi=axis+sweep*(11.79+1.46*v+.82*v*v+open-1.29*smile+1.98*glance
      +4.21*wonder+(.931-3.97*v)*concern);
    float lo=axis-sweep*(9.76-3.81*smile+1.19*v+.45*v*v-.67*glance+1.61*wonder-.84*concern);
    return mix(vec2(hi,lo),vec2(axis+arc*(-2.26+8.31*smile)),blink);
  }
  return mix(vec2(top,base),vec2(shut),blink);
}
float eyelidLift(float u,float y,vec2 bounds) {
  float upper=abs(y-bounds.x),lower=abs(y-bounds.y);
  float edge=1.-smoothstep(.62,1.04,abs(u));
  float fold=y-bounds.x-7.14;
  float cheek=y-bounds.y+6.87;
  float height=2.51*exp(-.041*upper*upper)+1.24*exp(-.061*lower*lower)
    -1.12*exp(-.038*fold*fold)+1.28*exp(-.021*cheek*cheek);
  if(uPerson<5.5){
    edge=1.-smoothstep(.53,1.018,abs(u));
    height=2.27*exp(-.032*upper*upper)+.86*exp(-.061*lower*lower)
      -.634*exp(-.034*fold*fold)+1.19*exp(-.018*cheek*cheek);
  }
  return height*edge;
}
`
