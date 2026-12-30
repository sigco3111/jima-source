export const journalStyle=`
:host{
  all:initial;display:block;position:fixed;inset:0;z-index:4;pointer-events:none;
  --ink:#153f45;--gold:#ffdf99;--rust:#914421;--paper:#fff4d5;--teal:#165356;--rule:#d3ae75;
  font:16px/1.4 'Segoe UI',system-ui,sans-serif;color:var(--ink)
}
*{box-sizing:border-box}
[hidden]{display:none!important}
h2,h3,h4,p{margin:0}
svg{display:block;width:20px;flex:none;overflow:visible}
button{
  cursor:pointer;display:flex;align-items:center;justify-content:center;color:inherit;background:none;
  border:none;padding:0;font:inherit;gap:8px;touch-action:manipulation;-webkit-tap-highlight-color:transparent
}
button:focus-visible{outline:3px solid #c04e29;outline-offset:1px;z-index:1}
button:active{transform:translateY(1px)}
button[data-tool]{
  position:absolute;pointer-events:auto;right:max(18px,env(safe-area-inset-right));top:max(17px,env(safe-area-inset-top));
  width:51px;height:51px;border-radius:50%;border:2px solid #60432d;
  background:radial-gradient(ellipse at 41% 27%,#fff8d8,#ffdf9a 71%,#e4a35b);
  box-shadow:0 0 0 1px #ffe590,0 2px 0 1px #5e3329,0 4px 8px #001e3975,inset 0 0 0 2px #fff0cd
}
button[data-tool] svg{width:42px;filter:drop-shadow(0 1px #bb6c32)}
button[data-tool]:focus-visible{outline-color:white;outline-offset:4px}
button[data-tool]:hover{box-shadow:0 0 0 3px #fff5cf,0 4px 13px #001e3969}
kbd{
  position:absolute;right:-3px;bottom:-4px;min-width:20px;font:bold 12px/1.1 'Segoe UI',system-ui,sans-serif;
  padding:2px 4px;color:#fff9db;background:#113d49;border:1px solid #ffda8c;border-radius:6px
}
.toast{
  position:absolute;top:max(20px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);
  display:flex;align-items:center;gap:12px;background:linear-gradient(110deg,#163e4af5,#215859f5);
  border:1px solid var(--gold);color:#fff4d0;padding:12px 21px 13px 17px;
  box-shadow:0 0 0 2px #413234,0 5px 12px #03263866;border-radius:18px 26px 18px 28px;
  font-weight:500;text-wrap:pretty;width:max-content;max-width:min(540px,100vw - 215px);overflow-wrap:anywhere
}
.toast svg{color:var(--gold);width:18px;fill:#fdb357}
dialog{
  --pad:clamp(16px,2vw,26px);--top:68px;pointer-events:auto;position:fixed;
  margin:auto;width:min(1164px,95vw);height:min(694px,93dvh);max-width:none;max-height:none;
  border:4px solid #50362a;border-radius:24px 31px 26px 22px;padding:0;overflow:auto;color:inherit;
  background:radial-gradient(ellipse at 25% 35%,#fff9e5 15%,#f5deb4 95%);
  box-shadow:0 0 0 2px #ebb968,0 0 0 5px #432931,0 8px 0 1px #533429,0 29px 52px #02152d70;
  overscroll-behavior:contain;scrollbar-width:thin;touch-action:manipulation
}
dialog::backdrop{pointer-events:auto;background:radial-gradient(ellipse at 50% 40%,#102c3d68,#061728c7);backdrop-filter:blur(5px)}
header,.mapbar,.legend,.legend span,h2,h4,.label,.bearing{display:flex;align-items:center}
header{
  height:var(--top);padding:0 16px 3px var(--pad);justify-content:space-between;color:var(--paper);
  background:linear-gradient(100deg,#123f48,#246461 56%,#13464d);
  box-shadow:inset 0 -3px #deb26b,inset 0 -5px #124548
}
h2{gap:12px;font:normal 30px/1 Georgia,serif;letter-spacing:-.03em}
h2:focus{outline:none}
h2 svg{width:43px}
.close{width:43px;height:43px;border-radius:50%;border:1px solid #ffeba894}
.close svg{width:23px}
.close:hover{background:#123a45}
.close:focus-visible{outline-color:var(--gold)}
.tabs{display:flex;gap:6px;margin-left:auto;margin-right:clamp(16px,2vw,26px)}
.tabs button{font-weight:650;min-height:40px;border-radius:10px;padding:5px 16px}
.tabs button svg{width:19px;color:var(--gold)}
.tabs button:hover{background:#0c354256}
.tabs button[aria-selected=true]{color:var(--ink);background:linear-gradient(#fff5d3,#ffd68c);box-shadow:0 2px 0 #172d36}
.tabs button[aria-selected=true] svg{color:var(--rust)}
.tabs button:focus-visible,.pad header button:focus{outline:2px solid white;outline-offset:2px}
.pad section button:focus{outline:3px solid #ae431f;outline-offset:1px}
section{display:grid;grid-template-columns:minmax(0,1fr) clamp(298px,29%,338px);height:calc(100% - var(--top))}
.page{
  container-type:inline-size;
  display:grid;grid-template-rows:auto minmax(0,1fr) auto;min-width:0;min-height:0;
  padding:0 var(--pad);background:linear-gradient(90deg,transparent 94%,#99603715)
}
.mapbar{justify-content:space-between;min-height:66px;gap:10px}
.mapbar h3{margin-right:auto;font:italic 24px/1.2 Georgia,serif;color:#643b29;letter-spacing:-.02em}
.zoom,.course,.shutter{min-height:38px;border:1px solid #996a3d9c;border-radius:22px;padding:4px 13px;gap:6px;font-weight:650;font-size:14px;white-space:nowrap}
.course{background:#165356;color:var(--paper);border-color:#193c40}
.course svg{color:var(--gold)}
.course:hover{background:#246461}
.zoom svg{width:18px}
.zoom[aria-pressed=false] svg{background:linear-gradient(currentColor,currentColor) 44% 44% / 1.5px 6px no-repeat}
.zoom:hover,.shutter:hover{background:#f4dfae}
@container(max-width:550px){
  .shutter{padding:4px;width:38px;flex:none}
  .shutter span{display:none}
}
@container(max-width:405px){
  .mapbar:has(.course:not([hidden])) h3{display:none}
}
@container(max-width:327px){
  .mapbar .zoom span{display:none}
  .mapbar .zoom{width:38px;flex:none;padding:4px}
}
.atlas{
  position:relative;overflow:hidden;min-height:0;border-radius:6px;border:2px solid #684934;
  box-shadow:0 0 0 2px #f5c677,0 0 0 3px #8e5735,0 5px 6px #452c2138
}
.atlas canvas{display:block;position:absolute;width:100%;height:100%;inset:0}
.legend{justify-content:center;gap:clamp(10px,2vw,26px);min-height:58px;font-weight:600;font-size:14px}
.legend span{gap:5px}
.legend b{font-weight:inherit}
.crab svg{width:19px;border-radius:50%;padding:1px;color:#502f25;background:#ef9238;border:1px solid #502f25}
.leaf{
  padding:var(--pad) 21px 12px;border-left:1px solid #b78651;
  background:linear-gradient(90deg,#a76f431c,#fff6d999 10%,#fff4d666)
}
.label,h4{gap:8px;color:var(--rust);font-size:12px;font-weight:700;letter-spacing:.13em;text-transform:uppercase}
.label::after,h4::after{content:"";height:1px;flex:1;background:var(--rule)}
.label svg{fill:#efae43;width:18px}
.note h3{margin-top:9px;font:normal 33px/1.08 Georgia,serif;letter-spacing:-.038em;overflow-wrap:anywhere}
.note h3:focus{outline:none}
.bearing{font-size:15px;font-weight:640;color:var(--teal);gap:6px;margin-top:7px}
.bearing svg{width:17px;fill:#7ac2ba}
.note p{margin-top:10px;color:#493423;text-wrap:pretty;overflow-wrap:anywhere}
h4{margin:20px 0 7px}
.places{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:2px 0}
.places button{justify-content:flex-start;padding:5px 9px;border-radius:8px;font-weight:600;font-size:14px;text-align:left;min-height:37px}
.places button[data-stop=story]{grid-column:1/-1}
.places button small{margin-left:auto;white-space:nowrap;color:#604a30;font:500 12px/1.2 'Segoe UI',system-ui,sans-serif}
/* Keep the course and bearing next to the atlas while browsing, even at
   the bottom of the index. Only exceptionally long notes need to scroll. */
@media(min-width:691px),(min-width:510px) and (max-height:499px){
  .leaf{display:flex;flex-direction:column;min-height:0}
  .note,.places{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b78355 transparent}
  .places{flex:1 1 0;align-content:start;min-height:53px;scroll-padding:4px;padding:4px;margin:-4px;
    mask-image:linear-gradient(transparent,#000 4px,#000 calc(100% - 4px),transparent)}
  .leaf h4{margin:14px 0 7px}
  .leaf h4 small{order:1;font-size:inherit;letter-spacing:.02em}
  .places button:where(:not([data-stop=story])){
    display:grid;grid-template-columns:auto minmax(0,1fr);gap:1px 6px;
    padding:6px 7px;min-height:48px;background:#efdfbb78;line-height:1.2
  }
  .places button:where(:not([data-stop=story])) small{margin-left:0;grid-column:2}
}
.places button:hover{background:#f3ddaf}
.places button[aria-pressed=true]{background:var(--teal);color:var(--paper)}
.places button[aria-pressed=true] svg,.places button[aria-pressed=true] small{color:var(--gold)}
.places button[data-stop=story] svg{fill:#efa13c}
.places svg{width:19px}

/* People. Keep a single selected sketch on the broad leaf and the index
   along the outer edge, in the same place as the map's place index. */
#people{min-height:0}
.person,.roll,.names{min-height:0;scrollbar-width:thin;scrollbar-color:#a87040 transparent;overscroll-behavior:contain}
.empty-book{grid-column:1/-1;text-align:center;align-self:center;justify-self:center;width:min(92%,420px);padding:1em}
.empty-book svg{width:min(100%,58vh);margin:0 auto 18px;filter:drop-shadow(0 3px 0 #93502d1c)}
@media(max-height:440px){
  .empty-book{padding:5px}
  .empty-book svg{width:43vh;margin-bottom:6px}
}
.empty-book h3{font:normal clamp(24px,4vw,37px)/1.13 Georgia,serif}
.empty-book p{margin-top:12px;font:italic 18px/1.43 Georgia,serif;color:#68442a;text-wrap:pretty}
.person{
  padding:clamp(22px,3vh,35px) clamp(23px,3.5vw,58px);overflow:auto;
  display:flex;flex-direction:column;gap:clamp(20px,4vh,38px);
  background:linear-gradient(90deg,transparent 94%,#99603715)
}
.byline{display:flex;align-items:center;gap:12px;color:#683b26;font:italic 25px/1.25 Georgia,serif}
.byline::after{content:'';height:1px;background:var(--rule);flex:1}
.byline svg{width:18px;color:#9d5227;fill:#f2b849}
.byline small{order:1;color:#844929;letter-spacing:.04em;font:normal 17px/1 Georgia,serif;font-variant-numeric:tabular-nums}
.profile{display:grid;grid-template-columns:clamp(152px,20vw,245px) 1fr;
  align-items:center;grid-template-rows:1fr 1fr;gap:12px clamp(25px,3vw,43px)}
.print{
  grid-row:1/3;position:relative;background:#fff9e2;padding:7px;border-radius:10px;
  border:1px solid #b98148;box-shadow:0 2px 2px #7132182f,0 7px 11px #7a3b201a;
  transform:rotate(-1.75deg)
}
.print::after,.print::before{
  content:'';position:absolute;display:block;z-index:1;top:-1px;left:-1px;width:19%;aspect-ratio:1;
  background:linear-gradient(135deg,#cc7a3c,#f3c779 52%,#894622 53%);border-radius:9px 0 0;
  clip-path:polygon(0 0,100% 0,0 100%)
}
.print::after{top:auto;left:auto;right:-1px;bottom:-1px;transform:rotate(180deg)}
.portrait{width:100%;aspect-ratio:1;border-radius:5px;background-color:#f5dfae;background-size:800% 500%;background-repeat:no-repeat;
  box-shadow:inset 0 0 0 1px #9d622b83}
.who{align-self:end;min-width:0}
.who h3{font:normal clamp(41px,4.55vw,64px)/1.04 Georgia,serif;letter-spacing:-.044em}
.trade{margin-top:5px;color:var(--rust);font-weight:650;font-size:17px}
.sketch{align-self:start;color:#4c3325;text-wrap:pretty;font:normal clamp(18px,1.48vw,21px)/1.45 Georgia,serif}
.address{display:flex;flex-direction:column;gap:12px;align-items:flex-start;padding-bottom:5px}
.address h4{margin:0;width:100%}
.home{color:#4c3325;text-wrap:pretty}
.kin,.kin div{display:flex;align-items:center;flex-wrap:wrap;gap:5px 11px}
.kin span{color:#4c3325}.kin div{gap:8px}
.kin button{min-height:36px;padding:4px 14px;font-weight:650;background:#f1dfb3;border-radius:9px;border:1px solid #d5b479}
.kin button:hover{background:#f1d194}
.locate{border-radius:24px;min-height:44px;padding:7px 17px;background:var(--teal);
  color:var(--paper);font-weight:650;font-size:15px;gap:9px;box-shadow:0 2px 0 #14333d}
.locate:hover{background:#26716d}.locate svg{width:18px;color:var(--gold)}
.roll{
  background:linear-gradient(90deg,#a76f431c,#fff6d999 10%,#fff4d666);border-left:1px solid #b78651;
  display:flex;flex-direction:column;padding:var(--pad) 19px 11px
}
.roll h4{margin:0 3px 10px}.roll h4 small{order:1;font-size:14px;letter-spacing:.02em}
.names{overflow:auto;position:relative;display:grid;gap:4px;align-content:start;padding:4px;scroll-padding:6px}
.names button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 6px;text-align:left;
  background:#efdfbb6e;border-radius:9px;min-height:55px;padding:5px 14px}
.names span{font:normal 21px/1.13 Georgia,serif;align-self:end}
.names small{font:500 13px/1.4 'Segoe UI',system-ui,sans-serif;color:#5b402d;align-self:start}
.names svg{grid-column:2;grid-row:1/3;visibility:hidden;width:16px;color:var(--gold);fill:#efad47}
.names button:hover{background:#f4dfae}
.names button[aria-pressed=true]{background:var(--teal);color:var(--paper)}
.names button[aria-pressed=true] svg{visibility:visible}
.names button[aria-pressed=true] small{color:var(--gold)}
@media(max-width:900px),(max-height:745px){
  dialog{--top:57px;--pad:15px}
  h2{font-size:26px;gap:9px}h2 svg{width:36px}
  .mapbar{min-height:56px}.mapbar h3{font-size:22px}.legend{min-height:44px;font-size:13px}
  .leaf{padding:16px 14px}.note h3{font-size:29px;margin-top:6px}.note p{font-size:15px;margin-top:6px}
  .bearing{font-size:14px;margin-top:5px}.label,h4{font-size:11px}h4{margin-top:13px}
  .places button{padding:4px 7px;min-height:43px}.places svg{width:17px}
}
@media(max-width:830px){
  section{grid-template-columns:minmax(0,1fr) 267px}
  .legend{gap:10px}.legend span{gap:3px}.legend svg{width:16px}
  .mapbar h3{font-size:20px}.zoom,.course{padding:5px 9px;font-size:13px}
  .places button{gap:1px 5px;font-size:13px;padding-inline:4px}.places button small{font-size:11px}
}
@media(max-width:690px) and (min-height:500px),(max-width:509px){
  dialog{--pad:13px;--top:55px;max-height:none;width:94vw;height:min(842px,94dvh);border-width:3px;scroll-padding-top:calc(var(--top) + 6px)}
  header{position:sticky;z-index:2;top:0;padding-right:10px}
  section{display:block;height:auto}
  .page{background:none}.mapbar{min-height:48px}
  .atlas{height:clamp(174px,56vw,310px);height:clamp(174px,round(nearest,56vw,1px),310px)}
  .legend{min-height:38px;gap:clamp(9px,3.6vw,20px);font-size:12px}
  .leaf{padding:10px 14px;border-left:none;border-top:1px solid var(--rule)}
  .leaf h4 small{display:none}
  h4{margin:9px 0 5px}
  .places{gap:2px 6px}
  .places button{min-height:42px;font-size:13.5px;padding:3px 7px;background:#efdfbb78}
  .places button small{display:none}
  .places button[data-stop=story] small{display:block}
  .note h3{font-size:28px}
}
@media(max-width:690px) and (min-height:500px),(max-width:590px){
  button[data-tool]{top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));height:46px;width:46px}
  button[data-tool] svg{width:39px}
  .toast{top:calc(max(12px,env(safe-area-inset-top)) + 61px);max-width:min(445px,100vw - 35px);font-size:14px;padding:11px 16px;gap:8px}
}
@media(max-width:450px) and (min-height:760px){
  .atlas{height:clamp(174px,min(56vw,94dvh - 597px),252px)}
}
@media(max-height:499px) and (min-width:510px){
  dialog{--top:48px;--pad:10px;width:96vw;height:92dvh;border-width:3px}
  .mapbar{min-height:47px}.mapbar h3{font-size:18px}.legend{min-height:35px;font-size:12px;gap:8px}
  .legend svg{width:15px}.leaf{padding:10px 12px}.close{width:37px;height:37px}
  .zoom{min-height:36px}.note h3{font-size:25px;margin-top:3px}.note p{font-size:14px;line-height:1.3}
  .leaf h4{margin:8px 0 5px}
  .places button{min-height:40px;padding-block:3px}
}
@media(max-height:499px) and (min-width:510px) and (max-width:690px){
  #chart{grid-template-columns:minmax(0,1fr) clamp(207px,40%,253px)}
  .leaf{padding:8px 10px}
  .note p{font-size:13px;margin-top:4px}
  .note h3{font-size:22px}.bearing{font-size:13px;margin-top:3px}.bearing svg{width:15px}
  .places{grid-template-columns:minmax(0,1fr);min-height:47px}
  .places button:where(:not([data-stop=story])){grid-template-columns:auto minmax(0,1fr) auto}
  .places button:where(:not([data-stop=story])) small{grid-column:3}
  .places button{min-height:37px;padding:4px 7px}
}
@media(max-width:357px){
  .legend{gap:8px;font-size:11.5px}.mapbar h3{font-size:18px}.mapbar{gap:5px}
  .places button{font-size:12.5px;gap:5px}
}
@container(max-width:352px){
  .mapbar{gap:5px}.course,.zoom{padding:4px 8px}
  .legend{gap:7px;font-size:11.5px;min-width:0}
  .legend span{gap:3px}
  .legend svg{width:15px}
}
@container(max-width:298px){
  .course svg{display:none}
  .legend{gap:5px;font-size:11px}
  .legend span{gap:2px}
  .legend svg{width:13px}
}
@container(max-width:263px){
  .legend{flex-wrap:wrap;padding-block:5px}
  .mapbar h3{font-size:16px}
}
@media(pointer:coarse){kbd{display:none}}
@media(max-width:980px),(max-height:640px){
  .person{gap:18px;padding:20px 23px}
  .profile{grid-template-columns:clamp(125px,16.7vw,190px) 1fr;gap:10px 24px;grid-template-rows:auto auto}
  .byline{font-size:22px}.trade{font-size:16px}.sketch{font-size:18px}.who h3{font-size:42px}
  .roll{padding:16px 11px 10px}.roll h4{margin:0 4px 6px}
  .address{gap:10px}
}
@media(max-width:880px),(max-height:490px){
  .print{grid-row:1}.sketch{grid-column:1/-1}.who{align-self:center}
  .profile{grid-template-columns:min(127px,15vw) 1fr}
  .person{padding:16px 20px;gap:14px}
  .byline{font-size:20px;gap:8px}.byline small{font-size:15px}
  .home,.kin{font-size:15px}
}
@media(max-width:690px) and (min-height:500px),(max-width:590px){
  #people{display:grid;height:calc(100% - var(--top));grid-template-columns:100%;grid-template-rows:auto minmax(0,1fr)}
  .empty-book{grid-row:1/3}
  .tabs{margin-right:10px;gap:2px}.tabs button{font-size:14px;padding:4px 9px;gap:5px}.tabs button svg{width:16px}
  .person{padding:15px 17px 13px;background:none;gap:13px;max-height:calc(min(842px,94dvh) - 182px)}
  .profile{grid-template-columns:clamp(91px,26vw,131px) 1fr;gap:11px 19px}
  .print{padding:5px}.who h3{font-size:clamp(30px,9vw,45px)}
  .sketch{font-size:17px;line-height:1.35}.trade{font-size:14px}
  .roll{padding:9px 10px;border-left:0;border-top:1px solid var(--rule)}
  .roll h4{margin-bottom:3px}
  .names{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
  .names button{padding:6px 9px;gap:1px;min-height:52px}.names span{font-size:18px}.names small{font-size:12px;grid-column:1/-1}
  .names svg{width:12px;grid-row:1}
  .address{gap:8px}.kin,.home{font-size:14px}.kin button{font-size:14px;padding:4px 9px}
  .locate{min-height:39px;font-size:14px}
}
@media(max-width:510px){
  .tabs button svg{display:none}.tabs{margin:0 7px 0 auto}
  h2 span{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
  .tabs button{padding:5px clamp(11px,4vw,21px);font-size:15px}
}
@media(max-width:352px),(max-height:710px) and (max-width:590px){
  .person{padding:10px 13px;gap:9px}.profile{grid-template-columns:80px 1fr;gap:7px 14px}
  .byline{font-size:18px}.sketch{font-size:16px}.address{gap:6px}
  .who h3{font-size:29px}.trade{margin-top:3px;font-size:13px}
  .names button{padding:4px 7px}.names small{font-size:11.5px}
}
@media(max-height:500px) and (min-width:510px){
  .tabs button{min-height:35px}.tabs{margin-right:12px}
  #people{grid-template-columns:minmax(0,1fr) clamp(147px,28%,255px);grid-template-rows:minmax(0,1fr)}
  .person{padding:10px 16px;gap:10px;max-height:none}
  .profile{grid-template-columns:clamp(72px,13vw,106px) 1fr;grid-template-rows:auto auto;gap:4px 15px}
  .print{grid-row:1/3;padding:4px}.who{align-self:end}
  .sketch{grid-column:2;font-size:16px;line-height:1.3}.trade{font-size:14px;margin-top:3px}.who h3{font-size:30px}
  .address{gap:6px}.home{font-size:14px}.kin button{min-height:32px}
  .roll{padding:9px 7px;border-left:1px solid var(--rule);border-top:none}
  .names{grid-template-columns:1fr}.names button{min-height:46px;padding:5px 9px}.names span{font-size:18px}
  .names small{font-size:12px}.locate{font-size:14px;min-height:36px}
}
@media(max-height:410px) and (min-width:510px){
  .byline{display:none}
  .address{padding-top:7px;border-top:1px solid var(--rule)}
  .address h4{display:none}
  .kin,.kin div{gap:4px 7px}.kin button{padding:4px 9px;font-size:14px}
}
@media(max-height:370px) and (min-width:510px){
  .person{padding:8px 12px;gap:6px}
  .who{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
  .who h3{font-size:25px}.trade{font-size:13px}
  .sketch{font-size:15px}.profile{gap:3px 12px}
}
`
