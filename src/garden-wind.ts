import * as T from 'three'
import {atmosphere,lightDirection,skyPhase} from './atmosphere.ts'
import {airlight} from './airlight.ts'
import {penumbra} from './shade.ts'

// The same travelling front as meadow.ts, sampled once in the coordinate
// frame of each plant. The lower vertex weights of a tuft are exactly zero.
export function gardenWind(time:{value:number},strength:{value:number},low:boolean,crown:T.Texture){
  return new T.ShaderMaterial({
    name:'Garden washes',vertexColors:true,lights:true,side:T.DoubleSide,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),
      uClock:time,uStrength:strength,uHour:skyPhase,sun:{value:lightDirection},uLeaf:{value:crown}},
    defines:low?{UNDERGROWTH:1}:{},
    vertexShader:`
      #define HAS_NORMAL
      #include <common>
      #include <shadowmap_pars_vertex>
      uniform float uClock,uStrength;
      uniform vec3 sun;
      varying vec3 wash,world;
      varying vec2 page;
      void main(){
        vec3 root=vec3(0.);
        mat3 turn=mat3(1.);
        #ifdef USE_INSTANCING
          root=instanceMatrix[3].xyz;
          turn=mat3(instanceMatrix);
        #endif
        vec3 p=turn*position;
        vec3 n=normalize(mat3(modelMatrix)*turn*normal+vec3(.00001));
        float gust=sin(dot(root.xz,vec2(.74,-.24))+uClock*2.07+sin(root.z*.86-uClock*.49));
        float wind=gust*.55+sin(dot(root.xz,vec2(1.73,.84))+uClock*3.12)*.24;
        float bend=uv.y*uv.y*uStrength;
        vec2 flow=vec2(-.164*wind,.072*gust);
        #ifdef UNDERGROWTH
          float d=distance(root,cameraPosition);
          float reach=length(turn[1]);
          vec2 delta=root.xz-cameraPosition.xz;
          float push=1.-smoothstep(.19,.83,length(delta));
          p.xz+=bend*reach*(flow+push*.231*delta/max(.12,length(delta)));
          p.y-=bend*reach*(.028*abs(wind)+.142*push);
          p*=1.-smoothstep(17.,29.,d);
          float shade=.64+.27*abs(dot(n,sun))+.17*uv.y;
        #else
          if(uv.x>3.5)bend=(.75+uv.y*.86)*uStrength;
          p.xz+=flow*bend;
          p.y+=.036*gust*bend;
          float light=dot(n,sun);
          float shade=.58+.17*n.y+.38*smoothstep(-.12,.17,light);
          if(uv.y>.08)shade=.77+.27*abs(light)+.12*n.y;
        #endif
        float seed=fract(dot(root.xz,vec2(.187,.293)));
        wash=color*shade*mix(vec3(.82,.91,1.05),vec3(1.11,1.043,.86),seed);
        page=uv;
        vec4 worldPosition=modelMatrix*vec4(root+p,1.);
        world=worldPosition.xyz;
        vec3 transformedNormal=normalMatrix*n;
        #include <shadowmap_vertex>
        gl_Position=projectionMatrix*viewMatrix*worldPosition;
      }`,
    fragmentShader:`
      #include <common>
      #include <packing>
      uniform bool receiveShadow;
      ${penumbra}
      ${atmosphere}
      ${airlight}
      uniform vec3 sun;
      uniform float uClock;
      uniform sampler2D uLeaf;
      varying vec3 wash,world;
      varying vec2 page;
      void main(){
        vec4 leaf=vec4(1.);
        #ifndef UNDERGROWTH
          if(page.x>3.5){
            leaf=texture2D(uLeaf,page-vec2(4.,0.));
            if(leaf.a<.42)discard;
          }
        #endif
        float sh=islandShadow();
        vec3 light=mix(vec3(.324,.496,.673),vec3(1.174,1.066,.97),sh);
        vec3 c=wash*light;
        #ifdef UNDERGROWTH
          float w=max(.04,fwidth(page.x));
          float rib=1.-smoothstep(.0,.066+w,abs(page.x-.5));
          c+=c*vec3(.22,.17,.054)*rib*(1.-smoothstep(.12,.41,w));
        #else
          if(page.x>3.5){
            float sheen=dot(leaf.rgb,vec3(.41,.53,.06));
            c*=.614+1.26*sheen;
            c+=vec3(.24,.19,.104)*smoothstep(.32,.62,sheen)*(.3+.7*sh);
          }
          // Broken pools of pigment, carried by the same breeze as the crown.
          float marks=sin(dot(world.xz,vec2(4.3,3.7))+3.6*world.y+2.*sin(world.z*6.4))
                      +.53*cos(12.*world.x+19.*world.y);
          float fade=1.-smoothstep(.07,.32,length(fwidth(world)));
          c+=c*vec3(.112,.083,.047)*fade*(smoothstep(.16,.81,marks)-.4);
        #endif
        c*=mix(vec3(1.),mix(vec3(.55,.35,.55),vec3(1.24,.64,.43),sh),sunsetAmount());
        c=mix(c,c*mix(vec3(.073,.161,.335),vec3(.19,.355,.63),sh)+vec3(.003,.011,.024),nightAmount());
        c=cloudWash(c,world,sun,uClock,.36+.64*sh);
        gl_FragColor=vec4(islandAir(c,world,sun),1.);
        #include <colorspace_fragment>
      }`
  })
}
