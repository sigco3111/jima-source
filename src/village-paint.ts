import {Mesh,MeshLambertMaterial,type Material,type Object3D} from 'three'

// Mark only the finished architectural batches, before glaze() compiles the
// scene. Keeping names intact preserves material checks in the interaction
// and shadow passes. A later sweep over a house keeps a dedicated roof tag.
type Surface='VILLAGE_CEDAR'|'VILLAGE_ENAMEL'|'VILLAGE_ROOF'|'VILLAGE_SKYLINE'
const finishes=new WeakMap<Material,Surface>()
export function villageFinish(m:Material){return finishes.get(m)}
export function villagePaint(root:Object3D,finish?:'roof'|'skyline'){
  root.traverse(node=>{
    if(!(node instanceof Mesh))return
    const materials:Material[]=Array.isArray(node.material)?node.material:[node.material]
    for(const m of materials){
      if(!(m instanceof MeshLambertMaterial)||(m.name!=='paint'&&m.name!=='wood'))continue
      if(finish==='skyline')finishes.set(m,'VILLAGE_SKYLINE')
      else if(finish==='roof')finishes.set(m,'VILLAGE_ROOF')
      else if(!finishes.has(m))finishes.set(m,m.name==='wood'?'VILLAGE_CEDAR':'VILLAGE_ENAMEL')
    }
  })
}

// The broad strokes cross the finer common wash. Read pigment variation
// in the blue channel of the same dab, independently of its lightness.
// Keep both directions in building space, including on hinged shutters.
export const villagePigment=`
  vec2 lap=vec2(dot(vModelPoint,vec3(.81,.16,-.92)),dot(vModelPoint,vec3(-.27,1.41,-.43)));
  vec2 bath=texture2D(uPaint,lap*.119+vec2(.39,.12)).gb-vec2(.751,.439);
  float dye=clamp((bath.y-.936*bath.x)*10.,-.32,.32);
  float sweep=bath.x+.43*stroke+.23*fine;
  float feather=.012+min(.106,.68*fwidth(sweep));
  float stain=smoothstep(.011-feather,.043+feather,-sweep);
  float chalkEdge=smoothstep(.018-feather,.054+feather,sweep);
  float drying=stain*(1.-stain)*(.048/feather);
  float saltBrush=smoothstep(.017-feather,.082+feather,stroke+.78*fine);
  #ifdef VILLAGE_CEDAR
    // The curl and grain already follow the carpenter's long edge. Lay
    // broken honey and iron washes across the same growth lines.
    float springGrain=smoothstep(.066,.27,density)*fineFade;
    clay*=1.+.089*chalkEdge-.071*stain-.086*drying;
    diffuseColor.rgb*=vec3(1.075,1.062,.96)+springGrain*vec3(.016,.112,.138)
      +stain*vec3(-.034,.01,.13)+dye*vec3(-.19,.093,.32);
  #else
    clay=1.+.76*brush+.119*chalkEdge-.084*stain-.079*drying;
    // Blue slate and pale lime share a draw with mullions and fittings.
    // Pick out a warm metal plate by pigment, never by screen brightness.
    float brass=smoothstep(.29,.68,diffuseColor.r)*smoothstep(.1,.29,diffuseColor.g)
      *smoothstep(.063,.226,diffuseColor.g-diffuseColor.b)*(1.-smoothstep(.2,.39,diffuseColor.b));
    #ifdef VILLAGE_ROOF
      // The underside, window roses and ridge finials share this draw.
      float slate=smoothstep(.24,.58,N.y);
    #else
      float slate=smoothstep(.51,.76,N.y)*smoothstep(-.014,.036,diffuseColor.b-diffuseColor.r);
    #endif
    float lime=(1.-slate)*smoothstep(.18,.52,diffuseColor.g)*(1.-.8*brass);
    // Let the broad areas of lime breathe between the dense cedar grain.
    // Keep cool washes in the recesses, pale straw on the raised chalk.
    clay=mix(clay,1.+.48*brush+.072*chalkEdge-.056*stain-.052*drying,lime);
    diffuseColor.rgb*=1.+lime*(vec3(.084,.061,-.036)*chalkEdge+vec3(-.103,-.014,.143)*stain
      +vec3(-.17,.03,.32)*dye);
    diffuseColor.rgb*=1.+slate*(vec3(.045,.207,.254)*chalkEdge-vec3(.18,.11,.019)*stain
      +vec3(.14,-.31,-.29)*dye);
    // The two sides of a drying stroke must disappear together when it
    // spans less than a pixel. A plate is darker where it meets the next.
    vec2 penWidth=.011+.61*fwidth(vPage);
    float nib=penWidth.y;
    float lipY=vPage.y-.92-.19*sweep;
    float tileLip=brushedLine(lipY,.033,nib);
    float tileInk=brushedLine(lipY-.054,.017,nib);
    float eave=smoothstep(2.65,3.7,vModelPoint.y)*smoothstep(.57,.83,N.y);
    float visibleTile=max(slate,eave)*(1.-smoothstep(.046,.185,nib));
    // The lapped edge catches light over a broader blue-violet shadow.
    // Width follows the same UV derivative as the ink, even at grazing angles.
    float lapShadow=brushedLine(lipY+.823,.079,nib);
    diffuseColor.rgb*=1.+visibleTile*(tileLip*vec3(.72,.71,.51)*(.39+.61*chalkEdge)
      -tileInk*vec3(.51,.45,.39)-lapShadow*vec3(.28,.253,.124)*(.78+.22*stain));
    // Some panels are laid out in metres, others in normalized UVs.
    // Only the foot and left jamb consistently start at a real joint.
    float joint=min(vPage.x,vPage.y)+.073*sweep;
    float nibWall=max(penWidth.x,penWidth.y);
    float recess=lime*(1.-smoothstep(.02,.08,nibWall))*(.56+.44*stain);
    float runnel=brushedLine(joint-.017,.019,nibWall);
    float limeLip=brushedLine(joint-.043,.01,nibWall)*saltBrush;
    float damp=1.-smoothstep(.012,.13+nibWall,vPage.y+.17*sweep);
    diffuseColor.rgb*=1.+recess*(limeLip*vec3(.41,.29,.16)-runnel*vec3(.32,.22,.107)-damp*vec3(.19,.14,.073));
    // Worn edges of lacquer shutters and braces. An unbroken bright
    // border would look like a decal, especially on the distant batch.
    float lacquer=(1.-max(brass,lime))*(1.-slate)*(1.-smoothstep(.02,.057,nibWall));
    float wear=brushedLine(joint-.009,.008,nibWall)*lacquer*saltBrush;
  #endif
`

// Two sun planes over a cool reflected plane. Cast shadows, the moving
// cloud field, night colours, emissives and air perspective stay shared.
export const villageLight=`
  // Keep the broad sun cut independent of fibre normals. The fibre
  // relief itself uses screen derivatives, so differentiate the clean
  // surface here, never an already differentiated normal.
  float plane=dot(inverseTransformDirection(normal,viewMatrix),uSun)+.29*sweep;
  float planeBlur=.026+min(.18,.6*fwidth(plane));
  float high=smoothstep(.49-planeBlur,.56+planeBlur,plane);
  float sunward=smoothstep(-.06-planeBlur,.022+planeBlur,plane);
  float visibility=mix(sh,smoothstep(.19,.79,sh),.66);
  light=visibility*(.69*sunward+.31*high);
  // Open shade takes on a little of the reflected sky. Light from the
  // lane reaches the underside of the gallery and the lee of each step.
  float skyBounce=smoothstep(-.53,.76,N.y);
  dark=vec3(.331,.381,.571)+skyBounce*vec3(.078,.143,.177);
  dark+=vec3(.106,.045,.014)*smoothstep(.16,.67,-N.y);
  dark+=vec3(.068,.042,.02)*sunward;
  hi=vec3(1.176,1.066,.892);
  #ifdef VILLAGE_CEDAR
    dark+=vec3(.169,.038,-.051);
    hi+=vec3(.018,.058,.056);
  #else
    // Chalk bounces the open sky back into shaded doorways. Keep the
    // dark structure and the hardware distinct from the reflecting wall.
    dark+=lime*skyBounce*vec3(.109,.133,.094);
    dark-=slate*vec3(.048,.027,.012);
  #endif
`

// Taper ink on round silhouettes. Flat walls seen nearly edge-on must
// never turn into a dark sheet. The sun catches only short lifted marks.
export const villageEdge=`
  float bend=min(.32,fwidth(rim));
  float profileInk=smoothstep(.925-bend,.993,rim+.173*stroke)*smoothstep(.01,.067,bend);
  float rake=smoothstep(.64,.896,rim+.38*sweep)*light;
  outgoingLight+=vec3(.144,.109,.051)*rake*(.16+.84*chalkEdge);
  // Pigment on the sun side of a penumbra is warmer than either plane.
  // Shadow visibility is continuous, including at the shadow map edge.
  outgoingLight+=diffuseColor.rgb*vec3(.43,.177,.028)*(visibility*(1.-visibility))*sunward;
  #ifdef VILLAGE_CEDAR
    float gilded=relief*saltBrush*(.25+.75*springGrain);
    outgoingLight+=vec3(1.,.75,.41)*fibreLight*
      (relief*splinter*(.105+.197*light)+gilded*(.031+.072*light));
    outgoingLight*=1.-vec3(.21,.51,.48)*hollow*pigment;
  #else
    float sheen=brass*smoothstep(.043,.51,N.y+.41*rim+.29*sweep);
    outgoingLight+=vec3(.238,.182,.104)*sheen*(.28+.72*light)*(.46+.54*saltBrush);
    outgoingLight+=vec3(.157,.127,.076)*wear*(.45+.55*light);
    outgoingLight+=vec3(.094,.147,.167)*visibleTile*skyBounce*tileLip*(.21+.79*saltBrush)*(.38+.62*light);
  #endif
  outgoingLight*=1.-profileInk*vec3(.57,.62,.53);
  #if defined(VILLAGE_SKYLINE) && defined(USE_COLOR_ALPHA)
    // Distant windows and lanterns share the opaque wall draw. Their
    // light follows dusk before the common atmosphere and sea mist.
    float pane=clamp(1.-vColor.a,0.,1.);
    vec3 flame=mix(vec3(1.,.46,.096),vec3(.67,.81,.78),smoothstep(.13,.36,vColor.b));
    totalEmissiveRadiance+=flame*(pane*smoothstep(.37,.9,uHour));
    diffuseColor.a=1.;
  #elif defined(VILLAGE_ENAMEL) && defined(USE_COLOR_ALPHA)
    // Paper lanterns mark the open doors from dusk. Keep their folds
    // and the rib shadows even when the centres are bright.
    float wick=clamp(1.-vColor.a,0.,1.);
    vec3 flame=mix(vec3(1.24,.29,.029),vec3(1.51,.781,.236),wick*(1.-rim));
    totalEmissiveRadiance+=flame*wick*(.53+.47*vColor.r)*smoothstep(.32,.86,uHour);
    diffuseColor.a=1.;
  #endif
`
