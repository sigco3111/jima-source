import {random} from './math.ts'

// Nao traces the same strand twice. Lock the tideline, mast and branch
// together so the small silver trail appears on the second sheet alone.
const page=(label:string)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" role="img" aria-label="${label}" fill="none" stroke-linejoin="round" stroke-linecap="round">`
const row=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const wash=(id:string,a:string,b:string)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
const bloom=(id:string,c:string)=>`<radialGradient id="${id}"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
const star='M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8Z'
const track=`<g fill="#c7ffff">
  <path fill="#edffff" stroke="#20527c" stroke-width=".75" d="M104 82Q109 81 114 74Q116 69 124 70L130 65L130 59L133 62L136 60L137 64L142 66L140 68L136 69L134 74L135 79L138 81H134L130 75L127 81L128 82H124L126 75L121 74L119 80L121 82H117V76L113 82L115 83H110L114 77Q111 82 104 82Z"/>
  <path fill="#79cdea" d="M107 81L118 72L127 72L132 66L130 73L117 74Z"/><circle cx="135" cy="65" r=".7" fill="#102e4b"/>
  ${row(15,i=>`<path transform="translate(${61+i*3} ${Math.round(87+7*Math.sin(i*.28)+i%2*3)})" d="M-1.5 0Q0 -2 1.5 0Q0 2 -1.5 0M2 0v-.1" stroke="#edffff" stroke-width=".65"/>`)}
</g>`

function shore(key:string,night:boolean,glass=false){

  const ink=night?'#171c40':'#382d3d',gleam=night?'#d3fffc':'#fff9c4'
  const rand=random(199)
  return `<defs>
    ${wash(key+'Sky',night?'#101742':glass?'#412e64':'#158bb6',night?'#759fd1':glass?'#ffbc5c':'#fff3af')}
    ${wash(key+'Sea',night?'#1a7697':'#15859e',night?'#172050':'#92e9c9')}
    ${bloom(key+'Glow',night?'#77dfff':'#ffdf6a')}
  </defs>
  <path fill="url(#${key}Sky)" d="M-4 -46H204V58H-4Z"/>
  <circle cx="87" cy="${glass?40:26}" r="33" fill="url(#${key}Glow)"/>
  <circle cx="87" cy="${glass?40:26}" r="11" fill="${gleam}"/>
  <path fill="${gleam}" opacity=".5" d="M0 24Q7 15 14 21Q25 4 34 19Q43 17 48 24L69 26L3 26ZM63 32L92 30Q103 25 109 27Q122 13 127 28L164 30ZM67 14L102 13L80 15Z"/>
  ${night||glass?`<path fill="#bbfffb" d="${row(57,()=>`M${Math.floor(rand()*179)} ${Math.floor(rand()*68)-29}h1v1h-1Z`)}"/>`:''}
  <path stroke="${night?'#e5fbff':ink}" stroke-width="1.25" d="M42 12Q46 12 47 16Q49 11 52 11M53 20Q56 20 57 23Q58 19 61 19"/>
  <path fill="${night?'#3e6090':glass?'#ad5b66':'#68a8a5'}" d="M-3 32L14 37L20 43L31 42L49 32L58 34L70 42L77 45L89 44L99 37Q110 31 115 33L129 40L136 38L152 19L201 32V56H-3Z"/>
  <path fill="${night?'#243054':glass?'#5e3a59':'#2b6572'}" d="M-2 29Q13 35 20 47L31 48L45 42L56 45L71 52L82 51L89 48L96 51L118 44L134 36L139 38L163 39L203 30V55H-2Z"/>
  <path fill="${gleam}" opacity=".24" d="M0 30L41 31L33 30L54 30L13 27ZM34 40L47 33L53 33L49 36L51 36ZM93 42L106 36L104 38L114 34L110 36L126 41L131 40L117 44L110 40ZM21 48L37 46L31 49L10 50L13 49ZM54 50L66 50L75 52L91 51L97 52L56 52Z"/>
  <path fill="url(#${key}Sea)" d="M0 53H200V112H0Z"/>
  <path fill="#b5ffed" opacity=".67" d="${row(44,()=>`M${Math.round(rand()*190)} ${54+Math.round(rand()*25)}l${2+Math.round(rand()*9)} -1l-4 1.7Z`)}"/>
  <path fill="${gleam}" d="M71 54H103L84 56ZM84 57H99L80 59ZM74 61L96 60L85 62ZM80 65L99 63L88 65ZM69 67H87L78 68ZM85 70L101 68L88 71ZM77 73H91L83 74Z"/>
  <path fill="${night?'#283656':glass?'#212448':'#e4ab68'}" d="M0 74Q25 75 41 80Q64 92 94 78Q121 68 136 68L200 57V147H0Z"/>
  <path stroke="${gleam}" stroke-width="1.8" d="M0 74Q25 75 41 80Q64 92 94 78Q121 68 136 68L200 57"/>
  <path fill="${night?'#3f6385':glass?'#643d5f':'#ffe599'}" d="M0 80Q28 79 47 89T95 85Q134 69 174 72L133 77Q105 81 79 96L49 94L35 88Z"/>
  <path fill="${night?'#a1fafa':'#803431'}" opacity=".39" d="${row(47,()=>`M${Math.round(rand()*185)} ${89+Math.round(rand()*22)}l3 -.7l1 1Z`)}"/>
  <g transform="${glass?'translate(33 17) scale(.76)':'translate(0 0)'}">
    <path fill="#141831" opacity=".32" d="M4 82Q9 76 70 79L60 84L14 85Z"/>
    <path stroke="${ink}" stroke-width="1.5" d="M29 32L37 76M26 39L50 49M31 41L13 66M31 41L60 68"/>
    <path stroke="${ink}" stroke-width=".85" fill="${night?'#7664a3':'#e7492a'}" d="M29 33Q34 28 42 32L39 34L44 36L30 37Z"/>
    <path stroke="${ink}" stroke-width=".75" fill="${night?'#97b0d0':'#ffedab'}" d="M33 42L49 49L45 51L47 56L42 55L41 60Q38 57 36 61ZM29 44Q26 57 32 63L25 62L18 64Z"/>
    <path fill="${night?'#6577ab':'#e29746'}" d="M37 44L40 54L47 56L44 48Z"/>
    <path stroke="${ink}" stroke-width="1.2" fill="${ink}" d="M7 63Q33 71 65 67L58 79Q31 86 13 76Z"/>
    <path stroke="${night?'#516998':'#b66437'}" stroke-width="2.6" d="M11 67Q31 74 62 71M15 74Q34 81 58 76"/>
    <path stroke="${gleam}" stroke-width="1.3" d="M8 64Q29 70 64 67"/>
    <path stroke="${gleam}" stroke-width="1.1" stroke-dasharray=".3 4" d="M14 68Q33 74 58 71"/>
  </g>
  <g transform="${glass?'translate(22 10) scale(.82)':'translate(0 0)'}">
    <path fill="${ink}" d="M200 82Q167 75 191 0H174Q178 38 144 25L132 21Q137 36 165 35Q176 59 149 75Q178 69 200 85Z"/>
    <path stroke="#d69765" stroke-width="1.7" opacity=".5" d="M159 70Q175 59 168 33L153 32M184 72L180 64"/>
    <path stroke="${ink}" stroke-width="1.9" d="M151 30V43"/>
    <path stroke="${ink}" stroke-width="1.7" fill="${ink}" d="M145 44L151 40L157 44ZM147 45H155V56H147ZM149 58H153"/>
    <path fill="${glass?'#ffe273':'#cd956f'}" d="M148 46H150V55H148ZM152 46H154V55H152Z"/>
    <path fill="${night?'#132048':'#164959'}" d="M116 20Q114 12 127 9Q127 1 139 1L147 -44H200V26Q193 32 182 23Q179 30 163 27Q159 33 144 28Q137 30 130 24Q118 28 116 20Z"/>
    <path fill="${night?'#284773':'#307565'}" d="M118 21Q121 10 128 14Q138 3 142 11Q146 3 153 6Q157 2 172 0L200 -4V17L194 13L189 15L190 9Q184 11 183 5L169 14L172 9Q159 19 152 15L145 19L145 14L137 20L136 17L127 22Z"/>
    <path fill="${night?'#6294ae':'#bfca5c'}" d="M124 16L129 15L124 18ZM136 10L142 8L139 11ZM144 24L150 20L147 24ZM151 18L157 20L152 20ZM165 12L169 7L170 10ZM174 5L180 2L177 5ZM190 17L194 15L193 18Z"/>
  </g>
  ${glass?`<circle cx="146" cy="51" r="15" fill="url(#jlm-shine)"/><path fill="#fff9d2" d="M143 47H145V55H143ZM147 47H149V55H147Z"/>`:''}
  ${night||glass?`<circle fill="url(#${key}Glow)" cx="127" cy="75" r="25"/>${track}`:''}
  <path fill="${night?'#91d2df':'#fff5b5'}" opacity=".67" d="M3 78Q17 76 25 79L10 79ZM68 90L100 79L90 84ZM117 75L134 72L140 73L124 74ZM24 89L31 91L37 90L34 92ZM148 81L173 78L153 82L157 80ZM88 103L108 99L91 104L78 105Z"/>
  <path fill="#18283b" opacity=".4" d="M0 93L17 110L15 99L23 109L21 105L48 114L183 116L199 80L188 86L192 77L175 95L199 50L200 140H0Z"/>
  `
}

const walkers=`<ellipse cx="87" cy="79" rx="35" ry="17" fill="url(#jlm-bLamp)" opacity=".74"/>
  <path stroke="#08172e" stroke-width="1.7" stroke-dasharray="1 3" d="M21 88Q42 88 58 95M31 94L52 99M33 92L53 96M46 99L57 102M44 90L54 94"/>
  <g fill="#151932" stroke="#151932">
  ${[.87,.54,.96,.82,.69].map((size,i)=>`<g transform="translate(${65+i*9} ${[89,87,85,82,80][i]}) scale(${size})">
    <circle cx=".5" cy="-14" r="2.6"/>
    <path d="M-2 -11Q2 -13 3 -10L4 -4H-3Z"/>
    <path stroke-width="1.6" d="M-1 -5L-3 0H-2M1 -4L3 0H4M3 -9L5 -7H6"/>
    <path fill="${i%2?'#fa6a35':'#ffbf5a'}" stroke="none" d="M2 -12L-8 -13L-5 -11L-8 -10H2Z"/>
  </g>`).join('')}
</g>`
function print(night:boolean,id:string,paired=false){
  return `<path fill="#4f3427" opacity=".21" d="M-9 -5L210 -3L208 130L-6 128Z"/>
  <path stroke="#694029" stroke-width="1.7" fill="#faedc9" d="M-8 -9L66 -8L177 -10L209 -9L208 125L33 124L-8 125Z"/>
  <path stroke="#a3693c" stroke-width=".8" d="M-5 122L13 121M171 -7L207 -6L206 15M-7 41L-6 3"/>
  <clipPath id="${id}Edge"><path d="M0 1L147 -1L200 0L199 112L61 111L0 112Z"/></clipPath>
  <g clip-path="url(#${id}Edge)">
    ${shore(id,night)}
    ${paired&&night?`${walkers}<circle cx="151" cy="50" r="16" fill="url(#${id}Lamp)"/><path fill="#fffbd1" d="M148 46H150V55H148ZM152 46H154V55H152Z"/>`:''}
    <path fill="#fffbe1" opacity=".12" d="M0 49L48 0H70L0 77ZM0 89L84 0H90L0 98ZM112 112L200 33V60L143 112Z"/>
  </g>
  <path stroke="#613a2b" stroke-width="1.5" d="M0 1L147 -1L200 0L199 112L61 111L0 112Z"/>
  <path stroke="#926242" stroke-width=".9" d="M0 -2L84 -2M-3 0V58M201 59L202 105M146 115L197 115"/>
  <path stroke="#b08252" stroke-width="1" d="M93 118H109M101 115L104 118L101 121L98 118Z"/>
  ${night?'<path fill="#36526e" d="M192 114Q190 120 196 119Q192 124 189 119Q188 116 192 114Z"/>':'<circle cx="192" cy="118" r="3" fill="#e48d2c" stroke="#a74f27"/>'}`
}
const curls=`<path fill="#40948a" opacity=".25" d="M10 120L60 85L27 102L72 71L57 73L110 45L289 24L274 39L344 23L326 41L358 29L290 89L341 84L299 150L311 156L186 215L198 194L110 231L99 220L63 231L91 207L19 228L46 206L1 215L42 184Z"/>
  <path stroke="#318588" stroke-width="1.8" d="M14 207L41 195M30 214L79 197M76 222L92 215M279 33L328 18M323 27L349 16"/>
  <path fill="#edab43" stroke="#ad592f" stroke-width="1.1" d="M318 34Q319 54 334 54Q319 57 318 74Q315 57 302 54Q315 52 318 34ZM46 172Q47 188 59 189Q47 190 46 206Q45 190 33 189Q45 188 46 172Z"/>
  <path stroke="#a55a38" stroke-width="1.3" d="M305 41L308 44M327 45L332 39M332 67L327 62M291 65L297 61M36 180L30 174M57 198L61 203"/>`
export const dayArt=page('The empty boat in sunlight')+curls+`<g transform="translate(45 49) rotate(-6 100 57) scale(1.32)">${print(false,'jlm-noon')}</g></svg>`
export const nightArt=page('Moonlit tracks leading away from the boat')+curls+`<g transform="translate(52 37) rotate(5 100 57) scale(1.32)">${print(true,'jlm-dusk')}</g></svg>`
export const printsArt=page('Two prints of the same shore. Footprints wind inland after the silver wolf.')+curls+`<defs>${bloom('jlm-bLamp','#ffba31')}</defs>
  <g transform="translate(22 26) rotate(-7 100 57)">${print(false,'jlm-a',true)}</g>
  <g transform="translate(125 95) rotate(7 100 57)">${print(true,'jlm-b',true)}</g>
  <g transform="rotate(-13 47 27)" stroke-width="5" stroke="#77402b">
    <path id="jlm-clip" d="M57 33V21C57 7 38 7 38 21V54C38 64 51 64 51 54V29C51 23 44 23 44 29V49"/>
    <use href="#jlm-clip" stroke="#e39847" stroke-width="2.8"/><use href="#jlm-clip" transform="translate(-.6 -.5)" stroke="#ffe6a1" stroke-width="1"/>
  </g></svg>`


// The blue enamel bezel has eight stops. Three silver stars shine
// through the brass rings above the little boat and the wolf.
export const lanternArt=page('The watch lantern with both plates fitted, lit by a storm')+`
  <defs>
    ${wash('jlm-gold','#ffe695','#b95523')}
    ${bloom('jlm-shine','#fff59a')}
    ${bloom('jlm-sea','#8cf7ff')}
    <clipPath id="jlm-glass"><circle cx="180" cy="97" r="69"/></clipPath>
  </defs>
  <g opacity=".3" fill="#37608a">
    <path d="M6 83L62 40L58 52L99 28L97 38L176 8L273 26L264 32L302 27L285 43L343 36L319 57L354 52L330 76L348 73L313 103L350 94L311 146L332 131L312 172L280 170L288 178L234 204L233 193L130 217L145 204L54 224L84 199L8 211L43 187L5 191L35 161L2 167L40 134L18 139L42 116L0 125L31 100L8 105L50 68Z"/>
  </g>
  <path fill="#264466" opacity=".82" d="M15 91Q23 66 49 72Q58 47 83 54Q104 30 134 39Q209 13 266 55Q294 38 306 62Q323 61 335 75L307 84L319 88L280 97L326 96Q311 118 282 117L314 125L258 154L269 174L146 197L86 182L45 199L56 185L28 178L49 143L27 149L47 125L28 127L62 92Z"/>
  <path fill="#162b50" d="M33 93Q51 57 88 74Q95 50 119 63L241 57Q286 46 287 74Q310 66 319 76L289 82L304 88L273 94L304 90L264 151L199 169L69 178L97 154L46 171L58 155L36 157L78 120L33 128L57 111L48 108L88 86Z"/>
  <path fill="#89d6d6" opacity=".77" d="M18 88Q24 69 47 72Q51 52 77 52Q43 60 52 82Q28 75 18 88ZM270 53Q293 38 306 61Q332 61 338 77Q314 56 299 69Q297 50 270 53ZM33 163L47 141L3 168ZM253 172L348 108L298 154Z"/>
  <path fill="#8ab2c2" opacity=".61" d="M0 107L10 98L8 101L29 85L44 81L39 85L31 91L27 97L24 94ZM45 65Q34 59 8 78Q34 55 61 57L50 60ZM249 47Q308 19 339 47L329 45Q312 35 287 42L290 38ZM272 134L338 107L330 114L353 102L341 115L274 142L292 130ZM51 206L99 177L81 194L89 193L80 200L90 197Z"/>
  <path stroke="#a3dee1" stroke-width="1.8" opacity=".87" d="M17 181L50 168M37 166L65 146M65 156L83 139M77 163L88 152M59 113L84 93M295 143L338 116M305 161L315 150M306 56L338 40M45 62L89 39"/>
  <path fill="#e6ffff" d="M86 59L54 104L68 100L22 161L50 114L36 120ZM301 84L314 82L291 113L309 103L275 147L294 117L278 122Z"/>
  <path stroke="#c3f9ff" stroke-width="1.3" d="M64 80L49 90L40 89L27 99M43 129L44 148L31 162M301 101L320 96L324 93L337 93"/>
  <path stroke="#3f7891" stroke-width="1.6" d="M11 74L33 61M17 64L49 43M56 47L78 33M289 183L313 162M296 185L349 133M345 121L356 110M35 220L63 212"/>
  ${row(34,i=>`<rect transform="translate(${(i%2?256:22)+((23*i)%74)} ${49+(37*i)%145}) rotate(28)" width="${i%4+2}" height="${i%4+2}" opacity="${i%3?.74:1}" fill="${i%5?'#95f9ff':'#ffe996'}" stroke="#317d96" stroke-width=".6"/>`)}
  <circle cx="180" cy="101" r="85" stroke="#5c2e29" stroke-width="2.8" fill="#a4512b"/>
  <circle cx="180" cy="97" r="85" stroke="#6c392a" stroke-width="2" fill="url(#jlm-gold)"/>
  <circle cx="180" cy="97" r="81" stroke="#7b3c20" stroke-width="1.7" fill="#183351"/>
  <circle cx="180" cy="97" r="80" stroke="#ffe684" stroke-width="1.3"/>
  <circle cx="180" cy="97" r="76" stroke="#3b7581" stroke-width="3.9" stroke-dasharray="1.3 6.16"/>
  <circle cx="180" cy="97" r="71" stroke="url(#jlm-gold)" stroke-width="4.8"/>
  <g clip-path="url(#jlm-glass)">
    <g transform="translate(76 40) scale(1.04 1.19)">${shore('jlm-twilight',false,true)}</g>
    <circle cx="180" cy="97" r="68" stroke="#16223e" stroke-width="7" opacity=".41"/>
    <path fill="#fff2d2" opacity=".14" d="M114 85L186 24H205L110 111ZM119 132L230 45L219 42L108 126ZM152 153L248 70L244 64L147 147Z"/>
    ${[[143,73],[175,47],[215,60]].map(([x,y])=>`<g transform="translate(${x} ${y})">
      <circle r="20" fill="url(#jlm-sea)" opacity=".82"/>
      <circle r="7.5" stroke="#fff3ac" stroke-width="2.3" fill="#3c7898"/><path d="${star}" fill="#eeffff"/>
    </g>`).join('')}
  </g>
  <circle cx="180" cy="97" r="69.5" stroke="#fff4bc" stroke-width="1.4"/>
  ${row(8,i=>`<g transform="rotate(${i*45} 180 97)">
    <path fill="#f5ba54" stroke="#964727" d="M180 15L184 21L180 26L176 21Z"/>
    <path fill="#fff8cb" d="M180 16L180 24L177 21Z"/>
    <g transform="rotate(22.5 180 97)"><circle cx="180" cy="14.4" r="1.75" fill="#6e402e"/><path stroke="#ffe798" stroke-width=".8" d="M179 15L181 14"/></g>
  </g>`)}
  <path fill="url(#jlm-gold)" stroke="#713827" stroke-width="1.7" d="M157 19L171 12L177 4L183 4L189 12L203 18L187 16L180 24L172 16Z"/>
  <path fill="#ffe99f" stroke="#243853" stroke-width="2" d="M180 6L184 13L180 21L176 13Z"/>
  <path stroke="#fff5ca" stroke-width="1.6" d="M98 100Q97 62 128 32M217 22Q248 37 259 71M123 157Q136 169 149 173M260 112Q258 125 251 137"/>
  <path fill="#d85332" stroke="#7c3927" stroke-width="1.5" d="M177 214L183 214Q187 227 199 226L194 236L188 233L190 237Q176 232 177 214Z"/>
  <path stroke="#ffad53" stroke-width="1.55" d="M180 219Q181 228 187 233M182 219L193 230"/>
  <circle cx="180" cy="196" r="15" stroke="#63322d" stroke-width="9"/>
  <circle cx="180" cy="196" r="15" stroke="url(#jlm-gold)" stroke-width="6"/>
  <path stroke="#fffab9" stroke-width="1.8" d="M166 198Q163 187 174 183M195 200L191 207"/>
  <path fill="#f4913e" stroke="#683520" stroke-width="1.6" d="M174 211L186 210L186 217L174 218Z"/>
  <circle cx="180" cy="180" r="6.7" fill="#c94826" stroke="#6e3526" stroke-width="1.7"/>
  <circle cx="178" cy="177.5" r="2.2" fill="#fff4c5"/>
  <circle cx="111" cy="52" r="25" fill="url(#jlm-shine)" opacity=".85"/>
  <path fill="#fffac7" d="M111 36Q112 51 124 52Q112 54 111 69Q110 54 98 52Q110 50 111 36ZM249 126Q250 136 259 138Q250 139 249 150Q248 139 239 138Q248 136 249 126Z"/>
</svg>`
