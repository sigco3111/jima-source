// Two leaves from the photographer's book. The edges of the washes stay
// open so the grain and colour of the journal paper show through.
const tidePool=`
  <g stroke="none">
    <path fill="#dfab59" opacity=".27" d="M12 160L35 154L26 150L77 135L60 128L94 123L79 117L141 89L262 90L258 100L312 118L290 123L332 139L322 143L346 162L322 162L333 177L315 184L325 185L277 200L293 205L212 212L218 217L173 213L142 220L85 213L94 208L41 207L68 200L26 192L39 186L11 180L56 172Z"/>
    <path fill="#1b9b9a" opacity=".2" d="M26 132Q36 121 74 117L31 116L113 106L93 100L52 99L105 88L142 91L184 72L246 68L219 76L246 82L276 76L309 81L271 85L323 91L300 95L342 99L285 108L321 111L268 138L179 167L139 170L43 159L70 154L20 148L36 144L13 140Z"/>
    <path fill="#4dc8b0" opacity=".42" d="M24 136Q64 123 91 127L72 120L110 113L68 110L170 97L198 94L182 89L266 80L288 88L278 93L297 99L257 116L192 136L92 142L87 135L53 137L66 132Z"/>
    <path fill="#137e83" opacity=".3" d="M32 144Q48 137 67 139L115 127L139 135L78 146L64 154L53 154L57 150L38 152L51 146ZM227 96L271 92L264 96L284 96L260 102L264 105L238 113Z"/>
    <path fill="#4c6155" opacity=".32" d="M54 178L91 156Q191 148 264 165L314 179L296 182L300 188Q269 197 251 196L243 204L232 201L174 209L178 205L94 190Z"/>
  </g>
  <path stroke="#298387" stroke-width="1.4" d="M20 120L42 120L73 114M63 106L114 93M55 128Q31 128 16 137M22 146L40 145M53 143L88 138M39 152L55 154M279 78Q291 73 304 76M244 89L278 84M292 89L323 88M306 100L347 95M294 108L322 106"/>
  <path stroke="#fffcde" stroke-width="3" d="M11 141L36 135M43 133L50 131M74 119L94 116M61 146L73 145M232 85L260 84M272 94L290 93M312 97L325 97"/>
  <path stroke-width="1.2" opacity=".66" d="M39 195L59 192M52 201L88 202M80 196L130 198M132 206L166 207M139 213L197 218M264 201L289 195M276 206L316 199M288 211L300 209M313 189L340 185"/>
  <g stroke="#397c77" stroke-width="1.1" fill="#fffbe1" fill-opacity=".68">
    <circle cx="66" cy="96" r="3.9"/><circle cx="52" cy="111" r="2.4"/><circle cx="41" cy="138" r="2.7"/>
    <circle cx="62" cy="149" r="3.1"/><circle cx="35" cy="127" r="1.5"/><circle cx="249" cy="70" r="2.4"/>
    <circle cx="270" cy="82" r="4.3"/><circle cx="282" cy="75" r="1.45"/><circle cx="336" cy="108" r="2.7"/>
  </g>`

// Each canvas pocket follows the local slant of the padded front.
const pocket=(pose:string)=>`
  <g transform="${pose}" stroke-width="1.6">
    <path fill="#ad3f20" opacity=".66" stroke="none" d="M2 3L47 4L45 39L50 47L3 47Z"/>
    <path fill="url(#shore-signal)" d="M-1 4L43 3Q46 21 44 37Q41 43 32 42L5 41Q0 39 0 34Z"/>
    <path fill="#f3a03c" d="M-2 1Q18 -3 44 0L43 14Q23 19 -1 15Z"/>
    <path fill="#d76029" stroke="none" d="M-1 7L13 10L6 2L23 5L32 2L27 10L43 4L42 13L28 14L11 13Z"/>
    <path fill="#3a3836" d="M11 9Q22 12 32 9L31 18Q23 23 11 19Z"/>
    <path stroke="#eac38a" stroke-width="1" d="M14 13L28 13M15 16L21 16"/>
    <path fill="none" stroke-width=".9" stroke="#87421e" d="M4 17V37L8 39H37L41 35V17M11 23L8 27M15 23L9 32M30 34L38 26M33 35L38 30"/>
    <path fill="none" stroke="#ffe1a1" stroke-width="1.2" stroke-dasharray="3 3.4" d="M1 4Q19 1 42 3M3 21L4 34Q5 39 13 39H32"/>
  </g>`

// The same two slanting stitches turn up beside the red palm. One strand
// kinks at the eye and splits into a short brush of fibres where it was cut.
export const blueStitches=`
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path fill="#5c3024" stroke="#ffc67a" stroke-width=".9" d="M-4 0Q-3-5 2-3Q6-1 3 3Q-3 5-4 0ZM7-1Q8-5 13-4Q18-2 14 2Q9 5 7-1ZM3 17Q5 12 11 15Q14 20 8 21Q3 22 3 17ZM15 18Q15 13 21 14Q25 16 23 20Q18 23 15 18Z"/>
    <path stroke="#112744" stroke-width="7.1" d="M0 0Q2 10 7 17M11-1Q15 6 19 17"/>
    <path stroke="#1567be" stroke-width="5.1" d="M0-1Q2 10 7 17M11-1Q15 6 19 17"/>
    <path stroke="#64d6ff" stroke-width="2.35" d="M-.6-.7Q1 8 6 16M10.4-1Q15 9 17.9 16"/>
    <path stroke="#d2fffc" stroke-width="1.2" d="M-1 2L.6 0M0 7L2 4M2 12L4 9M4.6 16L6 14M11 2L13 0M13 6L15 4M15 11L17 8M17 15L18 13"/>
    <path stroke="#174476" stroke-width="2.4" d="M18 15Q23 17 26 13M20 16Q24 16 26 19"/>
    <path stroke="#63cfff" stroke-width="1.2" d="M18 14Q23 17 26 12M21 16Q24 15 26 18"/>
  </g>`

const buckle=(pose:string,mended=false)=>`
  <g transform="${pose}" stroke="#38252a" stroke-width="1.55">
    <path fill="#273b46" d="M0 2Q41 -1 77 2Q117 0 158 1L159 13Q111 11 78 13Q39 13 0 12Z"/>
    <path fill="none" stroke="#70888a" stroke-width="1" d="M3 5L57 4M103 5L151 4M20 9L36 9M132 9L148 9"/>
    <path fill="#455258" d="M60 1L70 1L75 -2L89 -1L93 2L99 2L99 13L92 13L88 17H73L69 13L60 13Z"/>
    <path fill="#182430" d="M88 2L77 2L75 4H70V11H75L77 13H88Z"/>
    <path stroke="#f5ce7b" fill="none" stroke-width="1.8" d="M64 4L64 10M95 4V10M80 2L87 2M84 6L88 6M77 12H84"/>
    <path fill="#886038" d="M16 0L21 0V14H16ZM135 0H141V14H135Z"/>
    <path stroke="#f9d993" stroke-width="1.3" d="M18 2L18 9M137 1V11"/>
    ${mended?`<g transform="translate(107 -2)">${blueStitches}</g>`:''}
  </g>`

const jacket=`
  <g transform="rotate(13 165 109)">
    <path fill="#293e43" d="M91 28Q95 15 114 19L145 16L204 19C224 12 239 24 236 47Q222 71 238 91L252 170L209 182L76 163L79 102Q102 79 91 28Z"/>
    <path fill="#9a432b" d="M95 25Q103 10 123 13L146 17Q164 25 195 16Q231 7 235 32L211 66L111 59Z"/>
    <path fill="#cb5524" d="M106 29L125 22Q156 33 196 23L215 27L210 69Q186 80 172 105L145 103L128 75Z"/>
    <path fill="#893823" opacity=".68" stroke="none" d="M119 28L145 35L133 40Q153 47 181 38L203 29L208 72L163 90L142 78Z"/>
    <path fill="#394248" d="M130 31Q157 48 196 30L180 64Q176 72 161 82Q143 69 130 31Z"/>
    <path fill="#708782" stroke="none" d="M142 42L166 46L160 47L181 44L168 50L174 51L167 56L169 61L153 64L155 58L146 54L149 51Z"/>
    <path fill="#27333b" stroke="none" d="M140 45L150 52L148 50L169 57L166 62L170 65L176 56L164 81L153 69L163 67L158 64L165 64L162 60Z"/>
    <path fill="none" stroke="#f4a951" stroke-width="1.35" d="M127 18Q151 27 176 23L196 19M138 34Q150 37 180 33M153 42L163 41"/>
    <path fill="#ec802e" d="M93 29Q97 12 120 14Q135 14 138 24Q128 29 133 50L154 88L128 95L94 62Q97 38 93 29ZM190 16Q218 9 230 20L235 26L227 73L194 86L170 83Q192 60 187 39Q185 19 190 16Z"/>
    <path fill="url(#shore-buoy)" d="M79 90Q86 80 94 80Q104 66 98 48Q92 23 109 21Q127 18 131 34Q143 69 159 84L161 161Q164 185 147 185L83 178Q68 178 70 159Z"/>
    <path fill="url(#shore-buoy)" d="M163 83Q176 65 191 31Q195 17 211 19Q233 22 227 43Q221 69 234 78L245 83Q251 124 250 155Q251 181 236 180L179 185Q162 185 164 175Z"/>
    <g stroke="none">
      <path fill="#aa3422" opacity=".68" d="M79 105Q105 87 110 42L116 67L109 92L146 78L155 87L153 144L142 151L100 162L86 155L87 104L77 125Z M177 88L220 82L212 65L219 46Q219 74 236 86Q230 102 241 110L241 143L234 127L226 145L175 144Z"/>
      <path fill="#ffb849" d="M104 34Q105 20 120 24L127 31L123 28Q130 40 142 64L134 56L141 71L107 81L120 59L113 63L116 46L105 55Z M169 95L169 86Q189 57 194 31Q205 18 219 28L208 32L201 39L193 67L203 65L189 73L194 83L181 82Z"/>
      <path fill="#ffeead" d="M104 35L107 26L117 23L113 26L124 26L114 30ZM130 34L139 55L131 43ZM200 24Q208 19 219 26L203 25L197 32ZM78 98L79 87L91 83L84 88Z"/>
      <path fill="#ffe6a4" opacity=".79" d="M84 163Q83 171 100 174L91 174L112 177L81 175ZM177 175L191 177L173 177L167 168Z"/>
    </g>
    <path fill="#293b43" stroke-width="1.6" d="M89 82Q99 76 99 46L104 47Q107 66 98 82L79 111L80 97ZM222 49L227 45Q222 70 240 80L250 114L240 107Q237 91 228 82Q219 75 222 49Z"/>
    <path fill="#ffefbd" stroke-width="1.7" d="M106 50L133 51L139 67Q119 64 104 65ZM191 52L217 49L220 64L187 68Z"/>
    <path fill="#a0c7bd" stroke="none" d="M109 53L117 54L112 62L107 62ZM126 54L132 54L124 63L117 63ZM195 54L203 53L195 64L190 64ZM213 51L216 52L209 62L204 63Z"/>
    <path stroke="#9d421f" stroke-width="1.1" d="M111 48L108 41L112 33M114 46L118 35L121 41M204 45L206 35L207 44M215 44L217 37M98 69L90 89M98 79L92 92M171 84L183 69M84 167L92 164M88 170L95 166M92 172L99 169M203 171L215 169M227 172L241 161M235 174L241 169"/>
    <path stroke="#ffda82" stroke-dasharray="2.7 3.3" stroke-width="1.3" d="M101 49Q102 34 111 31M126 34Q143 77 155 86L156 171Q156 181 144 181L91 174M196 29Q182 66 168 86L169 171Q170 183 187 180L234 176M241 88L245 126"/>
    <path fill="#4b342e" stroke="#332635" stroke-width="1.5" d="M157 83L163 82L166 176L160 180Z"/>
    <path stroke="#f3c672" stroke-width="2.2" stroke-dasharray="1 3.3" d="M161 86L163 170"/>
    ${pocket('translate(99 97) rotate(4)')}${pocket('translate(182 101) rotate(-5)')}
    <path fill="#25414b" d="M231 142Q249 150 275 144Q272 158 249 159L227 154Z M98 155C68 162 65 185 32 181L34 191Q61 199 86 177L109 161Z"/>
    <path stroke="#7ba19a" stroke-width="1.35" d="M248 150Q264 152 272 146M39 188C66 190 63 175 91 163"/>
    ${buckle('translate(80 80) scale(1.04 1)',true)}${buckle('translate(73 145) scale(1.12 1.11)')}
    <path fill="#ffae54" stroke="none" opacity=".65" d="M78 144L81 115L85 112L82 132L84 130L85 143ZM87 135L91 113L97 108L95 128L93 126L92 135ZM144 135L144 116L149 108L149 128L152 123L151 135L153 141L142 139ZM187 140L194 135L213 137L207 138L222 142ZM134 164L149 162L151 166L149 173L144 175L146 169L120 168ZM174 162L201 165L178 167L186 172L174 175Z"/>
    <path fill="none" stroke="#8d3525" stroke-width="1" d="M124 162L120 167M128 162L125 165M132 162L130 165M177 169L171 172M182 169L175 173M176 110L172 113M176 114L172 117M176 119L172 122M91 103L87 108M89 110L85 115M136 72L127 77M119 74L124 70M208 73L211 70"/>
    <path stroke-width="1.1" d="M67 150L73 107M88 40L88 28Q90 18 99 16M119 11L136 13M217 11Q238 14 238 34M250 101L253 140M248 177Q242 185 221 184M141 189L120 186"/>
    <g fill="#f9f7cc" stroke="#a14a24" stroke-width=".75">
      <path d="M123 40Q133 46 126 48Q120 48 123 40M213 69Q221 74 216 78Q210 79 213 69M92 118Q97 125 91 126Q87 126 92 118"/>
      <circle cx="130" cy="72" r="2"/><circle cx="239" cy="119" r="2.5"/><circle cx="233" cy="115" r="1.4"/>
      <circle cx="181" cy="132" r="2"/><circle cx="219" cy="35" r="1.8"/>
    </g>
  </g>`

const foam=`
  <path fill="#398582" fill-opacity=".52" stroke="none" d="M30 158Q54 154 67 157L86 161L81 164Q94 166 114 163L133 161L118 168L136 170Q117 179 92 177L73 175L53 175L46 169L40 172L29 167L15 171L18 163Z"/>
  <path fill="#91e2cd" stroke="none" d="M10 166L20 158L32 159L22 161L45 165L72 160L95 164L67 164L48 168L53 170L36 169Z M89 169L106 170L131 164L116 177L84 176L100 173L79 173Z"/>
  <path stroke-width="2.3" stroke="#fff9de" d="M11 166Q34 157 54 163Q73 170 86 166M94 169L111 166M78 176Q108 184 132 171"/>
  <path stroke-width="1.05" stroke="#257777" d="M18 166L31 164M70 172L88 170M123 178L147 172M95 182L117 181"/>
  <path stroke="none" fill="#fffde9" d="M12 165L35 159L44 163L40 166L38 164L25 166L27 164Z M60 161L77 163L71 165L63 166L55 165L68 164ZM105 165L128 159L124 164L118 166L118 164L111 167ZM96 174L109 172L106 175Z"/>
  <g fill="#fffee2" stroke="none">
    <circle cx="19" cy="159" r="2.1"/><circle cx="38" cy="156" r="1.3"/>
    <circle cx="49" cy="161" r="2.1"/><circle cx="72" cy="159" r="2.4"/>
    <circle cx="79" cy="155" r="1.25"/><circle cx="95" cy="159" r="1.5"/>
    <circle cx="113" cy="163" r="3.3"/><circle cx="124" cy="155" r="2.2"/>
    <circle cx="131" cy="162" r="1.3"/><circle cx="136" cy="170" r="2.6"/>
  </g>
  <path fill="none" stroke="#388780" stroke-width="1.24" d="M64 151Q58 152 63 155M42 154L40 153M111 158Q109 159 110 162M120 180L125 180M29 172L23 175"/>
  <g fill="#b87c41" opacity=".6" stroke="none">
    <circle cx="78" cy="195" r="1.7"/><circle cx="68" cy="204" r="2.4"/>
    <circle cx="133" cy="193" r="1.7"/><circle cx="140" cy="190" r="1.4"/>
    <circle cx="164" cy="205" r="2.5"/><circle cx="153" cy="210" r="1.4"/>
    <circle cx="291" cy="202" r="2.3"/><circle cx="302" cy="195" r="1.4"/>
  </g>`

const lily=`
  <g transform="translate(274 146) rotate(17)" stroke="#425c42" stroke-width="1.9">
    <path fill="#689e70" d="M-6 14Q-15 -39 36 -93Q27 -70 34 -51Q38 -16 -6 14M-1 19Q5 -24 67 -48Q45 -34 47 -23Q47 9 -1 19Z"/>
    <path fill="#338070" stroke="none" d="M26 -77Q19 -38 26 -46Q21 -24 -1 0L10 -39L19 -48L16 -48Z M4 12L34 -20L22 -16L53 -39L38 -11Z"/>
    <path fill="#7aab5e" d="M-6 3Q29 -6 52 4Q70 10 84 9Q55 38 18 22Q49 29 58 50Q21 49 3 31Q-18 68 -65 78Q-39 59 -37 33L-58 38Q-43 3 -6 3Z"/>
    <path fill="#348370" stroke="none" d="M3 14Q37 4 79 11L47 15L54 18L26 14L42 20L17 16L-4 23L-41 66Q-31 48 -33 39L-27 22L-51 34L-33 13Z"/>
    <path stroke="#efe18c" stroke-width="1.5" d="M17 -30L32 -82M15 -28L15 -48M22 -22L29 -47M24 -5L44 -26M42 -7L35 -4M27 11L69 11M17 24L47 41M-3 25L-39 62M-18 44L-25 55"/>
    <path stroke-width="1.1" d="M34 -40Q42 -21 27 -8M65 18L73 15M59 23L68 18M46 22L55 19M39 28L46 31M-11 43L-28 58"/>
    <g stroke="#865233" fill="url(#shore-petal)">
      <path d="M0 1C-24 -8 -43 -50 -18 -58Q-20 -47 -10 -42Q6 -30 0 1Z"/>
      <path d="M-2 3Q-46 9 -64 -28Q-49 -21 -43 -24Q-22 -29 -2 3Z"/>
      <path d="M1 3Q22 -34 61 -15Q53 -17 39 -6Q28 9 1 3Z"/>
      <path d="M0 0C-4 -25 11 -57 34 -50L28 -45Q31 -9 0 0Z"/>
      <path d="M-2 0C9 29 -28 45 -43 23Q-37 27 -33 19Q-24 1 -2 0Z"/>
      <path d="M0 0Q35 2 39 31L33 28Q27 23 18 28Q0 32 0 0Z"/>
    </g>
    <path stroke="#cd833c" stroke-width="1.06" d="M-15 -46Q-5 -30 -9 -21M-43 -19L-19 -9M6 -11Q14 -34 26 -43M3 -12L12 -34M16 -5L42 -14M16 -2L26 -5M-12 15L-30 27M-12 20L-19 26M10 9L26 21M8 12L16 24"/>
    <path fill="#ef9337" stroke="none" d="M0 -9L8 -22L3 -5L16 -8L6 -1L14 10L3 4L-7 15L-5 5L-23 15L-8 1L-27 -13L-6 -4L-10 -18Z"/>
    <path stroke="#814a28" stroke-width="1.45" d="M0 2Q-8 -14 -22 -18M0 1Q-9 -19 -15 -24M0 1Q2 -15 -5 -23M0 -1Q7 -17 13 -18M1 1Q11 -10 20 -9"/>
    <path fill="#b74d1f" stroke-width="1.2" d="M-24 -20L-18 -20L-20 -16L-26 -16ZM-16 -27L-12 -26L-13 -22L-18 -24ZM-8 -25L-1 -26L-3 -21L-8 -22ZM10 -20L15 -22L17 -19L12 -16ZM16 -10L24 -13L24 -9L18 -7Z"/>
    <path fill="#b84c2f" stroke="none" d="M8 -28l2 -2l1 3l-2 1ZM16 -26l3 -1l-2 3ZM10 -17l-2 2l-1 -2ZM-18 6l3 -2l-1 3ZM-18 12l3 1l-2 2ZM-26 -7l4 -1l-2 3ZM8 15l2 2l-3 1ZM16 11l3 1l-2 2Z"/>
  </g>`

const shells=`
  <g stroke-width="1.75" transform="translate(46 174) rotate(-22)">
    <path fill="#d18053" opacity=".36" stroke="none" d="M-29 7L-11 2L17 0L27 15L24 20L38 23Q16 25 -7 19Z"/>
    <path fill="#ffebb6" d="M-25 2Q-32 -5 -23 -8Q-24 -14 -14 -14Q-10 -20 -4 -14Q7 -20 12 -10Q20 -10 19 -1Q25 3 17 9L21 16L10 15L4 20Q2 13 -8 12Q-24 10 -25 2Z"/>
    <path fill="#ec9167" stroke="none" d="M-22 -7L-17 -9L9 14L-5 11ZM-10 -14L-5 -14L11 11ZM1 -13L8 -11L12 6ZM14 -9L17 -2L14 8Z"/>
    <path d="M-23 -2L0 10M-15 -12L6 8M-3 -12L9 7M11 -9L13 7M-6 12L7 17L16 10" stroke-width="1.05"/>
  </g>
  <g transform="translate(95 207)" stroke-width="1.5">
    <path fill="#f6b978" d="M-24 3L-14 -4Q-10 -14 0 -10Q11 -13 14 -4L24 -1L16 2C15 12 -1 13 -5 6Q-12 9 -15 4Z"/>
    <path fill="#ffebb3" d="M3 10C-6 5 1 -9 10 -4Q17 1 10 6Q3 8 4 2Q5 -1 9 1"/>
    <path stroke-width="1" d="M-18 2L-13 1M-8 -5L-5 -8M-5 3Q-8 -4 1 -7M-10 3L-12 0M20 8L28 8M-15 11L6 11"/>
  </g>`

export const jacketArt=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" role="img" aria-label="An orange life jacket in the shallows. Two blue stitches beside the upper buckle, two shells and a white lily." fill="none" stroke="#5a3428" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
  <defs>
    <linearGradient id="shore-buoy" x2=".37" y2=".83">
      <stop stop-color="#ffc750"/><stop offset=".35" stop-color="#f88933"/><stop offset=".67" stop-color="#ef6928"/><stop offset="1" stop-color="#b63624"/>
    </linearGradient>
    <radialGradient id="shore-signal" cx=".36" cy=".21" r=".76">
      <stop stop-color="#ffb043"/><stop offset=".65" stop-color="#f37832"/><stop offset="1" stop-color="#cc4525"/>
    </radialGradient>
    <radialGradient id="shore-petal" cx=".55" cy=".6" r=".56">
      <stop stop-color="#ffbd76"/><stop offset=".56" stop-color="#fff9de"/><stop offset="1" stop-color="#fffef5"/>
    </radialGradient>
  </defs>
  <g transform="translate(0 7)">${tidePool}${jacket}${foam}${lily}${shells}</g>
</svg>`

// The cabin's three enamel dies, from the water to the sun.
const arrivalBells=`
  <g transform="translate(131 155)" stroke-width="1.7">
    <g fill="#f9bf55">
      <circle cx="-38" r="17.2"/><circle r="17.2"/><circle cx="38" r="17.2"/>
    </g>
    <g stroke-width="1.2">
      <circle cx="-38" r="14.6" fill="#12536b"/>
      <circle r="14.6" fill="#394578"/>
      <circle cx="38" r="14.6" fill="#a03c2b"/>
    </g>
    <g stroke="none">
      <path fill="#48d9cb" d="M-50 4Q-46 3 -43 -4C-38 -13 -25 -10 -28 -1Q-30 4 -34 0C-28 0 -31 -8 -36 -5Q-43 0 -31 7Q-42 13 -50 4Z"/>
      <path fill="#ecfff5" d="M-47 3L-42 -4Q-37 -12 -31 -6Q-36 -8 -40 -1ZM-46 5Q-40 4 -35 8Q-41 8 -46 5Z"/>
      <circle cx="-46" cy="-6" r="1.4" fill="#fffcd0"/>
      <path fill="#f7fffa" d="M-8 4Q-8 -1 -4 -4L-3 -2L-2 -6L6 -10L8 -10Q-2 -3 -8 6Z"/>
      <path fill="#a7d7fc" d="M-7 7L8 -10L6 -3L3 -1L5 -1L2 3L-1 3L0 4L-3 6Z"/>
      <path stroke="#ffe591" stroke-width="1.42" d="M-9 9Q-1 -4 7 -9"/>
      <path fill="#ffd463" d="M38 -13L40 -8L38 -6L36 -8ZM46 -8L45 -4L42 -4L42 -7ZM51 0L46 2L44 0L46 -2ZM46 8L42 7L42 4L45 4ZM38 13L36 8L38 6L40 8ZM30 8L31 4L34 4L34 7ZM25 0L30 -2L32 0L30 2ZM30 -8L34 -7L34 -4L31 -4Z"/>
      <circle cx="38" r="5.1" fill="#fff5a1"/><circle cx="36.7" cy="-1.8" r="1.8" fill="#fffbe1"/>
    </g>
  </g>`

const chartCoast=`
  <path fill="#65b6a5" opacity=".48" stroke="none" d="M63 48Q91 43 108 52L136 48Q169 39 199 51L196 66L188 72L193 85L189 112L174 127L149 125L146 131L109 129L79 136L67 115L77 97L72 81L63 70Z"/>
  <path fill="#3a9494" opacity=".32" stroke="none" d="M73 91L107 74L112 62L139 55L132 64L121 63L118 70L129 70L116 78L99 80L105 89L87 97ZM102 118L137 116L127 120L155 116L151 119L139 122L112 123L99 125Z M164 58L173 59L190 70L181 72L187 82L177 88Z"/>
  <path stroke="#fff1bc" stroke-width="1.5" d="M118 80L130 75L134 69M142 66L152 51L159 53M104 93L115 91M118 117L129 114L136 116M174 76L174 82M159 111L164 111M172 112L174 106"/>
  <path fill="none" stroke="#3d928c" stroke-width="1.06" d="M124 53L138 51M144 51L171 47M116 58L130 55M81 103L93 102M76 114L91 112M82 120L97 117M103 127L126 125M132 131L157 129M140 124L163 121M165 53L185 51M172 59L186 58"/>
  <path fill="#f5dc8d" stroke="#387579" stroke-width="1.65" d="M108 103L104 100L107 95L118 92L121 82L132 79L136 71L145 68L153 55L162 58L163 68L172 72L168 84L163 88L172 96L170 106L161 109L151 104L142 112L127 110L119 115L112 114L112 110L102 111Z M174 111L181 101L185 106L184 114L174 118Z M105 84L112 80L113 86L106 89Z"/>
  <path fill="#73975a" opacity=".8" stroke="none" d="M112 98L120 94L125 83L135 84L138 73L147 69L155 59L157 71L166 74L161 81L151 80L147 88L152 94L163 92L167 103L154 100L143 105L133 102L122 110L116 108Z"/>
  <path fill="#b8783b" stroke-width="1.05" d="M118 96L126 85L133 92L144 76L154 90L149 90L146 94L138 88L132 96Z"/>
  <path fill="#fff1ba" stroke="none" d="M121 94L126 87L128 92L125 91ZM138 87L144 78L146 85L143 83L143 87L140 85Z"/>
  <path stroke="#b74f32" stroke-width="2.25" stroke-dasharray="3.8 4" d="M94 110Q101 97 120 102C161 116 148 59 190 62"/>
  <path stroke="#ad402c" stroke-width="2.4" d="M184 57L195 67M193 56L185 68"/>
  <circle cx="94" cy="111" r="3.4" fill="#bd482c" stroke-width="1"/>
  <path stroke-width="1.15" d="M101 94L98 100M104 112L111 117L116 118M125 78L130 75M148 54L157 52M171 69L176 73L174 79M173 86L177 91M178 96L182 92M185 98L193 96M169 121L182 119"/>
  <g transform="translate(90 70) rotate(19)" stroke-width="1.05">
    <circle r="17" fill="#fff0b0" fill-opacity=".6"/>
    <circle r="13.4" stroke-dasharray="1 2.5"/>
    <path fill="#b68546" d="M-11 -11L0 -4L11 -11L4 0L11 11L0 4L-11 11L-4 0Z"/>
    <path fill="#fff1ba" d="M-22 0L-4 -4L0 -24L4 -4L22 0L4 4L0 24L-4 4Z"/>
    <path fill="#a53f2b" d="M0 -24V0L-4 -4Z M22 0H0L4 -4Z M0 24V0L4 4Z M-22 0H0L-4 4Z"/>
    <circle r="3.6" fill="#ffc449"/>
  </g>`

// A quick sketch in the clear space at the end of the route.
const marginSketch=`
  <g transform="translate(187 59) rotate(6 43 45)" stroke="#59301f" stroke-width="1.85">
    <path fill="#c98142" fill-opacity=".34" d="M23 32L30 19L63 14Q66 25 71 36L74 46L43 49Z"/>
    <path fill="#3a9380" fill-opacity=".78" d="M18 21Q25 22 31 13Q45 1 64 14Q73 19 80 15Q77 23 61 26L48 25Q34 18 18 21Z"/>
    <path fill="#e09749" d="M33 19C32 6 50 2 52 21Z"/>
    <path stroke-width="1.05" d="M43 10V18M36 15H50M55 30H68M58 36H67M23 23L40 20L53 25L66 24M75 21V32M79 19L84 28"/>
    <path fill="#b64824" stroke-width="1.1" d="M26 16L26 0M25 2L9 5L13 7L10 10L25 8Z"/>
    <path fill="#aa7137" fill-opacity=".28" d="M50 44Q68 33 82 40Q94 47 85 59L73 49L77 56L74 65L63 53Z"/>
    <path fill="#f7c37d" d="M13 44Q26 30 44 35C71 37 71 67 51 68Q24 76 14 60Q10 55 13 44Z"/>
    <path fill="#ef8c39" opacity=".52" stroke="none" d="M13 51Q17 33 40 36Q55 35 58 48L41 44L30 48L33 45L23 49Z"/>
    <path fill="#ecad68" d="M14 43C4 37 -4 52 4 64Q10 60 11 54L15 52L18 46ZM47 47C57 34 72 50 65 63L53 73Q50 69 49 60Q43 55 47 47Z"/>
    <path stroke-width="1.1" d="M1 52L6 50L11 54M3 58L7 56M49 52Q58 46 65 54M50 59Q55 54 65 60M52 64L58 62M71 46L78 48M80 45L86 47M26 63L29 67M36 62L38 67M50 43Q54 40 57 44Q57 49 53 47"/>
    <path fill="#4e291e" stroke="none" d="M19 46Q21 41 24 45Q26 50 21 51Q17 51 19 46M34 45C36 39 44 42 41 48Q37 53 34 45Z"/>
    <path d="M23 54Q29 59 35 53M28 35L18 27M32 34L39 26"/>
    <path fill="#468e67" stroke-width="1.1" d="M20 29Q4 12 0 35L7 29L7 33L12 28L17 32Z M39 26Q48 15 55 34L49 30L48 34L45 28L42 34Z"/>
    <path stroke-width="1.05" d="M5 70L20 67M12 75L33 74M38 76L57 78M57 73L81 69M66 76L76 75M77 35L82 36M83 29L86 31"/>
  </g>`

const curl=`
  <path fill="#ba7841" d="M276 24Q273 15 286 15L300 19Q315 24 312 42L304 176Q298 195 287 190L271 186Z"/>
  <path fill="url(#chart-roll)" d="M272 25C284 38 310 31 309 24Q315 30 314 58L309 87L310 127L306 174C301 199 266 193 268 178L272 87L269 83L272 78Z"/>
  <path fill="#ffecba" d="M269 27C268 10 306 10 310 23C314 37 267 37 276 23Q279 18 295 20"/>
  <path fill="#b77439" stroke-width="1.5" d="M287 19Q309 18 303 25Q298 31 280 27Q296 26 298 23Z"/>
  <path stroke-width="1.15" d="M289 15Q306 11 310 20M281 35L279 58M276 43L275 69M309 42L306 70M302 53L303 39M276 95L279 98M277 101L281 107M302 80L306 75M298 85L303 81M300 139L301 158M289 184L299 181"/>
  <path stroke="#ffefbd" stroke-width="2.3" d="M289 38L287 80M286 89L285 113M283 145L281 163"/>
  <path fill="#269e92" d="M270 117Q290 123 314 111L310 133Q286 144 268 138Z"/>
  <path fill="#136267" stroke="none" d="M272 125L300 122L291 128L308 121L308 131L280 137Z"/>
  <path stroke="#ffcd6d" stroke-width="1.4" d="M273 120Q290 126 311 115M270 135Q292 138 309 130"/>`

const seal=`
  <path fill="#197b77" d="M247 178Q269 184 291 172C310 155 326 157 341 165L327 172L336 190Q320 176 305 190Q283 204 253 195Z"/>
  <path fill="#38b49f" stroke="none" d="M274 184Q288 180 306 168Q316 161 331 165L321 169L325 172Q306 170 294 187L295 182L280 189Z"/>
  <path stroke="#ffe18a" stroke-width="1.45" d="M277 183Q291 176 308 166Q322 159 334 165M277 194Q292 194 308 183Q318 176 329 183"/>
  <path fill="#288e89" d="M270 165C259 195 283 212 306 222L286 221L283 232Q242 212 241 186Z"/>
  <path fill="#075a63" stroke="none" d="M244 185Q250 208 281 229L285 220L289 220Q261 204 266 184Z"/>
  <path stroke="#ffd774" stroke-width="1.3" d="M247 191Q253 205 281 225M268 189Q271 205 291 215"/>
  <path fill="#9f3623" d="M224 167Q215 152 227 149Q226 138 239 135Q245 129 255 134Q270 129 273 143Q284 150 278 161Q285 171 274 177Q270 194 254 189Q243 196 234 189Q220 184 224 167Z"/>
  <path fill="#dd4e2b" stroke="none" d="M229 158Q219 154 229 150Q230 137 243 138Q250 131 256 138Q270 131 271 147Q279 152 274 159Q283 168 270 174Q267 190 257 184Q241 192 234 184Q221 179 229 170Z"/>
  <circle cx="250" cy="160" r="19.8" fill="#af3324" stroke="#7c2e24" stroke-width="2.5"/>
  <circle cx="250" cy="160" r="16.9" fill="#bf4126" stroke="#f78e40" stroke-width="1.5"/>
  <path fill="#ffcb65" stroke-width="1.15" d="M250 145Q251 157 263 160Q251 162 250 176Q249 162 237 160Q249 157 250 145Z"/>
  <path stroke="#ffb064" stroke-width="1.8" d="M232 143Q238 137 244 139M227 166Q224 160 227 155M256 136L264 136M253 178Q266 177 269 163M241 151L244 149"/>
  <path stroke-width="1.2" d="M222 143L220 149M231 187L237 193M258 192L265 191M316 154L325 156M295 211L309 219"/>`

export const chartArt=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" role="img" aria-label="Nao’s rolled chart with Momo sketched beside the route, three bell symbols, a teal ribbon and a red wax seal." fill="none" stroke="#643922" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
  <defs>
    <linearGradient id="chart-parchment" x2=".98" y2=".1">
      <stop stop-color="#c88846"/><stop offset=".12" stop-color="#f3cc80"/><stop offset=".3" stop-color="#ffe8aa"/><stop offset=".59" stop-color="#f7d88e"/><stop offset=".78" stop-color="#fff0bb"/><stop offset="1" stop-color="#c78242"/>
    </linearGradient>
    <linearGradient id="chart-roll" x2="1" y2=".05">
      <stop stop-color="#ae622e"/><stop offset=".27" stop-color="#f4c677"/><stop offset=".48" stop-color="#fff0b2"/><stop offset=".72" stop-color="#efb55e"/><stop offset="1" stop-color="#99572f"/>
    </linearGradient>
  </defs>
  <path fill="#b58049" stroke="none" opacity=".28" d="M10 205L41 194L248 154L336 161L328 171L343 174L293 184L278 204L194 201L161 199L170 205L104 208L41 220L49 214Z"/>
  <g transform="translate(0 11) rotate(-7 180 120)">
    <path fill="#b36d35" d="M37 45L226 29L290 33L286 180L276 193L187 191L178 195L151 190L53 196Q36 196 33 185Z"/>
    <path fill="url(#chart-parchment)" d="M45 30Q124 27 150 35L164 31L204 34L214 30L287 27L283 90L275 98L281 99L276 183Q202 193 151 186L135 189L93 186L60 190Q38 193 37 182Z"/>
    <path fill="#ac7037" stroke="none" opacity=".35" d="M145 35L150 35L155 48L150 65L155 91L146 103L150 146L146 185L138 186L141 166L139 169L144 130L139 77L144 56L141 53Z M54 189L63 178L57 157L64 135L61 88L76 37L99 31L60 31ZM254 34L274 30L270 183L245 182L252 168L264 116L257 97L266 56Z"/>
    <path stroke="#995d32" stroke-width="1.4" d="M61 38L145 42L154 39L211 40L216 37L269 36M61 178L134 180L150 178L190 180L235 176M195 45L195 60M193 121L191 170M65 41L143 45M204 44L266 40M66 174L173 176M204 171L224 171"/>
    ${chartCoast}
    ${marginSketch}
    <path fill="none" stroke-width="1.25" d="M73 131L90 129M193 151L214 148M201 154L208 153M200 57Q226 48 262 54M217 192L228 191M258 51L261 47M262 55L265 52"/>
    <path fill="none" stroke="#fef6cf" opacity=".64" stroke-width="2.2" d="M148 37L147 52L150 90M147 94L150 115L148 131M150 170L150 185"/>
    ${arrivalBells}
    <path fill="none" stroke="#91562c" stroke-width="1.05" opacity=".84" d="M76 57L71 62M76 61L70 67M75 66L69 71M79 86L71 93M76 93L71 97M129 39L134 37M205 39L212 35M222 38L231 34M177 130L183 126M172 130L177 126M196 143L204 139M198 146L204 143M199 162L213 160M208 165L215 164M67 147L72 142M68 151L71 148M110 181L141 182"/>
    <path fill="#ac6d32" opacity=".53" stroke="none" d="M195 132l3 -2l2 2l-3 2ZM204 133l6 -1l-3 3ZM77 139l-3 4l-1 -2ZM121 49l2 -1l1 2l-3 1ZM236 47l4 -1l1 2l-3 2ZM67 162l4 1l-2 3Z"/>
    <path fill="url(#chart-roll)" d="M25 35Q29 19 53 23Q65 21 68 38L62 73L64 78L62 86L61 138L65 169L64 184Q61 208 35 197Q23 193 25 175L23 109L26 102L23 100Z"/>
    <path fill="#f8d58c" d="M25 185C25 171 65 169 63 184Q59 195 35 192Q21 181 48 181"/>
    <path fill="#a35e31" stroke-width="1.35" d="M33 184Q43 177 55 183Q57 190 39 187Q48 186 46 184Z"/>
    <path stroke-width="1.1" d="M39 28L33 62M30 66L29 94M61 34L54 81M56 89L55 130M52 105L51 117M60 148L60 169M29 158L30 173M24 85L30 79M25 90L28 87M21 128L21 151M31 35Q37 24 49 26M31 195L43 199"/>
    <path stroke="#fff6c3" stroke-width="2.4" d="M47 36Q41 77 42 112M42 123L45 168"/>
    ${curl}
    ${seal}
  </g>
</svg>`
