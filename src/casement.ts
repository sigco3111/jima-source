import {DoubleSide,MeshBasicMaterial,type Texture} from 'three'
import {skyPhase} from './atmosphere.ts'

// The sashes of occupied homes have through views. The glass is drawn
// once, with a much fainter return on the inside of the same triangle.
export class CasementGlass extends MeshBasicMaterial {
  constructor(){
    super({vertexColors:true,side:DoubleSide,transparent:true,
      opacity:.17,depthWrite:false,forceSinglePass:true})
    this.name='Haven window glass'
  }
}

const varyings=`
varying vec2 paneUV;
varying vec3 panePosition, paneNormal;
`

// One sample from the painted sky already on the dome. The reflection
// follows the eye, while the bow of the glass stays fixed in its frame.
// No reflection camera, render target, or transparent glint overlay.
export function silverGlass(material:MeshBasicMaterial,sky:Texture){
  material.customProgramCacheKey=()=> 'haven-glass'
  material.onBeforeCompile=shader=>{
    shader.uniforms.uPaneSky={value:sky}
    shader.uniforms.uPhase=skyPhase
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      paneUV=uv;
      panePosition=(modelMatrix*vec4(position,1.)).xyz;
      paneNormal=normalize(mat3(modelMatrix)*normal);
    `)
    shader.fragmentShader=varyings+`
      uniform sampler2D uPaneSky;
      uniform float uPhase;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 look=normalize(cameraPosition-panePosition);
      vec3 ray=reflect(-look,paneNormal);
      float edge=1.-abs(dot(look,paneNormal));
      float night=smoothstep(.55,.98,uPhase);
      float dusk=smoothstep(.09,.54,uPhase)*(1.-night);
      vec2 page=vec2(.47+.31*ray.x-.17*ray.z,.17+.7*ray.y);
      page+=.012*sin(paneUV*6.283);
      vec3 cloud=texture2D(uPaneSky,clamp(page,.01,.99)).rgb;
      float sky=smoothstep(-.11,.38,ray.y+.04*paneUV.y);
      vec3 air=mix(vec3(.052,.163,.192),mix(vec3(.086,.343,.577),cloud,.72),sky);
      air=mix(air,vec3(.86,.379,.159)+cloud*.21,.78*dusk);
      air=mix(air,vec3(.023,.048,.118)+cloud*.09,night);
      // A broken pair of bright cuts on the cylinder glass, softened
      // before they become narrower than a screen pixel.
      float cut=paneUV.x-.38*paneUV.y+.4*dot(ray.xz,vec2(.73,.49));
      float blur=.003+fwidth(cut);
      float shine=1.-smoothstep(.012,.017+blur,abs(cut-.22));
      shine+=.6*(1.-smoothstep(.002,.006+blur,abs(cut-.26)));
      shine*=.015/(.015+blur)*smoothstep(.07,.76,paneUV.y);
      float facing=gl_FrontFacing?1.:.14;
      float veil=facing*(.21+.17*sky+.32*edge*edge);
      float lamp=1.-.56*smoothstep(.16,.68,abs(paneUV.x-.44)+.47*paneUV.y);
      vec3 linen=vec3(1.,.468,.13)*lamp;
      vec3 backing=mix(.28*diffuseColor.rgb+.72*air,linen,.79*night);
      float flash=facing*shine*(1.-.76*night);
      outgoingLight=backing+flash*vec3(.71,.87,.91);
      diffuseColor.a=min(.78,opacity*.45+veil+.24*flash);
      #include <opaque_fragment>
    `)
  }
}
