import type {Item} from './satchel-items.ts'

// One set of ink shapes works on a small inventory tab and as a full-page study.
// No SVG IDs, external resources or duplicate gradient references across the two views.
const specimens = {
  reed: `
    <path fill="#479672" d="M40 87Q43 53 28 28Q55 43 52 76Q66 38 99 40Q80 46 51 89Z"/>
    <path fill="#bbd657" stroke="none" d="M34 35Q44 53 45 68L49 58ZM57 73Q77 46 93 42Q65 48 57 73Z"/>
    <path fill="#ffdb73" d="M37 98L55 37L59 38L42 100ZM46 102L70 46L73 47L51 103ZM31 97L42 50L46 50L36 98Z"/>
    <path fill="#80b45e" d="M45 79Q15 69 8 44Q19 62 44 67ZM43 75Q66 53 104 68Q73 60 53 83Z"/>
    <path fill="#bddd5d" stroke="none" d="M14 54Q26 71 42 70L42 73Q25 71 14 54M57 69Q80 60 96 66Q74 59 57 69"/>
    <g fill="#ffb654">
      <path d="M52 43Q42 36 50 24Q57 9 71 6Q66 11 66 21L71 18Q70 33 59 35L64 35Q61 43 52 43Z"/>
      <path d="M66 52Q61 42 72 32Q80 25 95 25Q88 29 86 36L90 35Q88 45 77 45L81 47Q76 54 66 52Z"/>
      <path d="M42 55Q28 54 31 42Q34 31 28 21Q42 22 44 39L46 31Q54 51 42 55Z"/>
    </g>
    <path fill="#fff19c" stroke="none" d="M51 37Q48 20 64 12Q61 22 54 25L61 23Q55 29 51 37ZM68 48Q68 35 88 28Q84 33 78 34L80 36Q72 40 68 48ZM38 50Q31 46 35 39L33 26Q41 34 38 50Z"/>
    <path fill="none" stroke="#a96132" stroke-width="1.2" d="M55 41Q59 38 62 26M58 34L56 30M70 51Q74 45 81 40M41 54L43 46M47 98L50 90"/>
    <path fill="#e15c39" d="M36 70L56 77L54 86L33 80Z"/>
    <path fill="#ff965e" d="M34 75L56 82L55 86L32 79Z"/>
    <path fill="#eb6840" d="M47 80Q70 65 66 78Q63 84 47 80ZM46 81Q60 84 65 98L57 95L54 98Z"/>
    <path fill="#ffe58c" d="M43 75Q51 75 50 81Q49 85 43 82Q39 80 43 75Z"/>
  `,
  sunplum: `
    <path fill="#56875f" d="M44 40Q16 41 10 14Q16 19 27 18Q49 15 51 34Z"/>
    <path fill="#ec6b43" d="M30 48Q40 31 57 34Q74 25 89 39C111 60 94 91 70 89Z"/>
    <path fill="#ffba47" stroke="none" d="M52 39Q84 20 94 55Q90 44 77 46L79 50Q67 40 52 39Z"/>
    <path fill="#ae3049" stroke="none" d="M62 44Q85 46 87 66Q97 58 95 51Q101 81 79 86Z"/>
    <path fill="#fb8350" d="M39 40Q25 36 15 52C1 81 32 106 57 102C83 98 90 65 74 48C66 39 58 39 51 42Q44 43 39 40Z"/>
    <path fill="#e95041" stroke="none" d="M14 58Q20 79 41 76Q65 70 75 54Q87 82 62 97Q24 114 12 73Z"/>
    <path fill="#9d364e" stroke="none" d="M22 85Q44 100 64 85L58 91Q73 85 78 75Q67 114 31 94Z"/>
    <path fill="#ffbf47" stroke="none" d="M15 58Q26 33 47 49Q64 40 74 55Q50 48 41 64L37 57L24 65L25 60Z"/>
    <path fill="#fff5bc" stroke="none" d="M19 58Q20 50 29 48Q32 51 27 54L19 61M82 39Q88 41 90 46L83 44Z"/>
    <g stroke="none" fill="#ffe888"><circle cx="23" cy="66" r="2"/><circle cx="30" cy="71" r="1.4"/><circle cx="26" cy="74" r="1.3"/><circle cx="60" cy="60" r="1.7"/><circle cx="65" cy="57" r="1.2"/><circle cx="61" cy="66" r="1.1"/></g>
    <path fill="#995832" d="M39 43Q54 37 57 10L64 11Q58 37 48 44L53 46Q50 51 39 43Z"/>
    <path fill="#79b557" d="M57 30C62 8 79 19 94 8Q87 35 57 30Z"/>
    <path fill="#bdd858" stroke="none" d="M61 26Q65 17 88 13Q78 21 61 26ZM16 20Q36 16 45 32Q37 25 16 20Z"/>
    <path fill="none" stroke-width="1.5" d="M45 37Q38 28 29 26M53 33L77 21M65 27L68 21"/>
  `,
  glass: `
    <path fill="#5397af" d="M13 58L51 21Q56 18 62 20L83 27L97 59L89 76L54 100Q48 103 44 101L17 88L10 72Z"/>
    <path fill="#80ede0" d="M13 57L50 16Q55 10 62 13L80 21Q84 23 85 28L93 49Q95 56 91 61L56 88Q50 92 41 89L13 76Q9 73 11 66Z"/>
    <path fill="#34c2bd" stroke="none" d="M29 56L57 25L76 29L86 51L53 79L27 71Z"/>
    <path fill="#2ca3ad" stroke="none" d="M31 66L60 41L70 45L76 30L85 50L52 79Z"/>
    <path fill="#3a7f9c" stroke="none" d="M56 89L92 61L88 74L52 100Z"/>
    <path fill="#b2f8d3" stroke="none" d="M16 62L55 15L73 21L57 23L27 58ZM58 56L63 29L69 31ZM39 86L55 65L52 81L58 79L49 88Z"/>
    <path fill="none" stroke="#2b7087" stroke-width="1.3" d="M85 25L76 30L58 25L28 55L24 70L50 80M12 73L25 71M77 30L84 52L91 59M49 90L51 100M19 79L24 89"/>
    <path fill="#fff9d3" stroke="none" d="M16 65L54 18L64 17L52 24L44 38L45 32L17 67ZM74 66L89 52L88 57Z"/>
    <g stroke="#eefed3" stroke-width="1.5" fill="none"><circle cx="34" cy="57" r="3"/><circle cx="39" cy="51" r="1.5"/><circle cx="72" cy="54" r="2"/></g>
    <path fill="#fff8b7" stroke="#428395" stroke-width="1.3" d="M79 9Q79 26 96 27Q80 28 79 45Q76 29 62 27Q76 26 79 9ZM20 27Q20 35 29 36Q21 36 20 44Q19 37 11 36Q19 35 20 27Z"/>
  `,
  braid: `
    <g transform="rotate(38 56 56)">
      <path fill="#e59740" d="M48 27Q42 14 47 5L52 15L57 1L61 13L69 6Q70 17 62 28ZM51 85Q42 95 40 106L50 99L56 111L61 100L68 105Q68 92 60 85Z"/>
      <path fill="#ffe482" stroke="none" d="M49 21L48 15L54 20L57 8L59 23ZM46 98L53 90L56 105L51 95Z"/>
      <path fill="#cf793c" d="M46 23L65 23L65 89L46 89Z"/>
      ${[23,42,61].map(y=>`<g transform="translate(0 ${y})">
        <path fill="#f5af45" d="M43 0Q67 1 69 14Q68 21 61 22Q59 14 50 13Q39 11 43 0Z"/>
        <path fill="#ffe185" d="M65 0Q77 9 62 17L49 26Q40 25 42 15Q44 10 54 8Z"/>
        <path fill="#fff3ad" stroke="none" d="M45 18Q46 13 56 10L64 5Q64 10 55 13Z"/>
        <path fill="none" stroke="#ac6232" stroke-width="1.2" d="M49 6L54 8M49 21Q61 14 64 11"/>
      </g>`).join('')}
      ${[19,80].map(y=>`<g transform="translate(0 ${y})">
        <rect x="43" y="0" width="25" height="10" rx="4" fill="#296f73"/>
        <path fill="#73dcba" stroke-width="1.6" d="M44 1L67 -1L68 3L44 6Z"/>
        <path fill="#ffbf4d" d="M56 -1L62 5L56 11L50 5Z"/>
      </g>`).join('')}
    </g>
  `,
  lens: `
    <circle cx="56" cy="59" r="46" fill="#914633"/>
    <circle cx="56" cy="55" r="46" fill="#c77d3d"/>
    <circle cx="56" cy="55" r="39" fill="#ffdd84"/>
    ${Array.from({length:16},(_,i)=>`<circle cx="56" cy="12.5" r="${i%4 ? 2.3 : 3.9}" transform="rotate(${22.5*i} 56 55)" fill="${i%4 ? '#ffe99c' : '#1a6c7e'}" stroke="none"/>`).join('')}
    <g transform="translate(56 55) scale(1.22) translate(-56 -55)">
    <circle cx="56" cy="55" r="29" fill="#22849b"/>
    <path fill="#56e1d4" stroke="none" d="M33 46L50 29L67 31L80 43L71 60L57 80L39 70L31 56Z"/>
    <path fill="#287998" stroke="none" d="M37 57Q58 52 58 33L74 47L73 63L49 73Z"/>
    <path fill="#baeec4" stroke="none" d="M33 53L54 31L69 33L51 40L40 58ZM48 79L71 63L81 47Q86 76 48 79Z"/>
    <path fill="#ffca63" stroke="#704434" stroke-width="1.2" d="M56 22L64 47L89 55L64 63L56 88L48 63L23 55L48 47Z"/>
    <path fill="#ffed98" stroke="none" d="M56 26L56 55L28 55L49 48ZM56 84L56 55L84 55L63 62Z"/>
    <circle cx="56" cy="55" r="6" fill="#fffad6" stroke="#d6903c"/>
    <path fill="none" stroke="#fff8bd" stroke-width="2" d="M35 43Q36 38 42 35M78 67L70 76"/>
    <path fill="#fff" stroke="none" d="M38 27Q38 37 48 37Q38 38 38 48Q37 38 27 37Q37 37 38 27Z"/>
    </g>
  `
}

export function specimen(item:Item) {
  return `<svg aria-hidden="true" viewBox="0 0 112 112" stroke="${item === 'glass' ? '#285470' : '#61352b'}" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">${specimens[item]}</svg>`
}
