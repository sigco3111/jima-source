export const fieldStyle=`
:host{
  all:initial;position:fixed;inset:0;display:block;z-index:4;pointer-events:none;
  font:16px/1.35 "Segoe UI",system-ui,sans-serif;color:#193f49;
  --sea:#194f58;--gold:#ffe195;--ochre:#8c4528;--rule:#d9b980;--dark:#51372d
}
*{box-sizing:border-box}
[hidden]{display:none!important}
h2,h3,h4,p{margin:0}
svg{display:block;width:20px;flex:none;overflow:visible}
button{
  color:inherit;font:inherit;background:none;border:none;cursor:pointer;padding:0;touch-action:manipulation;
  display:flex;align-items:center;justify-content:center;gap:7px;-webkit-tap-highlight-color:transparent
}
button:focus-visible{outline:3px solid #cb5221;outline-offset:1px;z-index:1}
button:active{transform:translateY(1px)}
.tools{
  pointer-events:auto;display:flex;gap:11px;position:absolute;align-items:center;
  right:max(19px,env(safe-area-inset-right));top:max(17px,env(safe-area-inset-top))
}
.tools button{
  position:relative;width:51px;height:51px;border-radius:50%;border:2px solid #60432d;
  background:radial-gradient(ellipse at 41% 27%,#fff8d8,#ffdf9a 71%,#e4a35b);
  box-shadow:0 0 0 1px #ffe590,0 2px 0 1px #5e3329,0 4px 8px #001e3975,inset 0 0 0 2px #fff0cd
}
.tools button:focus-visible{outline-color:white;outline-offset:4px}
.tools button:hover{box-shadow:0 0 0 3px #fff5cf,0 4px 13px #001e3969}
.tools svg{width:43px;filter:drop-shadow(0 1px 0 #bb6c32)}
.tools kbd{
  position:absolute;right:-3px;bottom:-4px;min-width:20px;
  padding:2px 4px;color:#fff9db;background:#113d49;border:1px solid #ffda8c;border-radius:6px;
  font:bold 12px/1.1 "Segoe UI",system-ui,sans-serif
}
.toast{
  position:absolute;top:max(20px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);
  display:flex;align-items:center;gap:12px;background:linear-gradient(110deg,#163e4af5,#215859f5);
  border:1px solid var(--gold);color:#fff4d0;padding:12px 21px 13px 17px;
  box-shadow:0 0 0 2px #413234,0 5px 12px #03263866;border-radius:18px 26px 18px 28px;
  font-weight:500;text-wrap:pretty;width:max-content;max-width:min(540px,100vw - 305px);
  overflow-wrap:anywhere
}
.toast svg{color:var(--gold);width:18px;fill:#fdb357}
dialog{
  --gutter:clamp(14px,2.2vw,26px);--tabs:74px;
  pointer-events:auto;position:fixed;
  width:min(1084px,96vw);height:min(650px,93vh);height:min(650px,93dvh);max-width:none;max-height:none;
  margin:auto;padding:0;border-radius:26px 33px 28px 22px;border:4px solid #67432e;
  background:radial-gradient(ellipse at 23% 26%,#fff9df 19%,#f8e7c3 90%);
  box-shadow:0 0 0 2px #ffc770,0 0 0 5px #48302a,0 8px 0 1px #543629,0 29px 52px #02152d70;
  color:inherit;overscroll-behavior:contain;touch-action:manipulation;overflow:auto;scrollbar-width:thin
}
dialog::backdrop{pointer-events:auto;background:radial-gradient(ellipse at 50% 40%,#102c3d68,#061728c7);backdrop-filter:blur(5px)}
header{
  display:flex;align-items:center;gap:clamp(12px,2vw,24px);height:var(--tabs);
  padding-inline:var(--gutter) 17px;border-bottom:1px solid #bb9054;
  background:linear-gradient(100deg,#154951 0%,#236361 62%,#174850 100%);
  box-shadow:inset 0 -3px 0 #e3ab60,inset 0 -5px 0 #1e4548;color:#ffefc6
}
h2{display:flex;align-items:center;gap:12px;font:normal 30px/1 Georgia,serif;letter-spacing:-.035em}
h2:focus{outline:none}
h2 svg{width:46px}
.tabs{display:flex;align-self:stretch;gap:6px;margin-left:auto}
.tabs button{
  position:relative;padding:0 17px;font-size:16px;font-weight:600;
  border-top:4px solid transparent;border-bottom:4px solid transparent;color:#fff4d1
}
.tabs button:hover{color:white;background:#13404775}
header button:focus-visible{outline-color:#ffd768;outline-offset:-4px}
.tabs button[aria-pressed=true]{border-bottom-color:var(--gold);color:#ffda81;background:#123d46ad}
.tabs button[aria-pressed=true]::after{
  content:"";position:absolute;bottom:-7px;left:calc(50% - 4px);width:8px;height:8px;transform:rotate(45deg);background:var(--gold)
}
.close{
  width:44px;height:44px;border:1px solid #ffeaaf82;border-radius:50%;flex:none
}
.close:hover{background:#143d49}
.close svg{width:23px}
.island,.creatures{
  height:calc(100% - var(--tabs));display:grid;grid-template-columns:minmax(0,1fr) clamp(276px,28.7%,311px)
}
.spread{display:grid;grid-template-rows:minmax(0,1fr) auto;align-content:center;padding:var(--gutter) 16px 0 var(--gutter)}
.chart{
  min-height:0;min-width:0;overflow:hidden;border-radius:9px;box-shadow:0 0 0 1px #835834,0 3px 0 #a8642f4a
}
.key{display:flex;justify-content:center;align-items:center;gap:clamp(12px,2.3vw,32px);height:59px;font:600 14px/1 "Segoe UI",system-ui,sans-serif}
.key span{display:flex;align-items:center;gap:5px}
.key svg{width:20px}
.margin{
  min-height:0;overflow:auto;overscroll-behavior:contain;padding:var(--gutter) 21px 15px 19px;
  background:linear-gradient(90deg,#b0783d12,transparent 6%,#fff9e166 51%,transparent);
  border-left:1px solid #d6a56291;scrollbar-width:thin;scrollbar-color:#d5ac75 transparent
}
.rubric,h4{
  display:flex;align-items:center;gap:7px;color:var(--ochre);font-size:11px;
  font-weight:700;letter-spacing:.14em;text-transform:uppercase
}
.rubric svg{width:18px}
.rubric::after,h4::after{content:"";height:1px;flex:1;background:var(--rule)}
h3{color:var(--sea);margin-top:9px;font:normal 34px/1.09 Georgia,serif;letter-spacing:-.04em}
.bearing{display:flex;align-items:center;gap:5px;font-size:15px;line-height:1.3;font-weight:650;margin-top:5px;color:#145a63}
.bearing svg{width:17px}
.note p{font-size:16px;line-height:1.36;color:#423527;text-wrap:pretty;margin-top:10px;overflow-wrap:anywhere}
.way{font:italic 16px/1.3 Georgia,serif;color:#87502d;margin-top:6px;text-wrap:pretty}
h4{margin:16px 0 7px}
.stations{display:flex;flex-direction:column;gap:1px}
.stations button{
  height:40px;flex:none;justify-content:flex-start;gap:8px;padding:0 9px;border-radius:9px;
  color:var(--sea);font-size:14px;font-weight:600;text-align:left
}
.stations button:hover{background:#f4dfae}
.stations button svg{width:18px}
.stations button small{margin-left:auto;white-space:nowrap;font:500 12px/1.1 "Segoe UI",system-ui,sans-serif;color:#604b32}
.stations button[aria-pressed=true],.locate{background:var(--sea);color:#fff4cf}
.stations button[aria-pressed=true] small,.stations button[aria-pressed=true] svg{color:var(--gold)}
.creatures{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;padding:0 12px 14px}
.locate{justify-self:center;min-height:44px;border-radius:24px;padding:7px 20px;font-weight:600;font-size:15px}
.locate:hover{background:#256968}
.locate svg{color:#ffda88}
@media (max-height:630px){
  dialog{--tabs:58px;--gutter:14px}
  .key{height:42px}
  .stations button{height:36px}
  h2{font-size:26px}
  h2 svg{width:38px}
  .close{height:40px;width:40px}
  .note p{font-size:15px;line-height:1.3;margin-top:6px}
  .way{font-size:14px}
  .creatures{padding:0 8px 8px}
}
@media (max-width:830px){
  .island{grid-template-columns:minmax(0,1fr) 253px}
  .spread{padding:13px 10px 0 13px}
  .margin{padding:13px}
  .tabs button{font-size:14px;padding-inline:11px}
  .stations button{gap:6px;padding-inline:6px}
  .key{gap:14px;font-size:13px}
  .key svg{width:17px}
  h3{font-size:28px}
  h2{font-size:25px;gap:8px}
  .toast{font-size:15px}
}
@media (max-width:695px){
  .tools{top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));gap:8px}
  .tools button{height:46px;width:46px}
  .tools svg{width:39px}
  .toast{top:calc(max(12px,env(safe-area-inset-top)) + 61px);max-width:min(445px,100vw - 35px);font-size:14px;padding:11px 16px;gap:8px}
  dialog{--tabs:58px}
  header{gap:8px;padding-inline:9px}
  h2{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
  .tabs{flex:1;margin:0}
  .tabs button{flex:1;padding:0 4px}
}
@media (max-width:695px) and (min-height:500px),(max-width:596px){
  dialog{width:95vw;height:min(824px,94vh);height:min(824px,94dvh);border-width:3px}
  header{position:sticky;top:0;z-index:2}
  .island{display:block;height:auto}
  .spread{padding:10px 9px 0;display:block}
  .chart{height:clamp(210px,61vw,360px)}
  .key{gap:clamp(8px,3vw,19px);font-size:12px;height:42px}
  .key span{gap:3px}
  .key svg{width:16px}
  .margin{padding:14px 16px 18px;overflow:visible;border-left:0;border-top:1px solid #d6a56291}
  h3{font-size:30px;margin-top:6px}
  h4{margin-top:14px}
  .note p{font-size:15px;margin-top:6px}
  .stations{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px}
  .stations button{height:44px;background:#eed7a954;padding:2px 8px}
  .stations button small{display:none}
  .creatures{padding:0 3px 10px;min-height:360px}
  .locate{font-size:14px}
}
@media (max-height:470px) and (min-width:597px){
  dialog{--tabs:48px;--gutter:10px;width:96.5vw;height:92vh;height:92dvh;border-width:3px}
  .spread{padding:10px 11px 0}
  .key{height:32px;font-size:12px;gap:11px}
  .key svg{width:15px}
  .creatures{padding:0 6px 4px}
  .locate{font-size:13px;min-height:36px}
}
@media (max-width:372px){
  .tabs{gap:1px}
  .tabs button{font-size:13px;gap:4px}
  .key{gap:7px;font-size:11px}
  .stations{gap:4px}
  .stations button{font-size:12.5px;gap:4px;padding-inline:4px}
  .stations button svg{width:15px}
  .margin{padding-inline:11px}
}
@media (pointer:coarse){.tools kbd{display:none}}
`
