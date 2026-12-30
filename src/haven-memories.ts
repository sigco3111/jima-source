import {blueStitches} from './shore-memories.ts'

// The two pages of Haven, painted as little transparent plates over the journal paper.
const repeat = (n: number, draw: (i: number) => string) => Array.from({ length:n }, (_,i) => draw(i)).join('')

function leaf(x:number, y:number, angle:number, scale:number, pigment:string) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    <path d="M0 0Q-10-4-7-17L-4-28Q5-21 6-14Q9-6 0 0Z" fill="${pigment}" stroke="#476343" stroke-width=".75"/>
    <path d="M0 0Q2-13-4-28Q7-18 6-9L4-12Q6-5 0 0" fill="#fce890" opacity=".42"/>
    <path d="M0 3Q2-9-3-24M0-6L-5-13M0-11L3-16" stroke="#ffeba6" fill="none" stroke-width=".9"/>
  </g>`
}
function bloom(x:number, y:number, angle:number, scale:number, blush=false) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    ${repeat(5,i=>`<g transform="rotate(${i*72})">
      <path d="M0 2Q-7-4-5-10Q-4-13-1-13L0-11L2-14C9-13 6-4 0 2Z" fill="${blush?'#ff9784':'#fff9df'}" stroke="#aa6035" stroke-width=".7"/>
      <path d="M0 0L-4-9L-1-6L2-11L1-6L4-8Z" fill="${blush?'#df624b':'#ffc66b'}" opacity=".67"/>
      <path d="M-4-8L-3-11M2-11L3-12" stroke="#fffdf0" stroke-width="1.6"/>
    </g>`)}
    <circle r="3.5" fill="#ec9834" stroke="#a55220"/><circle r="1.6" cx="-1" cy="-1" fill="#fff284"/>
    ${repeat(7,i=>`<circle cy="-4.6" r=".8" fill="#ac501d" transform="rotate(${i*51.43})"/>`)}
  </g>`
}
function posy(x:number, y:number, angle:number, scale:number) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    ${leaf(-6,2,-76,1.25,'#598967') + leaf(-7,1,-42,1.01,'#99b44d') + leaf(1,8,16,1.21,'#487f63')}
    ${leaf(4,6,69,1.14,'#96b647') + leaf(-4,2,-107,.86,'#368277') + leaf(3,2,108,.92,'#386e50')}
    <path d="M4 1Q20-13 18-24M16-12L26-15" fill="none" stroke="#6a7537" stroke-width="1.5"/>
    <path d="M18-18Q11-25 18-30Q24-27 18-18M24-15Q26-23 32-19Q32-14 24-15" fill="#f8b34a" stroke="#b45f37"/>
    ${bloom(-8,-5,24,.94)+bloom(9,3,-9,.7,true)+bloom(-14,8,4,.53,true)+bloom(9,-8,9,.47)}
  </g>`
}
const fleck = (x:number,y:number,s:number) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-8Q.4-.7 5 0Q.6.7 0 8Q-.5.5-5 0Q-.4-.8 0-8" fill="#f4bc4d" stroke="#cb792a" stroke-width=".55"/>`

const wave = `<path d="M-20 1Q-10 0-6-8C2-21 19-13 17 1Q11-8 6-2C1 6 15 7 18 5Q13 12 6 11C-4 10-3 4-10 6Q-16 9-20 1" fill="#44d5cd"/>
  <path d="M-18 2Q-11 6-6 3C4-2 5 15 18 5Q10 18-1 10T-18 2M-6-8Q4-22 16-10Q20-5 17 1C15-4 12-6 9-4Q12-7 9-8C5-11 2-6-1-6L2-10Q-1-10-6-8" fill="#fff9e1"/>
  <path d="M-10 0C-2-3 2-16 14-7M-9 10Q1 14 4 17" stroke="#a3f3de" stroke-width="1.1" fill="none"/>
  <g fill="#fffce3"><circle cx="-11" cy="-9" r="2.3"/><circle cx="-16" cy="-4" r="1.2"/><circle cx="-5" cy="-14" r="1.1"/><circle cx="13" cy="1" r="1.5"/></g>`
const sun = `${repeat(8,i=>`<path transform="rotate(${45*i})" d="M0-${i%2?17:20}L3.2-12L0-9L-3.2-12Z" fill="#ffdb68"/>`)}
  <circle r="7.5" fill="#ffc435" stroke="#fff8b4" stroke-width="1.4"/><path d="M-5 1Q-6-5 2-5Q-3-3-5 1" fill="#fffcdc"/>`
const wing = `<path d="M-12 12Q-14 6-14 1L-10 3L-12-2Q-10-7-5-9L-5-4L-2-11Q8-16 16-16L12-6L6-4L11-4Q10 0 6 3L0 4L4 5Q-2 12-12 12" fill="#fffce5"/>
  <path d="M-12 12L15-15L9-6L4-3L9-3L5 2L-2 4L3 5Q-3 11-12 12" fill="#9ecde4"/>
  <path d="M-16 15Q-3 5 11-11Q-3 3-16 17" fill="#ffd565" stroke="#ffe3a2" stroke-width="1"/>`

function bell(x:number, y:number, i:number) {
  const [shade,glaze,ink,ribbon] = [
    ['#137583','#47d7c3','#154862','#218679'],
    ['#ca5925','#ffc342','#983427','#dc5030'],
    ['#789ab8','#fff9db','#3e477c','#9492ce'],
  ][i]
  const ornament = [
    'M-39 30Q-35 10-28 6C-26-6-28-31-15-33L16-33C28-30 25-5 29 5Q32 10 39 30Q30 26 18 30T-3 30T-24 30Q-31 32-39 30Z',
    'M-39 28Q-27 10-28-5Q-28-33-13-34H13Q28-33 28-5Q27 10 39 28Q4 38-39 28Z',
    'M-39 30Q-29 9-27-10Q-25-32-13-33H14Q27-29 27-9Q29 9 39 30Q33 27 28 30T11 30T-5 30T-22 30Q-30 33-39 30Z',
  ][i]
  const hem=i===1?'M-40 28Q0 36 40 28':'M-40 29Q-35 27-30 30T-10 30T10 30T30 30Q36 27 40 29'
  return `<g transform="translate(${x} ${y}) rotate(${[5,-2,-6][i]}) scale(${i===1?1.15:1})" stroke="#733d26" stroke-width="1.45">
    <path d="M0-57C-16-56-9-41 0-43C11-44 10-57 1-57M0-47V-36M0 32V48" fill="none" stroke-width="6"/>
    <path d="M0-57C-16-56-9-41 0-43C11-44 10-57 1-57M0-47V-36M0 32V48" fill="none" stroke="#ffbc52" stroke-width="3.2"/>
    <path d="M-6-50Q-6-56 0-56M5-47L7-49" fill="none" stroke="#fff4be" stroke-width="1.8"/>
    <path d="M0 46C-6 61 19 60 7 75Q-3 81 10 85Q0 81 12 75C30 60 7 59 4 48Z" fill="${ribbon}" stroke-width="1"/>
    <path d="M-1 45C3 57-17 62-10 72Q-4 78-16 88Q-9 86-5 79L-4 84C10 64-13 72 1 58Q6 52 2 46Z" fill="${ribbon}" stroke-width="1"/>
    <path d="M-1 54Q-10 63-6 70T-8 81M4 55Q20 65 11 72" fill="none" stroke="#ffe495" stroke-width="1.65"/>
    <path d="M-1 29C-14 40-5 46 0 51C11 41 8 36-1 29" fill="url(#mem-bell-gold)"/>
    <path d="M-5 43L4 43M-3 47H3" fill="none" stroke="#ffdf86"/>
    <ellipse cy="29" rx="39" ry="6.8" fill="#6c3025"/>
    <path d="${ornament}" fill="${glaze}"/>
    <path d="M-34 25Q-29 6-25 5L-24-14Q-13-13-4-21Q11-26 20-17L16-31Q29-19 25-1Q36 21 29 12L37 29Q23 25 9 29Q-10 25-34 25" fill="${shade}" opacity=".68" stroke="none"/>
    <path d="M-35 23Q-26 1-25-9L-23-4Q-23-32-11-29L-19-10L-17 4Q-24 11-35 23M22-20Q28-15 26-3L22-8" fill="#fffbe0" opacity=".66" stroke="none"/>
    ${[-1,1].map(d=>`<g transform="scale(${d} 1)">
      <path d="M16 22Q23 18 28 11M22 22L30 14M24 24L31 20M28 25L32 22M16-24L24-13M20-24L22-21M19-22L24-16" fill="none" stroke="${ink}" stroke-width=".72" opacity=".71"/>
      ${i===2?`<path d="M18 14Q27 11 28-13Q35-1 28 10L32 7Q31 19 16 23L24 14L16 21" fill="#fffae8" stroke="#a8794c"/><path d="M23 16Q28 9 29-5" fill="none" stroke="#a2bbcc"/>`:
        i===0?`<path d="M21-17C34-24 38-5 29 1C35-11 25-15 28-8Q23-8 21-17M22 13Q32 8 31 21Q27 13 22 21" fill="#a0f8d8" stroke="#2e8679"/>`:
        `<path d="M17 21Q30 14 30 6Q30 20 17 25M21-17Q27-23 26-5" fill="#fff1a7" stroke="#c16827"/>`}
    </g>`).join('')}
    <path d="${hem}" stroke-width="7" fill="none"/><path d="${hem}" stroke-width="4.5" fill="none" stroke="url(#mem-bell-gold)"/>
    <path d="M-19-29Q-25-34-13-36Q0-47 14-36Q24-33 19-29Q0-25-19-29Z" fill="url(#mem-bell-gold)"/>
    <path d="M-19-32Q-2-29 19-32M-12-35L-7-37" fill="none" stroke="#fff3b0"/>
    <circle r="25" cy="1" fill="#542321" opacity=".38" stroke="none"/>
    <circle r="24" cy="-1" fill="url(#mem-bell-gold)"/>
    <circle r="20.5" cy="-1" fill="${ink}" stroke="#fff097" stroke-width=".9"/>
    <g stroke="none" transform="translate(0 -1)">${[wave,sun,wing][i]}</g>
    <path d="M-21-9Q-17-20-4-23M17 14L21 8" stroke="#fffade" stroke-width="2" fill="none"/>
  </g>`
}
const gold = (id:string) => `<defs><linearGradient id="${id}"><stop stop-color="#ba622f"/><stop offset=".23" stop-color="#ffcd55"/><stop offset=".37" stop-color="#fff1a3"/><stop offset=".57" stop-color="#ed922f"/><stop offset=".87" stop-color="#ffc856"/><stop offset="1" stop-color="#b3572d"/></linearGradient></defs>`
export const bellsArt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" role="img" aria-label="Three bells of Spring Hall beneath a flowering branch" stroke-linecap="round" stroke-linejoin="round">
  ${gold('mem-bell-gold')}
  <path d="M29 128Q22 131 14 138Q23 103 64 90L34 89Q144 40 166 54Q296 38 302 60L352 61Q343 69 328 71Q350 95 309 119L333 114Q324 148 296 154L311 160Q280 160 245 174L256 182Q169 169 110 176L81 189L88 175Q60 188 23 183Q27 164 48 144L10 156Z" fill="#70b5a1" opacity=".19"/>
  <path d="M8 103Q133 39 325 76L313 81L350 80M24 151Q201 120 344 165L246 173L264 180L104 173L56 181" fill="#f7c069" opacity=".3"/>
  <g fill="none" stroke="#ad6337">
    <path d="M62 42Q108 89 177 56Q253 88 300 42" stroke-width="3.7"/><path d="M62 42Q108 89 177 56Q253 88 300 42" stroke="#fff0bf" stroke-width="2"/>
    <path d="M22 22Q56 46 180 47Q296 45 338 16L331 31L344 29Q299 56 180 61Q60 59 18 36L29 35Z" fill="#a85433" stroke="#6a3928" stroke-width="2"/>
    <path d="M33 32Q86 54 176 51Q85 55 33 32M221 51Q296 46 330 24L317 36Q290 48 221 51" fill="#f3a05b" stroke="#f2ad6d"/>
    <path d="M70 49Q128 61 139 55T195 56M238 51Q250 55 304 42M41 41L61 47" stroke="#602e22"/>
    ${[123,236].map(x=>`<g transform="translate(${x} 69)"><circle r="4.4" fill="#df4125"/><circle cx="-7" r="3" fill="#ffca46"/><circle cx="7" r="3" fill="#ffca46"/><path d="M0 6Q3 11 0 14Q-4 12 0 6" fill="#ffcc54"/></g>`).join('')}
    ${[81,178,276].map((x,i)=>`<g transform="translate(${x} ${i===1?54:47}) rotate(${[7,0,-7][i]})">
      <path d="M0-3V16" stroke="#69311e" stroke-width="5"/><path d="M0-3V16" stroke="#f8bc46" stroke-width="2.4"/>
      ${[-4,3].map(u=>`<rect x="${u-3}" y="-10" width="6" height="21" rx="3" fill="url(#mem-bell-gold)" stroke="#753c23"/>`).join('')}
    </g>`).join('')}
  </g>
  ${posy(44,37,6,.96)+posy(312,37,-8,1)+posy(145,45,15,.64)}
  ${leaf(302,47,205,.89,'#5a9f62')+leaf(56,42,139,.8,'#9fb54b')}
  ${bell(76,115,0)+bell(180,126,1)+bell(282,114,2)}
  ${fleck(25,101,1.1)+fleck(34,90,.5)+fleck(125,173,1)+fleck(240,89,.76)+fleck(340,115,1)+fleck(324,166,.62)}
  <path fill="#f58c68" d="M24 78Q11 74 15 66Q22 65 24 78M297 192Q308 179 313 186Q312 191 297 192M144 202Q134 192 129 197Q130 202 144 202M333 78Q343 79 345 69Q336 67 333 78"/>
</svg>`

// Same stamp, finger spread and three pigments as the cloth in village-story-boat.
// Keep the palm creases, leaving out the inscription in this small, wordless sketch.
function handprint(i:number) {
  const size=[.93,.81,.64][i]*.187
  const ink=['#a1412e','#315683','#087e70'][i]
  const palm='M-58 55Q-71 36-71 1L-74-23Q-69-39-49-30Q-37-43-16-36Q0-46 18-36Q44-44 58-26L56 5Q58 17 73 4L92-13Q110-25 114-12Q118-3 100 16L71 57Q46 89 24 88Q4 83-8 92Q-42 99-58 55Z'
  const fingers=repeat(4,j=>{
    const length=[73,110,124,102][j]
    const x=-62+j*35,y=-37-(j===0?0:7)
    const lean=(j-1.5)*(.19+.045*i)
    const a=x+Math.sin(lean)*length,b=y-Math.cos(lean)*length
    return `M${x-13} ${y}C${x-16} ${y-25} ${a-14} ${b+14} ${a-13} ${b}C${a-12} ${b-18} ${a+10} ${b-18} ${a+13} ${b}L${x+13} ${y}Q${x} ${y+9} ${x-13} ${y}Z`
  })
  return `<g transform="translate(${[137,180,223][i]} ${[78,77,75][i]}) rotate(${[-.15,.09,.24][i]*180/Math.PI}) scale(${size} ${size*(1-.045*i)})">
    <path d="${palm+fingers}" fill="${ink}"/>
    <path d="M-67-13Q-34-2-4-13M-58 20Q-30-3 29 12M52 6Q8 16 10 66M-40 29Q-19 68-6 69" stroke="#fff1bd" opacity=".44" stroke-width="4" fill="none"/>
  </g>`
}
function wheel(s:number){
  const [base,mid,tip]=s<0?['#10404c','#1ca59d','#94f2b1']:['#392c59','#8463b4','#ffb4ba']
  return `<g transform="translate(${180+s*43} 157)">
    <circle r="40" fill="#482b29" stroke="#512528" stroke-width="3"/>
    <circle r="38" fill="#27394b" stroke="#ffbb5c" stroke-width="1.8"/>
    <circle r="33" fill="${base}" stroke="url(#mem-sail-gold)" stroke-width="1.8"/>
    ${repeat(12,i=>`<circle transform="rotate(${i*30+15})" cy="-35.8" r="1.18" fill="#ffd56c"/>`)}
    ${repeat(9,i=>`<g transform="rotate(${40*i+20})">
      <path d="M0-4Q-11-17 8-29Q13-10 0-4" fill="${mid}"/>
      <path d="M0-4Q-11-17 8-29Q-1-20 0-4" fill="${tip}" opacity="${i%3?.4:.84}"/>
      <path d="M-1-7Q-2-16 6-25" fill="none" stroke="${tip}" stroke-width=".9"/>
    </g>`)}
    <circle r="5.2" fill="url(#mem-sail-gold)" stroke="#633024" stroke-width="1.4"/>
    <circle r="1.7" fill="#6d3732"/>
  </g>`
}
function prow(s:number) {
  return `<g transform="translate(180) scale(${s} 1)" stroke="#723831" stroke-width="1.5">
    <path d="M43 28L127 94" fill="none" stroke-width="2.5"/><path d="M43 27L127 93" stroke="#f1bf71" stroke-width="1"/>
    ${[86,99,112].map((x,i)=>`<circle cx="${x}" cy="${Math.round(28+(x-43)*.786)}" r="3.25" fill="${i===1?'#da5432':'#f5a947'}"/>`).join('')}
    <path d="M46 187L54 214H75L82 171ZM51 139L97 212L111 208L68 141Z" fill="#a75a39"/>
    <path d="M58 195L64 209M79 192L93 207M94 198L99 206" stroke="#e59d5e"/>
    <path d="M45 210L47 220H118L114 209Z" fill="#859b91"/><path d="M45 210H114L100 214H47" fill="#e0d4a3" stroke="none"/>
    <path d="M139 114Q156 85 137 82C121 80 131 99 123 95Q125 77 132 76Q155 64 152 104Z" fill="url(#mem-sail-gold)"/>
  </g>`
}
export const sailArt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" role="img" aria-label="First Boat on the garden terrace. Three handprints on its open sail, with two blue stitches beside the red hand." stroke-linecap="round" stroke-linejoin="round">
  ${gold('mem-sail-gold')}
  <path d="M13 117Q30 89 50 89Q58 43 90 56Q122 11 151 35Q206 11 235 29Q278 23 292 59Q308 53 325 77L308 80L346 84Q333 118 311 123L329 134L262 141L51 147Z" fill="#71c4be" opacity=".23"/>
  <path d="M16 104Q30 71 62 77Q71 65 79 69Q94 31 130 51L197 109H13M240 88Q251 47 277 63Q291 48 301 74Q321 65 333 85Z" fill="#fffdf1" opacity=".82"/>
  <path d="M47 182Q35 165 40 157L46 171L49 166Q58 171 62 188L68 183L74 209L33 197L16 176Q41 176 47 182M313 194Q312 170 333 155L324 176L337 172L326 190L350 178L311 211L286 199L289 186L302 190L311 175" fill="#659659" opacity=".55"/>
  <path d="M14 206Q36 190 76 192L40 187L227 189L218 195L307 187L342 196L320 205L346 214L251 228L266 232L57 224L74 218L7 214" fill="#70966b" opacity=".28"/>
  <path d="M20 224L28 221H74L57 224M160 212L153 219H190L220 221L200 214ZM251 216L258 222H295L283 216M299 227H320L313 229" fill="#a69b78" opacity=".63"/>
  <path d="M32 218Q206 202 313 219L179 223L211 225L85 223Z" fill="#47706a" opacity=".45"/>
  ${prow(-1)+prow(1)}
  <g stroke="#692f24" stroke-width="1.65">
    <path d="M177 13H183L185 124H174Z" fill="#a15338"/>
    <circle cx="180" cy="12" r="6.3" fill="url(#mem-sail-gold)"/>
    <path d="M114 27H246Q255 61 258 103Q180 122 102 103Q104 63 114 27Z" fill="#fff8da"/>
    <path d="M114 27Q202 29 246 27L251 54L241 35L187 32L162 36L120 33L107 84L112 45M103 101Q177 108 252 94L246 63L258 103Q157 122 103 101" fill="#f1ba71" opacity=".5" stroke="none"/>
    <path d="M107 99Q182 117 253 99M115 32L107 97M245 32L254 97" fill="none" stroke="#c76239"/>
    <path d="M110 94Q181 112 250 94M118 34L111 93M242 34L249 92" stroke="#ad6338" stroke-dasharray="2 3" stroke-width=".85" fill="none"/>
    <path d="M111 86L115 63L120 49L120 74L116 93ZM158 36L161 100L169 80L163 93L164 51ZM203 43Q211 80 200 96L206 71L202 78M240 43L251 84L247 79L248 87L241 63" fill="#e69e52" opacity=".24" stroke="none"/>
    <path d="M116 80L119 64M159 52L159 77M160 89L161 99M201 84L206 61M239 45L245 71" fill="none" stroke="#bc8152" opacity=".4" stroke-width=".8"/>
    <path d="M100 22Q186 25 260 22L260 28H100Z" fill="#814a32"/>
    <path d="M106 24L246 25" stroke="#f7bd6e"/>
    ${repeat(5,i=>`<rect x="${106+i*36}" y="20" width="4.8" height="10.5" rx="2" fill="url(#mem-sail-gold)" stroke-width="1"/>`)}
  </g>
  ${repeat(3,handprint)}
  <g transform="translate(152 85) scale(.61)">${blueStitches}</g>
  <g stroke="#612e29" stroke-width="1.9">
    <path d="M30 90Q65 125 180 115Q287 123 330 90Q296 187 221 191H139Q67 191 30 90Z" fill="#b9633b"/>
    <path d="M65 155Q192 178 295 155L274 173Q234 198 180 190Q94 196 65 155" fill="#7b3831" stroke="none"/>
    <path d="M41 114L66 127L88 157L104 165L106 176L82 163L74 160L65 151M266 166L275 141L312 119L307 132L292 153Z" fill="#df8b4c" stroke="none" opacity=".77"/>
    <path d="M44 121Q61 130 83 134M56 135Q64 139 78 140L73 141Q75 143 85 143M281 135Q307 129 309 125M284 146L296 143L289 143L306 137M151 173Q173 177 192 173" fill="none" stroke="#682f2b" stroke-width=".86" opacity=".63"/>
    <path d="M38 108Q61 137 180 131Q308 134 322 108M47 127Q77 152 179 149Q295 151 313 125M62 149Q120 170 180 165Q263 168 300 148M85 169Q161 191 276 170" fill="none"/>
    <path d="M72 144L108 148M154 133L223 135M87 163L143 165M171 168H206M96 176L128 184M246 146L285 138M253 164L292 154M184 182L201 182" stroke="#efa458" fill="none" stroke-width="1.2"/>
    <path d="M28 89Q61 123 180 115Q311 119 332 89L325 106Q274 137 180 127Q60 131 36 105Z" fill="#23455b"/>
    <path d="M27 89Q61 123 180 115Q311 119 332 89" stroke-width="5" fill="none"/>
    <path d="M27 89Q61 123 180 115Q311 119 332 89M36 104Q68 132 180 126Q284 133 325 105" fill="none" stroke="#ffcf62" stroke-width="2.7"/>
    <path d="M45 103Q70 116 93 116M284 112Q304 108 317 101" stroke="#fff5c2" fill="none"/>
    <path d="M60 152H300V162H60Z" fill="#ec9b4a"/>
  </g>
  ${wheel(-1)+wheel(1)}
  ${['#173946','#f9ab4a','#8cfff1'].map((c,i)=>`<path d="M61 157H106Q137 157 137 126Q180 101 223 126Q223 157 254 157H299" stroke="${c}" stroke-width="${[8,5.5,3.4][i]}" fill="none"/>`).join('')}
  <g stroke="#693831" stroke-width="1.8">
    ${[60,300].map(x=>`<circle cx="${x}" cy="157" r="16" fill="#264b56"/><circle cx="${x}" cy="157" r="12" fill="#ffcc55" stroke="#ec9346"/>`).join('')}
    <circle cx="60" cy="157" r="10" fill="#fffcca" stroke="#ffed83"/>
    <path d="M297 169L292 185L297 184L298 179L300 186L306 184L302 169" fill="#e65135"/><path d="M297 175L303 175M298 170H302" stroke="#ffb944"/><path d="M298 145Q287 157 298 169M302 145Q313 157 302 169" fill="none"/>
    <ellipse cx="299" cy="155" rx="4" ry="7" fill="#fffac0" stroke="none"/>
  </g>
  ${leaf(41,205,-22,1.8,'#517d5d')+leaf(326,211,30,1.74,'#72a056')}
  ${posy(51,202,-13,1.02)+posy(307,209,13,.92)}
  ${fleck(89,49,.8)+fleck(281,46,.57)+fleck(327,135,.87)+fleck(37,137,.72)+fleck(25,70,.56)}
</svg>`
