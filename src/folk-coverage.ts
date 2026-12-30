// One rank per screen pixel. During a short change of detail a given pixel
// belongs to exactly one costume, even when many layers overlap there.
// Evaluate after surface shading to preserve derivatives used in the ink.
export function folkCoverage(shader:{fragmentShader:string},coverage:string,hero:boolean){
  shader.fragmentShader=shader.fragmentShader.replace(/\bvoid\s+main\s*\(\s*(?:void\s*)?\s*\)\s*\{/,'void havenSurface(){')+`
    void main(){
      havenSurface();
      float weight=${coverage};
      if(${hero?'weight < 1.':'weight > 0.'}){
        float rank=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if(rank ${hero?'>=':'<'} weight)discard;
      }
    }
  `
}
