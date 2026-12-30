// The upper joint carries a spiral brass cap and overlaps the banded foot.
// Vary the stance by turning the buried joint, leaving the toe planted.
function foot(x:number,y:number,angle:number,s:number,k:number){
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${k*s} ${k})">
    <path fill="url(#chestnut)" d="M-108 71Q-102 0 -21 -18Q38 -30 55 29Q62 69 13 95Q-41 123 -108 71Z"/>
    <path fill="#f9b664" stroke="none" d="M-94 48Q-64 -14 6 -8Q51 -3 47 34Q31 7 -11 21Q-52 8 -94 48Z"/>
    <path fill="#703834" d="M-43 60Q-19 16 33 29Q69 40 59 104L-35 114Q-52 92 -43 60Z"/>
    <path fill="url(#chestnut)" d="M-32 58Q24 20 52 64C83 112 51 183 -6 219C1 170 -79 118 -32 58Z"/>
    <path fill="url(#birch)" stroke="none" d="M-43 80Q-20 64 -7 76Q8 59 36 73L56 65Q66 85 63 107L40 116Q24 104 14 120Q-3 116 -15 133L-27 129Q-40 110 -43 80Z"/>
    <path fill="none" stroke="#ffc566" stroke-width="3.6" d="M-39 63Q-12 26 39 42M-24 20Q-61 13 -76 37M-16 143Q-3 163 -3 183M5 128Q20 152 5 178"/>
    <path fill="none" stroke="#71322b" stroke-width="2" opacity=".64" d="M15 129Q27 151 20 175M24 119Q35 141 31 159M41 119L39 149M-34 81Q-26 109 -23 116M-13 81Q-10 103 -5 109M24 78Q26 96 25 99"/>
    <path fill="#77382d" d="M-67 23Q-33 7 -32 45Q-37 71 -61 68Q-83 59 -67 23Z"/>
    <path fill="none" stroke="#ffb957" stroke-width="5" d="M-45 59C-71 74 -82 24 -53 27C-35 30 -40 54 -52 51Q-63 49 -57 41"/>
    <path fill="none" stroke="#ffec98" stroke-width="3" d="M-64 30Q-57 24 -49 29M2 51Q15 47 31 54"/>
  </g>`
}

function palm(x:number,y:number,s:number,k:number){
  return `<g transform="translate(${x} ${y}) scale(${k*s} ${k})">
    <path fill="none" stroke-width="23" d="M0 0Q-20 -115 -66 -128"/>
    <path fill="none" stroke="#de7d30" stroke-width="16" d="M0 0Q-20 -115 -66 -128"/>
    <path fill="none" stroke="#ffc36c" stroke-width="5" d="M1 -3Q-14 -94 -48 -113"/>
    <g fill="url(#palm)" stroke="#41492a" stroke-width="3.8">
      <path d="M-36 -109Q-71 -179 -128 -136Q-96 -139 -97 -93Q-76 -119 -56 -117Z"/>
      <path d="M-36 -107Q-86 -147 -129 -103Q-144 -90 -153 -56Q-124 -89 -106 -84L-110 -70Q-91 -88 -67 -91Z"/>
      <path d="M-38 -109Q-74 -166 -67 -201Q-34 -186 -28 -125Z"/>
      <path d="M-55 -113Q-82 -154 -142 -159Q-126 -134 -119 -114L-85 -125Z"/>
      <path d="M-36 -111C-77 -133 -132 -162 -170 -81Q-130 -122 -119 -94Q-81 -121 -36 -111Z"/>
      <path d="M-43 -105Q-39 -179 -5 -158Q-20 -136 -27 -104Z"/>
      <path d="M-38 -107C-59 -127 -122 -113 -117 -34Q-97 -79 -78 -66Q-76 -93 -38 -107Z"/>
    </g>
    <path fill="none" stroke="#e6d95d" stroke-width="2.7" d="M-50 -119Q-121 -146 -154 -101M-47 -115Q-86 -119 -104 -77M-41 -127L-58 -179"/>
  </g>`
}

function pot(x:number,y:number,k:number){
  return `<g transform="translate(${x} ${y}) scale(${k})" stroke-width="3.1">
    ${[-65,-31,4,39,68].map((q,i)=>`<g transform="rotate(${q})"><path fill="${i%2?'#599644':'#99ba44'}" d="M0 0Q-28 -15 -5 -47Q12 -38 0 0Z"/><path fill="none" stroke="#ffe57e" d="M0 -8L-4 -31"/></g>`).join('')}
    <path fill="#38806b" d="M-22 0H21L16 25Q1 35 -16 25Z"/><path fill="#f8b655" d="M-24 -3H24V4H-24Z"/>
  </g>`
}

function chime(x:number,y:number,h:number){
  return `<g transform="translate(${x} ${y})" stroke-width="3">
    <path fill="none" d="M0 0V${h}"/>
    <g transform="translate(0 ${h})">
      <path fill="#c56631" d="M-4 16L0 32L4 16"/>
      <path fill="url(#brass)" d="M-16 14Q-9 12 -8 1Q-6 -13 3 -9Q9 -7 9 3Q10 13 16 15Q2 22 -16 14Z"/>
      <path fill="none" stroke="#fff3ba" d="M-5 8L-2 -3"/>
    </g>
  </g>`
}

const cottage=`
  <path fill="#663b31" d="M315 241Q323 199 348 145L605 92Q716 169 710 336L608 390L331 320Z"/>
  <path fill="url(#bark)" d="M491 143L677 125Q661 215 700 316L533 357Z"/>
  ${[0,1,2,3,4,5].map(i=>`<path fill="none" stroke="#63312a" stroke-width="3" d="M534 ${185+i*29}Q622 ${188+i*27} 677 ${155+i*27}"/>`).join('')}
  <path fill="#ad582e" d="M357 272L307 188L413 80L546 157L557 297Z"/>
  <path fill="#ffb85b" d="M368 276V189C372 109 482 112 483 194V282Z"/>
  <path fill="#693233" d="M380 276V194C385 125 471 124 471 196V277Z"/>
  <path fill="url(#bark)" d="M392 273L391 197Q427 175 459 197V272Z"/>
  <path fill="#f6c55f" stroke-width="2" d="M394 185Q406 135 439 151Q454 157 459 185L395 194Z"/>
  <path fill="none" stroke-width="3" d="M411 209V257M429 207V263M446 208V264M425 149V186M402 165L451 161"/>
  <circle fill="#ffef96" cx="444" cy="223" r="6"/>
  <path fill="#653425" d="M547 266L548 175L531 151L560 143L577 179L584 257Q610 220 643 230L675 264L651 308Z"/>
  <path fill="url(#bark)" d="M292 270Q297 294 340 260Q368 237 381 259L519 245Q547 252 552 295L677 255Q713 268 750 365
    C673 334 651 398 592 360Q489 350 475 306L375 310Z"/>
  <path fill="none" stroke="#f5a047" stroke-width="9" d="M520 279C584 230 613 327 648 293C693 254 612 223 619 264Q621 281 644 272M562 343Q673 303 719 322"/>
  <path fill="none" stroke="#663327" stroke-width="3" d="M541 335Q630 315 666 294M681 266L700 308M587 278Q606 322 645 308"/>
  <path fill="#eb9940" d="M322 258Q401 282 511 253L509 267Q413 300 320 272Z"/>
  <path fill="#914226" d="M286 251L290 162Q270 164 263 145Q297 149 314 130L399 66Q474 47 571 69Q627 59 680 88Q705 112 747 90
    Q755 156 683 164C645 189 565 206 492 179Q412 92 324 176L311 262Z"/>
  <path fill="url(#shingle)" d="M264 145Q312 147 352 93Q396 22 499 53Q604 37 682 93Q723 104 751 81Q734 139 634 153Q542 178 492 154Q391 64 324 160Q296 174 264 145Z"/>
  <path fill="#b45c2c" d="M563 85L565 31L597 27L598 83Z"/><path fill="#f0a347" d="M560 19H605V35H560Z"/>
  <path fill="none" stroke="#144f4f" stroke-width="4" d="M498 71Q598 57 663 116Q687 122 711 114M530 100Q608 93 636 140M518 122Q586 131 608 156M366 89Q331 112 310 132"/>
  ${[0,1,2,3,4].map(i=>`<path transform="translate(${504+i*38} ${108+12*Math.sin(i)})" fill="#288473" stroke="#194849" stroke-width="2.8" d="M-20 -14L-8 -30Q17 -19 25 2Q4 13 -20 -14Z"/>`).join('')}
  <path fill="none" stroke="#ffb954" stroke-width="4" d="M286 155Q316 168 347 128Q411 64 485 150Q513 177 605 166Q725 150 744 105"/>
  <path fill="#743226" d="M381 105Q372 54 409 34Q472 9 502 51Q516 76 501 112Z"/>
  <path fill="url(#brass)" d="M395 99C392 33 480 15 490 83L489 104Z"/>
  <path fill="none" stroke="#a95626" stroke-width="7" d="M435 40V104M393 76H488"/>
  <path fill="#f48d42" d="M346 100C406 61 442 86 508 118L517 134Q462 113 414 109Q374 99 333 128Z"/>
  <path fill="#277862" d="M366 75Q392 2 456 22Q503 35 519 79Q458 11 403 50Z"/>
  <path fill="none" stroke="#fff4ad" stroke-width="3.1" d="M399 52Q426 18 465 38M412 54L405 68M452 42L478 62"/>
  <path fill="#aa612e" d="M318 156L314 41H323L330 145Z"/><circle fill="#ffc74d" cx="318" cy="34" r="10"/>
  <path fill="#d8452d" d="M311 45Q256 50 198 92Q252 94 312 76Z"/>
  <path fill="#ffb136" stroke="none" d="M300 50Q263 54 228 80L298 63Z"/>
  <path fill="none" stroke="#793625" d="M658 177Q690 180 726 125M716 128L761 185M709 141Q690 184 695 214"/>
  <path fill="#704026" d="M578 246Q574 183 615 174Q653 174 653 226Z"/>
  <path fill="url(#brass)" d="M586 238Q582 193 612 183Q644 175 646 224Z" stroke-width="3.6"/>
  <path fill="none" d="M612 184L614 231M588 208L644 198"/>
  <path fill="none" stroke="#ffcc74" stroke-width="2.6" d="M575 222Q579 170 621 169M328 202Q338 162 367 159M304 264Q336 241 365 256"/>
  ${chime(657,174,30)}${chime(695,201,21)}${chime(727,142,48)}${chime(760,182,21)}
  ${pot(506,236,.87)}${pot(555,254,.57)}${pot(303,248,.8)}
`

export const momoPlate=`<svg aria-hidden="true" viewBox="0 0 900 642" stroke="#542f29" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
  <defs>
    <linearGradient id="bark" x1=".1" y1="1" x2=".68" y2=".07"><stop stop-color="#632b2b"/><stop offset=".31" stop-color="#ba572e"/><stop offset=".68" stop-color="#f09745"/><stop offset="1" stop-color="#8b432b"/></linearGradient>
    <linearGradient id="birch" x2=".47" y2=".79"><stop stop-color="#ffd684"/><stop offset=".37" stop-color="#fff5cb"/><stop offset="1" stop-color="#dfa763"/></linearGradient>
    <linearGradient id="chestnut" x2=".95" y2=".4"><stop stop-color="#903427"/><stop offset=".46" stop-color="#ec7c36"/><stop offset=".69" stop-color="#c15327"/><stop offset="1" stop-color="#693027"/></linearGradient>
    <linearGradient id="shingle" x2=".73" y2="1"><stop stop-color="#a0c752"/><stop offset=".46" stop-color="#32926c"/><stop offset=".74" stop-color="#226862"/><stop offset="1" stop-color="#184454"/></linearGradient>
    <linearGradient id="palm" x2="1" y2=".3"><stop stop-color="#326845"/><stop offset=".48" stop-color="#9bba3a"/><stop offset=".77" stop-color="#d4d653"/><stop offset="1" stop-color="#70892c"/></linearGradient>
    <radialGradient id="brass" fx=".24" fy=".3" r=".75"><stop stop-color="#fffee3"/><stop offset=".67" stop-color="#ffcd5f"/><stop offset="1" stop-color="#db652c"/></radialGradient>
    <radialGradient id="apricot" cx=".32" cy=".42" r=".68"><stop stop-color="#ffdb84"/><stop offset=".56" stop-color="#f79347"/><stop offset="1" stop-color="#9b3a27"/></radialGradient>
  </defs>
  <ellipse cx="482" cy="560" rx="349" ry="46" fill="#9b5c2b" opacity=".27" stroke="none"/>
  ${foot(206,382,9,-1,.76)}${foot(316,344,-6,-1,.84)}
  ${cottage}
  ${foot(777,362,-24,1,.76)}${foot(742,356,-15,1,.97)}
  <path fill="url(#apricot)" d="M213 354C236 267 341 247 454 272Q508 254 542 293C647 270 753 362 730 444Q703 561 529 564Q346 613 246 511C207 477 186 414 213 354Z"/>
  <path fill="url(#birch)" d="M205 421C277 368 342 446 445 407Q533 378 638 431L681 502Q625 570 484 573Q323 590 249 515Q211 480 205 421Z" stroke="none"/>
  <g fill="none" stroke="#9c552d" stroke-width="3.3" opacity=".52">
    <path d="M240 473Q298 488 358 474T548 452M267 498Q327 521 406 483T552 476M312 530Q358 548 451 507T604 499M416 550Q475 502 535 524"/>
    <path d="M300 483Q303 530 344 562M379 468Q401 550 434 573M456 449Q446 550 494 571"/>
    <path d="M271 321Q324 272 420 292M356 318Q442 302 489 327M225 366Q234 318 315 305M311 340Q362 340 393 322"/>
  </g>
  ${palm(291,294,1,.79)}${palm(377,293,-1,.75)}
  <path fill="none" stroke="#fff0a0" stroke-width="7" d="M256 344Q265 325 283 327M389 333Q411 319 429 337"/>
  ${[0,1].map(i=>`<g transform="translate(${i?412:253} ${i?382:377}) rotate(${i?12:23}) scale(${i?1:.79} 1)">
    <ellipse rx="31" ry="36" fill="#241d30" stroke="#86362a" stroke-width="4"/>
    <path fill="#66404a" stroke="none" d="M-27 5Q-1 25 28 0Q22 35 -5 32Q-26 25 -27 5Z"/>
    <ellipse fill="#fffced" cx="-11" cy="-12" rx="10" ry="13" stroke="none"/>
    <circle fill="#ffe493" cx="13" cy="13" r="4.8" stroke="none"/>
  </g>`).join('')}
  <path fill="none" stroke="#542432" stroke-width="6" d="M282 426Q317 462 367 425"/>
  <path fill="none" stroke="#ffd080" stroke-width="3" d="M293 446Q318 462 353 443"/>
  <g stroke="none">
    <path fill="#df6748" opacity=".51" d="M384 426Q415 407 466 404Q443 431 384 426M214 408Q231 404 246 415L219 420Z"/>
    ${[[238,427],[226,420],[234,411],[254,416],[388,409],[397,427],[413,422],[448,405],[430,434],[476,413],[381,421],[455,427]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3+2}" fill="${i%3===2?'#fff0ae':'#b55232'}"/>`).join('')}
  </g>
  ${foot(127,354,21,-1,1.105)}${foot(704,366,-12,1,1.068)}${foot(605,372,11,1,1.121)}
</svg>`
