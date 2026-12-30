// The ivory lettering traces Jima's carved sign in src/emblem.ts.
const mark=`<svg id="tide-mark" viewBox="-232 -110 504 231" aria-hidden="true">
<defs>
<path id="flare" d="M0-15Q1-1 12 0Q1 1 0 15Q-1 1-12 0Q-1-1 0-15"/>
<linearGradient id="ivory" x2="0" y2="1">
  <stop stop-color="#78c1c2"/><stop offset=".21" stop-color="#c9e7cb"/><stop offset=".46" stop-color="#ffecba"/>
  <stop offset=".8" stop-color="#fff9de"/><stop offset="1" stop-color="#fff2bf"/>
</linearGradient>
<linearGradient id="sign-gilt" x2=".16" y2="1">
  <stop stop-color="#ffcf6a"/><stop offset=".22" stop-color="#b76c37"/><stop offset=".41" stop-color="#ffe391"/>
  <stop offset=".6" stop-color="#f7a84b"/><stop offset=".83" stop-color="#fff6b4"/><stop offset="1" stop-color="#f8b360"/>
</linearGradient>
<radialGradient id="sign-pearl" cx=".34" cy=".3" r=".71">
  <stop stop-color="#dbffea"/><stop offset=".35" stop-color="#69ddc6"/>
  <stop offset=".82" stop-color="#075766"/><stop offset="1" stop-color="#112d46"/>
</radialGradient>
<path id="inlay" d="M-199 59C-172 51-133 50-103 61Q-107 51-120 48L-123-23C-124-77-175-94-204-69C-224-50-210-18-189-26C-178-30-177-45-190-48C-197-42-204-51-196-61C-181-80-151-68-151-33L-151 45Q-197 30-199 59ZM-102 38Q-73 31-43 40L-48 33Q-60 29-60 20L-60-35Q-59-47-42-50L-41-54Q-74-48-105-55L-103-50Q-87-46-87-35L-87 20Q-87 28-99 33ZM-37-52C-26-49-23-46-22-37L-16 33Q-14 49-34 54L-37 60Q-20 54 1 58L39-18L74 59Q96 55 112 62L110 56Q94 50 94 38L100-33Q101-48 113-51L114-55Q82-50 59-56L60-51Q76-48 74-32L69 24L32-59L28-59L-4 13L-8-37Q-8-47 6-51L8-55Q-14-52-38-56ZM118-55Q132-49 138-35L174 46Q180 58 171 66Q184 67 199 52L235-35Q240-48 252-52L254-57Q222-50 195-56L196-51Q212-46 205-32L198-17Q181-12 160-17L153-34Q148-46 162-51L163-56Q142-52 118-55ZM164-5L179 31L194-5Q180-2 164-5ZM-74 97Q-70 71-50 68Q-70 65-74 41Q-77 65-97 68Q-77 71-74 97Z" fill-rule="evenodd"/>
<path id="filigree" d="M31 81C68 63 124 86 174 72C142 89 79 76 31 81ZM16 93Q57 96 111 83Q73 102 16 93ZM23 81Q36 66 73 65Q63 73 23 81Z"/>
<g id="sign-wing">
  <use href="#filigree" fill="url(#sign-gilt)" stroke="#482e2a" stroke-width="1.5"/>
  <path d="M17 88Q45 78 74 85Q43 84 17 88Z" fill="#c2e7c8"/>
  <path d="M81 91Q97 89 105 86Q101 96 81 91ZM141 87L147 83L156 85L148 88Z" fill="#f6be66"/>
  <path d="M115 89Q115 82 127 84Q132 86 127 91Q124 94 121 90Q120 86 125 87C119 83 117 98 99 97Q111 94 115 89Z" fill="#ffe2a3"/>
</g>
</defs>
<g transform="scale(1 -1)" stroke-linejoin="round">
<use href="#inlay" y="-5" fill="#082537" stroke="#082537" stroke-width="11"/>
<use href="#inlay" y="-3" fill="#115060" stroke="#115060" stroke-width="8"/>
<use href="#inlay" stroke="url(#sign-gilt)" stroke-width="7"/>
<use href="#inlay" fill="url(#ivory)" stroke="#67402a" stroke-width="2.4"/>
<path fill="#fffde5" d="M-146 43Q-150 44-167 48L-147 48L-147-36ZM-82 24L-82-39L-79-21ZM-19-46L-20-1L-14 38ZM79-40L77-2L83 46ZM-73 79L-80 68L-74 69Z"/>
<path fill="#f1ab51" d="M-75 62L-80 68L-75 75L-69 68ZM-137-52L-143-45L-137-38L-131-45ZM186 32L181 39L186 46L191 39Z"/>
</g>
<g transform="translate(28 1)" stroke-linejoin="round">
<use href="#sign-wing"/><use href="#sign-wing" transform="scale(-1 1)"/>
<path d="M0 67Q4 79 19 86Q6 90 0 110Q-6 90-19 86Q-4 79 0 67" fill="#f6be66" stroke="#122e3d" stroke-width="3"/>
<circle cy="87" r="13" stroke="#163344" stroke-width="2" fill="url(#sign-gilt)"/>
<circle cy="87" r="9.5" fill="url(#sign-pearl)"/><circle cx="-3" cy="83" r="2.8" fill="#fffde0"/>
<path d="M0 105Q8 114 0 119Q-8 114 0 105" fill="#ffdf8d" stroke="#163344"/>
</g>
<g fill="#fffde7"><g transform="translate(-194 -51)"><use class="star" href="#flare"/></g><g transform="translate(194 -47)"><use class="star late" href="#flare"/></g></g>
</svg>`

// A night view of the arch and stacks off Shell Beach. Keep the horizon
// on the same line as the track, even on an ultrawide display.
const night=`<svg id="offing" viewBox="0 0 1600 800" aria-hidden="true">
<defs>
  <linearGradient id="sea-ink" x2="0" y2="1">
    <stop stop-color="#053743" stop-opacity=".68"/><stop offset="1" stop-color="#020807" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="shelf" x2="0" y2="1">
    <stop stop-color="#124354"/><stop offset="1" stop-color="#082632"/>
  </linearGradient>
  <path id="reach" d="M0 500V356Q43 360 58 411L66 407Q74 407 83 423C99 437 114 443 124 446Q144 457 196 470C228 473 243 482 267 485L320 500Z"/>
  <path id="stack" d="M112 500Q162 477 183 437Q209 392 215 360C222 329 254 338 249 317C267 301 279 306 277 328L274 356C278 419 261 469 292 499ZM261 500C299 467 299 418 328 415Q336 412 340 427L349 499ZM361 500C394 463 375 413 410 398Q417 392 423 416C421 449 432 458 430 482L444 500Z"/>
  <path id="stonearch" fill-rule="evenodd" d="M225 500C265 467 281 434 295 384C315 371 328 377 330 393Q335 416 350 432C360 448 361 482 387 500ZM282 500Q297 488 307 430Q310 414 318 426Q346 468 342 500Z"/>
</defs>
<path d="M0 500H1600V800H0Z" fill="url(#sea-ink)"/>
<g fill="#87d2c2" opacity=".24">
  <path d="M0 499H1600L1284 502L1158 500H460L192 502ZM89 516L350 508L315 512L458 513L299 516L276 521ZM1111 512L1455 505L1374 509L1480 510L1268 515ZM504 534L656 527L603 533L731 536L567 539L550 535ZM1003 550L1385 535L1201 548L1220 551Z" opacity=".35"/>
  <path d="M144 552L371 542L229 557L373 561L260 569ZM1227 571L1521 558L1468 565L1567 568ZM88 617L474 592L326 612L411 618L360 621ZM1040 621L1431 597L1327 610L1465 610L1278 618Z" opacity=".15"/>
</g>
<use href="#reach" transform="translate(1600 130) scale(-1.42 .74)" fill="#092630"/>
<use href="#stack" fill="url(#shelf)" opacity=".78"/>
<path fill="#387070" opacity=".58" d="M210 381L216 352L249 319Q272 299 276 319L261 312L258 333L241 353L228 359L214 409L208 410L187 448ZM373 484L392 438L395 416L410 398L408 420L400 436L394 464Z"/>
<use href="#stonearch" fill="#061923"/>
<path d="M242 483C271 462 286 399 295 384Q325 363 330 395Q310 376 302 392L287 440L288 426L270 469Z" fill="#15424a"/>
<g fill="#1c5756">
  <path d="M210 350Q205 343 211 340Q209 334 217 337Q214 327 227 330Q230 325 236 326Q227 316 239 317Q237 309 247 312Q251 304 259 307Q263 301 268 306Q269 301 275 309Q286 310 278 316Q265 314 260 319L252 318L250 331L246 323L241 332L226 336L226 343L219 340Z"/>
  <path d="M289 394Q282 387 293 385Q289 379 302 376Q311 365 319 376Q330 371 331 382L316 379L307 384L297 384L292 408ZM388 424Q382 417 393 415Q386 405 399 404Q395 397 406 399Q408 390 416 396L422 396L418 401L411 399L401 409L391 448Z"/>
</g>
<path fill="#54876d" d="M207 345Q210 336 225 337L218 340ZM235 319Q245 304 271 306L263 309L247 312L246 317ZM287 390Q293 374 314 373L300 380ZM389 422Q391 405 403 406L395 413Z"/>
<use href="#reach" fill="#04131b"/>
<path fill="#051821" d="M1600 326Q1553 353 1536 379Q1504 383 1464 421L1431 426Q1422 441 1388 455C1343 466 1320 484 1264 486L1213 500H1600Z"/>
<path fill="#0b272b" d="M1353 469Q1362 446 1349 438Q1331 444 1310 443L1337 435L1313 433Q1314 425 1341 427Q1328 419 1316 420Q1332 412 1354 426Q1357 411 1382 414L1365 425Q1397 418 1399 430L1375 431Q1396 436 1392 448Q1377 435 1356 437Q1369 448 1363 469ZM1431 436Q1434 410 1453 393Q1422 388 1407 400Q1413 383 1434 381Q1416 374 1396 381Q1405 364 1450 377Q1433 355 1411 354Q1435 347 1458 373Q1461 349 1486 347L1472 367Q1495 350 1516 360L1477 374Q1513 367 1522 389Q1488 382 1468 390Q1484 399 1481 412L1461 394Q1443 410 1447 435Z"/>
<g fill="#8ad4c7" opacity=".46">
  <path d="M175 501L203 498L214 500L333 497L319 501L401 500L326 504L310 502L275 504ZM1130 494L1187 492L1220 495ZM423 493L467 490L455 495ZM280 527L327 523L378 526ZM207 536L287 533L251 537ZM1264 509L1359 507L1316 511Z"/>
</g>
<path fill="#8dcfc8" opacity=".7" d="M269 162l2 2-2 2-2-2ZM380 208l2 3-2 2-2-2ZM323 256l2 2-2 2-2-2ZM524 322l2 2-2 2-2-2ZM488 168l2 2-2 2-2-2ZM545 98l2 2-2 2-2-2ZM981 154l2 2-2 2-2-2ZM1070 315l2 2-2 2-2-2ZM1331 210l2 2-2 2-2-2ZM1299 374l2 2-2 2-2-2ZM1133 370l2 2-2 2-2-2ZM1394 281l2 2-2 2-2-2ZM460 384l2 2-2 2-2-2ZM828 92l2 2-2 2-2-2ZM704 128l2 2-2 2-2-2Z"/>
<g fill="#e8c684">
  <use href="#flare" transform="translate(414 269) scale(.63)"/>
  <use href="#flare" transform="translate(488 244) scale(.25)"/>
  <use href="#flare" transform="translate(1068 192) scale(.45)"/>
  <use href="#flare" transform="translate(1274 335) scale(.38)"/>
  <use href="#flare" transform="translate(576 384) scale(.32)"/>
  <use href="#flare" transform="translate(657 179) scale(.28)"/>
</g>
</svg>`

// Keep the original miniature and the stage-driven track together. Only
// the composition changes. The pale cinematic handoff reuses #landing,
// so none of these rules may move or light its meter.
const trim=`<style>
#landing:not(.shore) #passage{
  --line:#ffdd8f;--track:#739997;
  box-shadow:0 1px 2px #031d2a,0 0 0 1px #071e306b
}
#landing:not(.shore) #passage b{background:linear-gradient(90deg,#daa656 0%,#ffe4a2 75%,#fff8cd 100%)}
#landing:not(.shore) #passage:before,#landing:not(.shore) #passage:after{
  width:clamp(5px,.86vh,18px);box-shadow:0 0 0 2px #0c3843,0 0 0 3px #e6be76
}
#landing:not(.shore) #arrival{text-shadow:0 1px 2px #011321,0 1px 9px #00131f}
#landing:not(.shore) #passage span:before{top:170%;opacity:.64}
</style>`

// The private edition may carry the plate in the page itself. Place the
// vector seascape behind it so lettering and progress are always present,
// even before decoding. No extra request or startup callback is needed.
function beach(data){
  return `<style>
#first-light{
  --x:76%;--y:51%;--height:max(100vh,56.28vw);
  position:absolute;inset:0;z-index:-1;pointer-events:none;
  background-image:url("${data}");
  background-position:var(--x) var(--y);background-size:auto var(--height);background-repeat:no-repeat
}
#first-light:after{content:'';position:absolute;inset:0;background:
  radial-gradient(ellipse 34% 33% at 26% 70%,#02192780 0%,#021b2c46 42%,transparent 92%),
  linear-gradient(100deg,#001a3038 0%,transparent 61%)}
/* Keep the light on the upper star and the round attic window while
   the 1672 by 941 painting is cropped. Only two small patches change. */
#shore-lights{position:absolute;height:var(--height);aspect-ratio:1672/941;left:var(--x);top:var(--y);transform:translate(calc(-1 * var(--x)),calc(-1 * var(--y)))}
#shore-lights i{position:absolute;left:75%;top:11.6%;width:7%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(#fffcd7,#ffc55c45 21%,transparent 67%);opacity:.28;animation:beacon 3.8s ease-in-out infinite alternate}
#shore-lights i+i{left:83.47%;top:58.6%;width:6%;background:radial-gradient(#fff3a778,#ff9c3159 27%,transparent 72%);animation-duration:2.7s;animation-delay:-3s}
@keyframes beacon{from{opacity:.08}to{opacity:.87}}
#landing.shore #first-light,#landing.failed #first-light{display:none}
#landing:not(.shore,.failed) #tide-mark{left:26.5%;top:34%;width:min(37vw,63vh)}
#landing:not(.shore,.failed) #voyage{left:26.5%;top:68%;width:min(31vw,54vh)}
#landing:not(.shore,.failed) #arrival{color:#fff3d7;letter-spacing:.048em}
@media(min-aspect-ratio:23/10){
  #first-light{--height:122vh;--x:100%;--y:47%}
  #first-light:before{content:'';position:absolute;inset:0;background-image:inherit;background-position:left top;background-size:cover;
    mask-image:linear-gradient(90deg,#000 calc(100% - 216vh),transparent calc(100% - 149vh))}
  #landing:not(.shore,.failed) #tide-mark,#landing:not(.shore,.failed) #voyage{left:31%}
}
@media(max-aspect-ratio:5/4){
  #first-light{--x:80%}
  #landing:not(.shore,.failed) #tide-mark{width:42vw}
  #landing:not(.shore,.failed) #voyage{width:34vw}
}
@media(max-aspect-ratio:1/1){
  #first-light{--height:76vh;--x:88%;--y:30%}
  #first-light:after{background:linear-gradient(#041928 8%,#041928c7 21%,transparent 34%,transparent 69%,#021421bd 78%,#031827 83%)}
  #landing:not(.shore,.failed) #tide-mark{left:50%;top:19%;width:min(69vw,48vh)}
  #landing:not(.shore,.failed) #voyage{left:50%;top:85%;width:min(67vw,53vh)}
  #landing:not(.shore,.failed) #arrival{margin-top:min(3vh,22px);font-size:clamp(15px,2.2vh,5vw)}
}
@media(max-height:420px) and (min-aspect-ratio:6/5){
  #landing:not(.shore,.failed) #voyage{width:min(36vw,61vh)}
  #landing:not(.shore,.failed) #arrival{font-size:14px;line-height:1.25}
}
</style><div id="first-light" aria-hidden="true"><div id="shore-lights"><i></i><i></i></div></div>`
}

export function frontispiece(background=''){
  const painted=typeof background==='string'&&/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(background)
  return trim+night+(painted?beach(background):'')+mark
}
