// A pair of field sketches. The amber acorn inside the key's open bow
// shares its shape with the little fallen acorns beside the jade dial.
const acorn = (jewel:boolean) => `
  <g stroke-width="1.9" stroke="#683624">
    <path fill="${jewel?'#d56b1d':'#a45125'}" d="M-20 -6C-25 12 -13 29 -4 32Q1 40 4 33Q18 27 21 8Q24 -9 16 -14Z"/>
    <g stroke="none">
      <path fill="${jewel?'#ffb92c':'#e69847'}" d="M-19 -3Q-20 23 -2 29Q12 27 16 7L14 -4Z"/>
      <path fill="${jewel?'#ffa017':'#c96e2c'}" d="M-6 17L-1 6L8 5L4 9L11 7L13 14L7 23L7 17Q1 24 -6 24Z"/>
      <path fill="#793126" opacity=".66" d="M-20 -4L18 -9Q24 -6 18 9L14 16L14 9L8 11L8 7L-3 6L-15 5L-18 2Z"/>
      <path fill="#ffdb73" d="M-18 4L-7 7Q-14 15 -6 23L-13 20L-16 15L-14 17ZM-5 27L0 29L10 24L3 31Z"/>
      <path fill="#fff6c7" d="M-15 9Q-13 5 -10 9Q-12 18 -15 15Z"/>
      <path fill="#b53e16" d="M11 20Q17 17 19 10L16 21L7 29Z"/>
    </g>
    <path stroke-width="1.15" d="M-16 19Q-11 26 -6 28M-13 10L-12 13M6 30L11 26M12 25L14 22M14 20L16 16"/>
    <path fill="${jewel?'#e8a33f':'#876040'}" d="M-4 -17Q-9 -28 5 -36L8 -33Q-3 -26 3 -17Z"/>
    <path fill="#794127" d="M-25 -3Q-28 -20 -3 -23Q23 -23 26 -6C27 5 -19 10 -25 -3Z"/>
    <path fill="${jewel?'#ebae43':'#b78450'}" stroke="none" d="M-24 -6Q-21 -21 0 -22Q15 -22 22 -12L20 -6L2 -2L-6 1L-13 -2L-19 0Z"/>
    <path fill="none" stroke-width="1.3" d="M-23 -9L-19 -6L-14 -10L-9 -6L-4 -10L1 -6L6 -10L11 -7L16 -11L21 -9M-15 -16L-10 -12L-5 -16L1 -12L6 -16L12 -13L15 -15M-4 -20L0 -18L4 -21"/>
    <path fill="none" stroke="#ffde82" stroke-width="1.6" d="M-23 -9Q-19 -18 -8 -19M-13 -11L-10 -9L-6 -12M-2 -19L2 -20"/>
    ${jewel?[-18,-9,0,9,18].map(x=>`<g transform="translate(${x} ${-1-Math.abs(x)/6})">
      <circle r="3.8" fill="#ffd567" stroke-width="1.15"/><circle cx="-1" cy="-1.2" r="1.85" fill="#fff6c5" stroke="none"/>
    </g>`).join(''):''}
  </g>`

const drop = (x:number,y:number,size:number,angle=0)=>`
  <g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
    <path fill="#6ed2bd" fill-opacity=".55" stroke="#27676e" stroke-width="1.5" d="M0 -14C-2 -7 -12 2 -7 8C-2 16 10 11 8 3Q7 -1 0 -14Z"/>
    <path fill="#218786" opacity=".68" stroke="none" d="M0 -10Q2 -1 5 1Q9 8 2 10L-4 9L-1 7L-4 6L2 5Z"/>
    <path fill="#ffffe3" stroke="none" d="M-5 1Q-2 -5 -2 -1Q-3 6 -6 5ZM0 9Q4 7 5 4Q6 9 0 9Z"/>
  </g>`

const shore = `
  <g stroke="none" fill="#28928f">
    <path opacity=".13" d="M13 139Q44 153 73 143Q91 141 107 148L117 145Q138 157 199 132L194 140L225 139L214 147L234 146Q268 152 294 144L288 149L345 144Q327 153 306 154L328 158L316 167L343 173Q322 179 305 177L307 191L286 192L293 198Q219 199 171 185L180 194Q156 191 112 206L126 200Q65 220 33 195L57 191L45 182L65 179Q22 170 14 159L47 158Z"/>
    <path opacity=".22" d="M15 167L49 164L45 161L97 156L87 163L141 155L163 154L147 160Q198 147 234 158L218 161L260 166L297 159L288 164L341 168L308 173L317 178L282 179L255 187L201 178L181 182L187 178L138 189L149 184L83 197L53 188L70 180Z"/>
    <path opacity=".38" d="M22 178Q58 170 83 180L107 176Q150 177 162 170L205 171L184 174L215 173Q191 181 137 179L106 188L68 189L54 182ZM204 167L238 167L258 175L237 173L234 177ZM283 182L321 174L308 181Z"/>
  </g>
  <g stroke="#297d7c" stroke-width="1.45" opacity=".85">
    <path d="M26 171L59 168M46 195Q73 204 116 193M106 202L129 197M142 184L170 180M146 163Q170 167 195 160M280 151Q303 156 333 149M319 182L341 178M204 186L218 187M312 193L321 191"/>
    <path stroke-width=".83" d="M16 162L33 164M60 199L75 201M124 191L158 186M242 151L259 152M287 159L304 159M331 159L344 156M309 189L336 183"/>
  </g>
  <g stroke="#24585a" stroke-width="1.7">
    <path fill="#408978" d="M87 179Q57 158 31 159Q18 158 16 146Q28 154 43 151Q57 147 87 179ZM77 171Q43 154 36 135Q34 129 25 126Q40 125 45 134Q49 142 54 142Q72 145 77 171ZM104 182Q129 149 143 152Q154 154 174 147Q166 160 145 161Q128 162 104 182Z"/>
    <path fill="#72ab73" d="M64 166Q45 165 38 173L22 179Q46 184 64 166ZM67 160Q75 140 62 132L58 121Q74 125 74 136L82 147Q85 166 76 171ZM108 175Q111 150 121 145L143 127Q142 143 128 151L117 164ZM114 178Q130 157 155 168Q133 171 114 178Z"/>
    <path stroke="#c3d784" stroke-width="1.3" d="M73 161Q71 143 65 136M59 168L37 176M41 155L57 159M115 162L134 141M131 163Q144 157 154 157M131 169L141 167"/>
  </g>
  <g transform="translate(82 177) rotate(-19)" stroke="#854832" stroke-width="1.6">
    <path fill="#f2b786" d="M-9 13Q-24 5 -27 -10Q-26 -14 -21 -14Q-22 -22 -15 -20Q-13 -27 -6 -24Q0 -30 6 -25Q14 -26 16 -20Q22 -20 23 -14Q30 -13 26 -6Q23 3 11 12L15 17L8 17Q3 24 -3 18L-14 18Z"/>
    <path fill="#ffefbe" stroke="none" d="M-3 14L-24 -10L-19 -8L-17 -17L-10 -13L-10 -21L-6 -18L1 -23L6 -18L11 -22L13 -13L20 -16L19 -9L25 -10L8 10L14 -4L6 5L11 -10L1 12L1 -7Z"/>
    <path stroke-width="1.2" d="M-20 -14Q-17 -2 -7 10M-15 -19L-7 3M-7 -24L-2 9M6 -24L2 9M16 -19L6 7M22 -13L9 9M-9 13Q2 18 11 12M-17 -6L-20 -9M13 -6L16 -11"/>
    <path stroke="#cf704e" stroke-width="1.3" d="M-22 -6Q-5 -13 8 -10M10 -9L23 -5M-13 4L-7 2M8 2L15 4"/>
  </g>
`

const collars = [60,75,139,153,223].map(x=>`
  <g transform="translate(${x} 0)" stroke-width="1.7">
    <path fill="#ae602b" d="M-6 -10Q-3 -21 4 -14Q9 -1 5 13Q0 20 -5 13Q-9 1 -6 -10Z"/>
    <path stroke="none" fill="#f0aa40" d="M-5 -10Q-1 -17 3 -13Q7 -3 4 8L-4 9Z"/>
    <path stroke="#fff0a1" stroke-width="2.5" d="M-3 -7L3 -9M-3 -3L0 -4"/>
    <path stroke="#6d3c25" stroke-width="1" d="M-5 7L4 6M-3 10L3 9"/>
  </g>`).join('')

const brassKey = `
  <g transform="translate(93 78) rotate(22)" stroke="#583428" stroke-width="2.4">
    <g fill="#75422a" stroke="none" opacity=".125" transform="translate(2 5)">
      <circle r="49" fill="none" stroke="#75422a" stroke-width="20"/>
      <path d="M45 -11H222Q232 -9 238 2L234 12L222 14V53L219 56L207 55V12H201V33L186 35L183 11H179L178 49L169 51L162 49V12H45Z"/>
    </g>
    ${[49,32,52].map((w,i)=>`
      <g transform="translate(${170+i*21} 0)">
        <path fill="#a25b29" d="M-8 6H8V${w-5}L4 ${w}H-9V15Z"/>
        <path fill="#f4b640" stroke-width="1.35" d="M-9 8H4V${w-4}H-9Z"/>
        <path fill="#fff29f" stroke="none" d="M-7 16L-3 14V${w-8}L-6 ${w-6}Z"/>
        <path fill="#cf762a" stroke-width="1.25" d="M-10 ${w-14}H7V${w-4}H-10Z"/>
        <path stroke="#ffcf62" stroke-width="2" d="M-7 ${w-11}H1"/>
      </g>`).join('')}
    <path fill="#ac5c23" d="M41 -11H229Q243 -8 237 5Q235 12 227 12L40 11Z"/>
    <path fill="#e79830" stroke="none" d="M46 -9L233 -8Q238 -4 235 6L217 3L189 4L181 2L128 5L101 1L70 5L45 4Z"/>
    <path fill="#ffdb66" stroke="none" d="M49 -8L217 -9L210 -4L168 -6L158 -3L133 -5L122 -3L105 -5L83 -2L49 -3ZM229 -6L235 -3L232 2Z"/>
    <path stroke="#fff5ba" stroke-width="2" d="M49 -6H86M96 -6H124M159 -6L200 -7M203 -7H211"/>
    <path stroke-width="1.2" d="M69 8L103 7M118 7L147 8M168 7H217M175 -2L178 -5M180 -2L184 -6M214 6L216 4"/>
    <path fill="#f6bd46" fill-rule="evenodd" stroke-width="1.55" d="M83 0L106 -17L132 0L107 17ZM91 0L106 11L122 0L106 -11Z"/>
    <path stroke="#fff6b8" stroke-width="1.6" d="M89 -3L106 -15L120 -6M107 14L120 5"/>
    ${collars}
    <circle r="49" stroke="#693423" stroke-width="21"/>
    <circle r="49" stroke="#df8934" stroke-width="16.5"/>
    <path fill="#ffc44d" stroke="none" d="M-56 0A56 56 0 0 1 52 -23L41 -14A43 43 0 0 0 -41 9L-52 22ZM-21 52Q18 52 45 25L53 22Q41 54 9 55Z"/>
    <circle r="55" stroke="#ffdc7b" stroke-width="2.9"/>
    <circle r="43" stroke="#814426" stroke-width="2.8"/>
    <circle r="41" stroke="#ffdfa0" stroke-width="1.6"/>
    <path stroke="#fff4b9" stroke-width="3" d="M-54 -7Q-51 -39 -22 -50M-17 -52Q-5 -56 6 -55M35 22Q25 40 2 41M-38 -17L-35 -23"/>
    <path stroke-width="1.15" d="M-60 -11Q-56 -38 -32 -52M-55 19L-51 28M-57 15L-53 24M-51 32L-43 40M20 56Q38 50 45 38M12 -47L18 -51M16 -45L21 -50"/>
    ${Array.from({length:12},(_,i)=>`
      <g transform="rotate(${30*i}) translate(0 -49)">
        <circle r="3.5" fill="#ecac36" stroke-width="1.25"/>
        <circle cx="-1" cy="-1" r="1.55" fill="#fff6b2" stroke="none"/>
      </g>`).join('')}
    <g transform="rotate(-72)">
      ${[-1,1].map(s=>`
        <g transform="scale(${s} 1)">
          <path fill="#f4bd47" stroke-width="1.5" d="M8 34Q33 23 40 1Q26 2 16 16L14 23Z"/>
          <path stroke="#ab6025" stroke-width="1.55" d="M18 25L34 8"/>
          <path fill="#f6b63d" stroke-width="1.6" d="M36 -6Q40 -15 49 -10Q55 1 47 12Q39 14 36 5Z"/>
          <path fill="#fff2a2" stroke="none" d="M39 -4Q41 -11 47 -8L42 -5L41 5L38 1Z"/>
        </g>`).join('')}
      <g transform="translate(0 5) scale(.95)">${acorn(true)}</g>
    </g>
  </g>
`

export const keyArt = `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A wet brass key with an amber acorn in its bow, beside seaweed and a shell" viewBox="0 0 360 240" fill="none" stroke-linecap="round" stroke-linejoin="round">
  ${shore}
  ${brassKey}
  ${drop(143,118,.7,-12)}${drop(159,142,.36,-6)}${drop(209,156,.82,13)}
  ${drop(197,177,.42,20)}${drop(317,196,.63,5)}${drop(326,209,.32,18)}
  <g stroke="#2d756d" fill="#399986" stroke-width=".8" opacity=".76">
    <path d="M177 74Q172 60 167 61Q161 64 177 74ZM180 66Q179 55 183 56Q186 59 180 66ZM282 124Q288 115 291 119Q291 122 282 124Z"/>
    <circle cx="164" cy="54" r="1.3"/><circle cx="173" cy="48" r="2.1"/>
    <circle cx="295" cy="113" r="1.6"/><circle cx="305" cy="120" r=".8"/>
    <circle cx="72" cy="207" r="1.9"/><circle cx="68" cy="204" r=".9"/>
  </g>
  <path fill="#34776a" opacity=".58" d="M57 113L62 116L65 116L66 119L61 118ZM125 117L137 105L138 100L142 98L138 108ZM288 160L292 161L290 166L286 167Z"/>
  <path fill="#fff3b9" stroke="#bc7225" stroke-width="1.5" d="M48 16Q50 36 65 37Q51 39 49 58Q47 40 33 38Q47 35 48 16Z"/>
  <path stroke="#a55828" stroke-width="1.4" d="M37 27L40 31M57 30L62 24M35 51L41 45M56 45L59 48"/>
</svg>`

// The margin of the cabinet is cut with little three-lobed oak sprays.
const oak = (x:number,y:number,a:number,size:number,carved=false)=>`
  <g transform="translate(${x} ${y}) rotate(${a}) scale(${size})" stroke-width="1.65">
    <path fill="${carved?'#dc9152':'#719147'}" d="M0 0Q-10 -12 -25 -16Q-34 -20 -30 -27Q-28 -30 -21 -28Q-24 -34 -32 -35Q-45 -38 -42 -46Q-39 -48 -34 -47C-47 -52 -61 -51 -55 -61Q-51 -67 -38 -58C-44 -72 -34 -73 -32 -66Q-26 -59 -27 -44Q-24 -55 -17 -52Q-11 -49 -16 -40L-17 -31Q-10 -39 -7 -34Q-2 -30 -5 -21L-3 -10Z"/>
    <path stroke="none" fill="${carved?'#ffca78':'#abc55d'}" d="M-6 -12L-20 -21L-27 -23L-21 -25L-14 -22L-27 -34L-38 -41L-30 -43L-19 -34L-26 -46L-37 -57Q-47 -65 -37 -62L-30 -54L-32 -63Q-26 -57 -29 -43L-20 -31L-19 -44L-15 -42L-18 -27L-11 -21L-10 -30Z"/>
    <path stroke-width="1.35" d="M-1 -4Q-21 -38 -44 -56M-18 -31Q-22 -40 -19 -47M-21 -35L-34 -39M-11 -19L-9 -28M-11 -20L-23 -23M-33 -47L-34 -56"/>
  </g>`

const cabinet = `
  <g fill="#c5763e" stroke="none">
    <path opacity=".21" d="M33 87L16 81L43 79L30 71L72 59L69 55L86 49L181 53L207 46L271 49L251 43L308 53L301 59L322 62L317 65L332 72L310 77L328 85L310 92L337 96L332 105L345 110L330 117L340 123L326 129L337 142L321 148L339 157L321 163L335 179L310 186L322 192L294 195L300 202L266 207L276 212L239 211L229 221L189 217L152 224L131 216L64 220L74 213L38 206L62 201L26 193L34 190L13 185L34 178L23 169L42 166L29 159L19 153L20 145L39 136L20 131L33 125L15 118L37 112L21 104L42 98L13 91Z"/>
    <path opacity=".32" d="M33 80L127 61L97 67L212 54L307 64L283 73L332 102L322 109L333 123L314 125L325 145L296 146L331 178L307 179L314 187L278 192L288 198L199 210L205 214L120 219L135 210L54 206L77 201L29 189L57 180L25 149L38 149L46 130L30 125L60 114L36 108L46 94Z"/>
    <path opacity=".61" d="M38 79L116 62L99 75L74 78L87 85L25 90L52 85ZM221 76L290 72L266 81L307 81L289 88L313 91L238 101ZM53 115L78 103L101 104L77 111L84 132L43 130L67 124ZM60 148L260 118L295 125L271 130L307 146L283 144L302 160L268 171L189 170L180 180L85 177L93 163L48 167L76 156ZM52 187L299 167L286 184L305 184L243 202L183 208L205 202L110 210L97 204L68 207L78 199L41 199L74 192Z"/>
  </g>
  <g stroke="#7d4931" opacity=".74" stroke-width="1.45">
    <path d="M34 90Q55 84 106 79M33 115L109 108M20 118L50 115M34 173L110 166M28 176L64 172M225 100L333 91M266 156L339 150M222 210L305 202M93 217L150 213"/>
    <path stroke-width=".9" d="M53 96L90 83M23 108Q61 96 87 97M47 106L75 98M42 69L62 65M55 79L94 68M24 122L53 119M24 135L48 131M28 144L47 139M40 155L60 152M39 159L66 156M42 164L72 159M28 157L39 155M39 186Q63 179 82 179M25 190L56 185M52 193L90 186M43 201L66 196M37 205L57 202M67 210L110 207M94 200L115 197M264 87L286 84M253 62L302 61M293 80L329 74M278 70L310 69M269 110Q304 101 333 104M268 113L324 110M294 118Q316 118 335 114M314 140L338 134M244 214L268 211M289 197L322 193M301 202L315 200"/>
    <path stroke="#fff1ae" stroke-width="2.3" d="M54 90L82 86M24 121L76 115M39 179L81 173M264 101L323 96M263 160L315 155M59 204L91 201M239 212L280 208"/>
    <path d="M31 155C78 133 17 91 60 69Q68 66 80 68Q91 73 79 78Q72 78 77 73M31 158C90 136 24 86 73 67M53 147Q40 159 49 164Q59 171 73 159M58 146Q49 155 59 157Q65 160 75 153"/>
    ${oak(52,134,-4,.55,true)}
    ${oak(48,126,79,.49,true)}
    <path d="M248 55Q297 35 296 75Q295 87 304 87Q315 86 311 80Q307 77 306 82M258 55Q289 45 294 67M298 71Q311 66 324 66"/>
    ${oak(292,66,98,.42,true)}
    <path stroke-width="1.1" d="M36 81L41 79M34 87L39 85M73 202L80 198M76 204L85 199M264 205L274 199M270 205L282 198"/>
  </g>
  <g fill="#653327" stroke="none">
    <path opacity=".25" d="M82 147Q53 155 89 176L70 187L99 183L113 196L87 201L130 201L133 211Q189 228 256 201L294 195L280 191L331 179L289 183Q277 147 228 109Z"/>
    <ellipse opacity=".47" cx="172" cy="132" rx="100" ry="88"/>
    <ellipse opacity=".43" cx="287" cy="184" rx="32" ry="9" transform="rotate(-9 287 184)"/>
  </g>
`

// Nine jade blades around the pin, with the brightest one in every third
// position. Keep the vein and the hanging eye on the same rotating face.
const jade = Array.from({length:9},(_,i)=>`
  <g transform="rotate(${i*40+20})">
    <path fill="${['#4cbe9e','#229b90','#197a79'][i%3]}" stroke="#0d414b" stroke-width="1.9" d="M-2 -9Q-11 -17 -13 -37Q-14 -60 -22 -81C-2 -75 17 -64 16 -43Q17 -26 -2 -9Z"/>
    <path stroke="none" fill="${i%3?'#51c9a7':'#a5e8a6'}" d="M-2 -14Q6 -26 3 -44C4 -57 -10 -68 -19 -78Q5 -68 10 -56L13 -41L11 -45L10 -36L7 -32L8 -37Z"/>
    <path stroke="none" fill="#063b51" opacity=".42" d="M-4 -18L-11 -34L-10 -45L-17 -71L-8 -58L-9 -62Q1 -52 0 -41L-6 -49L-2 -38L-6 -41L-4 -26L-1 -31Z"/>
    <path stroke="${i%3?'#59cfb4':'#d3fbac'}" stroke-width="1.6" d="M-1 -18Q14 -46 -16 -74M-7 -33L-10 -51M4 -61Q10 -54 11 -49"/>
    <path fill="#ecf8bf" stroke="none" d="M-12 -72L-3 -67L2 -62L-4 -65ZM8 -38L7 -44L10 -46Z"/>
    <g transform="translate(0 -95)">
      <circle r="4.1" fill="#f2b440" stroke="#633924" stroke-width="1.4"/>
      <path fill="#fff1a7" stroke="none" d="M-3 1Q-3 -3 2 -3L1 -1L-1 1Z"/>
    </g>
  </g>`).join('')

const boss = (x:number,y:number,size:number)=>`
  <g transform="translate(${x} ${y}) scale(${size})">
    <circle r="14.5" stroke="#422d2b" stroke-width="2" fill="#b96929"/>
    <path fill="#f9bd46" stroke="none" d="M-13 0Q-12 -11 -1 -13Q12 -12 13 -2L7 4L-6 12L-12 6Z"/>
    <circle r="8.8" fill="#ffdc71" stroke="#894322" stroke-width="1.6"/>
    <path fill="#fff5bd" stroke="none" d="M-7 2Q-7 -7 2 -7L-1 -3L-4 -3ZM-12 -3Q-11 -10 -4 -11L-8 -7Z"/>
    <path stroke="#90491e" stroke-width="1.1" d="M-2 12Q8 12 12 3M3 6L6 3"/>
  </g>`

const dial = `
  <g transform="translate(165 115) rotate(-24) scale(1 .935)">
    <g stroke="#563829">
      <circle cx="107" r="10" stroke-width="6.6"/>
      <circle cx="107" r="10" stroke="#f8bf5b" stroke-width="3.5"/>
      <path stroke="#fff7c9" stroke-width="1.7" d="M105 -10Q111 -13 116 -6"/>
      <circle cy="5" r="99" fill="#975229" stroke-width="2.5"/>
      <circle r="100" fill="#d89138" stroke-width="2.5"/>
    </g>
    <circle r="96" fill="#144b52" stroke="#ffdd71" stroke-width="4.8"/>
    <circle r="92" stroke="#6a3b25" stroke-width="3.5"/>
    <circle r="90" stroke="#f8c461" stroke-width="2.2"/>
    <circle r="86" stroke="#28897b" stroke-width="1.5"/>
    <path stroke="#ffefad" stroke-width="3" d="M-85 -49Q-67 -81 -31 -93M-17 -97Q13 -102 47 -86M-80 43Q-66 71 -36 83"/>
    <path stroke="#87431f" stroke-width="1.3" d="M-74 65L-74 61M-70 69L-71 64M-66 71L-67 68M23 95L31 91M29 94L35 91M43 88L47 83M90 39L94 26M91 20L93 16"/>
    ${jade}
    <g stroke="none">
      <path fill="#c7ffd9" opacity=".24" d="M-55 -67Q-32 -88 -3 -87L-81 22L-86 9L-84 -20ZM11 -85L27 -81L-71 47L-78 36ZM33 -80L43 -74L-47 68Z"/>
      <path fill="#5dd7b9" opacity=".25" d="M21 83L84 12Q80 60 36 79ZM-7 85L81 -27L83 -10Z"/>
      <path fill="#fff6d1" d="M-68 -50Q-57 -66 -42 -70L-54 -60L-58 -61ZM-30 -78L-21 -83L-27 -78L-38 -74ZM69 40L78 23L76 32Z"/>
    </g>
    ${boss(0,0,1.08)}
    <path stroke="#122d3d" stroke-width="25" d="M-95 0Q0 0 0 -95"/>
    <path stroke="#a85921" stroke-width="18" d="M-95 0Q0 0 0 -95"/>
    <path stroke="#ffdc72" stroke-width="14.5" d="M-95 0Q0 0 0 -95"/>
    <path stroke="#cb7535" stroke-width="6" d="M-95 0Q0 0 0 -95"/>
    <path stroke="#fff4ae" stroke-width="2.2" d="M-79 -7Q-52 -9 -35 -22M-27 -28Q-12 -44 -8 -68"/>
    <path stroke="#723526" stroke-width="1.2" d="M-74 1L-70 -4M-69 0L-66 -5M-11 -51L-5 -58M-9 -60L-4 -64"/>
    ${boss(-95,0,.9)}${boss(0,-95,.9)}
  </g>
  <path stroke="#64422e" stroke-width="1.3" d="M68 105Q72 69 104 44M109 39L114 36M94 189L104 198M124 208Q137 215 165 215M213 30L219 33M221 34Q235 41 245 53"/>
`

export const leafArt = `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Latchback’s jade dial with a curved brass inlay on carved oak beside two acorns" viewBox="0 0 360 240" fill="none" stroke-linecap="round" stroke-linejoin="round">
  ${cabinet}
  ${dial}
  <g stroke="#4c532c">
    ${oak(296,173,59,.87)}
    ${oak(294,171,83,.6)}
    ${oak(285,167,143,.7)}
  </g>
  <g transform="translate(301 165) rotate(-37) scale(.55)">${acorn(false)}</g>
  <g transform="translate(267 180) rotate(49) scale(.74)">${acorn(false)}</g>
</svg>`
