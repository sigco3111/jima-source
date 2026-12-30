import {momoPlate} from './living-index-momo.ts'

// Keep the original cabin study, including the chimes and buried leg joints.
// Its gradients can appear alongside the larger Living Index illustration.
const momo=momoPlate
  .replace(/^<svg[^>]*? stroke=/,'<g transform="translate(44 7) scale(.259)" stroke=')
  .replace('</svg>','</g>')
  .replaceAll('id="','id="land-momo-')
  .replaceAll('url(#','url(#land-momo-')

const wash=(name:string,light:string,mid:string,dark:string,x:number,y:number)=>`
  <linearGradient id="land-${name}" x2="${x}" y2="${y}">
    <stop stop-color="${light}"/><stop offset=".52" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
  </linearGradient>`

const foot=(x:number,y:number,side:number)=>`
  <g transform="translate(${x} ${y}) scale(${side} 1)">
    <path fill="url(#land-cedar)" d="M-12 -40C-17 -30 -18 -23 -12 -15L-13 -9Q-19 0 -10 0L14 0Q19 -2 15 -8L9 -12Q7 -17 12 -29L8 -39Z"/>
    <path fill="#773625" stroke="none" d="M-12 -30L13 -33L9 -21Q7 -16 9 -12L-3 -14Q5 -21 -12 -30M-10 -26Q-3 -23 -6 -14Q-13 -19 -10 -26"/>
    <path fill="none" stroke="#efac57" stroke-width=".93" d="M-12 -28Q-13 -19 -10 -16L-10 -12M-9 -26Q-4 -30 -2 -21T-7 -10M-3 -27Q4 -24 1 -15"/>
    ${[0,1,2,3].map((i)=>`<g transform="translate(${i*6.8-9} ${i===0?-2:-1})" stroke-width="1">
      <path fill="#aa5129" d="M-4 0Q-6 -9 1 -9Q6 -8 5 -1Q3 1 -4 0"/>
      <path fill="#ffc15c" d="M-1 -5Q4 -7 5 1Q1 0 -1 -5Z"/>
      <path fill="#fff2ab" stroke="none" d="M-2 -5Q1 -8 3 -5Z"/>
    </g>`).join('')}
  </g>`

// Each half of the carved oak wreath grows out of the lower rail.
const oak=(side:number)=>`
  <g transform="scale(${side} 1)" stroke-width=".85" stroke="#874520">
    <path fill="none" d="M4 27Q25 21 24 -3M24 -8Q21 -21 7 -26"/>
    <path fill="#95582b" d="M13 23Q12 19 12 17L14 18Q16 13 18 14L17 20Q20 18 22 19Q17 23 13 23M21 15Q15 11 19 6L22 8Q26 3 26 4Q28 9 21 15M24 3Q19 0 19 -5Q23 -6 24 -3L26 -6Q28 0 24 3M22 -13Q17 -13 16 -17Q17 -19 20 -17L20 -21Q23 -19 22 -13"/>
    <path fill="none" stroke="#ffd977" d="M6 26Q19 21 23 6M21 14L19 9M22 13L26 8M23 1L21 -3M19 -16L17 -17"/>
    ${[-1,1].map((s,i)=>`<g transform="translate(${8+4*i} ${s*22}) rotate(${s*37})">
      <path fill="#db8534" d="M-2 1Q-3 -2 0 -4Q3 -1 2 1Q0 4 -2 1Z"/>
      <path fill="#ffda6f" d="M-3 0Q0 2 3 0Q3 5 0 4Q-3 4 -3 0"/>
    </g>`).join('')}
  </g>`

const bear=`
  <defs>
    ${wash('cedar','#eaa050','#ac5028','#683227',.9,.32)}
    ${wash('cut','#fff1b4','#ffbf71','#c37546',.5,.9)}
    ${wash('lock','#ffe694','#df9336','#a85324',.16,.92)}
  </defs>
  <g stroke="#4b292b" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
    <path fill="#265751" opacity=".17" stroke="none" d="M53 157Q76 155 111 155L96 152Q158 143 203 153L201 151L241 155L225 156L256 160L218 161L224 163Q188 168 129 165L141 167L93 165L102 162Z"/>
    ${foot(132,160,1)}${foot(185,163,-1)}
    <path fill="url(#land-cedar)" d="M131 59Q114 61 103 81Q94 93 82 99Q69 108 75 121C76 125 80 126 82 124Q85 130 91 126Q95 127 98 120L101 112C106 115 112 109 109 104L126 97Z"/>
    <path fill="#733326" stroke="none" d="M119 70Q107 90 91 98L96 93Q83 100 82 110Q79 115 85 124L92 124L100 110L103 103L122 92Z"/>
    <path stroke="#ffc26b" stroke-width="1.1" fill="none" d="M109 77Q105 88 84 100L78 106M109 82Q104 92 89 100T83 120M80 110L80 115M91 106Q98 97 108 95"/>
    <path fill="#e8a449" stroke-width="1.25" d="M77 120Q80 117 82 122L82 128Z M84 124Q88 120 90 124L89 130Z M91 124Q95 119 97 123L94 130Z M102 111Q107 105 110 108L109 115Z"/>
    <path fill="url(#land-cedar)" d="M137 45Q117 57 113 85Q99 120 125 133Q155 149 183 133C207 121 201 90 196 79Q190 55 178 48Z"/>
    <path fill="url(#land-cut)" stroke="none" d="M119 72Q114 80 115 91L124 89L172 113L189 108Q183 91 187 68Q165 51 130 55Z"/>
    <path fill="#602d26" stroke="none" d="M181 64C191 85 179 91 189 114L193 109Q188 83 198 87Q191 58 181 64Z"/>
    <path fill="url(#land-lock)" d="M112 111Q123 126 149 128Q174 128 194 114L196 119Q180 133 151 136Q116 129 112 111Z"/>
    <g transform="translate(151 95) scale(.96 1)">
      <circle r="33.4" fill="url(#land-lock)"/>
      <circle r="30.8" fill="url(#land-cut)" stroke="#783d23" stroke-width="1.5"/>
      <circle r="28.9" fill="none" stroke="#ab5f2e" stroke-width=".75"/>
      <path fill="none" stroke="#a9592b" stroke-width=".9" opacity=".56" d="M-14 -22Q-20 -11 -14 4T-11 22M-9 -24Q-8 -13 -11 -7T-7 15M9 -22Q8 -8 13 -4T10 8Q4 14 8 18M15 -18Q11 -16 15 -9T16 0M-4 16L-2 26M2 15L2 21M4 -24L4 -15M11 16C6 13 13 3 15 6Q17 10 11 16M12 12L14 8"/>
      ${oak(1)}${oak(-1)}
      <path fill="#ad5b22" stroke-width="1.1" d="M-35 -16H-27L-29 -8L-36 -9ZM-36 8L-29 7L-26 15L-34 16Z"/>
      <path stroke="#ffe795" stroke-width="2" d="M-33 -14L-34 -11M-34 10L-33 13"/>
      <path fill="url(#land-lock)" stroke-width="1.4" d="M0 -15Q3 -10 7 -10L11 -2L8 3L7 9Q2 10 0 15Q-2 10 -7 9L-8 4L-11 -1L-7 -10Q-3 -10 0 -15Z"/>
      <path fill="#ffd980" stroke="#994723" stroke-width=".9" d="M0 -11L5 -8L8 -2L6 2L5 7L0 10L-5 7L-6 2L-8 -1L-5 -8Z"/>
      <path fill="#261e2c" stroke="none" d="M-2 1A4.6 4.6 0 1 1 2 1L3.3 6.7H-3.3Z"/>
      <path fill="none" stroke="#fff7ba" stroke-width="1.3" d="M-8 -3L-5 -8L0 -11M-27 -16Q-21 -27 -9 -30M12 29Q19 27 23 22"/>
    </g>
    <path fill="url(#land-cedar)" d="M190 61C198 59 211 75 217 86Q221 92 227 95C239 102 240 121 232 123L228 123Q224 130 217 126Q211 127 210 120L206 112C199 116 197 108 201 104Q190 97 187 84Q185 79 179 73"/>
    <path fill="#743126" stroke="none" d="M193 68Q192 86 211 95L206 89Q211 96 221 100Q210 99 208 105Q215 109 215 117L220 124L214 123L207 111L201 111L203 103Q191 94 188 80L185 76Z"/>
    <path fill="#ee994a" stroke="none" d="M193 66Q205 69 213 82Q215 88 226 96Q237 102 234 117Q229 101 218 98C211 95 205 79 202 80Q198 82 206 90Q194 86 193 66Z"/>
    <path fill="none" stroke="#ffcb78" stroke-width="1.2" d="M194 67Q205 72 208 79M199 78Q198 85 212 94M208 84Q217 97 224 99T234 112M220 103Q227 106 227 114M202 108Q205 101 210 112"/>
    <path fill="#e8a449" stroke-width="1.25" d="M233 118Q229 117 228 122L229 128Z M226 123Q223 119 220 123L221 130Z M218 124Q215 119 212 122L215 130Z M207 110Q204 105 201 109L203 116Z"/>
    <path fill="url(#land-lock)" d="M111 70C116 50 126 46 141 45L168 41Q196 46 201 70Q190 60 172 62Q159 64 151 66Q122 58 111 70Z"/>
    <path fill="#ad4723" stroke="none" d="M115 63Q128 53 149 60Q181 47 196 60Q187 58 167 61L149 65Q129 58 115 63"/>
    <path fill="none" stroke="#ffdf83" d="M119 58Q125 50 136 51M173 49Q185 48 193 57M151 63Q176 55 185 58"/>
    <circle cx="150" cy="63" r="5.8" fill="#bc6924" stroke-width="1.4"/>
    <path fill="none" stroke="#ffdf84" stroke-width="1.3" d="M153 60C148 56 143 65 150 67Q155 67 154 63Q151 59 149 62Q148 64 151 64"/>
    <path fill="url(#land-cedar)" d="M132 32C116 28 125 5 138 14Q143 17 140 24M164 24C169 6 190 10 184 27Q181 34 172 32"/>
    <path fill="#552b26" stroke="#f6ad58" stroke-width="1.2" d="M134 28C124 25 128 12 136 19Q139 21 134 28M170 26C171 17 182 14 181 22Q180 28 170 26"/>
    <path fill="url(#land-cedar)" d="M128 37Q131 24 144 19L141 16Q147 15 151 18Q166 14 176 29Q187 42 175 50Q169 55 155 56Q124 58 128 37Z"/>
    <path fill="#ed9d4c" stroke="none" d="M130 35Q134 24 143 22L150 19Q159 16 168 23Q155 18 149 34L145 29Q141 20 130 35M158 46Q169 41 177 33Q179 43 170 46L172 42Q167 47 158 46"/>
    <path fill="#673023" stroke="none" d="M146 35C140 20 128 34 131 40Q134 45 144 41ZM151 36C154 21 169 28 170 37Q165 45 153 41Z"/>
    <path fill="none" stroke="#ffce7f" stroke-width="1.3" d="M132 32Q138 23 143 29M153 29Q162 20 169 31M147 23L149 27M164 49Q173 46 175 41"/>
    <path fill="url(#land-cut)" stroke="#864127" stroke-width="1" d="M139 39Q146 31 152 37C157 41 161 49 152 52Q143 56 136 50Q133 45 139 39Z"/>
    <path fill="#291f29" stroke="none" d="M139 41Q139 37 146 37Q154 37 150 42Q144 49 139 41"/>
    <path fill="none" stroke-width="1.4" d="M145 43L145 47Q140 50 138 46M145 47Q151 50 154 45"/>
    <g stroke="none" fill="#201c26">
      <ellipse cx="138" cy="34" rx="3.2" ry="3.8"/><ellipse cx="160" cy="34" rx="3.9" ry="4.3"/>
      <g fill="#fff8cf"><circle cx="137" cy="32.5" r="1.3"/><circle cx="159" cy="32.5" r="1.5"/>
        <path d="M141 40Q143 38 147 39Z"/></g>
    </g>
  </g>`

// The pale rings and guard hairs follow the slope of the wolf's coat.
const frost=(x:number,y:number,k:number)=>`
  <g transform="translate(${x} ${y}) scale(${k})" stroke="none">
    <path fill="#314471" opacity=".55" d="M-7 1Q-4 -10 5 -4Q10 3 3 5L-4 6Z"/>
    <path fill="#c5ebef" d="M-6 4C-13 -6 2 -11 7 -3L8 1L6 0Q3 -5 0 -5Q-6 -3 -6 4M-11 -7L-10 -10L-5 -8L-8 -8Z M9 5L13 6L8 7Z"/>
    <circle cx="2" cy="-10" r="1.5" fill="#f7ffff"/>
    <circle cx="-11" cy="1" r="1" fill="#e6fcff"/>
  </g>`

const wolf=`
  <defs>
    ${wash('moon','#31527d','#7c90b6','#e7e3dd',.03,1)}
    ${wash('aurora','#8fefe0','#529bad','#384b7e',.6,.6)}
    ${wash('ruff','#fff7e7','#bedfe4','#62c4c1',.36,.91)}
    ${wash('silver','#fff5da','#c2d8df','#64779b',.15,.91)}
  </defs>
  <g stroke="#203956" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">
    <path fill="#265769" stroke="none" opacity=".15" d="M29 158Q80 152 140 153L132 151L276 155L253 158L287 160Q222 165 169 163L179 166Q140 166 81 164L50 162L76 160Z"/>
    <path fill="url(#land-moon)" d="M201 75Q223 68 241 88C259 107 261 124 291 134L281 135L301 144L277 148L284 151C225 152 238 113 203 106Z"/>
    <path fill="#314979" stroke="none" d="M220 85Q243 84 260 119L250 112Q253 119 271 133Q247 125 232 102L238 113L223 104Z"/>
    <path fill="#c1d8dd" stroke="none" d="M263 128Q277 135 287 135L275 136L295 144Q263 146 256 130L271 137Z"/>
    <path fill="none" stroke="#6099b3" stroke-width="1.1" d="M241 120Q253 137 265 139M265 143L280 144M240 99L246 108M244 113Q251 124 264 131"/>
    ${frost(238,101,.55)}${frost(250,119,.32)}
    <path fill="#6684a4" d="M94 89L106 105Q96 123 94 148C93 153 91 157 85 158L71 158Q66 155 72 151L80 149C86 141 83 129 84 116L80 100Z
      M169 92Q164 101 173 112L190 131Q194 137 189 147Q187 151 181 151Q175 152 176 157H194Q198 157 199 151L204 133Q205 130 203 125L194 98Z"/>
    <path fill="#bbd6da" stroke="none" d="M71 155Q74 151 80 151L88 144L87 149L91 149Q90 156 86 156ZM179 155L189 150L193 142L195 149L198 149L195 155Z"/>
    <path fill="url(#land-moon)" d="M66 49Q93 42 123 63C155 81 193 50 221 71Q234 81 229 102Q227 112 235 124Q241 130 237 140L234 155Q234 162 225 162H211Q207 157 213 154L220 151Q228 141 222 132Q212 117 202 114L188 101C159 95 148 112 121 112Q117 119 116 129L115 149Q116 158 110 162L93 162Q89 161 91 157Q93 153 100 153C108 146 101 129 103 116L98 113C81 111 64 93 65 68Z"/>
    <path fill="#405c88" stroke="none" d="M100 63Q128 68 150 70L141 73Q174 70 189 68L181 73Q196 66 207 68Q222 71 227 84L216 80Q217 87 221 88Q205 85 200 91L185 84L194 90L170 86L181 91Q142 83 127 85L145 90L120 93L129 97L102 100Z"/>
    <path fill="#55638b" stroke="none" d="M123 102Q132 105 158 97Q145 103 133 106Q122 108 118 115L114 132L111 140L110 125ZM187 93Q184 103 204 114L200 105L208 110Q201 105 201 99L192 101ZM218 98Q222 111 229 117L225 108Q226 98 228 90Z"/>
    <path fill="#f4eedc" stroke="none" d="M106 101Q110 112 106 124L108 121Q109 132 106 143L112 133L110 146L114 144Q112 156 106 159L92 160Q94 154 101 155C109 151 103 126 105 114L102 110L96 109Z
      M200 103Q209 116 218 119L212 116Q225 124 226 135C221 124 213 119 202 114Q194 109 190 103L201 109Z
      M225 147L229 142L228 150L233 147Q233 160 223 160L212 160Q215 155 221 155Z"/>
    <path fill="none" stroke="#30567b" stroke-width="1.15" d="M121 112Q129 98 117 90M184 85Q181 95 190 103M210 106L221 116M211 112L219 118M96 162Q95 158 99 157M102 161Q102 158 105 157M216 162Q216 159 219 158M222 162L224 158M76 158L78 155M182 157L185 155"/>
    <path fill="none" stroke="#bcd9eb" stroke-width="1.05" d="M117 68Q149 80 175 72M140 79L155 82M153 76L163 78M189 66Q214 61 224 81M194 93L208 97M137 92L144 94M126 88L132 90M147 89L152 90M184 74L193 75M213 80L219 84M128 95L133 98"/>
    ${frost(140,76,.65)}${frost(168,78,.44)}${frost(199,81,1.06)}${frost(211,71,.37)}${frost(120,89,.46)}
    <path fill="url(#land-aurora)" d="M72 33Q94 30 118 45L111 44Q119 47 130 61Q108 56 106 57C119 59 121 66 141 71L128 74L134 78Q112 82 99 72L115 88Q86 82 70 64Z"/>
    <path fill="#3e6088" stroke="none" d="M87 40Q107 41 116 53L101 50Q118 56 124 68Q109 65 98 58C102 65 118 74 127 75Q95 75 92 59Z"/>
    <path fill="none" stroke="#b2ebd8" stroke-width="1.25" d="M83 38Q103 36 117 50M109 56L120 60M109 61Q119 69 130 70M95 69L101 77"/>
    <path fill="url(#land-ruff)" d="M49 44Q61 51 60 68L57 65Q57 85 68 94L68 87Q76 102 88 106L85 92Q94 100 102 100L95 84L111 88Q105 78 94 69L103 74Q98 50 72 32Z"/>
    <path fill="#6399b2" stroke="none" d="M76 46Q88 48 100 69L88 62Q94 73 103 81L86 74L96 94Q78 78 77 63L75 73L65 60Z"/>
    <path fill="#fdf2e0" stroke="none" d="M53 47Q67 55 66 77L69 72Q70 87 81 96L76 84L81 88Q77 79 75 68L72 71Q72 52 66 46Z"/>
    <path fill="none" stroke="#518394" stroke-width="1.2" d="M68 83L70 91M81 82Q80 87 85 92M58 55L62 64M75 55Q75 68 82 74"/>
    <path fill="#586e95" d="M49 28Q51 20 63 13L65 34Z"/>
    <path fill="url(#land-silver)" d="M38 25Q46 18 58 23L68 28Q80 17 88 18L84 27L76 36Q85 42 89 53L79 49L81 55L68 48Q59 53 52 49L34 46Q23 44 21 36L28 35L39 37L24 29Q17 24 21 17Z"/>
    <path fill="#342337" d="M23 26Q28 28 40 33L47 40Q34 41 26 35L24 33Z"/>
    <path fill="#e79280" stroke="none" d="M28 35Q34 34 43 39L36 39Z"/>
    <path fill="#ffffdd" stroke="none" d="M28 28L32 30L29 33Z"/>
    <path fill="#fff9e6" stroke="none" d="M21 22L38 29L42 32L54 34Q65 32 71 40L60 38L64 42L50 38L30 28L22 25M25 37Q32 42 47 42L52 46Q31 45 25 37"/>
    <path fill="#607da0" stroke="none" d="M22 18L38 26Q45 21 55 24L46 26Q57 27 67 35Q62 34 51 34L37 30L24 22Z"/>
    <path fill="#1f303d" d="M19 22Q13 16 20 13Q24 12 28 17L26 22Z"/>
    <path fill="#b8d4d8" stroke="none" d="M17 17Q18 13 23 15Z"/>
    <path fill="#865962" stroke-width="1.25" d="M68 33Q75 23 84 21Q81 29 75 34L75 31Z"/>
    <path fill="#fbba40" d="M44 28Q53 24 56 32Q46 34 44 28Z"/>
    <circle cx="49.6" cy="29.4" r="2.3" fill="#142235" stroke="none"/>
    <circle cx="48.7" cy="28.6" r=".94" fill="#fff7da" stroke="none"/>
    <path fill="#ffe28b" stroke="none" d="M90 53C89 64 97 68 105 64C98 74 83 64 90 53ZM103 50Q103 55 108 56Q103 57 103 62Q102 57 98 56Q102 55 103 50Z"/>
  </g>`

const reedling=`
  <defs>
    ${wash('teal','#8ad9bc','#2e9fa0','#125777',.26,1)}
    ${wash('peacock','#39a5a9','#176585','#103956',.03,.87)}
    ${wash('breast','#fff7cb','#f7e6ac','#d3ac6f',.18,1)}
    ${wash('pouch','#58bbb5','#a4efdb','#f4e885',.18,1)}
    ${wash('flower','#ffd275','#e06943','#963e40',.3,.83)}
  </defs>
  <g stroke="#153f50" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
    <path fill="#235e61" stroke="none" opacity=".16" d="M24 160L92 155L83 159L161 155L197 151L252 157L242 159L268 160Q222 166 154 164L177 166L88 163L93 166L45 164Z"/>
    <g stroke="#35634c" stroke-width="1.6">
      <path fill="#80ac56" d="M48 160Q35 147 23 141Q43 139 50 151L50 130H54L55 151Q60 133 85 135Q68 142 62 157L78 149L72 160L51 162Z"/>
      <path fill="#4a8a58" d="M56 157Q62 143 77 140Q68 144 65 154ZM51 161Q30 162 16 152Q41 150 51 161Z"/>
      <path fill="none" stroke="#dad672" stroke-width="1.2" d="M43 158L28 154M61 149Q64 142 73 138M71 155L65 157M51 142L49 131"/>
      <path fill="#9bb746" d="M52 140Q39 137 38 127L66 122Q62 138 52 140Z"/>
    </g>
    <g stroke="#713337" stroke-width="1.4">
      <path fill="url(#land-flower)" d="M31 122L25 109Q35 106 41 110L44 98Q53 98 57 111Q61 104 73 105L67 122L53 131Z"/>
      <path fill="#f4ae3b" d="M43 122Q44 117 39 113L41 111L47 117L47 107L50 105L51 115L57 111L60 113L53 123Z"/>
      <path fill="url(#land-flower)" d="M20 116Q35 110 42 121Q47 115 53 117L59 124Q67 109 79 113Q70 118 68 126Q56 141 37 131L27 120Z"/>
      <path fill="#ffd682" stroke="none" d="M24 116Q35 112 42 122Q45 116 52 117Q45 119 44 128Q35 117 24 116M61 124L65 117L74 114Q67 117 61 124Z"/>
    </g>
    <path fill="none" stroke="#3c899e" stroke-width="4.5" d="M108 42Q62 39 49 100"/>
    <path fill="none" stroke="#6bc5ce" stroke-width="1.6" d="M107 43Q66 48 53 102M91 41Q57 44 46 90"/>
    <path fill="none" stroke="#f6fff0" d="M102 42Q77 43 65 62M60 69L55 80M54 84L52 90"/>
    <g fill="#7dd7d9" stroke="#428398" stroke-width=".87">
      <path d="M51 93Q54 99 50 103Q45 104 47 100ZM41 92Q43 101 38 99Q36 97 41 92ZM58 94Q59 105 54 103Q52 102 58 94ZM37 105L28 99Q34 97 37 105M58 109Q61 100 65 103Z"/>
      <circle cx="50" cy="72" r="2.2"/><circle cx="77" cy="44" r="1.6"/><circle cx="57" cy="54" r="1.5"/>
      <circle cx="66" cy="71" r="2"/><circle cx="68" cy="63" r="1"/>
    </g>
    <path fill="#af6431" stroke="#553133" d="M169 115L178 115L185 134L173 153Q177 155 179 158L168 157L149 159L154 155L145 156L152 152L146 152L168 150L177 134Z"/>
    <path fill="#24324a" d="M166 115L177 113L185 133Q183 140 178 139Z"/>
    <path fill="#efa849" stroke="#633634" d="M192 112L203 116L201 135L192 153Q201 155 202 161L186 159L161 164L168 160L155 162L161 158L154 157L184 152L194 134Z"/>
    <path fill="#27334a" d="M191 113L205 116L201 134Q203 138 196 139L192 137Z"/>
    <path stroke="#753f28" stroke-width="1.15" fill="#ce5127" d="M187 142L196 146L194 151L184 147Z"/>
    <path fill="none" stroke="#ffe883" stroke-width="1.2" d="M187 144L195 147M185 147L194 151M188 155L166 158M168 154L158 155"/>
    <path fill="url(#land-breast)" d="M140 46L161 41L172 71Q205 58 229 70Q259 84 257 104Q245 121 230 121L226 125L215 124L209 128L190 126L184 128L174 124L166 125Q129 113 140 86Q152 71 140 46Z"/>
    <path fill="#fff3c6" stroke="none" d="M143 53L153 63L152 76Q142 88 143 97L149 93Q147 109 160 116L156 104Q169 117 175 120L171 108L188 120L185 110L204 121L200 110L220 119L241 100L203 83L167 79L158 54Z"/>
    <path fill="#a36c46" opacity=".45" stroke="none" d="M149 102L154 109L153 97L164 110L162 102L175 115L173 104L189 119L188 112L193 117L190 106L205 120L204 115L208 121L211 113L220 116L222 104L154 92Z"/>
    <path fill="#fff4c7" stroke="none" d="M150 98Q157 111 163 114L161 117Q151 110 150 98M165 109L171 115L176 122Q165 117 165 109M178 109L186 119L186 126Q178 120 178 109M193 112L199 121L200 125Q194 122 193 112M212 116L217 118L215 122Z"/>
    <path fill="url(#land-teal)" d="M151 47Q174 48 174 68C222 56 251 70 266 85L249 84Q273 92 279 111L267 105Q278 115 278 134Q266 119 253 112L244 116L223 107Q211 106 201 107L174 96Q146 100 146 86Q163 75 151 47Z"/>
    <path fill="url(#land-peacock)" d="M179 79C224 55 284 92 291 132L272 113Q283 125 280 143Q260 118 247 115L252 122Q237 121 222 110Q222 117 208 113L176 100Z"/>
    <path fill="none" stroke="#5eb1ad" stroke-width="1.2" d="M230 81Q268 85 286 122M247 96Q271 110 277 132M247 109L261 117M223 105L243 118"/>
    <g fill="url(#land-teal)" stroke="#17536a" stroke-width="1.36">
      <path d="M192 71Q222 53 260 81Q253 84 244 81Q258 88 267 106Q244 106 230 94Q237 101 237 109Q218 110 204 94Z"/>
      <path d="M170 72Q189 53 218 67L235 76Q234 82 219 82Q236 91 241 98Q225 102 207 93Q217 102 219 112Q201 113 185 99L186 109Q172 109 161 94Q155 80 170 72Z"/>
      <path d="M161 89Q159 66 192 65Q201 65 211 70Q206 76 195 77Q204 78 212 87Q200 92 188 86Q196 91 196 100Q182 99 177 92L177 99Q165 99 161 89Z"/>
      <path d="M163 87Q161 69 185 69Q187 75 175 82Q183 82 185 87Q168 96 163 87Z"/>
    </g>
    <path fill="#92d4b9" stroke="none" opacity=".86" d="M164 83Q168 70 183 71L175 74L178 74Z M186 69Q194 64 206 70L197 69L199 71Z M214 66Q233 61 253 78Q234 67 214 66Z M199 78L209 85L197 80Z M228 84L240 92L232 89Z"/>
    <path fill="none" stroke="#63bdba" stroke-width="1.15" opacity=".8" d="M181 78Q191 75 198 76M177 85L181 86M199 93Q207 102 214 104M200 98L207 104M182 90L190 96M222 74L230 76M219 86Q226 92 235 94M244 86L259 100M248 94L255 99"/>
    <path fill="#db5726" stroke="#733127" d="M144 64L171 57L175 64L148 71Z"/>
    <path fill="none" stroke="#ffd783" stroke-width="1.25" d="M145 64L171 57M148 71L174 64"/>
    <circle fill="#ffc54b" stroke="#744326" stroke-width="1.1" cx="157" cy="65" r="5.1"/>
    <circle fill="#28b7b2" stroke="#fdf2ab" stroke-width="1.1" cx="157" cy="65" r="3.1"/>
    <path fill="url(#land-peacock)" d="M147 28C151 9 170 7 182 21Q163 16 158 29Z"/>
    <path fill="#e49b39" stroke="none" d="M148 26Q153 9 170 15Q158 15 152 27Z"/>
    <path fill="url(#land-teal)" d="M124 43Q131 18 151 22Q161 23 168 31Q177 26 189 32L174 39L182 46L171 47L172 57L158 54Q137 65 124 43Z"/>
    <path fill="url(#land-breast)" stroke="none" d="M126 42Q130 33 147 34L158 40L156 45L164 52L153 51L155 54Q139 61 126 42Z"/>
    <path fill="#6cc2ad" stroke="none" d="M151 37Q162 26 181 33Q166 33 158 41Q170 37 175 44L159 43L167 51L154 46Z"/>
    <path fill="url(#land-pouch)" stroke="#297d85" d="M124 43Q117 44 110 55C96 73 114 90 134 77Q147 67 141 53Z"/>
    <path fill="#fff4a2" stroke="none" d="M107 64Q115 58 124 64Q134 70 141 64Q138 78 120 80Q105 79 107 64Z" opacity=".74"/>
    <path fill="none" stroke="#fffde5" stroke-width="1.6" d="M109 65Q114 59 126 64Q134 68 140 64M121 48L115 55M134 74Q121 84 111 74"/>
    <circle cx="112" cy="60" r="2.45" fill="#fffde6" stroke="none"/>
    <path fill="#efa22e" stroke="#703530" stroke-width="1.7" d="M131 46L106 43Q102 42 106 40Q120 35 132 39Z"/>
    <path fill="#fff2a6" stroke="none" d="M106 41Q118 37 128 40L109 42Z"/>
    <path fill="#c95c3c" stroke="none" d="M130 46Q136 42 140 47Q137 52 130 46Z"/>
    <ellipse cx="139.5" cy="35.5" rx="6.5" ry="7.6" fill="#ffc751" stroke-width="1.7"/>
    <ellipse cx="138.4" cy="35" rx="4.9" ry="6" fill="#211e29" stroke="none"/>
    <circle cx="137" cy="32.6" r="2.1" fill="#fffbe9" stroke="none"/>
  </g>`

export const landPlates={momo,bear,wolf,reedling} as const
