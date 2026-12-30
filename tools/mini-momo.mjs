// One stride contains two rises of the shell. The far feet take the
// opposite beat and the tips of the feelers lag the shell by a few frames.
const motion=`<style>
@keyframes mm-rise{0%,100%{transform:translateY(.8px)}50%{transform:translateY(-3px)}}
@keyframes mm-step{
  0%,100%{transform:translate(2px,var(--mm-land,0px)) rotate(-6deg)}
  44%{transform:translate(-2px,var(--mm-push,0px)) rotate(6deg)}
  53%{transform:translate(-2px,calc(var(--mm-push,0px) - 2px)) rotate(7deg)}
  74%{transform:translate(0,-9px) rotate(-1deg)}
  93%{transform:translate(2px,calc(var(--mm-land,0px) - 3px)) rotate(-7deg)}
}
@keyframes mm-blink{0%,54%,60%,100%{transform:scaleY(1)}57%{transform:scaleY(.09)}}
@keyframes mm-wind{from{transform:rotate(-4deg) scaleX(.95)}to{transform:rotate(5deg) scaleX(1)}}
@keyframes mm-frond{from{transform:rotate(-3deg)}to{transform:rotate(2deg)}}
@keyframes mm-amber{from{opacity:.22}to{opacity:.75}}
#mini-momo .mm-shell{animation:mm-rise .32s ease-in-out infinite}
#mini-momo .mm-foot{animation:mm-step .64s linear infinite}
#mini-momo .mm-eye{animation:mm-blink 3.8s ease-in-out infinite}
#mini-momo .mm-flag{animation:mm-wind .37s ease-in-out infinite alternate}
#mini-momo .mm-feelers{transform-origin:146px 81px;animation:mm-frond .32s -.11s ease-in-out infinite alternate}
#mini-momo .mm-glow{animation:mm-amber 1.6s ease-in-out infinite alternate}
@media(prefers-reduced-motion:reduce){#mini-momo *{animation:none!important}}
</style>`

const paint=`<defs>
  <radialGradient id="mm-cheek" cx=".65" cy=".75" r=".8">
    <stop stop-color="#fff0c8"/><stop offset=".38" stop-color="#ffe2ae"/><stop offset=".62" stop-color="#ffa971"/><stop offset=".83" stop-color="#f08a47"/><stop offset="1" stop-color="#b55330"/>
  </radialGradient>
  <radialGradient id="mm-cream" cx=".63" cy=".22" r=".76">
    <stop stop-color="#fff1c9"/><stop offset=".65" stop-color="#ffdc9f"/><stop offset="1" stop-color="#c77c50"/>
  </radialGradient>
  <linearGradient id="mm-blend" x2="0" y2="1">
    <stop stop-color="#ffe0b6" stop-opacity="0"/><stop offset=".46" stop-color="#ffe9bc"/><stop offset=".76" stop-color="#fbd59e"/><stop offset="1" stop-color="#b66543"/>
  </linearGradient>
  <linearGradient id="mm-joint" x2=".17" y2=".96">
    <stop stop-color="#ffbd71"/><stop offset=".33" stop-color="#cf6437"/><stop offset=".57" stop-color="#a7442b"/><stop offset=".93" stop-color="#672631"/>
  </linearGradient>
  <linearGradient id="mm-toe" x2=".92" y2=".38">
    <stop stop-color="#ad4130"/><stop offset=".38" stop-color="#ff945b"/><stop offset=".64" stop-color="#e56a3b"/><stop offset="1" stop-color="#8e3029"/>
  </linearGradient>
  <linearGradient id="mm-roof" x2="0" y2="1">
    <stop stop-color="#c3d358"/><stop offset=".38" stop-color="#65ac50"/><stop offset=".77" stop-color="#2e8364"/><stop offset="1" stop-color="#144559"/>
  </linearGradient>
  <linearGradient id="mm-palm" x2=".9" y2=".46">
    <stop stop-color="#5b8838"/><stop offset=".54" stop-color="#c1d649"/><stop offset=".84" stop-color="#ffe571"/><stop offset="1" stop-color="#7fa849"/>
  </linearGradient>
  <linearGradient id="mm-iris" x2="0" y2="1">
    <stop stop-color="#172947"/><stop offset=".58" stop-color="#15253d"/><stop offset=".8" stop-color="#28506a"/><stop offset="1" stop-color="#c87c43"/>
  </linearGradient>
  <radialGradient id="mm-light" cy=".38" r=".7">
    <stop stop-color="#fffde1"/><stop offset=".64" stop-color="#ffde74"/><stop offset="1" stop-color="#e7652d"/>
  </radialGradient>
  <radialGradient id="mm-aura">
    <stop stop-color="#ffdd62"/><stop offset="1" stop-color="#ffae36" stop-opacity="0"/>
  </radialGradient>
  <g id="mm-leg">
    <path fill="url(#mm-joint)" d="M24 -6C17 -25 -16 -23 -28 -6Q-33 -1 -31 8L-15 24Q15 33 24 -6Z"/>
    <path fill="#ffc777" opacity=".76" stroke="none" d="M-30 5Q-21 -12 0 -14L-7 -15Q11 -20 22 -6Q9 -22 -9 -17Q-22 -14 -30 5"/>
    <path fill="none" stroke="#913924" stroke-width=".8" d="M-23 -8Q-6 -19 5 -14M-16 -7Q-5 -14 9 -12M3 -6L9 -8"/>
    <path fill="#77322a" d="M-33 9Q-28 0 -18 -1Q4 -2 3 18L-4 33L-30 21Z"/>
    <path fill="none" stroke="#f7ae59" stroke-width="2" d="M-33 8C-27 -6 -1 -4 1 15"/>
    <path fill="#913626" d="M-7 -3Q4 -14 10 -3Q17 8 4 12Q-4 13 -7 -3Z"/>
    <path fill="none" stroke="#ffd675" stroke-width="1.8" d="M9 9C0 15 -12 -1 1 -6Q9 -8 9 1Q6 7 2 3Q0 1 2 0"/>
    <path fill="url(#mm-toe)" d="M-30 8C-15 -2 2 12 -3 26C-8 43 -21 52 -22 65Q-44 42 -37 20Q-35 12 -30 8Z"/>
    <path fill="url(#mm-cream)" stroke="none" d="M-38 24L-32 27Q-25 21 -16 24L-11 28L-4 27L-10 40L-16 38Q-23 33 -30 38L-34 36L-37 39Q-39 31 -38 24"/>
    <path fill="#ffd593" stroke="none" d="M-30 14Q-25 4 -13 10Q-9 16 -19 17Q-30 20 -30 14"/>
    <path fill="none" stroke="#ffc27f" stroke-width="1.5" d="M-36 23Q-33 4 -17 6M-34 40Q-32 48 -28 52"/>
    <path fill="none" opacity=".48" stroke="#9f4528" stroke-width=".83" d="M-32 20L-34 31M-23 23L-24 29M-16 24L-21 32M-11 31L-16 37M-28 42L-25 52M-18 42Q-25 48 -23 58M-8 15L-9 23"/>
    <path fill="none" stroke="#fff2b5" stroke-width="1.35" d="M-31 0Q-26 -4 -21 -3M-32 16L-29 12M-31 29L-29 27"/>
  </g>
  <g id="mm-chime" stroke-width=".8">
    <path d="M0 0V11"/>
    <path fill="#f9a345" d="M-1 17L0 22L1.5 16"/>
    <path fill="url(#mm-light)" d="M-5 16Q-3 15 -3 12C-2 8 2 8 3 12Q3 14 5 16Q1 19 -5 16Z"/>
  </g>
  <g id="mm-sprig" fill="url(#mm-palm)" stroke="#5c6228" stroke-width=".8">
    <path d="M0 0Q2 -13 -9 -16L-1 -4Q-9 -15 -20 -8Q-10 -8 0 0M-1 0Q-17 -10 -20 0Q-12 -4 -1 0Q1 -10 7 -12Q5 -4 -1 0"/>
    <path d="M-15 -10Q-7 -10 -2 -4M-5 -11L-3 -8" stroke="#fff599" fill="none"/>
  </g>
  <g id="mm-frond" fill="url(#mm-palm)" stroke="#40552a" stroke-width="1">
    <path d="M0 0Q-6 -9 -16 -7L-10 3Q-6 1 0 0"/>
    <path d="M-3 -1Q3 -13 22 -6Q29 -4 33 4Q20 -2 18 3Z"/>
    <path d="M-1 0Q23 -8 35 8Q42 15 44 32L32 16L32 21Q25 13 15 11Z"/>
    <path d="M-2 0Q15 -3 22 10Q28 20 24 32Q22 19 18 18L16 23Q12 11 7 11L6 17Z"/>
    <path d="M-2 0Q14 -1 10 19L2 11L1 16Z"/>
    <path fill="none" stroke="#fff695" stroke-width="1.1" d="M0 -1Q24 -8 37 14M1 1Q16 3 21 14M3 -5Q13 -10 22 -5"/>
  </g>
</defs>`

// A little vertical travel at the shoulder keeps each leading toe on
// the progress line during the backward sweep, even at full extension.
const leg=(x,y,scale,angle,delay,far=false,contact='')=>`
  <g transform="translate(${x} ${y})">
    <g class="mm-foot" style="animation-delay:-${delay}s;${contact}">
      <use href="#mm-leg" transform="rotate(${angle}) scale(${far?-scale:scale} ${scale})"/>
    </g>
  </g>`

const cabin=`
  <path d="M79 33V10" stroke="#ffbf61" stroke-width="3"/>
  <circle cx="79" cy="9" r="3" fill="#ffe286"/>
  <g transform="translate(78 12)">
    <g class="mm-flag">
      <path fill="#e44132" stroke="#ffaf56" stroke-width="1" d="M0 0C-15 0 -33 -4 -52 5L-46 9L-51 15Q-36 12 -29 13Q-13 16 0 12Z"/>
      <path fill="#ff7d41" stroke="none" d="M-47 5Q-35 0 -12 2L-26 5Q-34 4 -47 5"/>
      <path fill="#ffea8c" stroke="none" d="M-8 1Q-8 6 -3 6Q-8 6 -8 11Q-8 6 -13 6Q-8 6 -8 1"/>
    </g>
  </g>
  <path fill="#803928" d="M50 46L122 25L170 41Q166 68 177 91L137 112L33 102Q61 70 50 46Z"/>
  <path fill="url(#mm-joint)" d="M45 45Q60 76 43 95L99 86L98 47Z"/>
  <path fill="none" stroke="#622b25" stroke-width="1.1" d="M54 59L96 63M55 65L92 69M54 71L95 75M53 76L97 83M107 53V80M116 55V79M129 54V86M145 50V89M156 54V79"/>
  <path fill="#45212c" d="M61 69Q61 52 74 56Q85 58 84 73L60 77Z"/>
  <path fill="url(#mm-light)" d="M64 72Q64 56 74 58Q82 59 81 71Z"/>
  <path fill="none" stroke-width="1.5" d="M73 58L72 72M64 65H81"/>
  <path fill="#d47137" d="M90 47L102 47Q97 69 117 84L97 92Q81 69 90 47M158 43L168 41Q161 57 176 87L163 92Q152 64 158 43Z"/>
  <path fill="#fdb65d" stroke-width="1.3" d="M105 68Q104 44 132 43Q152 43 158 69Q146 53 132 54Q117 54 105 68Z"/>
  <path fill="#235068" d="M109 64Q128 44 157 67L155 71Q129 56 109 68Z"/>
  <path fill="none" stroke="#ffcb62" stroke-width=".97" d="M111 65L115 65L117 61L121 63L124 59L129 61L133 58L137 62L142 60L145 64L149 63"/>
  <path fill="url(#mm-joint)" d="M28 74Q33 78 42 72C57 60 69 65 74 80Q94 76 106 87L94 98Q68 90 54 100L39 107Q30 89 28 74Z"/>
  <path fill="none" stroke="#f49941" stroke-width="3" d="M39 77C45 65 66 69 61 77Q57 85 52 79Q50 76 55 76M44 89Q55 83 61 91Q74 74 92 87"/>
  <path fill="none" stroke="#8b3825" stroke-width="1" d="M35 81Q51 68 49 77Q50 85 59 83M40 95Q46 88 55 93M66 78L70 82M50 50L59 53M103 50L109 45M110 69L111 76M114 67L114 73M118 69L119 76"/>
  <path fill="none" stroke="#ffd779" stroke-width="1.4" d="M36 77Q46 65 55 68M59 78L57 79M64 88Q72 80 77 81"/>
  <path fill="#8e3a26" d="M27 39Q39 49 64 41Q127 10 150 22L182 44L188 38Q187 56 164 49Q137 31 109 50Q82 67 34 51Z"/>
  <path fill="url(#mm-roof)" stroke="#613028" d="M26 37Q39 46 61 32Q83 12 115 16Q142 8 164 28Q183 46 188 36Q182 52 161 42Q135 27 105 44Q76 58 40 46Z"/>
  <path fill="#287466" stroke="#1c514b" stroke-width="1" d="M58 37L69 28L76 32L83 21L97 20L86 33L80 33L70 41L58 40Z M69 44L80 34L90 36L101 26L107 31L94 41L83 41L79 46Z"/>
  <path fill="none" stroke="#cde963" stroke-width="1.45" d="M43 42Q58 38 64 32M71 27L82 22M80 36L88 33M90 29L98 23M154 24Q173 41 180 40"/>
  <path fill="#88392a" d="M99 41Q94 6 122 6Q143 5 150 38Z"/>
  <path fill="url(#mm-light)" d="M105 38Q101 13 123 12Q142 13 142 35Z"/>
  <path fill="none" stroke="#8f4829" stroke-width="2.35" d="M123 13V37M105 26L142 24"/>
  <path fill="url(#mm-roof)" d="M92 34Q107 -9 137 10Q149 16 153 33Q143 11 124 11Q107 10 92 34Z"/>
  <path fill="#ee8a3c" d="M84 46Q115 23 157 38L162 42Q132 33 111 40L90 49Z"/>
  <path fill="none" stroke="#ffd37d" stroke-width="1.55" d="M25 37Q48 53 81 48Q115 25 159 39M101 22Q111 7 127 9M108 23L113 18"/>
  <g fill="url(#mm-aura)" class="mm-glow" stroke="none">
    <circle cx="123" cy="25" r="20"/><circle cx="73" cy="65" r="16"/>
  </g>
  <path fill="none" stroke="#e6a454" d="M38 48L25 40L13 58M25 40L29 53M173 46L189 38L200 56"/>
  <use href="#mm-chime" x="13" y="57"/><use href="#mm-chime" x="29" y="50"/>
  <use href="#mm-chime" x="39" y="49"/><use href="#mm-chime" x="187" y="40"/>
  <use href="#mm-chime" x="200" y="54"/>
  <use href="#mm-sprig" transform="translate(85 83) scale(.86)"/>
  <use href="#mm-sprig" transform="translate(100 86) scale(.7)"/>
  <use href="#mm-sprig" transform="translate(162 84) scale(-.7 .7)"/>`

const eye=(x,y,w,a)=>`
  <g transform="translate(${x} ${y}) rotate(${a}) scale(${w} 1)">
    <g class="mm-eye">
      <ellipse rx="10.6" ry="10.9" fill="url(#mm-iris)" stroke="#983d34" stroke-width=".9"/>
      <ellipse rx="8" ry="8.8" cy="-.3" fill="#11152f" stroke="none"/>
      <path d="M-9 0Q-4 -4 4 -1L10 2Q10 -10 -1 -10Q-9 -9 -9 0" fill="#5775a0" opacity=".37" stroke="none"/>
      <g fill="#fff9da" stroke="none">
        <ellipse cx="3.1" cy="-4" rx="3.2" ry="3.3"/>
        <circle cx="-.9" cy="-6.3" r=".85"/>
        <circle cx="-4" cy="5" r="1.3" fill="#ffdc82"/>
        <circle cx="-2" cy="6.5" r=".6"/>
      </g>
    </g>
  </g>`

export const miniMomo=`<svg id="mini-momo" viewBox="0 0 240 180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" stroke="#582938" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
  ${motion}${paint}
  ${leg(164,117,.79,-9,.13,true)}
  ${leg(41,113,.8,9,.07)}
  ${leg(61,112,.88,-3,.38)}
  ${leg(194,114,.98,-1,.32,true,'--mm-land:4px;--mm-push:-.8px')}
  <g class="mm-shell">
    ${cabin}
    <path fill="url(#mm-cheek)" d="M58 121C61 87 93 80 112 82Q141 72 168 84C200 92 210 128 186 149Q166 168 119 162Q77 161 61 139Z"/>
    <path fill="url(#mm-blend)" stroke="none" d="M60 116Q134 98 197 109Q206 135 184 149Q166 167 119 161Q65 158 60 134Z"/>
    <path fill="none" stroke="#9d502e" stroke-width="1.1" opacity=".53" d="M113 143Q115 154 125 161M142 146Q144 158 151 162M170 143Q171 153 167 159M85 138Q104 148 124 144M105 152Q137 149 151 153M121 88Q112 88 96 98M124 93L113 96M95 109L110 103"/>
    <path fill="none" stroke="#ffcb88" stroke-width="1.4" d="M112 84Q157 72 182 92M98 99L111 93M189 98L193 104"/>
    <g class="mm-feelers">
      <path fill="none" stroke-width="6" d="M138 79Q134 49 128 45M150 78Q159 52 177 47"/>
      <path fill="none" stroke="#e78942" stroke-width="4" d="M138 79Q134 49 128 45M150 78Q159 52 177 47"/>
      <path fill="none" stroke="#ffdc8c" stroke-width="1.1" d="M139 78L134 53M150 74Q158 54 173 48"/>
      <use href="#mm-frond" transform="translate(130 44) scale(-.9 .86)"/>
      <use href="#mm-frond" transform="translate(176 47) rotate(-8) scale(1.09 1)"/>
    </g>
    <path fill="#7d3a2d" stroke="none" d="M128 92Q138 84 146 89Q139 88 128 92M174 91Q182 88 187 95Q181 91 174 91Z"/>
    <g fill="#ec7055" opacity=".48" stroke="none">
      <ellipse cx="127" cy="118" rx="14" ry="4.4"/><ellipse cx="190" cy="116" rx="7.3" ry="3.4"/>
    </g>
    ${eye(138,103,1,8)}${eye(182,104,.76,-19)}
    <g stroke="none" fill="#d95839">
      <circle cx="113" cy="117" r="1.1"/><circle cx="118" cy="115" r="1.6"/><circle cx="124" cy="120" r="1.3"/>
      <circle cx="128" cy="114" r="1.7"/><circle cx="133" cy="119" r=".9"/><circle cx="146" cy="115" r=".8"/>
      <circle cx="189" cy="114" r="1"/><circle cx="193" cy="118" r=".95"/><circle cx="186" cy="119" r=".8"/>
      <path fill="#fff0a9" d="M119 119l3 1-3 2ZM131 115l2 2-3 1ZM141 116l1 1-2 1ZM190 116l2 1-2 1Z"/>
    </g>
    <path fill="#3a1a2d" stroke="none" d="M154 117C160 123 168 126 177 118Q178 118 177 120Q167 132 153 120C150 121 150 115 154 117Z"/>
  </g>
  ${leg(99,110.6,1,-6,0,false,'--mm-push:3px')}
</svg>`
