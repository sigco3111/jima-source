import residents from './haven-folk.json' with {type:'json'}
import type {Look} from './recipe.ts'

// Signed creator dials below are written as whole points for editing.
// Stature moves the entire rig. Breadth and weight are sculpted locally.
type Frame=[body:0|1|2,height:number,rise:number,build:number,fullness:number,muscle:number]
type Face=[face:4|5|6|7,skin:number,eyes:number,jaw:number,nose:number,lips:number]
type Cut=[hair:number,colour:number,accent:0|1|2|3,bangs:number,sweep:number,length:number,wave:number]
type Outfit=[cut:6|7|8|9,cloth:number,trim:number]
type Design=[Frame,Face,Cut,Outfit,Partial<Look>?]

// Family traits recur in the shape of the bridge, jaw and cheeks even
// when a parent and child choose very different cuts. Spouses keep their
// own features. The colours of a household's work cross those boundaries.
const reed={nostrils:.16,chinWidth:-.21,chin:.26}
const citrus={cheek:.35,chinWidth:.41,nostrils:-.14}
const beacon={chin:.32,chinWidth:-.26}
const seed={chin:.09,chinWidth:.22}
const mill={chinWidth:.47,nostrils:.39,chin:-.17}
const bough={nostrils:-.38,chin:.42,chinWidth:.17}
const bronze={chinWidth:-.37,nostrils:.41}

const designs:Record<string,Design>={
  // Reed mats, net twine and the dye beds
  Kinu: [[2,94,38,23,43,-36],[6,0xc58561,0x4f684e,9,25,-32],[5,0xcac1af,1,11,-72,-25,25],[6,0xcca967,0x644a65],{...reed,slope:.41}],
  Yohei:[[1,98,57,47,4,62],[7,0xa96142,0x4f684e,49,31,-12],[6,0x453635,0,0,66,-64,12],[9,0x356864,0xe3bd79],{...reed,forearm:.54}],
  Haru: [[0,102,67,5,26,13],[4,0xdf9967,0x653b27,-24,-12,29],[8,0x342435,3,0,-41,24,55],[6,0x813858,0x739787],{waist:.21,cheek:.31}],
  Sora: [[1,101,91,-54,-37,17],[5,0xc67f55,0x653b27,-21,7,13],[9,0x292536,0,6,-56,13,81],[9,0x439498,0xe7b948],{...reed,calf:.41}],

  // Orchard rind, blossom and honey
  Masa: [[1,97,47,59,66,16],[7,0xae6642,0x4d3528,36,4,-29],[7,0x7f7165,0,0,0,0,0],[7,0x826837,0xf3c168],{...citrus,waist:.54}],
  Ume:  [[2,96,58,19,49,-8],[7,0xe6aa7d,0x7d5528,-10,-29,14],[11,0x89756b,1,0,22,1,26],[6,0xce622e,0x306757],{chin:-.3,cheek:.44}],
  Yori: [[0,104,88,-21,-13,32],[4,0xd4915a,0x7d5528,13,-22,22],[12,0x613622,2,10,-62,-9,48],[9,0xe4a936,0xffedbc],{...citrus,arms:.19}],

  // Wet shell inlay and tarred timber
  Sena: [[2,101,78,-32,-25,-7],[6,0x89533d,0x418a84,-14,-6,44],[11,0x262234,3,12,-83,54,20],[8,0x3d7188,0xf3dec5],{cheek:-.19,chinWidth:-.31}],
  Ryo:  [[1,106,64,44,-13,68],[5,0xd89361,0x52332a,63,29,3],[6,0x663528,0,0,-38,-72,-38],[7,0x6a4332,0x9ac0b0],{deltoid:.54,forearm:.61}],

  // Silver fog, lantern glass and storm brass
  Fumi: [[0,91,42,-12,5,-42],[7,0xd49a73,0x59717a,17,38,-43],[8,0xdcd8cc,1,0,49,-19,29],[6,0xc8905c,0x596b88],{...beacon,slope:.47}],
  Taku: [[1,99,43,36,36,33],[7,0xb6734b,0x59717a,22,38,-14],[9,0x54464a,0,0,69,38,22],[7,0x29466b,0xe8ba67],{...beacon,shoulders:.45}],
  Chika:[[0,105,74,-33,-16,8],[6,0xeab387,0x6e523a,-13,-27,18],[5,0x633f32,1,12,-28,17,61],[7,0xb8662a,0xf9cc75],{chin:.04,shoulders:-.19}],
  Jiro: [[1,103,84,-25,-39,6],[5,0xda9560,0x59717a,-11,38,9],[6,0x312434,3,9,82,31,-21],[9,0x8caaa9,0x314664],{...beacon,cheek:-.29}],

  // Seed archive and spring rows
  Asa:  [[0,98,44,4,9,-15],[4,0xa25b41,0x745e32,28,-31,-8],[10,0x71616a,1,11,54,-66,-21],[7,0x493754,0xd6a467],{...seed,slope:.29}],
  Jin:  [[1,107,83,-29,-31,14],[5,0x7c4837,0x513730,31,43,-32],[6,0x97908b,0,0,-56,-23,29],[7,0x465f45,0xd1b169],{arms:.36,chin:.35}],
  Mei:  [[2,99,81,-41,-33,21],[6,0x99563b,0x745e32,8,-31,33],[5,0x2c1f25,2,10,-49,20,41],[6,0x95a654,0x295951],{...seed,thigh:.22}],

  // Clay slip and blue glaze
  Shun: [[1,95,47,14,41,19],[7,0xce835b,0x493729,12,-17,14],[8,0x3f2d2c,0,6,27,-42,4],[6,0xb26048,0x4e7479],{forearm:.49,waist:.51}],
  Ami:  [[0,102,66,31,18,32],[7,0xd69967,0x536a43,-22,11,24],[11,0x783b2c,3,0,25,9,-16],[6,0x265c84,0xf2bb6d],{cheek:.08,chinWidth:-.29}],

  // Millstone grey and warm loaves
  Gen:  [[1,97,39,18,29,-27],[7,0xaa6646,0x433728,33,31,-35],[6,0xdbd4c5,1,0,-29,-41,71],[7,0x44545d,0xd47438],{...mill,slope:.52}],
  Maki: [[0,96,56,39,53,14],[4,0xba7753,0x433728,17,1,12],[5,0x483a32,0,0,39,-20,-46],[6,0xac5339,0xfae2b2],{...mill,upperArm:.44}],
  Kota: [[1,105,48,62,44,43],[5,0xd79961,0x775239,61,-32,-6],[7,0x433730,1,0,0,0,0],[7,0x96775b,0x324651],{ribcage:.54,thigh:.57}],
  Ena:  [[0,99,86,-23,-9,14],[6,0xd68d63,0x775239,-26,-23,21],[12,0x87432b,0,11,67,29,48],[8,0xd7915b,0x71413a],{...mill,cheek:.38}],

  // Three siblings among the living boughs
  Riku: [[1,109,87,25,-24,63],[7,0xa5654b,0x55673a,52,11,-13],[9,0x2e2531,0,0,-81,-37,28],[9,0x345145,0xf0b16a],{...bough,arms:.34}],
  Sumire:[[0,105,78,-14,7,18],[4,0xb37253,0x55673a,13,8,17],[14,0x462b35,2,11,51,29,23],[8,0x954968,0xffcd88],{...bough,pelvis:.41}],
  Iori: [[1,96,49,-7,19,16],[5,0xac6346,0x695437,28,18,9],[6,0x382632,1,0,32,37,37],[7,0x825634,0x7dbf99],{...bough,calf:.33}],

  // Indigo maps and red bookcloth
  Yuna: [[0,99,79,-16,-13,3],[7,0xe8ad86,0x755138,-22,24,17],[11,0x333048,0,10,-52,-39,77],[9,0x3e5489,0xf9e0c0],{chin:.47,cheek:-.22}],
  Eiji: [[1,101,63,4,11,-18],[5,0xc4815b,0x414038,19,-33,28],[8,0x473439,1,9,-51,-21,-18],[7,0x81383c,0xc69b57],{chinWidth:-.31}],

  // Bell metal, verdigris and fired clay
  Tomo: [[1,102,55,-16,-7,-21],[5,0xd79868,0x805934,15,42,-32],[6,0xa29686,1,9,-64,48,-9],[7,0x416a67,0xe9b457],{...bronze,slope:.45}],
  Rei:  [[2,97,56,12,22,22],[7,0xe6a173,0x805934,-12,42,13],[8,0x48272c,3,5,-46,24,16],[6,0x87402d,0x4e938e],{...bronze,forearm:.36}],
  Ken:  [[1,104,67,48,8,55],[7,0xce8256,0x6f4629,39,42,17],[9,0x58332b,0,0,52,-39,-63],[7,0x40505c,0xdc7c45],{...bronze,shoulders:.53}],

  // Tide ledger and turtle shell
  Minato:[[1,102,82,-12,-22,39],[5,0x804f3d,0x754426,-13,39,41],[9,0x251f2d,0,6,-17,34,73],[9,0x467481,0xf0d28b],{arms:.29,chinWidth:.22}],
  Hana: [[0,104,71,-19,-7,9],[6,0xc47b5d,0x44665e,-8,17,26],[13,0x2a2231,1,0,-38,-26,34],[7,0x344956,0x96ceb8],{ribcage:.11,chin:-.29}],

  // Tea garden and hillside orchard
  Yuki: [[2,97,48,27,31,-24],[4,0xe1a37a,0x6c5431,17,32,-21],[5,0xa89a89,3,0,52,-44,12],[6,0x6e8253,0xe4a14a],{waist:.37,chin:.34}],
  Goro: [[1,101,56,34,22,34],[7,0x91583f,0x433229,59,16,-23],[9,0xbeb2a1,0,0,47,-27,-5],[6,0xa7a55f,0xb26b39],{slope:.36,cheek:-.27}],
  Kaede:[[0,98,75,-8,9,22],[6,0xd19566,0x476038,12,-7,18],[10,0x533338,3,5,36,19,72],[8,0x55703d,0xe9c46a],{chinWidth:.29,forearm:.31}],
  Akio: [[1,106,86,-23,-32,-7],[5,0xb4714d,0x5e5556,16,52,-25],[6,0x3c3443,1,0,-69,55,-19],[7,0x3e365b,0xeabe74],{chin:.43,cheek:-.31}]
}

// Bake small numeric recipes once. Hair generation, geometry and actor
// animation remain in the existing character pipeline and its level of detail.
const looks:Look[]=residents.map(({name,age})=>{
  const [frame,portrait,cut,clothes,details]=designs[name]
  const [body,height,rise,build,fullness,muscle]=frame
  const [face,skin,eyes,jaw,nose,lips]=portrait
  const [hair,hairColor,accessory,bangs,sweep,length,wave]=cut
  const [outfit,cloth,trim]=clothes
  const mature=Math.max(0,(age-40)/40)
  return {
    body,height:height/100,rise:rise/100,width:1+build*.00069,
    build:build/100,fullness:fullness/100,muscle:muscle/100,
    shoulders:.004*build+.0037*muscle,slope:.36*mature-.002*muscle,
    ribcage:.004*build,pelvis:fullness*.0037,waist:fullness*.007,
    upperArm:.003*muscle+.002*fullness,forearm:.004*muscle,
    thigh:.003*build+.003*muscle,calf:.004*muscle,
    face,skin,eyes,jaw:jaw/100,nose:nose/100,lips:lips/100,
    cheek:.005*fullness-.31*mature,chin:.18*mature,
    hair,hairColor,accessory,bangs,sweep:sweep/100,length:length/100,wave:wave/100,
    fringe:hair===7?0:-.23*mature-.001*wave,
    outfit,cloth,trim,...details
  }
})

export function folkLook(index:number):Look{
  if(!Number.isInteger(index)||!looks[index])throw new RangeError('Invalid Haven resident')
  return {...looks[index]}
}
