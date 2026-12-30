// A half-plate drawn from the two wing roots. The veins and coloured cells
// follow separate lobes, and the antenna branches fan from a common shaft.
const comb = Array.from({length:13},(_,i)=>{
  const u=i/13,x=Math.round(33+143*u),y=Math.round(111-123*u+58*u*u)
  const length=Math.round(19+21*Math.sin(u*Math.PI))
  return `<path d="M${x} ${y}q-2 ${-length*.7} ${14+i} ${-length}q-10 14 -8 ${length-4}Z
    M${x} ${y}q28 0 ${length} ${Math.round(length*.82)}q-20 -15 ${-length+2} ${-Math.round(length*.69)}Z"/>`
}).join('')

function frond(x:number,y:number,angle:number,k:number){
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${k})" fill="#ffdc79" stroke="#8c5532" stroke-width="1">
    <path d="M0 0Q42 -8 90 6" fill="none" stroke="#eaae51" stroke-width="2"/>
    ${[0,1,2,3,4,5].map((i)=>`<g transform="translate(${8+i*13} ${Math.round(i*i*.44-1.46*i-1)}) rotate(${i*3}) scale(${1-i*.062})">
      <path d="M0 0Q5 -14 18 -16Q12 -4 0 0M3 1Q17 0 21 16Q6 12 3 1"/>
    </g>`).join('')}
    <path d="M86 6Q97 0 112 10Q91 12 86 6"/>
  </g>`
}

function moon(x:number,y:number,r:number){
  return `<g transform="translate(${x} ${y}) scale(${r})">
    <path d="M8 -24A25 25 0 1 0 23 9Q-4 21 -9 0Q-13 -16 8 -24Z" fill="url(#silk)" stroke="#f4ac44" stroke-width="1.55"/>
    <path d="M9 -16L11 -6L19 -4L11 -2L9 7L7 -2L0 -4L7 -6Z" fill="#ffea92" stroke="none"/>
  </g>`
}

const half = `
  <g stroke="#743d26" stroke-width="3.6">
    <path fill="url(#rust)" d="M42 183C132 174 297 213 343 292Q364 331 350 351L337 347Q342 381 312 392C291 403 292 439 321 458
      C353 482 412 485 426 528C438 574 379 580 384 548C386 535 403 538 398 547Q389 556 404 558C428 541 395 517 356 514
      C292 511 294 438 240 438Q201 438 183 451Q183 426 159 429Q137 429 131 404Q115 394 118 375C124 307 79 288 42 240Z"/>
    <path d="M52 191Q249 185 332 307Q308 302 303 286Q314 307 297 322Q287 297 258 295C300 325 267 384 289 419Q262 402 248 391Q219 379 206 419
      Q192 395 176 399C145 399 144 354 130 332Q104 282 45 229Z" fill="url(#opal)" stroke="#c37e38" stroke-width="3"/>
    <path d="M63 206C145 198 230 234 274 280C257 270 255 279 258 293Q240 286 233 307C233 354 292 361 294 418C296 458 340 480 364 487
      Q302 479 278 422C249 350 189 386 164 319Q152 308 139 323Q144 284 94 274Z" fill="url(#tide)" stroke="#ffd276"/>
    <path fill="none" stroke="#f7c96a" stroke-width="1.7" d="M258 294Q209 326 257 367M175 319Q176 361 160 382M184 342Q219 376 201 408
      M264 315Q290 350 282 381M286 271Q327 285 335 338M129 298Q142 277 169 291M140 307Q149 349 133 366
      M341 328Q331 377 295 381M254 403Q268 407 272 432M141 381Q164 419 195 417M284 435Q305 485 372 497Q431 506 416 551"/>
    ${moon(204,281,1.21)}
    ${frond(163,309,30,.82)}
    <path fill="url(#rust)" d="M28 168C132 139 197 26 359 26C397 26 449 44 426 84Q417 103 426 126Q407 132 414 155Q412 173 395 182
      C390 197 391 229 366 241Q331 254 311 237Q266 255 225 235Q165 244 76 211Z"/>
    <path fill="url(#opal)" stroke="#bc7139" d="M169 104Q265 25 364 34Q425 37 423 70Q406 62 390 69Q406 78 412 103Q396 93 376 99Q396 109 401 128
      Q380 119 361 123Q396 144 394 170Q375 164 366 183Q363 206 344 226Q303 207 282 224Q258 229 235 211L158 163Z"/>
    <path fill="url(#tide)" stroke="#f9b55b" d="M32 170Q96 158 185 95C240 49 310 35 359 38Q314 54 311 90C303 126 336 93 382 112
      C337 115 320 134 334 146C371 148 375 184 363 203Q359 223 342 235Q313 209 279 221C236 235 222 184 179 188Q94 180 44 206Z"/>
    <path fill="#163d49" stroke="#dc9446" stroke-width="2" d="M100 172Q231 102 322 118Q267 128 273 166Q285 191 332 203
      Q287 199 258 181Q216 208 171 178Q155 166 100 172Z"/>
    <path fill="url(#rust)" stroke="#ffe6a1" stroke-width="2.6" d="M126 170C162 170 188 114 235 136Q254 147 276 146Q247 158 237 172C219 199 166 166 126 170Z"/>
    <path fill="url(#silk)" stroke="#b6602f" stroke-width="2" d="M171 160Q213 122 246 150Q212 187 171 160Z"/>
    <ellipse cx="210" cy="155" rx="17" ry="14.5" fill="#34706a" stroke="#c37632" stroke-width="2.4"/>
    <path fill="#6f9c80" stroke="none" d="M196 158Q209 160 223 148Q223 163 208 166Q201 166 196 158Z"/>
    <ellipse cx="216" cy="149" rx="4.8" ry="2" transform="rotate(-22 216 149)" fill="#fcf6ca" stroke="none"/>
    <path fill="none" stroke="#eeaf57" stroke-width="2" d="M423 66Q364 37 324 77Q379 63 405 102M350 65Q377 35 407 51M310 97Q368 82 399 127M330 122Q382 110 395 170
      M315 140Q354 149 362 186M314 145Q331 177 354 188M224 76Q172 95 147 135M375 157Q405 170 382 207M314 230Q302 204 271 199M245 219Q198 184 134 205
      M101 194Q154 190 186 211M74 164C133 166 158 168 210 122M61 209Q153 223 194 198M44 195Q116 207 151 187"/>
    <path fill="none" stroke="#fff1b7" stroke-width="2.2" d="M336 53Q387 31 411 56M339 78Q367 65 386 92M358 215Q377 187 348 169M392 144Q405 163 404 150M79 161Q170 138 225 77"/>
    ${moon(254,84,1.23)}
    ${frond(217,117,-5,.92)}
    ${frond(101,181,9,.98)}
    <g fill="#fce284" stroke="none">
      ${[[206,96],[298,70],[310,141],[242,110],[280,210],[234,273],[193,309],[271,309],[352,62]].map(([x,y])=>`<path transform="translate(${x} ${y})" d="M0 -6L1.4 -1L5 0L1 1L0 6L-1 1L-5 0L-1 -1Z"/>`).join('')}
      ${Array.from({length:23},(_,i)=>`<circle cx="${165+i*8}" cy="${Math.round(124-i*3+23*Math.sin(i*1.5))}" r="${i%3?1:2}"/>`).join('')}
    </g>
  </g>`

const head = `
  <path fill="url(#down)" d="M0 89Q22 82 25 101Q34 91 41 101L40 111C81 114 85 154 98 168Q85 168 81 165Q88 190 103 195Q88 211 58 192
    Q37 219 0 210Z"/>
  <path fill="url(#down)" d="M49 109Q88 103 90 123L78 120Q80 136 95 144Q74 148 65 135M54 171Q79 188 74 203Q57 196 51 185"/>
  <g fill="#c27130" stroke="#82462d" stroke-width="1.6">${comb}</g>
  <path fill="none" stroke-width="7" d="M24 116Q107 18 179 47"/>
  <path fill="none" stroke="#ffd880" stroke-width="3.5" d="M24 115Q107 17 179 46"/>
  <path fill="url(#silk)" d="M166 43Q180 38 188 52Q193 70 181 66Q172 62 166 43Z"/>
  <path fill="#e3883c" stroke="none" d="M66 147Q54 121 28 117Q47 110 67 125M12 176Q24 180 33 174Q26 194 12 176"/>
  <ellipse cx="33" cy="149" rx="17" ry="22" fill="#321f27" stroke="#844028" stroke-width="4" transform="rotate(8 33 149)"/>
  <path fill="#b3612e" stroke="none" d="M20 155Q34 167 48 151Q46 169 31 168Q22 167 20 155"/>
  <ellipse cx="28" cy="140" rx="5.2" ry="7.6" fill="#fffde7" stroke="none"/>
  <circle cx="40" cy="158" r="2.9" fill="#ffdf8c" stroke="none"/>
  <path fill="#e5834d" stroke="none" d="M42 168Q54 157 70 164Q68 177 42 168"/>
  <path stroke-width="4" stroke="#fff5c4" d="M57 175h.4M66 172h.3M48 173h.2"/>
`

const feet = `
  <path fill="url(#down)" d="M21 194Q68 207 97 174Q112 197 128 196L109 203L124 212Q101 224 86 211Q83 237 61 246Q66 233 50 227L24 258L0 263Z"/>
  <path fill="url(#down)" d="M56 214Q95 218 120 260L110 255L128 276L104 269Q86 260 77 239Q83 266 76 280L58 260Z"/>
  <path fill="url(#silk)" d="M107 261Q135 277 142 307Q147 315 142 319Q126 308 107 261M66 261Q89 275 80 328Q65 304 66 261"/>
  <path fill="url(#down)" d="M37 200Q61 202 57 241L47 237Q56 245 37 268Q25 254 27 239L23 245Q14 214 37 200Z"/>
  <path fill="url(#silk)" d="M34 247Q48 256 25 302Q22 281 34 247Z"/>
  <path fill="none" stroke-width="1.9" stroke="#faf3cf" d="M45 213L39 240M88 234Q107 256 117 262M71 246L70 263M90 199L102 205"/>
`

export const spindlePlate = `<svg aria-hidden="true" viewBox="0 0 900 598" stroke="#823f26" stroke-width="3.25" stroke-linecap="round" stroke-linejoin="round">
  <defs>
    <linearGradient id="rust" x2=".18" y2="1"><stop stop-color="#f3ad57"/><stop offset=".52" stop-color="#bb5135"/><stop offset=".85" stop-color="#ffa560"/><stop offset="1" stop-color="#c36238"/></linearGradient>
    <linearGradient id="opal" x2=".74" y2="1"><stop stop-color="#ffa765"/><stop offset=".34" stop-color="#fff4c8"/><stop offset=".6" stop-color="#f5b98e"/><stop offset=".74" stop-color="#ffefb0"/><stop offset="1" stop-color="#b5d1be"/></linearGradient>
    <linearGradient id="tide" x2=".36" y2="1"><stop stop-color="#152f3d"/><stop offset=".45" stop-color="#236267"/><stop offset=".69" stop-color="#307574"/><stop offset=".9" stop-color="#9eae76"/><stop offset="1" stop-color="#28576a"/></linearGradient>
    <linearGradient id="silk"><stop stop-color="#b4642c"/><stop offset=".29" stop-color="#ffcc62"/><stop offset=".45" stop-color="#fff1b3"/><stop offset=".77" stop-color="#e9ae4b"/><stop offset="1" stop-color="#b86735"/></linearGradient>
    <radialGradient id="down" fx=".32" fy=".22" r=".84"><stop stop-color="#ffffe0"/><stop offset=".4" stop-color="#ffdd94"/><stop offset=".81" stop-color="#ef9f4b"/><stop offset="1" stop-color="#963b2f"/></radialGradient>
  </defs>
  <g transform="translate(450)">
    ${[-1,1].map(s=>`<g transform="scale(${s} 1)">${half}</g>`).join('')}
    <path d="M0 461C2 521 -149 481 -166 533C-181 595 -46 579 46 520C207 414 274 558 144 560Q101 560 92 577" fill="none" stroke="#c57b2d" stroke-width="4"/>
    <path d="M0 462C2 522 -149 482 -166 534C-181 596 -46 580 46 521C207 415 274 559 144 561Q101 561 92 578" fill="none" stroke="#ffe9a2" stroke-width="2.2"/>
    <path fill="url(#silk)" d="M-60 238Q-91 283 -64 319Q-52 366 -73 399Q-74 416 -35 425L-13 442L-6 465H6L12 442L35 425Q74 416 73 399Q52 366 64 319Q91 283 60 238Z"/>
    <path fill="url(#down)" d="M-63 221Q-83 243 -72 279Q-48 291 0 282Q48 291 72 279Q83 243 63 221Z"/>
    ${Array.from({length:16},(_,i)=>{
      const w=Math.round(59+7*((i-8)/8)**2),y=306+i*5.4
      return `<path d="M${-w} ${y}q${w} ${i%2?-28:5} ${w*2} 0" fill="none" stroke="${i%2?'#fff5c4':'#bd6c28'}" stroke-width="2.1"/>`
    }).join('')}
    <path fill="url(#opal)" d="M-75 293Q-53 250 0 250Q53 250 75 293Q67 310 48 299Q26 305 10 295Q0 302 -10 295Q-26 305 -48 299Q-67 310 -75 293Z"/>
    <path fill="url(#opal)" d="M-71 404Q0 386 71 404Q52 425 16 433Q0 445 -16 433Q-52 425 -71 404Z"/>
    <path fill="none" stroke="#d28038" d="M0 252V296M-49 299Q-48 267 -32 255M-10 295Q-13 268 -8 255M49 299Q48 267 32 255M10 295Q13 268 8 255
      M0 397V438M-52 400Q-49 414 -29 425M-24 397L-12 432M52 400Q49 414 29 425M24 397L12 432"/>
    <ellipse cx="0" cy="203" rx="58" ry="62" fill="url(#down)"/>
    ${[-1,1].map(s=>`<g transform="scale(${s} 1)">${feet}${head}</g>`).join('')}
    <path d="M-23 201Q-10 208 0 195Q14 206 23 201L18 226L5 251L1 242L-3 250L-16 226Z" fill="url(#down)" stroke="none"/>
    <path d="M-17 216L-6 234M14 217L4 237M-5 211L0 224" fill="none" stroke="#ffefbc" stroke-width="2"/>
    <path fill="url(#down)" stroke="none" d="M-17 116Q-9 86 -24 79Q-8 79 0 98Q11 77 23 82Q11 89 16 111L11 175L0 215L-10 176Z"/>
    <path d="M-12 175Q-6 181 0 176Q6 181 12 175" fill="none" stroke="#662f22" stroke-width="3.6"/>
  </g>
</svg>`
