// Separate painted covers, leaves and worn metal edges keep these small
// drawings legible against both a cream page and the open water.
const colour=(inside:string)=>`<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="#4a2f28" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${inside}</svg>`

export const bookArt=colour(`
  <path d="M7 11Q19 8 32 14Q42 8 56 10L61 49Q48 49 37 54L34 57H29L26 54Q16 50 3 50Z" fill="#217478"/>
  <path d="M4 45Q18 44 31 50Q44 44 60 45L60 49Q46 49 35 54H29Q16 49 4 49Z" fill="#123d50"/>
  <path d="M11 12Q20 9 32 15Q42 9 53 12L58 44Q45 42 32 50Q19 42 6 44Z" fill="#edab5c"/>
  <path d="M13 8Q24 6 32 13Q40 5 52 8L56 40Q42 39 32 47Q21 39 8 40Z" fill="#ffe698"/>
  <path d="M13 9Q21 6 32 14V45Q22 39 10 39Z" fill="#fff5c9" stroke="none"/>
  <path d="M32 13V46M14 31Q22 30 27 34M14 35Q22 34 26 38M37 19Q43 15 48 16M39 23L46 21" stroke="#be7947" stroke-width="1.6"/>
  <path d="M15 23Q16 19 14 16Q24 16 25 25Q19 29 15 23Z" fill="#7ab45b" stroke="#46694b" stroke-width="1.4"/>
  <path d="M19 20Q24 24 26 29" stroke="#426144" stroke-width="1.5"/>
  <path d="M41 32L47 30L51 54L46 51L42 56Z" fill="#d34236" stroke-width="1.5"/>
  <path d="M41 29L43 22L46 28L52 29L46 33L44 39L41 34L35 32Z" fill="#ffbe46" stroke-width="1.65"/>
  <path d="M43 27L45 30L43 33L40 31Z" fill="#fff8c7" stroke="none"/>`)

export const bagArt=colour(`
  <path d="M15 20C18 -1 47 -1 48 21L41 20C42 7 23 7 23 21Z" fill="#a75835"/>
  <path d="M5 32Q4 23 13 18Q26 12 51 17Q59 22 58 35L61 50Q60 58 51 58Q24 62 8 56Q2 53 4 43Z" fill="#873f30"/>
  <path d="M9 35Q5 46 11 51Q29 57 54 51L55 29L24 22Z" fill="#e17c39" stroke-width="1.6"/>
  <path d="M11 29L8 46Q30 51 55 46L54 30Z" fill="#f79739" stroke="none"/>
  <path d="M6 21Q11 16 24 15L49 14Q58 16 60 24L53 35L33 42L12 35Z" fill="#ba542b"/>
  <path d="M7 21Q34 11 57 18L52 29L33 37L15 30Z" fill="#f4a43e" stroke="none"/>
  <path d="M9 22Q24 14 55 18L51 23L28 20L15 25Z" fill="#ffda75" stroke="none"/>
  <path d="M27 30H37V49L32 53L27 49Z" fill="#694037"/>
  <rect x="24" y="33" width="16" height="11" rx="4" fill="#ffd365"/>
  <path d="M32 37V42M13 39L12 47M50 39L52 47" stroke="#7f432a"/>
  <path d="M42 17Q43 5 59 5Q59 15 42 17Z" fill="#81b751" stroke="#325936"/>
  <path d="M43 16L53 10M10 26L13 32M47 32L53 29" stroke="#fff19e" stroke-width="1.55"/>`)

export const lineArt=(path:string)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.76" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
export const mapArt=lineArt('M2 5L8 2L16 5L22 2V19L16 22L8 19L2 22ZM8 2V19M16 5V22')
export const pawArt=lineArt('M5 17Q12 5 19 17Q22 23 12 20Q2 23 5 17ZM2 10Q3 6 5 9Q8 15 2 10ZM7 5Q9 1 11 5Q10 11 7 5ZM14 4Q18 1 17 6Q13 10 14 4ZM19 9Q22 6 22 10Q17 15 19 9Z')
export const starArt=lineArt('M12 1Q13 10 22 12Q13 14 12 23Q11 14 2 12Q11 10 12 1Z')

export const keyArt={
  you:colour('<path d="M32 3L56 55L32 45L8 55Z" fill="#196286"/><path d="M32 14L32 39L48 46Z" fill="#7bdae0" stroke="none"/>'),
  star:colour('<circle cx="32" cy="32" r="27" fill="#c54931"/><path d="M32 8L38 26L54 32L38 38L32 56L26 38L10 32L26 26Z" fill="#ffec96" stroke="none"/>'),
  bear:colour('<circle cx="32" cy="32" r="27" fill="#f4ad43"/><g fill="#133946" stroke="none"><ellipse cx="32" cy="40" rx="12" ry="10"/><circle cx="16" cy="26" r="4.3"/><circle cx="26" cy="20" r="4.3"/><circle cx="38" cy="20" r="4.3"/><circle cx="48" cy="26" r="4.3"/></g>'),
  dot:colour('<circle cx="32" cy="32" r="22" fill="#14766e"/><circle cx="32" cy="32" r="10" fill="#fff3c8" stroke="none"/>')
}
